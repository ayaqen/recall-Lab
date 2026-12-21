import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadDeck } from "../lib/deck.js";
import { createStaticServer } from "../lib/server.js";
import { LANDING_IMAGES, buildSite } from "../lib/site.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const landing = (name) => readFileSync(path.join(repoRoot, "landing", name), "utf8");

async function withBuiltSite(run) {
  const out = await mkdtemp(path.join(os.tmpdir(), "recall-lab-site-"));
  try {
    const deck = await loadDeck(path.join(repoRoot, "courses"), { root: repoRoot });
    await buildSite({ repoRoot, out, deck });
    await run(out);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
}

test("the built site has the landing page at its root and the review page under review/", async () => {
  await withBuiltSite(async (out) => {
    const read = (file) => readFileSync(path.join(out, file), "utf8");
    assert.match(read("index.html"), /<h1 id="hero-question">/);
    assert.match(read("review/index.html"), /<title>Recall Lab<\/title>/);
    assert.ok(JSON.parse(read("review/deck.json")).cards.length > 0);
    for (const file of [
      "landing.css",
      "landing.js",
      "src/cards.js",
      "src/schedule.js",
      "src/session.js",
      "review/app.js",
      "review/style.css",
      "review/src/schedule.js",
      "explainer/index.html",
      ".nojekyll",
      ...LANDING_IMAGES.map((name) => `images/${name}`),
    ]) {
      assert.ok(existsSync(path.join(out, file)), file);
    }
  });
});

test("every file the landing page asks for is in the built site", async () => {
  await withBuiltSite(async (out) => {
    const wanted = new Set();
    for (const match of landing("index.html").matchAll(/(?:src|href)="([^"]+)"/g)) wanted.add(match[1]);
    for (const match of landing("landing.css").matchAll(/url\("([^"]+)"\)/g)) wanted.add(match[1]);
    for (const match of landing("landing.js").matchAll(/from "(\.[^"]+)"/g)) wanted.add(match[1]);

    const missing = [...wanted]
      .filter((target) => !/^(?:[a-z]+:|#)/i.test(target))
      .map((target) => (target.endsWith("/") ? `${target}index.html` : target))
      .filter((target) => !existsSync(path.join(out, target)));
    assert.deepEqual(missing, []);
    assert.ok(wanted.has("review/"));
    assert.ok(wanted.has("./src/schedule.js"));
  });
});

test("the landing page's ids are unique and cover every element its script looks up", () => {
  const html = landing("index.html");
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), []);

  const lookedUp = [...landing("landing.js").matchAll(/\$\("([^"]+)"\)/g)].map((match) => match[1]);
  assert.ok(lookedUp.length > 10);
  assert.deepEqual(lookedUp.filter((id) => !ids.includes(id)), []);

  for (const match of html.matchAll(/(?:href="#|aria-(?:labelledby|describedby)=")([^"]+)"/g)) {
    for (const id of match[1].split(" ")) assert.ok(id === "main" ? html.includes('id="main"') : ids.includes(id), id);
  }
});

test("the preview server serves a built folder as GitHub Pages would", async () => {
  await withBuiltSite(async (out) => {
    const server = createStaticServer({ root: out });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const page = await fetch(`${base}/`);
      assert.equal(page.status, 200);
      assert.match(page.headers.get("content-type"), /text\/html/);
      assert.match(await page.text(), /Which helps you remember/);

      const review = await fetch(`${base}/review/`);
      assert.match(await review.text(), /<title>Recall Lab<\/title>/);

      const bare = await fetch(`${base}/review`, { redirect: "manual" });
      assert.equal(bare.status, 301);
      assert.equal(bare.headers.get("location"), "/review/");

      for (const [file, type] of [
        ["/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2", "font/woff2"],
        ["/images/hero-library.webp", "image/webp"],
        ["/review/og-image.jpg", "image/jpeg"],
        ["/src/session.js", "text/javascript; charset=utf-8"],
        ["/review/deck.json", "application/json; charset=utf-8"],
      ]) {
        const response = await fetch(`${base}${file}`, { method: "HEAD" });
        assert.equal(response.status, 200, file);
        assert.equal(response.headers.get("content-type"), type, file);
      }

      for (const probe of ["/../package.json", "/%2e%2e/package.json", "/missing.html", "/.nojekyll", "/review/missing/"]) {
        assert.equal((await fetch(`${base}${probe}`)).status, 404, probe);
      }
      assert.equal((await fetch(`${base}/%E0%A4%A`)).status, 400);
      assert.equal((await fetch(`${base}/`, { method: "POST" })).status, 405);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
