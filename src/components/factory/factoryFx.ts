import type { Move, Weather } from '../../utils/factory/factoryMoves';
import type { TypeId } from '../../utils/factory/factoryTypes';
import { TYPE_LOOK } from '../../utils/factory/factoryTypes';
import { ART_H, ART_W, HORIZON, SPOT } from './factoryArena';

/** Battle Factory: what moves look like. Every bit is a whole art pixel, on one canvas over the creatures. Looks only. */
interface Bit { x: number; y: number; vx: number; vy: number; g: number; life: number; age: number; wait: number; size: number; tone: string; end: string; shape: 'dot' | 'line' | 'leaf' | 'ring' | 'star' | 'slash' | 'bubble' | 'rock' | 'bolt'; to?: { x: number; y: number }; from?: { x: number; y: number }; wob?: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

const TONES: Record<TypeId, string[]> = {
  Normal: ['#fff8e0', '#e6dfc6', '#b9b08f'], Fire: ['#fff0a0', '#ffb040', '#f0602a', '#a8321e'], Water: ['#e4fbff', '#8fd0ff', '#4a90e0', '#2c5fb0'], Electric: ['#ffffff', '#fff3a0', '#ffd83a'],
  Grass: ['#dcf7a0', '#8fd860', '#4f9a3c'], Ice: ['#ffffff', '#d6f6ff', '#93d8ec'], Fighting: ['#fff1d0', '#f0a070', '#c84a34'], Poison: ['#f0b8ff', '#c070d8', '#7d3a9c'],
  Ground: ['#f4dca0', '#c99a58', '#8a6236'], Flying: ['#ffffff', '#dce8ff', '#a9bdf0'], Psychic: ['#ffd8f0', '#ff8cc4', '#d85090'], Bug: ['#f0ff9a', '#b8d040', '#7a8f22'],
  Rock: ['#e6d3a4', '#b39a62', '#77633c'], Ghost: ['#d9c8ff', '#8f70d0', '#4a3580'], Dragon: ['#d6c4ff', '#8a70ff', '#ff7a5a'], Dark: ['#c9b8b0', '#6a5552', '#2c2024'], Steel: ['#ffffff', '#c8d4dc', '#8595a3'],
};
const SHAPE: Record<TypeId, Bit['shape']> = {
  Normal: 'star', Fire: 'dot', Water: 'bubble', Electric: 'bolt', Grass: 'leaf', Ice: 'star', Fighting: 'star', Poison: 'bubble', Ground: 'rock', Flying: 'slash', Psychic: 'ring', Bug: 'dot',
  Rock: 'rock', Ghost: 'ring', Dragon: 'dot', Dark: 'slash', Steel: 'star',
};

export class FactoryFx {
  private bits: Bit[] = [];
  private flash = { tone: '', t: 0 };
  weather: Weather | null = null;
  private time = 0;

  get busy() { return this.bits.length > 0 || this.flash.t > 0 || this.weather !== null; }

  private add(b: Partial<Bit> & { x: number; y: number }) {
    if (this.bits.length < 700) this.bits.push({ vx: 0, vy: 0, g: 0, life: 24, age: 0, wait: 0, size: 2, tone: '#fff', end: '#fff', shape: 'dot', ...b });
  }
  private burst(x: number, y: number, type: TypeId, n: number, speed = 3, wait = 0) {
    const t = TONES[type];
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(0.4, speed);
      this.add({ x: x + rnd(-10, 10), y: y + rnd(-10, 10), vx: Math.cos(a) * v, vy: Math.sin(a) * v - (type === 'Fire' ? 0.9 : 0.2), g: type === 'Rock' || type === 'Ground' || type === 'Water' ? 0.14 : type === 'Fire' ? -0.04 : 0.02, life: rnd(14, 30), wait: wait + rnd(0, 4), size: pick([2, 2, 3, 4]), tone: pick(t), end: t[t.length - 1], shape: SHAPE[type] === 'slash' || SHAPE[type] === 'bolt' || SHAPE[type] === 'ring' ? 'dot' : SHAPE[type] });
    }
  }
  private slashes(x: number, y: number, type: TypeId, n: number, wait: number) {
    for (let i = 0; i < n; i++) this.add({ x: x - 24 + i * 15, y: y - 32, vx: 0, vy: 0, life: 13, wait: wait + i * 2, size: 60, tone: TONES[type][0], end: TONES[type][1], shape: 'slash' });
  }

  /** `from` is the side acting. Frames at 60 a second; the blow lands at about frame 20. */
  move(m: Move, from: 0 | 1, type: TypeId, self: boolean) {
    const a = { x: SPOT[from].x + (from ? -30 : 34), y: SPOT[from].y - 52 };
    const to = SPOT[from ? 0 : 1];
    const b = { x: to.x, y: to.y - 46 };
    const t = TONES[type];
    if (m.weather) { this.flash = { tone: TYPE_LOOK[type].glow, t: 14 }; return; }
    if (m.cat === 'X') {
      const at = self ? { x: SPOT[from].x, y: SPOT[from].y - 40 } : b;
      for (let i = 0; i < 4; i++) this.add({ ...at, life: 24, wait: i * 5, size: self ? 14 : 58, wob: self ? 2 : -2, tone: t[i % t.length], end: t[t.length - 1], shape: 'ring' });
      for (let i = 0; i < 22; i++) this.add({ x: at.x + rnd(-44, 44), y: SPOT[self ? from : from ? 0 : 1].y - rnd(0, 18), vy: rnd(-1.9, -0.7), life: rnd(20, 36), wait: rnd(0, 16), size: 2, tone: pick(t), end: t[t.length - 1], shape: SHAPE[type] === 'leaf' || SHAPE[type] === 'bubble' ? SHAPE[type] : 'dot' });
      return;
    }
    if (m.id === 'earthquake' || m.id === 'explosion' || m.selfKO) {
      if (m.selfKO) this.flash = { tone: '#fff4d0', t: 20 };
      for (let i = 0; i < 90; i++) this.add({ x: rnd(20, ART_W - 20), y: rnd(HORIZON + 24, 262), vy: rnd(-4.2, -1.4), vx: rnd(-0.7, 0.7), g: 0.2, life: rnd(22, 40), wait: rnd(0, 18), size: pick([3, 4, 6, 8]), tone: pick(t), end: t[t.length - 1], shape: 'rock' });
      return;
    }
    if (type === 'Rock' || m.id === 'rockslide') {
      for (let i = 0; i < 13; i++) { const x = b.x + rnd(-52, 52); this.add({ x, y: -20 - i * 9, vy: 7.5, g: 0.22, life: 24, wait: i * 0.8, size: pick([8, 11, 14]), tone: pick(t), end: t[2], shape: 'rock' }); }
      this.burst(b.x, b.y + 26, type, 30, 3.4, 20);
      return;
    }
    if (type === 'Electric' && !m.contact) {
      for (let i = 0; i < 5; i++) this.add({ x: b.x + rnd(-20, 20), y: b.y + 40, from: { x: b.x + rnd(-60, 60), y: -10 }, life: 7, wait: 8 + i * 4, size: 3, tone: t[i % 2], end: t[2], shape: 'bolt' });
      this.flash = { tone: '#fffbe0', t: 8 };
      this.burst(b.x, b.y, type, 26, 3.6, 18);
      return;
    }
    if (m.contact) {
      if (type === 'Flying' || type === 'Dark' || type === 'Dragon' || type === 'Bug' || type === 'Ghost' || type === 'Grass') this.slashes(b.x, b.y, type, 3, 16);
      else this.add({ ...b, life: 12, wait: 18, size: 34, tone: '#ffffff', end: t[1], shape: 'star' });
      this.burst(b.x, b.y, type, 34, 3.6, 18);
      return;
    }
    // Everything else crosses the room as a stream of what it is made of
    const n = m.bp >= 100 ? 90 : 52;
    for (let i = 0; i < n; i++) {
      const wait = (i / n) * 16;
      const life = 18;
      this.add({ x: a.x, y: a.y, from: { ...a, y: a.y + rnd(-4, 4) }, to: { x: b.x + rnd(-14, 14), y: b.y + rnd(-14, 14) }, life, wait, wob: rnd(-1, 1) * (m.bp >= 100 ? 16 : 9), size: pick(m.bp >= 100 ? [3, 4, 6, 7] : [2, 3, 4]), tone: pick(t), end: t[Math.min(2, t.length - 1)], shape: SHAPE[type] === 'slash' ? 'slash' : SHAPE[type] });
    }
    this.burst(b.x, b.y, type, m.bp >= 100 ? 56 : 32, m.bp >= 100 ? 4.4 : 3.2, 20);
    if (m.bp >= 110) this.flash = { tone: TYPE_LOOK[type].glow, t: 10 };
  }
  aura(side: 0 | 1, tone: string, up: boolean) {
    const s = SPOT[side];
    for (let i = 0; i < 26; i++) this.add({ x: s.x + rnd(-48, 48), y: up ? s.y - rnd(0, 26) : s.y - rnd(60, 96), vy: up ? rnd(-2.4, -1) : rnd(1, 2.2), life: rnd(16, 30), wait: rnd(0, 10), size: 2, tone, end: tone, shape: 'line' });
  }
  dust(side: 0 | 1) {
    const s = SPOT[side];
    for (let i = 0; i < 30; i++) { const d = pick([-1, 1]); this.add({ x: s.x + d * rnd(10, 60), y: s.y - rnd(-4, 6), vx: d * rnd(0.4, 2), vy: rnd(-0.9, 0), life: rnd(14, 30), size: pick([3, 4, 6]), tone: '#f3e6c8', end: '#cbb994', shape: 'dot' }); }
  }
  clear() { this.bits = []; this.flash.t = 0; }

  /** One sixtieth of a second */
  private step() {
    this.time++;
    if (this.flash.t > 0) this.flash.t--;
    this.bits = this.bits.filter(b => {
      if (b.wait > 0) { b.wait--; return true; }
      b.age++;
      const f = b.age / b.life;
      if (f >= 1) return false;
      if (b.to && b.from) {
        const e = f * f * 0.5 + f * 0.5;
        b.x = b.from.x + (b.to.x - b.from.x) * e;
        b.y = b.from.y + (b.to.y - b.from.y) * e - Math.sin(f * Math.PI) * 14 + Math.sin(f * 7) * (b.wob ?? 0);
      } else { b.vy += b.g; b.x += b.vx; b.y += b.vy; }
      return true;
    });
  }

  /** `ms` since the last picture, so a slow machine sees fewer frames of the same length */
  draw(c: CanvasRenderingContext2D, ms: number, still: boolean) {
    for (let n = Math.max(1, Math.min(90, Math.round(ms / 16.7))); n > 0; n--) this.step();
    c.clearRect(0, 0, ART_W, ART_H);
    if (this.weather) this.drawWeather(c, still ? 0 : this.time);
    if (this.flash.t > 0) {
      c.globalAlpha = Math.min(0.55, this.flash.t / 18);
      c.fillStyle = this.flash.tone;
      c.fillRect(0, 0, ART_W, ART_H);
      c.globalAlpha = 1;
    }
    for (const b of this.bits) if (b.wait <= 0 && b.age > 0) this.drawBit(c, b, b.age / b.life);
  }

  private drawBit(c: CanvasRenderingContext2D, b: Bit, f: number) {
    const x = Math.round(b.x), y = Math.round(b.y);
    const s = Math.max(1, Math.round(b.size * (b.shape === 'rock' ? 1 : 1 - f * 0.6)));
    c.fillStyle = f > 0.6 ? b.end : b.tone;
    switch (b.shape) {
      case 'dot': c.fillRect(x - (s >> 1), y - (s >> 1), s, s); break;
      case 'line': c.fillRect(x, y, 2, 8); break;
      case 'leaf': c.fillRect(x - s, y, s * 2, 2); c.fillRect(x - (s >> 1), y - 1, s, 4); c.fillStyle = '#3c7a34'; c.fillRect(x, y, 1, 2); break;
      case 'bubble': c.fillRect(x - s + 1, y - s, s * 2 - 2, s * 2); c.fillRect(x - s, y - s + 1, s * 2, s * 2 - 2); c.fillStyle = '#ffffffcc'; c.fillRect(x - (s >> 1), y - (s >> 1), Math.max(1, s >> 1), Math.max(1, s >> 1)); break;
      case 'rock': c.fillRect(x - (s >> 1), y - (s >> 1) + 1, s, s - 2); c.fillRect(x - (s >> 1) + 1, y - (s >> 1), Math.max(1, s - 2), s); c.fillStyle = '#ffffff44'; c.fillRect(x - (s >> 1) + 1, y - (s >> 1), Math.max(1, s >> 1), Math.max(1, s >> 2)); break;
      case 'star': {
        const r = Math.max(1, Math.round(b.size * Math.sin(Math.PI * Math.min(1, f * 1.3 + 0.2))));
        for (let i = 0; i <= r; i++) { const w = Math.max(1, Math.round((r - i) * 0.24)); c.fillRect(x - w, y - i, w * 2, 1); c.fillRect(x - w, y + i, w * 2, 1); c.fillRect(x - i, y - w, 1, w * 2); c.fillRect(x + i, y - w, 1, w * 2); }
        break;
      }
      case 'ring': {
        const r = Math.max(2, b.wob ? b.size + f * 26 * b.wob : b.size * 1.6);
        const n = Math.round(r * 3.4);
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.62), 2, 2); }
        break;
      }
      case 'slash': {
        const len = b.size > 20 ? b.size : b.size * 3;
        const head = Math.min(1, f * 2.2), tail = Math.max(0, f * 2.2 - 1);
        for (let i = Math.floor(len * tail); i < len * head; i++) { const w = Math.max(1, Math.round(Math.sin((i / len) * Math.PI) * (len > 30 ? 5 : 2))); c.fillRect(x + Math.round(i * 0.62), y + i, w, 1); }
        break;
      }
      case 'bolt': {
        const from = b.from ?? { x: x - 8, y: y - 10 };
        let px = from.x, py = from.y;
        for (let i = 1; i <= 9; i++) {
          const nx = from.x + (b.x - from.x) * (i / 9) + (i < 9 ? rnd(-9, 9) : 0), ny = from.y + (b.y - from.y) * (i / 9);
          const n = Math.max(Math.abs(nx - px), Math.abs(ny - py), 1);
          for (let k = 0; k <= n; k++) c.fillRect(Math.round(px + ((nx - px) * k) / n), Math.round(py + ((ny - py) * k) / n), b.size, 2);
          px = nx; py = ny;
        }
      }
    }
  }

  private drawWeather(c: CanvasRenderingContext2D, t: number) {
    const tint = { rain: ['#16324e', 0.2], sun: ['#ffcf6a', 0.16], sand: ['#c79a55', 0.26], hail: ['#cfe8f6', 0.14] } as const;
    const [tone, a] = tint[this.weather!];
    c.globalAlpha = a;
    c.fillStyle = tone;
    c.fillRect(0, 0, ART_W, ART_H);
    c.globalAlpha = 1;
    const n = this.weather === 'sun' ? 5 : 90;
    for (let i = 0; i < n; i++) {
      const sx = (i * 137) % ART_W, sy = (i * 89) % 270;
      if (this.weather === 'rain') { c.fillStyle = i % 3 ? '#8fc4e6' : '#d8f2ff'; const y = (sy + t * 9) % 270, x = (sx + ART_W - ((t * 2) % ART_W)) % ART_W; c.fillRect(x, y, 1, 5); c.fillRect(x - 1, y + 5, 1, 5); }
      else if (this.weather === 'hail') { c.fillStyle = '#ffffff'; c.fillRect((sx + t * (1 + (i % 2))) % ART_W, (sy + t * (2 + (i % 3))) % 270, 1 + (i % 3), 1 + (i % 3)); }
      else if (this.weather === 'sand') { c.fillStyle = i % 2 ? '#f0d49a' : '#b58646'; c.fillRect((sx + t * (6 + (i % 5))) % ART_W, sy + Math.round(Math.sin((t + i * 9) / 14) * 4), 5 + (i % 9), 1); }
      else { c.globalAlpha = 0.1; c.fillStyle = '#fff2b0'; for (let y = 0; y < 268; y++) c.fillRect(i * 150 - 60 + Math.round(y * 0.5) + Math.round(Math.sin((t + i * 40) / 60) * 5), y, 44, 1); c.globalAlpha = 1; }
    }
  }
}
