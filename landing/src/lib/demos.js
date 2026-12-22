// The logic behind the landing page's demos, kept free of React so Node's test runner can
// check it directly. Every demo calls Recall Lab's own modules from src/: the same scheduler,
// parser and session builder the review page and `npm run check` use.

import { START_EASE, addDays, daysBetween, review, today } from "../../../src/schedule.js";
import { courseTitle, parseNotes } from "../../../src/cards.js";
import { interleave } from "../../../src/session.js";

export { START_EASE, addDays, daysBetween, today };

export const GRADE_NAMES = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };
export const GRADE_KEYS = { 1: "again", 2: "hard", 3: "good", 4: "easy" };

export function plural(count, one, many = `${one}s`) {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}

/** [6, 15, 38] → "6, 15, then 38" */
export function series(numbers) {
  return numbers.length > 1 ? `${numbers.slice(0, -1).join(", ")}, then ${numbers.at(-1)}` : String(numbers[0]);
}

// Card text as the review page shows it: plain text, inline `code` and fenced code blocks.

/** Splits card text into { type: "text" | "code" | "block", value } parts, in order. */
export function textParts(text) {
  const parts = [];
  let prose = [];
  let code = null;
  let fence = null;

  const flushProse = () => {
    if (!prose.length) return;
    prose.join("\n").split(/(`[^`\n]+`)/).forEach((piece, index) => {
      if (index % 2 === 1) parts.push({ type: "code", value: piece.slice(1, -1) });
      else if (piece) parts.push({ type: "text", value: piece });
    });
    prose = [];
  };

  for (const line of text.split("\n")) {
    if (code) {
      if (line.startsWith(fence)) {
        parts.push({ type: "block", value: code.join("\n") });
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }
    const opening = line.match(/^(```|~~~)/);
    if (opening) {
      flushProse();
      fence = opening[1];
      code = [];
    } else {
      prose.push(line);
    }
  }
  if (code) parts.push({ type: "block", value: code.join("\n") });
  flushProse();
  return parts;
}

// 1. The opening card

const EASE_NOTE = {
  again: "Again also lowered the card’s ease, so its gaps grow more slowly than after Good.",
  hard: "Hard lowered the card’s ease, so its gaps grow a little more slowly than after Good.",
  good: "",
  easy: "Easy raised the card’s ease, so its gaps grow faster than after Good.",
};

/** What Recall Lab would do after a first answer `grade` on `day`, then Good on each due day. */
export function heroOutcome(grade, day) {
  let state = review(undefined, grade, day);
  const gaps = [];
  for (let i = 0; i < 3; i += 1) {
    state = review(state, "good", state.due);
    gaps.push(state.interval);
  }
  const next =
    grade === "again"
      ? `Recall Lab would bring this card back a few cards later in this session, and again tomorrow. Answer Good from then on and it waits ${series(gaps)} days.`
      : `Recall Lab would show you this card again tomorrow. Answer Good each time after that and it waits ${series(gaps)} days.`;
  return { gaps, text: [`You chose ${GRADE_NAMES[grade]}.`, next, EASE_NOTE[grade]].filter(Boolean).join(" ") };
}

// 2. Notes to cards

export const NOTES_COURSE = "intro-to-psychology";
export const NOTES_FILE = `courses/${NOTES_COURSE}/memory.md`;

export const SAMPLE_NOTES = `# Intro to Psychology

## Memory

Recall means producing an answer yourself.
Recognition means picking it out when you see it.

Q: Which is usually harder: recall or recognition?
A: Recall. You have to produce the answer
with no cue in front of you.

Q: What is the serial position effect?
A: People remember the first and last items
of a list better than the ones in the middle.

## Studying

Q: Why does rereading feel more useful than it is?
A: The page looks familiar, and recognising it
feels like knowing it. Recall is the real test.
`;

/**
 * Parses one notes file as `npm run check` would: the parser's problems, then repeated questions,
 * which lib/deck.js finds across a whole course (one file is enough here).
 */
export function checkNotes(text) {
  const { cards, problems } = parseNotes(text, { course: NOTES_COURSE, file: NOTES_FILE });
  const seen = new Map();
  const unique = [];
  for (const card of cards) {
    const first = seen.get(card.id);
    if (first) {
      problems.push({
        file: NOTES_FILE,
        line: Number(card.source.split(":").pop()),
        message: `This question repeats one at ${first}. Reword one of them so each card is unique.`,
      });
      continue;
    }
    seen.set(card.id, card.source);
    unique.push(card);
  }

  const summary = `1 course, ${plural(unique.length, "card")}`;
  return {
    title: courseTitle(text, NOTES_COURSE),
    cards: unique,
    problems,
    lineCount: text.split("\n").length,
    badLines: new Set(problems.map((problem) => problem.line)),
    // The lines `npm run check` prints.
    output: [
      ...problems.map((problem) => ({ problem: true, text: `${problem.file}:${problem.line}  ${problem.message}\n` })),
      { problem: false, text: problems.length ? `\n${summary}. Fix ${plural(problems.length, "problem")} above.` : `${summary}. No problems found.` },
    ],
    announcement: problems.length
      ? `${summary}, ${plural(problems.length, "problem")}: ${problems.map((p) => `line ${p.line}, ${p.message}`).join(" ")}`
      : `${summary}, no problems.`,
  };
}

// 3. The spacing ruler

export const MAX_REVIEWS = 10;
/** Intervals never depend on the date, so runs are worked out from a fixed day and shown as offsets. */
export const RUN_ANCHOR = "2026-01-05";

/** Adds one review on the day the card is due (or on the anchor day for a new card). */
export function addReview(history, grade) {
  if (history.length >= MAX_REVIEWS) return history;
  const last = history.at(-1)?.state;
  const day = last ? last.due : RUN_ANCHOR;
  return [...history, { day, grade, state: review(last, grade, day) }];
}

export function runOf(grades) {
  return grades.reduce(addReview, []);
}

export const offset = (day) => daysBetween(RUN_ANCHOR, day);

/** A round step near `raw`: 1, 2, 2.5 or 5 times a power of ten. */
export function niceStep(raw) {
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((step) => step >= raw);
}

/** Where the axis should end so the next review fits with some room: at least 30 days. */
export function axisEnd(history) {
  const last = history.at(-1)?.state;
  const want = Math.max(30, (last ? offset(last.due) : 0) * 1.08);
  const step = niceStep(want / 6);
  return Math.ceil(want / step) * step;
}

/** The cubic from p0 to p3, cut off at t (0–1), as an SVG path. */
export function partialCubic([x0, y0, x1, y1, x2, y2, x3, y3], t) {
  const mix = (a, b) => a + (b - a) * t;
  const [ax, ay, bx, by, cx, cy] = [mix(x0, x1), mix(y0, y1), mix(x1, x2), mix(y1, y2), mix(x2, x3), mix(y2, y3)];
  const [dx, dy, ex, ey] = [mix(ax, bx), mix(ay, by), mix(bx, cx), mix(by, cy)];
  const r = (n) => Math.round(n * 10) / 10;
  return `M${r(x0)} ${r(y0)}C${r(ax)} ${r(ay)} ${r(dx)} ${r(dy)} ${r(mix(dx, ex))} ${r(mix(dy, ey))}`;
}

export function rulerNote(history) {
  if (history.length >= MAX_REVIEWS) return `That’s ${MAX_REVIEWS} reviews. Start over to try another run of answers.`;
  if (!history.length) return "A new card. Grade its first review.";
  if (history.at(-1).grade === "again") {
    return "Again also brings the card back a few cards later in the same session, so you see the answer while it is fresh.";
  }
  return "";
}

// 4. Mixing courses

export const COURSES = [
  { id: "psychology", name: "Psychology", letter: "P", cards: 4 },
  { id: "statistics", name: "Statistics", letter: "S", cards: 3 },
  { id: "biology", name: "Biology", letter: "B", cards: 3 },
];

export function mixingOrders() {
  const cards = COURSES.flatMap((course) =>
    Array.from({ length: course.cards }, (_, i) => ({ id: `${course.letter}${i + 1}`, course: course.id })),
  );
  return { cards, blocked: cards, mixed: interleave(cards) };
}

export function courseChanges(order) {
  let changes = 0;
  for (let i = 1; i < order.length; i += 1) if (order[i].course !== order[i - 1].course) changes += 1;
  return changes;
}

export function mixingNote(name, order) {
  const changes = courseChanges(order);
  return name === "mixed"
    ? `The course changes ${plural(changes, "time")} in ${order.length} cards, so each card starts with working out which course it belongs to.`
    : `The course changes only ${plural(changes, "time")} in ${order.length} cards: every Psychology card comes before the first Statistics card.`;
}
