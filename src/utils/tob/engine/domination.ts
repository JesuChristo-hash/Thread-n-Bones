/**
 * Caverns of Tob engine: wearing another body, and coming home from it.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { swapActorBodies } from '../tobMind';
import { type DeathKind, formatDeathEpitaph, inferDeathKind } from '../tobProps';
import { getTetherPainThreshold } from '../tobMutations';
import { refuseToDie } from './skills';
import type { TobActor, TobGameState } from './model';
import { cloneForMutation, findOpenBeside, pushLog } from './core';
import { computeFov, getStateFovRadius } from './stats';
import { handleEnemyDeath, settleLevelUps } from './combat';
import { restorePrecogAnchor } from './precog';
import { recastGolem } from './golem';

// ============================================================================
// Phase 4.4: Domination Snap-Back Helpers
// ============================================================================
/** The player's real body while their mind is elsewhere, or null when they are home. */
export function getOriginalBody(state: TobGameState): TobActor | null {
  if (state.domination?.cockpit) return state.domination.cockpit;
  const id = state.domination?.originalBodyId;
  return id ? state.enemies.find((e) => e.id === id) ?? null : null;
}

/** Whoever the player really is: their dormant body while dominating, otherwise the player actor. */
export function getPilotBody(state: TobGameState): TobActor {
  return getOriginalBody(state) ?? state.player;
}

export interface DominationStatus {
  hostName: string;
  bodyName: string;
  turnsLeft: number;
  bodyHp: number;
  bodyMaxHp: number;
  /** HP the body can still lose before pain breaks the tether. */
  painLeft: number;
  /** At a Golem's controls: no tether to run out or break. */
  golem: boolean;
}

export function getDominationStatus(state: TobGameState): DominationStatus | null {
  const body = getOriginalBody(state);
  if (!state.domination || !body) return null;
  const start = state.domination.bodyHpStart ?? body.hp;
  return {
    hostName: state.player.name,
    bodyName: body.name,
    turnsLeft: state.domination.turnsLeft,
    golem: Boolean(state.domination.golemPilot),
    bodyHp: body.hp,
    bodyMaxHp: body.maxHp,
    painLeft: Math.max(0, getTetherPainThreshold(body.maxHp) - Math.max(0, start - body.hp)),
  };
}

/**
 * cloneForMutation() deep-copies the player but only shallow-copies everyone else. An actor
 * promoted to player mid-action still shares nested objects with the previous state, so copy
 * them before the turn loop edits them.
 */
export function detachNestedRefs(actor: TobActor): TobActor {
  actor.attrs = { ...actor.attrs };
  actor.mutations = [...actor.mutations];
  actor.abilities = (actor.abilities ?? []).map((a) => ({ ...a }));
  actor.inventory = [...(actor.inventory ?? [])];
  if (actor.flasks) actor.flasks = { ...actor.flasks };
  if (actor.mealBuff) actor.mealBuff = { ...actor.mealBuff };
  if (actor.customMeal) actor.customMeal = { ...actor.customMeal };
  return actor;
}

/** Water, thirst and the last meal belong to the pilgrim, whichever side of the Golem's hatch they are on. */
export function carryProvisions(from: TobActor, to: TobActor): void {
  to.waterDrams += from.waterDrams;
  from.waterDrams = 0;
  to.thirst = from.thirst;
  from.thirst = 0;
  to.lastAteTurn = from.lastAteTurn;
  to.hungerState = from.hungerState;
  from.lastAteTurn = undefined;
  from.hungerState = undefined;
}

export function snapBackFromDomination(state: TobGameState, reason: string): boolean {
  const link = state.domination;
  if (!link) return false;
  const orig = getOriginalBody(state);
  if (!orig || orig.hp <= 0) {
    state.domination = null;
    return false;
  }
  const host = state.player;
  const hostDied = host.hp <= 0;
  const bankedXp = Math.max(0, host.xp - (link.hostXpStart ?? host.xp));
  host.xp -= bankedXp;
  if (link.golemPilot) {
    carryProvisions(host, orig);
    const spot = hostDied ? host : findOpenBeside(state, host.x, host.y, 5) ?? host;
    orig.x = spot.x;
    orig.y = spot.y;
  }

  const { nextPlayer, nextEnemies } = swapActorBodies(host, orig, state.enemies, false);
  state.player = detachNestedRefs(nextPlayer);
  state.enemies = nextEnemies;
  state.domination = null;
  // What they saw the host do, they hold against the host: the pilgrim walks away clean.
  let forgiven = 0;
  for (const e of state.enemies) {
    if (e.blamesHost !== host.id) continue;
    e.blamesHost = undefined;
    e.provoked = false;
    e.aiState = 'idle';
    e.lastSeenPlayer = null;
    forgiven++;
  }
  if (forgiven > 0) pushLog(state, `Those who saw the ${host.name} at it look for the ${host.name}, not for you.`, 'mutation');
  state.lockedTargetId = null;
  state.player.energy = Math.max(100, host.energy);

  if (hostDied) {
    state.enemies = state.enemies.filter((e) => e.id !== host.id);
    const worn = host.golem ? [] : host.bodyParts.flatMap((bp) => (!bp.severed && bp.equipped ? [bp.equipped] : []));
    for (const it of [...worn, ...host.inventory]) state.groundItems.push({ ...it, x: host.x, y: host.y });
    const backlash = Math.min(Math.max(1, Math.round(state.player.maxHp * 0.1)), Math.max(0, state.player.hp - 1));
    state.player.hp -= backlash;
    state.player.hitFlash = 1;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${backlash} BACKLASH`, color: '#e879f9' });
  } else if (link.golemPilot) {
    // Nobody was put out of it: it stands empty and falls in behind, out on the road as well.
    host.isFollower = true;
    if (state.viewMode === 'overworld') state.retinue = [...(state.retinue ?? []), host];
  } else {
    // The evicted mind needs a moment before it can act on its grudge.
    host.stunTurns = Math.max(host.stunTurns ?? 0, 2);
    host.energy = 0;
    if (host.isMerchant) {
      host.tradeRefused = true;
      host.provoked = true;
      host.provokedAt = state.turn;
      state.factionRep.merchants = (state.factionRep.merchants ?? 0) - 25;
      pushLog(
        state,
        `${host.name} realizes you puppeted their body (-25 Guild standing) and vows never to trade with you again!`,
        'damage'
      );
    }
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'RETURNED', color: '#e879f9' });
  }

  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  pushLog(state, reason, 'mutation');
  state.pendingAudio.push('mutation');
  if (bankedXp > 0) {
    state.player.xp += bankedXp;
    pushLog(state, `What you learned in the borrowed body comes home with you (+${bankedXp} XP).`, 'loot');
    settleLevelUps(state);
  }
  return true;
}

/** Ends the run, unless the body that just died was only a dominated host or inside Precognition. Returns true if it ended. */
export function killPlayer(
  state: TobGameState,
  cause: string,
  meta?: { kind?: DeathKind; killerName?: string; killerFaction?: string }
): boolean {
  if (state.gameOver) return true;
  // The blow that ended a vision may have more behind it: they were struck in a time that is gone.
  if (state.timelineReverted !== undefined) return false;
  if (restorePrecogAnchor(state, 'You foresee your own death and recoil to the fork in time!')) {
    state.timelineReverted = state.player.energy;
    return false;
  }
  if (recastGolem(state, state.player)) return false;
  if (snapBackFromDomination(state, 'Host body destroyed! Your mind snaps violently back to your original frame.')) {
    return false;
  }
  if (refuseToDie(state, cause)) return false;
  const kind = inferDeathKind(cause, meta?.kind);
  const partial = {
    kind,
    cause,
    killerName: meta?.killerName,
    killerFaction: meta?.killerFaction,
    zoneName: state.zoneName,
    depth: state.depth,
    turn: state.turn,
  };
  state.gameOver = true;
  state.deathCause = cause;
  state.deathProvenance = { ...partial, epitaph: formatDeathEpitaph(state.player.name, partial) };
  state.pendingAudio.push('death');
  return true;
}

export function markMindTrapped(state: TobGameState): void {
  state.domination = null;
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'TETHER SEVERED', color: '#ef4444' });
  pushLog(state, 'Your original body has perished! You are permanently trapped in this host.', 'damage');
}

/** Area damage sweeps dead actors away as anonymous kills; your own corpse must drop your gear first. */
export function resolveOriginalBodyDeath(state: TobGameState): void {
  const orig = getOriginalBody(state);
  if (orig && orig.hp <= 0) handleEnemyDeath(state, orig);
}

/** Breaks the tether if the empty body has been hurt badly enough, or no longer exists. */
export function checkDominationTether(state: TobGameState): void {
  if (!state.domination || state.gameOver || state.domination.cockpit) return;
  const orig = getOriginalBody(state);
  if (!orig) {
    markMindTrapped(state);
    return;
  }
  const start = state.domination.bodyHpStart;
  if (start === undefined) {
    state.domination = { ...state.domination, bodyHpStart: orig.hp };
    return;
  }
  if (orig.hp > 0 && start - orig.hp >= getTetherPainThreshold(orig.maxHp)) {
    snapBackFromDomination(state, 'Something is hurting your body! Pain hauls your mind home.');
  }
}

export function tickDominationTether(state: TobGameState): void {
  checkDominationTether(state);
  if (!state.domination || state.gameOver || state.domination.golemPilot) return;
  // Reassign rather than decrement: the previous state shares this object.
  const turnsLeft = state.domination.turnsLeft - 1;
  state.domination = { ...state.domination, turnsLeft };
  if (turnsLeft <= 0) {
    snapBackFromDomination(state, 'Domination expires. Your consciousness snaps back to your original body.');
  } else if (turnsLeft === 5) {
    pushLog(state, 'The tether to your host is fraying (5 turns left).', 'info');
  }
}

/** The tether does not reach between zones: trying to leave returns the mind instead (not for Golem cockpits). */
export function recallMindBeforeLeaving(prev: TobGameState): TobGameState | null {
  if (!prev.domination || prev.domination.golemPilot) return null;
  const state = cloneForMutation(prev);
  return snapBackFromDomination(state, 'The tether stretches past breaking at the edge of the zone, and you are dragged home.')
    ? state
    : null;
}

export function performReleaseDomination(prev: TobGameState): TobGameState {
  if (!prev.domination || prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  snapBackFromDomination(
    state,
    prev.domination.golemPilot ? 'You unseal the Golem hatch and step out.' : 'You sever the psychic tether and return to your original body.'
  );
  return state;
}
