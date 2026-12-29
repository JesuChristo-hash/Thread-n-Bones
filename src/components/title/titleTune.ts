/**
 * The sounds of the title's threads, made on the spot and played through the game's own effects volume.
 *
 * The menu's tune is a dirge in D minor, the key of the title music (`tomb_ambient`). Every pluck plays the next note, whichever line
 * is picked, so the player winds it like a music box: 48 bars of six notes before it comes round again. Velvet
 * Tide, the Ascended music, is in F sharp minor, so over it the tune goes up four semitones (`ascended` below).
 */
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';

/** Each bar is its bass note, then the melody */
const TUNE = `
  D2 A4 D4 E4 F4 E4 D4 | D2 A4 F4 G4 A4 G4 F4 | G2 Bb4 G4 A4 Bb4 A4 G4 | A2 A4 E4 F4 E4 C#4 E4
  D2 D4 F4 A4 D5 C5 Bb4 | F2 A4 C5 A4 F4 G4 A4 | G2 Bb4 A4 G4 F4 E4 D4 | A2 E4 F4 E4 C#4 D4 E4
  D2 A4 D5 C#5 D5 A4 F4 | D2 E4 F4 G4 A4 D4 A4 | G2 Bb4 D5 C5 Bb4 A4 G4 | C3 C5 E4 G4 C5 Bb4 G4
  F2 A4 F4 G4 A4 C5 F5 | Bb2 D5 Bb4 C5 D5 C5 Bb4 | A2 A4 G4 F4 E4 D4 C#4 | D2 D4 F4 E4 D4 A3 D4
  F2 F4 A4 C5 F5 E5 C5 | C3 E5 D5 C5 G4 C5 E5 | D2 D5 C5 A4 F4 A4 D5 | A2 C5 A4 E5 C5 A4 E4
  Bb2 D4 F4 Bb4 D5 C5 Bb4 | F2 A4 C5 F5 C5 A4 F4 | G2 G4 Bb4 D5 F5 E5 D5 | A2 C#5 E5 A4 C#5 Bb4 A4
  D2 D4 A3 D4 E4 F4 E4 | Eb2 Eb4 G4 Bb4 G4 Eb4 D4 | A2 C#4 E4 G4 Bb4 A4 G4 | D2 F4 D4 A3 F3 A3 D4
  G2 G3 Bb3 D4 G4 F4 D4 | Eb2 Eb4 D4 Eb4 G4 Bb4 Eb5 | A2 D5 C#5 Bb4 A4 G4 E4 | A2 F4 E4 D4 C#4 E4 A4
  D2 D5 A4 F4 A4 D5 F5 | C3 E5 C5 G4 C5 E5 G5 | F2 F5 E5 D5 C5 A4 C5 | Bb2 D5 F5 D5 Bb4 F4 Bb4
  G2 D5 Bb4 G4 Bb4 C5 D5 | D2 F5 D5 A4 D5 E5 F5 | A2 E5 C#5 A4 Bb4 C#5 E5 | D2 D5 C5 Bb4 A4 G4 F4
  D2 A4 D4 E4 F4 E4 D4 | D2 A4 F4 G4 A4 D5 C5 | G2 Bb4 G4 A4 Bb4 D5 Bb4 | D2 A4 F4 D4 F4 E4 D4
  Eb2 Bb3 Eb4 G4 Bb4 G4 Eb4 | A2 C#4 E4 A4 G4 F4 E4 | D2 D4 F4 A4 D5 A4 F4 | A2 E4 C#4 A3 C#4 D4 E4`
  .trim()
  .split(/\s*[|\n]\s*/)
  .map((bar) => bar.split(' '));

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitch = (note: string) => {
  const semitone = STEPS[note[0]] + (note[1] === '#' ? 1 : 0) - (note[1] === 'b' ? 1 : 0);
  return 440 * 2 ** ((semitone - 9) / 12 + Number(note.at(-1)) - 4);
};
const LENGTH = TUNE.length * 6;
const ASCENDED_UP = 2 ** (4 / 12);

/** Where the tune has got to. It outlasts the title, so coming back carries on from there. */
let step = 0;
const strings = new Map<string, AudioBuffer>();

const outlet = (): { ctx: AudioContext; to: AudioNode } | null => {
  const ctx: AudioContext | null = ChiptuneAudio.ctx;
  if (!ctx || ctx.state !== 'running' || ChiptuneAudio.sfxVolume <= 0.001) return null;
  return { ctx, to: ChiptuneAudio.sfxBus || ctx.destination };
};

/** A plucked string: a burst of noise fed round a loop as long as the note */
const pluck = (f: number, volume: number, delay = 0) => {
  const out = outlet();
  if (!out) return;
  const { ctx, to } = out;
  const rate = ctx.sampleRate;
  const loop = Math.round(rate / f + 0.5);
  const key = `${loop}@${rate}`;
  let sound = strings.get(key);
  if (!sound) {
    sound = ctx.createBuffer(1, Math.floor(rate * 2.6), rate);
    const d = sound.getChannelData(0);
    const ring = Array.from({ length: loop }, (_, i) => (Math.random() * 2 - 1) * (0.4 + 0.6 * Math.sin((Math.PI * i) / loop)));
    for (let i = 0; i < d.length; i++) {
      const k = i % loop;
      d[i] = ring[k] * Math.min(1, (d.length - i) / rate);
      ring[k] = (ring[k] + ring[(k + 1) % loop]) * 0.4975;
    }
    strings.set(key, sound);
  }
  const source = ctx.createBufferSource();
  const dull = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  dull.type = 'lowpass';
  dull.frequency.value = 1500;
  source.buffer = sound;
  source.playbackRate.value = (f * (loop - 0.5)) / rate;
  gain.gain.value = volume * 1.8;
  source.connect(dull).connect(gain).connect(to);
  source.start(ctx.currentTime + delay);
};

/** The next note of the tune. Silent while nothing can be heard, and then it does not move on either. */
export const playNextNote = (ascended: boolean) => {
  if (!outlet()) return;
  const bar = TUNE[Math.floor(step / 6)];
  const k = step % 6;
  const up = ascended ? ASCENDED_UP : 1;
  if (!k) pluck(pitch(bar[0]) * up, 0.26);
  pluck(pitch(bar[k + 1]) * up, k ? 0.28 : 0.34);
  step = (step + 1) % LENGTH;
};

/** How long a note lasts when the tune plays by itself: six of them fill one bar of Velvet Tide (measured), and the
 * title's own music has no beat to keep to */
export const noteMs = (ascended: boolean) => (ascended ? 267 : 352);

/** The chord the menu opens on */
export const playArrival = (ascended: boolean) =>
  ['G3', 'A3', 'D4'].forEach((note, i) => pluck(pitch(note) * (ascended ? ASCENDED_UP : 1), 0.24, i * 0.09));

/** Choosing a line rings the root and fifth of wherever the tune has got to */
export const playChoice = (ascended: boolean) => {
  const root = pitch(TUNE[Math.floor(Math.max(0, step - 1) / 6)][0]) * (ascended ? ASCENDED_UP : 1);
  [2, 3, 4].forEach((m, i) => pluck(root * m, 0.24, i * 0.06));
};

/** A sealed line only thuds */
export const playSealed = (ascended: boolean) => pluck(pitch('D2') * (ascended ? ASCENDED_UP : 1), 0.4);

/** The threads part, and the logo goes into the dark */
export const playThreadsCut = () => {
  const out = outlet();
  if (!out) return;
  const { ctx, to } = out;
  const t = ctx.currentTime;
  const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const delay of [0, 0.07, 0.12, 0.21, 0.26]) {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    const thin = ctx.createBiquadFilter();
    thin.type = 'highpass';
    thin.frequency.value = 1300;
    source.buffer = noise;
    gain.gain.setValueAtTime(0.32, t + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.09);
    source.connect(thin).connect(gain).connect(to);
    source.start(t + delay);
  }
  const fall = ctx.createOscillator();
  const gain = ctx.createGain();
  fall.frequency.setValueAtTime(95, t + 0.1);
  fall.frequency.exponentialRampToValueAtTime(24, t + 1.6);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(0.8, t + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
  fall.connect(gain).connect(to);
  fall.start(t);
  fall.stop(t + 2.3);
};
