// Makes the frames of crested cards: the plain frames with a little verdigris in the parchment.
//
//   node scripts/build-crest-frame.mjs
//
// Where the green lies is read from crest_art/frame/verdigris.png, the first painted version (too bright to show as it is).
// Only the place and the strength are taken from it, never its colours: those come from the plain frame, so the paper's
// grain, the ribbon, the wells, the cost tags and a rare's gold line stay as they are. Needs ffmpeg on the PATH.
import path from 'node:path';
import { ROOT, ffmpeg, readPixels } from './crestFiles.mjs';

const OUT = path.join(ROOT, 'public/assets/cardbases');
const [W, H] = [250, 364];
/** Old copper, and the most of it any pixel takes. */
const VERDIGRIS = [54, 132, 97];
const MOST = 0.88;

const read = (file) => readPixels(path.join(OUT, file));
const plain = await read('card_base_NOCOST.png');
const painted = await readPixels(path.join(ROOT, 'crest_art/frame/verdigris.png'));

/** How much greener than the bare parchment the painted frame is, 0 to 1. */
const raw = new Float32Array(W * H);
for (let n = 0; n < W * H; n++) {
  const i = n * 4;
  const green = (d) => (d[i + 1] + d[i + 2]) / 2 - d[i];
  if (plain[i + 3] > 200) raw[n] = Math.min(1, Math.max(0, (green(painted) - green(plain) - 14) / 110));
}
/** Softened by its neighbours, so that it lies on the paper as a stain and not as noise. */
const stain = raw.map((v, n) => {
  if (!v) return 0;
  let [sum, all] = [v * 2, 2];
  for (const k of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) if (raw[n + k] !== undefined) [sum, all] = [sum + raw[n + k], all + 1];
  return sum / all;
});

for (const rare of ['', 'RARE_']) {
  for (const cost of ['NOCOST', 'BLOODCOST', 'BONECOST']) {
    const out = await read(`${rare}card_base_${cost}.png`);
    for (let n = 0; n < W * H; n++) {
      const i = n * 4;
      // Whatever this frame has that the plainest one lacks (a tag, the gold line) lies on top of the stain
      if (!stain[n] || [0, 1, 2].some((c) => Math.abs(out[i + c] - plain[i + c]) > 8)) continue;
      const level = (out[i] * 0.3 + out[i + 1] * 0.59 + out[i + 2] * 0.11) / 122;
      const share = stain[n] * MOST;
      for (let c = 0; c < 3; c++) out[i + c] = Math.round(out[i + c] * (1 - share) + Math.min(255, VERDIGRIS[c] * level) * share);
    }
    await ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-compression_level', '9', '-pred', 'mixed', path.join(OUT, `${rare}bestowed_card_base_${cost}.png`)], out);
  }
}
