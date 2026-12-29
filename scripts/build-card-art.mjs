// Turns the full-size card art into the small WebP files the game loads.
//
//   node scripts/build-card-art.mjs [sourceDir] [name ...]
//
// sourceDir defaults to "new card_art" (the masters, about 5 MB each, kept out of git). Name one or
// more pictures (without .png) to rebuild only those. Needs ffmpeg on the PATH.
//
// Everything is redrawn on the pixel grid of the card frames (250x364), so a creature's pixels are the size of the
// frame's own: hard edges, a one-pixel dark outline, a little more contrast. How big a creature stands is its line
// in SIZE in src/data/cardArtLayout.ts, so rebuild a creature after changing that. Where its body lies in the picture, leaving out any halo,
// is written to src/data/cardArtBoxes.json; src/data/cardArtLayout.ts sizes and places it by that.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [srcArg, ...only] = process.argv.slice(2);
const SRC = path.resolve(ROOT, srcArg || 'new card_art');
const ART_OUT = path.join(ROOT, 'public/assets/cardart');
const BASE_OUT = path.join(ROOT, 'public/assets/cardbases');
const BOXES = path.join(ROOT, 'src/data/cardArtBoxes.json');
const LAYOUT = fs.readFileSync(path.join(ROOT, 'src/data/cardArtLayout.ts'), 'utf8');

/** Masters that are not creatures: the arch background, the loose halo and retired drafts. */
const NOT_CARDS = new Set(['art_bg', 'art_bg_old', 'halo', 'skeleton_old', 'hyphae_old']);
const N = 1024; // size the pictures are worked on at
const OUTLINE = 0.95; // outline thickness, in pixels of the card frame
const EDGE = 0.42; // how much of a pixel the picture must cover to be drawn there
const HAIR = 0.3; // the same for whiskers and other hairs, which are thinner than a pixel and get no outline of their own

/** The room a creature of size 1 may take and each one's size, read from the layout so there is one copy of both. */
const [, fullW, fullH] = /const FULL = \{ w: (\d+), h: (\d+) \}/.exec(LAYOUT).map(Number);
const SIZE = Object.fromEntries(
  [.../const SIZE[^=]*= \{([\s\S]*?)\n\};/.exec(LAYOUT)[1].replace(/\/\/.*/g, '').matchAll(/(\w+): ([\d.]+)/g)].map((m) => [m[1], +m[2]]),
);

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
/** Pictures turned before they are cut out, in degrees clockwise. The Tail is laid down so its cut end rests on the floor too. */
const TURN = { tail: -18 };

/** The picture at w x h, RGB already multiplied by alpha so clear pixels lend no colour to the edges. */
const read = (file, w, h, turn = 0) =>
  run(['-i', file, '-vf', `format=gbrap,premultiply=inplace=1,scale=${w}:${h}:flags=area,format=rgba${turn ? `,rotate=${turn}*PI/180:c=black@0` : ''}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
/** Saves w x h art pixels, each as a 2x2 block, so they stay crisp in the modes that draw creatures bigger than a card does. */
const write = (file, px, w, h) =>
  run(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', 'scale=iw*2:ih*2:flags=neighbor', '-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6', file], px);
const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Grows a mask by r pixels, giving every pixel a cover from 0 to 1. */
const grow = (mask, r) => {
  const R = Math.ceil(r);
  const out = new Float32Array(N * N);
  const disc = [];
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) disc.push([x, y, Math.min(1, Math.max(0, r + 0.5 - Math.hypot(x, y)))]);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (!mask[i]) continue;
      // Only the rim has anything to grow into
      if (x && y && x < N - 1 && y < N - 1 && mask[i - 1] && mask[i + 1] && mask[i - N] && mask[i + N]) continue;
      for (const [dx, dy, c] of disc) {
        const [X, Y] = [x + dx, y + dy];
        if (c && X >= 0 && Y >= 0 && X < N && Y < N && out[Y * N + X] < c) out[Y * N + X] = c;
      }
    }
  return out;
};

/** The parts of a mask at least s pixels across: whiskers and hairs fall away. */
const opened = (mask, s) => {
  const sum = new Int32Array((N + 1) * (N + 1));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) sum[(y + 1) * (N + 1) + x + 1] = mask[y * N + x] + sum[y * (N + 1) + x + 1] + sum[(y + 1) * (N + 1) + x] - sum[y * (N + 1) + x];
  const out = new Uint8Array(N * N);
  for (let y = 0; y + s <= N; y++)
    for (let x = 0; x + s <= N; x++)
      if (sum[(y + s) * (N + 1) + x + s] - sum[y * (N + 1) + x + s] - sum[(y + s) * (N + 1) + x] + sum[y * (N + 1) + x] >= s * s * 0.9)
        for (let j = 0; j < s; j++) out.fill(1, (y + j) * N + x, (y + j) * N + x + s);
  for (let i = 0; i < N * N; i++) out[i] &= mask[i];
  return out;
};

const buildCreature = async (name) => {
  const px = await read(path.join(SRC, `${name}.png`), N, N, TURN[name]);
  const gold = new Uint8Array(N * N);
  let golds = 0;
  for (let i = 0; i < N * N; i++) {
    const [r, g, b, a] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3]];
    if (a > 24 && r > 0.5 * a && g > 0.62 * r && b < 0.52 * r) {
      gold[i] = 1;
      if (a > 200 && r > 215 && g > 165 && b < 120) golds++;
    }
  }
  const halo = golds > N * N * 0.002 && !['bee', 'workerbee', 'flamingskeleton'].includes(name);

  // The body: solid 6x6 blocks that are not halo. Its rays are too thin to count, its disc too golden.
  const S = 6;
  const sum = new Int32Array((N + 1) * (N + 1));
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const on = px[i * 4 + 3] > 110 && !(halo && gold[i]) ? 1 : 0;
      sum[(y + 1) * (N + 1) + x + 1] = on + sum[y * (N + 1) + x + 1] + sum[(y + 1) * (N + 1) + x] - sum[y * (N + 1) + x];
    }
  const body = new Uint8Array(N * N);
  for (let y = 0; y + S <= N; y++)
    for (let x = 0; x + S <= N; x++)
      if (sum[(y + S) * (N + 1) + x + S] - sum[y * (N + 1) + x + S] - sum[(y + S) * (N + 1) + x] + sum[y * (N + 1) + x] >= S * S - (halo ? 3 : 8))
        for (let j = 0; j < S; j++) body.fill(1, (y + j) * N + x, (y + j) * N + x + S);
  // Loose crumbs (a gap between two rays, say) are not the body
  const seen = new Uint8Array(N * N);
  const parts = [];
  for (let i = 0; i < N * N; i++) {
    if (!body[i] || seen[i]) continue;
    const part = [i];
    seen[i] = 1;
    for (let k = 0; k < part.length; k++)
      for (const d of [-1, 1, -N, N]) {
        const j = part[k] + d;
        if (j >= 0 && j < N * N && body[j] && !seen[j]) {
          seen[j] = 1;
          part.push(j);
        }
      }
    parts.push(part);
  }
  const most = Math.max(...parts.map((p) => p.length));
  let [bx0, bx1, by0, by1, mx, m] = [N, 0, N, 0, 0, 0];
  for (const part of parts) {
    if (part.length < most * (halo ? 0.02 : 0.002)) {
      for (const i of part) body[i] = 0;
      continue;
    }
    for (const i of part) {
      const [x, y] = [i % N, (i / N) | 0];
      bx0 = Math.min(bx0, x);
      bx1 = Math.max(bx1, x);
      by0 = Math.min(by0, y);
      by1 = Math.max(by1, y);
      mx += x;
      m++;
    }
  }

  const span = Math.max(bx1 - bx0, by1 - by0) + 1;
  /** Pixels of the picture to one of the card frame. */
  const k = 1 / ((SIZE[name] ?? 1) * Math.min(fullW / (bx1 - bx0 + 1), fullH / (by1 - by0 + 1)));
  const solid = new Uint8Array(N * N);
  // Without a halo even the finest leg counts; with one, only the body does
  for (let i = 0; i < N * N; i++) solid[i] = halo ? body[i] : px[i * 4 + 3] > 110 ? 1 : 0;
  const thick = opened(solid, Math.round(1.7 * k));
  const rim = grow(thick, OUTLINE * k);

  // Tone, then the outline laid under the creature
  const img = new Float32Array(N * N * 4);
  let [x0, x1, y0, y1] = [N, 0, N, 0];
  for (let i = 0; i < N * N; i++) {
    const a = px[i * 4 + 3] / 255;
    let c = [0, 0, 0];
    if (a > 0) {
      c = [px[i * 4] / 255 / a, px[i * 4 + 1] / 255 / a, px[i * 4 + 2] / 255 / a].map((v) => Math.min(1, v));
      const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
      // Mid-tones are lifted so dark coats keep their modelling at card size, and colour is pushed a little
      const L = Math.pow(l, 0.86);
      c = c.map((v) => Math.min(1, Math.max(0, (L + (v - l) * 1.22 * (l > 0.02 ? L / l : 1) - 0.5) * 1.1 + 0.5)));
    }
    const under = solid[i] ? 0 : rim[i];
    const A = under + a * (1 - under);
    // The outline covers halo and clear ground alike
    img[i * 4] = c[0] * a * (1 - under) + 0.055 * under;
    img[i * 4 + 1] = c[1] * a * (1 - under) + 0.04 * under;
    img[i * 4 + 2] = c[2] * a * (1 - under) + 0.035 * under;
    img[i * 4 + 3] = A;
    if (A > 0.09) {
      const [x, y] = [i % N, (i / N) | 0];
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  }
  // Rays that hang below the feet would sink into the sill
  if (halo) y1 = Math.min(y1, by1 + Math.ceil(OUTLINE * k));

  const [w, h] = [Math.round((x1 - x0 + 1) / k), Math.round((y1 - y0 + 1) / k)];
  const small = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [sx, ex] = [x0 + x * k, x0 + (x + 1) * k];
      const [sy, ey] = [y0 + y * k, y0 + (y + 1) * k];
      let t = 0;
      const acc = [0, 0, 0, 0];
      for (let Y = Math.floor(sy); Y < ey && Y < N; Y++)
        for (let X = Math.floor(sx); X < ex && X < N; X++) {
          const f = (Math.min(ex, X + 1) - Math.max(sx, X)) * (Math.min(ey, Y + 1) - Math.max(sy, Y));
          t += f;
          for (let c = 0; c < 4; c++) acc[c] += img[(Y * N + X) * 4 + c] * f;
        }
      for (let c = 0; c < 4; c++) small[(y * w + x) * 4 + c] = acc[c] / t;
    }
  // Sharpen, still multiplied by alpha, then divide it back out
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const a = small[i + 3];
      const [cx, cy] = [Math.min(N - 1, Math.round(x0 + (x + 0.5) * k)), Math.min(N - 1, Math.round(y0 + (y + 0.5) * k))];
      // A halo keeps its soft edges, or its rays would break up into beads; everything else is all or nothing
      const hair = !rim[cy * N + cx] && !thick[cy * N + cx];
      const glow = halo && hair;
      if (a < (glow ? 0.08 : hair ? HAIR : EDGE)) continue;
      for (let c = 0; c < 3; c++) {
        let [blur, n] = [0, 0];
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const [X, Y] = [x + dx, y + dy];
            if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
            const j = (Y * w + X) * 4;
            blur += small[j + c];
            n += small[j + 3];
          }
        const v = small[i + c] / a;
        out[i + c] = clamp(255 * (v + 0.55 * (v - blur / n)));
      }
      out[i + 3] = glow ? clamp(255 * a * 1.25) : 255;
    }
  const file = path.join(ART_OUT, `${name}.webp`);
  await write(file, out, w, h);

  // The body within the finished picture, from 0 to 1, and the middle of its mass
  const fx = (v) => +((v - x0) / (x1 - x0 + 1)).toFixed(3);
  const fy = (v) => +((v - y0) / (y1 - y0 + 1)).toFixed(3);

  // Where it touches the ground, for its shadow: the places along its underside lower than all around them,
  // each as [middle, half width, height] within the finished picture
  const under = new Int32Array(N).fill(-1);
  for (let x = bx0; x <= bx1; x++) for (let y = by1; y >= by0 && under[x] < 0; y--) if (solid[y * N + x]) under[x] = y;
  const reach = Math.round(span * 0.045);
  const feet = [];
  let from = -1;
  for (let x = bx0; x <= bx1 + 1; x++) {
    let low = -1;
    for (let j = Math.max(bx0, x - reach); j <= Math.min(bx1, x + reach); j++) low = Math.max(low, under[j]);
    const on = x <= bx1 && under[x] > by1 - (by1 - by0) * 0.45 && under[x] >= low - span * 0.012;
    if (on && from < 0) from = x;
    if (!on && from >= 0) {
      const at = Math.max(...under.slice(from, x));
      if (x - from > span * 0.008) feet.push([fx((from + x) / 2), +((x - from) / 2 / (x1 - x0 + 1)).toFixed(3), fy(at)]);
      from = -1;
    }
  }
  return { name, bytes: fs.statSync(file).size, halo, box: { w, h, l: fx(bx0), r: fx(bx1 + 1), t: fy(by0), b: Math.min(1, fy(by1 + 1)), m: fx(mx / m), feet } };
};

// The opening of the stone arch, in pixels of the 250x364 card frame. CardView places the painting by the same numbers.
const RECESS = { x: 37, y: 68, w: 175, h: 187 };
const BG_SCALE = 1; // the painting is on the frame's pixel grid too
// The painting is drawn to the outline of the whole stone frame, trim and all, and lies underneath it: only what
// shows through the opening is kept. LIFT raises it a touch, so the blue band is as deep over the crown as at the sides.
const FRAME = { x: 28, y: 60, w: 192.5, h: 203 };
const LIFT = 4;
const FLOOR = 0.825; // where the stone floor begins, from the crown (0) to the foot (1) of the painting

/** The painted arch as it shows through the opening of the stone frame. */
const buildBackground = async () => {
  const frame = await read(path.join(BASE_OUT, 'card_base_NOCOST.png'), 250, 364);
  // The opening is the blue-green dark inside the frame; the frame's own shaded edge is brown or black
  const mask = new Uint8Array(RECESS.w * RECESS.h);
  const stack = [[124, 160]];
  while (stack.length) {
    const [x, y] = stack.pop();
    const [mx, my] = [x - RECESS.x, y - RECESS.y];
    if (mx < 0 || my < 0 || mx >= RECESS.w || my >= RECESS.h || mask[my * RECESS.w + mx]) continue;
    const i = (y * 250 + x) * 4;
    if (frame[i] > 75 || frame[i + 1] < frame[i] + 2) continue;
    mask[my * RECESS.w + mx] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  // No holes: every row is filled from edge to edge
  const rows = [];
  for (let y = 0; y < RECESS.h; y++) {
    const row = mask.subarray(y * RECESS.w, (y + 1) * RECESS.w);
    rows.push(row.includes(1) ? [row.indexOf(1), row.lastIndexOf(1)] : null);
  }
  if (process.env.SHOW_OPENING) console.log(rows.map((r, y) => `${y}:${r}`).join(' '));
  const inside = (x, y) => {
    const r = rows[Math.floor(y / BG_SCALE)];
    return !!r && x >= r[0] * BG_SCALE && x < (r[1] + 1) * BG_SCALE;
  };

  const [W, H] = [RECESS.w * BG_SCALE, RECESS.h * BG_SCALE];
  // Trim the clear margin, so the painted arch itself is what gets lined up
  const src = path.join(SRC, 'art_bg.png');
  const probe = await read(src, N, N);
  let [ax0, ax1, ay0, ay1] = [N, 0, N, 0];
  for (let i = 0; i < N * N; i++) {
    if (probe[i * 4 + 3] < 200) continue;
    const [x, y] = [i % N, (i / N) | 0];
    [ax0, ax1, ay0, ay1] = [Math.min(ax0, x), Math.max(ax1, x), Math.min(ay0, y), Math.max(ay1, y)];
  }
  const trim = `crop=iw*${(ax1 - ax0 + 1) / N}:ih*${(ay1 - ay0 + 1) / N}:iw*${ax0 / N}:ih*${ay0 / N}`;
  const [pw, ph] = [Math.round(FRAME.w * BG_SCALE), Math.round(FRAME.h * BG_SCALE)];
  const [ox, oy] = [Math.round((RECESS.x - FRAME.x) * BG_SCALE), Math.round((RECESS.y - FRAME.y + LIFT) * BG_SCALE)];
  const art = await run(['-i', src, '-vf', `${trim},scale=${pw}:${ph}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);

  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!inside(x, y)) continue;
      const i = (y * W + x) * 4;
      const j = ((y + oy) * pw + x + ox) * 4;
      const rgb = [art[j], art[j + 1], art[j + 2]];
      const l = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
      const floor = y + oy >= ph * FLOOR;
      // The ornament steps back a little; the parchment stays bright behind the creature and the floor is lit, so
      // shadows show on it
      const orn = floor ? 0 : Math.min(1, Math.max(0, (200 - l) / 60));
      // The frame stands proud of the painting and shades its edge
      let e = 1e9;
      for (let r = 1; r <= 5 && e > 5; r++)
        for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r], [-r * 0.7, -r * 0.7], [r * 0.7, -r * 0.7]])
          if (!inside(Math.round(x + dx * BG_SCALE), Math.round(y + dy * BG_SCALE)) && e > 5) e = r;
      const shade = e > 5 ? 1 : 0.5 + 0.1 * (e - 1);
      for (let k = 0; k < 3; k++) out[i + k] = clamp((l + (rgb[k] - l) * (1 - 0.08 * orn)) * (1 - 0.14 * orn) * shade * (floor ? 1.18 : 1));
      out[i + 3] = 255;
    }
  const file = path.join(BASE_OUT, 'art_bg.webp');
  await write(file, out, W, H);
  return { name: 'art_bg', bytes: fs.statSync(file).size };
};

const names = fs
  .readdirSync(SRC)
  .filter((f) => f.endsWith('.png'))
  .map((f) => f.slice(0, -4))
  .filter((n) => (only.length ? only.includes(n) : true));
const jobs = names.filter((n) => !NOT_CARDS.has(n)).map((n) => () => buildCreature(n));
if (names.includes('art_bg')) jobs.push(buildBackground);

const done = [];
const worker = async () => {
  while (jobs.length) done.push(await jobs.shift()());
};
await Promise.all(Array.from({ length: Math.max(2, Math.min(6, os.cpus().length - 2)) }, worker));

const boxes = fs.existsSync(BOXES) ? JSON.parse(fs.readFileSync(BOXES, 'utf8')) : {};
for (const r of done) if (r.box) boxes[r.name] = r.box;
const rows = Object.keys(boxes).sort().map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(boxes[k])}`);
fs.writeFileSync(BOXES, `{\n${rows.join(',\n')}\n}\n`);
console.log(`${done.length} pictures, ${Math.round(done.reduce((a, r) => a + r.bytes, 0) / 1024)} KB`);
console.log('with a halo:', done.filter((r) => r.halo).map((r) => r.name).sort().join(' '));
