/**
 * Caverns of Tob engine: doors: shutting, opening and breaking them.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { getVisibleHostiles } from '../tobCombat';
import type { FactionId } from '../tobFactions';
import type { TileCell, TobActor, TobGameState } from './model';
import { attrMod, cloneForMutation, getActorAt, idxOf, inBounds, isHostileToPlayer, pushLog, randInt } from './core';
import { getActorEffectiveStr } from './stats';
import { settleOnArrival } from './towns';
import { advanceScheduler } from './scheduler';

// ============================================================================
// Doors: shutting them, and what happens on the other side
// ============================================================================
export const DOOR_HP = 14;
/** No hands for a latch: these hammer a shut door down instead of opening it. */
const LATCHLESS_FACTIONS = new Set<FactionId>(['beasts', 'insects', 'oozes', 'hive']);

/** An open doorway whose door still hangs. Settlement doorways from older saves count by their feature. */
export function isOpenDoorway(tile: TileCell | undefined): boolean {
  if (!tile || tile.kind !== 'floor') return false;
  return tile.openDoor ?? tile.feature === 'hut_door';
}

/** Shuts an open door beside the pilgrim (one turn). With several in reach, the one nearest a visible foe. */
export function performCloseDoor(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const { x: px, y: py } = state.player;
  const doors: Array<{ x: number; y: number }> = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && inBounds(px + dx, py + dy) && isOpenDoorway(state.tiles[idxOf(px + dx, py + dy)])) {
        doors.push({ x: px + dx, y: py + dy });
      }
    }
  }
  if (doors.length === 0) {
    pushLog(
      state,
      isOpenDoorway(state.tiles[idxOf(px, py)])
        ? 'You are standing in the doorway. Step through, then shut it behind you.'
        : 'There is no open door within reach.',
      'info'
    );
    return state;
  }
  const free = doors.filter((d) => {
    const t = state.tiles[idxOf(d.x, d.y)];
    return (
      !getActorAt(state, d.x, d.y) &&
      !state.groundItems.some((it) => it.x === d.x && it.y === d.y) &&
      (t.fireTurns ?? 0) <= 0 &&
      (t.forceWallTurns ?? 0) <= 0
    );
  });
  if (free.length === 0) {
    pushLog(state, 'Something in the doorway keeps the door from shutting.', 'info');
    return state;
  }
  const foe = getVisibleHostiles(state, idxOf, isHostileToPlayer)[0];
  if (foe) free.sort((a, b) => Math.hypot(a.x - foe.x, a.y - foe.y) - Math.hypot(b.x - foe.x, b.y - foe.y));
  const tile = state.tiles[idxOf(free[0].x, free[0].y)];
  tile.kind = 'door';
  tile.openDoor = undefined;
  pushLog(state, 'You pull the door shut.', 'info');
  settleOnArrival(state);
  state.pendingAudio.push('stairs');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** A pursuer spends its turn on a shut door: hands work the latch, claws take it apart. */
export function workDoor(state: TobGameState, actor: TobActor, x: number, y: number): void {
  const tile = state.tiles[idxOf(x, y)];
  const noticed = state.visible[idxOf(x, y)] === 1;
  const who = state.visible[idxOf(actor.x, actor.y)] === 1 ? `The ${actor.name}` : 'Something';
  if (actor.isFollower || !LATCHLESS_FACTIONS.has(actor.faction)) {
    tile.kind = 'floor';
    tile.openDoor = true;
    if (noticed) pushLog(state, `${who} opens the door.`, 'combat');
    return;
  }
  const left = (tile.wallHp ?? DOOR_HP) - Math.max(2, randInt(state, 2, 5) + attrMod(getActorEffectiveStr(actor)));
  if (left > 0) {
    tile.wallHp = left;
    if (noticed) {
      pushLog(state, `${who} hammers at the door!`, 'combat');
      state.recentPopups.push({ x, y, text: 'THUD', color: '#b45309' });
      state.pendingAudio.push('clang');
    }
    return;
  }
  tile.kind = 'floor';
  tile.openDoor = false;
  tile.wallHp = undefined;
  if (noticed) {
    pushLog(state, `${who} smashes the door to splinters!`, 'damage');
    state.pendingAudio.push('hit');
  }
}
