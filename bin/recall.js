#!/usr/bin/env node
// Command line for Recall Lab: check notes, list courses, serve the review page, build the site.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatProblem, loadDeck } from "../lib/deck.js";
import { createLabServer, createStaticServer } from "../lib/server.js";
import { buildSite } from "../lib/site.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coursesDir = path.join(repoRoot, "courses");
const landingDir = path.join(repoRoot, "landing");

const HELP = `Usage: node bin/recall.js <command>

Commands
  check           Find cards with a missing answer, a stray A: line or a repeated question
  courses         List each course and how many cards it has
  serve [port]    Open the review page at http://127.0.0.1:4173 (or the port you give)
  build [folder]  Write the site for GitHub Pages to a folder (default _site): the landing page
                  at its root and the review page under review/. Builds the landing page first
                  when its packages are installed (npm run landing:install)
  preview [port]  Build _site and serve it at http://127.0.0.1:4175 (or the port you give)
`;

function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

async function check() {
  const deck = await loadDeck(coursesDir, { root: repoRoot });
  for (const problem of deck.problems) console.error(formatProblem(problem));
  const summary = `${plural(deck.courses.length, "course")}, ${plural(deck.cards.length, "card")}`;
  if (deck.problems.length) {
    console.error(`\n${summary}. Fix ${plural(deck.problems.length, "problem")} above.`);
    return { deck, ok: false };
  }
  console.log(`${summary}. No problems found.`);
  return { deck, ok: true };
}

async function courses() {
  const deck = await loadDeck(coursesDir, { root: repoRoot });
  if (!deck.courses.length) {
    console.log("No courses yet. Copy courses/_template to courses/<course-name> to start one.");
    return;
  }
  const width = Math.max(...deck.courses.map((course) => course.id.length));
  for (const course of deck.courses) {
    console.log(`${course.id.padEnd(width)}  ${String(course.cards).padStart(4)}  ${course.title}`);
  }
}

async function build(folder = "_site") {
  const { deck, ok } = await check();
  if (!ok) return false;
  const out = path.resolve(repoRoot, folder);
  if (out === repoRoot || !out.startsWith(repoRoot + path.sep)) {
    console.error(`Choose a folder inside the repository, not ${out}.`);
    return false;
  }
  if (!buildLanding()) return false;
  const { landing } = await buildSite({ repoRoot, out, deck });
  const where = path.relative(repoRoot, out);
  if (landing) {
    console.log(`Wrote the site to ${where}/: the landing page at its root and the review page in ${where}/review/`);
  } else {
    console.log(`Wrote the review page to ${where}/review/. Its front page links there, because the landing page is not built.`);
    console.log("To include the landing page, run npm run landing:install once, then build again.");
  }
  return true;
}

// The landing page is a React app with its own packages in landing/. Build it when they are
// installed; otherwise use an earlier build if there is one.
function buildLanding() {
  if (!existsSync(path.join(landingDir, "node_modules"))) {
    if (existsSync(path.join(landingDir, "dist", "index.html"))) {
      console.log("Using the landing page built earlier: its packages are not installed, so it was not rebuilt.");
    }
    return true;
  }
  const result = spawnSync("npm", ["run", "build"], {
    cwd: landingDir,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) {
    console.error("The landing page did not build. Fix the error above, or run npm run landing:dev to work on it.");
    return false;
  }
  return true;
}

function listen(server, port, { rerun, ready }) {
  const number = Number(port);
  if (!Number.isInteger(number) || number < 1 || number > 65535) {
    console.error(`Port must be a number from 1 to 65535, not ${port}.`);
    process.exitCode = 1;
    return;
  }
  server.on("error", (error) => {
    console.error(
      error.code === "EADDRINUSE"
        ? `Port ${number} is busy. Run ${rerun} ${number + 1} to use another.`
        : error.message,
    );
    process.exitCode = 1;
  });
  server.listen(number, "127.0.0.1", () => {
    console.log(`${ready} at http://127.0.0.1:${number}  (Ctrl+C to stop)`);
  });
}

function serve(port = "4173") {
  listen(createLabServer({ repoRoot }), port, { rerun: "npm start --", ready: "Recall Lab is open" });
}

async function preview(port = "4175") {
  if (!(await build())) return false;
  listen(createStaticServer({ root: path.join(repoRoot, "_site") }), port, {
    rerun: "npm run preview --",
    ready: "The built site is open",
  });
  return true;
}

const [command, ...args] = process.argv.slice(2);
switch (command) {
  case "check":
    if (!(await check()).ok) process.exitCode = 1;
    break;
  case "courses":
    await courses();
    break;
  case "serve":
    serve(args[0]);
    break;
  case "build":
    if (!(await build(args[0]))) process.exitCode = 1;
    break;
  case "preview":
    if (!(await preview(args[0]))) process.exitCode = 1;
    break;
  case undefined:
  case "help":
  case "--help":
  case "-h":
    console.log(HELP);
    break;
  default:
    console.error(`Unknown command: ${command}\n\n${HELP}`);
    process.exitCode = 1;
}
