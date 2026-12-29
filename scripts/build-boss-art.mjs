// Makes the bosses' pictures and names for their entrances and events, into public/assets/bosses/.
//
//   node scripts/build-boss-art.mjs [folder of masters]
//
// The masters lie in `new title_art/chat copies/` (ignored by git). The figures are cut free of the faint fog round
// them. What hangs free of a figure (the Zealot's censer, the Begotten's toys) becomes a picture of its own, so that
// it can swing; nothing is ever redrawn or warped. The names are the block letters in public/assets/text/, filled with each boss's
// own material and lit from the top left. src/data/bossArt.json gets every size, hanging point and letter. Needs ffmpeg.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.resolve(process.argv[2] ?? path.join(ROOT, 'new title_art/chat copies'));
const OUT = path.join(ROOT, 'public/assets/bosses');
const TEXT = path.join(ROOT, 'public/assets/text');
const INDEX = path.join(ROOT, 'src/data/bossArt.json');
const [W, H] = [864, 1152];
/** Below the first an edge is fog, above the second it is solid */
const [FOG, SOLID] = [90, 235];

/** What hangs: boxes that hold it and nothing else, in the master's pixels, and the point it swings from */
const FIGURES = {
  weaver: { from: 'weaver' },
  zealot: { from: 'zealot', hangs: { censer: { boxes: [[672, 445, 800, 840]], from: [738, 445] } } },
  begotten: {
    from: 'begotten',
    hangs: {
      wolf: { boxes: [[669, 607, 681, 770], [606, 736, 672, 862], [672, 757, 746, 862]], from: [674, 600] },
      bird: { boxes: [[724, 628, 734, 664], [681, 658, 771, 756]], from: [729, 622] },
      rabbit: { boxes: [[770, 644, 780, 770], [722, 762, 832, 910]], from: [774, 632] },
    },
  },
};

/** Letters by name: how the bright and the dark of the material are set, how deep the edge is cut, what outlines it */
const NAMES = {
  weaver: { text: 'weaver', says: 'THE WEAVER', surface: 'weaver_text.jpeg', scale: 0.62, gain: 1.12, edge: [26, 14, 16] },
  zealot: { text: 'zealot', says: 'THE ZEALOT', surface: 'zealot_text.jpeg', scale: 1, gain: 1.25, edge: [22, 9, 3] },
  begotten: { text: 'begotten', says: 'THE BEGOTTEN', surface: 'begotten_text.jpeg', scale: 1, gain: 0.34, edge: [10, 6, 4] },
  ossifex: { text: 'ossifex-final-boss', says: 'THE OSSIFEX', surface: 'bone_surface.jpg', scale: 0.8, gain: 1.05, edge: [18, 8, 7] },
};
/** Names are made this many times the size of their masks, with room round them for the edge */
const UP = 2;
const PAD = 10;
const BEVEL = 9;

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
const size = async (file) => {
  const p = spawn('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]);
  let out = '';
  for await (const d of p.stdout) out += d;
  return out.trim().split(',').map(Number);
};
const read = (file, fmt = 'rgba', vf) => run(['-i', file, ...(vf ? ['-vf', vf] : []), '-f', 'rawvideo', '-pix_fmt', fmt, '-']);
const write = (name, px, w, h) =>
  run(['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-c:v', 'libwebp', '-quality', '88', '-compression_level', '6', path.join(OUT, `${name}.webp`)], px);

/** A picture cut to what is on it: [pixels, left, top, width, height] */
const trim = (px, w, h) => {
  let [l, r, t, b] = [w, 0, h, 0];
  for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 24) {
    const [x, y] = [i % w, Math.floor(i / w)];
    [l, r, t, b] = [Math.min(l, x), Math.max(r, x), Math.min(t, y), Math.max(b, y)];
  }
  [l, t, r, b] = [Math.max(0, l - 1), Math.max(0, t - 1), Math.min(w - 1, r + 1), Math.min(h - 1, b + 1)];
  const [W2, H2] = [r - l + 1, b - t + 1];
  const out = Buffer.alloc(W2 * H2 * 4);
  for (let y = 0; y < H2; y++) px.copy(out, y * W2 * 4, ((y + t) * w + l) * 4, ((y + t) * w + r + 1) * 4);
  return [out, l, t, W2, H2];
};

/** Every connected piece of what `on` says is there, as lists of pixels */
const pieces = (on, w, h) => {
  const seen = new Uint8Array(w * h);
  const all = [];
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || !on(s)) continue;
    const [stack, piece] = [[s], []];
    seen[s] = 1;
    while (stack.length) {
      const p = stack.pop();
      piece.push(p);
      const x = p % w;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
        if (q >= 0 && q < w * h && !seen[q] && on(q)) { seen[q] = 1; stack.push(q); }
    }
    all.push(piece);
  }
  return all;
};

const index = { figures: {}, names: {} };
fs.mkdirSync(OUT, { recursive: true });

const figure = async ([name, { from, hangs = {} }]) => {
  const px = await read(path.join(SRC, `${from}.png`));
  if (px.length !== W * H * 4) throw new Error(`${from}.png is not ${W}x${H}`);
  for (let i = 3; i < px.length; i += 4) px[i] = Math.max(0, Math.min(255, Math.round(((px[i] - FOG) / (SOLID - FOG)) * 255)));
  // Dust: specks of a few pixels that belong to nothing
  for (const piece of pieces((i) => px[i * 4 + 3] > 0, W, H)) if (piece.length < 40) for (const p of piece) px[p * 4 + 3] = 0;

  const loose = {};
  for (const [part, { boxes, from: at }] of Object.entries(hangs)) {
    const own = Buffer.alloc(px.length);
    const taken = pieces((i) => { const [x, y] = [i % W, Math.floor(i / W)]; return px[i * 4 + 3] > 0 && boxes.some(([l, t, r, b]) => x >= l && x < r && y >= t && y < b); }, W, H);
    const main = taken.sort((a, b2) => b2.length - a.length)[0];
    for (const p of main) { px.copy(own, p * 4, p * 4, p * 4 + 4); px[p * 4 + 3] = 0; }
    loose[part] = { own, at };
  }
  const [body, l, t, w, h] = trim(px, W, H);
  await write(name, body, w, h);
  index.figures[name] = { w, h, hangs: {} };
  for (const [part, { own, at }] of Object.entries(loose)) {
    const [cut, pl, pt, pw, ph] = trim(own, W, H);
    await write(`${name}_${part}`, cut, pw, ph);
    index.figures[name].hangs[part] = { x: pl - l, y: pt - t, w: pw, h: ph, ox: at[0] - pl, oy: at[1] - pt };
  }
  console.log(name, w, h, JSON.stringify(index.figures[name].hangs));
};

const face = async () => {
  const px = await read(path.join(SRC, 'ossifex_closeup.png'));
  await write('ossifex_face', px, W, H);
  index.figures.ossifex_face = { w: W, h: H, hangs: {} };
};

const letters = async ([name, { text, says, surface, scale, gain, edge }]) => {
  const file = path.join(TEXT, `${text}.png`);
  const [mw, mh] = await size(file);
  const src = await read(file, 'rgba');
  // The letters are rows of blocks with hairlines between them: close those first
  const solid = new Uint8Array(mw * mh);
  for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) {
    const on = (a, b) => a >= 0 && b >= 0 && a < mw && b < mh && src[(b * mw + a) * 4 + 3] > 100 && src[(b * mw + a) * 4] > 110;
    solid[y * mw + x] = on(x, y) || (on(x, y - 1) && on(x, y + 1)) || (on(x - 1, y) && on(x + 1, y)) || (on(x, y - 2) && on(x, y + 1)) || (on(x, y - 1) && on(x, y + 2)) ? 1 : 0;
  }
  const [w, h] = [mw * UP + PAD * 2, mh * UP + PAD * 2];
  const big = new Uint8Array(w * h);
  for (let y = 0; y < mh * UP; y++) for (let x = 0; x < mw * UP; x++) big[(y + PAD) * w + x + PAD] = solid[Math.floor(y / UP) * mw + Math.floor(x / UP)];
  // How far each point of a letter is from its edge, and each point outside from a letter
  const far = (inside) => {
    const d = new Float32Array(w * h).fill(99);
    for (let i = 0; i < w * h; i++) if (Boolean(big[i]) !== inside) d[i] = 0;
    const pass = (from, to, step, near) => { for (let i = from; i !== to; i += step) for (const [o, c] of near) if (i + o >= 0 && i + o < w * h) d[i] = Math.min(d[i], d[i + o] + c); };
    pass(0, w * h, 1, [[-1, 1], [-w, 1], [-w - 1, 1.41], [-w + 1, 1.41]]);
    pass(w * h - 1, -1, -1, [[1, 1], [w, 1], [w + 1, 1.41], [w - 1, 1.41]]);
    return d;
  };
  const [deep, out] = [far(true), far(false)];
  const [sw, sh] = [Math.round(1024 * scale), Math.round(1024 * scale)];
  const skin = await read(path.join(SRC, surface), 'rgb24', `scale=${sw}:${sh}:flags=lanczos`);
  const px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!big[i]) {
      const a = Math.max(0, Math.min(1, 5.5 - out[i]));
      if (a) px.set([...edge, Math.round(a * 255)], i * 4);
      continue;
    }
    // Lit from the top left: a slope facing the light is bright, one turned away dark, the flat as it is
    const at = (a, b) => Math.min(BEVEL, a >= 0 && b >= 0 && a < w && b < h ? deep[b * w + a] : 0);
    const slope = (at(x + 2, y) - at(x - 2, y) + (at(x, y + 2) - at(x, y - 2)) * 1.3) / 9;
    const lit = gain * (1 + slope * 0.75) * (0.72 + 0.28 * Math.min(1, deep[i] / 4));
    const k = (((y + 90) % sh) * sw + (x % sw)) * 3;
    px.set([0, 1, 2].map((c) => Math.max(0, Math.min(255, Math.round(skin[k + c] * lit)))).concat(255), i * 4);
  }
  await write(`name_${name}`, px, w, h);
  // No letter touches the next, so an empty column is where one ends
  const ink = Array.from({ length: mw }, (_, x) => { for (let y = 0; y < mh; y++) if (solid[y * mw + x]) return true; return false; });
  const spans = [];
  for (let x = 0; x < mw; x++) if (ink[x]) { if (x && ink[x - 1]) spans.at(-1)[1] = x + 1; else spans.push([x, x + 1]); }
  const count = says.replace(' ', '').length;
  if (spans.length !== count) throw new Error(`${says}: ${spans.length} letters found, not ${count}`);
  // Each takes half of the room between it and its neighbours, at most the width of the edge
  const room = 3;
  index.names[name] = { w, h, says, letters: spans.map(([a, b]) => [(a - room) * UP + PAD, (b + room) * UP + PAD].map((v) => Math.max(0, Math.min(w, v)))) };
  console.log(says, `${w}x${h}`);
};

await Promise.all([...Object.entries(FIGURES).map(figure), face(), ...Object.entries(NAMES).map(letters)]);
// Always in one order, so that a rebuild that changes nothing changes nothing
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(INDEX, `${JSON.stringify({ figures: sorted(index.figures), names: sorted(index.names) }, null, 1)}\n`);
