/**
 * Every Caverns of Tob sprite as PNG sheets, drawn by the game's own code: raw sheets, a coordinate map and
 * labelled sheets to look at. Run: node scripts/export-tob-sprites.mjs [outDir]
 * Needs a Chromium that Playwright can find. Exits 1 if any sprite comes out blank or cannot be reached.
 */
import { createRequire } from 'node:module';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? 'tob-sprites');
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(out, { recursive: true });

const bundle = await build({ entryPoints: [join(here, 'sprites/sheets.ts')], bundle: true, format: 'iife', write: false, logLevel: 'error' });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const { errs, out: sheets } = await page.evaluate(() => window.go());
  const map = {};
  for (const s of sheets) {
    writeFileSync(join(out, `${s.file}.png`), Buffer.from(s.png, 'base64'));
    if (s.map) map[`${s.file}.png`] = s.map;
    console.log(`${s.file}.png ${s.size.join('x')}${s.map ? ` (${s.map.length} sprites)` : ''}`);
  }
  writeFileSync(join(out, 'sprite_map.json'), JSON.stringify(map, null, 1));
  copyFileSync(join(here, 'sprites/SHEET_README.md'), join(out, 'README.md'));
  for (const e of errs) console.error(`PROBLEM ${e}`);
  if (errs.length) process.exitCode = 1;
} finally {
  await browser.close();
}
