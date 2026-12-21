// The landing page's demos. Each runs Recall Lab's own modules from src/, the same code the
// review page and `npm run check` use. The demos keep their state in memory only: nothing is
// saved, sent anywhere, or mixed into the review page's progress.

import { START_EASE, daysBetween, review, today } from "./src/schedule.js";
import { courseTitle, parseNotes } from "./src/cards.js";
import { interleave } from "./src/session.js";

const $ = (id) => document.getElementById(id);
const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
const NAMES = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };
const KEYS = { 1: "again", 2: "hard", 3: "good", 4: "easy" };

function plural(count, one, many = `${one}s`) {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}

/** [6, 15, 38] → "6, 15, then 38" */
function series(numbers) {
  return numbers.length > 1 ? `${numbers.slice(0, -1).join(", ")}, then ${numbers.at(-1)}` : String(numbers[0]);
}

function formatDay(day, options) {
  const [year, month, date] = day.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, date)));
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Keys 1–4 grade while focus is inside `container`, as on the review page. */
function gradeKeys(container, isOpen, grade) {
  container.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLTextAreaElement) return;
    const name = KEYS[event.key];
    if (name && isOpen()) {
      event.preventDefault();
      grade(name);
    }
  });
}

// Card text as the review page shows it: line breaks, inline `code` and fenced code blocks,
// always inserted as text, never as HTML.
function renderText(container, text) {
  container.replaceChildren();
  let prose = [];
  let code = null;
  let fence = null;

  const flushProse = () => {
    if (!prose.length) return;
    prose.join("\n").split(/(`[^`\n]+`)/).forEach((part, index) => {
      if (index % 2 === 1) container.append(make("code", "", part.slice(1, -1)));
      else if (part) container.append(part);
    });
    prose = [];
  };

  for (const line of text.split("\n")) {
    if (code) {
      if (line.startsWith(fence)) {
        const pre = make("pre");
        pre.append(make("code", "", code.join("\n")));
        container.append(pre);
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
  if (code) {
    const pre = make("pre");
    pre.append(make("code", "", code.join("\n")));
    container.append(pre);
  }
  flushProse();
}

// 1. The opening card: answer it, grade it, and see when it would come back.

function setupHero() {
  const card = $("hero-card");
  const actions = $("hero-actions");
  const reveal = $("hero-reveal");
  const answer = $("hero-answer");
  const grading = $("hero-grade");
  const result = $("hero-result");
  const resultText = $("hero-result-text");

  const EASE_NOTE = {
    again: "Again also lowered the card’s ease, so its gaps grow more slowly than after Good.",
    hard: "Hard lowered the card’s ease, so its gaps grow a little more slowly than after Good.",
    good: "",
    easy: "Easy raised the card’s ease, so its gaps grow faster than after Good.",
  };

  reveal.addEventListener("click", () => {
    actions.hidden = true;
    answer.hidden = false;
    grading.hidden = false;
    answer.focus({ preventScroll: true });
  });

  const grade = (name) => {
    // The same calls the review page makes: one answer today, then Good on each due day after.
    let state = review(undefined, name, today());
    const gaps = [];
    for (let i = 0; i < 3; i += 1) {
      state = review(state, "good", state.due);
      gaps.push(state.interval);
    }
    const first =
      name === "again"
        ? `Recall Lab would bring this card back a few cards later in this session, and again tomorrow. Answer Good from then on and it waits ${series(gaps)} days.`
        : `Recall Lab would show you this card again tomorrow. Answer Good each time after that and it waits ${series(gaps)} days.`;
    resultText.textContent = [`You chose ${NAMES[name]}.`, first, EASE_NOTE[name]].filter(Boolean).join(" ");
    result.dataset.grade = name;
    grading.hidden = true;
    result.hidden = false;
    result.focus({ preventScroll: true });
  };

  for (const button of grading.querySelectorAll("button[data-grade]")) {
    button.addEventListener("click", () => grade(button.dataset.grade));
  }
  gradeKeys(card, () => !grading.hidden, grade);

  $("hero-restart").addEventListener("click", () => {
    result.hidden = true;
    grading.hidden = true;
    answer.hidden = true;
    actions.hidden = false;
    reveal.focus();
  });
}

// 2. Notes to cards: the real parser and the same check `npm run check` runs.

const NOTES_COURSE = "intro-to-psychology";
const NOTES_FILE = `courses/${NOTES_COURSE}/memory.md`;

function checkNotes(text) {
  const { cards, problems } = parseNotes(text, { course: NOTES_COURSE, file: NOTES_FILE });
  // Repeated questions are found across a whole course in lib/deck.js; one file is enough here.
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
  return { title: courseTitle(text, NOTES_COURSE), cards: unique, problems };
}

function setupNotes() {
  const area = $("notes-text");
  const gutter = $("gutter");
  const list = $("cardlist");
  const heading = $("cards-title");
  const output = $("check-output");
  const status = $("check-status");
  let lastSummary = "";

  const update = () => {
    const text = area.value;
    const { title, cards, problems } = checkNotes(text);
    const bad = new Set(problems.map((problem) => problem.line));

    const numbers = document.createDocumentFragment();
    const lines = text.split("\n").length;
    for (let line = 1; line <= lines; line += 1) numbers.append(make("span", bad.has(line) ? "bad" : "", String(line)));
    gutter.replaceChildren(numbers);
    gutter.scrollTop = area.scrollTop;

    heading.textContent = plural(cards.length, "card");
    list.replaceChildren(
      ...cards.map((card) => {
        const item = make("li", "minicard");
        const place = make("p", "minicard-place");
        place.append(
          make("span", "", card.topic ? `${title} › ${card.topic}` : title),
          make("span", "minicard-source", card.source.split("/").pop()),
        );
        const question = make("div", "minicard-q");
        const answer = make("div", "minicard-a");
        renderText(question, card.question);
        renderText(answer, card.answer);
        item.append(place, question, answer);
        return item;
      }),
    );
    if (!cards.length) {
      list.append(make("li", "empty", "No cards yet. Add a line beginning with Q: and, under it, one beginning with A:."));
    }

    // The same lines `npm run check` prints.
    const summary = `1 course, ${plural(cards.length, "card")}`;
    output.replaceChildren(
      ...problems.map((problem) => make("span", "problem", `${problem.file}:${problem.line}  ${problem.message}\n`)),
      problems.length ? `\n${summary}. Fix ${plural(problems.length, "problem")} above.` : `${summary}. No problems found.`,
    );
    const said = problems.length
      ? `${summary}, ${plural(problems.length, "problem")}: ${problems.map((p) => `line ${p.line}, ${p.message}`).join(" ")}`
      : `${summary}, no problems.`;
    if (said !== lastSummary) status.textContent = lastSummary = said;
  };

  let pending = 0;
  area.addEventListener("input", () => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(update);
  });
  area.addEventListener("scroll", () => {
    gutter.scrollTop = area.scrollTop;
  });
  $("notes-reset").addEventListener("click", () => {
    area.value = area.defaultValue;
    area.scrollTop = 0;
    update();
    area.focus();
  });

  // Show the first result without announcing it; later changes are announced.
  update();
  status.textContent = "";
}

// 3. The spacing ruler: one card graded through a run of reviews by the SM-2 scheduler.

const SVG = "http://www.w3.org/2000/svg";
const MAX_REVIEWS = 10;

function svg(tag, attributes, text) {
  const node = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

/** A round step near `raw`: 1, 2, 2.5 or 5 times a power of ten. */
function niceStep(raw) {
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((step) => step >= raw);
}

/** The cubic from p0 to p3, cut off at t (0–1), as a path. */
function partialCubic([x0, y0, x1, y1, x2, y2, x3, y3], t) {
  const mix = (a, b) => a + (b - a) * t;
  const [ax, ay, bx, by, cx, cy] = [mix(x0, x1), mix(y0, y1), mix(x1, x2), mix(y1, y2), mix(x2, x3), mix(y2, y3)];
  const [dx, dy, ex, ey] = [mix(ax, bx), mix(ay, by), mix(bx, cx), mix(by, cy)];
  const r = (n) => Math.round(n * 10) / 10;
  return `M${r(x0)} ${r(y0)}C${r(ax)} ${r(ay)} ${r(dx)} ${r(dy)} ${r(mix(dx, ex))} ${r(mix(dy, ey))}`;
}

function setupRuler() {
  const panel = $("ruler").closest(".instrument");
  const ruler = $("ruler");
  const buttons = [...document.querySelectorAll("#ruler-grades button")];
  const start = today();
  let history = [];
  let end = 30;
  let frame = 0;

  const latest = () => history.at(-1)?.state;
  const dayOf = (day) => daysBetween(start, day);
  const wanted = () => {
    const want = Math.max(30, (latest() ? dayOf(latest().due) : 0) * 1.08);
    const step = niceStep(want / 6);
    return Math.ceil(want / step) * step;
  };

  function draw(grow = 1) {
    const width = ruler.clientWidth || 640;
    const height = ruler.clientHeight || 240;
    const left = 12;
    const right = 22;
    const axis = height - 44;
    const ceiling = 26;
    const x = (day) => left + (day / end) * (width - left - right);
    const nodes = [];

    ruler.setAttribute("viewBox", `0 0 ${width} ${height}`);
    nodes.push(svg("line", { class: "axis", x1: left, x2: width - right, y1: axis, y2: axis }));
    const step = niceStep(end / (width < 480 ? 4 : 7));
    for (let day = 0; day <= end + 1e-6; day += step) {
      const at = x(day);
      nodes.push(svg("line", { class: "tick", x1: at, x2: at, y1: axis, y2: axis + 6 }));
      nodes.push(svg("text", { class: "tick-label", x: at, y: axis + 21 }, Math.round(day).toLocaleString()));
    }
    nodes.push(svg("text", { class: "caption", x: left, y: height - 3 }, "Days since the first review"));

    history.forEach(({ day, grade, state }, index) => {
      const x1 = x(dayOf(day));
      const x2 = x(dayOf(state.due));
      const span = x2 - x1;
      const rise = Math.min(axis - ceiling, 8 + span * 0.42);
      const lift = axis - (rise * 4) / 3;
      const t = index === history.length - 1 ? grow : 1;
      nodes.push(svg("path", { class: "arc", "data-grade": grade, d: partialCubic([x1, axis, x1, lift, x2, lift, x2, axis], t) }));
      if (t === 1 && span >= 20) {
        const label = span >= 58 ? plural(state.interval, "day") : String(state.interval);
        nodes.push(svg("text", { class: "arc-label", x: (x1 + x2) / 2, y: axis - rise - 8 }, label));
      }
      nodes.push(svg("circle", { class: "dot", cx: x1, cy: axis, r: 4 }));
    });

    const last = latest();
    if (!last || grow === 1) nodes.push(svg("circle", { class: "next", cx: x(last ? dayOf(last.due) : 0), cy: axis, r: 5.5 }));
    ruler.replaceChildren(...nodes);
  }

  function animate() {
    cancelAnimationFrame(frame);
    const from = end;
    const to = wanted();
    if (!motion.matches) {
      end = to;
      draw();
      return;
    }
    const began = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - began) / 650);
      const eased = 1 - (1 - t) ** 3;
      end = from + (to - from) * eased;
      draw(eased);
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  }

  function describe() {
    const last = latest();
    if (last) {
      const sameYear = last.due.slice(0, 4) === start.slice(0, 4);
      const date = formatDay(last.due, { weekday: "short", day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
      $("read-next").replaceChildren(date, make("small", "", `${plural(last.interval, "day")} after review ${history.length}`));
    } else {
      $("read-next").replaceChildren("Today", make("small", "", "the card is new"));
    }
    $("read-count").textContent = history.length;
    $("read-ease").textContent = (last?.ease ?? START_EASE).toFixed(2);
    $("read-lapses").textContent = last?.lapses ?? 0;

    $("hops").replaceChildren(
      ...history.map(({ day, grade, state }) => {
        const item = make("li");
        item.dataset.grade = grade;
        item.append(make("b", "", `Day ${dayOf(day).toLocaleString()}`), ` ${NAMES[grade]}, back in ${plural(state.interval, "day")}`);
        return item;
      }),
    );

    const full = history.length >= MAX_REVIEWS;
    for (const button of buttons) button.disabled = full;
    $("ruler-note").textContent = full
      ? `That’s ${MAX_REVIEWS} reviews. Start over to try another run of answers.`
      : !last
        ? "A new card. Grade its first review."
        : history.at(-1).grade === "again"
          ? "Again also brings the card back a few cards later in the same session, so you see the answer while it is fresh."
          : "";
  }

  const grade = (name) => {
    if (history.length >= MAX_REVIEWS) return;
    const last = latest();
    const day = last ? last.due : start;
    history = [...history, { day, grade: name, state: review(last, name, day) }];
    describe();
    animate();
  };

  for (const button of buttons) button.addEventListener("click", () => grade(button.dataset.grade));
  gradeKeys(panel, () => true, grade);
  $("ruler-reset").addEventListener("click", () => {
    history = [];
    describe();
    animate();
  });

  // Start with the run the README describes: Good four times.
  for (let i = 0; i < 4; i += 1) {
    const last = latest();
    const day = last ? last.due : start;
    history.push({ day, grade: "good", state: review(last, "good", day) });
  }
  end = wanted();
  describe();
  draw();
  new ResizeObserver(() => {
    if (!frame) draw();
  }).observe(ruler);
}

// 4. Mixing courses: the session builder's own interleave().

const COURSES = [
  { id: "psychology", name: "Psychology", letter: "P", cards: 4 },
  { id: "statistics", name: "Statistics", letter: "S", cards: 3 },
  { id: "biology", name: "Biology", letter: "B", cards: 3 },
];

function chip(card) {
  const course = COURSES.find((c) => c.id === card.course);
  const item = make("li", "chip");
  item.dataset.course = card.course;
  item.dataset.id = card.id;
  const visible = make("span", "", card.id);
  visible.setAttribute("aria-hidden", "true");
  item.append(visible, make("span", "visually-hidden", `${course.name} card ${card.id.slice(1)}`));
  return item;
}

function setupMix() {
  const cards = COURSES.flatMap((course) =>
    Array.from({ length: course.cards }, (_, i) => ({ id: `${course.letter}${i + 1}`, course: course.id })),
  );
  const orders = { blocked: cards, mixed: interleave(cards) };
  const queue = $("queue");
  const note = $("queue-note");

  $("lanes").replaceChildren(
    ...COURSES.map((course) => {
      const lane = make("div", "lane");
      const chips = make("ul", "chips");
      chips.setAttribute("aria-label", `${course.name} cards`);
      chips.append(...cards.filter((card) => card.course === course.id).map(chip));
      lane.append(make("p", "lane-name", course.name), chips);
      return lane;
    }),
  );

  const show = (name, animate) => {
    const order = orders[name];
    const before = new Map([...queue.children].map((node) => [node.dataset.id, node.getBoundingClientRect()]));
    const existing = new Map([...queue.children].map((node) => [node.dataset.id, node]));
    const items = order.map((card) => existing.get(card.id) ?? chip(card));
    queue.replaceChildren(...items);
    if (animate && motion.matches) {
      for (const node of items) {
        const old = before.get(node.dataset.id);
        const now = node.getBoundingClientRect();
        const dx = old.left - now.left;
        const dy = old.top - now.top;
        if (dx || dy) {
          node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
            duration: 450,
            easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
          });
        }
      }
    }
    let changes = 0;
    for (let i = 1; i < order.length; i += 1) if (order[i].course !== order[i - 1].course) changes += 1;
    note.textContent =
      name === "mixed"
        ? `The course changes ${plural(changes, "time")} in ${order.length} cards, so each card starts with working out which course it belongs to.`
        : `The course changes only ${plural(changes, "time")} in ${order.length} cards: every Psychology card comes before the first Statistics card.`;
  };

  for (const input of document.querySelectorAll('input[name="order"]')) {
    input.addEventListener("change", () => show(input.value, true));
  }
  show(document.querySelector('input[name="order"]:checked').value, false);
}

// 5. Copying the start commands

function setupCopy() {
  const button = $("copy-commands");
  const status = $("copy-status");
  const commands = $("commands");
  let timer = 0;

  button.addEventListener("click", async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(commands.textContent);
      button.textContent = "Copied";
      status.textContent = "Commands copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(commands);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      button.textContent = "Selected: copy with your keyboard";
      status.textContent = "The commands are selected. Copy them with your keyboard.";
    }
    timer = setTimeout(() => {
      button.textContent = "Copy commands";
      status.textContent = "";
    }, 2500);
  });
}

for (const setup of [setupHero, setupNotes, setupRuler, setupMix, setupCopy]) {
  try {
    setup();
  } catch (error) {
    console.error(error);
  }
}
