// The main menu's music, synthesized offline: node scripts/build-title-music.mjs
// Outputs public/assets/audio/tomb_ambient.ogg (via ffmpeg) or .wav fallback

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SR = 44100;
const DURATION = 64; // Exact loop length in seconds
const N = SR * DURATION;
const SEED = 8031337; // Change to reshuffle drips & stereo spread
const TARGET_RMS_DB = -18.0;

const OUT_DIR = path.resolve('public/assets/audio');
const WAV_PATH = path.join(OUT_DIR, 'tomb_ambient.wav');
const OGG_PATH = path.join(OUT_DIR, 'tomb_ambient.ogg');

// Deterministic PRNG (Mulberry32)
function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Snap any frequency to an exact integer number of cycles across DURATION
const snap = (hz) => Math.max(1, Math.round(hz * DURATION)) / DURATION;
const TAU = Math.PI * 2;

const rand = makeRng(SEED);

// Separate dry and reverb-send buses for clean low-end and massive wet space
const dryL = new Float32Array(N);
const dryR = new Float32Array(N);
const sendL = new Float32Array(N);
const sendR = new Float32Array(N);

console.log(`Synthesizing ${DURATION}s flooded-tomb ambient loop...`);

// ---------------------------------------------------------------------------
// 1. SUBTERRANEAN DRONE (D1 / A1 + slow detuned beating + ritual tension)
// ---------------------------------------------------------------------------
{
  const fD1 = snap(36.708);
  const fD1BeatL = fD1 + 4 / DURATION; // 16s beat cycle
  const fD1BeatR = fD1 - 4 / DURATION;
  const fA1 = snap(55.0);
  const fD2 = snap(73.416);
  const fAb1 = snap(51.913); // Tritone shadow
  const fEb2 = snap(77.782); // Phrygian minor-second dread

  for (let i = 0; i < N; i++) {
    const t = i / SR;

    // Slow seamless breathing envelopes (integer cycles over 64s)
    const breathMain = 0.72 + 0.28 * Math.sin(TAU * (2 / DURATION) * t);
    const breathFifth = 0.5 + 0.5 * Math.sin(TAU * (3 / DURATION) * t + 1.1);
    const breathTritone = Math.pow(0.5 - 0.5 * Math.cos(TAU * (1 / DURATION) * t), 2.5);
    const breathPhryg = Math.pow(0.5 - 0.5 * Math.cos(TAU * (2 / DURATION) * t + 2.4), 3.0);

    const sub = Math.sin(TAU * fD1 * t) * 0.42;
    const beatL = Math.sin(TAU * fD1BeatL * t) * 0.22;
    const beatR = Math.sin(TAU * fD1BeatR * t + 0.4) * 0.22;

    const fifth = Math.sin(TAU * fA1 * t) * 0.16 * breathFifth;
    const oct = Math.sin(TAU * fD2 * t + 0.2 * Math.sin(TAU * (5 / DURATION) * t)) * 0.08;
    const tritone = Math.sin(TAU * fAb1 * t) * 0.11 * breathTritone;
    const phryg = Math.sin(TAU * fEb2 * t) * 0.065 * breathPhryg;

    const l = (sub + beatL + fifth + oct + tritone + phryg) * breathMain;
    const r = (sub + beatR + fifth * 0.95 - oct * 0.85 + tritone * 0.9 + phryg) * breathMain;

    dryL[i] += l * 0.55;
    dryR[i] += r * 0.55;
    sendL[i] += (fifth + oct + phryg) * breathMain * 0.35;
    sendR[i] += (fifth - oct + phryg) * breathMain * 0.35;
  }
}

// ---------------------------------------------------------------------------
// 2. COLD DAMP VAULT AIR (Pink noise -> dual drifting resonant stone filters)
// ---------------------------------------------------------------------------
{
  const XFADE = SR * 3; // 3s overlap for seamless noise wrap
  const total = N + XFADE;
  const airL = new Float32Array(total);
  const airR = new Float32Array(total);

  // Paul Kellet pink noise state + Chamberlin SVF states
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  let lp1 = 0, bp1 = 0, lp2 = 0, bp2 = 0;

  for (let i = 0; i < total; i++) {
    const t = (i % N) / SR;
    const w = rand() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.04;
    b6 = w * 0.115926;

    // Low cavern rumble (~130–210 Hz)
    const cut1 = 170 + 40 * Math.sin(TAU * (2 / DURATION) * t);
    const f1 = 2 * Math.sin((Math.PI * cut1) / SR);
    const hp1 = pink - lp1 - 0.35 * bp1;
    bp1 += f1 * hp1;
    lp1 += f1 * bp1;

    // Hollow stone draft (~420–680 Hz)
    const cut2 = 550 + 130 * Math.sin(TAU * (3 / DURATION) * t + 1.7);
    const f2 = 2 * Math.sin((Math.PI * cut2) / SR);
    const hp2 = pink - lp2 - 0.28 * bp2;
    bp2 += f2 * hp2;
    lp2 += f2 * bp2;

    const swell = 0.65 + 0.35 * Math.sin(TAU * (1 / DURATION) * t + 0.8);
    airL[i] = (bp1 * 1.1 + bp2 * 0.45) * swell;
    airR[i] = (bp1 * 0.95 - bp2 * 0.48) * swell;
  }

  for (let i = 0; i < N; i++) {
    let l = airL[i];
    let r = airR[i];
    if (i < XFADE) {
      const u = i / XFADE;
      const fadeIn = Math.sin(u * Math.PI * 0.5);
      const fadeOut = Math.cos(u * Math.PI * 0.5);
      l = l * fadeIn + airL[N + i] * fadeOut;
      r = r * fadeIn + airR[N + i] * fadeOut;
    }
    dryL[i] += l * 0.22;
    dryR[i] += r * 0.22;
    sendL[i] += l * 0.55;
    sendR[i] += r * 0.55;
  }
}

// ---------------------------------------------------------------------------
// 3. DISTANT RITUAL CHOIR SWELLS (Formant-filtered dark harmonics)
// ---------------------------------------------------------------------------
{
  const swells = [
    { start: 3.0, len: 14.0, notes: [73.42, 110.0], pan: -0.25, gain: 0.22 },       // D2 + A2
    { start: 20.5, len: 15.0, notes: [77.78, 110.0, 146.83], pan: 0.22, gain: 0.20 }, // Eb2 + A2 + D3
    { start: 39.0, len: 14.5, notes: [73.42, 87.31, 130.81], pan: -0.15, gain: 0.19 }, // D2 + F2 + C3
    { start: 53.0, len: 10.5, notes: [55.0, 77.78], pan: 0.18, gain: 0.18 },        // A1 + Eb2
  ];

  for (const s of swells) {
    const startIdx = Math.floor(s.start * SR);
    const lenIdx = Math.floor(s.len * SR);
    const panL = Math.cos((s.pan + 1) * Math.PI * 0.25);
    const panR = Math.sin((s.pan + 1) * Math.PI * 0.25);

    // Two dark vowel formants ("oo/oh" trapped in stone)
    let lpA = 0, bpA = 0, lpB = 0, bpB = 0;
    const fA = 2 * Math.sin((Math.PI * 310) / SR);
    const fB = 2 * Math.sin((Math.PI * 740) / SR);

    for (let k = 0; k < lenIdx; k++) {
      const idx = (startIdx + k) % N;
      const u = k / lenIdx;
      const env = Math.pow(Math.sin(Math.PI * u), 2.2);
      const t = k / SR;

      let voice = 0;
      for (let n = 0; n < s.notes.length; n++) {
        const base = s.notes[n];
        // Slight slow vibrato + choir detune
        const vib = 1 + 0.0025 * Math.sin(TAU * 4.2 * t + n);
        for (let h = 1; h <= 7; h++) {
          const amp = 1 / Math.pow(h, 1.45);
          voice += Math.sin(TAU * base * vib * h * t + n * 1.3) * amp;
          voice += Math.sin(TAU * (base * 1.003) * h * t + n * 2.1) * amp * 0.7;
        }
      }
      voice *= 0.055;

      const hpA = voice - lpA - 0.30 * bpA;
      bpA += fA * hpA;
      lpA += fA * bpA;

      const hpB = voice - lpB - 0.32 * bpB;
      bpB += fB * hpB;
      lpB += fB * bpB;

      const out = (bpA * 1.2 + bpB * 0.65) * env * s.gain;
      dryL[idx] += out * panL * 0.18;
      dryR[idx] += out * panR * 0.18;
      sendL[idx] += out * panL * 0.95;
      sendR[idx] += out * panR * 0.95;
    }
  }
}

// ---------------------------------------------------------------------------
// 4. CORRODED RITUAL BRONZE / BOWED IRON ECHOES
// ---------------------------------------------------------------------------
{
  const hits = [
    { start: 11.2, freq: 146.83, dur: 9.0, pan: -0.45, gain: 0.16 }, // D3
    { start: 33.8, freq: 110.0, dur: 11.0, pan: 0.42, gain: 0.18 },  // A2
    { start: 50.4, freq: 155.56, dur: 9.5, pan: -0.32, gain: 0.14 }, // Eb3
  ];
  const partials = [
    { ratio: 1.0, amp: 1.0, decay: 0.32 },
    { ratio: 1.414, amp: 0.45, decay: 0.55 },
    { ratio: 2.02, amp: 0.32, decay: 0.65 },
    { ratio: 2.756, amp: 0.22, decay: 0.95 },
    { ratio: 3.89, amp: 0.12, decay: 1.4 },
  ];

  for (const h of hits) {
    const startIdx = Math.floor(h.start * SR);
    const lenIdx = Math.floor(h.dur * SR);
    const panL = Math.cos((h.pan + 1) * Math.PI * 0.25);
    const panR = Math.sin((h.pan + 1) * Math.PI * 0.25);

    for (let k = 0; k < lenIdx; k++) {
      const idx = (startIdx + k) % N;
      const t = k / SR;
      // Softened mallet attack so it feels distant and bowed/submerged
      const attack = 1 - Math.exp(-t * 6.5);
      const fm = Math.sin(TAU * h.freq * 1.414 * t) * 0.45 * Math.exp(-t * 0.8);

      let sig = 0;
      for (const p of partials) {
        sig += Math.sin(TAU * h.freq * p.ratio * t + fm) * p.amp * Math.exp(-t * p.decay);
      }
      // Subtle slow beating wobble
      sig *= attack * (0.85 + 0.15 * Math.sin(TAU * 1.3 * t)) * h.gain * 0.25;

      dryL[idx] += sig * panL * 0.12;
      dryR[idx] += sig * panR * 0.12;
      sendL[idx] += sig * panL * 1.1;
      sendR[idx] += sig * panR * 1.1;
    }
  }
}

// ---------------------------------------------------------------------------
// 5. WET STONE WATER DRIPS (Minnaert bubble chirp + secondary splashes)
// ---------------------------------------------------------------------------
{
  const addDrip = (startSec, baseHz, amp, pan) => {
    const startIdx = Math.floor(startSec * SR);
    const lenIdx = Math.floor(0.045 * SR);
    const panL = Math.cos((pan + 1) * Math.PI * 0.25);
    const panR = Math.sin((pan + 1) * Math.PI * 0.25);
    const sweep = baseHz * (0.45 + rand() * 0.45);
    let phase = 0;

    for (let k = 0; k < lenIdx; k++) {
      const idx = (startIdx + k) % N;
      const t = k / SR;
      const env = (1 - Math.exp(-t * 1400)) * Math.exp(-t * 115);
      const instFreq = baseHz + sweep * (1 - Math.exp(-t * 220));
      phase += (TAU * instFreq) / SR;
      const sample = Math.sin(phase) * env * amp;

      dryL[idx] += sample * panL * 0.20;
      dryR[idx] += sample * panR * 0.20;
      sendL[idx] += sample * panL * 1.35;
      sendR[idx] += sample * panR * 1.35;
    }
  };

  const dripCount = 26;
  for (let d = 0; d < dripCount; d++) {
    const t = (d / dripCount) * DURATION + (rand() - 0.5) * 2.1;
    const wrappedT = ((t % DURATION) + DURATION) % DURATION;
    const hz = 780 + rand() * 980;
    const amp = 0.08 + rand() * 0.14;
    const pan = (rand() * 2 - 1) * 0.82;
    addDrip(wrappedT, hz, amp, pan);

    // 35% chance of a quick secondary echo-drop on the puddle
    if (rand() < 0.35) {
      const dt = 0.17 + rand() * 0.24;
      addDrip((wrappedT + dt) % DURATION, hz * (1.12 + rand() * 0.2), amp * 0.52, pan * 0.9);
    }
  }
}

// ---------------------------------------------------------------------------
// 6. MASSIVE FLOODED-CRYPT REVERB (8-line Hadamard FDN, 2-pass seamless wrap)
// ---------------------------------------------------------------------------
console.log('Rendering 2-pass cavernous reverb...');

const outL = new Float32Array(N);
const outR = new Float32Array(N);

{
  // Mutually prime delay lengths (~45ms to ~138ms)
  const delays = [2003, 2417, 2909, 3463, 4093, 4729, 5387, 6089];
  const lines = delays.map((len) => new Float32Array(len));
  const ptrs = new Int32Array(8);
  const lpState = new Float32Array(8);
  const hpState = new Float32Array(8);

  const FEEDBACK = 0.895; // ~5.5s wet stone decay
  const DAMP = 0.25;      // Wet limestone absorbs high frequencies
  const HP_COEFF = 0.008; // Prevents sub-bass buildup inside feedback loop
  const NORM = 1 / Math.sqrt(8);

  const v = new Float32Array(8);
  let inHpL = 0;
  let inHpR = 0;

  // Pass 0 warms up reverb tail; Pass 1 records seamlessly wrapped audio
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < N; i++) {
      // Gentle 70Hz high-pass on reverb send to keep cavern deep, not muddy
      inHpL += 0.01 * (sendL[i] - inHpL);
      inHpR += 0.01 * (sendR[i] - inHpR);
      const sL = sendL[i] - inHpL;
      const sR = sendR[i] - inHpR;

      // Read + filter each delay line
      for (let c = 0; c < 8; c++) {
        const raw = lines[c][ptrs[c]];
        lpState[c] += DAMP * (raw - lpState[c]);
        hpState[c] += HP_COEFF * (lpState[c] - hpState[c]);
        v[c] = lpState[c] - hpState[c];
      }

      // Fast 8x8 Walsh-Hadamard orthogonal mixing
      let a, b;
      a = v[0]; b = v[1]; v[0] = a + b; v[1] = a - b;
      a = v[2]; b = v[3]; v[2] = a + b; v[3] = a - b;
      a = v[4]; b = v[5]; v[4] = a + b; v[5] = a - b;
      a = v[6]; b = v[7]; v[6] = a + b; v[7] = a - b;

      a = v[0]; b = v[2]; v[0] = a + b; v[2] = a - b;
      a = v[1]; b = v[3]; v[1] = a + b; v[3] = a - b;
      a = v[4]; b = v[6]; v[4] = a + b; v[6] = a - b;
      a = v[5]; b = v[7]; v[5] = a + b; v[7] = a - b;

      a = v[0]; b = v[4]; v[0] = a + b; v[4] = a - b;
      a = v[1]; b = v[5]; v[1] = a + b; v[5] = a - b;
      a = v[2]; b = v[6]; v[2] = a + b; v[6] = a - b;
      a = v[3]; b = v[7]; v[3] = a + b; v[7] = a - b;

      // Inject stereo send & write back
      for (let c = 0; c < 8; c++) {
        const mixed = v[c] * NORM * FEEDBACK;
        const inject = (c & 1 ? sR : sL) * 0.35;
        lines[c][ptrs[c]] = mixed + inject;
        ptrs[c]++;
        if (ptrs[c] >= delays[c]) ptrs[c] = 0;
      }

      if (pass === 1) {
        const wetL = (v[0] + v[2] + v[4] + v[6] + 0.3 * (v[1] + v[5])) * 0.14;
        const wetR = (v[1] + v[3] + v[5] + v[7] + 0.3 * (v[0] + v[4])) * 0.14;
        outL[i] = dryL[i] * 0.65 + wetL * 0.95;
        outR[i] = dryR[i] * 0.65 + wetR * 0.95;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 7. DC REMOVAL, RMS NORMALIZATION & SOFT CEILING
// ---------------------------------------------------------------------------
let sumL = 0, sumR = 0;
for (let i = 0; i < N; i++) {
  sumL += outL[i];
  sumR += outR[i];
}
const dcL = sumL / N;
const dcR = sumR / N;

let sumSq = 0;
for (let i = 0; i < N; i++) {
  outL[i] -= dcL;
  outR[i] -= dcR;
  sumSq += outL[i] * outL[i] + outR[i] * outR[i];
}

const currentRms = Math.sqrt(sumSq / (2 * N)) || 1e-6;
const targetRms = Math.pow(10, TARGET_RMS_DB / 20);
const gain = targetRms / currentRms;

let peak = 0;
const softLimit = (x) => {
  const s = x * gain;
  const limited = Math.abs(s) > 0.82 ? Math.sign(s) * (0.82 + 0.12 * Math.tanh((Math.abs(s) - 0.82) / 0.12)) : s;
  if (Math.abs(limited) > peak) peak = Math.abs(limited);
  return limited;
};

// ---------------------------------------------------------------------------
// 8. WRITE WAV & ENCODE TO OGG
// ---------------------------------------------------------------------------
fs.mkdirSync(OUT_DIR, { recursive: true });

const dataBytes = N * 4; // 2 channels * 16-bit
const buf = Buffer.alloc(44 + dataBytes);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataBytes, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);       // PCM
buf.writeUInt16LE(2, 22);       // Stereo
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataBytes, 40);

let offset = 44;
for (let i = 0; i < N; i++) {
  const l = Math.max(-1, Math.min(1, softLimit(outL[i])));
  const r = Math.max(-1, Math.min(1, softLimit(outR[i])));
  buf.writeInt16LE(Math.round(l * 32767), offset);
  buf.writeInt16LE(Math.round(r * 32767), offset + 2);
  offset += 4;
}

fs.writeFileSync(WAV_PATH, buf);
console.log(`Peak: ${(20 * Math.log10(peak)).toFixed(2)} dBFS | Target RMS: ${TARGET_RMS_DB} dBFS`);

const ff = spawnSync('ffmpeg', ['-y', '-i', WAV_PATH, '-c:a', 'libvorbis', '-q:a', '5', OGG_PATH], {
  stdio: 'pipe',
});

if (ff.status === 0) {
  fs.unlinkSync(WAV_PATH);
  console.log(`Done -> ${OGG_PATH}`);
} else {
  console.log(`Wrote ${WAV_PATH} (ffmpeg not found on PATH; convert manually or use the .wav).`);
}
