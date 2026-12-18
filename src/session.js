// Chooses today's cards: everything due, then a few new ones, mixed across courses.

import { addDays, daysBetween } from "./schedule.js";
import { newCardsToday } from "./progress.js";

/** Round-robin across courses, keeping each course's own order (interleaved practice). */
export function interleave(cards) {
  const byCourse = new Map();
  for (const card of cards) {
    if (!byCourse.has(card.course)) byCourse.set(card.course, []);
    byCourse.get(card.course).push(card);
  }
  const lanes = [...byCourse.values()];
  const mixed = [];
  for (let i = 0; mixed.length < cards.length; i += 1) {
    for (const lane of lanes) if (i < lane.length) mixed.push(lane[i]);
  }
  return mixed;
}

export function inCourse(deck, course) {
  return course === "all" ? deck.cards : deck.cards.filter((card) => card.course === course);
}

/** Card ids for today's session, due reviews first (most overdue first), then new cards. */
export function buildQueue(deck, progress, { day, course = "all", newPerDay = 10 }) {
  const cards = inCourse(deck, course);
  const due = cards
    .filter((card) => progress.cards[card.id] && progress.cards[card.id].due <= day)
    .sort((a, b) => progress.cards[a.id].due.localeCompare(progress.cards[b.id].due));
  const room = Math.max(0, newPerDay - newCardsToday(progress, day));
  const fresh = interleave(cards.filter((card) => !progress.cards[card.id])).slice(0, room);
  return [...interleave(due), ...fresh].map((card) => card.id);
}

/** Puts a forgotten card back a few places later so it returns in this session. */
export function requeue(queue, cardId, gap = 3) {
  const rest = queue.filter((id) => id !== cardId);
  rest.splice(Math.min(gap, rest.length), 0, cardId);
  return rest;
}

/** The first day after `day` with a review due, or null. */
export function nextReview(deck, progress, { day, course = "all" }) {
  let next = null;
  for (const card of inCourse(deck, course)) {
    const state = progress.cards[card.id];
    if (state && state.due > day && (next === null || state.due < next)) next = state.due;
  }
  return next;
}

/** Per-course numbers for the courses table. Recall rate counts answers other than Again. */
export function courseStats(deck, progress, { day, windowDays = 30 }) {
  const since = addDays(day, -(windowDays - 1));
  const courseOf = new Map(deck.cards.map((card) => [card.id, card.course]));
  const answers = new Map();
  for (const entry of progress.log) {
    const course = courseOf.get(entry.id);
    if (!course || entry.day < since || daysBetween(entry.day, day) < 0) continue;
    const tally = answers.get(course) ?? { total: 0, recalled: 0 };
    tally.total += 1;
    if (entry.grade !== "again") tally.recalled += 1;
    answers.set(course, tally);
  }

  return deck.courses.map((course) => {
    const cards = deck.cards.filter((card) => card.course === course.id);
    const studied = cards.filter((card) => progress.cards[card.id]);
    const tally = answers.get(course.id);
    return {
      id: course.id,
      title: course.title,
      cards: cards.length,
      studied: studied.length,
      due: studied.filter((card) => progress.cards[card.id].due <= day).length,
      recallRate: tally ? tally.recalled / tally.total : null,
    };
  });
}
