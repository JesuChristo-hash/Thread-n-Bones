/**
 * The duel's markup that the title draws unseen to spare the first duel its freeze (src/components/title/duelWarmup.ts),
 * taken from the tutorial duel itself. Run it again after a real change to how the duel looks; an old one does no harm,
 * it only helps less:
 *   node scripts/build-duel-warmup.mjs
 * Needs a Chromium that Playwright can find.
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');

const server = await createServer({ root, logLevel: 'error', server: { port: 5230, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => {
    // Anything saved makes a copy count as played before, and only a new player is shown the tutorial duel (lessonFlags.ts)
    localStorage.setItem('sacrificial_scales_lessons_asked', 'true');
    localStorage.setItem('thread_bones_lite_mode', 'false');
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForSelector('.title-screen[data-phase="title"]', { timeout: 60000 });
  await page.keyboard.press('Space');
  await page.waitForTimeout(2500);
  await page.click('[data-door=begin]');
  await page.waitForSelector('.title-screen', { state: 'detached', timeout: 20000 });
  await page.waitForTimeout(3500);
  const html = await page.evaluate(() => {
    const duel = document.getElementById('game-container').cloneNode(true);
    duel.querySelectorAll('script, style, audio, video, iframe').forEach((el) => el.remove());
    // Nothing in it may answer to a click, a key or a search meant for the game
    duel.querySelectorAll('button, a, input').forEach((el) => {
      const plain = document.createElement('div');
      for (const name of ['class', 'style']) if (el.hasAttribute(name)) plain.setAttribute(name, el.getAttribute(name));
      plain.append(...el.childNodes);
      el.replaceWith(plain);
    });
    const ids = new Set();
    for (const el of [duel, ...duel.querySelectorAll('*')]) {
      for (const { name } of [...el.attributes]) if (/^(aria-|on|role$|tabindex$|title$|elementtiming$)/.test(name)) el.removeAttribute(name);
      if (!el.id) continue;
      if (el.closest('svg')) ids.add(el.id);
      else el.removeAttribute('id');
    }
    let text = duel.outerHTML.replace(/\?v=\d+/g, '').replace(/(src="|url\((?:&quot;)?)\/assets\//g, '$1./assets/');
    for (const id of ids) {
      for (const [a, b] of [['id="', '"'], ['url(#', ')'], ['url(&quot;#', '&quot;)'], ['href="#', '"']]) text = text.replaceAll(a + id + b, `${a}warm-${id}${b}`);
    }
    return text;
  });
  if (html.length < 40000 || !/data-new-table/.test(html) || !/cardart\//.test(html)) throw new Error('That was not a duel');
  writeFileSync(join(root, 'public/assets/duel_warmup.html'), html);
  console.log('duel_warmup.html', `${Math.round(html.length / 1024)} KB`);
} finally {
  await browser.close();
  await server.close();
}
