/** What the sounds of the act cutscenes are made with: noise, tones, plucked strings, creaks and iron, laid out in time. */
export type Env = Array<[number, number]>;
interface NoiseShape { from?: AudioBuffer; type?: BiquadFilterType; f: number; to?: number; q?: number; echo?: number; side?: number; speed?: number }
interface ToneShape { type?: OscillatorType; f: number; to?: number; over?: number; echo?: number; side?: number }

/** `room`: how many seconds the place goes on sounding, and how bright it is at first (about 0.3 out of doors) */
export function makeSoundKit(ctx: BaseAudioContext, out: AudioNode, volume: number, room: { seconds: number; bright: number; loud: number }) {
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
  /** Everything goes through here, so that a scene can shut it all behind water or stone */
  const veil = ctx.createBiquadFilter();
  veil.type = 'lowpass';
  veil.frequency.value = 19000;
  veil.Q.value = 0.5;
  veil.connect(limit);
  const dry = gain(0.95, veil);
  const space = ctx.createConvolver();
  let low = 0;
  space.buffer = buffer(room.seconds, (d, i, n) => {
    const x = i / n;
    low += (room.bright - room.bright * 0.75 * x) * ((Math.random() * 2 - 1) * Math.pow(1 - x, 3.2) - low);
    d[i] = low * 1.6;
  }, 2);
  space.connect(gain(room.loud, veil));
  const wet = gain(1, space);

  const white = buffer(2, (d, i) => { d[i] = Math.random() * 2 - 1; });
  let b0 = 0;
  const brown = buffer(4, (d, i) => {
    b0 = (b0 + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = b0 * 3.5;
  });

  /** Shaped by points in time, in seconds from its start */
  const shape = (g: AudioParam, at: number, env: Env) => {
    g.setValueAtTime(0.0001, at);
    for (const [s, v] of env) g.linearRampToValueAtTime(Math.max(v, 0.0001), at + s);
  };
  const noise = (at: number, env: Env, o: NoiseShape) => {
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
    g.connect(pan(o.side ?? 0, dry));
    if (o.echo) g.connect(gain(o.echo, wet));
    s.start(t0 + at, Math.random() * 1.5);
    s.stop(t0 + at + length + 0.05);
    sources.push(s);
    return f;
  };
  const tone = (at: number, env: Env, o: ToneShape) => {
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
  /** A plucked string, as on the menu. `soft`: seconds it takes to speak, for one stroked rather than plucked */
  const string = (hz: number, seconds: number, bright: number, soft = 0) => {
    const rise = Math.max(40, soft * rate);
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
      d[i] = v * Math.min(1, i / rise) * Math.pow(1 - i / all, 0.6);
    });
  };
  /** Something stiff that sticks and slips: `speed` slips a second, ringing in `body` */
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
        const w = (2 * Math.PI * f * (1 + 0.1 * Math.sin(x * 9 + k))) / rate;
        const r = 0.9965 - k * 0.0006;
        const y = 2 * r * Math.cos(w) * ring[k][0] - r * r * ring[k][1] + push * 0.03;
        ring[k][1] = ring[k][0];
        ring[k][0] = y;
        v += y / (1 + k * 0.5);
      });
      d[i] = Math.tanh(v * 0.9) * loud(x) * Math.min(1, i / 400) * Math.min(1, (n - i) / 900);
    });
  };
  let over = false;
  const stop = () => {
    if (over) return;
    over = true;
    const now = ctx.currentTime;
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.08);
    for (const s of sources) {
      try { s.stop(now + 0.1); } catch { /* it had not begun */ }
    }
  };
  return { t0, gain, pan, buffer, dry, wet, veil, brown, noise, tone, play, string, creak, sources, shape, stop };
}
