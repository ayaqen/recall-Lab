import { test } from "node:test";
import assert from "node:assert/strict";
import { MIN_EASE, START_EASE, addDays, daysBetween, isDay, review, today } from "../src/schedule.js";

test("today uses the local calendar date", () => {
  assert.equal(today(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});

test("day arithmetic crosses months, leap days and years", () => {
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(daysBetween("2026-12-17", "2027-01-17"), 31);
  assert.throws(() => addDays("17/12/2026", 1), TypeError);
});

test("isDay rejects impossible dates", () => {
  assert.equal(isDay("2026-02-28"), true);
  assert.equal(isDay("2026-02-30"), false);
  assert.equal(isDay("2026-2-3"), false);
  assert.equal(isDay(null), false);
});

test("SM-2 intervals: 1 day, 6 days, then the previous interval times ease", () => {
  let state = review(undefined, "good", "2026-01-01");
  assert.deepEqual(state, { reps: 1, ease: START_EASE, interval: 1, lapses: 0, due: "2026-01-02", last: "2026-01-01" });
  state = review(state, "good", "2026-01-02");
  assert.equal(state.interval, 6);
  assert.equal(state.due, "2026-01-08");
  state = review(state, "good", "2026-01-08");
  assert.equal(state.interval, 15);
  assert.equal(state.due, "2026-01-23");
});

test("ease moves with each answer as in SM-2 and never drops below 1.3", () => {
  assert.equal(review(undefined, "easy", "2026-01-01").ease, 2.6);
  assert.equal(review(undefined, "good", "2026-01-01").ease, 2.5);
  assert.equal(review(undefined, "hard", "2026-01-01").ease, 2.36);
  assert.equal(review(undefined, "again", "2026-01-01").ease, 1.96);
  let state;
  for (let i = 0; i < 10; i += 1) state = review(state, "again", "2026-01-01");
  assert.equal(state.ease, MIN_EASE);
});

test("Again resets repetitions, comes back tomorrow and counts a lapse only for a learned card", () => {
  const fresh = review(undefined, "again", "2026-01-01");
  assert.equal(fresh.lapses, 0);
  assert.equal(fresh.reps, 0);
  let state = review(undefined, "good", "2026-01-01");
  state = review(state, "good", "2026-01-02");
  state = review(state, "again", "2026-01-08");
  assert.deepEqual([state.reps, state.interval, state.lapses, state.due], [0, 1, 1, "2026-01-09"]);
});

test("the third interval uses the ease from before this answer", () => {
  let state = review(undefined, "good", "2026-01-01");
  state = review(state, "good", "2026-01-02");
  const easy = review(state, "easy", "2026-01-08");
  assert.equal(easy.interval, 15);
  assert.equal(easy.ease, 2.6);
});

test("unknown grades are rejected", () => {
  assert.throws(() => review(undefined, "perfect", "2026-01-01"), RangeError);
});
