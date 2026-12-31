/**
 * How the map sounds. Every sound is worked out beforehand (soundKit) and kept, so nothing is made while the hand moves:
 * what an act alone needs with `loadRoadSound(act)`, behind the smoke. They play at the player's volume for effects.
 */
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';
import { makeSoundKit } from '../cutscene/soundKit';
import { ARRIVE, rowTimes } from './roadTimes';

type Kit = ReturnType<typeof makeSoundKit>;
/** Threads speak at every place the pointer crosses, so here they are only brushed: low, dark and well under the weather and the steps */
const BRUSH = 0.016;
const c = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const RATE = 44100;
const render = async (seconds: number, bright: number, make: (k: Kit) => void) => { const o = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE); make(makeSoundKit(o, o.destination, 1, { seconds: 2.4, bright, loud: 0.4 })); return o.startRendering(); };
const stone = (k: Kit, at: number, v: number, side = 0, f = 120) => { k.tone(at, [[0.002, 0.5 * v], [0.08, 0.2 * v], [0.24, 0.0001]], { f, to: f * 0.5, side, echo: 0.5 });
  k.noise(at, [[0.001, 0.42 * v], [0.03, 0.12 * v], [0.12, 0.0001]], { f: 700 + 500 * c(at * 91), q: 0.9, side, echo: 0.5 }); };
const thunder = (k: Kit, at: number, v: number) => { k.noise(at, [[0.01, 0.6 * v], [0.2, 0.25 * v], [0.9, 0.0001]], { type: 'lowpass', f: 2600, to: 240, q: 0.5, echo: 0.6 });
  k.noise(at + 0.08, [[0.2, 0.9 * v], [1, 0.5 * v], [2.8, 0.0001]], { from: k.brown, type: 'lowpass', f: 170, to: 70, echo: 0.4 }); };
const arrival = (act: number) => render(5.6, 0.26, (k) => {
  const rows = 9 + (act - 1) * 3, times = rowTimes(rows);
  k.tone(0.25, [[0.03, 0.42], [0.6, 0.2], [2, 0.0001]], { f: 55, to: 36, echo: 0.7 });
  k.tone(0.3, [[0.5, 0.05], [1.4, 0.035], [2.6, 0.0001]], { f: 155.6, echo: 1 });
  k.tone(0.3, [[0.6, 0.04], [1.4, 0.03], [2.6, 0.0001]], { f: 164.8, echo: 1 });
  if (act === 3) thunder(k, 0.3, 0.8);
  const w = k.noise(0.8, [[0.5, 0.05], [1.35, 0.34], [2.5, 0.0001]], { from: k.brown, f: 180, q: 0.7, echo: 0.3 }); w.frequency.linearRampToValueAtTime(520, k.t0 + 2.1); w.frequency.linearRampToValueAtTime(160, k.t0 + 3.3);
  for (let r = rows - 2; r >= 0; r--) { const near = 1 - r / rows, v = 0.22 + 0.4 * near; for (let j = 0; j < 3; j++) stone(k, times[r] + 0.045 + j * 0.018, v * (j ? 0.5 : 1), [-0.5, 0.45, 0][j], 105 + 60 * c(r * 3 + j));
  k.play(times[r], k.string([110, 123.5, 130.8, 146.8, 164.8][r % 5] / (r % 2 ? 1 : 2), 0.7, 0.2, BRUSH), 0.05 + 0.06 * near, 0.4 * (c(r) - 0.5), 0.8); }
  k.play(ARRIVE.hand - 0.05, k.creak(0.6, (x) => 24 - 14 * x, [260, 580, 1220], (x) => Math.sin(Math.PI * x)), 0.12, -0.1, 0.6);
});
const reach = () => render(1.8, 0.26, (k) => { k.play(0, k.creak(0.34, (x) => 30 + 20 * x, [280, 610, 1300], (x) => Math.sin(Math.PI * x)), 0.13, 0, 0.5); [110, 146.8, 164.8].forEach((f, j) => k.play(0.13 + j * 0.014, k.string(f, 0.9, 0.2, BRUSH), 0.08, (j - 1) * 0.3, 0.6));
  k.noise(0.18, [[0.2, 0.15], [0.48, 0.0001]], { f: 420, to: 900, q: 0.9, echo: 0.2 }); });
const land = (kind: number) => render(2.4, 0.26, (k) => { stone(k, 0, 1.05, 0, 108);
  k.tone(0, [[0.004, 0.4], [0.5, 0.0001]], { f: 58, to: 36, echo: 0.5 }); for (let i = 0; i < 9; i++) k.noise(0.05 + 0.3 * c(i), [[0.001, 0.05], [0.03, 0.0001]], { f: 900 + 1500 * c(i + 9), q: 2, side: c(i + 3) - 0.5, echo: 0.3 }); if (kind) for (const [f, v] of [[523, 0.05], [1187, 0.032], [2210, 0.018]]) k.tone(0.01, [[0.002, v], [1.1, 0.0001]], { f, to: f * 0.995, echo: 0.8 }); if (kind === 2) { k.tone(0.02, [[0.02, 0.5], [1.8, 0.0001]], { f: 41, to: 30, echo: 0.8 });
  k.tone(0.1, [[0.3, 0.06], [2, 0.0001]], { f: 77.8, type: 'sawtooth', echo: 0.8 }); } });
const fall = () => render(1.4, 0.26, (k) => { stone(k, 0, 0.8, -0.2, 140); stone(k, 0.13, 0.35, -0.25, 170);
  k.play(0, k.creak(0.3, (x) => 14 + 30 * x, [190, 420, 860], (x) => 1 - x), 0.08, 0, 0.4); });
const back = () => render(2, 0.26, (k) => { k.noise(0.1, [[0.5, 0.22], [1.5, 0.0001]], { from: k.brown, f: 260, to: 520, q: 0.7, echo: 0.3 });
  k.tone(0.05, [[0.03, 0.2], [0.8, 0.0001]], { f: 55, to: 41, echo: 0.6 }); });
const pluck = (f: number, dull: boolean) => render(1.3, 0.2, (k) => { k.play(0, k.string(f, 1, dull ? 0.1 : 0.14, BRUSH), dull ? 0.1 : 0.16, 0, 0.7); });
const open = (i: number) => render(2, 0.3, (k) => { k.play(0, k.string([146.8, 174.6, 220][i], 1.6, 0.2, BRUSH), 0.16, [-0.5, 0, 0.5][i], 0.9);
  k.play(0.012, k.string([73.4, 87.3, 110][i], 1.6, 0.2, BRUSH), 0.14, [-0.5, 0, 0.5][i], 0.7);
});
const LOOP = 9;
const bed = async (act: number) => {
  const b = await render(LOOP + 2, 0.2, (k) => {
    const all: Array<[number, number]> = [[0.01, 1], [LOOP + 1.9, 1]]; const at = (v: number) => all.map(([t]) => [t, v] as [number, number]);
    const wind = (v: number, f: number) => { const n = k.noise(0, at(v), { from: k.brown, f, q: 1.1, echo: 0.2 }); for (let i = 1; i < 11; i++) n.frequency.linearRampToValueAtTime(f * (0.7 + 0.7 * c(i + act * 9)), k.t0 + i); };
    if (act === 1) { wind(0.34, 240);
  k.noise(0, at(0.010), { f: 1900, q: 5 }); }
    if (act === 2) { wind(0.15, 200);
  k.noise(0, at(0.030), { type: 'highpass', f: 2400 });
  k.noise(0, at(0.026), { f: 900, q: 0.6 }); for (let i = 0; i < 26; i++) { const f = 700 + 1300 * c(i + 70);
  k.tone(LOOP * c(i + 60), [[0.002, 0.030], [0.07, 0.0001]], { f, to: f * 1.5, side: 1.6 * (c(i + 80) - 0.5), echo: 0.9 }); } }
    if (act === 3) { wind(0.5, 330);
  k.noise(0, at(0.062), { type: 'highpass', f: 1900 });
  k.noise(0, at(0.07), { f: 700, q: 0.5 }); }
    if (act === 4) { wind(0.3, 170);
  k.noise(0, at(0.42), { from: k.brown, type: 'lowpass', f: 420 }); for (let i = 0; i < 120; i++) k.noise(LOOP * c(i + 200), [[0.001, 0.13 * c(i + 210) ** 2], [0.01 + 0.03 * c(i + 220), 0.0001]], { f: 900 + 3400 * c(i + 230), q: 1.4, side: 1.6 * (c(i + 240) - 0.5), echo: 0.2 }); }
  });
  const n = LOOP * RATE, f = RATE, o = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: RATE });
  // the last second runs into the first: lay the end over the beginning
  for (let ch = 0; ch < 2; ch++) { const s = b.getChannelData(ch), d = o.getChannelData(ch); for (let i = 0; i < n; i++) { if (i < f) { const e = i / f; d[i] = s[i + 100] * Math.sqrt(e) + s[i + 100 + n] * Math.sqrt(1 - e); } else d[i] = s[i + 100]; } }
  return o;
};

const made = new Map<string, Promise<void>>();
const sounds: Record<string, AudioBuffer> = {};
const PLUCKS = [146.8, 174.6, 196, 220, 261.6];
/** The tune the threads play as one goes from place to place */
const TUNE = [0, 2, 1, 3, 4, 3, 1, 2];
const jobs = (act: number): Array<[string, () => Promise<AudioBuffer>]> => [
  ['reach', reach], ['land0', () => land(0)], ['land1', () => land(1)], ['land2', () => land(2)], ['fall', fall], ['back', back], ['dull', () => pluck(98, true)],
  ...[0, 1, 2].map((i): [string, () => Promise<AudioBuffer>] => [`open${i}`, () => open(i)]),
  ...PLUCKS.map((f, i): [string, () => Promise<AudioBuffer>] => [`pluck${i}`, () => pluck(f, false)]),
  ...(act === 3 ? [['flash', () => render(3.6, 0.26, (k) => thunder(k, 0.35, 0.8))] as [string, () => Promise<AudioBuffer>]] : []),
  [`arrive${act}`, () => arrival(act)], [`bed${act}`, () => bed(act)],
];
/** Resolves once this act's map can be heard whole. What fails stays silent. */
export const loadRoadSound = async (act: number, arrives: boolean): Promise<void> => {
  if (!ChiptuneAudio.ctx || ChiptuneAudio.sfxVolume <= 0.001) return;
  const list = jobs(act).filter(([name]) => arrives || !name.startsWith('arrive'));
  if (arrives) list.sort((a, b) => Number(b[0].startsWith('arrive')) - Number(a[0].startsWith('arrive')));
  const next = async (): Promise<void> => {
    const job = list.shift();
    if (!job) return;
    const [name, make] = job;
    if (!made.has(name)) made.set(name, make().then((b) => { sounds[name] = b; }, () => { made.delete(name); }));
    await made.get(name);
    return next();
  };
  await Promise.all([next(), next(), next()]);
};

const play = (name: string, level: number) => (sounds[name] ? ChiptuneAudio.playScene?.(sounds[name], 0, level) ?? null : null);
export const makeRoadSound = (act: number) => {
  let bedOn: ReturnType<typeof ChiptuneAudio.playBed> = null;
  let entrance: (() => void) | null = null;
  let plucks = 0;
  let lastPluck = 0;
  return {
    enter: (how: 'arrive' | 'return' | 'stand') => { entrance = how === 'stand' ? null : play(how === 'arrive' ? `arrive${act}` : 'back', 1.5); },
    /** The weather, once it can be heard. Asked at every frame. */
    keep: () => {
      if (!bedOn && sounds[`bed${act}`]) bedOn = ChiptuneAudio.playBed?.(sounds[`bed${act}`], 0.62) ?? null;
      bedOn?.follow();
    },
    hand: () => play('reach', 2),
    land: (type: string) => play(type === 'boss' ? 'land2' : /combat/.test(type) ? 'land1' : 'land0', 1.5),
    stone: () => play('fall', 0.7),
    fall: () => play('fall', 1.3),
    flash: () => play('flash', 1),
    open: (i: number) => play(`open${Math.min(2, i)}`, 1.3 + 0.2 * i),
    /** A sweep over many places is one touch, not a harp */
    pluck: (live: boolean) => {
      const now = performance.now();
      if (now - lastPluck < 180) return;
      lastPluck = now;
      play(live ? `pluck${TUNE[plucks++ % TUNE.length]}` : 'dull', live ? 1 : 0.8);
    },
    /** The rest of an entrance the player skipped */
    skip: () => { entrance?.(); entrance = null; },
    stop: () => { entrance?.(); bedOn?.stop(); bedOn = null; },
  };
};
