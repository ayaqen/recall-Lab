// Reads every course folder under courses/ into one deck. Node only.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { courseTitle, parseNotes } from "../src/cards.js";

const COURSE_ID = /^[a-z0-9][a-z0-9-]*$/;

async function notesFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (entry.name.startsWith(".") || entry.name.startsWith("_")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await notesFiles(full)));
    else if (entry.isFile() && entry.name.endsWith(".md")) files.push(full);
  }
  return files;
}

/**
 * Returns { courses, cards, problems }.
 * Folders whose names start with "_" or "." are skipped, so courses/_template stays out of the deck.
 * `root` is the folder that source paths are written relative to.
 */
export async function loadDeck(coursesDir, { root = path.dirname(coursesDir) } = {}) {
  const courses = [];
  const cards = [];
  const problems = [];
  const seen = new Map();

  const entries = await readdir(coursesDir, { withFileTypes: true });
  const folders = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();

  for (const id of folders) {
    const dir = path.join(coursesDir, id);
    const relativeDir = path.relative(root, dir).split(path.sep).join("/");
    if (!COURSE_ID.test(id)) {
      problems.push({
        file: relativeDir,
        line: 0,
        message: "Course folder names use lowercase letters, digits and hyphens, like intro-to-psychology.",
      });
      continue;
    }

    let title = id;
    const courseCards = [];
    // A course's README introduces it, so its cards come first.
    const readme = path.join(dir, "README.md");
    const files = await notesFiles(dir);
    files.sort((a, b) => Number(b === readme) - Number(a === readme));
    for (const file of files) {
      const text = await readFile(file, "utf8");
      const relative = path.relative(root, file).split(path.sep).join("/");
      if (file === readme) title = courseTitle(text, id);
      const parsed = parseNotes(text, { course: id, file: relative });
      problems.push(...parsed.problems);
      for (const card of parsed.cards) {
        const first = seen.get(card.id);
        if (first) {
          problems.push({
            file: relative,
            line: Number(card.source.split(":").pop()),
            message: `This question repeats one at ${first}. Reword one of them so each card is unique.`,
          });
          continue;
        }
        seen.set(card.id, card.source);
        courseCards.push(card);
      }
    }

    courses.push({ id, title, cards: courseCards.length });
    cards.push(...courseCards);
  }

  return { courses, cards, problems };
}

export function formatProblem({ file, line, message }) {
  return `${line ? `${file}:${line}` : file}  ${message}`;
}
