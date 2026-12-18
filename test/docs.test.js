import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function markdownFiles(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "_site" || name.startsWith(".")) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) files.push(...markdownFiles(full));
    else if (name.endsWith(".md")) files.push(full);
  }
  return files;
}

// Links and images written as Markdown ](target) or as HTML src="target" / href="target".
function localTargets(text) {
  const withoutCode = text.replace(/````[\s\S]*?````/g, "").replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
  const targets = [];
  for (const match of withoutCode.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)) {
    const target = (match[1] ?? match[2]).split("#")[0];
    if (target && !/^[a-z]+:/i.test(target)) targets.push(target);
  }
  return targets;
}

test("every relative link and image in the documentation points to a file that exists", () => {
  const missing = [];
  for (const file of markdownFiles(repoRoot)) {
    for (const target of localTargets(readFileSync(file, "utf8"))) {
      const resolved = path.resolve(path.dirname(file), decodeURIComponent(target));
      if (!existsSync(resolved)) missing.push(`${path.relative(repoRoot, file)} -> ${target}`);
    }
  }
  assert.deepEqual(missing, []);
});

test("the documentation is checked at all", () => {
  const readme = readFileSync(path.join(repoRoot, "README.md"), "utf8");
  assert.ok(localTargets(readme).includes("docs/images/hero-library.gif"));
  assert.ok(localTargets(readme).includes("docs/getting-started.md"));
});
