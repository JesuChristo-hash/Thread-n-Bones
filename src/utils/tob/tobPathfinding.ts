export interface GridPoint {
  x: number;
  y: number;
}

const DIRS_8: Array<[number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.05],
  [-1, 1, 1.05],
  [1, -1, 1.05],
  [-1, -1, 1.05],
];

/**
 * 8-way hazard-aware A* pathfinder.
 * Automatically routes around fire, acid, and lava unless no safe path exists.
 */
export function findHazardAwarePath<Tile>(
  tiles: Tile[],
  mapW: number,
  mapH: number,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  isWalkable: (tile: Tile | undefined, x: number, y: number) => boolean,
  getHazardCost: (tile: Tile | undefined) => number,
  blockedIndices: Set<number>,
  /** Every tile once is enough for any map; a way through one bad tile may take nearly all of them. */
  maxNodes = mapW * mapH
): GridPoint[] {
  if (startX === goalX && startY === goalY) return [];
  const goalIdx = goalY * mapW + goalX;
  if (!isWalkable(tiles[goalIdx], goalX, goalY)) return [];

  const startIdx = startY * mapW + startX;
  const gScore = new Map<number, number>([[startIdx, 0]]);
  const cameFrom = new Map<number, number>();
  const open: Array<{ idx: number; f: number }> = [
    { idx: startIdx, f: Math.max(Math.abs(goalX - startX), Math.abs(goalY - startY)) },
  ];
  const closed = new Set<number>();

  let expanded = 0;
  while (open.length > 0 && expanded < maxNodes) {
    let bestPos = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestPos].f) bestPos = i;
    }
    const cur = open.splice(bestPos, 1)[0];
    if (cur.idx === goalIdx) {
      const path: GridPoint[] = [];
      let p = goalIdx;
      while (p !== startIdx) {
        path.push({ x: p % mapW, y: Math.floor(p / mapW) });
        const prev = cameFrom.get(p);
        if (prev === undefined) break;
        p = prev;
      }
      path.reverse();
      return path;
    }

    if (closed.has(cur.idx)) continue;
    closed.add(cur.idx);
    expanded++;

    const cx = cur.idx % mapW;
    const cy = Math.floor(cur.idx / mapW);
    const curG = gScore.get(cur.idx) ?? Infinity;

    for (const [dx, dy, stepCost] of DIRS_8) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= mapW || ny < 0 || ny >= mapH) continue;
      const nIdx = ny * mapW + nx;
      if (closed.has(nIdx)) continue;
      if (nIdx !== goalIdx && blockedIndices.has(nIdx)) continue;
      const tile = tiles[nIdx];
      if (!isWalkable(tile, nx, ny)) continue;

      const hazard = getHazardCost(tile);
      const tentativeG = curG + stepCost + hazard;
      if (tentativeG < (gScore.get(nIdx) ?? Infinity)) {
        cameFrom.set(nIdx, cur.idx);
        gScore.set(nIdx, tentativeG);
        const h = Math.max(Math.abs(goalX - nx), Math.abs(goalY - ny));
        open.push({ idx: nIdx, f: tentativeG + h });
      }
    }
  }

  return [];
}
