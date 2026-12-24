function drawReef(ctx: Ctx, { r }: MotifInput): void {
  const px = 8 + r(0) * 8;
  const py = 17.5 + (r(1) - 0.5) * 2;
  // Terraced brine basin with crisp crystalline salt rim
  blob(ctx, '#092e36', px, py, 8.2, 4.2);
  ring(ctx, '#4fd6c4', 1.0, px, py, 8.0, 4.0);
  blob(ctx, '#114d56', px - 0.6, py + 0.2, 5.4, 2.4);
  ring(ctx, '#8ef5e8', 0.65, px - 0.8, py - 0.2, 3.2, 1.3);

  // Scalloped calcareous coral shelf & crystal salt teeth
  const coralCluster = (cx: number, base: number, k: number) => {
    dome(ctx, '#7d3a3a', cx, base, 5.2 * k, 4.6 * k);
    dome(ctx, '#c46b5e', cx - 1.4 * k, base - 0.4 * k, 3.0 * k, 3.4 * k);
    dome(ctx, '#c46b5e', cx + 1.8 * k, base - 0.2 * k, 2.6 * k, 2.8 * k);
    dome(ctx, '#f2b8a2', cx - 1.5 * k, base - 1.2 * k, 1.8 * k, 1.6 * k);
    dome(ctx, '#f2b8a2', cx + 1.6 * k, base - 0.9 * k, 1.4 * k, 1.3 * k);
    poly(ctx, '#c8faf2', [
      [cx - 3.6 * k, base],
      [cx - 4.4 * k, base - 4.8 * k],
      [cx - 2.3 * k, base],
    ]);
    poly(ctx, '#7ce8da', [
      [cx + 3.0 * k, base],
      [cx + 4.2 * k, base - 4.0 * k],
      [cx + 1.8 * k, base],
    ]);
  };

  const flip = px > 12 ? 1 : -1;
  coralCluster(flip > 0 ? 7.5 : 16.5, 11.5 + r(2) * 2, 1.0);
  if (r(3) < 0.65) {
    coralCluster(flip > 0 ? 17.5 : 6.5, 9.0 + r(4) * 2, 0.68);
  }
  // Bright salt crust flecks along the basin edge
  box(ctx, '#dffcf7', px - 5.2, py - 2.2, 1.2, 1.0);
  box(ctx, '#dffcf7', px + 4.4, py + 1.4, 1.1, 1.0);
}

function drawBoneJungle(ctx: Ctx, { r }: MotifInput): void {
  const s = r(0) * 4 - 2;
  const flip = r(1) < 0.5 ? 1 : -1;

  // Layered sunlit foliage canopy (high enough value to separate cleanly from dark ground)
  blob(ctx, '#123b26', 12 + s * 0.6, 9.5, 9.6, 5.8);
  blob(ctx, '#1f5e3b', 7.5 + s * 0.5, 8.2, 5.6, 4.0);
  blob(ctx, '#1f5e3b', 16.5 + s * 0.4, 9.4, 5.2, 3.8);
  blob(ctx, '#2f7f51', 12 + s * 0.5, 6.4, 5.8, 3.0);
  curve(ctx, '#68c788', 1.0, [5.5 + s * 0.4, 7.2], [11.5 + s * 0.5, 3.2], [17.5 + s * 0.4, 6.8]);
  curve(ctx, '#68c788', 0.8, [4 + s * 0.3, 10.6], [7.5 + s * 0.4, 8.4], [11 + s * 0.4, 9.6]);

  // Curved ossuary rib-arches and ivory boughs rising through the canopy
  const ribTree = (cx: number, base: number, k: number, dir: number) => {
    const ivory = '#d6dac4';
    const bright = '#f3f4e6';
    curve(ctx, ivory, 2.0 * k, [cx, base], [cx - dir * 2.2 * k, base - 5.5 * k], [cx + dir * 0.8 * k, base - 10.5 * k]);
    curve(ctx, bright, 1.1 * k, [cx - dir * 0.4 * k, base - 1.5 * k], [cx - dir * 1.9 * k, base - 5.8 * k], [cx + dir * 0.6 * k, base - 10.2 * k]);
    // Rib-arch spurs piercing the crown
    curve(ctx, ivory, 1.3 * k, [cx - dir * 0.8 * k, base - 6.2 * k], [cx + dir * 3.8 * k, base - 7.8 * k], [cx + dir * 5.2 * k, base - 12.2 * k]);
    curve(ctx, bright, 1.1 * k, [cx + dir * 0.4 * k, base - 8.8 * k], [cx - dir * 3.4 * k, base - 10.4 * k], [cx - dir * 4.8 * k, base - 13.6 * k]);
    curve(ctx, bright, 0.9 * k, [cx + dir * 0.8 * k, base - 10.5 * k], [cx + dir * 1.6 * k, base - 13.2 * k], [cx - dir * 0.4 * k, base - 15.2 * k]);
  };

  if (r(2) < 0.55) {
    ribTree(12 + s * 0.7, 22, 1.08, flip);
  } else {
    ribTree(8 + s * 0.5, 21.5, 0.86, flip);
    ribTree(16.8 + s * 0.4, 22.5, 0.76, -flip);
  }

  // Undergrowth fern chevrons at the base
  line(ctx, '#3b9661', 0.9, [[3, 21.5], [5.2, 19.6], [7.2, 21.5]]);
  line(ctx, '#3b9661', 0.9, [[16.8, 21.8], [19, 19.8], [21.2, 21.8]]);
}