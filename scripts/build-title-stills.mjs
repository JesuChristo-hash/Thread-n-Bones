/**
 * The still pictures of the title that Lite Mode shows, taken from the living scene itself (red and gold, title and
 * menu), and what lies beside the stage on a wider screen: `wings_*`, the left strip and the right one in one picture.
 * Run it again after any change to src/components/title/ or public/assets/title/:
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
  stdin: { contents: `import { createTitleScene } from './src/components/title/titleScene'; import { WING_W } from './src/components/title/titleLayout'; window.createTitleScene = createTitleScene; window.WING_W = WING_W;`, resolveDir: root, loader: 'ts' },
  bundle: true,
  format: 'iife',
  write: false,
  logLevel: 'error',
  define: { 'import.meta.env.BASE_URL': JSON.stringify(HOST) },
});
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1720, height: 720 }, deviceScaleFactor: 1.25 });
  await page.route(`${HOST}**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' });
    return route.fulfill({ contentType: 'image/webp', body: readFileSync(join(root, 'public', path)) });
  });
  await page.goto(HOST);
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  for (const kind of ['still', 'wings']) {
    for (const phase of ['title', 'menu']) {
      for (const gold of [false, true]) {
        const data = await page.evaluate(
          async ({ kind, phase, gold }) => {
            const wide = kind === 'wings' ? window.WING_W : 0;
            const canvas = document.createElement('canvas');
            canvas.style.cssText = `display:block;width:${1280 + wide * 2}px;height:720px`;
            document.body.replaceChildren(canvas);
            const leaving = new AbortController();
            await new Promise((onReady, fail) => {
              // no lines: the page lets the menu's thread down itself, as long as the menu is
              window.createTitleScene({ canvas, root: document.body, gold, phase, rows: 0, halfWidth: 640 + wide, onReady, onRisen() {}, onGiveUp: fail }, leaving.signal).catch(fail);
            });
            await new Promise((done) => setTimeout(done, 1500));
            const picture = await new Promise((done) =>
              requestAnimationFrame(() => {
                if (!wide) return done(canvas.toDataURL('image/webp', 0.86));
                const strips = document.createElement('canvas');
                strips.width = wide * 2;
                strips.height = 720;
                const k = canvas.height / 720;
                const pen = strips.getContext('2d');
                pen.drawImage(canvas, 0, 0, wide * k, canvas.height, 0, 0, wide, 720);
                pen.drawImage(canvas, (1280 + wide) * k, 0, wide * k, canvas.height, wide, 0, wide, 720);
                done(strips.toDataURL('image/webp', 0.86));
              }),
            );
            leaving.abort();
            return picture;
          },
          { kind, phase, gold },
        );
        const bytes = Buffer.from(data.split(',')[1], 'base64');
        const name = `${kind}_${phase}${gold ? '_gold' : ''}.webp`;
        if (!data.startsWith('data:image/webp') || bytes.length < (kind === 'wings' ? 2000 : 40000)) throw new Error(`${name} came out blank`);
        writeFileSync(join(art, name), bytes);
        console.log(name, `${Math.round(bytes.length / 1024)} KB`);
      }
    }
  }
} finally {
  await browser.close();
}
