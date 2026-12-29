// Cuts the Merchant's pictures out of the masters in `new title_art/chat copies/` (ignored by git) for the game.
//
//   node scripts/build-merchant.mjs [folder of masters]
//
// The masters carry a faint fog all round the figure and are nowhere quite opaque: the fog is cut off and the figure
// made solid, nothing else is touched. Awake and asleep are cut with one frame, so they lie exactly on each other.
// Prints each picture's size, which MerchantFigure.tsx quotes. Needs ffmpeg on the PATH.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] ?? path.join(ROOT, 'new title_art/chat copies'));
const OUT = path.join(ROOT, 'public/assets/merchant');
const [W, H] = [1728, 2304];
/** Below the first the fog, above the second solid. */
const [FOG, SOLID] = [110, 225];

const SETS = [
  { height: 1000, pics: { whole: 'merchant' } },
  { height: 1000, pics: { awake: 'merchant_deal', asleep: 'merchant_deal_sleeping' } },
  { height: 900, pics: { arm: 'merchant_arm' } },
];

const run = (args, input) =>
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

/** The figure alone: fog gone, and of what is left only the largest piece (drops specks that float beside it). */
const cut = async (name) => {
  const px = await run(['-i', path.join(SRC, `${name}.png`), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
  if (px.length !== W * H * 4) throw new Error(`${name}.png is not ${W}x${H}`);
  for (let i = 3; i < px.length; i += 4) px[i] = Math.max(0, Math.min(255, Math.round(((px[i] - FOG) / (SOLID - FOG)) * 255)));
  const group = new Int32Array(W * H);
  const stack = new Int32Array(W * H);
  let [groups, best, most] = [0, 0, 0];
  for (let s = 0; s < W * H; s++) {
    if (group[s] || !px[s * 4 + 3]) continue;
    groups++;
    let [n, top] = [0, 0];
    stack[top++] = s;
    group[s] = groups;
    while (top) {
      const p = stack[--top];
      n++;
      const x = p % W;
      for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W])
        if (q >= 0 && q < W * H && !group[q] && px[q * 4 + 3]) { group[q] = groups; stack[top++] = q; }
    }
    if (n > most) [most, best] = [n, groups];
  }
  for (let i = 0; i < W * H; i++) if (group[i] !== best) px.fill(0, i * 4, i * 4 + 4);
  return px;
};

fs.mkdirSync(OUT, { recursive: true });
await Promise.all(SETS.map(async ({ height, pics }) => {
  const names = Object.keys(pics);
  const cuts = await Promise.all(names.map((n) => cut(pics[n])));
  let [l, r, t, b] = [W, 0, H, 0];
  for (const px of cuts) for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > 40) {
    const [x, y] = [i % W, Math.floor(i / W)];
    [l, r, t, b] = [Math.min(l, x), Math.max(r, x), Math.min(t, y), Math.max(b, y)];
  }
  [l, t, r, b] = [Math.max(0, l - 2), Math.max(0, t - 2), Math.min(W - 1, r + 2), Math.min(H - 1, b + 2)];
  const [w, h] = [r - l + 1, b - t + 1];
  const width = Math.round((w * height) / h);
  await Promise.all(cuts.map((px, i) =>
    run(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', `crop=${w}:${h}:${l}:${t},scale=${width}:${height}:flags=lanczos`,
      '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', path.join(OUT, `${names[i]}.webp`)], px)));
  for (const n of names) console.log(`${n}: ${width}x${height}, ${Math.round(fs.statSync(path.join(OUT, `${n}.webp`)).size / 1024)} KB`);
}));
