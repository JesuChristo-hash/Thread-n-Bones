// Cuts the moon out of the Blood Moon's card, so that it can glow, flicker and be eclipsed on its own (components/boss/BloodMoon.tsx).
//
//   node scripts/build-blood-moon.mjs
//
// The card, public/assets/cardbases/blood_moon.webp, is drawn by hand and only read here. Written are, beside it:
//   blood_moon_disc.webp     the moon as far as it can be seen: what stands before it (arch, clouds, towers) is left out
//   blood_moon_shadow.webp   what passes over it, in the painting's own pixels
// Both are the square MOON of the card. Needs ffmpeg on the PATH.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/assets/cardbases');
const W = 2000;
/** The square round the moon, in the card's pixels. BloodMoon.tsx quotes it. */
const MOON = { x: 455, y: 255, size: 594 };
const MIDDLE = { x: 751, y: 555, rx: 292, ry: 304 };
/** The arch that stands before it: the light on its stones is as red as the moon */
const ARCH = [518, 599];
/** One pixel of the painting */
const DOT = 4;

const card = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(DIR, 'blood_moon.webp'), '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 2 ** 26 });
const S = MOON.size;
const save = (name, px) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${S}x${S}`, '-i', '-', '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6', path.join(DIR, name)], { input: px });

// Red enough to be the moon
const red = new Uint8Array(S * S);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const [X, Y] = [x + MOON.x, y + MOON.y];
  const i = (Y * W + X) * 4;
  const [hi, lo] = [Math.max(card[i], card[i + 1], card[i + 2]), Math.min(card[i], card[i + 1], card[i + 2])];
  const round = Math.hypot((X - MIDDLE.x) / MIDDLE.rx, (Y - MIDDLE.y) / MIDDLE.ry) < 1;
  if (round && (X < ARCH[0] || X > ARCH[1]) && hi - lo > 62 && hi > 70) red[y * S + x] = 1;
}
// Its dark patches are no redder than the clouds, but the clouds reach the outside and the patches do not
const near = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (red[(y + b) * S + x + a] && x + a >= 0 && x + a < S) return true; return false; };
const outside = new Uint8Array(S * S);
const todo = [];
const visit = (x, y) => { const k = y * S + x; if (x < 0 || y < 0 || x >= S || y >= S || outside[k] || near(x, y, 1)) return; outside[k] = 1; todo.push(k); };
for (let k = 0; k < S; k++) { visit(k, 0); visit(k, S - 1); visit(0, k); visit(S - 1, k); }
while (todo.length) { const k = todo.pop(); const [x, y] = [k % S, Math.floor(k / S)]; visit(x + 1, y); visit(x - 1, y); visit(x, y + 1); visit(x, y - 1); }
const disc = Buffer.alloc(S * S * 4);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const k = y * S + x;
  // One pixel in from the outside, which was held off by as much
  const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => outside[(y + b) * S + x + a]);
  if (outside[k] || (edge && !red[k])) continue;
  card.copy(disc, k * 4, ((y + MOON.y) * W + x + MOON.x) * 4, ((y + MOON.y) * W + x + MOON.x) * 4 + 3);
  disc[k * 4 + 3] = 255;
}
save('blood_moon_disc.webp', disc);

// A disc of near black with a rim of old blood, its edge broken up as the painting breaks its own
const shadow = Buffer.alloc(S * S * 4);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const [a, b] = [Math.floor(x / DOT), Math.floor(y / DOT)];
  const d = Math.hypot((a + 0.5) * DOT - S / 2, (b + 0.5) * DOT - S / 2) / (S / 2);
  const grain = (BAYER[(b % 4) * 4 + (a % 4)] + 0.5) / 16;
  if (d > 1 - 0.07 * grain) continue;
  shadow.set(d > 0.9 - 0.12 * grain ? [58, 12, 16, 255] : [20, 7, 11, 255], (y * S + x) * 4);
}
save('blood_moon_shadow.webp', shadow);
console.log('The moon and its shadow are cut.');
