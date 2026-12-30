/** The sound of Act IV's cutscene: a burning world, threads that pull, the ground tearing, and a ring of stones. Then nothing but him. */
import { makeSoundKit, type Env } from './soundKit';
import { DARK_AT, EYES, FACE, GONE, LOOSE, RISE, slamAt, SPLIT, STONES, SWALLOW, TITLE_BURNS, TORN, TUGS } from './actFourTimes';
import { chance } from './sceneKit';

export function playActFour(ctx: BaseAudioContext, out: AudioNode, volume = 1): () => void {
  const k = makeSoundKit(ctx, out, volume, { seconds: 3.8, bright: 0.26, loud: 0.5 });
  const { noise, tone, play, string, creak, brown, t0, veil } = k;
  const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
  const SHUT = SWALLOW[1] - 0.05;

  // ---------- fire: near us on the ground, then far below ----------
  noise(0, [[0.8, 0.30], [SPLIT, 0.34], [SPLIT + 0.3, 0.5], [RISE[1], 0.16], [LOOSE, 0.14], [SHUT, 0.0001]], { from: brown, type: 'lowpass', f: 520, echo: 0.15 });
  noise(0, [[0.8, 0.055], [SPLIT, 0.07], [RISE[1], 0.02], [SHUT, 0.0001]], { f: 1500, q: 0.6, side: -0.3, echo: 0.1 });
  for (let i = 0; i < 110; i++) {
    const at = 0.1 + (RISE[1] + 0.6) * chance(i + 40) ** 0.9;
    const v = 0.16 * chance(i + 41) ** 2 * (at > RISE[0] + 0.8 ? 0.4 : 1);
    noise(at, [[0.001, v], [0.008 + 0.03 * chance(i + 42), 0.0001]], { f: 900 + 3600 * chance(i + 43), q: 1.4, side: 1.8 * (chance(i + 44) - 0.5), echo: 0.25 });
  }

  // ---------- the hole: it never stops drawing breath ----------
  const draught = noise(0, [[1, 0.16], [SPLIT, 0.22], [RISE[0], 0.30], [RISE[1], 0.62], [6.4, 0.40], [LOOSE - 0.6, 0.38], [SWALLOW[1] - 0.25, 1.05], [SHUT, 0.0001]], { from: brown, f: 130, q: 0.7, echo: 0.4 });
  [[SPLIT, 140], [RISE[1], 330], [6.6, 190], [LOOSE, 200], [SHUT, 760]].forEach(([at, f]) => draught.frequency.linearRampToValueAtTime(f, t0 + at));
  for (const [f, side, a] of [[92, -0.5, 0.055], [138.6, 0.5, 0.040], [277, 0.1, 0.018]]) {
    const v = noise(0.2, [[1.6, a * 0.5], [SPLIT, a], [RISE[1], a * 2], [6.8, a], [LOOSE, a * 1.2], [SWALLOW[1] - 0.4, a * 3.2], [SHUT - 0.2, 0.0001]], { f, q: 14, side, echo: 0.9 });
    v.frequency.linearRampToValueAtTime(f * 1.5, t0 + RISE[1]);
    v.frequency.linearRampToValueAtTime(f * 1.2, t0 + LOOSE);
    v.frequency.exponentialRampToValueAtTime(f * 3.4, t0 + SHUT);
  }

  // ---------- something tries the threads ----------
  TUGS.forEach((at, i) => {
    const loud = [0.6, 1][i];
    [55, 82.4, 110, 146.8, 61.7].forEach((hz, j) => play(at + 0.012 * j, string(hz, 1.7, 0.5), 0.27 * loud, [-0.7, -0.35, 0, 0.35, 0.7][j], 0.8));
    // bones knock together
    for (let j = 0; j < 9; j++) {
      const s = at + 0.05 + 0.55 * chance(i * 20 + j) ** 1.4;
      const f = 620 + 900 * chance(i * 20 + j + 60);
      tone(s, [[0.001, 0.055 * loud], [0.05, 0.0001]], { f, to: f * 0.92, side: 0.5 * (chance(j + 5) - 0.5), echo: 0.6 });
      noise(s, [[0.001, 0.09 * loud], [0.018, 0.0001]], { f: f * 2.2, q: 3, echo: 0.4 });
    }
    tone(at, [[0.02, 0.28 * loud], [0.7, 0.0001]], { f: 62, to: 36, echo: 0.5 });
  });
  play(TUGS[1] + 0.12, creak(SPLIT - TUGS[1] - 0.14, (x) => 5 + 46 * x * x, [140, 310, 720], (x) => 0.25 + 0.75 * x), 0.17, -0.2, 0.7);

  // ---------- the ground parts ----------
  tone(SPLIT, [[0.008, 0.62], [0.35, 0.34], [1.7, 0.0001]], { f: 74, to: 25, over: 0.8, echo: 0.3 });
  noise(SPLIT, [[0.004, 0.62], [0.16, 0.30], [1.1, 0.0001]], { type: 'lowpass', f: 3800, to: 190, q: 0.6, echo: 0.5 });
  for (let i = 0; i < 15; i++) {
    const at = SPLIT + 0.02 + 1.35 * chance(i + 300) ** 1.5;
    const v = 0.44 * (1 - (at - SPLIT) / 1.9);
    noise(at, [[0.002, v], [0.03, v * 0.35], [0.11, 0.0001]], { f: 260 + 800 * chance(i + 301), q: 1.3, side: 1.3 * (chance(i + 302) - 0.5), echo: 0.5 });
  }
  noise(SPLIT + 0.05, [[0.1, 0.75], [0.8, 0.52], [1.9, 0.30], [2.9, 0.0001]], { from: brown, type: 'lowpass', f: 210, to: 90, echo: 0.3 });
  for (let i = 0; i < 46; i++) {
    const at = SPLIT + 0.25 + 2.3 * chance(i + 340);
    noise(at, [[0.001, 0.09 * chance(i + 341)], [0.03, 0.0001]], { f: 700 + 1800 * chance(i + 342), q: 2.5, side: 1.7 * (chance(i + 343) - 0.5), echo: 0.4 });
  }

  // ---------- and it goes ----------
  [49, 73.4, 98, 130.8, 58.3].forEach((hz, j) => play(TORN + 0.01 * j, string(hz, 2, 0.75), 0.34, [-0.7, 0.4, 0, -0.35, 0.7][j], 0.9));
  // what goes by close to us
  for (const [at, from, to] of [[3.75, -0.9, 0.7], [4.2, 0.9, -0.6], [4.75, -0.8, 0.8]]) {
    noise(at, [[0.45, 0.34], [0.62, 0.38], [1.25, 0.0001]], { from: brown, f: 520, to: 170, q: 0.8, side: (from + to) / 2 + from * 0.4, echo: 0.3 });
    noise(at + 0.15, [[0.35, 0.07], [0.9, 0.0001]], { f: 1700, to: 600, q: 1.2, side: from * 0.5, echo: 0.4 });
  }
  play(4.0, creak(1.5, (x) => 32 - 18 * x, [230, 520, 1150], (x) => Math.sin(Math.PI * x)), 0.12, 0.5, 0.9);
  // the hole shuts over the puppet
  tone(GONE - 0.1, [[0.05, 0.34], [0.8, 0.0001]], { f: 58, to: 30, echo: 0.8 });

  // ---------- the ring, stone by stone ----------
  for (let i = 0; i < STONES; i++) {
    const at = slamAt(i);
    const last = i === STONES - 1;
    const v = last ? 1.0 : 0.36 + 0.16 * (i / STONES);
    const side = 0.8 * Math.sin((i / STONES) * Math.PI * 2 - 1.4);
    const f = mixed(150, 104, i / STONES) * (0.95 + 0.1 * chance(i + 500));
    tone(at, [[0.002, 0.40 * v], [0.09, 0.15 * v], [last ? 1.1 : 0.26, 0.0001]], { f, to: f * 0.5, side, echo: 0.5 });
    noise(at, [[0.001, 0.42 * v], [0.025, 0.14 * v], [0.13, 0.0001]], { f: 780 + 600 * chance(i + 510), q: 0.9, side, echo: 0.6 });
    noise(at + 0.01, [[0.002, 0.10 * v], [0.05, 0.0001]], { type: 'highpass', f: 3200, side, echo: 0.4 });
  }
  const all = slamAt(STONES - 1);
  tone(all, [[0.01, 0.42], [0.5, 0.20], [1.9, 0.0001]], { f: 52, to: 32, echo: 0.6 });

  // ---------- the name: the low stroke of the other acts, and the two notes that rub ----------
  const [burn] = TITLE_BURNS;
  const held = LOOSE - burn;
  tone(burn + 0.2, [[0.05, 0.26], [0.5, 0.16], [held, 0.0001]], { f: 55, to: 51.9, echo: 0.6 });
  tone(burn + 0.1, [[0.6, 0.060], [held - 0.2, 0.050], [held + 0.7, 0.0001]], { f: 155.6, echo: 1 });
  tone(burn + 0.1, [[0.8, 0.048], [held - 0.2, 0.045], [held + 0.7, 0.0001]], { f: 164.8, echo: 1 });
  noise(burn, [[0.5, 0.13], [1.2, 0.045], [held, 0.03], [held + 0.3, 0.0001]], { type: 'highpass', f: 2600, echo: 0.3 });
  // stone that can hardly hold
  play(LOOSE - 1.15, creak(1.2, (x) => 7 + 40 * x * x, [95, 210, 480], (x) => 0.15 + 0.85 * x), 0.26, 0.1, 0.6);

  // ---------- everything goes in ----------
  for (let i = 0; i < 24; i++) {
    const at = LOOSE + 0.02 + 0.85 * chance(i + 600);
    const f = 130 + 190 * chance(i + 601);
    tone(at, [[0.002, 0.15], [0.12, 0.0001]], { f, to: f * 0.7, side: 1.4 * (chance(i + 602) - 0.5) * (1 - (at - LOOSE)), echo: 0.7 });
    noise(at, [[0.001, 0.17], [0.05, 0.0001]], { f: 600 + 900 * chance(i + 603), q: 1.2, side: 1.4 * (chance(i + 604) - 0.5) * (1 - (at - LOOSE)), echo: 0.6 });
  }
  const pull: Env = [[0.5, 0.10], [SHUT - LOOSE - 0.12, 0.42], [SHUT - LOOSE, 0.0001]];
  tone(LOOSE, pull, { f: 38, to: 116, echo: 0.2 });
  noise(LOOSE, [[0.5, 0.06], [SHUT - LOOSE - 0.1, 0.40], [SHUT - LOOSE, 0.0001]], { f: 320, to: 3000, q: 0.8, echo: 0.05 });
  // and then there is nothing, all at once
  veil.frequency.setValueAtTime(19000, t0 + SHUT);
  veil.frequency.exponentialRampToValueAtTime(900, t0 + SHUT + 0.12);
  veil.frequency.linearRampToValueAtTime(2600, t0 + FACE[1]);
  veil.frequency.linearRampToValueAtTime(15000, t0 + EYES);

  // ---------- him: a heart that is not ours, and one thread drawn slowly over bone ----------
  for (const at of [SWALLOW[1] + 0.12, SWALLOW[1] + 0.88]) for (const [late, v] of [[0, 0.5], [0.21, 0.32]]) tone(at + late, [[0.02, v], [0.24, 0.0001]], { f: 58, to: 34, echo: 0.35 });
  tone(SWALLOW[1], [[0.9, 0.12], [DARK_AT - SWALLOW[1] - 0.02, 0.17], [DARK_AT - SWALLOW[1], 0.0001]], { f: 41.2 });
  play(SWALLOW[1] + 0.25, creak(1.0, (x) => 9 + 13 * Math.sin(Math.PI * x), [180, 405, 910], (x) => Math.sin(Math.PI * x)), 0.10, -0.25, 1);
  // his eyes: the two notes, bare, and low brass under them
  tone(EYES, [[0.03, 0.30], [DARK_AT - EYES - 0.01, 0.24], [DARK_AT - EYES, 0.0001]], { type: 'triangle', f: 51.9, echo: 0.5 });
  tone(EYES, [[0.05, 0.085], [DARK_AT - EYES - 0.01, 0.11], [DARK_AT - EYES, 0.0001]], { type: 'sawtooth', f: 77.8, echo: 0.6 });
  tone(EYES, [[0.05, 0.075], [DARK_AT - EYES - 0.01, 0.10], [DARK_AT - EYES, 0.0001]], { type: 'sawtooth', f: 82.4, echo: 0.6 });
  tone(EYES, [[0.02, 0.5], [0.5, 0.0001]], { f: 66, to: 33, echo: 0.6 });
  // and the thread is cut
  play(DARK_AT, string(41.2, 2.2, 0.9), 0.6, 0, 0.9);
  noise(DARK_AT, [[0.001, 0.34], [0.03, 0.0001]], { f: 2400, q: 0.8, echo: 0.9 });

  return k.stop;
}
