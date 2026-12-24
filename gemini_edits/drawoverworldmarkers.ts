/** Hover bracket and the pilgrim's own tile, drawn over the cached terrain layer. */
export function drawOverworldMarkers(
  ctx: Ctx,
  v: OverworldArtView,
  here: { x: number; y: number },
  hover: { x: number; y: number } | null,
  quests: ReadonlyArray<{ x: number; y: number; isMain: boolean; ready: boolean }> = []
): void {
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  // Phase 20: a pennant per marked quest tile. Gold is the main quest, teal is other work, and a
  // green tag means going there finishes it. Main quest last, so it wins a shared tile.
  for (const m of [...quests].sort((a, b) => Number(a.isMain) - Number(b.isMain))) {
    if (m.x === here.x && m.y === here.y) continue;
    enterTile(ctx, v, m.x, m.y);
    const cloth = m.isMain ? '#fde047' : '#5eead4';
    ctx.strokeStyle = cloth;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(0.7, 0.7, ART_UNITS - 1.4, ART_UNITS - 1.4);
    box(ctx, '#05080c', 14, 0, 10, 13);
    box(ctx, '#e7dcc0', 15.2, 1.4, 1.4, 11);
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.moveTo(16.6, 2);
    ctx.lineTo(23, 4.8);
    ctx.lineTo(16.6, 7.6);
    ctx.closePath();
    ctx.fill();
    if (m.ready) box(ctx, '#4ade80', 18.4, 8.8, 3.4, 3.4);
  }
  if (hover && (hover.x !== here.x || hover.y !== here.y)) {
    enterTile(ctx, v, hover.x, hover.y);
    box(ctx, 'rgba(94, 234, 212, 0.12)', 0, 0, ART_UNITS, ART_UNITS);
    drawCornerTicks(ctx, '#5eead4', 1.8, 7);
  }
  enterTile(ctx, v, here.x, here.y);
  box(ctx, 'rgba(6, 8, 8, 0.78)', 0, 0, ART_UNITS, ART_UNITS);
  box(ctx, 'rgba(253, 224, 71, 0.14)', 0, 0, ART_UNITS, ART_UNITS);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, ART_UNITS - 2, ART_UNITS - 2);
  // Vector pilgrim crest: compass ticks + hooded silhouette + bright lantern core
  line(ctx, '#ca8a04', 1.2, [[12, 2.2], [12, 4.8]]);
  line(ctx, '#ca8a04', 1.2, [[12, 19.2], [12, 21.8]]);
  line(ctx, '#ca8a04', 1.2, [[2.2, 12], [4.8, 12]]);
  line(ctx, '#ca8a04', 1.2, [[19.2, 12], [21.8, 12]]);
  poly(ctx, '#fde047', [
    [12, 4.4],
    [15.4, 8.6],
    [14.2, 11.4],
    [17.8, 19.2],
    [13.4, 17.4],
    [12, 19.4],
    [10.6, 17.4],
    [6.2, 19.2],
    [9.8, 11.4],
    [8.6, 8.6],
  ]);
  poly(ctx, '#070c10', [
    [12, 6.8],
    [13.7, 9.2],
    [12, 11.2],
    [10.3, 9.2],
  ]);
  poly(ctx, '#fefce8', [
    [12, 7.7],
    [13.0, 9.2],
    [12, 10.4],
    [11.0, 9.2],
  ]);
  ctx.restore();
}