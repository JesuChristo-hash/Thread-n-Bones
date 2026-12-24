/** Crisp timber jambs & swung-open leaf nub for open doorways, scaled cleanly to tileW x tileH. */
export function drawOpenDoorwayOnCanvas(
  ctx: Ctx,
  tiles: readonly LocalTileLike[],
  x: number,
  y: number,
  cols: number,
  rows: number,
  px: number,
  py: number,
  tileW: number,
  tileH: number,
  isVisible: boolean
): void {
  const wallMask = computeCardinalMask(tiles, x, y, cols, rows, isStructuralWallForDoor);
  const vertical = (wallMask & (DIR_N | DIR_S)) !== 0 && (wallMask & (DIR_E | DIR_W)) === 0;
  const sx = tileW / LOCAL_TILE_W;
  const sy = tileH / LOCAL_TILE_H;
  const rect = (color: string, rx: number, ry: number, rw: number, rh: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(px + rx * sx),
      Math.round(py + ry * sy),
      Math.max(1, Math.round(rw * sx)),
      Math.max(1, Math.round(rh * sy))
    );
  };

  const ink = LOCAL_INK_COLOR;
  const jamb = c('#7c4519', isVisible);
  const hi = c('#dfd3b8', isVisible);

  if (vertical) {
    rect(ink, 6, 0, 10, 3);
    rect(jamb, 7, 0, 8, 2);
    rect(ink, 6, LOCAL_TILE_H - 3, 10, 3);
    rect(jamb, 7, LOCAL_TILE_H - 2, 8, 2);
    rect(ink, 6, 2, 5, 6);
    rect(jamb, 7, 2, 3, 5);
    rect(hi, 7, 2, 1, 5);
  } else {
    rect(ink, 0, 4, 3, LOCAL_TILE_H - 8);
    rect(jamb, 0, 5, 2, LOCAL_TILE_H - 10);
    rect(ink, LOCAL_TILE_W - 3, 4, 3, LOCAL_TILE_H - 8);
    rect(jamb, LOCAL_TILE_W - 2, 5, 2, LOCAL_TILE_H - 10);
    rect(ink, 2, 4, 6, 4);
    rect(jamb, 2, 5, 5, 2);
    rect(hi, 2, 5, 5, 1);
  }
}