// The crests' masters and where each is placed, read for build-crests.mjs and place-crests.mjs.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultPlace } from './crestDraw.mjs';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MASTERS = path.join(ROOT, 'crest_art');
/** Set by hand on the page place-crests.mjs opens. */
export const PLACES = path.join(MASTERS, 'places.json');
/** Where the patches sit on a card, by how many it has. */
export const LAYOUT = path.join(MASTERS, 'layout.json');

export const ffmpeg = (args, input) =>
  new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-y', ...args]);
    const out = [];
    let err = '';
    p.stdout.on('data', (d) => out.push(d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => (code ? reject(new Error(err)) : resolve(Buffer.concat(out))));
    p.stdin.on('error', () => {});
    p.stdin.end(input);
  });
export const readPixels = (file) => ffmpeg(['-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);

/** Drawings that are cut off flat or round on their sheet sit so that the seam does the cutting. */
const FIRST = {
  trample: { x: 0.5, y: 0.497, r: 0.382 },
  waterborne: { x: 0.49, y: 0.474, r: 0.376 },
};

/** Every crest in the order of the sheets, its pixels, where it sits, and where it would sit had nobody moved it. */
export const readCrests = async () => {
  const slugs = fs.readdirSync(MASTERS).filter((f) => /^[a-z]+\.png$/.test(f)).map((f) => f.slice(0, -4)).sort();
  const arts = await Promise.all(slugs.map((s) => readPixels(path.join(MASTERS, `${s}.png`))));
  const saved = fs.existsSync(PLACES) ? JSON.parse(fs.readFileSync(PLACES, 'utf8')) : {};
  const first = Object.fromEntries(slugs.map((s, i) => [s, FIRST[s] ?? defaultPlace(arts[i])]));
  return {
    slugs, arts, first,
    size: saved.size ?? 1,
    places: Object.fromEntries(slugs.map((s) => [s, saved.crests?.[s] ?? first[s]])),
  };
};
