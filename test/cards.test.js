import { test } from "node:test";
import assert from "node:assert/strict";
import { cardId, courseTitle, parseNotes } from "../src/cards.js";
import { fnv1a } from "../src/hash.js";

const parse = (text) => parseNotes(text, { course: "bio", file: "courses/bio/notes.md" });

test("fnv1a matches the published 32-bit test vectors", () => {
  assert.equal(fnv1a(""), "811c9dc5");
  assert.equal(fnv1a("a"), "e40c292c");
  assert.equal(fnv1a("foobar"), "bf9cf968");
});

test("card ids ignore case and spacing but not wording", () => {
  assert.equal(cardId("bio", "What is ATP?"), cardId("bio", "  what   is atp? "));
  assert.notEqual(cardId("bio", "What is ATP?"), cardId("bio", "What is ADP?"));
  assert.notEqual(cardId("bio", "What is ATP?"), cardId("chem", "What is ATP?"));
  assert.match(cardId("bio", "What is ATP?"), /^bio-[0-9a-f]{8}$/);
});

test("reads a card with the nearest heading as its topic and a source line", () => {
  const { cards, problems } = parse("# Course\n\n## Cells\n\nSome notes.\n\nQ: What is ATP?\nA: The cell's energy currency.\n");
  assert.deepEqual(problems, []);
  assert.equal(cards.length, 1);
  assert.deepEqual(
    { topic: cards[0].topic, question: cards[0].question, answer: cards[0].answer, source: cards[0].source, course: cards[0].course },
    { topic: "Cells", question: "What is ATP?", answer: "The cell's energy currency.", source: "courses/bio/notes.md:7", course: "bio" },
  );
});

test("questions and answers can span lines; a blank line or heading ends the card", () => {
  const { cards } = parse("Q: Name the\nstages.\nA: Glycolysis,\nKrebs cycle.\n## Next\nQ: One\nA: Two\n");
  assert.equal(cards[0].question, "Name the\nstages.");
  assert.equal(cards[0].answer, "Glycolysis,\nKrebs cycle.");
  assert.equal(cards[1].topic, "Next");
});

test("fenced code belongs to the card, blank lines included", () => {
  const text = "Q: Print hello in Python?\nA: Use print.\n```python\nprint('hello')\n\nprint('again')\n```\n\nQ: Next?\nA: Yes.\n";
  const { cards, problems } = parse(text);
  assert.deepEqual(problems, []);
  assert.equal(cards.length, 2);
  assert.equal(cards[0].answer, "Use print.\n```python\nprint('hello')\n\nprint('again')\n```");
});

test("Q: and A: lines inside code blocks outside cards are ignored", () => {
  const { cards, problems } = parse("```markdown\nQ: Example\nA: Example\n```\n\nA: stray\n");
  assert.equal(cards.length, 0);
  assert.equal(problems.length, 1);
  assert.match(problems[0].message, /no question above it/);
  assert.equal(problems[0].line, 6);
});

test("reports a question without an answer, a second answer and empty parts", () => {
  const { cards, problems } = parse("Q: Lonely\n\nQ: Twice\nA: one\nA: two\n\nQ:\nA: answer\n\nQ: blank answer\nA:\n");
  assert.equal(cards.length, 1);
  assert.deepEqual(
    problems.map((p) => [p.line, p.message.split(".")[0]]),
    [
      [1, "This question has no answer"],
      [5, "This card already has an answer"],
      [7, "This card has an answer but an empty question"],
      [11, "This question has an empty answer"],
    ],
  );
});

test("reports a code block left open inside a card", () => {
  const { problems } = parse("Q: Code?\nA: Here\n```js\nconst x = 1;\n");
  assert.equal(problems.length, 1);
  assert.match(problems[0].message, /never closed/);
});

test("handles Windows line endings and closing hashes in headings", () => {
  const { cards } = parse("## Learn C# basics ##\r\nQ: Typed?\r\nA: Yes.\r\n");
  assert.equal(cards[0].topic, "Learn C# basics");
  assert.equal(cards[0].answer, "Yes.");
});

test("a course title comes from the first level-one heading", () => {
  assert.equal(courseTitle("Intro\n## Not this\n# Biology 101\n# Later", "bio"), "Biology 101");
  assert.equal(courseTitle("No heading here", "bio"), "bio");
});
