// The landing page's demo logic. It is plain JavaScript (no React), so these tests run without
// the landing page's packages.

import { test } from "node:test";
import assert from "node:assert/strict";
import { formatProblem } from "../lib/deck.js";
import { interleave } from "../src/session.js";
import {
  MAX_REVIEWS,
  NOTES_FILE,
  SAMPLE_NOTES,
  addReview,
  axisEnd,
  checkNotes,
  courseChanges,
  heroOutcome,
  mixingNote,
  mixingOrders,
  niceStep,
  offset,
  partialCubic,
  plural,
  rulerNote,
  runOf,
  series,
  textParts,
} from "../landing/src/lib/demos.js";

test("the opening card reports the gaps the scheduler gives after each first answer", () => {
  const gaps = (grade) => heroOutcome(grade, "2026-03-02").gaps;
  assert.deepEqual(gaps("good"), [6, 15, 38]);
  assert.deepEqual(gaps("again"), [1, 6, 12]);
  assert.deepEqual(gaps("hard"), [6, 14, 33]);
  assert.deepEqual(gaps("easy"), [6, 16, 42]);
  assert.equal(
    heroOutcome("good", "2026-03-02").text,
    "You chose Good. Recall Lab would show you this card again tomorrow. Answer Good each time after that and it waits 6, 15, then 38 days.",
  );
  assert.match(heroOutcome("again", "2026-03-02").text, /a few cards later in this session.*lowered the card’s ease/);
});

test("the sample notes make three cards and pass the check", () => {
  const result = checkNotes(SAMPLE_NOTES);
  assert.equal(result.title, "Intro to Psychology");
  assert.deepEqual(
    result.cards.map((card) => [card.topic, card.source.split("/").pop()]),
    [
      ["Memory", "memory.md:8"],
      ["Memory", "memory.md:12"],
      ["Studying", "memory.md:18"],
    ],
  );
  assert.deepEqual(result.problems, []);
  assert.deepEqual(result.output, [{ problem: false, text: "1 course, 3 cards. No problems found." }]);
});

test("the notes check prints what npm run check prints", () => {
  const noAnswer = checkNotes(SAMPLE_NOTES.replace("A: Recall. You have", "Recall. You have"));
  assert.deepEqual([...noAnswer.badLines], [8]);
  assert.deepEqual(
    noAnswer.output.map((line) => line.text),
    [`${formatProblem(noAnswer.problems[0])}\n`, "\n1 course, 2 cards. Fix 1 problem above."],
  );
  assert.equal(noAnswer.problems[0].file, NOTES_FILE);

  const repeated = checkNotes(`${SAMPLE_NOTES}\nQ: What is the serial position   effect?\nA: Again.\n`);
  assert.equal(repeated.cards.length, 3);
  assert.equal(
    formatProblem(repeated.problems[0]),
    `${NOTES_FILE}:22  This question repeats one at ${NOTES_FILE}:12. Reword one of them so each card is unique.`,
  );
  assert.match(repeated.announcement, /^1 course, 3 cards, 1 problem: line 22/);

  assert.equal(checkNotes("").cards.length, 0);
  assert.equal(checkNotes("").announcement, "1 course, 0 cards, no problems.");
});

test("card text splits into plain text, inline code and code blocks", () => {
  assert.deepEqual(textParts("Use `len(xs)` here.\n```python\nfor x in xs:\n    print(x)\n```\nDone."), [
    { type: "text", value: "Use " },
    { type: "code", value: "len(xs)" },
    { type: "text", value: " here." },
    { type: "block", value: "for x in xs:\n    print(x)" },
    { type: "text", value: "Done." },
  ]);
  assert.deepEqual(textParts("~~~\nopen"), [{ type: "block", value: "open" }]);
});

test("the spacing ruler runs one card through SM-2 on each due day", () => {
  const run = runOf(["good", "good", "good", "good"]);
  assert.deepEqual(run.map(({ state }) => state.interval), [1, 6, 15, 38]);
  assert.deepEqual(run.map(({ day }) => offset(day)), [0, 1, 7, 22]);
  assert.equal(axisEnd(run), 80); // due on day 60, plus room, rounded up to a step of 20
  assert.equal(axisEnd([]), 30);

  const mixed = runOf(["good", "again", "good", "hard", "easy"]);
  assert.deepEqual(mixed.map(({ state }) => state.interval), [1, 1, 1, 6, 11]);
  assert.equal(mixed.at(-1).state.ease, 1.92);
  assert.equal(mixed.at(-1).state.lapses, 1);

  const full = runOf(Array(MAX_REVIEWS).fill("good"));
  assert.equal(addReview(full, "good"), full);
  assert.match(rulerNote(full), /Start over/);
  assert.match(rulerNote([]), /new card/);
  assert.match(rulerNote(runOf(["again"])), /same session/);
  assert.equal(rulerNote(run), "");
});

test("ruler helpers pick round steps and draw partial arcs", () => {
  assert.equal(niceStep(5), 5);
  assert.equal(niceStep(7), 10);
  assert.equal(niceStep(1600), 2000);
  assert.equal(niceStep(2300), 2500);
  const arc = [0, 100, 0, 0, 100, 0, 100, 100];
  assert.equal(partialCubic(arc, 1), "M0 100C0 0 100 0 100 100");
  assert.equal(partialCubic(arc, 0), "M0 100C0 100 0 100 0 100");
});

test("mixing uses the session builder's interleave and counts course changes", () => {
  const { cards, blocked, mixed } = mixingOrders();
  assert.equal(cards.length, 10);
  assert.deepEqual(mixed, interleave(cards));
  assert.deepEqual(mixed.map((card) => card.id).join(" "), "P1 S1 B1 P2 S2 B2 P3 S3 B3 P4");
  assert.equal(courseChanges(blocked), 2);
  assert.equal(courseChanges(mixed), 9);
  assert.match(mixingNote("mixed", mixed), /changes 9 times in 10 cards/);
  assert.match(mixingNote("blocked", blocked), /changes only 2 times/);
});

test("word helpers", () => {
  assert.equal(plural(1, "day"), "1 day");
  assert.equal(plural(12000, "day"), "12,000 days");
  assert.equal(series([6, 15, 38]), "6, 15, then 38");
  assert.equal(series([4]), "4");
});
