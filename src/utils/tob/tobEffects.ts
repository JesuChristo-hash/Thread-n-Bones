// ============================================================================
// Caverns of Tob — Map effects (Phase 16)
// Cosmetic motion over the local map: shot trails, hit flashes, rising text, flickering fire and water.
// Reads finished state only. Never touches the simulation or its RNG; variety comes from tile hashes.
// ============================================================================

export type ShotStyle = 'bolt' | 'beam' | 'lob';

export interface TobShot {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  style: ShotStyle;
  color: string;
}

export interface TobPopup {
  x: number;
  y: number;
  text: string;
  color: string;
}

export type TobEffect =
  | { kind: 'text'; x: number; y: number; text: string; color: string; slot: number; born: number; life: number }
  | { kind: 'flash'; x: number; y: number; color: string; born: number; life: number }
  | { kind: 'shot'; shot: TobShot; born: number; life: number };

export interface EffectGrid {
  tileW: number;
  tileH: number;
  /** The view's size in tiles (Phase 24A: the camera's, not the map's). */
  cols: number;
  rows: number;
  /** Map tile at the view's top-left corner; text is kept inside the view. Defaults to 0. */
  viewX?: number;
  viewY?: number;
  isVisible: (x: number, y: number) => boolean;
}

const TEXT_LIFE = 1100;
const FLASH_LIFE = 220;
const TEXT_STEP = 12;
const MAX_EFFECTS = 80;

export function shotLife(shot: TobShot): number {
  const tiles = Math.max(Math.abs(shot.x1 - shot.x0), Math.abs(shot.y1 - shot.y0));
  if (shot.style === 'beam') return 220;
  if (shot.style === 'lob') return Math.min(420, 140 + tiles * 32);
  return Math.min(260, 70 + tiles * 24);
}

/** Lowest line above (x,y) that no text alive at `born` is using, so messages stack instead of overprinting. */
function freeSlot(effects: TobEffect[], x: number, y: number, born: number): number {
  const used = new Set<number>();
  for (const e of effects) {
    if (e.kind === 'text' && e.x === x && e.y === y && e.born + e.life > born) used.add(e.slot);
  }
  let slot = 0;
  while (used.has(slot)) slot++;
  return slot;
}

/** Adds one action's popups and shots to those still playing. Text and flashes wait for the shot that caused them. */
export function addEffects(live: TobEffect[], popups: TobPopup[], shots: TobShot[], now: number): TobEffect[] {
  const out = live.filter((e) => e.born + e.life > now);
  const landings: Array<{ x: number; y: number; reach: number; at: number }> = [];
  shots.forEach((shot, i) => {
    const born = now + Math.min(440, i * 110);
    const life = shotLife(shot);
    out.push({ kind: 'shot', shot, born, life });
    landings.push({ x: shot.x1, y: shot.y1, reach: shot.style === 'lob' ? 1 : 0, at: born + (shot.style === 'beam' ? 40 : life) });
  });
  for (const pop of popups) {
    const landing = landings.find((l) => Math.abs(l.x - pop.x) <= l.reach && Math.abs(l.y - pop.y) <= l.reach);
    const born = landing?.at ?? now;
    out.push({ kind: 'text', ...pop, slot: freeSlot(out, pop.x, pop.y, born), born, life: TEXT_LIFE });
    if (/^-\d/.test(pop.text)) out.push({ kind: 'flash', x: pop.x, y: pop.y, color: pop.color, born, life: FLASH_LIFE });
  }
  return out.slice(-MAX_EFFECTS);
}

/** Clamps a floating popup's center X inside [viewLeft + pad, viewLeft + viewWidth - pad]. */
export function clampPopupX(
  rawCenterX: number,
  textWidth: number,
  viewLeft: number,
  viewWidth: number,
  pad = 4
): number {
  const half = Math.min(viewWidth / 2, textWidth / 2 + pad);
  return Math.max(viewLeft + half, Math.min(viewLeft + viewWidth - half, rawCenterX));
}

export function drawPopupText(
  ctx: CanvasRenderingContext2D,
  grid: EffectGrid,
  pop: TobPopup,
  slot: number,
  rise: number,
  alpha: number
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 12px "DejaVu Sans Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Keep the whole message in view, even for creatures against its edge.
  const textWidth = ctx.measureText(pop.text).width;
  const left = (grid.viewX ?? 0) * grid.tileW;
  const top = (grid.viewY ?? 0) * grid.tileH;
  const viewW = grid.cols * grid.tileW;
  const viewH = grid.rows * grid.tileH;
  const cx = clampPopupX(pop.x * grid.tileW + grid.tileW / 2, textWidth, left, viewW, 4);
  const cy = Math.max(top + 10, Math.min(top + viewH - 10, pop.y * grid.tileH - 2 - slot * TEXT_STEP - rise));
  ctx.fillStyle = '#000000';
  ctx.fillText(pop.text, cx + 1, cy + 1);
  ctx.fillStyle = pop.color;
  ctx.fillText(pop.text, cx, cy);
  ctx.restore();
}

function drawShot(ctx: CanvasRenderingContext2D, grid: EffectGrid, shot: TobShot, t: number): void {
  const center = (x: number, y: number) => ({ x: (x + 0.5) * grid.tileW, y: (y + 0.5) * grid.tileH });
  const a = center(shot.x0, shot.y0);
  const b = center(shot.x1, shot.y1);
  // Never draw where the pilgrim cannot see: a bolt out of the dark appears as it enters the light.
  const seen = (f: number) =>
    grid.isVisible(
      Math.floor((a.x + (b.x - a.x) * f) / grid.tileW),
      Math.floor((a.y + (b.y - a.y) * f) / grid.tileH)
    );
  ctx.save();
  ctx.strokeStyle = shot.color;
  ctx.fillStyle = shot.color;
  if (shot.style === 'beam') {
    ctx.globalAlpha = 1 - t;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (shot.style === 'lob') {
    if (seen(t)) {
      const arc = Math.sin(Math.PI * t) * grid.tileH * 0.9;
      ctx.fillRect(Math.round(a.x + (b.x - a.x) * t) - 2, Math.round(a.y + (b.y - a.y) * t - arc) - 2, 5, 5);
    }
  } else {
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const tail = Math.max(0, t - (grid.tileW * 0.9) / len);
    if (seen(t)) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(a.x + (b.x - a.x) * tail, a.y + (b.y - a.y) * tail);
      ctx.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(a.x + (b.x - a.x) * t) - 1, Math.round(a.y + (b.y - a.y) * t) - 1, 3, 3);
    }
  }
  ctx.restore();
}

function drawFlash(ctx: CanvasRenderingContext2D, grid: EffectGrid, x: number, y: number, color: string, t: number): void {
  const px = x * grid.tileW;
  const py = y * grid.tileH;
  ctx.save();
  ctx.globalAlpha = 0.5 * (1 - t);
  ctx.fillStyle = color;
  ctx.fillRect(px + 1, py + 1, grid.tileW - 2, grid.tileH - 2);
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = '#ffffff';
  // Four sparks thrown to the corners.
  const r = 4 + t * 10;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    ctx.fillRect(Math.round(px + grid.tileW / 2 + sx * r) - 1, Math.round(py + grid.tileH / 2 + sy * r) - 1, 2, 2);
  }
  ctx.restore();
}

export function drawEffects(ctx: CanvasRenderingContext2D, grid: EffectGrid, effects: TobEffect[], now: number): void {
  for (const e of effects) {
    const t = (now - e.born) / e.life;
    if (t < 0 || t >= 1) continue;
    if (e.kind === 'shot') drawShot(ctx, grid, e.shot, t);
    else if (e.kind === 'flash') drawFlash(ctx, grid, e.x, e.y, e.color, t);
  }
  for (const e of effects) {
    if (e.kind !== 'text') continue;
    const t = (now - e.born) / e.life;
    if (t < 0 || t >= 1) continue;
    const up = Math.min(1, (t * e.life) / 260);
    drawPopupText(ctx, grid, e, e.slot, 10 * (1 - (1 - up) * (1 - up)), t < 0.65 ? 1 : (1 - t) / 0.35);
  }
}

export interface AmbientTile {
  x: number;
  y: number;
  kind: 'fire' | 'water' | 'brackish' | 'lava';
}

function hash3(x: number, y: number, n: number): number {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 211, 668265263) ^ Math.imul(n + 307, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Milliseconds between ambient repaints; slow on purpose, like a tile blinking between two frames. */
export const AMBIENT_FRAME_MS = 150;

export function drawAmbient(ctx: CanvasRenderingContext2D, grid: EffectGrid, tiles: AmbientTile[], now: number): void {
  const beat = Math.floor(now / AMBIENT_FRAME_MS);
  ctx.save();
  for (const { x, y, kind } of tiles) {
    const px = x * grid.tileW;
    const py = y * grid.tileH;
    if (kind === 'water' || kind === 'brackish') {
      // About one tile in eight glints, each for three beats, never all together.
      const glint = Math.floor(beat / 3 + hash3(x, y, 0) * 8);
      if (hash3(x, y, glint) > 0.125) continue;
      ctx.fillStyle = kind === 'water' ? 'rgba(224, 242, 254, 0.55)' : 'rgba(197, 214, 160, 0.4)';
      const gx = px + 3 + Math.floor(hash3(x, y, glint + 1) * (grid.tileW - 11));
      const gy = py + 4 + Math.floor(hash3(x, y, glint + 2) * (grid.tileH - 8));
      ctx.fillRect(gx, gy, 5, 1);
      ctx.fillRect(gx + 2, gy + 2, 3, 1);
      continue;
    }
    const tongues = kind === 'fire' ? 4 : 2;
    for (let i = 0; i < tongues; i++) {
      const h = hash3(x * 7 + i, y, beat);
      ctx.fillStyle = h > 0.66 ? '#fef08a' : h > 0.33 ? '#fb923c' : '#f97316';
      const fx = px + 3 + Math.floor(hash3(x, y * 5 + i, beat) * (grid.tileW - 8));
      const tall = kind === 'fire' ? 2 + Math.floor(h * 6) : 1;
      const fy = py + grid.tileH - 5 - Math.floor(hash3(x + i, y + i, beat) * (grid.tileH - 12));
      ctx.fillRect(fx, fy - tall, 2, tall);
    }
  }
  ctx.restore();
}
