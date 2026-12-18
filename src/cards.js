// Turns Markdown notes into question-and-answer cards.
// Runs unchanged in Node and in the browser: no imports beyond this folder.

import { fnv1a } from "./hash.js";

const FENCE = /^(```|~~~)/;
const HEADING = /^#{1,6}\s+(.+?)(?:\s+#+)?\s*$/;
const QUESTION = /^Q:\s?/;
const ANSWER = /^A:\s?/;

// Case and spacing changes keep a card's progress; changing the words starts a new card.
export function cardId(course, question) {
  const normalized = question.replace(/\s+/g, " ").trim().toLowerCase();
  return `${course}-${fnv1a(normalized)}`;
}

/**
 * Reads one notes file.
 * A card starts with a line beginning "Q:" and its answer with a line beginning "A:".
 * Both may run over several lines; a blank line or a heading ends the card.
 * Fenced code inside a card belongs to it; fenced code elsewhere is ignored.
 */
export function parseNotes(text, { course, file }) {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const cards = [];
  const problems = [];
  let topic = "";
  let fence = null;
  let open = null;

  const problem = (line, message) => problems.push({ file, line, message });

  const close = () => {
    if (!open) return;
    const question = open.question.join("\n").trim();
    const answer = open.answer ? open.answer.join("\n").trim() : "";
    if (!open.answer) {
      problem(open.line, "This question has no answer. Start the answer on a line beginning with A:");
    } else if (!question) {
      problem(open.line, "This card has an answer but an empty question.");
    } else if (!answer) {
      problem(open.answerLine, "This question has an empty answer.");
    } else {
      cards.push({
        id: cardId(course, question),
        course,
        topic: open.topic,
        question,
        answer,
        source: `${file}:${open.line}`,
      });
    }
    open = null;
  };

  lines.forEach((raw, index) => {
    const line = index + 1;
    const text = raw.replace(/\s+$/, "");

    if (fence) {
      if (text.startsWith(fence)) fence = null;
      if (open) (open.answer ?? open.question).push(text);
      return;
    }

    const fenceStart = text.match(FENCE);
    if (fenceStart) {
      fence = fenceStart[1];
      if (open) (open.answer ?? open.question).push(text);
      return;
    }

    if (text === "") {
      close();
      return;
    }

    const heading = text.match(HEADING);
    if (heading) {
      close();
      topic = heading[1];
      return;
    }

    if (QUESTION.test(text)) {
      close();
      open = { line, topic, question: [text.replace(QUESTION, "")], answer: null };
      return;
    }

    if (ANSWER.test(text)) {
      if (!open) {
        problem(line, "This answer has no question above it. Start the question on a line beginning with Q:");
      } else if (open.answer) {
        problem(line, "This card already has an answer. Leave a blank line before the next card.");
      } else {
        open.answer = [text.replace(ANSWER, "")];
        open.answerLine = line;
      }
      return;
    }

    if (open) (open.answer ?? open.question).push(text);
  });

  if (fence && open) problem(open.line, "A code block in this card is never closed.");
  close();
  return { cards, problems };
}

// The first level-one heading names a course; without one, the folder name does.
export function courseTitle(text, fallback) {
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const match = line.match(/^#\s+(.+?)(?:\s+#+)?\s*$/);
    if (match) return match[1];
  }
  return fallback;
}
