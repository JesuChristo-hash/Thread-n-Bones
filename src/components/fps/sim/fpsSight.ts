import type { FpsGame } from '../fpsGame';

/** Is there a clear line between two points of the grid? */
export function canSeeAcross(game: FpsGame, x0: number, y0: number, x1: number, y1: number, grid: number[][]) {
  const { layoutRef } = game;

  const mw = grid[0]?.length || 32;
  const mh = grid.length || 32;
  const wrap = Boolean(layoutRef.current.wrapAround);
  let dx = x1 - x0;
  let dy = y1 - y0;
  if (wrap) {
    if (dx > mw * 0.5) dx -= mw;
    else if (dx < -mw * 0.5) dx += mw;
    if (dy > mh * 0.5) dy -= mh;
    else if (dy < -mh * 0.5) dy += mh;
  }
  const dist = Math.hypot(dx, dy);
  if (dist < 0.2) return true;
  const steps = Math.ceil(dist * 5);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    let gx = Math.floor(x0 + dx * t);
    let gy = Math.floor(y0 + dy * t);
    if (wrap) {
      gx = ((gx % mw) + mw) % mw;
      gy = ((gy % mh) + mh) % mh;
    } else if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) {
      return false;
    }
    const tile = grid[gy]?.[gx] ?? 1;
    if (tile === 1 || tile === 2 || tile === 6 || tile === 8 || tile === 9 || tile === 10) return false;
  }
  return true;
}
