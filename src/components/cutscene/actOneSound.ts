/**
 * The sound of Act I's cutscene, all made here: wind, footsteps, threads, rust, crows, and the gate. Everything is
 * laid out at once against the picture's own times. The caller gives the way out and gets back a hand to stop it.
 */
import { DOORS_OPEN, LAMP_OUT, LET_GO, LOCK, SLAM, SNAPS, STEPS_IN, STEPS_THROUGH, STRAIN, SWING, THREADS_COME, TOTAL } from './actOneTimes';

export function playActOne(ctx: BaseAudioContext, out: AudioNode, volume = 1): () => void {
  const t0 = ctx.currentTime + 0.03;
  const rate = ctx.sampleRate;
  const sources: AudioScheduledSourceNode[] = [];
  const gain = (v: number, to: AudioNode) => {
    const g = ctx.createGain();
    g.gain.value = v;
    g.connect(to);
    return g;
  };
  const pan = (v: number, to: AudioNode) => {
    const p = ctx.createStereoPanner();
    p.pan.value = v;
    p.connect(to);
    return p;
  };
  const buffer = (seconds: number, fill: (d: Float32Array, i: number, n: number) => void, channels = 1) => {
    const b = ctx.createBuffer(channels, Math.ceil(rate * seconds), rate);
    for (let c = 0; c < channels; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < d.length; i++) fill(d, i, d.length);
    }
    return b;
  };

  const master = gain(volume * 0.7, out);
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -9;
  limit.ratio.value = 8;
  limit.attack.value = 0.002;
  limit.release.value = 0.18;
  limit.connect(master);
  const dry = gain(0.95, limit);
  // a wide, dark, open place
  const space = ctx.createConvolver();
  let low = 0;
  space.buffer = buffer(2.6, (d, i, n) => {
    const x = i / n;
    low += (0.32 - 0.24 * x) * ((Math.random() * 2 - 1) * Math.pow(1 - x, 3.2) - low);
    d[i] = low * 1.6;
  }, 2);
  space.connect(gain(0.5, limit));
  const wet = gain(1, space);

  const white = buffer(2, (d, i) => { d[i] = Math.random() * 2 - 1; });
  let b0 = 0;
  const brown = buffer(4, (d, i) => {
    b0 = (b0 + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = b0 * 3.5;
  });

  type Env = Array<[number, number]>;
  /** Noise or a tone through a filter, shaped by points in time (seconds from its start) */
  const shape = (g: AudioParam, at: number, env: Env) => {
    g.setValueAtTime(0.0001, at);
    for (const [s, v] of env) g.linearRampToValueAtTime(Math.max(v, 0.0001), at + s);
  };
  const noise = (at: number, env: Env, o: { from?: AudioBuffer; type?: BiquadFilterType; f: number; to?: number; q?: number; echo?: number; side?: number; speed?: number }) => {
    const s = ctx.createBufferSource();
    s.buffer = o.from ?? white;
    s.loop = true;
    s.playbackRate.value = o.speed ?? 1;
    const f = ctx.createBiquadFilter();
    f.type = o.type ?? 'bandpass';
    f.Q.value = o.q ?? 1;
    const length = env[env.length - 1][0];
    f.frequency.setValueAtTime(o.f, t0 + at);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + at + length);
    const g = ctx.createGain();
    shape(g.gain, t0 + at, env);
    s.connect(f);
    f.connect(g);
    const p = pan(o.side ?? 0, dry);
    g.connect(p);
    if (o.echo) g.connect(gain(o.echo, wet));
    s.start(t0 + at, Math.random() * 1.5);
    s.stop(t0 + at + length + 0.05);
    sources.push(s);
    return f;
  };
  const tone = (at: number, env: Env, o: { type?: OscillatorType; f: number; to?: number; over?: number; echo?: number; side?: number }) => {
    const s = ctx.createOscillator();
    s.type = o.type ?? 'sine';
    const length = env[env.length - 1][0];
    s.frequency.setValueAtTime(o.f, t0 + at);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t0 + at + (o.over ?? length));
    const g = ctx.createGain();
    shape(g.gain, t0 + at, env);
    s.connect(g);
    g.connect(pan(o.side ?? 0, dry));
    if (o.echo) g.connect(gain(o.echo, wet));
    s.start(t0 + at);
    s.stop(t0 + at + length + 0.05);
    sources.push(s);
    return s;
  };
  const play = (at: number, b: AudioBuffer, v: number, side = 0, echo = 0.4, speed = 1) => {
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = speed;
    const g = gain(v, pan(side, dry));
    g.connect(gain(echo, wet));
    s.connect(g);
    s.start(t0 + at);
    sources.push(s);
  };

  // ---------- wind: a low bed, and a thin voice in the branches that rises with the gusts ----------
  noise(0, [[1.2, 0.34], [4.6, 0.30], [5.4, 0.48], [6.6, 0.32], [LET_GO, 0.26], [LET_GO + 0.25, 0.09], [SLAM - 0.02, 0.07], [SLAM + 0.02, 0.0001]], { from: brown, type: 'lowpass', f: 420, echo: 0.1 });
  for (const [f, side, a] of [[610, -0.6, 0.030], [870, 0.55, 0.022]]) {
    const v = noise(0, [[1.5, a], [3, a * 0.5], [4.9, a * 0.8], [5.5, a * 2.2], [7, a * 0.9], [LET_GO, a * 1.2], [SLAM - 0.02, a * 0.35], [SLAM, 0.0001]], { f, q: 11, side, echo: 0.7 });
    [0.9, 2.2, 3.6, 5.3, 6.9, 8.4, 9.4].forEach((s, i) => v.frequency.linearRampToValueAtTime(f * [1.12, 0.9, 1.05, 1.38, 0.95, 1.1, 0.82][i], t0 + s));
  }

  // ---------- footsteps: heel on stone, then grit ----------
  [...STEPS_IN, ...STEPS_THROUGH].forEach((at, i) => {
    const side = i % 2 ? 0.16 : -0.16;
    const v = i < STEPS_IN.length ? 0.8 : 1;
    tone(at, [[0.006, 0.42 * v], [0.09, 0.0001]], { f: 96 + (i % 3) * 7, to: 46, side, echo: 0.2 });
    noise(at, [[0.004, 0.30 * v], [0.05, 0.0001]], { f: 900 + (i % 3) * 130, q: 0.8, side, echo: 0.3 });
    noise(at + 0.05, [[0.03, 0.10 * v], [0.17, 0.0001]], { type: 'highpass', f: 2600, side, echo: 0.2 });
  });

  // ---------- threads: a plucked string, as on the menu, but low and under far more weight ----------
  const string = (hz: number, seconds: number, bright: number) => {
    const n = Math.round(rate / hz);
    const line = new Float32Array(n);
    let last = 0;
    for (let i = 0; i < n; i++) {
      last += bright * ((Math.random() * 2 - 1) - last);
      line[i] = last;
    }
    let p = 0;
    return buffer(seconds, (d, i, all) => {
      const next = (p + 1) % n;
      const v = line[p];
      line[p] = (line[p] * 0.5 + line[next] * 0.5) * 0.9965;
      p = next;
      d[i] = v * Math.min(1, i / 40) * Math.pow(1 - i / all, 0.6);
    });
  };
  // they come down the stair with a dry whisper
  noise(THREADS_COME, [[0.3, 0.035], [0.9, 0.055], [1.35, 0.0001]], { type: 'highpass', f: 4200, echo: 0.4 });
  const notes = [73.4, 82.4, 98, 110, 123.5, 146.8];
  SNAPS.forEach((at, i) => {
    const side = i % 2 ? 0.45 : -0.45;
    play(at, string(notes[i], 1.7, 0.55), 0.62, side, 0.55);
    noise(at, [[0.002, 0.34], [0.035, 0.0001]], { type: 'highpass', f: 1900, side, echo: 0.3 });
    tone(at, [[0.004, 0.22], [0.12, 0.0001]], { f: 170, to: 62, side });
  });
  // strain: the whole chord drawn up, a little sharp
  notes.slice(0, 4).forEach((f, i) => tone(STRAIN - 0.05, [[0.35, 0.018], [LOCK - STRAIN, 0.045], [LOCK - STRAIN + 0.09, 0.0001]], { type: 'sawtooth', f, to: f * 1.045, side: i % 2 ? 0.4 : -0.4, echo: 0.5 }));

  // ---------- rust: a hinge sticks and slips, faster as it gives ----------
  const creak = (seconds: number, speed: (x: number) => number, body: number[], loud: (x: number) => number) => {
    let phase = 0;
    let hit = 0;
    let slip = 1;
    const ring = body.map(() => [0, 0]);
    return buffer(seconds, (d, i, n) => {
      const x = i / n;
      phase += (speed(x) * slip) / rate;
      if (phase >= 1) {
        phase -= 1;
        hit = 0.6 + Math.random() * 0.6;
        slip = 0.86 + Math.random() * 0.28;
      }
      const push = hit * (0.6 + 0.4 * Math.random());
      hit *= 0.86;
      let v = 0;
      body.forEach((f, k) => {
        const w = (2 * Math.PI * f * (1 + 0.10 * Math.sin(x * 9 + k))) / rate;
        const r = 0.9965 - k * 0.0006;
        const y = 2 * r * Math.cos(w) * ring[k][0] - r * r * ring[k][1] + push * 0.03;
        ring[k][1] = ring[k][0];
        ring[k][0] = y;
        v += y / (1 + k * 0.5);
      });
      d[i] = Math.tanh(v * 0.9) * loud(x) * Math.min(1, i / 400) * Math.min(1, (n - i) / 900);
    });
  };
  play(STRAIN, creak(LOCK - STRAIN + 0.02, (x) => 16 + 34 * x, [310, 690, 1240], (x) => 0.4 + 0.6 * x), 0.17, -0.1, 0.5);
  DOORS_OPEN.forEach((open, side) => {
    const from = SWING + side * 0.11;
    const body = side ? [262, 640, 1130, 1810] : [214, 560, 980, 1620];
    play(from, creak(open - from, (x) => 13 + 58 * Math.pow(x, 1.4) + 9 * Math.sin(x * 17), body, (x) => 0.75 + 0.35 * Math.sin(x * 6)), 0.20, side ? 0.5 : -0.5, 0.6);
  });

  // ---------- iron: tones that do not belong together, as in a struck gate ----------
  const iron = (at: number, base: number, v: number, seconds: number, side: number, echo: number) => {
    [1, 1.52, 2.31, 2.89, 4.17, 5.43].forEach((r, k) => {
      tone(at, [[0.003, (v * 0.34) / (1 + k * 0.7)], [seconds / (1 + k * 0.55), 0.0001]], { f: base * r * (1 + 0.004 * k), side, echo });
    });
    noise(at, [[0.002, v * 0.8], [0.06, 0.0001]], { f: 2100, q: 0.6, side, echo: echo * 0.7 });
  };
  iron(LOCK, 330, 0.55, 0.7, 0, 0.6);
  noise(LOCK, [[0.002, 0.7], [0.05, 0.12], [0.22, 0.0001]], { f: 1200, q: 0.5, echo: 0.6 });
  tone(LOCK, [[0.004, 0.6], [0.28, 0.0001]], { f: 120, to: 44, echo: 0.3 });
  DOORS_OPEN.forEach((at, i) => {
    iron(at, i ? 172 : 148, 0.42, 1.4, i ? 0.6 : -0.6, 0.7);
    tone(at, [[0.004, 0.45], [0.25, 0.0001]], { f: 88, to: 40, side: i ? 0.4 : -0.4 });
  });

  // ---------- the lantern ----------
  noise(LAMP_OUT, [[0.03, 0.12], [0.22, 0.0001]], { f: 1500, to: 380, q: 0.8, echo: 0.3 });

  // ---------- crows ----------
  for (let i = 0; i < 6; i++) {
    const at = LOCK + 0.14 + i * 0.17 + 0.05 * Math.sin(i * 7);
    const side = Math.sin(i * 2.4) * 0.8;
    const f = 520 + 70 * Math.sin(i * 5.1);
    const s = ctx.createOscillator();
    s.type = 'sawtooth';
    s.frequency.setValueAtTime(f, t0 + at);
    s.frequency.linearRampToValueAtTime(f * 1.12, t0 + at + 0.06);
    s.frequency.linearRampToValueAtTime(f * 0.74, t0 + at + 0.26);
    // the rasp in the throat
    const rasp = ctx.createOscillator();
    rasp.type = 'square';
    rasp.frequency.value = 74 + i * 5;
    const deep = gain(0.5, limit);
    deep.disconnect();
    const g = ctx.createGain();
    shape(g.gain, t0 + at, [[0.03, 0.10 - i * 0.008], [0.17, 0.08 - i * 0.008], [0.28, 0.0001]]);
    const throat = ctx.createGain();
    throat.gain.value = 0.55;
    rasp.connect(deep);
    deep.connect(throat.gain);
    const mouth = ctx.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.frequency.value = 1450 + 160 * Math.sin(i * 3.3);
    mouth.Q.value = 2.2;
    s.connect(throat);
    throat.connect(mouth);
    mouth.connect(g);
    g.connect(pan(side, dry));
    g.connect(gain(0.9, wet));
    for (const o of [s, rasp]) {
      o.start(t0 + at);
      o.stop(t0 + at + 0.32);
      sources.push(o);
    }
  }
  for (let i = 0; i < 14; i++) noise(LOCK + 0.05 + i * 0.075, [[0.012, 0.085 * (1 - i / 16)], [0.05, 0.0001]], { f: 620, q: 0.7, side: Math.sin(i * 1.9) * 0.7, echo: 0.4 });

  // ---------- they let go, it goes quiet, and the gate comes to behind us ----------
  for (let i = 0; i < 6; i++) {
    noise(LET_GO + i * 0.03, [[0.02, 0.17], [0.28, 0.0001]], { f: 700 + i * 150, to: 3200, q: 1.4, side: i % 2 ? 0.8 : -0.8, echo: 0.4 });
  }
  play(LET_GO, string(61.7, 1.2, 0.35), 0.5, 0, 0.6);
  // the hinges scream once on the way
  play(SLAM - 0.36, creak(0.35, (x) => 40 + 120 * x * x, [420, 990, 1730], (x) => 0.3 + 0.9 * x), 0.17, 0, 0.6);
  noise(SLAM - 0.22, [[0.2, 0.24], [0.23, 0.0001]], { from: brown, type: 'lowpass', f: 160, to: 900 });
  tone(SLAM, [[0.004, 1.15], [0.12, 0.7], [0.9, 0.0001]], { f: 92, to: 31, over: 0.35, echo: 0.5 });
  noise(SLAM, [[0.002, 1], [0.07, 0.3], [0.35, 0.0001]], { type: 'lowpass', f: 1500, to: 200, q: 0.4, echo: 0.9 });
  iron(SLAM, 118, 0.85, 1.7, -0.25, 0.9);
  iron(SLAM + 0.035, 143, 0.6, 1.5, 0.3, 0.9);
  // the bars go on rattling a moment
  [0.13, 0.22, 0.29, 0.34].forEach((d, i) => iron(SLAM + d, 260 + i * 31, 0.16 / (1 + i), 0.3, i % 2 ? 0.4 : -0.4, 0.8));

  // under the title, as the stone clears: one low stroke
  tone(2.85, [[0.01, 0.24], [0.3, 0.12], [1.7, 0.0001]], { f: 55, to: 51.9, echo: 0.6 });
  tone(2.85, [[0.02, 0.05], [2.2, 0.0001]], { f: 164.8, echo: 0.8 });
  tone(2.85, [[0.02, 0.04], [2.2, 0.0001]], { f: 174.6, echo: 0.8 });

  let over = false;
  return () => {
    if (over) return;
    over = true;
    const now = ctx.currentTime;
    if (now > t0 + TOTAL + 4) return;
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.08);
    for (const s of sources) {
      try { s.stop(now + 0.1); } catch { /* it had not begun */ }
    }
  };
}
