// Cuts the crest drawings out of the sheets they were painted on (new_crests/, not in git) into the masters the game is
// built from: crest_art/<crest>.png, each on nothing, 340x340. Needed again only when a sheet is redrawn; then run
// build-crests.mjs.
//
//   node scripts/cut-crests.mjs [proofDir]
//
// The sheets look grey in some viewers but are see-through round the drawings: that is what is cut by. A sheet without
// it is refused. With proofDir, all of them are put on magenta there. Needs ffmpeg on the PATH.
import fs from 'node:fs';
import path from 'node:path';
import { MASTER as N } from './crestDraw.mjs';
import { MASTERS, ROOT, ffmpeg } from './crestFiles.mjs';

const SRC = path.join(ROOT, 'new_crests');
const PROOF = process.argv[2] && path.resolve(process.argv[2]);

/** Each sheet: its file, how many drawings across and down, and whose they are in reading order. */
const SHEETS = [
  ['Gemini_Generated_Image (1).png', 3, 3, 'antspawner beeswithin leech guardian loosetail packanimal rampager scapegoat fledgling'],
  ['Gemini_Generated_Image (2).png', 3, 3, 'brittle burrower corpseeater dambuilder fecundity forager hefty morsel rabbithole'],
  ['Gemini_Generated_Image_518a154d93a311d7.png', 3, 2, 'shadow sprinter stinky tidallock trample waterborne'],
  ['Gemini_Generated_Image_89f62a737f941e71.png', 3, 3, 'demonspawn doublestrike madeofstone mightyleap omnistrike scavenger sharpquills trifurcatedstrike unkillable'],
  ['Gemini_Generated_Image_8e99c97fe8878b2e (1).png', 2, 2, 'airborne bifurcatedstrike touchofdeath worthysacrifice'],
  ['Gemini_Generated_Image_8e99c97fe8878b2e.png', 3, 3, 'amorphous armored bellist bloodlust bonedigger boneking hoarder leader manylives'],
];

/** Drawings whose shut-in see-through part is painted glass: what is painted there is kept. */
const GLASS = ['hoarder'];

const done = (await Promise.all(SHEETS.map(async ([file, cols, rows, names]) => {
  const W = cols * N;
  const read = (vf) => ffmpeg(['-i', path.join(SRC, file), '-vf', `${vf},format=rgba`, '-f', 'rawvideo', '-']);
  const small = `scale=${W}:${rows * N}:flags=area`;
  const [d, whole] = await Promise.all([read(`format=rgba,premultiply=inplace=1,${small},unpremultiply=inplace=1`), read(`format=rgb24,${small}`)]);
  return names.split(' ').map((slug, n) => {
    const p = Buffer.alloc(N * N * 4);
    const at = (y) => ((Math.floor(n / cols) * N + y) * W + (n % cols) * N) * 4;
    for (let y = 0; y < N; y++) d.copy(p, y * N * 4, at(y), at(y) + N * 4);
    const near = (i) => [i % N ? i - 1 : -1, i % N < N - 1 ? i + 1 : -1, i - N, i + N].filter((q) => q >= 0 && q < N * N);
    const on = (i) => p[i * 4 + 3] > 127;
    if ([0, N - 1, N * (N - 1), N * N - 1].some(on)) throw new Error(`${file}: nothing see-through round ${slug}`);
    if (GLASS.includes(slug)) {
      const open = new Set([0]);
      for (const i of open) for (const q of near(i)) if (!on(q)) open.add(q);
      for (let i = 0; i < N * N; i++) if (!open.has(i) && p[i * 4 + 3] < 255) whole.copy(p, i * 4, at(Math.floor(i / N)) + (i % N) * 4, at(Math.floor(i / N)) + (i % N) * 4 + 4);
    }
    // Dust
    const seen = new Uint8Array(N * N);
    for (let i = 0; i < N * N; i++) {
      if (seen[i] || !on(i)) { if (!on(i)) p.fill(0, i * 4, i * 4 + 4); continue; }
      const group = [i];
      seen[i] = 1;
      for (let k = 0; k < group.length; k++) for (const q of near(group[k])) if (!seen[q] && on(q)) { seen[q] = 1; group.push(q); }
      for (const q of group) if (group.length < 40) p.fill(0, q * 4, q * 4 + 4); else p[q * 4 + 3] = 255;
    }
    return [slug, p];
  });
}))).flat().sort((a, b) => (a[0] < b[0] ? -1 : 1));

if (PROOF) {
  fs.mkdirSync(PROOF, { recursive: true });
  const [C, H] = [8, Math.ceil(done.length / 8)];
  const all = Buffer.alloc(C * N * H * N * 4);
  for (let i = 0; i < all.length; i += 4) all.writeUInt32LE(0xffff00ff, i);
  done.forEach(([, p], n) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4;
      if (p[i + 3]) p.copy(all, ((Math.floor(n / C) * N + y) * C * N + (n % C) * N + x) * 4, i, i + 4);
    }
  });
  await ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${C * N}x${H * N}`, '-i', '-', '-vf', 'scale=2000:-1:flags=area', '-frames:v', '1', path.join(PROOF, 'cut.png')], all);
}
await Promise.all(done.map(([slug, p]) => ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${N}x${N}`, '-i', '-', path.join(MASTERS, `${slug}.png`)], p)));
console.log(`${done.length} drawings cut free.`);
