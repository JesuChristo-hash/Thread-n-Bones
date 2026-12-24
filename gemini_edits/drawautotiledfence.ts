function drawAutotiledFence(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  mask: number,
  vis: boolean
): void {
  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);
  const ink = LOCAL_INK_COLOR;
  const dark = c('#4a2810', vis);
  const rail = c('#9c6b3b', vis);
  const hi = c('#dfd3b8', vis);

  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  if (mW) {
    pxRect(ctx, rail, 0, 8, 10, 1);
    pxRect(ctx, rail, 0, 17, 10, 1);
    for (const px of [2, 5, 8]) {
      pxRect(ctx, hi, px, 6, 1, 13);
      pxRect(ctx, dark, px + 1, 9, 1, 8);
    }
    pxRect(ctx, hi, 3, 12, 2, 1);
    pxRect(ctx, hi, 6, 13, 2, 1);
  }
  if (mE) {
    pxRect(ctx, rail, 12, 8, LOCAL_TILE_W - 12, 1);
    pxRect(ctx, rail, 12, 17, LOCAL_TILE_W - 12, 1);
    for (const px of [14, 17, 20]) {
      pxRect(ctx, hi, px, 6, 1, 13);
      pxRect(ctx, dark, px - 1, 9, 1, 8);
    }
    pxRect(ctx, hi, 15, 13, 2, 1);
    pxRect(ctx, hi, 18, 12, 2, 1);
  }
  if (mN) {
    pxRect(ctx, hi, 9, 0, 1, 8);
    pxRect(ctx, rail, 12, 0, 1, 8);
    pxRect(ctx, dark, 10, 2, 2, 1);
    pxRect(ctx, hi, 10, 5, 2, 1);
  }
  if (mS) {
    pxRect(ctx, hi, 9, 19, 1, LOCAL_TILE_H - 19);
    pxRect(ctx, rail, 12, 19, 1, LOCAL_TILE_H - 19);
    pxRect(ctx, hi, 10, 21, 2, 1);
    pxRect(ctx, dark, 10, 24, 2, 1);
  }

  // Anchoring center post
  pxRect(ctx, ink, 9, 4, 4, 17);
  pxRect(ctx, hi, 10, 5, 1, 15);
  pxRect(ctx, rail, 11, 5, 1, 15);
  pxRect(ctx, hi, 10, 5, 2, 1);
}