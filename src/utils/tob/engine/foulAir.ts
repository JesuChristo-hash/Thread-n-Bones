/**
 * Caverns of Tob engine: clouds of gas let out by breached walls and burst puffers, and what a wound leaves behind.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { unwrapActorBaseName } from '../tobActorSprites';
import { feudRoll } from '../tobFeuds';
import { BRINE_PALSY_CHANCE, CLOUDS, FIREDAMP_MIN_DEPTH, FIREDAMP_ODDS, SMOKE_ASH_CHANCE, VAULT_GAS_ODDS, WOUND_DRAIN_MAX, WOUND_TAINT, WOUND_TOUGHNESS_FLOOR, breathesGas } from '../tobFoulAir';
import { type GasKind, getGasKind } from '../tobMatter';
import { applyStatDrain, getStatDrain } from '../tobWildcards';
import type { TileCell, TobActor, TobGameState } from './model';
import { MAP_W, idxOf, inBounds, isWalkableTile, nextRand, pushLog } from './core';
import { getDiseaseExposureChance, hasCybernetic, hasRespiratorGear } from './stats';
import { getSumpStratumHere } from './sump';
import { infectActorCondition } from './body';

const AROUND: Array<[number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];

/** Whether this creature, standing in the tile's gas, would be hurt by it. Render-safe. */
export function isFoulAirFor(a: TobActor, tile: TileCell): boolean {
  const kind = getGasKind(tile);
  if (kind === null || (a.phaseTurns ?? 0) > 0 || (a.forceBubbleTurns ?? 0) > 0 || a.golem || hasCybernetic(a, 'filter_lung')) return false;
  if (kind === 'corrosive') return !a.mutations.includes('corrosive_gas');
  return !a.isBoss && breathesGas(a.faction, kind) && !hasRespiratorGear(a);
}

/** Lets a cloud out at (x, y): over open ground only, never through a wall, never thinning a corrosive cloud. */
function releaseCloud(state: TobGameState, x: number, y: number, gasKind: GasKind, radius: number, turns: number): void {
  const seen = new Set([idxOf(x, y)]);
  let ring = [idxOf(x, y)];
  for (let r = 0; r <= radius; r++) {
    const next: number[] = [];
    for (const i of ring) {
      const t = state.tiles[i];
      if (getGasKind(t) !== 'corrosive') {
        t.gasKind = gasKind;
        t.gasTurns = Math.max(t.gasTurns ?? 0, turns);
        t.gasDmg = 0;
      }
      for (const [dx, dy] of AROUND) {
        const nx = (i % MAP_W) + dx;
        const ny = Math.floor(i / MAP_W) + dy;
        if (!inBounds(nx, ny)) continue;
        const n = idxOf(nx, ny);
        if (seen.has(n) || !isWalkableTile(state.tiles[n].kind)) continue;
        seen.add(n);
        next.push(n);
      }
    }
    ring = next;
  }
}

/** The air behind a wall or vault door that has just come down. Which ones hold gas is a hash of the seed and the place. */
export function ventBreach(state: TobGameState, x: number, y: number, was: { vault: boolean; stone: boolean }): void {
  if (state.viewMode !== 'local' || state.depth < 1 || getSumpStratumHere(state)) return;
  const roll = (salt: string) => feudRoll(state.seed, state.owX, state.owY, state.depth, `${salt}:${x},${y}`);
  if (was.vault && roll('vault-gas') % VAULT_GAS_ODDS === 0) {
    releaseCloud(state, x, y, CLOUDS.vault.kind, CLOUDS.vault.radius, CLOUDS.vault.turns);
    pushLog(state, 'The vault breathes out: sweet, heavy air, sealed in to keep thieves. Your eyelids drag. Get clear of it.', 'damage');
  } else if (was.stone && state.depth >= FIREDAMP_MIN_DEPTH && roll('firedamp') % FIREDAMP_ODDS === 0) {
    releaseCloud(state, x, y, CLOUDS.firedamp.kind, CLOUDS.firedamp.radius, CLOUDS.firedamp.turns);
    pushLog(state, 'Firedamp hisses out of the broken stone. Harmless to breathe; one flame would light all of it.', 'damage');
  }
}

/** A Spore Puffer's sac bursts when it dies. */
export function burstPuffer(state: TobGameState, dead: TobActor): void {
  if (dead.isTemporalClone || unwrapActorBaseName(dead.name) !== 'Spore Puffer') return;
  releaseCloud(state, dead.x, dead.y, CLOUDS.puffer.kind, CLOUDS.puffer.radius, CLOUDS.puffer.turns);
  if (state.visible[idxOf(dead.x, dead.y)] === 1) pushLog(state, `The ${dead.name}'s sac bursts. Poison hangs in the air where it fell.`, 'damage');
}

/** After a wound to the pilgrim: what the creature that dealt it leaves behind. Draws from the RNG only when it could. */
export function taintWound(state: TobGameState, attacker: TobActor, victim: TobActor): void {
  if (!victim.isPlayer || victim.golem || victim.hp <= 0) return;
  const taint = WOUND_TAINT[unwrapActorBaseName(attacker.name)];
  if (!taint) return;
  if (taint.drain && getStatDrain(victim, taint.drain) >= WOUND_DRAIN_MAX) return;
  if (taint.condition && victim.conditions?.some((c) => c.id === taint.condition)) return;
  if ((taint.condition === 'ash_lung' || taint.condition === 'glowcrust') && (hasRespiratorGear(victim) || hasCybernetic(victim, 'filter_lung'))) return;
  if (nextRand(state) >= Math.max(taint.chance * WOUND_TOUGHNESS_FLOOR, getDiseaseExposureChance(victim, taint.chance))) return;
  pushLog(state, taint.line, 'damage');
  if (taint.condition) infectActorCondition(state, victim, taint.condition);
  if (taint.drain) {
    applyStatDrain(victim, taint.drain, 1);
    const stat = taint.drain.toUpperCase();
    pushLog(state, `Marrow drain: -1 ${stat} until it is cured.`, 'damage');
    state.recentPopups.push({ x: victim.x, y: victim.y, text: `-1 ${stat}`, color: '#f43f5e' });
  }
}

/** Raw brackish water, now and then, leaves salt in the joints. */
export function riskBrinePalsy(state: TobGameState): void {
  if (state.player.conditions?.some((c) => c.id === 'salt_palsy')) return;
  if (nextRand(state) < getDiseaseExposureChance(state.player, BRINE_PALSY_CHANCE)) infectActorCondition(state, state.player, 'salt_palsy');
}

/** Smoke: something burned out within a step of the pilgrim this turn. */
export function breatheSmoke(state: TobGameState, burnedOut: readonly number[]): void {
  const p = state.player;
  if (p.golem || p.conditions?.some((c) => c.id === 'ash_lung') || hasRespiratorGear(p) || hasCybernetic(p, 'filter_lung') || (p.forceBubbleTurns ?? 0) > 0) return;
  if (!burnedOut.some((i) => Math.abs((i % MAP_W) - p.x) <= 1 && Math.abs(Math.floor(i / MAP_W) - p.y) <= 1)) return;
  if (nextRand(state) < getDiseaseExposureChance(p, SMOKE_ASH_CHANCE)) infectActorCondition(state, p, 'ash_lung');
}
