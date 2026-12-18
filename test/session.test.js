import { test } from "node:test";
import assert from "node:assert/strict";
import { emptyProgress, newCardsToday, readProgress, recordAnswer } from "../src/progress.js";
import { buildQueue, courseStats, interleave, nextReview, requeue } from "../src/session.js";

const card = (course, n) => ({ id: `${course}-${n}`, course, topic: "", question: `${course} ${n}`, answer: "a" });
const deck = {
  courses: [
    { id: "bio", title: "Biology", cards: 3 },
    { id: "psy", title: "Psychology", cards: 2 },
  ],
  cards: [card("bio", 1), card("bio", 2), card("bio", 3), card("psy", 1), card("psy", 2)],
};

function answered(answers) {
  let progress = emptyProgress();
  for (const [id, grade, day] of answers) progress = recordAnswer(progress, id, grade, day).progress;
  return progress;
}

test("interleave alternates courses and keeps each course's order", () => {
  assert.deepEqual(interleave(deck.cards).map((c) => c.id), ["bio-1", "psy-1", "bio-2", "psy-2", "bio-3"]);
});

test("a first session shows new cards up to the daily limit, mixed across courses", () => {
  const queue = buildQueue(deck, emptyProgress(), { day: "2026-01-01", newPerDay: 3 });
  assert.deepEqual(queue, ["bio-1", "psy-1", "bio-2"]);
});

test("due reviews come first, most overdue first, and new cards fill the remaining daily room", () => {
  const progress = answered([
    ["bio-1", "good", "2026-01-01"],
    ["psy-1", "good", "2026-01-02"],
    ["bio-2", "good", "2026-01-03"],
  ]);
  assert.equal(newCardsToday(progress, "2026-01-03"), 1);
  const queue = buildQueue(deck, progress, { day: "2026-01-03", newPerDay: 2 });
  // bio-1 was due on Jan 2 and psy-1 on Jan 3; bio-2 is due tomorrow. One new card is left for today.
  assert.deepEqual(queue, ["bio-1", "psy-1", "bio-3"]);
});

test("a course filter limits the session to that course", () => {
  const queue = buildQueue(deck, emptyProgress(), { day: "2026-01-01", course: "psy", newPerDay: 10 });
  assert.deepEqual(queue, ["psy-1", "psy-2"]);
});

test("requeue moves a forgotten card a few places back", () => {
  assert.deepEqual(requeue(["a", "b", "c", "d", "e"], "a"), ["b", "c", "d", "a", "e"]);
  assert.deepEqual(requeue(["a", "b"], "a"), ["b", "a"]);
  assert.deepEqual(requeue(["a"], "a"), ["a"]);
});

test("nextReview finds the earliest future due date", () => {
  const progress = answered([
    ["bio-1", "good", "2026-01-01"],
    ["psy-1", "good", "2026-01-01"],
    ["psy-1", "good", "2026-01-02"],
  ]);
  assert.equal(nextReview(deck, progress, { day: "2026-01-02" }), "2026-01-08");
  assert.equal(nextReview(deck, progress, { day: "2026-01-01" }), "2026-01-02");
  assert.equal(nextReview(deck, emptyProgress(), { day: "2026-01-01" }), null);
});

test("course stats count studied and due cards and the recall rate over 30 days", () => {
  const progress = answered([
    ["bio-1", "again", "2025-11-01"],
    ["bio-1", "good", "2026-01-01"],
    ["bio-2", "again", "2026-01-01"],
    ["bio-2", "good", "2026-01-01"],
  ]);
  const [bio, psy] = courseStats(deck, progress, { day: "2026-01-02" });
  assert.deepEqual(bio, { id: "bio", title: "Biology", cards: 3, studied: 2, due: 2, recallRate: 2 / 3 });
  assert.equal(psy.recallRate, null);
});

test("the log keeps a year of answers", () => {
  const progress = answered([
    ["bio-1", "good", "2024-12-01"],
    ["bio-1", "good", "2026-01-01"],
  ]);
  assert.deepEqual(progress.log.map((e) => e.day), ["2026-01-01"]);
});

test("readProgress accepts exported progress and rejects anything else", () => {
  const saved = JSON.parse(JSON.stringify(answered([["bio-1", "good", "2026-01-01"]])));
  assert.deepEqual(readProgress(saved), saved);
  assert.deepEqual(readProgress({ ...saved, introduced: undefined }).introduced, { day: null, count: 0 });
  assert.throws(() => readProgress([]), /not a JSON object/);
  assert.throws(() => readProgress({ ...saved, version: 2 }), /version/);
  assert.throws(() => readProgress({ ...saved, log: "x" }), /log is missing/);
  assert.throws(
    () => readProgress({ ...saved, cards: { "bio-1": { ...saved.cards["bio-1"], due: "soon" } } }),
    /bio-1 has an invalid schedule/,
  );
  assert.throws(() => readProgress({ ...saved, log: [{ id: "bio-1", day: "2026-01-01", grade: "meh" }] }), /log is invalid/);
});
