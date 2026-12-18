// Records docs/explainer/index.html into docs/images/explainer.gif.
// Not part of Recall Lab itself: it needs Playwright with Chromium and ffmpeg installed.
//   node docs/explainer/render.cjs
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const page = 'file://' + path.join(__dirname, 'index.html') + '?manual';
const gif = path.join(__dirname, '..', 'images', 'explainer.gif');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'recall-explainer-')) + path.sep;
const FPS = 12, LENGTH = 30;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  await p.goto(page);
  const frame = p.locator('#frame');
  for (let i = 0; i < FPS * LENGTH; i++) {
    await p.evaluate(t => window.render(t), i / FPS);
    await frame.screenshot({ path: `${out}${String(i).padStart(4, '0')}.png` });
  }
  await b.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', `${out}%04d.png`,
    '-vf', 'split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
    '-loop', '0', gif]);
  fs.rmSync(out, { recursive: true, force: true });
  console.log(`Wrote ${path.relative(process.cwd(), gif)}`);
})();
