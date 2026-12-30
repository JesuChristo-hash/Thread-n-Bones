// The map's music for Acts II to IV: node scripts/build-map-music.mjs [2|3|4]
// The same tune and chords as the first map's (build_map_theme in gen_audio.py), played by what each land has:
// bones and a hollow flute in the ossuary, organ, bell and drums at the storm's chapel, a failing music box at the end.
// Every note is laid on a ring, so the end runs into the beginning without a seam. Needs ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SR = 44100;
const TAU = Math.PI * 2;
const OUT = path.resolve('public/assets/audio');
const LEVEL_DB = -26; // heard as loud as map_theme.ogg

const hz = (p) => 440 * 2 ** ((p - 69) / 12);
const makeRng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
let rand = makeRng(1);
const spread = (n) => (rand() * 2 - 1) * n;

// ---- the score: eight chords of eight beats, and the tune over them ----
const CHORDS = [
  { bass: 38, arp: [50, 57, 62, 64, 65, 64, 62, 57], high: [62, 65, 69] },
  { bass: 46, arp: [46, 53, 57, 62, 65, 62, 57, 53], high: [62, 65, 69] },
  { bass: 48, arp: [48, 55, 57, 64, 67, 64, 57, 55], high: [60, 64, 67] },
  { bass: 45, arp: [45, 52, 55, 60, 64, 60, 55, 52], high: [60, 64, 69] },
  { bass: 43, arp: [43, 50, 55, 57, 58, 57, 55, 50], high: [62, 67, 70] },
  { bass: 41, arp: [41, 48, 53, 57, 62, 57, 53, 48], high: [60, 65, 69] },
  { bass: 39, arp: [39, 46, 55, 58, 62, 58, 55, 46], high: [58, 62, 67] },
  { bass: 45, arp: [45, 52, 57, 62, 64, 62, 57, 52], high: [62, 64, 69] },
];
const TUNE = [
  [16, 69, 3], [19, 67, 1], [20, 64, 3.5], [26, 67, 2], [28, 64, 3.5],
  [34, 70, 2.5], [36.5, 69, 1.5], [38, 67, 2], [40, 65, 3.5],
  [48, 67, 2], [50, 65, 2], [52, 62, 3.5], [56, 64, 4.5],
];
const chordAt = (beat) => CHORDS[Math.floor((beat % 64) / 8)];
/** The chord's own note next under the tune, at least a third below */
const under = (pitch, beat) => {
  const { high, arp } = chordAt(beat);
  const near = [...high, ...arp].flatMap((p) => [p, p - 12]).filter((p) => p <= pitch - 3);
  return Math.max(...near);
};

// ---- voices: each gives one note as a mono strip ----
const strip = (seconds) => new Float32Array(Math.ceil(seconds * SR));
const swell = (t, dur, rise, fall) => Math.min(1, t / rise) ** 1.5 * (t > dur ? Math.max(0, 1 - (t - dur) / fall) ** 2 : 1);
/** A sawtooth without the harsh folding of a plain one */
const saw = (ph, dt) => {
  let v = 2 * ph - 1;
  if (ph < dt) { const x = ph / dt; v -= x + x - x * x - 1; }
  else if (ph > 1 - dt) { const x = (ph - 1) / dt; v -= x * x + x + x + 1; }
  return v;
};
/** State-variable filter: call with a cutoff for each sample; gives low and band */
const filter = () => {
  let a = 0, b = 0;
  return (x, cut, q) => {
    const g = Math.tan(Math.PI * Math.min(cut, 16000) / SR), k = 1 / q;
    const v1 = (a + g * (x - b)) / (1 + g * (g + k));
    const v2 = b + g * v1;
    a = 2 * v1 - a; b = 2 * v2 - b;
    return [v2, v1 * k];
  };
};

/** Struck things: a few tones that each die away in their own time */
const struck = (pitch, modes, { knock = 0, knockHz = 900, cents = 0, last = 0 } = {}) => {
  const f = hz(pitch) * 2 ** (cents / 1200);
  const long = Math.max(...modes.map((m) => m[2]));
  const out = strip(Math.min(9, long * 5.5 + last));
  for (const [ratio, amp, decay] of modes) {
    const w = TAU * f * ratio / SR;
    if (w > 2.6) continue;
    const ph = rand() * 0.6;
    for (let i = 0; i < out.length; i++) out[i] += amp * Math.sin(w * i + ph) * Math.exp(-i / (SR * decay)) * Math.min(1, i / 40);
  }
  if (knock) {
    const flt = filter();
    for (let i = 0; i < SR * 0.05; i++) out[i] += knock * flt(spread(1), knockHz, 2.2)[1] * Math.exp(-i / (SR * 0.009));
  }
  return out;
};
const bone = (p, v) => struck(p, [[1, 0.8, 0.34 * (62 / p) ** 2], [2.71, 0.34, 0.11], [5.15, 0.16, 0.045], [8.4, 0.07, 0.02]], { knock: 0.9 * v, knockHz: 1150 + 14 * p, cents: spread(6) });
const drop = (p) => struck(p, [[1, 0.8, 0.5], [2.76, 0.14, 0.16]], { cents: spread(8) });
const musicBox = (p, cents) => struck(p, [[1, 0.8, 1.25], [2.003, 0.2, 0.8], [6.27, 0.13, 0.16], [11.1, 0.04, 0.05]], { knock: 0.18, knockHz: 3200, cents });
const bell = (p) => struck(p, [[0.5, 0.55, 2.6], [1, 0.6, 1.7], [1.183, 0.42, 1.25], [1.506, 0.22, 0.8], [2, 0.5, 1.05], [2.514, 0.17, 0.45], [2.662, 0.14, 0.4], [3.011, 0.15, 0.32], [4.166, 0.08, 0.18]], { knock: 0.25, knockHz: 1500 });
const kettle = (p) => struck(p, [[1, 0.9, 0.62], [1.504, 0.5, 0.42], [1.742, 0.16, 0.2], [2.0, 0.3, 0.28], [2.44, 0.14, 0.16]], { knock: 0.8, knockHz: 240 });
const thump = () => {
  const out = strip(1.3); let ph = 0; const flt = filter();
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    ph += TAU * (45 + 44 * Math.exp(-t / 0.035)) / SR;
    out[i] = Math.sin(ph) * Math.exp(-t / 0.24) * Math.min(1, i / 60) + flt(spread(1), 170, 0.8)[0] * 0.8 * Math.exp(-t / 0.05);
  }
  return out;
};

/** Bowed strings: several players a little apart, each with their own vibrato, through a wooden body */
const bowed = (pitch, dur, { players = 4, rise = 0.5, fall = 0.9, bright = 1, shake = 0.13 } = {}) => {
  const out = strip(dur + fall), f = hz(pitch);
  const who = Array.from({ length: players }, () => ({ ph: rand(), off: spread(players > 1 ? 7 : 0), rate: 4.7 + rand() * 0.9, at: rand() * TAU, late: 0.25 + rand() * 0.35 }));
  const low = filter(), b1 = filter(), b2 = filter(), b3 = filter(), air = filter();
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, e = swell(t, dur, rise, fall);
    let x = 0;
    for (const w of who) {
      const v = shake * Math.min(1, Math.max(0, t - w.late) / 0.7) * Math.sin(TAU * w.rate * t + w.at);
      const dt = f * 2 ** ((v + w.off / 100) / 12) / SR;
      w.ph += dt; if (w.ph >= 1) w.ph -= 1;
      x += saw(w.ph, dt);
    }
    x = x / Math.sqrt(players) + air(spread(1), f * 3, 0.8)[1] * 0.06;
    const l = low(x, (500 + f * 2.6) * bright * (0.45 + 0.55 * e), 0.7)[0];
    out[i] = e * (l * 0.62 + b1(l, 275, 3)[1] * 0.5 + b2(l, 460, 3)[1] * 0.34 + b3(x, 1250, 2)[1] * 0.07 * bright);
  }
  return out;
};
/** A hollow flute, more breath than metal */
const flute = (pitch, dur) => {
  const out = strip(dur + 0.45), f = hz(pitch), breath = filter(); let ph = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, e = swell(t, dur, 0.16, 0.45);
    const v = Math.min(1, Math.max(0, t - 0.5) / 0.9) * Math.sin(TAU * 4.6 * t);
    ph += TAU * f * 2 ** ((0.11 * v - 0.35 * Math.exp(-t / 0.05)) / 12) / SR;
    const tone = Math.sin(ph) + 0.16 * Math.sin(2 * ph + 0.4) + 0.11 * Math.sin(3 * ph) + 0.03 * Math.sin(5 * ph);
    out[i] = e * (tone * (0.62 + 0.09 * v) + breath(spread(1), f * 1.01, 5)[1] * (0.5 + 0.9 * Math.exp(-t / 0.07)));
  }
  return out;
};
/** Pipes: the stops are octaves and a twelfth, each a hair out of tune with the others */
const STOPS = { soft: [[1, 0.8], [2, 0.28]], full: [[0.5, 0.45], [1, 0.8], [2, 0.5], [3, 0.2], [4, 0.24]], pedal: [[0.5, 0.5], [1, 0.9], [2, 0.22]] };
const pipe = (pitch, dur, stops) => {
  const out = strip(dur + 0.22), f = hz(pitch), chiff = filter();
  for (const [ratio, amp] of STOPS[stops]) {
    const w = TAU * f * ratio * 2 ** (spread(3.5) / 1200) / SR, at = rand() * TAU, rise = 0.05 + 0.05 * rand();
    for (let i = 0; i < out.length; i++) {
      const t = i / SR, ph = w * i + at + 0.05 * Math.sin(TAU * 5.1 * t);
      out[i] += amp * swell(t, dur, rise, 0.22) * (Math.sin(ph) + 0.3 * Math.sin(2 * ph) + 0.16 * Math.sin(3 * ph) + 0.06 * Math.sin(4 * ph) + 0.05 * Math.sin(5 * ph));
    }
  }
  for (let i = 0; i < SR * 0.12; i++) out[i] += chiff(spread(1), f * 2.5, 3)[1] * 0.35 * Math.exp(-i / (SR * 0.025));
  return out;
};
/** Far voices on a dark "oh" */
const choir = (pitch, dur) => {
  const fall = 1.3, out = strip(dur + fall), f = hz(pitch);
  const who = Array.from({ length: 6 }, () => ({ ph: rand(), off: spread(13), rate: 4.4 + rand() * 1.3, at: rand() * TAU, drift: rand() * TAU }));
  const f1 = filter(), f2 = filter(), f3 = filter();
  for (let i = 0; i < out.length; i++) {
    const t = i / SR; let x = 0;
    for (const w of who) {
      const dt = f * 2 ** ((0.14 * Math.sin(TAU * w.rate * t + w.at) + 0.06 * Math.sin(1.7 * t + w.drift) + w.off / 100) / 12) / SR;
      w.ph += dt; if (w.ph >= 1) w.ph -= 1;
      x += saw(w.ph, dt);
    }
    x /= 2.4;
    out[i] = swell(t, dur, 1.4, fall) * (f1(x, 390, 4)[1] * 0.95 + f2(x, 760, 6)[1] * 0.42 + f3(x, 2450, 7)[1] * 0.04);
  }
  return out;
};
/** Low horns: the louder they grow, the more edge they have */
const horn = (pitch, dur) => {
  const fall = 0.6, out = strip(dur + fall), f = hz(pitch), low = filter();
  const who = [{ ph: rand(), off: 4 }, { ph: rand(), off: -5 }, { ph: rand(), off: 1 }];
  for (let i = 0; i < out.length; i++) {
    const t = i / SR, e = swell(t, dur, 0.35, fall) * (0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, t / dur)));
    let x = 0;
    for (const w of who) { const dt = f * 2 ** (w.off / 1200) / SR; w.ph += dt; if (w.ph >= 1) w.ph -= 1; x += saw(w.ph, dt); }
    out[i] = e * low(x / 1.7, f * (1.3 + 3.6 * e * e), 0.8)[0];
  }
  return out;
};

// ---- the ring everything is laid on, and the room it sounds in ----
const makeRing = (bpm, beats) => {
  const n = Math.round(beats * 60 / bpm * SR);
  const bus = { dry: [new Float32Array(n), new Float32Array(n)], wet: [new Float32Array(n), new Float32Array(n)] };
  /** side -1 left to 1 right; far 0 beside us, 1 at the other end of the hall */
  const lay = (beat, note, level, side = 0, far = 0.4) => {
    const from = Math.round(beat * 60 / bpm * SR + spread(0.006 * SR)) + n;
    const a = (side + 1) * Math.PI / 4, gl = Math.cos(a) * level, gr = Math.sin(a) * level;
    for (let i = 0; i < note.length; i++) {
      const k = (from + i) % n, v = note[i];
      bus.dry[0][k] += v * gl * (1 - 0.7 * far); bus.dry[1][k] += v * gr * (1 - 0.7 * far);
      bus.wet[0][k] += v * gl * (0.25 + far); bus.wet[1][k] += v * gr * (0.25 + far);
    }
  };
  return { n, bus, lay };
};
const inRoom = ({ n, bus }, { hold, damp, wet }) => {
  const lengths = [2003, 2417, 2909, 3463, 4093, 4729, 5387, 6089];
  const lines = lengths.map((l) => new Float32Array(l)), at = new Int32Array(8), low = new Float32Array(8), v = new Float32Array(8);
  const out = [new Float32Array(n), new Float32Array(n)];
  let hl = 0, hr = 0;
  // the first round only fills the hall, so its echo is already there when the ring begins
  for (let round = 0; round < 2; round++) for (let i = 0; i < n; i++) {
    hl += 0.018 * (bus.wet[0][i] - hl); hr += 0.018 * (bus.wet[1][i] - hr);
    const sl = bus.wet[0][i] - hl, sr = bus.wet[1][i] - hr;
    for (let c = 0; c < 8; c++) { low[c] += damp * (lines[c][at[c]] - low[c]); v[c] = low[c]; }
    for (let h = 1; h < 8; h <<= 1) for (let c = 0; c < 8; c++) if (!(c & h)) { const a = v[c], b = v[c | h]; v[c] = a + b; v[c | h] = a - b; }
    for (let c = 0; c < 8; c++) { lines[c][at[c]] = v[c] * hold / Math.sqrt(8) + (c & 1 ? sr : sl) * 0.35; if (++at[c] >= lengths[c]) at[c] = 0; }
    if (round) {
      out[0][i] = bus.dry[0][i] + wet * 0.2 * (v[0] + v[2] + v[4] + v[6]);
      out[1][i] = bus.dry[1][i] + wet * 0.2 * (v[1] + v[3] + v[5] + v[7]);
    }
  }
  return out;
};

const SCORES = {
  /** The Weeping Ossuary: drips, bones struck like bars, a flute heard down the ribs */
  2: () => {
    const ring = makeRing(58, 128), { lay } = ring;
    for (let half = 0; half < 2; half++) {
      const at = half * 64;
      CHORDS.forEach((c, k) => {
        const b = at + k * 8;
        lay(b, bowed(c.bass, 7.6 * 60 / 58, { rise: 1.6, fall: 2, bright: 0.7 }), 0.26, -0.15, 0.5);
        lay(b, bowed(c.bass + 12, 7.6 * 60 / 58, { rise: 2.2, fall: 2, bright: 0.8 }), 0.16, 0.2, 0.6);
        // it falls where the first map's harp rises, with holes in it
        const down = [...c.arp].reverse();
        [0, 1, 3, 4, 6].forEach((s, j) => lay(b + s * 0.75, bone(down[s] + 12, 1), 0.30 - 0.03 * j, -0.35 + 0.12 * j, 0.45));
        if (half || k % 2) [1, 4].forEach((s, j) => lay(b + 5.25 + j * 0.75, bone(down[s] + 12, 0.7), 0.13, 0.55, 0.9));
        if (half) for (const p of c.high) lay(b + 0.4, choir(p - 12, 6.6 * 60 / 58), 0.21, spread(0.5), 0.9);
        for (let d = 0; d < 2; d++) lay(b + rand() * 7.5, drop(c.high[Math.floor(rand() * 3)] + 24), 0.09 + 0.06 * rand(), spread(0.8), 1);
      });
      for (const [b, p, d] of TUNE) {
        if (!half && b >= 32 && b < 48) continue;
        lay(at + b, flute(p, d * 60 / 58), 0.19, 0.12, 0.7);
        if (half) lay(at + b + 0.05, bowed(under(p, b), d * 60 / 58, { players: 2, rise: 0.4 }), 0.13, -0.4, 0.7);
      }
    }
    return inRoom(ring, { hold: 0.9, damp: 0.34, wet: 1 });
  },
  /** The Storm Wracked Chapel: rocking low strings, kettle drums, a bell, and the organ when the doors blow open */
  3: () => {
    const bpm = 76, s = 60 / bpm, ring = makeRing(bpm, 128), { lay } = ring;
    for (let half = 0; half < 2; half++) {
      const at = half * 64;
      CHORDS.forEach((c, k) => {
        const b = at + k * 8, gust = 0.75 + 0.25 * Math.sin(Math.PI * (k % 4 + 0.5) / 4);
        for (let e = 0; e < 16; e++) {
          const hard = [0, 3, 6, 8, 11, 14].includes(e);
          lay(b + e / 2, bowed(c.arp[[0, 2, 1, 3, 2, 1, 4, 2][e % 8]], 0.36 * s, { players: 3, rise: 0.03, fall: 0.22, bright: hard ? 1.25 : 0.8, shake: 0 }), (hard ? 0.27 : 0.15) * gust, -0.35, 0.3);
        }
        lay(b, bowed(c.bass, 7.5 * s, { rise: 0.8, fall: 1.2, bright: 0.8 }), 0.24, 0.25, 0.4);
        lay(b, kettle(c.bass), 0.30, 0.3, 0.55);
        lay(b + 4.5, kettle(c.bass), 0.13, 0.3, 0.6);
        if (k % 4 === 3) for (let r = 0; r < 14; r++) lay(b + 6.25 + r * 0.125, kettle(45), 0.03 + 0.012 * r, 0.3, 0.6);
        if (k % 4 === 0) lay(b, bell(50), 0.24, -0.5, 1);
        if (half || k >= 4) {
          for (const p of c.high) lay(b + 0.05, pipe(p, 7.6 * s, half ? 'full' : 'soft'), half ? 0.085 : 0.075, spread(0.3), 0.75);
          lay(b, pipe(c.bass, 7.7 * s, 'pedal'), 0.11, 0, 0.6);
        }
        if (half) for (const p of c.high) lay(b + 0.3, choir(p, 6.8 * s), 0.17, spread(0.7), 0.9);
      });
      for (const [b, p, d] of TUNE) {
        lay(at + b, bowed(p, d * s, { players: half ? 4 : 1, rise: 0.16, fall: 0.4, bright: 1.15, shake: 0.2 }), 0.21, 0.15, 0.55);
        if (half) { lay(at + b, pipe(p, d * s, 'full'), 0.12, -0.1, 0.8); lay(at + b, bowed(under(p, b), d * s, { players: 2, rise: 0.2 }), 0.14, 0.45, 0.6); }
      }
    }
    return inRoom(ring, { hold: 0.91, damp: 0.42, wet: 0.95 });
  },
  /** The End of the World: a heart under the ground, horns, and a music box running down */
  4: () => {
    const bpm = 52, s = 60 / bpm, ring = makeRing(bpm, 128), { lay } = ring;
    for (let half = 0; half < 2; half++) {
      const at = half * 64;
      CHORDS.forEach((c, k) => {
        const b = at + k * 8;
        for (const h of [0, 4]) { lay(b + h, thump(), 0.42, 0, 0.35); lay(b + h + 0.62, thump(), 0.25, 0, 0.4); }
        lay(b, bowed(c.bass, 7.8 * s, { players: 5, rise: 2, fall: 2.4, bright: 0.75 }), 0.24, 0, 0.45);
        // a half step that should not be there, coming and going
        if (k % 2) lay(b + 2.5, bowed(c.bass + 13, 3.6 * s, { players: 3, rise: 2, fall: 1.8, bright: 0.6, shake: 0.3 }), 0.085, 0.5, 0.8);
        for (const p of c.high) lay(b + 0.4, choir(p - 12, 6.6 * s), half ? 0.27 : 0.21, spread(0.6), 0.85);
        lay(b + 6, musicBox(c.arp[4] + 12, spread(14)), 0.12, 0.6, 0.9);
      });
      TUNE.forEach(([b, p, d], j) => {
        const tired = -10 - 1.1 * b * (half ? 1 : 0.55); // the spring runs down, then someone winds it again
        const lost = !half && (j === 3 || j === 8 || j === 11);
        if (!lost) lay(at + b + spread(0.05), musicBox(p + 12, tired * 0.6 + spread(5)), 0.36, -0.3, 0.6);
        if (!lost && d > 3) lay(at + b + 1.5 + spread(0.06), musicBox(under(p, b) + 12, tired * 0.6), 0.17, -0.1, 0.8);
        if (half) { lay(at + b, horn(p - 12, d * s), 0.24, 0.3, 0.65); if (d >= 2) lay(at + b, horn(under(p, b) - 12, d * s), 0.15, 0.05, 0.7); }
      });
    }
    return inRoom(ring, { hold: 0.915, damp: 0.28, wet: 1.05 });
  },
};

const save = (act, [l, r]) => {
  const n = l.length;
  // nothing under what a small speaker can carry; run round twice so the filter meets itself
  for (const x of [l, r]) { let y = 0, z = 0; const a = 1 - TAU * 42 / SR; for (let i = 0; i < 2 * n; i++) { const v = x[i % n]; y = a * (y + v - z); z = v; if (i >= n) out2[i - n] = y; } x.set(out2.subarray(0, n)); }
  let sum = 0; for (let i = 0; i < n; i++) sum += l[i] ** 2 + r[i] ** 2;
  const gain = 10 ** (LEVEL_DB / 20) / Math.sqrt(sum / (2 * n));
  let peak = 0;
  const head = Buffer.alloc(44), data = Buffer.alloc(n * 4);
  head.write('RIFF', 0); head.writeUInt32LE(36 + n * 4, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(SR, 24); head.writeUInt32LE(SR * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) [l, r].forEach((x, c) => { const v = x[i] * gain; peak = Math.max(peak, Math.abs(v)); data.writeInt16LE(Math.round(Math.tanh(v) * 32767), i * 4 + c * 2); });
  const file = path.join(OUT, `map_theme_${act}.ogg`);
  const made = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', file], { input: Buffer.concat([head, data]), maxBuffer: 1e9 });
  if (made.status !== 0) throw new Error(String(made.stderr || made.error));
  console.log(`Act ${act}: ${(n / SR).toFixed(1)} s, peak ${(20 * Math.log10(peak)).toFixed(1)} dB, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
};
const out2 = new Float32Array(SR * 160);

for (const act of process.argv[2] ? [Number(process.argv[2])] : [2, 3, 4]) { rand = makeRng(act * 7919); save(act, SCORES[act]()); }
