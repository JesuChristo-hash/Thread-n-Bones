// ============================================================================
// Caverns of Tob — Line of fire (Phase 16)
// Pure grid tracing shared by every shot in the game, whoever fires it.
// ============================================================================

import type { GridPoint } from './tobPathfinding';

export type ShotStop = 'wall' | 'body';

export interface ShotTrace {
  /** Tiles crossed after the shooter's own, ending on the target or on whatever stopped the shot. */
  path: GridPoint[];
  stop: ShotStop | null;
}

/** Bresenham tiles from just after (x0,y0) up to and including (x1,y1). */
export function linePoints(x0: number, y0: number, x1: number, y1: number): GridPoint[] {
  const pts: GridPoint[] = [];
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  while (x !== x1 || y !== y1) {
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
    pts.push({ x, y });
  }
  return pts;
}

/**
 * Traces a shot, asking `stopAt` about every tile strictly between shooter and target.
 * A Bresenham line drawn from A to B can differ from the one drawn from B to A, so both are tried and the
 * better one wins: if A has a clear shot at B, then B always has one at A.
 */
export function traceShot(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stopAt: (x: number, y: number) => ShotStop | null
): ShotTrace {
  const run = (pts: GridPoint[]): ShotTrace => {
    for (let i = 0; i < pts.length - 1; i++) {
      const stop = stopAt(pts[i].x, pts[i].y);
      if (stop) return { path: pts.slice(0, i + 1), stop };
    }
    return { path: pts, stop: null };
  };
  const there = run(linePoints(x0, y0, x1, y1));
  if (!there.stop) return there;
  const backwards = linePoints(x1, y1, x0, y0).slice(0, -1).reverse();
  const back = run([...backwards, { x: x1, y: y1 }]);
  if (!back.stop) return back;
  return there.stop === 'wall' && back.stop === 'body' ? back : there;
}
