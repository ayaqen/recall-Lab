import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatProblem, loadDeck } from "../lib/deck.js";
import { createLabServer } from "../lib/server.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, "fixtures");
const repoRoot = path.resolve(here, "..");

test("loads course folders, skips _ folders and reports problems with file and line", async () => {
  const deck = await loadDeck(path.join(fixtures, "courses"), { root: fixtures });
  assert.deepEqual(deck.courses, [{ id: "biology-101", title: "Introductory Biology", cards: 2 }]);
  assert.deepEqual(
    deck.cards.map((card) => [card.topic, card.question, card.source]),
    [
      ["Cells", "What organelle makes most of a cell's ATP?", "courses/biology-101/README.md:5"],
      ["Glycolysis", "Where does glycolysis happen?", "courses/biology-101/week-2/respiration.md:3"],
    ],
  );
  assert.deepEqual(deck.problems.map(formatProblem), [
    "courses/Bad_Name  Course folder names use lowercase letters, digits and hyphens, like intro-to-psychology.",
    "courses/biology-101/week-2/respiration.md:6  This answer has no question above it. Start the question on a line beginning with Q:",
    "courses/biology-101/week-2/respiration.md:8  This question repeats one at courses/biology-101/README.md:5. Reword one of them so each card is unique.",
  ]);
});

test("the starter course has no problems", async () => {
  const deck = await loadDeck(path.join(repoRoot, "courses"), { root: repoRoot });
  assert.deepEqual(deck.problems, []);
  assert.ok(deck.cards.length >= 10);
});

async function withServer(run) {
  const server = createLabServer({ repoRoot });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await run(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("the local server serves the page, the shared modules and a fresh deck", async () => {
  await withServer(async (base) => {
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type"), /text\/html/);
    assert.match(await page.text(), /<title>Recall Lab<\/title>/);

    const module = await fetch(`${base}/src/schedule.js`);
    assert.equal(module.status, 200);
    assert.match(module.headers.get("content-type"), /javascript/);

    const deck = await (await fetch(`${base}/deck.json`)).json();
    assert.ok(deck.cards.length > 0);
    assert.deepEqual(deck.problems, []);
  });
});

test("the local server refuses paths outside its folders and other methods", async () => {
  await withServer(async (base) => {
    for (const probe of ["/../package.json", "/src/../../package.json", "/%2e%2e/package.json", "/missing.html", "/courses/README.md"]) {
      const response = await fetch(`${base}${probe}`);
      assert.equal(response.status, 404, probe);
    }
    assert.equal((await fetch(`${base}/`, { method: "POST" })).status, 405);
  });
});
