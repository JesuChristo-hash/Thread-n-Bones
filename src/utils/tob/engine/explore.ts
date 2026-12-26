/**
 * Caverns of Tob engine: auto-explore and pathfinding for the pilgrim.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { getVisibleHostiles } from '../tobCombat';
import { HAZARD_TIER_LABELS, getOverworldHazardTier } from '../tobCrime';
import { DUNGEON_CONTAINER_META, type DungeonContainerKind } from '../tobLoot';
import { type GridPoint, findHazardAwarePath } from '../tobPathfinding';
import type { TobGameState, TobItem } from './model';
import {
  MAP_H,
  MAP_W,
  OW_H,
  OW_W,
  bindStateMap,
  cloneForMutation,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isWalkableTile,
  owIdxOf,
  pushLog,
} from './core';
import { getActorCarryCap, getActorCarryWeight, getItemWeight } from './stats';
import { GAS_DEFS, getGasKind } from '../tobMatter';
import { isFoulAirFor } from './foulAir';
import { getHarvest } from './population';
import { isZoneTileWalkable } from './joinery';
import { getQuestInterest, getQuestMarkers } from './quests';
import { isContainerForbidden } from './containers';
import { hasVisibleHostile } from './scheduler';
import { performMoveOrAttack, performPickup } from './actions';
import { isScrapJunk } from './tinkering';

/** Why auto-explore has no next step, phrased for the log. Empty when there is nothing to say. */
export function getAutoExploreStopReason(state: TobGameState): string {
  if (state.gameOver || state.viewMode !== 'local') return '';
  const threat = getVisibleHostiles(state, idxOf, isHostileToPlayer)[0];
  if (threat) return `Auto-explore stops: ${threat.name} in sight.`;
  if (getAutoExploreStep(state)) return 'Auto-explore stops: something blocks the way.';
  if (getAutoExploreStep(state, true)) return 'Auto-explore stops: someone is standing in the only way on. Bump them to step past.';
  if (getAutoExploreStep(state, false, true) || getAutoExploreStep(state, true, true)) {
    const foul = state.tiles.filter((t, i) => state.explored[i] === 1 && isFoulAirFor(state.player, t));
    if (foul.length > 0) {
      const left = Math.max(...foul.map((t) => t.gasTurns ?? 0));
      return `Auto-explore stops at ${GAS_DEFS[getGasKind(foul[0])!].name.toLowerCase()}. It thins out within ${left} turn${left === 1 ? '' : 's'}; wait it out.`;
    }
    return 'Auto-explore stops at acid: the rest of this floor lies past it. Wade it yourself, or find another way.';
  }
  const sealed = state.tiles.some((t, i) => t.kind === 'vault_door' && state.explored[i] === 1);
  return sealed
    ? 'Auto-explore: everything within reach is explored. A sealed vault door remains.'
    : 'Auto-explore: everything within reach is explored.';
}

/** Logs why auto-explore halted, so it never stops in silence. Takes no time. */
export function performReportAutoExploreStop(prev: TobGameState): TobGameState {
  const reason = getAutoExploreStopReason(prev);
  if (!reason) return prev;
  const state = cloneForMutation(prev);
  pushLog(state, reason, 'info');
  return state;
}

/** Tiles auto-explore will stop to gather from: ripe growth, and loose goods that are unowned, no limb, and light enough. */
function getAutoGatherTiles(state: TobGameState): Set<number> {
  const room = getActorCarryCap(state.player) - getActorCarryWeight(state.player);
  // G takes the first thing in a pile, so only the first thing decides whether the pile is worth a stop.
  const top = new Map<number, TobItem>();
  for (const it of state.groundItems) {
    if (it.x === undefined || it.y === undefined || it.corpse) continue;
    const i = idxOf(it.x, it.y);
    if (!top.has(i)) top.set(i, it);
  }
  const tiles = new Set<number>();
  for (const [i, it] of top) {
    if (
      state.explored[i] === 1 &&
      !it.ownerFaction &&
      !it.droppedByPlayer &&
      it.kind !== 'limb' &&
      getItemWeight(it) <= room &&
      !(state.autoLootSkipHeavy && isScrapJunk(it) && getItemWeight(it) >= 8)
    ) {
      tiles.add(i);
    }
  }
  state.tiles.forEach((t, i) => {
    if (state.explored[i] === 1 && !top.has(i) && getHarvest(t)) tiles.add(i);
  });
  return tiles;
}

/** One auto-explore action. `stuck` means nothing changed and the caller should stop. */
export function performAutoExploreStep(prev: TobGameState): { state: TobGameState; stuck: boolean } {
  const step = getAutoExploreStep(prev);
  if (!step) return { state: prev, stuck: true };
  const [dx, dy] = step;
  const next = dx === 0 && dy === 0 ? performPickup(prev) : performMoveOrAttack(prev, dx, dy);
  const i = idxOf(prev.player.x + dx, prev.player.y + dy);
  const before = prev.tiles[i];
  const after = next.tiles[i];
  const stuck =
    next.player.x === prev.player.x &&
    next.player.y === prev.player.y &&
    next.groundItems.length === prev.groundItems.length &&
    before?.kind === after?.kind &&
    before?.feature === after?.feature &&
    before?.container?.opened === after?.container?.opened;
  return { state: next, stuck };
}

/**
 * The next auto-explore move: toward the nearest fog, loose item, ripe growth or container that is free to take.
 * [0, 0] means "gather here" (G). Containers are opened by bumping, so the step may point at furniture.
 * Auto-explore never wades acid or walks into bad air; `crossAcid` asks only whether fog would be in reach if it did.
 */
export function getAutoExploreStep(state: TobGameState, ignoreActors = false, crossAcid = false): [number, number] | null {
  bindStateMap(state);
  if (state.gameOver || state.viewMode !== 'local' || hasVisibleHostile(state)) return null;

  const startX = state.player.x;
  const startY = state.player.y;
  const occupied = new Set<number>(ignoreActors ? [] : state.enemies.map((e) => idxOf(e.x, e.y)));
  const visited = new Uint8Array(MAP_W * MAP_H);
  const parent = new Int32Array(MAP_W * MAP_H).fill(-1);
  const queue: number[] = [idxOf(startX, startY)];
  visited[idxOf(startX, startY)] = 1;

  const dirs: Array<[number, number]> = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
    [1, -1],
    [1, 1],
    [-1, 1],
    [-1, -1],
  ];

  let targetIdx = -1;
  const gather = getAutoGatherTiles(state);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const cx = cur % MAP_W;
    const cy = Math.floor(cur / MAP_W);

    if (gather.has(cur)) {
      if (cur === idxOf(startX, startY)) return [0, 0];
      targetIdx = cur;
      break;
    }
    const box = dirs.find(([dx, dy]) => {
      if (!inBounds(cx + dx, cy + dy)) return false;
      const i = idxOf(cx + dx, cy + dy);
      const t = state.tiles[i];
      return t.container && !t.container.opened && state.explored[i] === 1 && !isContainerForbidden(state, t);
    });
    if (box) {
      if (cur === idxOf(startX, startY)) return box;
      targetIdx = cur;
      break;
    }

    if (cur !== idxOf(startX, startY)) {
      let touchesFog = false;
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (inBounds(nx, ny) && state.explored[idxOf(nx, ny)] === 0) {
          touchesFog = true;
          break;
        }
      }
      if (touchesFog) {
        targetIdx = cur;
        break;
      }
    }

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const ni = idxOf(nx, ny);
      if (visited[ni] || occupied.has(ni)) continue;
      const cell = state.tiles[ni];
      // Plain doors swing open on a bump, so they are part of the route; vault doors are not.
      if (!isWalkableTile(cell.kind) && cell.kind !== 'door') continue;
      if ((cell.forceWallTurns ?? 0) > 0) continue;
      if (!crossAcid && (cell.liquid?.kind === 'acid' || isFoulAirFor(state.player, cell))) continue;
      visited[ni] = 1;
      parent[ni] = cur;
      queue.push(ni);
    }
  }

  if (targetIdx === -1) return null;

  let step = targetIdx;
  const startIdx = idxOf(startX, startY);
  while (parent[step] !== -1 && parent[step] !== startIdx) {
    step = parent[step];
  }
  const sx = step % MAP_W;
  const sy = Math.floor(step / MAP_W);
  if (sx === startX && sy === startY) return null;
  return [sx - startX, sy - startY];
}

/** Path to a place, or to the nearest open tile beside it when the place itself is filled (people, chests, shrines). */
export function getTravelPath(state: TobGameState, x: number, y: number): GridPoint[] {
  const taken = (tx: number, ty: number) => state.enemies.some((e) => !e.isFollower && e.x === tx && e.y === ty);
  if (!taken(x, y)) {
    const direct = getClickWalkPath(state, x, y);
    if (direct.length > 0) return direct;
  }
  let best: GridPoint[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || taken(x + dx, y + dy)) continue;
      const path = getClickWalkPath(state, x + dx, y + dy);
      if (path.length > 0 && (best.length === 0 || path.length < best.length)) best = path;
    }
  }
  return best;
}

/**
 * Overworld route that steers round dangerous ground: each step costs 1 plus half its hazard tier. Uncharted
 * tiles count as tier 2, so the route never gives away what lies under the fog. Excludes the starting tile.
 */
export function getOverworldTravelPath(state: TobGameState, x: number, y: number): GridPoint[] {
  if (state.viewMode !== 'overworld' || x < 0 || y < 0 || x >= OW_W || y >= OW_H) return [];
  const start = owIdxOf(state.owX, state.owY);
  const goal = owIdxOf(x, y);
  const cost = new Array<number>(OW_W * OW_H).fill(Infinity);
  const parent = new Array<number>(OW_W * OW_H).fill(-1);
  const open = new Set([start]);
  cost[start] = 0;
  while (open.size > 0) {
    let cur = -1;
    for (const i of open) if (cur === -1 || cost[i] < cost[cur]) cur = i;
    open.delete(cur);
    if (cur === goal) break;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = (cur % OW_W) + dx;
        const ny = Math.floor(cur / OW_W) + dy;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= OW_W || ny >= OW_H) continue;
        const ni = owIdxOf(nx, ny);
        const tile = state.overworld[ni];
        // The sliver for diagonals keeps straight journeys straight.
        const next = cost[cur] + 1 + (tile.visited ? getOverworldHazardTier(tile.biome) : 2) * 0.5 + (dx && dy ? 0.001 : 0);
        if (next < cost[ni]) {
          cost[ni] = next;
          parent[ni] = cur;
          open.add(ni);
        }
      }
    }
  }
  const path: GridPoint[] = [];
  for (let i = goal; i !== start && i !== -1; i = parent[i]) path.unshift({ x: i % OW_W, y: Math.floor(i / OW_W) });
  return path;
}

/** Says why a chosen destination cannot be walked to. Takes no time. */
export function performReportTravelBlocked(prev: TobGameState): TobGameState {
  if (prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  pushLog(state, hasVisibleHostile(state) ? 'You cannot travel with hostiles in sight.' : 'You know of no clear way there.', 'info');
  return state;
}

export interface TravelTarget {
  key: string;
  label: string;
  note: string;
  x: number;
  y: number;
  dist: number;
}

/** Places the pilgrim already knows: in a zone, ways out, people, shrines, stores and loot; on the map, every marked site. */
export function getTravelTargets(state: TobGameState): TravelTarget[] {
  bindStateMap(state);
  const out: TravelTarget[] = [];
  const onMap = state.viewMode === 'overworld';
  const fromX = onMap ? state.owX : state.player.x;
  const fromY = onMap ? state.owY : state.player.y;
  const add = (key: string, label: string, note: string, x: number, y: number) =>
    out.push({ key, label, note, x, y, dist: Math.max(Math.abs(x - fromX), Math.abs(y - fromY)) });
  if (onMap) {
    const markers = getQuestMarkers(state);
    for (const t of state.overworld) {
      const charted = typeof t.historicSiteSultanIdx === 'number' && Boolean(t.historicSiteRevealed || t.visited);
      // The map draws settlements and landmarks through the fog; only uncharted Sultan sites are secret.
      const quest = markers.find((m) => m.x === t.x && m.y === t.y);
      if (!charted && t.biome !== 'settlement' && !t.landmarkId && !quest) continue;
      const note = quest ? `Quest: ${quest.title}` : t.biome === 'settlement' ? 'Settlement' : t.landmarkId ? 'Landmark' : 'Sultan site';
      add(`ow-${t.x}-${t.y}`, t.name, `${note} · ${HAZARD_TIER_LABELS[getOverworldHazardTier(t.biome)]}`, t.x, t.y);
    }
  } else {
    const deeper = (state.subX ?? 1) === 1 && (state.subY ?? 1) === 1 &&
      getQuestMarkers(state).some((m) => m.x === state.owX && m.y === state.owY && (m.depth ?? 0) > state.depth);
    state.tiles.forEach((t, i) => {
      if (state.explored[i] !== 1) return;
      const x = i % MAP_W;
      const y = Math.floor(i / MAP_W);
      if (t.kind === 'stairs_down') add(`t${i}`, 'Stairs down', deeper ? 'Quest' : 'Way', x, y);
      else if (t.kind === 'stairs_up') add(`t${i}`, state.depth === 0 ? 'Overworld ridge' : 'Stairs up', 'Way', x, y);
      else if (t.kind === 'shrine') add(`t${i}`, 'Sultan Shrine', t.shrineInspected ? 'Read' : 'Unread', x, y);
      else if (t.container && !t.container.opened) {
        const meta = DUNGEON_CONTAINER_META[(t.feature ?? 'chest') as DungeonContainerKind];
        add(`t${i}`, meta?.name ?? 'Container', isContainerForbidden(state, t) ? 'Owned' : 'Unsearched', x, y);
      } else {
        const harvest = getHarvest(t);
        if (harvest) add(`t${i}`, harvest.label, 'Harvest', x, y);
      }
    });
    for (const e of state.enemies) {
      // Traders and elders keep to their posts, so they stay listed once out of sight.
      const seen = e.isMerchant ? state.explored : state.visible;
      if (seen[idxOf(e.x, e.y)] !== 1 || isHostileToPlayer(state, e) || e.isDormantBody) continue;
      add(e.id, e.name, getQuestInterest(state, e) === 'act' ? 'Quest' : e.isFollower ? 'Companion' : 'Person', e.x, e.y);
    }
    for (const it of state.groundItems) {
      if (it.x === undefined || it.y === undefined || state.visible[idxOf(it.x, it.y)] !== 1) continue;
      add(it.id, it.unidentified ? it.unidentifiedName ?? 'Strange Artifact' : it.name, it.ownerFaction ? 'Owned' : 'Item', it.x, it.y);
    }
  }
  const rank = (t: TravelTarget) => (t.note.startsWith('Quest') ? 0 : 1);
  return out.filter((t) => t.dist > 0).sort((a, b) => rank(a) - rank(b) || a.dist - b.dist || a.label.localeCompare(b.label));
}

export function getClickWalkPath(
  state: TobGameState,
  goalX: number,
  goalY: number
): GridPoint[] {
  bindStateMap(state);
  if (state.gameOver || state.viewMode !== 'local' || !inBounds(goalX, goalY)) return [];
  if (state.explored[idxOf(goalX, goalY)] !== 1) return [];

  const blocked = new Set<number>();
  for (const e of state.enemies) {
    if (!e.isFollower) blocked.add(idxOf(e.x, e.y));
  }

  return findHazardAwarePath(
    state.tiles,
    MAP_W,
    MAP_H,
    state.player.x,
    state.player.y,
    goalX,
    goalY,
    (tile) => {
      if (!tile) return false;
      // Plain doors open on a bump; the walker simply takes the same step again.
      if (tile.kind === 'door') return (tile.forceWallTurns ?? 0) <= 0;
      // The Pylon answers a bump with its question, every time: walk to it, never through it.
      if (tile.isAscensionPylon && tile !== state.tiles[idxOf(goalX, goalY)]) return false;
      return isZoneTileWalkable(tile);
    },
    (tile) => {
      if (!tile) return 0;
      let cost = tile.kind === 'door' ? 1 : 0;
      if ((tile.fireTurns ?? 0) > 0) cost += 25;
      if (isFoulAirFor(state.player, tile)) cost += 20;
      if (tile.liquid?.kind === 'lava') cost += 40;
      else if (tile.liquid?.kind === 'acid' && (tile.iceTurns ?? 0) <= 0) cost += 20;
      else if (tile.liquid?.kind === 'oil') cost += 5;
      return cost;
    },
    blocked
  );
}
