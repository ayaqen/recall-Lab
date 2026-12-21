// Small local servers. Node standard library only.
//   createLabServer     the review page; the deck is read from courses/ on every request,
//                       so saved notes show up on reload.
//   createStaticServer  a built folder such as _site, to preview the published site.

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { loadDeck } from "./deck.js";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
};

const TEXT = "text/plain; charset=utf-8";

function inside(root, relative) {
  const full = path.resolve(root, `.${path.posix.normalize(`/${relative}`)}`);
  return full === root || full.startsWith(root + path.sep) ? full : null;
}

// Shared request handling: GET and HEAD only, a decoded path, and plain-text errors.
function serve(route) {
  return createServer(async (request, response) => {
    const reply = {
      send(status, type, body) {
        response.writeHead(status, {
          "content-type": type,
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
        });
        response.end(request.method === "HEAD" ? undefined : body);
      },
      redirect(location) {
        response.writeHead(301, { location, "cache-control": "no-store" });
        response.end();
      },
      async file(full) {
        const type = full && TYPES[path.extname(full)];
        if (!type) reply.send(404, TEXT, "Not found.\n");
        else reply.send(200, type, await readFile(full));
      },
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      reply.send(405, TEXT, "Only GET and HEAD are supported.\n");
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
      reply.send(400, TEXT, "Bad request.\n");
      return;
    }

    try {
      await route(pathname, reply);
    } catch (error) {
      if (error.code === "ENOENT" || error.code === "EISDIR") {
        reply.send(404, TEXT, "Not found.\n");
      } else {
        reply.send(500, TEXT, `${error.message}\n`);
      }
    }
  });
}

export function createLabServer({ repoRoot }) {
  const siteDir = path.join(repoRoot, "site");
  const srcDir = path.join(repoRoot, "src");
  const coursesDir = path.join(repoRoot, "courses");

  return serve(async (pathname, reply) => {
    if (pathname === "/deck.json") {
      const deck = await loadDeck(coursesDir, { root: repoRoot });
      reply.send(200, TYPES[".json"], JSON.stringify(deck));
      return;
    }
    await reply.file(
      pathname.startsWith("/src/")
        ? inside(srcDir, pathname.slice("/src/".length))
        : inside(siteDir, pathname === "/" ? "index.html" : pathname.slice(1)),
    );
  });
}

/** Serves a folder as GitHub Pages would: a folder's index.html, and /folder redirected to /folder/. */
export function createStaticServer({ root }) {
  const base = path.resolve(root);

  return serve(async (pathname, reply) => {
    const full = inside(base, pathname.slice(1));
    if (full && pathname.endsWith("/")) {
      await reply.file(path.join(full, "index.html"));
      return;
    }
    if (full && (await stat(full).catch(() => null))?.isDirectory()) {
      reply.redirect(`/${path.relative(base, full).split(path.sep).join("/")}/`);
      return;
    }
    await reply.file(full);
  });
}
