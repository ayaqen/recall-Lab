// SuperMemo SM-2 (Woźniak, 1990), with four answer buttons mapped onto its 0–5 scale.
// Days are calendar dates ("2026-12-17") in the learner's own time zone.

export const GRADES = ["again", "hard", "good", "easy"];

const QUALITY = { again: 1, hard: 3, good: 4, easy: 5 };
export const START_EASE = 2.5;
export const MIN_EASE = 1.3;

const pad = (n) => String(n).padStart(2, "0");

export function today(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

function toUtc(day) {
  const match = DAY.exec(day);
  if (!match) throw new TypeError(`Expected a date like 2026-12-17, got ${JSON.stringify(day)}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function isDay(value) {
  if (typeof value !== "string" || !DAY.test(value)) return false;
  const date = new Date(toUtc(value));
  return date.toISOString().slice(0, 10) === value;
}

export function addDays(day, count) {
  return new Date(toUtc(day) + count * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

/**
 * Returns the card's next state after one answer.
 * `state` is undefined for a card seen for the first time.
 */
export function review(state, grade, day) {
  const quality = QUALITY[grade];
  if (quality === undefined) throw new RangeError(`Unknown grade ${JSON.stringify(grade)}`);

  const previous = state ?? { reps: 0, ease: START_EASE, interval: 0, lapses: 0 };
  let { reps, interval, lapses } = previous;

  if (quality < 3) {
    if (reps > 0) lapses += 1;
    reps = 0;
    interval = 1;
  } else {
    reps += 1;
    interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(previous.interval * previous.ease);
  }

  const miss = 5 - quality;
  const ease = Math.max(MIN_EASE, round2(previous.ease + (0.1 - miss * (0.08 + miss * 0.02))));

  return { reps, ease, interval, lapses, due: addDays(day, interval), last: day };
}

function round2(value) {
  return Math.round(value * 100) / 100;
}
