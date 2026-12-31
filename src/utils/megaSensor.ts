import { isSolidDungeonTile } from '../data/dungeonLayouts';

/**
 * The facility's short-range sensor: what it hears back from the walls around the pilgrim, and nothing else.
 * It never draws a map. It keeps to line of sight, shows neither drops nor hidden bridges, and stops without a
 * word where a passage folds into another place, so it gives nothing away that could not be seen from there.
 */

interface SensorSwap {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface SensorView {
  grid: number[][];
  swaps: SensorSwap[] | undefined;
  x: number;
  y: number;
  /** Seconds, for the sweep */
  t: number;
  /** Radius drawn, in canvas pixels */
  half: number;
  full: boolean;
}

const RANGE = 8;
const RANGE_FULL = 12;
const SWEEP_HZ = 0.35;

/** What an echo sounds like: consoles and doors ring in their own colour */
function echoColor(cell: number): string {
  if (cell === 6) return '45, 212, 191';
  if (cell === 9 || cell === 13 || cell === 14) return '248, 113, 113';
  if (cell === 10 || cell === 11) return '251, 191, 36';
  if (cell === 4) return '226, 232, 240';
  return '148, 190, 220';
}

export function drawMegaSensor(ctx: CanvasRenderingContext2D, cx: number, cy: number, v: SensorView): void {
  const { grid, swaps, x, y, t, half, full } = v;
  const range = full ? RANGE_FULL : RANGE;
  const px = half / range;
  const rays = full ? 420 : 200;
  const dot = full ? 3 : 2;
  const sweep = ((t * SWEEP_HZ) % 1) * range;
  const h = grid.length;
  const w = grid[0]?.length ?? 0;

  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let mx = Math.floor(x);
    let my = Math.floor(y);
    const sx = dx < 0 ? -1 : 1;
    const sy = dy < 0 ? -1 : 1;
    const ax = Math.abs(1 / (dx || 1e-6));
    const ay = Math.abs(1 / (dy || 1e-6));
    let tx = (dx < 0 ? x - mx : mx + 1 - x) * ax;
    let ty = (dy < 0 ? y - my : my + 1 - y) * ay;
    for (;;) {
      const d = Math.min(tx, ty);
      if (d > range) break;
      if (tx < ty) {
        tx += ax;
        mx += sx;
      } else {
        ty += ay;
        my += sy;
      }
      if (mx < 0 || my < 0 || mx >= w || my >= h) break;
      if (isSolidDungeonTile(grid[my][mx])) {
        // Brightest just after the pulse has gone by, then it dies away
        const age = (sweep - d + range) % range;
        const alpha = (0.4 + 0.6 * (1 - age / range) ** 2) * (1 - (d / range) * 0.35);
        ctx.fillStyle = `rgba(${echoColor(grid[my][mx])}, ${alpha.toFixed(2)})`;
        ctx.fillRect(Math.floor(cx + dx * d * px), Math.floor(cy + dy * d * px), dot, dot);
        break;
      }
      if (swaps?.some((s) => mx >= Math.min(s.x0, s.x1) && mx <= Math.max(s.x0, s.x1) && my >= Math.min(s.y0, s.y1) && my <= Math.max(s.y0, s.y1))) break;
    }
  }

  // The pulse itself
  ctx.strokeStyle = `rgba(148, 163, 184, ${(0.3 * (1 - sweep / range)).toFixed(2)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, sweep * px, 0, Math.PI * 2);
  ctx.stroke();
}
