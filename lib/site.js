// Assembles the published site. Node only.
//
//   index.html, assets/, fonts/   the landing page: landing/dist, which the React app builds
//   review/                       the review page, from site/, with its own src/ and deck.json
//   explainer/                    the six-step walkthrough, from docs/explainer
//
// Without a built landing page, the site's front page sends visitors to the review page.

import { existsSync } from "node:fs";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const FRONT_PAGE_FALLBACK = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Recall Lab</title>
  <meta http-equiv="refresh" content="0; url=review/">
  <link rel="canonical" href="review/">
</head>
<body>
  <p><a href="review/">Open the Recall Lab review page</a></p>
</body>
</html>
`;

/** Returns { landing: true } when the built landing page was included. */
export async function buildSite({ repoRoot, out, deck, landing = path.join(repoRoot, "landing", "dist") }) {
  const from = (...parts) => path.join(repoRoot, ...parts);
  const to = (...parts) => path.join(out, ...parts);
  const hasLanding = existsSync(path.join(landing, "index.html"));

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });

  if (hasLanding) await cp(landing, out, { recursive: true });
  else await writeFile(to("index.html"), FRONT_PAGE_FALLBACK);

  await cp(from("site"), to("review"), { recursive: true });
  await cp(from("src"), to("review", "src"), { recursive: true });
  await writeFile(to("review", "deck.json"), JSON.stringify(deck));

  await mkdir(to("explainer"));
  await cp(from("docs", "explainer", "index.html"), to("explainer", "index.html"));

  await writeFile(to(".nojekyll"), "");
  return { landing: hasLanding };
}
