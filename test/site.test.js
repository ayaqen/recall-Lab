import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadDeck } from "../lib/deck.js";
import { createStaticServer } from "../lib/server.js";
import { FRONT_PAGE_FALLBACK, buildSite } from "../lib/site.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const builtLanding = path.join(repoRoot, "landing", "dist");

// A stand-in for landing/dist, so these tests need neither React nor a landing build.
async function fakeLanding(dir) {
  await mkdir(path.join(dir, "assets"), { recursive: true });
  await writeFile(path.join(dir, "index.html"), '<!doctype html><title>Landing</title><script src="./assets/app.js"></script>');
  await writeFile(path.join(dir, "assets", "app.js"), "export {};\n");
}

async function withBuiltSite(run, { landing = "fake" } = {}) {
  const scratch = await mkdtemp(path.join(os.tmpdir(), "recall-lab-site-"));
  const out = path.join(scratch, "site");
  try {
    const deck = await loadDeck(path.join(repoRoot, "courses"), { root: repoRoot });
    let landingDir = path.join(scratch, "missing");
    if (landing === "fake") await fakeLanding((landingDir = path.join(scratch, "landing")));
    if (landing === "real") landingDir = builtLanding;
    const result = await buildSite({ repoRoot, out, deck, landing: landingDir });
    await run(out, result);
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}

test("the built site has the landing page at its root and the review page under review/", async () => {
  await withBuiltSite(async (out, result) => {
    const read = (file) => readFileSync(path.join(out, file), "utf8");
    assert.equal(result.landing, true);
    assert.match(read("index.html"), /<title>Landing<\/title>/);
    assert.match(read("review/index.html"), /<title>Recall Lab<\/title>/);
    assert.ok(JSON.parse(read("review/deck.json")).cards.length > 0);
    for (const file of ["assets/app.js", "review/app.js", "review/style.css", "review/src/schedule.js", "explainer/index.html", ".nojekyll"]) {
      assert.ok(existsSync(path.join(out, file)), file);
    }
  });
});

test("without a built landing page, the front page sends visitors to the review page", async () => {
  await withBuiltSite(
    async (out, result) => {
      assert.equal(result.landing, false);
      const front = readFileSync(path.join(out, "index.html"), "utf8");
      assert.equal(front, FRONT_PAGE_FALLBACK);
      assert.match(front, /url=review\//);
      assert.ok(existsSync(path.join(out, "review", "index.html")));
    },
    { landing: "missing" },
  );
});

test(
  "every file the built landing page asks for is in the site",
  // Runs whenever the landing page is built, and always in CI, which builds it first.
  { skip: !process.env.CI && !existsSync(path.join(builtLanding, "index.html")) && "the landing page is not built (npm run build builds it)" },
  async () => {
    await withBuiltSite(
      async (out) => {
        const html = readFileSync(path.join(out, "index.html"), "utf8");
        const wanted = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
          .map((match) => match[1])
          .filter((target) => !/^(?:[a-z]+:|#)/i.test(target))
          .map((target) => (target.endsWith("/") ? `${target}index.html` : target));
        assert.ok(wanted.includes("review/index.html"));
        assert.ok(wanted.some((target) => /^\.\/assets\/.+\.js$/.test(target)));
        assert.deepEqual(wanted.filter((target) => !existsSync(path.join(out, target))), []);
        // Prerendered: the page's content is in the HTML before any script runs.
        assert.match(html, /<h1 id="hero-question">Which helps you remember/);
      },
      { landing: "real" },
    );
  },
);

test("the preview server serves a built folder as GitHub Pages would", async () => {
  await withBuiltSite(async (out) => {
    const server = createStaticServer({ root: out });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    try {
      const page = await fetch(`${base}/`);
      assert.equal(page.status, 200);
      assert.match(page.headers.get("content-type"), /text\/html/);
      assert.match(await page.text(), /<title>Landing<\/title>/);

      const review = await fetch(`${base}/review/`);
      assert.match(await review.text(), /<title>Recall Lab<\/title>/);

      const bare = await fetch(`${base}/review`, { redirect: "manual" });
      assert.equal(bare.status, 301);
      assert.equal(bare.headers.get("location"), "/review/");

      for (const [file, type] of [
        ["/assets/app.js", "text/javascript; charset=utf-8"],
        ["/review/og-image.jpg", "image/jpeg"],
        ["/review/favicon.svg", "image/svg+xml"],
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
