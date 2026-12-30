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
  D2 A4 D4 F4 A4 F4 D4 | D2 A4 F4 G4 A4 G4 F4 | G2 Bb4 G4 D4 G4 Bb4 G4 | A2 A4 E4 C4 E4 A4 E4
  D2 D4 F4 A4 D5 C5 A4 | F2 A4 C5 A4 F4 G4 A4 | G2 Bb4 G4 D4 F4 G4 Bb4 | A2 A4 G4 E4 C4 D4 E4
  D2 A4 D5 C5 D5 A4 F4 | D2 D4 F4 G4 A4 D4 A4 | G2 Bb4 D5 C5 Bb4 G4 D4 | C3 C5 E4 G4 C5 G4 E4
  F2 A4 F4 G4 A4 C5 F5 | Bb2 D5 Bb4 C5 D5 C5 Bb4 | A2 A4 G4 E4 D4 C4 E4 | D2 D4 F4 A4 D4 A3 D4
  F2 F4 A4 C5 F5 D5 C5 | C3 E5 D5 C5 G4 C5 E5 | D2 D5 C5 A4 F4 A4 D5 | A2 C5 A4 E5 C5 A4 E4
  Bb2 D4 F4 Bb4 D5 C5 Bb4 | F2 A4 C5 F5 C5 A4 F4 | G2 G4 Bb4 D5 F5 D5 Bb4 | A2 C5 E5 A4 C5 G4 E4
  D2 D4 A3 D4 F4 A4 F4 | Bb2 D4 F4 Bb4 F4 D4 Bb3 | G2 G3 Bb3 D4 G4 F4 D4 | D2 F4 D4 A3 F3 A3 D4
  G2 Bb3 D4 G4 Bb4 G4 D4 | C3 C4 E4 G4 C5 G4 E4 | Bb2 D5 C5 Bb4 F4 D4 F4 | A2 E4 D4 C4 E4 G4 A4
  D2 D5 A4 F4 A4 D5 F5 | C3 E5 C5 G4 C5 E5 G5 | F2 F5 D5 C5 A4 C5 F5 | Bb2 D5 F5 D5 Bb4 F4 Bb4
  G2 D5 Bb4 G4 Bb4 C5 D5 | D2 F5 D5 A4 C5 D5 F5 | A2 E5 C5 A4 G4 C5 E5 | D2 D5 C5 A4 G4 F4 D4
  D2 A4 D4 F4 A4 F4 D4 | D2 A4 F4 G4 A4 D5 C5 | G2 Bb4 G4 D4 Bb4 D5 Bb4 | D2 A4 F4 D4 F4 A4 D4
  Bb2 Bb3 D4 F4 Bb4 F4 D4 | A2 C4 E4 A4 G4 E4 C4 | D2 D4 F4 A4 D5 A4 F4 | A2 E4 C4 A3 C4 D4 E4`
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
type PluckVoice = { gain: GainNode; source: AudioBufferSourceNode; stopAt: number };
let activeBass: PluckVoice | null = null;
let activeMelody: Array<PluckVoice & { freq: number }> = [];

const makeRng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const dampVoice = (voice: PluckVoice, ctx: AudioContext, now: number, fadeSec: number) => {
  try {
    const g = voice.gain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.linearRampToValueAtTime(0.0001, now + fadeSec);
    voice.source.stop(now + fadeSec + 0.01);
  } catch {}
};

const outlet = (): { ctx: AudioContext; to: AudioNode } | null => {
  const ctx: AudioContext | null = ChiptuneAudio.ctx;
  if (!ctx || ctx.state !== 'running' || ChiptuneAudio.sfxVolume <= 0.001) return null;
  return { ctx, to: ChiptuneAudio.sfxBus || ctx.destination };
};

/** A plucked string: a burst of noise fed round a loop as long as the note */
const pluck = (f: number, volume: number, delay = 0, role: 'bass' | 'melody' | 'fx' = 'fx') => {
  const out = outlet();
  if (!out) return;
  const { ctx, to } = out;
  const rate = ctx.sampleRate;
  const loop = Math.round(rate / f + 0.5);
  const isBass = role === 'bass';
  const duration = isBass ? 2.2 : 1.6;
  const key = `${loop}@${rate}@${isBass ? 'b' : 'm'}`;
  let sound = strings.get(key);
  if (!sound) {
    sound = ctx.createBuffer(1, Math.floor(rate * duration), rate);
    const d = sound.getChannelData(0);
    const rand = makeRng(loop * 2654435761);
    const ring = Array.from({ length: loop }, (_, i) => {
      const phase = (2 * Math.PI * i) / loop;
      const noise = rand() * 2 - 1;
      return 0.55 * Math.sin(phase) + 0.2 * Math.sin(phase * 2) + 0.45 * noise;
    });
    const mean = ring.reduce((sum, v) => sum + v, 0) / loop;
    for (let i = 0; i < loop; i++) ring[i] -= mean;
    const fadeSamples = Math.floor(rate * 0.65);
    for (let i = 0; i < d.length; i++) {
      const k = i % loop;
      const tail = d.length - i;
      const env = tail < fadeSamples ? Math.pow(tail / fadeSamples, 1.5) : 1;
      d[i] = ring[k] * env;
      ring[k] = (ring[k] + ring[(k + 1) % loop]) * 0.4975;
    }
    strings.set(key, sound);
  }
  const now = ctx.currentTime + delay;
  if (role === 'bass') {
    if (activeBass && activeBass.stopAt > now) dampVoice(activeBass, ctx, now, 0.07);
  } else if (role === 'melody') {
    activeMelody = activeMelody.filter((v) => v.stopAt > now);
    const keep: typeof activeMelody = [];
    for (const v of activeMelody) {
      const semis = Math.abs(12 * Math.log2(v.freq / f));
      if (semis > 0.25 && semis <= 2.2) {
        dampVoice(v, ctx, now, 0.05);
      } else {
        keep.push(v);
      }
    }
    activeMelody = keep;
  }
  const source = ctx.createBufferSource();
  const dull = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  const playbackRate = (f * (loop - 0.5)) / rate;
  dull.type = 'lowpass';
  dull.frequency.value = 1500;
  source.buffer = sound;
  source.playbackRate.value = playbackRate;
  gain.gain.value = volume * 1.8;
  source.connect(dull).connect(gain).connect(to);
  source.start(now);
  const voice: PluckVoice = { gain, source, stopAt: now + duration / playbackRate };
  if (role === 'bass') {
    activeBass = voice;
  } else if (role === 'melody') {
    activeMelody.push({ ...voice, freq: f });
  }
};

/** The next note of the tune. Silent while nothing can be heard, and then it does not move on either. */
export const playNextNote = (ascended: boolean) => {
  if (!outlet()) return;
  const bar = TUNE[Math.floor(step / 6)];
  const k = step % 6;
  const up = ascended ? ASCENDED_UP : 1;
  if (!k) pluck(pitch(bar[0]) * up, 0.26, 0, 'bass');
  pluck(pitch(bar[k + 1]) * up, k ? 0.28 : 0.34, 0, 'melody');
  step = (step + 1) % LENGTH;
};

/** How long a note lasts when the tune plays by itself: six of them fill one bar of Velvet Tide (measured), and the
 * title's own music has no beat to keep to */
export const noteMs = (ascended: boolean) => (ascended ? 267 : 352);

/** The chord the menu opens on */
export const playArrival = (ascended: boolean) =>
  ['D3', 'A3', 'F4'].forEach((note, i) => pluck(pitch(note) * (ascended ? ASCENDED_UP : 1), 0.24, i * 0.09));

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
