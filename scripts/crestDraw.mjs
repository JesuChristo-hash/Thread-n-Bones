// How a crest is drawn: its symbol in bone, on a patch of dark leather sewn to the card with red thread. Pure: pixels in,
// pixels out. Shared by build-crests.mjs, which makes what the game shows, and the pages of place-crests.mjs, where crests
// are placed by hand, so the two cannot disagree.

/** Masters are square, this many pixels a side. */
export const MASTER = 340;
const solid = (px, x, y) => x >= 0 && y >= 0 && x < MASTER && y < MASTER && px[(y * MASTER + x) * 4 + 3] > 127;

/** Where a drawing goes when nobody has placed it: { x, y } is the master's point in the middle of the well and `r` how
 *  much of the master the well's radius shows, all as parts of the master's side. A full, round drawing is held back from
 *  the rim and a thin one goes right up to it, so that they look equally big. */
export const defaultPlace = (px) => {
  const edge = [];
  let [n, mx, my] = [0, 0, 0];
  for (let y = 0; y < MASTER; y++) for (let x = 0; x < MASTER; x++) {
    if (!solid(px, x, y)) continue;
    n++; mx += x; my += y;
    if (!solid(px, x - 1, y) || !solid(px, x + 1, y) || !solid(px, x, y - 1) || !solid(px, x, y + 1)) edge.push([x, y]);
  }
  const reach = (cx, cy) => edge.reduce((far, [x, y]) => Math.max(far, Math.hypot(x - cx, y - cy)), 0);
  // The middle of the smallest circle round it, then a third of the way to where its weight lies
  let [cx, cy] = [mx / n, my / n];
  for (let k = 1; k < 500; k++) {
    let [far, at] = [-1, edge[0]];
    for (const p of edge) { const d = Math.hypot(p[0] - cx, p[1] - cy); if (d > far) [far, at] = [d, p]; }
    cx += (at[0] - cx) / (k + 1); cy += (at[1] - cy) / (k + 1);
  }
  const round = reach(cx, cy);
  cx += (mx / n - cx) / 3; cy += (my / n - cy) / 3;
  const r = Math.max(reach(cx, cy) / 0.98, Math.sqrt(round * Math.sqrt(n / Math.PI)) / 0.84);
  return { x: cx / MASTER, y: cy / MASTER, r: r / MASTER };
};

const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
const mix = (a, b, f) => a.map((v, i) => v * (1 - f) + b[i] * f);
/** The painted outlines are darker than this; everything lighter is the drawing's own body. */
const LINE = 42;
/** Outline, shade, half light and light. */
const BONE = [[24, 16, 12], [142, 120, 86], [196, 175, 132], [234, 217, 178]];
const DARK = [18, 11, 9];
const LEATHER = [46, 30, 24];
const HEM = [72, 48, 35];
const EDGE = [24, 14, 10];
const THREAD = [[182, 54, 43], [148, 37, 32]];

/** How dark and how light a drawing's body gets, and how far its middle must be lifted, so that a red or dark one turns to
 *  bone as well as a pale one. */
const ranges = new WeakMap();
const rangeOf = (px) => {
  if (!ranges.has(px)) {
    const all = [];
    for (let i = 0; i < MASTER * MASTER; i++) {
      const l = lum(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
      if (px[i * 4 + 3] > 127 && l > LINE) all.push(l);
    }
    all.sort((a, b) => a - b);
    const [lo, mid, hi] = [0.08, 0.5, 0.92].map((f) => all[Math.floor(all.length * f)]);
    const at = Math.max(0.05, Math.min(0.95, (mid - lo) / (hi - lo || 1)));
    ranges.set(px, [lo, hi, Math.min(1, Math.log(0.5) / Math.log(at))]);
  }
  return ranges.get(px);
};

/** The patch's edge, seam and the room inside it, in pixels, and its number of stitches. */
const cutOf = (D) => (D >= 56 ? { seam: [2, 3.9], room: D / 2 - 5, stitches: D > 60 ? 14 : 11 } : { seam: [1.7, 3], room: D / 2 - 3.9, stitches: D > 40 ? 9 : 8 });
/** The part of the patch's radius a symbol has room in: for the page, where they are moved by hand. */
export const roomOf = (D) => cutOf(D).room / (D / 2);

/**
 * A crest D x D as rgba. `seed` makes each patch a little different in outline. With `bare` it is the symbol alone,
 * filling the picture's round. `size` is what every drawing is scaled by.
 */
export const drawCrest = ({ D, art, place, size = 1, seed = 0, bare = false }) => {
  const out = new Uint8ClampedArray(D * D * 4);
  const R = D / 2;
  const { seam, room: inner, stitches } = cutOf(D);
  const room = bare ? R - 1 : inner;
  const zoom = (place.r * MASTER) / size / room;
  const [lo, hi, lift] = rangeOf(art);
  const set = (x, y, p, f = 1) => {
    if (x < 0 || y < 0 || x >= D || y >= D) return;
    const i = (y * D + x) * 4;
    out.set([...(f < 1 ? mix([...out.subarray(i, i + 3)], p, f) : p), 255], i);
  };

  if (!bare) for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const [X, Y] = [x + 0.5 - R, y + 0.5 - R];
    const turn = Math.atan2(Y, X);
    const r = Math.hypot(X, Y) * (1.012 + 0.012 * Math.sin(3 * turn + seed * 2.1) + 0.012 * Math.sin(5 * turn + seed));
    const d = R - r;
    if (d < 0) continue;
    const lit = -(X + Y) / (r * 1.414 + 0.01);
    const grain = ((((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) >>> 5) % 7) - 3;
    let p;
    if (d < 1) p = EDGE;
    else if (d >= seam[0] && d < seam[1]) {
      const along = (((turn / (2 * Math.PI) + 1) * stitches + seed * 0.37) % 1);
      p = along < 0.56 ? THREAD[lit > 0 ? 0 : 1] : mix(HEM, EDGE, 0.62);
    } else if (d < seam[0]) p = HEM.map((v) => v * (1 + lit * 0.28) + grain);
    // Pulled down by the seam, so darker beside it
    else p = LEATHER.map((v) => v * (d < seam[1] + 1.2 ? 0.62 : 1 - lit * 0.1) + grain);
    set(x, y, p);
  }

  // The symbol: every pixel is one of four tones of bone
  const tone = new Int8Array(D * D).fill(-1);
  const A = 6;
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    let [hit, light] = [0, 0];
    for (let i = 0; i < A; i++) for (let j = 0; j < A; j++) {
      const [X, Y] = [x + (i + 0.5) / A - R, y + (j + 0.5) / A - R];
      if (Math.hypot(X, Y) > room) continue;
      const [ax, ay] = [Math.floor(place.x * MASTER + X * zoom), Math.floor(place.y * MASTER + Y * zoom)];
      if (!solid(art, ax, ay)) continue;
      hit++;
      const k = (ay * MASTER + ax) * 4;
      const l = lum(art[k], art[k + 1], art[k + 2]);
      if (l >= LINE) light += 0.35 + 0.65 * Math.max(0, Math.min(1, (l - lo) / (hi - lo || 1))) ** lift;
    }
    if (hit < A * A * 0.4) continue;
    const v = light / hit;
    tone[y * D + x] = v < 0.22 ? 0 : v < 0.52 ? 1 : v < 0.8 ? 2 : 3;
  }
  const on = (x, y) => x >= 0 && y >= 0 && x < D && y < D && tone[y * D + x] >= 0;
  const each = (f) => { for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) if (on(x, y)) f(x, y, tone[y * D + x]); };
  const inside = (x, y) => Math.hypot(x + 0.5 - R, y + 0.5 - R) <= room;
  if (!bare) each((x, y) => { if (inside(x + 1, y + 1)) set(x + 1, y + 1, DARK, 0.7); });
  each((x, y, v) => { if (v) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on(x + a, y + b) && (bare || inside(x + a, y + b))) set(x + a, y + b, DARK); });
  each((x, y, v) => set(x, y, BONE[v]));
  return out;
};
