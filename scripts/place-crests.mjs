// Opens a page on this computer for placing the crests on their leather patches by hand.
//
//   node scripts/place-crests.mjs [port]      then open http://127.0.0.1:5197
//
//   /        where each symbol sits on its patch, saved to crest_art/places.json
//   /layout  where the patches sit on the card, by how many crests it has, saved to crest_art/layout.json
//
// Every change is saved at once. The game takes it up when build-crests.mjs is run.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { MASTERS, LAYOUT, PLACES, ROOT, readCrests } from './crestFiles.mjs';

const port = Number(process.argv[2]) || 5197;
const here = path.join(ROOT, 'scripts');
const data = fs.readFileSync(path.join(ROOT, 'src/data/gameData.tsx'), 'utf8');
/** The rows of one of gameData's tables of words. */
const table = (name) => {
  const body = data.split(`export const ${name}: Record<string, string> = {`)[1].split('\n};')[0];
  return Object.fromEntries([...body.matchAll(/^\s*'([^']+)':\s*(?:"([^"]*)"|'([^']*)')/gm)].map((m) => [m[1], m[2] ?? m[3]]));
};
const [rules, shown] = [table('SIGIL_DESCRIPTIONS'), table('SIGIL_DISPLAY_NAMES')];
const words = Object.fromEntries(Object.keys(rules).map((k) => [k.toLowerCase().replace(/[^a-z0-9]/g, ''), { name: shown[k] ?? k, rule: rules[k] }]));
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png' };
const ok = (p) => p && [p.x, p.y, p.r].every(Number.isFinite) && p.r > 0.05 && p.r < 5;

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  const send = (file) => { res.setHeader('content-type', TYPES[path.extname(file)]); res.setHeader('cache-control', 'no-store'); res.end(fs.readFileSync(file)); };
  try {
    if (url === '/') return send(path.join(here, 'place-crests.html'));
    if (url === '/layout') return send(path.join(here, 'place-patches.html'));
    if (url === '/crestDraw.mjs') return send(path.join(here, 'crestDraw.mjs'));
    if (url === '/card.png') return send(path.join(ROOT, 'public/assets/cardbases/card_base_NOCOST.png'));
    const art = /^\/art\/([a-z]+)\.png$/.exec(url);
    if (art && fs.existsSync(path.join(MASTERS, `${art[1]}.png`))) return send(path.join(MASTERS, `${art[1]}.png`));
    if (url === '/data') {
      const { slugs, first, places, size } = await readCrests();
      res.setHeader('content-type', 'application/json');
      const layout = JSON.parse(fs.readFileSync(LAYOUT, 'utf8'));
      const { layout: built } = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/crestSheet.json'), 'utf8'));
      return res.end(JSON.stringify({ slugs, first, places, size, words, layout, built }));
    }
    if (['/save', '/save-layout'].includes(url) && req.method === 'POST' && req.headers.origin === `http://${req.headers.host}`) {
      let body = '';
      for await (const part of req) body += part;
      if (url === '/save-layout') {
        const layout = JSON.parse(body);
        const fits = (l, n) => l.width >= 20 && l.width <= 90 && l.at.length === n && l.at.flat().every(Number.isFinite);
        if (!Array.isArray(layout) || layout.length !== 9 || !layout.every(fits)) throw new Error('not a layout');
        fs.writeFileSync(`${LAYOUT}.new`, `[\n${layout.map((l) => ` ${JSON.stringify(l)}`).join(',\n')}\n]\n`);
        fs.renameSync(`${LAYOUT}.new`, LAYOUT);
        return res.end('ok');
      }
      const { size, crests } = JSON.parse(body);
      if (!Number.isFinite(size) || !Object.values(crests).every(ok)) throw new Error('not places');
      fs.writeFileSync(`${PLACES}.new`, `${JSON.stringify({ size, crests }, null, 1)}\n`);
      fs.renameSync(`${PLACES}.new`, PLACES);
      return res.end('ok');
    }
    res.statusCode = 404; res.end();
  } catch (e) { res.statusCode = 400; res.end(String(e.message)); }
}).listen(port, '127.0.0.1', () => console.log(`Place the crests at http://127.0.0.1:${port}`));
