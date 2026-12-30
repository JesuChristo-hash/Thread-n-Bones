/**
 * What the build-act-*.mjs scripts share: cutting the masters in a page, and taking the stills from the living scene.
 * Needs a Chromium that Playwright can find, and a graphics card: the scenes refuse to be drawn without one.
 */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const HOST = 'http://cutscene.invalid/';
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.ttf': 'font/ttf' };

/**
 * `cut` runs in the page: it gets the masters as data URLs and gives back { name: webp data URL }. Without a `folder`
 * of masters only the stills are made anew, one for each entry of the act's list in src/components/cutscene/cutscenes.ts.
 */
export async function buildAct({ act, masters, cut, folder }) {
  const out = join(root, `public/assets/cutscenes/act${act}`);
  const save = (name, data, least = 15000) => {
    const bytes = Buffer.from(data.split(',')[1], 'base64');
    if (!data.startsWith('data:image/webp') || bytes.length < least) throw new Error(`${name} came out blank`);
    writeFileSync(join(out, `${name}.webp`), bytes);
    console.log(name, `${Math.round(bytes.length / 1024)} KB`);
  };
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    if (folder) {
      const page = await browser.newPage();
      const pictures = masters.map((f) => `data:${TYPES[extname(f)]};base64,${readFileSync(join(folder, f)).toString('base64')}`);
      for (const [name, data] of Object.entries(await page.evaluate(cut, pictures))) save(name, data, 2500); // a small stone is a small file
      await page.close();
    }
    const bundle = await build({
      stdin: {
        contents: `import { getCutscene } from './src/components/cutscene/cutscenes'; Object.assign(window, { getCutscene });`,
        resolveDir: root,
        loader: 'ts',
      },
      bundle: true,
      format: 'iife',
      write: false,
      logLevel: 'error',
      define: { 'import.meta.env.BASE_URL': JSON.stringify(HOST) },
    });
    const page = await browser.newPage();
    await page.route(`${HOST}**`, (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/') {
        const face = `@font-face{font-family:Cinzel;src:url(/assets/fonts/Thread-Bone-Serif.ttf)}`;
        return route.fulfill({ contentType: 'text/html', body: `<style>${face}</style><canvas width="2150" height="900"></canvas>` });
      }
      return route.fulfill({ contentType: TYPES[extname(path)], body: readFileSync(join(root, 'public', path)) });
    });
    await page.goto(HOST);
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    const stills = await page.evaluate(async (which) => {
      await document.fonts.load('40px Cinzel');
      const canvas = document.querySelector('canvas');
      const cutscene = window.getCutscene(which);
      const scene = await cutscene.open(canvas);
      scene.setHalfWidth(860);
      return cutscene.stills.map((still) => {
        scene.show(still.moment);
        return canvas.toDataURL('image/webp', 0.86);
      });
    }, act);
    stills.forEach((data, i) => save(`still_${i + 1}`, data));
  } finally {
    await browser.close();
  }
}
