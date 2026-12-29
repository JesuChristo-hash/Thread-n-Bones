/**
 * The title's rigging: ropes that hang, coils that grip, and knots between them. Everything is in the title's own
 * units (720 to the height of the stage), y down. Pure numbers: nothing here touches the page.
 */
export type Point = [number, number];
/** x, y, then as needed: brightness, opacity, width */
export type StripPoint = number[];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const GRAVITY = 1300;

// ---------- drawing: every thread is a strip of triangles ----------

const FLOATS_PER_VERTEX = 6;
export const mesh = { data: new Float32Array(FLOATS_PER_VERTEX * 60000), n: 0 };
/** This brightness is a shadow, not a thread */
export const DARK = -9;

export function strip(pts: StripPoint[], width: number, bright = 0.4, alpha = 1, dx = 0, dy = 0) {
  const n = pts.length;
  const d = mesh.data;
  if (n < 2 || alpha <= 0 || mesh.n + n * 36 > d.length) return;
  let len = 0;
  let o = mesh.n;
  let last: number[] | null = null;
  for (let i = 0; i < n; i++) {
    const a = pts[i ? i - 1 : 0];
    const b = pts[i < n - 1 ? i + 1 : i];
    const p = pts[i];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const l = Math.hypot(ex, ey) || 1;
    if (i) len += Math.hypot(p[0] - a[0], p[1] - a[1]);
    const w = width * (p[4] ?? 1);
    const nx = (-ey / l) * w;
    const ny = (ex / l) * w;
    const lit = bright === DARK ? DARK : p[2] ?? bright;
    const now = [p[0] + dx + nx, p[1] + dy + ny, p[0] + dx - nx, p[1] + dy - ny, len, lit, alpha * (p[3] ?? 1)];
    if (last) {
      for (const [v, side] of [[last, 0], [last, 1], [now, 0], [now, 0], [last, 1], [now, 1]] as Array<[number[], number]>) {
        d[o++] = v[side * 2];
        d[o++] = v[side * 2 + 1];
        d[o++] = side ? -1 : 1;
        d[o++] = v[4];
        d[o++] = v[5];
        d[o++] = v[6];
      }
    }
    last = now;
  }
  mesh.n = o;
}

// ---------- outlines: how thick a limb is where a thread goes round it ----------

export interface Outline {
  w: number;
  h: number;
  a: Uint8Array;
}
const solid = (m: Outline, x: number, y: number) =>
  x >= 0 && y >= 0 && x < m.w && y < m.h && m.a[(y | 0) * m.w + (x | 0)] > 127;
export function reach(m: Outline, x: number, y: number, nx: number, ny: number) {
  let t = 0;
  while (t < 120 && solid(m, x + nx * t, y + ny * t)) t += 0.5;
  return t;
}

export interface Coil {
  m: Outline;
  /** The middle of the limb and the way it runs, both in the picture's pixels */
  c: Point;
  ax: Point;
  /** Puts a pixel of the picture on the stage; `per` is pixels to a unit */
  to: (x: number, y: number) => Point;
  per: number;
  wd: number;
  turns?: number;
  on?: number;
  alpha?: number;
  seed?: number;
  trim?: number;
  lit?: number;
}

/** Each turn is measured on its own, so a coil follows the outline of what it is wound round */
export function coil({ m, c, ax, to, per, wd, turns = 4, on = 1, alpha = 1, seed = 0, trim = 0, lit = 0.42 }: Coil) {
  if (on <= 0 || alpha <= 0) return;
  let nx = -ax[1];
  let ny = ax[0];
  if (ny < -0.05 || (Math.abs(ny) <= 0.05 && nx < 0)) {
    nx = -nx;
    ny = -ny;
  }
  const pitch = wd * 1.78 * per;
  const over = wd * 0.5 * per - trim;
  const all: StripPoint[][] = [];
  const STEPS = 10;
  for (let k = 0; k < turns; k++) {
    const got = clamp(on * turns - k);
    if (got <= 0) break;
    const r = Math.sin((seed + 1) * 12.9 + k * 78.2);
    const o = (k - (turns - 1) / 2) * pitch + r * pitch * 0.1;
    const slant = pitch * (0.42 + r * 0.06);
    const x0 = c[0] + ax[0] * (o - slant);
    const y0 = c[1] + ax[1] * (o - slant);
    const x1 = c[0] + ax[0] * (o + slant);
    const y1 = c[1] + ax[1] * (o + slant);
    const lo = reach(m, x0, y0, -nx, -ny) + over;
    const hi = reach(m, x1, y1, nx, ny) + over;
    const pts: StripPoint[] = [];
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const e = Math.abs(2 * t - 1);
      const bow = (1 - e * e) * pitch * 0.16;
      const p = to(
        mix(x0 - nx * lo, x1 + nx * hi, t) + ax[0] * bow,
        mix(y0 - ny * lo, y1 + ny * hi, t) + ax[1] * bow,
      );
      // it turns away from the light as it goes over each edge
      pts.push([p[0], p[1], lit + mix(0.16, -0.26, t) - 0.62 * e ** 5, clamp((got - t) * 8), e > 0.97 ? 0.72 : 1]);
    }
    all.push(pts);
  }
  for (const p of all) strip(p.slice(1, -1), wd * 1.9, DARK, 0.55 * alpha, wd * 0.35, wd * 0.8);
  for (const p of all) strip(p, wd * 1.12, 0, alpha);
}

/** The knot a rope ends in: a hitch laid across the turns (when it has a `span`), and two cut ends */
export function knot([x, y]: Point, wd: number, angle: number, alpha: number, clock: number, seed: number, span = 0) {
  if (alpha <= 0) return;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const at = (u: number, v: number): Point => [x + (u * c - v * s) * wd, y + (u * s + v * c) * wd];
  if (span) {
    const hitch: StripPoint[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6) * 2 - 1;
      hitch.push([...at(t * span, 0.5 * (1 - t * t)), 0.5 - 0.5 * t ** 4, 1]);
    }
    strip(hitch, wd * 1.7, DARK, 0.5 * alpha, 0.3 * wd, 0.8 * wd);
    strip(hitch, wd * 1.02, 0.4, alpha);
  }
  for (const [side, len, lit] of [[-1, 3.6, 0.1], [1, 4.8, 0.22]]) {
    const end: StripPoint[] = [];
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      const sway = Math.sin(clock * 1.3 + seed * 2.1 + side) * 0.25 * k * k;
      end.push([x + (side * (1.1 + 1.6 * Math.sin(k * 1.9)) + sway) * wd, y + (0.5 + k * len) * wd, lit, i > 5 ? 0.5 : 1, 1 - 0.45 * k]);
    }
    strip(end, wd * 0.5, 0.16, alpha);
  }
  strip([at(-1.5, 0.4), at(0, 0.9), at(1.5, 0.4)], wd * 2.1, DARK, 0.6 * alpha, 0.2 * wd, 0.8 * wd);
  strip([[...at(-1.7, -0.5), 0.1], [...at(-0.5, 0.7), 0.4], [...at(0.9, 0.8), 0.3], [...at(1.7, -0.1), 0]], wd * 1.15, 0.3, alpha);
  strip([[...at(-1.5, 0.7), 0.05], [...at(-0.2, -0.6), 0.6], [...at(1.3, -0.8), 0.55], [...at(1.8, 0.3), 0.1]], wd * 1.1, 0.4, alpha);
}

// ---------- ropes: a chain of points that only know how far apart they may be ----------

export interface Rope {
  n: number;
  /** x, y, last x, last y for every point */
  p: Float64Array;
  /** Which link has been cut, if any */
  cut: number;
  /** How hard it is ringing */
  hit: number;
  live: boolean;
  /** Where its two ends were at the last frame */
  a: Point | null;
  b: Point | null;
}
export const makeRope = (n = 15): Rope => ({ n, p: new Float64Array(n * 4), cut: 0, hit: 0, live: false, a: null, b: null });

/** Lays a rope out straight, and at rest */
export function snapRope(r: Rope, a: Point, b: Point) {
  for (let i = 0; i < r.n; i++) {
    const t = i / (r.n - 1);
    const q = i * 4;
    r.p[q] = r.p[q + 2] = mix(a[0], b[0], t);
    r.p[q + 1] = r.p[q + 3] = mix(a[1], b[1], t);
  }
  r.live = true;
}

export interface RopeStep {
  /** Called between passes to hold some point of it where it should be */
  hold?: ((p: Float64Array) => void) | null;
  /** How much of its own weight it feels */
  weight?: number;
  /** How fast it comes to rest, per second */
  drag?: number;
}

/** One small step of `h` seconds. `b` null leaves the far end hanging free. */
export function stepRope(r: Rope, a: Point, b: Point | null, len: number, h: number, { hold, weight = 1, drag = 3.2 }: RopeStep = {}) {
  const { p, n } = r;
  const g = GRAVITY * h * h * weight;
  const keep = Math.max(0, 1 - drag * h);
  const pinEnds = () => {
    p[0] = a[0];
    p[1] = a[1];
    if (b) {
      p[n * 4 - 4] = b[0];
      p[n * 4 - 3] = b[1];
    }
  };
  for (let i = 0; i < n; i++) {
    const q = i * 4;
    const x = p[q];
    const y = p[q + 1];
    p[q] += (x - p[q + 2]) * keep;
    p[q + 1] += (y - p[q + 3]) * keep + g;
    p[q + 2] = x;
    p[q + 3] = y;
  }
  const gap = b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
  const seg = (Math.max(len, gap) / (n - 1)) * 0.998;
  for (let pass = 0; pass < 16; pass++) {
    pinEnds();
    for (let j = 0; j < n - 1; j++) {
      const i = pass & 1 ? n - 2 - j : j;
      if (r.cut && i === r.cut) continue;
      const q = i * 4;
      const dx = p[q + 4] - p[q];
      const dy = p[q + 5] - p[q + 1];
      const l = Math.hypot(dx, dy) || 1e-6;
      if (l <= seg) continue; // a thread pulls, it never pushes
      const e = (l - seg) / l;
      const w0 = i === 0 ? 0 : 1;
      const w1 = b && i === n - 2 ? 0 : 1;
      const w = w0 + w1 || 1;
      p[q] += (dx * e * w0) / w;
      p[q + 1] += (dy * e * w0) / w;
      p[q + 4] -= (dx * e * w1) / w;
      p[q + 5] -= (dy * e * w1) / w;
    }
    hold?.(p);
  }
  pinEnds();
}

/** Its line on the stage: rounded between the points, with the ringing of a plucked string on top */
export function ropeLine(r: Rope, clock: number, i0 = 0, i1 = r.n - 1): StripPoint[] {
  const out: StripPoint[] = [];
  const at = (i: number): Point => {
    const q = clamp(i, i0, i1) * 4;
    return [r.p[q], r.p[q + 1]];
  };
  const PARTS = 3;
  for (let i = i0; i < i1; i++) {
    const a = at(i - 1);
    const b = at(i);
    const c = at(i + 1);
    const d = at(i + 2);
    for (let s = 0; s < PARTS; s++) {
      const t = s / PARTS;
      const curve = (k: number) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([curve(0), curve(1)]);
    }
  }
  out.push(at(i1));
  if (r.hit > 0.02) {
    const m = out.length - 1;
    const [ax, ay] = out[0];
    const [bx, by] = out[m];
    const l = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = 1; i < m; i++) {
      const t = i / m;
      const w = r.hit * (Math.sin(Math.PI * t) * Math.cos(clock * 47) + 0.4 * Math.sin(2 * Math.PI * t) * Math.sin(clock * 83));
      out[i][0] -= ((by - ay) / l) * w;
      out[i][1] += ((bx - ax) / l) * w;
    }
  }
  return out;
}
