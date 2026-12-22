// Runs after both Vite builds. Renders the landing page to HTML with Node and writes it into
// dist/index.html, so the page reads in full before any script runs and link previews see it.
// React then hydrates that HTML in the browser.

import { readFile, rm, writeFile } from "node:fs/promises";

const here = (path) => new URL(path, import.meta.url);
const PLACEHOLDER = "<!--app-->";

const template = await readFile(here("./dist/index.html"), "utf8");
if (!template.includes(PLACEHOLDER)) throw new Error(`dist/index.html has no ${PLACEHOLDER} to fill.`);

const { render } = await import(here("./dist-server/entry-server.js").href);
await writeFile(here("./dist/index.html"), template.replace(PLACEHOLDER, render()));
await rm(here("./dist-server"), { recursive: true, force: true });
console.log("Prerendered dist/index.html");
