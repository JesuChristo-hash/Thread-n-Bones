function drawMountains(ctx: Ctx, { x, y, seed, mask, r }: MotifInput): void {
  const mN = (mask & DIR_N) !== 0;
  const mE = (mask & DIR_E) !== 0;
  const mS = (mask & DIR_S) !== 0;
  const mW = (mask & DIR_W) !== 0;

  if (mN) {
    box(ctx, MOUNTAIN_SLOPE, 0, 0, 24, 24);
    // Distant secondary range shoulders peeking behind the main ridge
    const b1x = 4 + r(3) * 5;
    const b2x = 15 + r(4) * 5;
    poly(ctx, '#26323b', [[0, 12], [b1x, 2 + r(5) * 2.5], [b1x + 7, 13], [0, 13]]);
    poly(ctx, '#1b242c', [[b1x, 2 + r(5) * 2.5], [b1x + 7, 13], [b1x + 1, 13]]);
    poly(ctx, '#26323b', [[b2x - 7, 13], [b2x, 2.5 + r(6) * 2.5], [24, 12], [24, 13]]);
    poly(ctx, '#1b242c', [[b2x, 2.5 + r(6) * 2.5], [24, 12], [b2x + 0.5, 13]]);
  }

  const base = mS ? 24 : 21.5;
  const eW = mW ? ridgeEdgeHeight(x, y, seed) : base;
  const eE = mE ? ridgeEdgeHeight(x + 1, y, seed) : base;
  const px = 8.5 + r(0) * 7;
  const py = (mS ? 2.2 : 3.2) + r(1) * 4.2;
  const lw: Pt = [px * 0.48, (eW + py) * 0.5 + 1.2];
  const re: Pt = [px + (24 - px) * 0.48, (eE + py) * 0.5 + 0.9];
  const spine: Pt = [px - 0.5, (py + base) * 0.52];
  const foot: Pt = [px + 1.6, base];

  // Main faceted peak (lit west face / dark east face)
  poly(ctx, '#4f606e', [[0, eW], lw, [px, py], spine, foot, [0, base]]);
  poly(ctx, '#202a33', [[px, py], re, [24, eE], [24, base], foot, spine]);
  // Angular facet shadow on the lit flank
  poly(ctx, '#323f4a', [
    [px * 0.28, base],
    [px * 0.58, (py + base) * 0.5 + 1.8],
    [px * 0.86, base],
  ]);

  // Stark Qud-style jagged snow crown
  const cap = 2.8 + r(2) * 1.9;
  poly(ctx, '#e2ebf0', [
    [px, py],
    [px - cap * 0.85, py + cap],
    [px - cap * 0.25, py + cap * 0.72],
    [px + cap * 0.08, py + cap * 1.3],
    [px + cap * 0.65, py + cap * 0.82],
  ]);
  poly(ctx, '#9bb0bf', [
    [px, py],
    [px + cap * 0.65, py + cap * 0.82],
    [px + cap * 0.08, py + cap * 1.3],
  ]);

  // Continuous shared-edge ridgeline
  line(ctx, '#a4b5c2', 0.9, [[0, eW], lw, [px, py], re, [24, eE]]);

  if (mS) {
    // Foreground foothill spur overlapping the lower edge into the southern tile
    const sx = px > 12 ? 4.5 + r(7) * 4.5 : 15 + r(7) * 4.5;
    const sy = 14.5 + r(8) * 2.5;
    poly(ctx, '#384652', [[sx - 6, 24], [sx, sy], [sx + 1, 24]]);
    poly(ctx, MOUNTAIN_SLOPE, [[sx, sy], [sx + 6.5, 24], [sx + 0.6, 24]]);
    line(ctx, '#738594', 0.7, [[sx - 6, 24], [sx, sy], [sx + 6.5, 24]]);
  } else {
    for (let i = 0; i < 4; i++) {
      box(ctx, '#3f4d59', 2 + i * 5.4 + r(5 + i) * 2.4, 22 + r(9 + i) * 1.0, 1.8, 0.9);
    }
  }
}