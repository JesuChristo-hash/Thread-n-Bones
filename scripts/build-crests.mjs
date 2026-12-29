// Turns the crest drawings into what the game shows.
//
//   node scripts/build-crests.mjs [proofDir]
//
// Masters are crest_art/*.png: a drawing on a flat grey disc. The disc, its rim and every grey pixel left along the
// drawing's edge are taken away, dark drawings are lifted so they read on a dark ground, and two things are written:
//   public/assets/sigils/<crest>.webp   the bare drawing, for screens that set it in a dark well of their own
//   public/assets/cardbases/crests_<D>.webp   every crest in its metal socket, D pixels of the 250x364 card frame wide,
//                                       in the order of src/data/crestSheet.json (CardView.tsx places them)
// All of it is saved with each pixel as a 2x2 block, like the card art. It stops if any grey of the old disc is left.
// With proofDir, sheets for looking at closely are put there. Needs ffmpeg on the PATH.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'crest_art');
const BARE_OUT = path.join(ROOT, 'public/assets/sigils');
const SHEET_OUT = path.join(ROOT, 'public/assets/cardbases');
const INDEX = path.join(ROOT, 'src/data/crestSheet.json');
const PROOF = process.argv[2] && path.resolve(process.argv[2]);

/** Socket widths on the card, in frame pixels: one crest, two, three, four or five, six or more. */
const TIERS = [78, 56, 48, 42, 36];
/** Crests to a row of a sheet. */
const COLS = 8;
/** The bare drawing's square. */
const BARE = 52;

/**
 * What single drawings need: `gain` in place of the worked-out brightening (too much turns red to pink), `greys` for
 * drawings with flat greys of their own, which are kept wherever an outline shuts them in, and `pockets` for those
 * where disc shows through small gaps, which are then cleared more strictly. Pale and greyish drawings would be eaten
 * into where their outline has a gap: `hue` is how little colour a pixel must have to count as disc there (30
 * elsewhere), `turns` how many pixels deep to peel (6 elsewhere), and `own` how many pale pixels on the edge have been
 * looked at and are the drawing's own.
 */
const TUNE = {
  madeofstone: { greys: true, gain: 1.35 },
  scavenger: { greys: true, turns: 2, own: 2 },
  scapegoat: { turns: 2, own: 6 },
  burrower: { greys: true },
  forager: { pockets: true },
  beeswithin: { pockets: true, hue: 12 },
  guardian: { pockets: true },
  doublestrike: { pockets: true },
  packanimal: { pockets: true, gain: 1.65 },
  rampager: { pockets: true },
  waterborne: { own: 2 },
  trample: { pockets: true, hue: 14 },
  sprinter: { pockets: true, hue: 22, own: 2 },
  hefty: { gain: 1.5 },
  worthysacrifice: { gain: 1.45 },
  shadow: { gain: 1.65 },
  morsel: { gain: 1.1 },
  brittle: { gain: 1.45 },
  rabbithole: { gain: 3.4 },
};

const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const sat = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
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
const save = (file, px, w, h, by = 2) =>
  run(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', `scale=iw*${by}:ih*${by}:flags=neighbor`,
    ...(file.endsWith('.webp') ? ['-c:v', 'libwebp', '-lossless', '1', '-compression_level', '6'] : []), file], px);

/** The drawing alone, cut free of its disc: { w, h, px (rgba), far (radius of the circle it needs) }. */
const cutOut = async (slug) => {
  const file = path.join(SRC, `${slug}.png`);
  const head = fs.readFileSync(file);
  const [w, h] = [head.readUInt32BE(16), head.readUInt32BE(20)];
  const d = await run(['-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']);
  const [cx, cy, R] = [(w - 1) / 2, (h - 1) / 2, 22.5];
  const rad = (i) => Math.hypot((i % w) - cx, Math.floor(i / w) - cy);
  const rgb = (i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
  const n4 = (p) => [p - 1, p + 1, p - w, p + w];
  const n8 = (p) => [...n4(p), p - w - 1, p - w + 1, p + w - 1, p + w + 1];
  const inside = (p) => p >= 0 && p < w * h && rad(p) <= R;
  const groups = (ok, near) => {
    const seen = new Uint8Array(w * h);
    const all = [];
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || !ok(i)) continue;
      const [stack, group] = [[i], []];
      seen[i] = 1;
      while (stack.length) {
        const p = stack.pop();
        group.push(p);
        for (const q of near(p)) if (q >= 0 && q < w * h && !seen[q] && ok(q)) { seen[q] = 1; stack.push(q); }
      }
      all.push(group);
    }
    return all;
  };

  // The disc's own grey is the middle one of what lies near its rim
  const rim = [];
  for (let i = 0; i < w * h; i++) if (rad(i) > 17 && rad(i) < 21.5 && sat(...rgb(i)) < 14 && d[i * 4] > 130) rim.push(d[i * 4]);
  rim.sort((a, b) => a - b);
  const grey = rim[rim.length >> 1] || 175;
  const isDisc = (i, t) => rgb(i).every((v) => Math.abs(v - grey) < t) && sat(...rgb(i)) < 18;

  const keep = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) keep[i] = rad(i) <= R ? 1 : 0;
  const own = TUNE[slug]?.greys;
  for (const g of groups((i) => inside(i) && isDisc(i, 32), n4)) {
    const open = g.some((p) => rad(p) > 20);
    if (open || (!own && g.length > 14)) for (const p of g) keep[p] = 0;
  }
  // Small pockets of disc shut in by the drawing: flatter and truer to the disc's grey than any light on a drawing
  const strict = TUNE[slug]?.pockets;
  if (!own) for (const g of groups((i) => keep[i] && isDisc(i, strict ? 45 : 14), n4)) if (g.length >= (strict ? 2 : 3)) for (const p of g) keep[p] = 0;
  // Where the drawing met the disc its edge took on some of the grey: peel that off, down to the dark outline
  const { hue = 30, turns = 6 } = TUNE[slug] ?? {};
  for (let turn = 0; turn < turns; turn++) {
    const peel = [];
    for (let i = 0; i < w * h; i++) {
      if (!keep[i] || sat(...rgb(i)) >= hue || lum(...rgb(i)) <= 72) continue;
      if (n4(i).some((q) => !keep[q])) peel.push(i);
    }
    for (const p of peel) keep[p] = 0;
  }
  // Slivers of the disc's rim, and dust
  for (const g of groups((i) => keep[i], n8)) if (g.length < 4 || g.every((p) => rad(p) > 18.5)) for (const p of g) keep[p] = 0;

  let [l, r, t, b] = [w, 0, h, 0];
  for (let i = 0; i < w * h; i++) if (keep[i]) {
    const [x, y] = [i % w, Math.floor(i / w)];
    [l, r, t, b] = [Math.min(l, x), Math.max(r, x), Math.min(t, y), Math.max(b, y)];
  }
  const [W, H] = [r - l + 1, b - t + 1];
  const px = new Float32Array(W * H * 4);
  let far = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y + t) * w + x + l;
    if (!keep[i]) continue;
    px.set([...rgb(i), 1], (y * W + x) * 4);
    far = Math.max(far, Math.hypot(x - (W - 1) / 2, y - (H - 1) / 2) + 0.5);
  }
  return { w: W, h: H, px, far, grey };
};

/** Whether a drawing's pixel is on its outside, beside one that was cut away. */
const onEdge = ({ w, h, px }, x, y) => {
  const gone = (a, b) => a < 0 || b < 0 || a >= w || b >= h || !px[(b * w + a) * 4 + 3];
  return !gone(x, y) && (gone(x - 1, y) || gone(x + 1, y) || gone(x, y - 1) || gone(x, y + 1));
};

/** Dark drawings are brightened as a whole so they stand out on a dark ground; light ones are left as drawn. */
const light = (slug, art) => {
  const { gain: set, hue = 30 } = TUNE[slug] ?? {};
  const n = art.w * art.h;
  const seen = [];
  for (let i = 0; i < n; i++) if (art.px[i * 4 + 3]) seen.push(lum(...art.px.subarray(i * 4, i * 4 + 3)));
  const lit = seen.filter((v) => v > 30).sort((a, b) => a - b);
  const at = (f) => lit[Math.floor(lit.length * f)] ?? 120;
  const gain = set ?? Math.max(1, Math.min(2.1, 132 / at(0.5), 235 / at(0.92)));
  const px = new Float32Array(art.px);
  for (let i = 0; i < n; i++) {
    if (!px[i * 4 + 3]) continue;
    const c = [...px.subarray(i * 4, i * 4 + 3)];
    const l = lum(...c);
    // The last of the disc's grey lies in the outline, too dark to see until it is brightened
    const stain = onEdge(art, i % art.w, Math.floor(i / art.w)) && l <= 72 && sat(...c) < hue;
    if (l <= 26 || stain) { px.set([20, 13, 10], i * 4); continue; }
    const T = l * gain + (gain - 1) * 10;
    const k = T / l;
    px.set(c.map((v) => Math.max(0, Math.min(255, T + (v * k - T) * 1.05))), i * 4);
  }
  return { ...art, px };
};

/** Lays the drawing in the middle of a D x D picture at `size`, no pixel further out than `room`, with a dark edge round it. */
const lay = (out, D, art, size, room) => {
  const c = (D - 1) / 2;
  const [W, H] = [Math.round(art.w * size), Math.round(art.h * size)];
  const [x0, y0] = [Math.round((D - W) / 2), Math.round((D - H) / 2)];
  const on = new Uint8Array(D * D);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const [ax, bx, ay, by] = [X / size, (X + 1) / size, Y / size, (Y + 1) / size];
    const sum = [0, 0, 0];
    let [hit, all] = [0, 0];
    for (let y = Math.floor(ay); y < by; y++) for (let x = Math.floor(ax); x < bx; x++) {
      const part = (Math.min(bx, x + 1) - Math.max(ax, x)) * (Math.min(by, y + 1) - Math.max(ay, y));
      if (part <= 0) continue;
      all += part;
      if (x >= art.w || y >= art.h) continue;
      const i = (y * art.w + x) * 4;
      if (!art.px[i + 3]) continue;
      hit += part;
      for (let k = 0; k < 3; k++) sum[k] += art.px[i + k] * part;
    }
    const [x, y] = [x0 + X, y0 + Y];
    if (hit / all < 0.45 || x < 0 || y < 0 || x >= D || y >= D || Math.hypot(x - c, y - c) > room) continue;
    out.set([sum[0] / hit, sum[1] / hit, sum[2] / hit, 255], (y * D + x) * 4);
    on[y * D + x] = 1;
  }
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    if (on[y * D + x] || Math.hypot(x - c, y - c) > room) continue;
    if ((x && on[y * D + x - 1]) || (x < D - 1 && on[y * D + x + 1]) || (y && on[(y - 1) * D + x]) || (y < D - 1 && on[(y + 1) * D + x]))
      out.set([12, 8, 7, 255], (y * D + x) * 4);
  }
};

/** A round well of dark earth in an aged metal rim, lit from the top left like the stat gems. */
const socket = (D, art) => {
  const out = new Uint8ClampedArray(D * D * 4);
  const [c, R, rim] = [(D - 1) / 2, D / 2, D >= 50 ? 6 : 5];
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const r = Math.hypot(x - c, y - c);
    if (r > R) continue;
    const away = (x - c + y - c) / (r * 1.414 + 0.01); // -1 toward the light, 1 away from it
    let p;
    if (r > R - 1.2) p = [18, 12, 10];
    else if (r > R - rim + 1.2) {
      const v = (r > R - rim / 2 - 0.4 ? 1 : 0.66) * (1 - away * 0.38);
      p = [164 * v, 146 * v, 108 * v];
    } else if (r > R - rim) p = [12, 8, 7];
    else {
      const v = 1.12 - 0.42 * (r / R) + away * 0.1 * (r / R);
      p = [50 * v, 37 * v, 31 * v];
    }
    out.set([...p, 255], (y * D + x) * 4);
  }
  const room = R - rim;
  lay(out, D, art, Math.min(D > 70 ? 1.25 : 1.12, (room - 0.2) / (art.far * 0.93)), room);
  return out;
};

const bare = (art) => {
  const out = new Uint8ClampedArray(BARE * BARE * 4);
  lay(out, BARE, art, Math.min(1.12, (BARE / 2 - 1) / art.far), BARE);
  return out;
};

const sheetOf = (pics, D, cols, ground) => {
  const rows = Math.ceil(pics.length / cols);
  const out = new Uint8ClampedArray(cols * D * rows * D * 4);
  if (ground) for (let i = 0; i < out.length; i += 4) out.set(ground, i);
  pics.forEach((p, n) => {
    for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
      const i = (y * D + x) * 4;
      if (p[i + 3]) out.set(p.subarray(i, i + 4), ((Math.floor(n / cols) * D + y) * cols * D + (n % cols) * D + x) * 4);
    }
  });
  return [out, cols * D, rows * D];
};

const slugs = fs.readdirSync(SRC).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
const raw = await Promise.all(slugs.map(cutOut));
const arts = raw.map((a, i) => light(slugs[i], a));

// Nothing pale and grey may be left on the outside of a drawing, as cut or once brightened
let dirty = 0;
slugs.forEach((slug, n) => {
  const { hue = 30, own = 0 } = TUNE[slug] ?? {};
  for (const [when, a] of [['as cut', raw[n]], ['once brightened', arts[n]]]) {
    let left = 0;
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) {
      const p = a.px.subarray((y * a.w + x) * 4, (y * a.w + x) * 4 + 3);
      if (onEdge(a, x, y) && sat(...p) < hue && lum(...p) > 72) left++;
    }
    if (left > own) { dirty++; console.log(`${slug}: ${left} grey pixels on its edge ${when}`); }
  }
});

if (PROOF) {
  fs.mkdirSync(PROOF, { recursive: true });
  const loud = [255, 0, 255, 255];
  const half = Math.ceil(slugs.length / 2);
  const plain = raw.map(bare);
  for (const [name, set] of [['cut-a', plain.slice(0, half)], ['cut-b', plain.slice(half)]]) await save(path.join(PROOF, `${name}.png`), ...sheetOf(set, BARE, 8, loud), 4);
  // The ones whose edges cannot be judged by rule alone, large
  const close = raw.filter((_, i) => ['hue', 'turns', 'greys', 'pockets'].some((k) => k in (TUNE[slugs[i]] ?? {})));
  await save(path.join(PROOF, 'close.png'), ...sheetOf(close.map(bare), BARE, 6, loud), 5);
  await save(path.join(PROOF, 'sockets.png'), ...sheetOf(arts.map((a) => socket(56, a)), 56, 12, [192, 143, 98, 255]), 3);
}
if (dirty) { console.error(`Some crests still carry a bit of their old disc; nothing written.`); process.exit(1); }

fs.mkdirSync(BARE_OUT, { recursive: true });
await Promise.all(arts.map((a, i) => save(path.join(BARE_OUT, `${slugs[i]}.webp`), bare(a), BARE, BARE)));
for (const D of TIERS) await save(path.join(SHEET_OUT, `crests_${D}.webp`), ...sheetOf(arts.map((a) => socket(D, a)), D, COLS));
fs.writeFileSync(INDEX, `${JSON.stringify({ cols: COLS, rows: Math.ceil(slugs.length / COLS), tiers: TIERS, crests: slugs })}\n`);
console.log(`${slugs.length} crests written, no grey left on any edge.`);
