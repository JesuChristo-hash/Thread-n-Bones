/** The sound of Act II's cutscene: a drowned cave, the drops the picture shows, what goes by below, and the water shutting over us. */
import { makeSoundKit } from './soundKit';
import { BREAK, CLOSES, COMES, COVERS, DARK_AT, DROPS, RIBS_PASS, SINK, TAUT, TITLE_BURNS, UNDER } from './actTwoTimes';

export function playActTwo(ctx: BaseAudioContext, out: AudioNode, volume = 1): () => void {
  const k = makeSoundKit(ctx, out, volume, { seconds: 3.8, bright: 0.42, loud: 0.62 });
  const { noise, tone, play, string, creak, brown, t0, veil } = k;

  // ---------- the cave: hardly a sound, but a large one ----------
  noise(0, [[1.4, 0.26], [COMES, 0.24], [COVERS, 0.40], [SINK + 0.4, 0.3], [DARK_AT, 0.16], [DARK_AT + 0.7, 0.0001]], { from: brown, type: 'lowpass', f: 210, echo: 0.3 });
  tone(0, [[1.8, 0.055], [COMES, 0.05], [COVERS, 0.02], [CLOSES, 0.0001]], { f: 49, echo: 0.4 });
  tone(0, [[2.2, 0.022], [COMES, 0.026], [UNDER, 0.0001]], { f: 73.9, to: 72.6, echo: 0.8 });
  // air drawn through bone
  for (const [f, side, a] of [[390, -0.6, 0.016], [545, 0.55, 0.012]]) {
    const v = noise(0.2, [[1.6, a], [3, a * 1.5], [4.4, a * 0.6], [6, a], [7.4, a * 0.4], [8.6, 0.0001]], { f, q: 13, side, echo: 1 });
    [1.4, 2.8, 4.1, 5.8, 7.2].forEach((s, i) => v.frequency.linearRampToValueAtTime(f * [1.08, 0.93, 1.05, 0.97, 0.8][i], t0 + s));
  }

  // ---------- light rain far overhead, falling in through the hole, and the wind that brings it ----------
  noise(0, [[1.2, 0.036], [4.4, 0.030], [5.3, 0.046], [COMES + 0.6, 0.030], [CLOSES - 0.1, 0.028], [CLOSES + 0.1, 0.0001]], { type: 'highpass', f: 2600, echo: 0.5 });
  noise(0, [[1.2, 0.055], [5.2, 0.07], [CLOSES - 0.1, 0.045], [CLOSES + 0.1, 0.0001]], { f: 1100, q: 0.5, echo: 0.5 });
  for (let i = 0; i < 70; i++) {
    const at = 0.3 + (i * (CLOSES - 0.5)) / 70 + 0.05 * Math.sin(i * 9.1);
    const f = 1500 + 1300 * Math.abs(Math.sin(i * 4.7));
    tone(at, [[0.002, 0.020 + 0.012 * Math.sin(i * 2.9)], [0.035, 0.0001]], { f, to: f * 1.5, over: 0.03, side: 0.9 * Math.sin(i * 3.3), echo: 0.9 });
  }

  // ---------- drops: a click, then the bubble it drags down, which rings upwards ----------
  const drop = (at: number, size: number, side: number, near: number) => {
    const f = 1150 / (0.55 + size);
    noise(at, [[0.001, 0.16 * near], [0.018, 0.0001]], { type: 'highpass', f: 3200, side, echo: 0.6 });
    tone(at + 0.035, [[0.003, 0.24 * near], [0.05, 0.10 * near], [0.17, 0.0001]], { f: f * 0.82, to: f * 1.5, over: 0.12, side, echo: 1.1 });
    tone(at + 0.10, [[0.003, 0.09 * near], [0.09, 0.0001]], { f: f * 1.3, to: f * 2.1, over: 0.07, side, echo: 1.1 });
    if (size > 1) {
      // the one that wakes the name
      tone(at, [[0.004, 0.5], [0.3, 0.16], [1.1, 0.0001]], { f: 104, to: 47, over: 0.3, echo: 0.8 });
      tone(at + 0.03, [[0.004, 0.2], [0.34, 0.0001]], { f: 260, to: 470, over: 0.16, echo: 1.2 });
    }
  };
  for (const d of DROPS) drop(d.at, d.size, d.x / 420, 0.55 + 0.45 * d.size);
  for (const [at, side] of [[0.45, 0.8], [1.62, -0.85], [2.68, 0.7], [4.2, -0.7], [5.3, 0.9], [6.5, -0.9]]) drop(at, 0.25 + 0.2 * Math.abs(side), side, 0.16);

  // ---------- the ribs go over us: weight in the air, and old bone settling ----------
  RIBS_PASS.forEach((at, i) => {
    noise(at - 0.55, [[0.5, 0.26], [0.62, 0.20], [1.05, 0.0001]], { from: brown, type: 'lowpass', f: 330, to: 130, side: i % 2 ? 0.3 : -0.3, echo: 0.3 });
    play(at - 0.42, creak(0.8, (x) => 7 + 17 * Math.sin(x * 2.6), [128 + i * 17, 305 + i * 23, 560], (x) => Math.sin(x * Math.PI)), 0.115, i % 2 ? 0.55 : -0.55, 0.9);
  });

  // ---------- the name catches: the same low stroke as the first act's, and two notes that rub ----------
  const [burn] = TITLE_BURNS;
  tone(burn, [[0.02, 0.24], [0.4, 0.13], [2.4, 0.0001]], { f: 55, to: 51.9, echo: 0.6 });
  tone(burn, [[0.5, 0.045], [3.1, 0.0001]], { f: 155.6, echo: 1 });
  tone(burn, [[0.7, 0.036], [3.1, 0.0001]], { f: 164.8, echo: 1 });
  noise(burn, [[0.35, 0.05], [1.3, 0.0001]], { f: 2600, to: 900, q: 0.8, echo: 0.8 });

  // ---------- it comes ----------
  // below hearing at first, then in the chest
  tone(COMES - 0.5, [[1.1, 0.30], [COVERS - COMES, 0.52], [CLOSES - COMES + 0.4, 0.22], [DARK_AT - COMES + 0.6, 0.0001]], { f: 41, to: 29 });
  tone(COMES - 0.2, [[1.2, 0.10], [COVERS - COMES, 0.17], [CLOSES - COMES + 0.3, 0.0001]], { type: 'triangle', f: 62, to: 43, echo: 0.4 });
  noise(COMES - 0.3, [[1.1, 0.30], [2.2, 0.62], [3.1, 0.22], [3.5, 0.0001]], { from: brown, type: 'lowpass', f: 190, to: 620, echo: 0.4 });
  noise(COMES, [[0.8, 0.035], [1.7, 0.10], [2.9, 0.0001]], { f: 700, to: 1500, q: 0.6, echo: 0.4 });
  // its voice, from no particular side
  const voice = (at: number, seconds: number, f: number, v: number) => {
    const s = ctx.createOscillator();
    s.type = 'sawtooth';
    [1, 1.24, 1.16, 0.82, 0.62].forEach((r, i) => (i ? s.frequency.linearRampToValueAtTime(f * r, t0 + at + (seconds * i) / 4) : s.frequency.setValueAtTime(f, t0 + at)));
    const shake = ctx.createOscillator();
    const sway = ctx.createGain();
    sway.gain.value = f * 0.018;
    shake.frequency.value = 5.2;
    shake.connect(sway);
    sway.connect(s.frequency);
    const throat = [230, 610].map((hz, i) => {
      const m = ctx.createBiquadFilter();
      m.type = 'bandpass';
      m.Q.value = 5;
      m.frequency.setValueAtTime(hz, t0 + at);
      m.frequency.linearRampToValueAtTime(hz * (i ? 1.5 : 1.35), t0 + at + seconds * 0.4);
      m.frequency.linearRampToValueAtTime(hz * 0.7, t0 + at + seconds);
      s.connect(m);
      return m;
    });
    const g = ctx.createGain();
    k.shape(g.gain, t0 + at, [[seconds * 0.3, v], [seconds * 0.62, v * 0.8], [seconds, 0.0001]]);
    for (const m of throat) m.connect(g);
    g.connect(k.gain(0.5, k.dry));
    g.connect(k.gain(1.3, k.wet));
    for (const o of [s, shake]) {
      o.start(t0 + at);
      o.stop(t0 + at + seconds + 0.05);
      k.sources.push(o);
    }
  };
  voice(UNDER + 0.1, 2.3, 58, 0.50);

  // ---------- the threads: drawn up until they sing, then gone ----------
  const notes = [98, 110, 82.4, 73.4];
  TAUT.forEach((at, i) => {
    const side = i % 2 ? 0.5 : -0.45;
    const until = BREAK[i] - at;
    tone(at - 0.15, [[0.15, 0.012], [until + 0.14, 0.05], [until + 0.16, 0.0001]], { type: 'sawtooth', f: notes[i] * 1.5, to: notes[i] * 1.72, side, echo: 0.7 });
    play(at, string(notes[i], 0.9, 0.5), 0.34, side, 0.6);
    play(at + 0.05, creak(until, (x) => 18 + 40 * x, [340, 720, 1300], (x) => 0.3 + 0.7 * x), 0.10, side, 0.6);
    const cut = BREAK[i];
    noise(cut, [[0.002, 0.46], [0.03, 0.05], [0.11, 0.0001]], { type: 'highpass', f: 1700, side, echo: 0.7 });
    play(cut, string(notes[i] * 0.75, 1.4, 0.7), 0.5, side, 0.8);
    noise(cut + 0.02, [[0.05, 0.10], [0.24, 0.0001]], { f: 900, to: 3000, q: 2, side, echo: 0.5 });
  });

  // ---------- down: the water comes up to the ears, shuts, and all of it goes dull ----------
  noise(SINK, [[0.5, 0.12], [CLOSES - SINK, 0.30], [CLOSES - SINK + 0.12, 0.0001]], { f: 420, to: 1300, q: 0.7, echo: 0.3 });
  tone(CLOSES - 0.05, [[0.01, 0.62], [0.16, 0.36], [0.6, 0.0001]], { f: 150, to: 42, over: 0.4 });
  noise(CLOSES - 0.07, [[0.03, 0.55], [0.2, 0.26], [0.75, 0.0001]], { type: 'lowpass', f: 2600, to: 240, q: 0.7 });
  veil.frequency.setValueAtTime(19000, t0 + CLOSES - 0.05);
  veil.frequency.exponentialRampToValueAtTime(620, t0 + CLOSES + 0.14);
  veil.frequency.exponentialRampToValueAtTime(330, t0 + DARK_AT);
  // our air, going up
  for (let i = 0; i < 26; i++) {
    const at = CLOSES + 0.06 + 1.0 * Math.pow(i / 26, 1.5) + 0.02 * Math.sin(i * 5);
    const f = 210 + 190 * Math.abs(Math.sin(i * 3.7));
    tone(at, [[0.008, 0.20 * (1 - i / 30)], [0.07, 0.0001]], { f, to: f * 1.9, over: 0.06, side: 0.5 * Math.sin(i * 2.1) });
  }
  // and it is right beside us
  voice(CLOSES + 0.15, 1.9, 40, 1.15);
  noise(CLOSES + 0.1, [[0.5, 0.42], [0.9, 0.5], [DARK_AT - CLOSES + 0.3, 0.0001]], { from: brown, type: 'lowpass', f: 240, to: 90 });
  tone(DARK_AT - 0.12, [[0.01, 0.5], [0.3, 0.22], [1.6, 0.0001]], { f: 58, to: 30, over: 0.5, echo: 0.8 });

  return k.stop;
}
