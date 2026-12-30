// Turns the crest drawings into what the game shows.
//
//   node scripts/build-crests.mjs [proofDir]
//
// Masters are crest_art/<crest>.png, drawings on nothing (cut-crests.mjs makes them). Where each sits
// on its patch of leather is crest_art/places.json, set by hand on the page of place-crests.mjs, and where the patches lie on a
// card, by how many it has, is crest_art/layout.json, set on the same page under /layout. crestDraw.mjs turns the drawings to
// bone and draws the leather and its stitches. Written are:
//   public/assets/sigils/<crest>.webp   the bare symbol, for screens that set it in a dark well of their own
//   public/assets/cardbases/crests_<D>.webp   every crest on its patch, D pixels of the 250x364 card frame wide, in the
//                                       order of src/data/crestSheet.json (CrestSocket.tsx shows them), one sheet for
//                                       each width the layout asks for
// All of it is saved with each pixel as a 2x2 block, like the card art. With proofDir, a sheet for looking at closely is
// put there. Needs ffmpeg on the PATH.
import fs from 'node:fs';
import path from 'node:path';
import { drawCrest } from './crestDraw.mjs';
import { LAYOUT, ROOT, ffmpeg, readCrests } from './crestFiles.mjs';

const BARE_OUT = path.join(ROOT, 'public/assets/sigils');
const SHEET_OUT = path.join(ROOT, 'public/assets/cardbases');
const PROOF = process.argv[2] && path.resolve(process.argv[2]);
/** For each number of crests on a card, from none up: how wide they are and where their middles lie, in frame pixels. */
const layout = JSON.parse(fs.readFileSync(LAYOUT, 'utf8'));
/** Every width in use, widest first. */
const TIERS = [...new Set(layout.map((l) => l.width))].sort((a, b) => b - a);
/** Crests to a row of a sheet. */
const COLS = 8;
/** The bare drawing's square. */
const BARE = 52;

const save = (file, px, w, h, by = 2) =>
  ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', `scale=iw*${by}:ih*${by}:flags=neighbor`,
    ...(file.endsWith('.webp') ? ['-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6'] : []), file], px);

const { slugs, arts, size, places } = await readCrests();
const rows = Math.ceil(slugs.length / COLS);
const patch = (D, n) => drawCrest({ D, art: arts[n], place: places[slugs[n]], size, seed: n });
const sheet = (D) => {
  const out = new Uint8ClampedArray(COLS * D * rows * D * 4);
  slugs.forEach((_, n) => {
    const p = patch(D, n);
    for (let y = 0; y < D; y++) out.set(p.subarray(y * D * 4, (y + 1) * D * 4), ((Math.floor(n / COLS) * D + y) * COLS * D + (n % COLS) * D) * 4);
  });
  return [out, COLS * D, rows * D];
};

fs.mkdirSync(BARE_OUT, { recursive: true });
await Promise.all([
  ...TIERS.map((D) => save(path.join(SHEET_OUT, `crests_${D}.webp`), ...sheet(D))),
  ...slugs.map((s, n) => save(path.join(BARE_OUT, `${s}.webp`), drawCrest({ D: BARE, art: arts[n], place: places[s], size, bare: true }), BARE, BARE)),
]);
fs.writeFileSync(path.join(ROOT, 'src/data/crestSheet.json'), `${JSON.stringify({ cols: COLS, rows, tiers: TIERS, crests: slugs, layout })}\n`);
// Sheets of widths no longer in use
for (const f of fs.readdirSync(SHEET_OUT)) {
  const old = /^crests_(\d+)\.webp$/.exec(f);
  if (old && !TIERS.includes(+old[1])) fs.rmSync(path.join(SHEET_OUT, f));
}
if (PROOF) {
  fs.mkdirSync(PROOF, { recursive: true });
  await Promise.all([[TIERS[0], 2], [TIERS.at(-1), 4]].map(([D, by]) => save(path.join(PROOF, `patches-${D}.png`), ...sheet(D), by)));
}
console.log(`${slugs.length} crests written.`);
