/** The sound of Act III's cutscene: rain and wind, thunder that comes less late each time, a cracked bell, and glass. */
import { makeSoundKit } from './soundKit';
import { BURST, CUTS, DARK_AT, GLASS, STRIKES, THUNDER, TITLE_BURNS } from './actThreeTimes';
import { chance } from './sceneKit';

export function playActThree(ctx: BaseAudioContext, out: AudioNode, volume = 1): () => void {
  const k = makeSoundKit(ctx, out, volume, { seconds: 3.6, bright: 0.34, loud: 0.5 });
  const { noise, tone, play, string, creak, brown } = k;
  const [cutA, cutB] = CUTS;
  const END = DARK_AT + 0.35;

  // ---------- rain: on open water, then on stone, then on stone all round us ----------
  noise(0, [[0.8, 0.10], [cutA - 0.1, 0.11], [cutA + 0.1, 0.075], [cutB, 0.075], [END - 0.6, 0.07], [END + 1.6, 0.0001]], { type: 'highpass', f: 2400, echo: 0.1 });
  noise(0, [[0.8, 0.16], [cutA - 0.1, 0.17], [cutA + 0.1, 0.20], [cutB - 0.1, 0.20], [cutB + 0.1, 0.24], [END - 0.6, 0.23], [END + 1.8, 0.0001]], { f: 950, q: 0.45, side: -0.25, echo: 0.2 });
  noise(cutA, [[0.1, 0.10], [cutB - cutA, 0.12], [END - cutA, 0.10], [END - cutA + 1.4, 0.0001]], { f: 2100, q: 0.7, side: 0.35, echo: 0.2 });
  // what the hounds spit out lands beside us
  for (const side of [-0.85, 0.85]) noise(cutB, [[0.15, 0.10], [2, 0.12], [END - cutB, 0.10], [END - cutB + 1, 0.0001]], { f: 560, q: 1.1, side, echo: 0.3 });
  for (let i = 0; i < 90; i++) {
    const at = 0.2 + (i * (END - 0.4)) / 90 + 0.06 * chance(i);
    const f = 700 + 1900 * chance(i + 200);
    tone(at, [[0.002, 0.030 * chance(i + 300)], [0.04, 0.0001]], { f, to: f * 1.4, over: 0.03, side: 1.8 * (chance(i + 100) - 0.5), echo: 0.5 });
  }

  // ---------- wind: heavy, in gusts, and it finds the empty window ----------
  noise(0, [[0.7, 0.42], [1.6, 0.30], [2.6, 0.48], [3.6, 0.30], [4.9, 0.52], [5.7, 0.36], [6.7, 0.62], [7.9, 0.36], [8.9, 0.44], [BURST + 0.2, 0.75], [END, 0.34], [END + 1.9, 0.0001]], { from: brown, type: 'lowpass', f: 420, echo: 0.2 });
  for (const [f, side, a] of [[330, -0.5, 0.060], [495, 0.5, 0.042], [742, 0.1, 0.020]]) {
    const v = noise(0.1, [[0.9, a * 0.5], [2.4, a], [3.4, a * 0.5], [4.8, a * 1.5], [5.6, a * 0.8], [6.6, a * 1.8], [7.8, a * 0.7], [8.8, a], [BURST + 0.1, a * 2], [END, a * 0.5], [END + 1.5, 0.0001]], { f, q: 11, side, echo: 0.9 });
    [0.9, 2.4, 3.4, 4.8, 5.7, 6.6, 7.9, 9.4, 10.6].forEach((s, i) => v.frequency.linearRampToValueAtTime(f * [0.94, 1.12, 0.92, 1.18, 0.95, 1.26, 0.93, 1.32, 0.8][i], k.t0 + s));
  }

  // ---------- thunder ----------
  const thunder = (at: number, near: number, seconds: number, side = 0) => {
    if (near > 0.4) {
      // the air tears first
      for (let i = 0; i < 9; i++) noise(at + 0.013 * i * (1 + chance(i + 40)), [[0.001, near * mixed(0.85, 0.3, i / 9)], [0.035, 0.0001]], { type: 'highpass', f: 900 + 2600 * chance(i + 7), side: side + 0.8 * (chance(i + 70) - 0.5), echo: 0.5 });
      noise(at, [[0.004, near * 0.9], [0.12, near * 0.45], [0.7, 0.0001]], { type: 'lowpass', f: 5200, to: 380, q: 0.6, echo: 0.6 });
      tone(at, [[0.006, near * 0.8], [0.25, near * 0.35], [0.9, 0.0001]], { f: 88, to: 31, over: 0.5 });
    }
    // and then it rolls away over the hills
    const env: Array<[number, number]> = [[0.06, 0.5]];
    for (let i = 1; i < 12; i++) env.push([(seconds * i) / 12, (0.35 + 0.75 * chance(i * 3 + at)) * Math.pow(1 - i / 12, 0.8)]);
    env.push([seconds, 0.0001]);
    const loud = 0.75 + 0.9 * near;
    noise(at, env.map(([s, v]) => [s, v * loud] as [number, number]), { from: brown, type: 'lowpass', f: 160 + 420 * near, to: 85, side, echo: 0.5 });
    noise(at + 0.09, env.map(([s, v]) => [s * 0.9, v * loud * 0.35] as [number, number]), { from: brown, f: 260, to: 130, q: 0.8, side: -side, echo: 0.8 });
  };
  thunder(THUNDER[0], 0.12, 2.4, -0.3);
  thunder(THUNDER[1], 0.55, 2.2, 0.35);
  thunder(THUNDER[2], 0.8, 3.4);
  thunder(BURST + 0.02, 0.5, 3.4, 0.1);

  // ---------- the bell in the broken tower: the wind and the thunder ring it, and it is cracked ----------
  const bell = (at: number, v: number, side: number) => {
    [[0.5, 0.5, 4], [1, 1, 3.2], [1.183, 0.7, 2.6], [1.52, 0.4, 1.9], [2.03, 0.55, 1.5], [2.71, 0.3, 0.9], [4.1, 0.16, 0.4]].forEach(([r, a, s], i) => {
      tone(at, [[0.004, v * a], [s * 0.25, v * a * 0.42], [s, 0.0001]], { f: 196 * r, side, echo: 1.2 });
      if (i < 3) tone(at, [[0.004, v * a * 0.5], [s * 0.7, 0.0001]], { f: 196 * r * 1.013, side, echo: 1 });
    });
    noise(at, [[0.002, v * 0.8], [0.09, 0.0001]], { f: 1700, q: 5, side, echo: 0.8 });
  };
  bell(1.9, 0.026, 0.1);
  bell(STRIKES[1] + 0.72, 0.085, -0.45);
  bell(STRIKES[2] + 1.55, 0.055, -0.3);
  bell(DARK_AT + 0.2, 0.05, 0);

  // ---------- it goes through the window: hot glass, ringing as it sets ----------
  noise(STRIKES[2], [[0.01, 0.30], [0.35, 0.12], [1.5, 0.05], [BURST - STRIKES[2], 0.035], [BURST - STRIKES[2] + 0.05, 0.0001]], { type: 'highpass', f: 5200, echo: 0.3 });
  for (let i = 0; i < 46; i++) {
    const at = GLASS[0] + (GLASS[1] - GLASS[0] + 0.25) * Math.pow(i / 46, 0.8);
    const f = [1245, 1480, 1865, 2217, 2489, 2960, 3729][Math.floor(chance(i + 11) * 7)] * (1 + 0.012 * (chance(i + 12) - 0.5));
    tone(at, [[0.003, 0.034], [0.12 + 0.6 * chance(i + 13), 0.0001]], { f, to: f * 1.006, side: 1.4 * (chance(i + 14) - 0.5), echo: 1 });
  }
  // the name: the low stroke of the other two acts, and the two notes that rub
  const [burn] = TITLE_BURNS;
  tone(burn, [[0.05, 0.30], [0.5, 0.17], [2.7, 0.0001]], { f: 55, to: 51.9, echo: 0.6 });
  tone(burn, [[0.6, 0.060], [2.7, 0.045], [3.4, 0.0001]], { f: 155.6, echo: 1 });
  tone(burn, [[0.8, 0.048], [2.7, 0.040], [3.4, 0.0001]], { f: 164.8, echo: 1 });
  // rain on hot glass
  for (let i = 0; i < 24; i++) noise(TITLE_BURNS[1] - 0.3 + i * 0.105 + 0.07 * chance(i), [[0.004, 0.07 * chance(i + 20)], [0.10 + 0.12 * chance(i + 21), 0.0001]], { type: 'highpass', f: 4200 + 2500 * chance(i + 22), side: 0.8 * (chance(i + 23) - 0.5), echo: 0.4 });

  // ---------- the threads: struck, then straining ----------
  play(STRIKES[2] + 0.02, string(73.4, 1.6, 0.6), 0.42, -0.55, 0.7);
  play(STRIKES[2] + 0.05, string(82.4, 1.6, 0.6), 0.38, 0.55, 0.7);
  play(8.1, creak(BURST - 8.1, (x) => 6 + 34 * x * x, [190, 430, 880], (x) => 0.2 + 0.8 * x), 0.13, 0.4, 0.7);

  // ---------- and the storm takes it back ----------
  noise(BURST, [[0.002, 0.6], [0.05, 0.26], [0.4, 0.0001]], { type: 'highpass', f: 2600, echo: 0.6 });
  noise(BURST + 0.01, [[0.003, 0.5], [0.16, 0.0001]], { f: 1500, q: 0.8, echo: 0.5 });
  play(BURST, string(65.4, 1.4, 0.8), 0.5, -0.5, 0.8);
  play(BURST + 0.03, string(58.3, 1.4, 0.8), 0.46, 0.5, 0.8);
  for (let i = 0; i < 120; i++) {
    const late = Math.pow(chance(i + 500), 1.8);
    const f = 2100 + 5200 * chance(i + 501);
    tone(BURST + 0.02 + late * 1.35, [[0.001, 0.085 * (1 - 0.75 * late) * (0.4 + 0.6 * chance(i + 502))], [0.05 + 0.16 * chance(i + 503), 0.0001]], { f, to: f * 0.985, side: 1.9 * (chance(i + 504) - 0.5), echo: 0.55 });
  }
  noise(BURST + 0.1, [[0.35, 0.34], [0.9, 0.0001]], { f: 380, to: 1500, q: 0.7, echo: 0.3 });

  return k.stop;
}
const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
