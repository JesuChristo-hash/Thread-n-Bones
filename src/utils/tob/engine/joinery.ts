/**
 * Caverns of Tob engine: walkable ground: what counts as reachable, and joining stairs and border pockets to it.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { GridPoint } from '../tobPathfinding';
import type { TileCell, TobGameState } from './model';
import { LEGACY_MAP_H, LEGACY_MAP_W, MAP_H, MAP_W, idxOf, inBounds, isWalkableTile } from './core';
import { getSetPieceFrame, isFramedMap } from './setPieces';

/**
 * Ground a Blinking Tic may throw the pilgrim onto: whatever they could walk to from here, doors included. A
 * stratum can hold pockets shut in by plain stone, and a pilgrim dropped into one without a pickaxe would never
 * leave. Null (anywhere will do) when they are already shut away from every stair underground. No RNG.
 */
export function getTicGround(state: TobGameState, from: { x: number; y: number }): Set<number> | null {
  const order = [idxOf(from.x, from.y)];
  const seen = new Set(order);
  let stair = state.depth === 0;
  for (let n = 0; n < order.length; n++) {
    const x = order[n] % MAP_W;
    const y = Math.floor(order[n] / MAP_W);
    const here = state.tiles[order[n]].kind;
    stair ||= here === 'stairs_up' || here === 'stairs_down';
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!inBounds(x + dx, y + dy)) continue;
        const i = idxOf(x + dx, y + dy);
        if (seen.has(i) || (!isWalkableTile(state.tiles[i].kind) && state.tiles[i].kind !== 'door')) continue;
        seen.add(i);
        order.push(i);
      }
    }
  }
  return stair ? seen : null;
}

/** Dry, empty floor that can be walked to from here, nearest first. Anything put there is alone on its tile, so one G takes it. */
export function getReachableFloor(state: TobGameState, from: { x: number; y: number }, occupied: ReadonlySet<number>): number[] {
  const order = [idxOf(from.x, from.y)];
  const seen = new Set(order);
  for (let n = 0; n < order.length; n++) {
    const x = order[n] % MAP_W;
    const y = Math.floor(order[n] / MAP_W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!inBounds(x + dx, y + dy)) continue;
      const i = idxOf(x + dx, y + dy);
      const t = state.tiles[i];
      if (seen.has(i) || (!isWalkableTile(t.kind) && t.kind !== 'door')) continue;
      if (t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava') continue;
      seen.add(i);
      order.push(i);
    }
  }
  const littered = new Set(state.groundItems.map((it) => (it.x === undefined || it.y === undefined ? -1 : idxOf(it.x, it.y))));
  return order.filter(
    (i, n) => n > 0 && state.tiles[i].kind === 'floor' && !state.tiles[i].liquid && !occupied.has(i) && !littered.has(i)
  );
}

// ============================================================================
const BLOCKED_ZONE_TILE_KINDS = new Set<string>(['wall', 'pillar', 'shrine', 'door', 'vault_door', 'furniture']);
export function isZoneTileWalkable(tile: TileCell | undefined): boolean {
  return Boolean(tile && !BLOCKED_ZONE_TILE_KINDS.has(tile.kind) && (tile.forceWallTurns ?? 0) <= 0);
}

/**
 * Phase 24B: joins every open pocket that touches the map's border to the largest region of open ground,
 * by the cheapest carve through plain walls (open ground ~0, rock 1, a framed town's footprint 60). Only
 * `wall` tiles are carved and never on the border itself. No RNG. Returns the cells it opened.
 */
/**
 * Makes sure the down-stairs can be walked to from where the pilgrim arrives. If they cannot, carves the
 * cheapest four-way corridor through plain rock (open ground ~0, wall 1; the border, doors, vault doors and
 * every other fixture are never cut). No RNG. Returns the cells carved.
 */
export function joinStairsToArrival(tiles: TileCell[], from: GridPoint, to: GridPoint): GridPoint[] {
  const W = MAP_W;
  const H = MAP_H;
  const n = W * H;
  const start = from.y * W + from.x;
  const goal = to.y * W + to.x;
  const open = (i: number) => isWalkableTile(tiles[i].kind) || tiles[i].kind === 'door';
  const onBorder = (i: number) => {
    const x = i % W;
    const y = Math.floor(i / W);
    return x === 0 || y === 0 || x === W - 1 || y === H - 1;
  };
  // Already joined (eight-way, as the pilgrim walks)?
  const seen = new Uint8Array(n);
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const c = stack.pop()!;
    if (c === goal) return [];
    const cx = c % W;
    const cy = Math.floor(c / W);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const j = y * W + x;
        if (!seen[j] && open(j)) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
  }
  const stepCost = (i: number) => (open(i) ? 0.01 : tiles[i].kind === 'wall' && !onBorder(i) ? 1 : Infinity);
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const heap: Array<[number, number]> = [[0, start]];
  dist[start] = 0;
  const push = (d: number, c: number) => {
    heap.push([d, c]);
    let k = heap.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]];
      k = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]];
        k = m;
      }
    }
    return top;
  };
  while (heap.length) {
    const [d, c] = pop();
    if (d > dist[c]) continue;
    if (c === goal) break;
    const x = c % W;
    for (const j of [c + 1, c - 1, c + W, c - W]) {
      if (j < 0 || j >= n || (j === c + 1 && x === W - 1) || (j === c - 1 && x === 0)) continue;
      const nd = d + stepCost(j);
      if (nd < dist[j]) {
        dist[j] = nd;
        prev[j] = c;
        push(nd, j);
      }
    }
  }
  if (!Number.isFinite(dist[goal])) return [];
  const carved: GridPoint[] = [];
  for (let c = goal; c !== -1 && c !== start; c = prev[c]) {
    if (tiles[c].kind === 'wall') {
      tiles[c] = { ...tiles[c], kind: 'floor', liquid: null };
      carved.push({ x: c % W, y: Math.floor(c / W) });
    }
  }
  return carved;
}

export function joinStrandedBorderPockets(tiles: TileCell[]): GridPoint[] {
  const W = MAP_W;
  const H = MAP_H;
  const n = W * H;
  const open = (i: number) => isWalkableTile(tiles[i].kind) || tiles[i].kind === 'door';
  const onBorder = (i: number) => {
    const x = i % W;
    const y = Math.floor(i / W);
    return x === 0 || y === 0 || x === W - 1 || y === H - 1;
  };
  const steps = [1, -1, W, -W];
  const neighbours = (i: number) => {
    const x = i % W;
    return steps.filter((d) => {
      const j = i + d;
      return j >= 0 && j < n && !(d === 1 && x === W - 1) && !(d === -1 && x === 0);
    }).map((d) => i + d);
  };
  const region = new Int32Array(n).fill(-1);
  const sizes: number[] = [];
  for (let i = 0; i < n; i++) {
    if (region[i] !== -1 || !open(i)) continue;
    const id = sizes.length;
    let count = 0;
    const stack = [i];
    region[i] = id;
    while (stack.length) {
      const c = stack.pop()!;
      count++;
      for (const j of neighbours(c)) {
        if (region[j] === -1 && open(j)) {
          region[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(count);
  }
  if (sizes.length < 2) return [];
  const main = sizes.indexOf(Math.max(...sizes));
  const frame = isFramedMap() ? getSetPieceFrame() : null;
  const inFrame = (i: number) => {
    if (!frame) return false;
    const x = i % W;
    const y = Math.floor(i / W);
    return x >= frame.ox && y >= frame.oy && x < frame.ox + LEGACY_MAP_W && y < frame.oy + LEGACY_MAP_H;
  };
  const stepCost = (i: number) => {
    if (open(i)) return 0.01;
    if (tiles[i].kind !== 'wall' || onBorder(i)) return Infinity;
    return inFrame(i) ? 60 : 1;
  };
  const carved: GridPoint[] = [];
  const done = new Set<number>([main]);
  for (let i = 0; i < n; i++) {
    const id = region[i];
    if (id < 0 || done.has(id) || !onBorder(i)) continue;
    done.add(id);
    // Dijkstra from the whole pocket to the first cell of the main region.
    const dist = new Float64Array(n).fill(Infinity);
    const from = new Int32Array(n).fill(-1);
    const heap: Array<[number, number]> = [];
    const push = (d: number, c: number) => {
      heap.push([d, c]);
      let k = heap.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (heap[p][0] <= heap[k][0]) break;
        [heap[p], heap[k]] = [heap[k], heap[p]];
        k = p;
      }
    };
    const pop = (): [number, number] => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let k = 0;
        for (;;) {
          const l = 2 * k + 1;
          const r = l + 1;
          let m = k;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === k) break;
          [heap[m], heap[k]] = [heap[k], heap[m]];
          k = m;
        }
      }
      return top;
    };
    for (let c = 0; c < n; c++) {
      if (region[c] === id) {
        dist[c] = 0;
        push(0, c);
      }
    }
    let reached = -1;
    while (heap.length) {
      const [d, c] = pop();
      if (d > dist[c]) continue;
      if (region[c] === main) {
        reached = c;
        break;
      }
      for (const j of neighbours(c)) {
        const nd = d + stepCost(j);
        if (nd < dist[j]) {
          dist[j] = nd;
          from[j] = c;
          push(nd, j);
        }
      }
    }
    if (reached < 0) continue;
    for (let c = reached; c !== -1; c = from[c]) {
      if (!open(c)) {
        tiles[c] = { ...tiles[c], kind: 'floor', liquid: null, wallHp: undefined, maxWallHp: undefined };
        carved.push({ x: c % W, y: Math.floor(c / W) });
      }
    }
  }
  return carved;
}
