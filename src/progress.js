// What the learner has done: one schedule per card and a log of answers.
// Kept in the browser; exported and imported as JSON.

import { GRADES, addDays, isDay, review } from "./schedule.js";

export const PROGRESS_VERSION = 1;
const LOG_DAYS = 365;

export function emptyProgress() {
  return { version: PROGRESS_VERSION, cards: {}, log: [], introduced: { day: null, count: 0 } };
}

export function newCardsToday(progress, day) {
  return progress.introduced.day === day ? progress.introduced.count : 0;
}

/** Records one answer and returns new progress plus the card's new schedule. */
export function recordAnswer(progress, cardId, grade, day) {
  const before = progress.cards[cardId];
  const after = review(before, grade, day);
  const introduced = before
    ? progress.introduced
    : { day, count: newCardsToday(progress, day) + 1 };
  const oldest = addDays(day, -LOG_DAYS);
  const log = progress.log.filter((entry) => entry.day >= oldest);
  log.push({ id: cardId, day, grade });
  return {
    progress: { ...progress, cards: { ...progress.cards, [cardId]: after }, log, introduced },
    state: after,
  };
}

/** Checks a parsed JSON value before it replaces the learner's progress. */
export function readProgress(value) {
  const fail = (why) => {
    throw new Error(`This file is not Recall Lab progress: ${why}`);
  };
  if (!value || typeof value !== "object" || Array.isArray(value)) fail("it is not a JSON object.");
  if (value.version !== PROGRESS_VERSION) fail(`expected version ${PROGRESS_VERSION}, found ${JSON.stringify(value.version)}.`);
  if (!value.cards || typeof value.cards !== "object" || Array.isArray(value.cards)) fail("cards is missing.");
  if (!Array.isArray(value.log)) fail("log is missing.");

  for (const [id, state] of Object.entries(value.cards)) {
    const ok =
      state &&
      Number.isInteger(state.reps) && state.reps >= 0 &&
      Number.isInteger(state.interval) && state.interval >= 0 &&
      Number.isInteger(state.lapses) && state.lapses >= 0 &&
      typeof state.ease === "number" && state.ease >= 1 && state.ease <= 5 &&
      isDay(state.due) && isDay(state.last);
    if (!ok) fail(`card ${id} has an invalid schedule.`);
  }
  for (const entry of value.log) {
    if (!entry || typeof entry.id !== "string" || !isDay(entry.day) || !GRADES.includes(entry.grade)) {
      fail("an entry in log is invalid.");
    }
  }

  const introduced = value.introduced ?? {};
  return {
    version: PROGRESS_VERSION,
    cards: value.cards,
    log: value.log,
    introduced: {
      day: isDay(introduced.day) ? introduced.day : null,
      count: Number.isInteger(introduced.count) && introduced.count >= 0 ? introduced.count : 0,
    },
  };
}
