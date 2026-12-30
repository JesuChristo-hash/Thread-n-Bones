/**
 * The blood that lights a cursed thing. It is pumped in beats along the cuts it finds, hot where it is new and dark where it has
 * stood; afterwards every stretch of it glows and fades in its own time, and each heartbeat runs out through it from the start.
 * What may glow is read from two baked pictures, unlit and lit.
 */
import React, { useEffect, useRef, useState } from 'react';
import { duelArt } from './TableBackdrop';

const BEAT_S = 2.1;
const TAU = Math.PI * 2;
const SINE = Float32Array.from({ length: 1024 }, (_, i) => 0.5 + 0.5 * Math.sin((i / 1024) * TAU));
/** One heartbeat, two knocks and a rest */
const BEAT = Float32Array.from({ length: 512 }, (_, i) => {
  const p = i / 512;
  return Math.exp(-(((p - 0.1) / 0.055) ** 2)) + 0.62 * Math.exp(-(((p - 0.29) / 0.075) ** 2));
});
const beatAt = (s: number) => BEAT[Math.floor((s / BEAT_S - Math.floor(s / BEAT_S)) * 512) & 511];
/** From blood that has stood to blood that is new */
const HEAT = [[0, 40, 3, 5], [0.3, 116, 8, 8], [0.62, 206, 26, 12], [0.85, 244, 84, 30], [1, 255, 176, 96]];
const RAMP = Array.from({ length: 256 }, (_, i) => {
  const h = i / 255;
  const k = Math.max(1, HEAT.findIndex((s) => s[0] >= h));
  const [a, b] = [HEAT[k - 1], HEAT[k]];
  const t = (h - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((c) => a[c] + (b[c] - a[c]) * t);
});

const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};

interface Cuts { w: number; h: number; at: Uint32Array; cover: Float32Array; shade: Float32Array; far: Float32Array; phase: Float32Array; pace: Float32Array }
const known = new Map<string, Promise<Cuts>>();

const pixels = async (name: string) => {
  const img = new Image();
  img.src = duelArt(name);
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
};

/** What glows, how strongly, and how far the blood has to run to it: along the cuts quickly, over the iron hardly at all */
const readCuts = async (dark: string, lit: string, from: [number, number]): Promise<Cuts> => {
  const [a, b] = await Promise.all([pixels(dark), pixels(lit)]);
  const { width: w, height: h } = a;
  const glow = new Float32Array(w * h);
  for (let i = 0; i < glow.length; i++) {
    const p = i * 4;
    const more = b.data[p] - a.data[p] + 0.8 * Math.max(0, a.data[p + 2] - b.data[p + 2]);
    glow[i] = Math.min(1, Math.max(0, (more - 14) / 74)) * (b.data[p + 3] / 255);
  }
  const gw = w >> 1;
  const gh = h >> 1;
  const cost = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    const p = y * 2 * w + x * 2;
    const g = Math.max(glow[p], glow[p + 1], glow[p + w], glow[p + w + 1]);
    cost[y * gw + x] = 2 + Math.round((1 - g) * 11 + 4 * noise(x / 9, y / 9));
  }
  const way = new Int32Array(gw * gh).fill(1e9);
  const start = Math.round(from[1] * gh) * gw + Math.round(from[0] * gw);
  const rings: number[][] = [[start]];
  way[start] = 0;
  for (let d = 0; d < rings.length; d++) {
    for (const p of rings[d] ?? []) {
      if (way[p] !== d) continue;
      const x = p % gw;
      for (const q of [x > 0 ? p - 1 : -1, x < gw - 1 ? p + 1 : -1, p - gw, p + gw]) {
        if (q < 0 || q >= way.length) continue;
        const next = d + cost[q];
        if (next < way[q]) { way[q] = next; (rings[next] ??= []).push(q); }
      }
    }
    rings[d] = [];
  }
  const at: number[] = [];
  for (let i = 0; i < glow.length; i++) if (glow[i] > 0.04) at.push(i);
  const far = Float32Array.from(at, (i) => way[Math.min(gh - 1, Math.floor(i / w) >> 1) * gw + Math.min(gw - 1, (i % w) >> 1)]);
  const last = Float32Array.from(far).sort()[Math.floor(far.length * 0.98)] || 1;
  return {
    w, h, at: Uint32Array.from(at),
    cover: Float32Array.from(at, (i) => glow[i]),
    shade: Float32Array.from(at, (i) => 0.5 + 0.55 * (b.data[i * 4] / 255)),
    far: far.map((d) => Math.min(1, d / last)),
    phase: Float32Array.from(at, (i) => 3.2 * noise((i % w) / 34 + 7, Math.floor(i / w) / 30)),
    pace: Float32Array.from(at, (i) => 0.13 + 0.3 * noise((i % w) / 60 + 31, Math.floor(i / w) / 60 + 5)),
  };
};

interface Props {
  dark: string;
  lit: string;
  /** Where the blood comes in, as parts of the picture */
  from: [number, number];
  /** How far it runs: 0 none, 1 all of it */
  reach: number;
  /** Seconds before it sets out, and how long it takes when nothing holds it */
  wait?: number;
  runs?: number;
  /** The least it glows once it has stood: words have to stay legible */
  least?: number;
  /** Its strength from 0 to about 1, as it changes, for the light it throws on other things */
  onGlow?: (glow: number) => void;
}

export const CursedLight: React.FC<Props> = ({ dark, lit, from, reach, wait = 0, runs = 1.5, least = 0.27, onGlow }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const haloRef = useRef<HTMLCanvasElement>(null);
  const front = useRef(0);
  // Where the pictures may not be read, the lit one simply comes up
  const [isPlain, setIsPlain] = useState(false);
  const glowRef = useRef(onGlow);
  glowRef.current = onGlow;
  const [fx, fy] = from;

  useEffect(() => {
    const key = `${dark}|${lit}`;
    if (!known.has(key)) known.set(key, readCuts(dark, lit, [fx, fy]));
    const canvas = ref.current;
    const halo = haloRef.current;
    if (!canvas || !halo || (reach === 0 && front.current === 0)) return;
    let frame = 0;
    let isGone = false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    known.get(key)!.then((cuts) => {
      if (isGone) return;
      const g = canvas.getContext('2d')!;
      const hg = halo.getContext('2d')!;
      if (canvas.width !== cuts.w) {
        canvas.width = cuts.w; canvas.height = cuts.h;
        halo.width = cuts.w >> 4; halo.height = cuts.h >> 4;
      }
      const image = g.createImageData(cuts.w, cuts.h);
      const goal = reach > 0 ? reach * 1.2 : 0;
      const began = performance.now();
      let before = began;
      const paint = (s: number) => {
        const calm = least > 0.4 ? 0.5 : 1;
        const f = front.current;
        const { at, cover, shade, far, phase, pace } = cuts;
        for (let n = 0; n < at.length; n++) {
          const p = at[n] * 4;
          const age = f - far[n] * 1.04;
          if (age <= 0) { image.data[p + 3] = 0; continue; }
          const own = SINE[((phase[n] + s * pace[n]) * 1024) & 1023];
          const flicker = SINE[((phase[n] * 2.7 - s * pace[n] * 2.3) * 1024) & 1023];
          const heat = least + calm * (0.36 * own * own + 0.16 * flicker) + calm * 0.34 * beatAt(s - far[n] * 0.55) * (0.35 + 0.65 * own) + 0.75 * Math.exp(-age * 17);
          const c = RAMP[Math.max(0, Math.min(255, (heat * 255) | 0))];
          image.data[p] = c[0] * shade[n]; image.data[p + 1] = c[1] * shade[n]; image.data[p + 2] = c[2] * shade[n];
          image.data[p + 3] = 255 * cover[n] * Math.min(1, age * 22);
        }
        g.putImageData(image, 0, 0);
        hg.clearRect(0, 0, halo.width, halo.height);
        hg.drawImage(canvas, 0, 0, halo.width, halo.height);
        const full = Math.min(1, f / 1.1);
        glowRef.current?.(full * (0.5 + 0.38 * beatAt(s - 0.4) + 0.1 * Math.sin(s * 1.7) + 0.08 * Math.sin(s * 4.3 + 1)));
      };
      if (still) { front.current = goal; paint(0.9); return; }
      const step = (now: number) => {
        frame = requestAnimationFrame(step);
        const settled = front.current === goal;
        if (now - before < (settled && document.documentElement.hasAttribute('data-lite') ? 80 : 30)) return;
        const dt = Math.min(0.1, (now - before) / 1000);
        before = now;
        const s = now / 1000;
        if (front.current < goal && now - began > wait * 1000) {
          // It comes in surges, one to a beat of a heart that has just quickened
          const surge = 0.45 + 1.5 * beatAt(((now - began) / 1000 - wait) * 3.2);
          front.current = Math.min(goal, front.current + (dt / runs) * surge * 1.2);
        } else if (front.current > goal) front.current = Math.max(goal, front.current - dt * 1.9);
        paint(s);
        if (front.current === 0 && goal === 0) cancelAnimationFrame(frame);
      };
      frame = requestAnimationFrame(step);
    }).catch(() => { if (!isGone) { setIsPlain(true); glowRef.current?.(reach * 0.6); } });
    return () => { isGone = true; cancelAnimationFrame(frame); };
  }, [dark, lit, fx, fy, reach, wait, runs, least]);

  if (isPlain) return <img src={duelArt(lit)} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" style={{ opacity: reach, transition: `opacity ${runs}s` }} />;
  return (
    <>
      <canvas ref={ref} width={1} height={1} aria-hidden="true" className="absolute inset-0 w-full h-full" />
      <canvas ref={haloRef} width={1} height={1} aria-hidden="true" className="tbl-halo absolute inset-0 w-full h-full" />
    </>
  );
};
