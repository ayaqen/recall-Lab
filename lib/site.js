// Assembles the published site. Node only.
//
//   index.html, landing.*, fonts/   the landing page, from landing/
//   images/                         the photographs it shows, from docs/images
//   src/                            the shared modules its demos run
//   review/                         the review page, from site/, with its own src/ and deck.json
//   explainer/                      the six-step walkthrough, from docs/explainer

import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export const LANDING_IMAGES = ["hero-library.webp", "phone-library.webp", "lab-monitor.webp"];

export async function buildSite({ repoRoot, out, deck }) {
  const from = (...parts) => path.join(repoRoot, ...parts);
  const to = (...parts) => path.join(out, ...parts);

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });

  await cp(from("landing"), out, { recursive: true });
  await cp(from("src"), to("src"), { recursive: true });
  await mkdir(to("images"));
  for (const name of LANDING_IMAGES) await cp(from("docs", "images", name), to("images", name));

  await cp(from("site"), to("review"), { recursive: true });
  await cp(from("src"), to("review", "src"), { recursive: true });
  await writeFile(to("review", "deck.json"), JSON.stringify(deck));

  await mkdir(to("explainer"));
  await cp(from("docs", "explainer", "index.html"), to("explainer", "index.html"));

  await writeFile(to(".nojekyll"), "");
}
