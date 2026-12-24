function drawAutotiledWall(
  ctx: Ctx,
  bp: LocalBiomeArtPalette,
  wp: WallArtPalette,
  mask: number,
  diag: number,
  variant: number,
  vis: boolean
): void {
  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  pxRect(ctx, c(bp.ground, vis), 0, 0, LOCAL_TILE_W, LOCAL_TILE_H);

  const ink = LOCAL_INK_COLOR;
  const core = c(wp.core, vis);
  const seam = c(wp.seam, vis);
  const hi = c(wp.hi, vis);
  const mid = c(wp.mid, vis);
  const low = c(wp.low, vis);

  const x0 = mW ? 0 : 1;
  const x1 = mE ? LOCAL_TILE_W : LOCAL_TILE_W - 1;
  const y0 = mN ? 0 : 1;
  const capY1 = mS ? LOCAL_TILE_H : 19;

  // 1. Top cap — 1px checkerboard dither (phase-locked across even 22x26 tile edges)
  pxRect(ctx, core, x0, y0, x1 - x0, capY1 - y0);
  if (wp.style === 'chrome') {
    for (let py = y0; py < capY1; py++) {
      for (let px = x0; px < x1; px++) {
        if (((px + py) & 1) === 0) {
          pxRect(ctx, (py % 4 === 0 || px % 6 === 0) ? seam : mid, px, py, 1, 1);
        }
      }
    }
    if ((variant & 1) === 0) {
      pxRect(ctx, hi, 6, 7, 2, 1);
      pxRect(ctx, hi, 14, 13, 2, 1);
    }
  } else {
    ctx.fillStyle = mid;
    for (let py = y0; py < capY1; py++) {
      for (let px = x0; px < x1; px++) {
        if (((px + py) & 1) === 0) ctx.fillRect(px, py, 1, 1);
      }
    }
    if (wp.style === 'salt') {
      const off = (variant & 3) * 2;
      pxRect(ctx, hi, 4 + off, 7, 3, 1);
      pxRect(ctx, hi, 13 - (off >> 1), 13, 2, 1);
    } else if (wp.style === 'sanctum') {
      pxRect(ctx, core, 8, 7, 6, 6);
      pxRect(ctx, hi, 10, 8, 2, 4);
      pxRect(ctx, hi, 9, 9, 4, 2);
    } else if ((variant & 3) === 2) {
      pxRect(ctx, seam, 6, 9, 4, 1);
      pxRect(ctx, seam, 12, 14, 3, 1);
    }
  }

  // 2. South-facing vertical facade whenever southern tile is open (!mS)
  if (!mS) {
    pxRect(ctx, low, x0, 19, x1 - x0, 6);
    pxRect(ctx, mid, x0, 19, x1 - x0, 1);
    pxRect(ctx, ink, x0, LOCAL_TILE_H - 1, x1 - x0, 1);

    if (wp.style === 'chrome') {
      pxRect(ctx, core, x0, 20, x1 - x0, 4);
      pxRect(ctx, seam, x0, 22, x1 - x0, 1);
      // Diagonal glass/chrome sheen slashes
      for (let bx = 3; bx < 18; bx += 7) {
        if (bx + 2 < x1) {
          pxRect(ctx, hi, bx + 2, 20, 1, 1);
          pxRect(ctx, hi, bx + 1, 21, 1, 1);
          pxRect(ctx, mid, bx, 22, 1, 1);
          pxRect(ctx, mid, bx + 3, 23, 1, 1);
        }
      }
    } else if (wp.style === 'salt') {
      pxRect(ctx, mid, x0, 21, x1 - x0, 1);
      pxRect(ctx, seam, x0, 22, x1 - x0, 1);
      pxRect(ctx, mid, x0, 23, x1 - x0, 1);
      pxRect(ctx, hi, 4 + (variant & 3) * 3, 20, 4, 1);
      pxRect(ctx, hi, 13 - (variant & 1) * 3, 23, 3, 1);
    } else if (wp.style === 'sanctum') {
      pxRect(ctx, seam, x0, 20, x1 - x0, 4);
      for (let bx = 4; bx < 19; bx += 4) {
        pxRect(ctx, mid, bx, 20, 2, 4);
        pxRect(ctx, hi, bx, 20, 1, 3);
      }
    } else {
      // Ashlar stone courses with crisp mortar breaks
      const off = (variant & 1) * 4;
      pxRect(ctx, mid, x0, 20, x1 - x0, 2);
      pxRect(ctx, seam, x0, 22, x1 - x0, 1);
      pxRect(ctx, seam, 6 + off, 20, 1, 2);
      pxRect(ctx, seam, 15 - off, 20, 1, 2);
      pxRect(ctx, seam, 10 + (off >> 1), 23, 1, 2);
      pxRect(ctx, hi, 3 + (off >> 1), 20, 2, 1);
      pxRect(ctx, hi, 12, 20, 2, 1);
    }

    if (!mW) {
      pxRect(ctx, ink, 0, 19, 1, LOCAL_TILE_H - 19);
      pxRect(ctx, hi, 1, 19, 1, 6);
      pxRect(ctx, ink, 2, 19, 1, 6);
    }
    if (!mE) {
      pxRect(ctx, ink, LOCAL_TILE_W - 1, 19, 1, LOCAL_TILE_H - 19);
      pxRect(ctx, mid, LOCAL_TILE_W - 2, 19, 1, 6);
      pxRect(ctx, ink, LOCAL_TILE_W - 3, 19, 1, 6);
    }
  }

  // 3. Crisp double-bordered Qud outer cap rims (inner ink -> bright rim -> outer ink)
  if (!mN) pxRect(ctx, ink, x0, 2, x1 - x0, 1);
  if (!mS) pxRect(ctx, ink, x0, 17, x1 - x0, 1);
  if (!mW) pxRect(ctx, ink, 2, y0, 1, capY1 - y0);
  if (!mE) pxRect(ctx, ink, LOCAL_TILE_W - 3, y0, 1, capY1 - y0);

  if (!mN) pxRect(ctx, hi, x0, 1, x1 - x0, 1);
  if (!mS) pxRect(ctx, hi, x0, 18, x1 - x0, 1);
  if (!mW) pxRect(ctx, hi, 1, y0, 1, capY1 - y0);
  if (!mE) pxRect(ctx, hi, LOCAL_TILE_W - 2, y0, 1, capY1 - y0);

  if (!mN) pxRect(ctx, ink, 0, 0, LOCAL_TILE_W, 1);
  if (!mW) pxRect(ctx, ink, 0, mN ? 0 : 1, 1, capY1 - (mN ? 0 : 1));
  if (!mE) pxRect(ctx, ink, LOCAL_TILE_W - 1, mN ? 0 : 1, 1, capY1 - (mN ? 0 : 1));

  // 4. Inner diagonal corner turns (edge-locked to neighboring caps & south facades)
  if (mN && mW && !(diag & DIAG_NW)) {
    pxRect(ctx, ink, 0, 0, 3, 3);
    pxRect(ctx, hi, 0, 1, 2, 1);
    pxRect(ctx, hi, 1, 0, 1, 2);
  }
  if (mN && mE && !(diag & DIAG_NE)) {
    pxRect(ctx, ink, LOCAL_TILE_W - 3, 0, 3, 3);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 1, 2, 1);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 0, 1, 2);
  }
  if (mS && mW && !(diag & DIAG_SW)) {
    pxRect(ctx, ink, 0, 17, 3, LOCAL_TILE_H - 17);
    pxRect(ctx, hi, 0, 18, 2, 1);
    pxRect(ctx, hi, 1, 18, 1, LOCAL_TILE_H - 18);
  }
  if (mS && mE && !(diag & DIAG_SE)) {
    pxRect(ctx, ink, LOCAL_TILE_W - 3, 17, 3, LOCAL_TILE_H - 17);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 18, 2, 1);
    pxRect(ctx, hi, LOCAL_TILE_W - 2, 18, 1, LOCAL_TILE_H - 18);
  }
}