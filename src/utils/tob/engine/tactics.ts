/**
 * Caverns of Tob engine: targeting and the combat verbs: charge, juke, disarm.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import {
  COMBAT_VERB_DEFS,
  chebyshevDist,
  cycleLockedTargetId,
  findChargeLandingTile,
  getValidLockedTarget,
  getVisibleHostiles,
  isManufacturedWeaponName,
  pickApproachStep,
} from '../tobCombat';
import { SLIP_TURNS } from '../tobSkills';
import type { TobActor, TobGameState, TobItem } from './model';
import { attrMod, cloneForMutation, idxOf, inBounds, isHostileToPlayer, pushLog, randInt } from './core';
import { hasSkill } from './defs';
import {
  computeFov,
  getActorAV,
  getActorDV,
  getActorEffectiveAgi,
  getActorEffectiveStr,
  getStateFovRadius,
  hasCybernetic,
  refuseWhenOverburdened,
} from './stats';
import { isZoneTileWalkable } from './joinery';
import { handleEnemyDeath, resolveMeleeAttack, swapPlacesWithPlayer } from './combat';
import { advanceScheduler } from './scheduler';
import { performMoveOrAttack } from './actions';
import { getClickWalkPath } from './explore';

// ============================================================================
// Phase 5.1: Tactical Ergonomics & Spatial Melee Verbs
// ============================================================================
export function getLockedHostileTarget(state: TobGameState): TobActor | null {
  return getValidLockedTarget(state, idxOf, isHostileToPlayer);
}

export function getVisibleHostileCount(state: TobGameState): number {
  return getVisibleHostiles(state, idxOf, isHostileToPlayer).length;
}

export function performCycleTargetLock(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const next = cycleLockedTargetId(state, idxOf, isHostileToPlayer);
  if (!next) {
    state.lockedTargetId = null;
    pushLog(state, 'No visible hostiles to lock onto.', 'info');
    return state;
  }
  state.lockedTargetId = next.id;
  pushLog(
    state,
    `Target locked: ${next.name} (HP ${next.hp}/${next.maxHp} · AV ${getActorAV(next)} · DV ${getActorDV(next)}).`,
    'info'
  );
  return state;
}

export function performSetTargetLock(prev: TobGameState, targetId: string | null): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  state.lockedTargetId = targetId;
  return state;
}

export function performAttackNearest(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const locked = getValidLockedTarget(prev, idxOf, isHostileToPlayer);
  const hostiles = getVisibleHostiles(prev, idxOf, isHostileToPlayer);
  const target = locked ?? hostiles[0] ?? null;
  if (!target) {
    const s = cloneForMutation(prev);
    pushLog(s, 'No visible hostiles in range.', 'info');
    return s;
  }

  const dist = chebyshevDist(prev.player.x, prev.player.y, target.x, target.y);
  if (dist <= 1) {
    const state = cloneForMutation(prev);
    const live = state.enemies.find((e) => e.id === target.id);
    if (!live) return prev;
    state.lockedTargetId = live.id;
    resolveMeleeAttack(state, state.player, live);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const isOpen = (x: number, y: number): boolean => {
    if (!inBounds(x, y)) return false;
    const t = prev.tiles[idxOf(x, y)];
    if (!t || !isZoneTileWalkable(t)) return false;
    if (prev.enemies.some((e) => e.x === x && e.y === y)) return false;
    return true;
  };

  const step = pickApproachStep(
    prev.player.x,
    prev.player.y,
    target.x,
    target.y,
    isOpen,
    (gx, gy) => getClickWalkPath(prev, gx, gy)
  );

  if (!step) {
    const s = cloneForMutation(prev);
    s.lockedTargetId = target.id;
    pushLog(s, `No clear approach to ${target.name}.`, 'info');
    return s;
  }

  const moved = performMoveOrAttack(prev, step.x - prev.player.x, step.y - prev.player.y);
  if (moved !== prev) {
    moved.lockedTargetId = target.id;
  }
  return moved;
}

export function performCharge(
  prev: TobGameState,
  targetX?: number,
  targetY?: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const tooHeavy = refuseWhenOverburdened(prev, 'Charge');
  if (tooHeavy) return tooHeavy;
  const cd = prev.player.combatCooldowns?.charge ?? 0;
  if (cd > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Charge is on cooldown (${cd}t).`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  let target: TobActor | undefined;
  if (targetX != null && targetY != null) {
    target = state.enemies.find((e) => e.x === targetX && e.y === targetY && e.hp > 0);
  } else {
    const locked = getValidLockedTarget(state, idxOf, isHostileToPlayer);
    if (locked && chebyshevDist(state.player.x, state.player.y, locked.x, locked.y) >= 2 && chebyshevDist(state.player.x, state.player.y, locked.x, locked.y) <= 5) {
      target = locked;
    } else {
      target = getVisibleHostiles(state, idxOf, isHostileToPlayer).find((h) => {
        const d = chebyshevDist(state.player.x, state.player.y, h.x, h.y);
        return d >= 2 && d <= 5;
      });
    }
  }

  if (!target) {
    pushLog(state, 'Charge requires a hostile target 2–5 tiles away.', 'info');
    return state;
  }

  const landing = findChargeLandingTile(
    state.player.x,
    state.player.y,
    target.x,
    target.y,
    (x, y) => {
      if (!inBounds(x, y)) return false;
      const t = state.tiles[idxOf(x, y)];
      if (!t || !isZoneTileWalkable(t) || t.kind === 'shrine') return false;
      if (state.enemies.some((e) => e.x === x && e.y === y)) return false;
      return true;
    }
  );

  if (!landing) {
    pushLog(state, `Charge path to ${target.name} is obstructed or out of range (2–5 tiles).`, 'info');
    return state;
  }

  state.player.x = landing.x;
  state.player.y = landing.y;
  state.lockedTargetId = target.id;
  state.player.combatCooldowns = { ...(state.player.combatCooldowns ?? {}), charge: COMBAT_VERB_DEFS.charge.cooldown };
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  const hasTreads = hasCybernetic(state.player, 'hydraulic_treads');
  const chargePV = hasTreads ? 4 : 2;
  state.recentPopups.push({ x: target.x, y: target.y, text: `CHARGE +${chargePV}PV`, color: '#facc15' });
  pushLog(
    state,
    hasTreads
      ? `Your Hydraulic Treads thunder into ${target.name} (+${chargePV} PV + piston impact)!`
      : `You CHARGE across the floor into ${target.name} (+2 PV)!`,
    'crit'
  );
  if (hasTreads && target.hp > 0) {
    const impact = randInt(state, 1, 6);
    target.hp -= impact;
    target.hitFlash = 1;
    state.recentPopups.push({ x: target.x, y: target.y, text: `-${impact} TREAD`, color: '#38bdf8' });
    if (target.hp <= 0) handleEnemyDeath(state, target, state.player);
  }
  if (target.hp > 0) resolveMeleeAttack(state, state.player, target, chargePV, true);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performJuke(prev: TobGameState, dx: number, dy: number): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const tooHeavy = refuseWhenOverburdened(prev, 'Juke');
  if (tooHeavy) return tooHeavy;
  const cd = prev.player.combatCooldowns?.juke ?? 0;
  if (cd > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Juke is on cooldown (${cd}t).`, 'info');
    return s;
  }

  const nx = prev.player.x + dx;
  const ny = prev.player.y + dy;
  if (!inBounds(nx, ny)) return prev;
  const tile = prev.tiles[idxOf(nx, ny)];
  if (!tile || !isZoneTileWalkable(tile)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot Juke into solid rock.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const occupant = state.enemies.find((e) => e.x === nx && e.y === ny);
  if (occupant) {
    swapPlacesWithPlayer(state, occupant);
    pushLog(state, `You JUKE and swap places with ${occupant.name} (free action)!`, 'combat');
  } else {
    state.player.x = nx;
    state.player.y = ny;
    pushLog(state, 'You JUKE cleanly into position (free action)!', 'combat');
  }

  state.player.combatCooldowns = { ...(state.player.combatCooldowns ?? {}), juke: Math.ceil(COMBAT_VERB_DEFS.juke.cooldown / (hasSkill(state.player, 'ac_slip') ? 2 : 1)) };
  if (hasSkill(state.player, 'ac_slip')) state.player.skillTurns = { ...state.player.skillTurns, ac_slip: SLIP_TURNS };
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'JUKE', color: '#38bdf8' });
  state.pendingAudio.push('step');
  return state;
}

export function performDisarm(
  prev: TobGameState,
  targetX?: number,
  targetY?: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const cd = prev.player.combatCooldowns?.disarm ?? 0;
  if (cd > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Disarm is on cooldown (${cd}t).`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  let target: TobActor | undefined;
  if (targetX != null && targetY != null) {
    target = state.enemies.find(
      (e) => e.x === targetX && e.y === targetY && e.hp > 0 && chebyshevDist(state.player.x, state.player.y, e.x, e.y) <= 1
    );
  } else {
    const locked = getValidLockedTarget(state, idxOf, isHostileToPlayer);
    if (locked && chebyshevDist(state.player.x, state.player.y, locked.x, locked.y) <= 1) {
      target = locked;
    } else {
      target = getVisibleHostiles(state, idxOf, isHostileToPlayer).find(
        (h) => chebyshevDist(state.player.x, state.player.y, h.x, h.y) <= 1
      );
    }
  }

  if (!target) {
    pushLog(state, 'Disarm requires an adjacent enemy.', 'info');
    return state;
  }
  if (hasCybernetic(target, 'stabilizer_arm_locks')) {
    pushLog(state, `${target.name}'s Stabilizer Arm Locks refuse to release their weapon!`, 'info');
    state.recentPopups.push({ x: target.x, y: target.y, text: 'LOCKED', color: '#facc15' });
    return state;
  }

  state.lockedTargetId = target.id;
  state.player.combatCooldowns = { ...(state.player.combatCooldowns ?? {}), disarm: COMBAT_VERB_DEFS.disarm.cooldown };

  const atkRoll = randInt(state, 1, 20) + attrMod(getActorEffectiveAgi(state.player)) + 3;
  const defDC = 10 + attrMod(getActorEffectiveStr(target)) + Math.floor(target.level / 2);

  if (atkRoll < defDC) {
    state.recentPopups.push({ x: target.x, y: target.y, text: 'RESIST', color: '#94a3b8' });
    pushLog(state, `Your Disarm attempt against ${target.name} fails (${atkRoll} vs DC ${defDC}).`, 'info');
    state.pendingAudio.push('miss');
  } else {
    const armedPart = target.bodyParts.find(
      (bp) => !bp.severed && bp.slot === 'hand' && bp.equipped && bp.equipped.kind === 'weapon'
    );
    if (armedPart && armedPart.equipped) {
      const dropped: TobItem = { ...armedPart.equipped, x: target.x, y: target.y };
      armedPart.equipped = null;
      state.groundItems.push(dropped);
      state.recentPopups.push({ x: target.x, y: target.y, text: 'DISARMED!', color: '#f97316' });
      pushLog(state, `You DISARM ${target.name}! Their ${dropped.name} clatters to the floor!`, 'loot');
      state.pendingAudio.push('crit');
    } else if (isManufacturedWeaponName(target.naturalWeapon.name)) {
      const nw = target.naturalWeapon;
      const dropped: TobItem = {
        id: `disarm_${state.nextId++}`,
        name: nw.name,
        kind: 'weapon',
        slot: 'hand',
        glyph: '/',
        color: '#fbbf24',
        diceCount: nw.diceCount,
        diceSides: nw.diceSides,
        basePV: nw.basePV,
        maxPV: nw.maxPV,
        hitBonus: 1,
        weight: 4,
        valueDrams: Math.max(12, nw.basePV * 8 + nw.diceSides * 2),
        x: target.x,
        y: target.y,
        description: `Wrenched straight from ${target.name}'s grip.`,
      };
      target.naturalWeapon = {
        name: 'Unarmed Fists',
        diceCount: 1,
        diceSides: 3,
        basePV: 1,
        maxPV: 2,
      };
      state.groundItems.push(dropped);
      state.recentPopups.push({ x: target.x, y: target.y, text: 'DISARMED!', color: '#f97316' });
      pushLog(state, `You rip ${dropped.name} straight out of ${target.name}'s grip and drop it at their feet!`, 'loot');
      state.pendingAudio.push('crit');
    } else {
      target.stunTurns = Math.max(target.stunTurns ?? 0, 1);
      state.recentPopups.push({ x: target.x, y: target.y, text: 'STAGGER', color: '#f59e0b' });
      pushLog(state, `${target.name}'s ${target.naturalWeapon.name} cannot be disarmed, but you stagger them!`, 'combat');
      state.pendingAudio.push('hit');
    }
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
