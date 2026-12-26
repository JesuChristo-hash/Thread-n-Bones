/**
 * Caverns of Tob engine: ground about to be struck, and how companions step off it.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isVentTurn } from '../tobSump';
import type { TobActor, TobGameState } from './model';
import { MAP_W, getActorAt, idxOf, inBounds, isWalkableTile } from './core';
import { getTelegraphedTiles } from './bosses';
import { getSumpStratumHere } from './sump';
import { isFoulAirFor } from './foulAir';

/** How far a companion will walk to clear a marked blow: two steps clear a 3x3, the third is for the crowd. */
const DODGE_REACH = 3;

/**
 * Tiles where something announced is about to land: every telegraphed blow, and the Sump's heat vents with their
 * four neighbours from two turns before they breathe. The hazards tick once the turn has advanced, so a vent
 * breathing at turn t scalds whoever still stood there on their action at t - 1. Render-safe.
 */
export function getPerilTiles(state: TobGameState): Set<number> {
  const out = getTelegraphedTiles(state);
  const kind = getSumpStratumHere(state);
  const broken = Boolean(state.sump?.governorBroken);
  if (kind && kind !== 'spillway' && !state.sump?.verdict && (isVentTurn(state.turn + 1, broken) || isVentTurn(state.turn + 2, broken))) {
    state.tiles.forEach((t, i) => {
      if (t.feature !== 'heat_vent') return;
      const x = i % MAP_W;
      const y = Math.floor(i / MAP_W);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (inBounds(x + dx, y + dy)) out.add(idxOf(x + dx, y + dy));
    });
  }
  return out;
}

/**
 * Moves a companion one step along the shortest way off marked ground or out of bad air, toward the pilgrim when two ways are as
 * short. False when it stands clear, cannot move, or has nowhere to go (it may as well hit something). No RNG.
 */
export function stepOffPeril(state: TobGameState, npc: TobActor, peril: ReadonlySet<number>): boolean {
  const start = idxOf(npc.x, npc.y);
  const bad = (i: number) => peril.has(i) || isFoulAirFor(npc, state.tiles[i]);
  if (!bad(start) || (npc.pinnedTurns ?? 0) > 0 || npc.aiRole === 'turret') return false;
  const seen = new Set([start]);
  let ring: Array<{ i: number; lead: number }> = [{ i: start, lead: -1 }];
  for (let r = 0; r < DODGE_REACH && ring.length > 0; r++) {
    const next: typeof ring = [];
    for (const { i, lead } of ring) {
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = (i % MAP_W) + dx;
          const y = Math.floor(i / MAP_W) + dy;
          if ((!dx && !dy) || !inBounds(x, y)) continue;
          const n = idxOf(x, y);
          const t = state.tiles[n];
          if (seen.has(n) || !isWalkableTile(t.kind) || (t.forceWallTurns ?? 0) > 0 || (t.fireTurns ?? 0) > 0) continue;
          if (t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava' || getActorAt(state, x, y)) continue;
          seen.add(n);
          next.push({ i: n, lead: lead < 0 ? n : lead });
        }
    }
    const gap = (i: number) => Math.max(Math.abs((i % MAP_W) - state.player.x), Math.abs(Math.floor(i / MAP_W) - state.player.y));
    const clear = next.filter((s) => !bad(s.i)).sort((a, b) => gap(a.i) - gap(b.i));
    if (clear.length > 0) {
      npc.x = clear[0].lead % MAP_W;
      npc.y = Math.floor(clear[0].lead / MAP_W);
      return true;
    }
    ring = next;
  }
  return false;
}
