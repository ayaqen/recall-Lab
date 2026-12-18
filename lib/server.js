// A small local server for the review page. Node standard library only.
// The deck is read from courses/ on every request, so saved notes show up on reload.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadDeck } from "./deck.js";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function inside(root, relative) {
  const full = path.resolve(root, `.${path.posix.normalize(`/${relative}`)}`);
  return full === root || full.startsWith(root + path.sep) ? full : null;
}

export function createLabServer({ repoRoot }) {
  const siteDir = path.join(repoRoot, "site");
  const srcDir = path.join(repoRoot, "src");
  const coursesDir = path.join(repoRoot, "courses");

  return createServer(async (request, response) => {
    const send = (status, type, body) => {
      response.writeHead(status, {
        "content-type": type,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : body);
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      send(405, "text/plain; charset=utf-8", "Only GET and HEAD are supported.\n");
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
      send(400, "text/plain; charset=utf-8", "Bad request.\n");
      return;
    }

    try {
      if (pathname === "/deck.json") {
        const deck = await loadDeck(coursesDir, { root: repoRoot });
        send(200, TYPES[".json"], JSON.stringify(deck));
        return;
      }

      const file = pathname.startsWith("/src/")
        ? inside(srcDir, pathname.slice("/src/".length))
        : inside(siteDir, pathname === "/" ? "index.html" : pathname.slice(1));
      const type = file && TYPES[path.extname(file)];
      if (!type) {
        send(404, "text/plain; charset=utf-8", "Not found.\n");
        return;
      }
      send(200, type, await readFile(file));
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "EISDIR") {
        send(404, "text/plain; charset=utf-8", "Not found.\n");
      } else {
        send(500, "text/plain; charset=utf-8", `${error.message}\n`);
      }
    }
  });
}
