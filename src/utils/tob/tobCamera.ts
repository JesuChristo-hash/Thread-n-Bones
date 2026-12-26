/**
 * Phase 24A: the local map's scrolling camera. Pure: it reads no state and draws nothing.
 *
 * The playfield shows `cols` x `rows` tiles of a map that can be larger. The camera's origin is a whole tile,
 * centred on its focus and clamped so the view never leaves the map; a map smaller than the view sits in the
 * middle of it, so its origin is negative. Every layer that draws on the playfield and every pointer test converts through `tileToScreen` and
 * `screenToTile`, so terrain, sprites, cursors, aim lines and effects stay on the same pixels.
 */

/**
 * Tiles the playfield shows. The canvas is stretched to fill its box (1023x601 of the 1280x720 stage), so
 * these must keep `cols * 22` by `rows * 26` close to that shape or every sprite comes out squashed.
 */
export const VIEW_COLS = 46;
export const VIEW_ROWS = 23;

export interface TobCamera {
  /** Map tile shown in the view's top-left corner. */
  x: number;
  y: number;
  /** View size in tiles. */
  cols: number;
  rows: number;
  /** Map size in tiles. */
  mapW: number;
  mapH: number;
  tileW: number;
  tileH: number;
}

/** Whole-tile origin that centres `focus` and keeps the view inside a map of `mapLen` tiles; a shorter map is centred. */
export function clampCameraAxis(focus: number, viewLen: number, mapLen: number): number {
  const max = mapLen - viewLen;
  if (max < 0) return Math.ceil(max / 2);
  return Math.max(0, Math.min(max, Math.round(focus - (viewLen - 1) / 2)));
}

export function getCamera(
  focusX: number,
  focusY: number,
  mapW: number,
  mapH: number,
  cols: number,
  rows: number,
  tileW: number,
  tileH: number
): TobCamera {
  return {
    x: clampCameraAxis(focusX, cols, mapW),
    y: clampCameraAxis(focusY, rows, mapH),
    cols,
    rows,
    mapW,
    mapH,
    tileW,
    tileH,
  };
}

/** Top-left pixel of a map tile in view pixels (unscaled). Tiles outside the view land outside [0, cols*tileW). */
export function tileToScreen(cam: TobCamera, tx: number, ty: number): { x: number; y: number } {
  return { x: (tx - cam.x) * cam.tileW, y: (ty - cam.y) * cam.tileH };
}

/** The map tile under a view pixel, or null when the pixel is outside the view or the map. */
export function screenToTile(cam: TobCamera, px: number, py: number): { x: number; y: number } | null {
  if (!(px >= 0 && py >= 0 && px < cam.cols * cam.tileW && py < cam.rows * cam.tileH)) return null;
  const x = cam.x + Math.floor(px / cam.tileW);
  const y = cam.y + Math.floor(py / cam.tileH);
  if (x < 0 || y < 0 || x >= cam.mapW || y >= cam.mapH) return null;
  return { x, y };
}

/** Whether a map tile falls inside the view. */
export function isTileInView(cam: TobCamera, tx: number, ty: number): boolean {
  return tx >= cam.x && ty >= cam.y && tx < cam.x + cam.cols && ty < cam.y + cam.rows;
}

/** Tile range to draw, inclusive, with `margin` extra tiles for art that bleeds over its neighbours. */
export function getViewBounds(cam: TobCamera, margin = 1): { x0: number; y0: number; x1: number; y1: number } {
  return {
    x0: Math.max(0, cam.x - margin),
    y0: Math.max(0, cam.y - margin),
    x1: Math.min(cam.mapW - 1, cam.x + cam.cols - 1 + margin),
    y1: Math.min(cam.mapH - 1, cam.y + cam.rows - 1 + margin),
  };
}
