#!/usr/bin/env node
// Command line for Recall Lab: check notes, list courses, serve the review page, build the site.

import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatProblem, loadDeck } from "../lib/deck.js";
import { createLabServer } from "../lib/server.js";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const coursesDir = path.join(repoRoot, "courses");

const HELP = `Usage: node bin/recall.js <command>

Commands
  check           Find cards with a missing answer, a stray A: line or a repeated question
  courses         List each course and how many cards it has
  serve [port]    Open the review page at http://127.0.0.1:4173 (or the port you give)
  build [folder]  Write the review page and deck to a folder for GitHub Pages (default _site)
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
  await rm(out, { recursive: true, force: true });
  await mkdir(path.join(out, "src"), { recursive: true });
  await cp(path.join(repoRoot, "site"), out, { recursive: true });
  await cp(path.join(repoRoot, "src"), path.join(out, "src"), { recursive: true });
  await cp(path.join(repoRoot, "docs", "explainer", "index.html"), path.join(out, "explainer", "index.html"));
  await writeFile(path.join(out, "deck.json"), JSON.stringify(deck));
  await writeFile(path.join(out, ".nojekyll"), "");
  console.log(`Wrote the review page to ${path.relative(repoRoot, out)}/`);
  return true;
}

function serve(port = "4173") {
  const number = Number(port);
  if (!Number.isInteger(number) || number < 1 || number > 65535) {
    console.error(`Port must be a number from 1 to 65535, not ${port}.`);
    process.exitCode = 1;
    return;
  }
  const server = createLabServer({ repoRoot });
  server.on("error", (error) => {
    console.error(
      error.code === "EADDRINUSE"
        ? `Port ${number} is busy. Run npm start -- ${number + 1} to use another.`
        : error.message,
    );
    process.exitCode = 1;
  });
  server.listen(number, "127.0.0.1", () => {
    console.log(`Recall Lab is open at http://127.0.0.1:${number}  (Ctrl+C to stop)`);
  });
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
