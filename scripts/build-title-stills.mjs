/**
 * The still pictures of the title that Lite Mode shows, taken from the living scene itself (red and gold, title and
 * menu). Run it again after any change to src/components/title/ or public/assets/title/:
 *   node scripts/build-title-stills.mjs
 * Needs a Chromium that Playwright can find, and a graphics card: the scene refuses to be drawn without one.
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const art = join(root, 'public/assets/title');
const { chromium } = createRequire(import.meta.url)('playwright');
const HOST = 'http://title.invalid/';

const bundle = await build({
  stdin: { contents: `import { createTitleScene } from './src/components/title/titleScene'; window.createTitleScene = createTitleScene;`, resolveDir: root, loader: 'ts' },
  bundle: true,
  format: 'iife',
  write: false,
  logLevel: 'error',
  define: { 'import.meta.env.BASE_URL': JSON.stringify(HOST) },
});
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.25 });
  await page.route(`${HOST}**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' });
    return route.fulfill({ contentType: 'image/webp', body: readFileSync(join(root, 'public', path)) });
  });
  await page.goto(HOST);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const phase of ['title', 'menu']) {
    for (const gold of [false, true]) {
      const data = await page.evaluate(
        async ({ phase, gold }) => {
          const canvas = document.createElement('canvas');
          canvas.style.cssText = 'display:block;width:1280px;height:720px';
          document.body.replaceChildren(canvas);
          const leaving = new AbortController();
          await new Promise((onReady, fail) => {
            // no lines: the page lets the menu's thread down itself, as long as the menu is
            window.createTitleScene({ canvas, root: document.body, gold, phase, rows: 0, onReady, onRisen() {}, onGiveUp: fail }, leaving.signal).catch(fail);
          });
          await new Promise((done) => setTimeout(done, 1500));
          const picture = await new Promise((done) => requestAnimationFrame(() => done(canvas.toDataURL('image/webp', 0.86))));
          leaving.abort();
          return picture;
        },
        { phase, gold },
      );
      const bytes = Buffer.from(data.split(',')[1], 'base64');
      const name = `still_${phase}${gold ? '_gold' : ''}.webp`;
      if (!data.startsWith('data:image/webp') || bytes.length < 40000) throw new Error(`${name} came out blank`);
      writeFileSync(join(art, name), bytes);
      console.log(name, `${Math.round(bytes.length / 1024)} KB`);
    }
  }
} finally {
  await browser.close();
}
