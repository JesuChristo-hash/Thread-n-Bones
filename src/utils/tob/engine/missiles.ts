/**
 * Caverns of Tob engine: missile weapons and the one line-of-fire rule (checkShot).
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { getItemMods } from '../tobArtifacts';
import type { ShotStyle } from '../tobEffects';
import { areActorsHostile } from '../tobFactions';
import { buildEffectiveFactionRep } from '../tobHistory';
import { traceShot } from '../tobLineOfFire';
import { getMultipleLegsProfile } from '../tobMutations';
import type { GridPoint } from '../tobPathfinding';
import { getRustPenalty } from '../tobRust';
import { AIM_HIT, AIM_PV, PIN_TURNS } from '../tobSkills';
import { SHOT_NOISE, isQuietMissile } from '../tobStealth';
import { getTeethBonus } from '../tobTeeth';
import { EYE_FREE_SHOT_CHANCE, EYE_STAGGER_ENERGY, EYE_STAGGER_RANGE } from '../tobVows';
import type { AmmoKind, TileKind, TobActor, TobGameState, TobItem } from './model';
import {
  MAP_H,
  MAP_W,
  attrMod,
  bindStateMap,
  cloneForMutation,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isOpaqueTile,
  nextRand,
  pushLog,
  randInt,
} from './core';
import { AMMO_LABELS, hasSkill } from './defs';
import {
  type WeaponProfile,
  computeFov,
  getActorAV,
  getActorDV,
  getActorEffectiveAgi,
  getBaseMutationRank,
  getMissileAmmoKind,
  getShotsLeft,
  getStateFovRadius,
  hasCybernetic,
  refuseWhenOverburdened,
  spendShot,
} from './stats';
import { makeNoise } from './stealth';
import { registerAssault } from './crime';
import { endPhaseOnStrike, handleEnemyDeath, isOutOfPhaseWith, resolveSingleWeaponSwing } from './combat';
import { killPlayer } from './domination';
import { advanceScheduler } from './scheduler';
import { triggerCustomMealEffect } from './cooking';
import { soakWard } from './vows';
import { isAimed, restSkill } from './skills';

// ============================================================================
// Sprint & Missile Weapon Firing (Tier 1)
// ============================================================================
export const MISSILE_STREAKS: Record<AmmoKind, string> = { arrow: '#e7dcc0', slug: '#fbbf24', cell: '#67e8f9' };

/** A missile weapon as this shooter handles it. Shared by the pilgrim and armed companions. */
function getMissileProfile(shooter: TobActor, missile: TobItem): WeaponProfile {
  const hasStabilizer = hasCybernetic(shooter, 'stabilizer_arm_locks');
  const rust = getRustPenalty(missile);
  return {
    name: missile.name,
    diceCount: missile.diceCount ?? 1,
    diceSides: missile.diceSides ?? 6,
    dmgBonus: (missile.dmgBonus ?? 0) - rust.dmg,
    pv: Math.max(1, (missile.basePV ?? 5) + (hasStabilizer ? 2 : 0) + (hasSkill(shooter, 'ar_deep_draw') ? 1 : 0) + (isAimed(shooter) ? AIM_PV : 0) + (shooter.vow === 'eye' ? Math.max(0, Math.floor(attrMod(getActorEffectiveAgi(shooter)) / 2)) : 0) - rust.pv),
    hitBonus:
      (missile.hitBonus ?? 1) +
      (hasSkill(shooter, 'ar_steady_aim') ? 1 : 0) +
      (isAimed(shooter) ? AIM_HIT : 0) +
      (hasCybernetic(shooter, 'optical_bioscanner') ? 2 : 0) +
      (hasStabilizer ? 2 : 0) +
      (shooter.mutations.includes('lantern_eyes') ? 1 : 0) +
      shooter.bodyParts.reduce((n, bp) => n + (bp.severed ? 0 : bp.equipped?.aimBonus ?? 0), 0) -
      (shooter.defects?.includes('palsied_hands') ? 2 : 0),
    canDismember: Boolean(missile.canDismember),
    mods: getItemMods(missile),
    expandedCrit: hasStabilizer || hasSkill(shooter, 'ar_sharpshooter'),
    isMissile: true,
  };
}

/** One pull of the trigger: every shot of the volley is paid for and rolled on its own, until the foe or the pouch gives out. */
export function looseVolley(state: TobGameState, shooter: TobActor, target: TobActor): void {
  const volley = Math.max(1, getPlayerMissileWeapon(shooter)?.volley ?? 1);
  for (let i = 0; i < volley; i++) {
    const missile = getPlayerMissileWeapon(shooter);
    if (!missile || getShotsLeft(shooter, missile) <= 0 || target.hp <= 0 || state.gameOver) return;
    const eye = shooter.isPlayer && shooter.vow === 'eye';
    if (!eye || nextRand(state) >= EYE_FREE_SHOT_CHANCE) spendShot(shooter, missile);
    const hpBefore = target.hp;
    resolveSingleWeaponSwing(state, shooter, target, getMissileProfile(shooter, missile), false);
    const far = Math.max(Math.abs(target.x - shooter.x), Math.abs(target.y - shooter.y)) >= EYE_STAGGER_RANGE;
    // One stagger a volley, and none for a boss: its telegraphs must fire when they say.
    if (eye && i === 0 && far && !target.isBoss && target.hp > 0 && target.hp < hpBefore) target.energy -= EYE_STAGGER_ENERGY;
  }
}

export function getPlayerMissileWeapon(player: TobActor): TobItem | null {
  const slot = player.bodyParts.find((bp) => bp.slot === 'missile' && !bp.severed);
  return slot?.equipped ?? null;
}

export function performToggleSprint(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (prev.player.sprintTurns > 0) return prev;
  const tooHeavy = refuseWhenOverburdened(prev, 'Sprint');
  if (tooHeavy) return tooHeavy;
  if (prev.player.sprintCooldown > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Sprint is on cooldown (${prev.player.sprintCooldown} turns).`, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const legBonus = state.player.mutations.includes('multiple_legs')
    ? getMultipleLegsProfile(getBaseMutationRank(state.player, 'multiple_legs')).sprintBonusTurns
    : 0;
  const sprintDur = 6 + legBonus;
  state.player.sprintTurns = sprintDur;
  state.player.sprintCooldown = 20;
  pushLog(state, `You break into a Sprint (+100 Move Speed for ${sprintDur} turns)!`, 'system');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SPRINT!', color: '#5eead4' });
  state.pendingAudio.push('step');
  return state;
}

export function performFireMissile(
  prev: TobGameState,
  targetX: number,
  targetY: number,
  /** Pinning Shot: a wound roots the foe where it stands. */
  pin = false
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const missile = getPlayerMissileWeapon(prev.player);
  if (!missile) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You have no missile weapon equipped.', 'info');
    return s;
  }
  const ammoKind = getMissileAmmoKind(missile);
  if (getShotsLeft(prev.player, missile) <= 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Out of ${AMMO_LABELS[ammoKind]} for ${missile.name}!`, 'damage');
    return s;
  }
  if (prev.visible[idxOf(targetX, targetY)] !== 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Target is outside your line of sight.', 'info');
    return s;
  }

  const target = prev.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (!target) {
    const s = cloneForMutation(prev);
    pushLog(s, 'No creature stands on that tile.', 'info');
    return s;
  }
  const shot = checkShot(prev, prev.player, targetX, targetY);
  if (shot.verdict === 'wall' || shot.verdict === 'friend') {
    const s = cloneForMutation(prev);
    pushLog(s, `No clear shot at the ${target.name}: ${shot.what} is in the way.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const liveTarget = state.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (liveTarget) state.lockedTargetId = liveTarget.id;
  state.pendingAudio.push('fire');

  const struckId = shot.blocker?.id ?? target.id;
  const defender = state.enemies.find((e) => e.id === struckId)!;
  if (shot.blocker) pushLog(state, `The ${defender.name} stands between you and the ${target.name}.`, 'info');
  noteShot(state, state.player, defender, 'bolt', MISSILE_STREAKS[ammoKind]);
  // Quirk batch 6: anything but a bow, sling or thrown thing is heard: stealth ends for all in earshot.
  if (!isQuietMissile(missile.name)) makeNoise(state, state.player.x, state.player.y, SHOT_NOISE, true);
  if (!defender.isFollower && !defender.isDormantBody && !isHostileToPlayer(state, defender)) {
    registerAssault(state, defender);
  }

  defender.struck = true;
  const hpBefore = defender.hp;
  looseVolley(state, state.player, defender);
  if (state.player.skillTurns?.ar_steady_aim) delete state.player.skillTurns.ar_steady_aim;
  if (pin) {
    restSkill(state.player, 'ar_deep_draw');
    if (defender.hp > 0 && defender.hp < hpBefore && !defender.isBoss) {
      defender.pinnedTurns = Math.max(defender.pinnedTurns ?? 0, PIN_TURNS);
      pushLog(state, `The shot pins the ${defender.name} where it stands (${PIN_TURNS} turns).`, 'crit');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'PINNED', color: '#67e8f9' });
    }
  }
  endPhaseOnStrike(state, state.player);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/**
 * Ranged fair play: NPC sight is a Bresenham line while the pilgrim's is a round shadowcast, so the two
 * can disagree. A shooter may only fire on the pilgrim from a tile the pilgrim's own eyes can reach.
 * Recomputed from the live position, because `state.visible` is still last turn's while NPCs act.
 */
export function hasFairShot(state: TobGameState, shooter: TobActor, target: TobActor): boolean {
  if (!target.isPlayer) return true;
  const seen = new Uint8Array(MAP_W * MAP_H);
  computeFov(state.tiles, target.x, target.y, getStateFovRadius(state), seen, new Uint8Array(MAP_W * MAP_H));
  return seen[idxOf(shooter.x, shooter.y)] === 1;
}

// ============================================================================
// Phase 16: Line of fire, one rule for every shooter
// ============================================================================
export interface ShotCheck {
  /** Tiles crossed after the shooter's own, ending on the target or on whatever is in the way. */
  path: GridPoint[];
  /** 'foe': an enemy of the shooter stands in the line and takes the shot. 'friend' and 'wall' spoil it. */
  verdict: 'clear' | 'wall' | 'friend' | 'foe';
  blocker?: TobActor;
  /** What is in the way, for messages: "a wall", "Warden Ysolde". Empty when clear. */
  what: string;
}

const SHOT_WALL_NAMES: Partial<Record<TileKind, string>> = {
  door: 'a shut door',
  pillar: 'a pillar',
  vault_door: 'a vault door',
};

/**
 * Traces a shot over the live map. Bolts stop at walls, force walls and bodies; a beam of light passes through
 * force walls; a lobbed throw clears bodies but not walls. Symmetric: whoever can shoot you, you can shoot back.
 */
export function checkShot(
  state: TobGameState,
  shooter: TobActor,
  tx: number,
  ty: number,
  style: ShotStyle = 'bolt'
): ShotCheck {
  bindStateMap(state);
  const bodies = new Map<number, TobActor>();
  if (style !== 'lob') {
    for (const a of [state.player, ...state.enemies]) {
      if (a.id !== shooter.id && a.hp > 0 && !isOutOfPhaseWith(a, shooter)) bodies.set(idxOf(a.x, a.y), a);
    }
  }
  const { path, stop } = traceShot(shooter.x, shooter.y, tx, ty, (x, y) => {
    if (!inBounds(x, y)) return 'wall';
    const t = state.tiles[idxOf(x, y)];
    if (isOpaqueTile(t.kind) || (style !== 'beam' && (t.forceWallTurns ?? 0) > 0)) return 'wall';
    return bodies.has(idxOf(x, y)) ? 'body' : null;
  });
  if (!stop) return { path, verdict: 'clear', what: '' };
  const end = path[path.length - 1];
  if (stop === 'wall') {
    const t = inBounds(end.x, end.y) ? state.tiles[idxOf(end.x, end.y)] : null;
    return { path, verdict: 'wall', what: t && !isOpaqueTile(t.kind) ? 'a force wall' : (t && SHOT_WALL_NAMES[t.kind]) || 'a wall' };
  }
  const blocker = bodies.get(idxOf(end.x, end.y))!;
  const foe = shooter.isPlayer
    ? isHostileToPlayer(state, blocker)
    : areActorsHostile(shooter, blocker, buildEffectiveFactionRep(state.factionRep, state.player, state.sultans));
  return { path, verdict: foe ? 'foe' : 'friend', blocker, what: blocker.isPlayer ? 'you' : blocker.name };
}

/** The visible hostile an aiming cursor should start on: a clear shot first, then the nearest. */
export function getAimCandidate(state: TobGameState, style?: ShotStyle): TobActor | undefined {
  const p = state.player;
  return state.enemies
    .filter((e) => e.hp > 0 && state.visible[idxOf(e.x, e.y)] === 1 && isHostileToPlayer(state, e))
    .map((e) => ({
      e,
      spoiled: style && checkShot(state, p, e.x, e.y, style).verdict !== 'clear' ? 1 : 0,
      d: Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)),
    }))
    .sort((a, b) => a.spoiled - b.spoiled || a.d - b.d)[0]?.e;
}

export function noteShot(state: TobGameState, from: GridPoint, to: GridPoint, style: ShotStyle, color: string): void {
  state.recentShots = [...(state.recentShots ?? []), { x0: from.x, y0: from.y, x1: to.x, y1: to.y, style, color }];
}

/** An NPC looses a bolt only when the pilgrim could see it coming and nothing at all stands between. */
export function hasClearShot(state: TobGameState, shooter: TobActor, target: TobActor): boolean {
  return checkShot(state, shooter, target.x, target.y).verdict === 'clear' && hasFairShot(state, shooter, target);
}

export function fireEnemyBolt(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  boltName: string,
  diceCount: number,
  diceSides: number,
  dmgBonus: number,
  isThermal: boolean
): void {
  const isPlayerInvolved =
    attacker.isPlayer || defender.isPlayer || Boolean(attacker.isFollower) || Boolean(defender.isFollower);
  const isObserved =
    isPlayerInvolved ||
    state.visible[idxOf(attacker.x, attacker.y)] === 1 ||
    state.visible[idxOf(defender.x, defender.y)] === 1;

  if (isObserved) {
    state.pendingAudio.push('fire');
    noteShot(state, attacker, defender, 'bolt', isThermal ? '#f87171' : '#fbbf24');
  }
  if (isOutOfPhaseWith(defender, attacker)) {
    if (isObserved) {
      pushLog(
        state,
        `The ${attacker.name}'s ${boltName} passes through ${defender.isPlayer ? 'your' : `the ${defender.name}'s`} phase-shifted body.`,
        'mutation'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'OUT OF PHASE', color: '#c084fc' });
    }
    return;
  }
  if (defender.isPlayer && (defender.forceBubbleTurns ?? 0) > 0) {
    pushLog(state, `Your Force Bubble vaporizes the ${attacker.name}'s ${boltName}!`, 'mutation');
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'BUBBLE', color: '#22d3ee' });
    return;
  }

  const targetDV = getActorDV(defender);
  const teeth = getTeethBonus(attacker.isPlayer ? 0 : attacker.teeth ?? 0);
  const roll = randInt(state, 1, 20) + attrMod(getActorEffectiveAgi(attacker)) + 2 + teeth.hit;
  if (roll < targetDV) {
    if (isObserved) {
      pushLog(state, `The ${attacker.name}'s ${boltName} streaks past ${defender.isPlayer ? 'you' : `the ${defender.name}`}!`, 'info');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'DODGE', color: '#94a3b8' });
    }
    return;
  }

  let dmg = dmgBonus + teeth.dmg;
  for (let i = 0; i < diceCount; i++) dmg += randInt(state, 1, diceSides);
  dmg = Math.max(1, dmg - Math.floor(getActorAV(defender) / 3));
  if (defender.isPlayer && defender.vow === 'iron') dmg = Math.max(1, Math.ceil(dmg / 2));
  dmg = soakWard(state, defender, dmg);
  defender.hp -= dmg;
  defender.hitFlash = 1;
  if (isThermal) {
    defender.temp = (defender.temp ?? 25) + 25;
    if (defender.isPlayer) triggerCustomMealEffect(state, 'on_fire_damage');
  }
  if (isObserved) {
    pushLog(
      state,
      `The ${attacker.name} blasts ${defender.isPlayer ? 'you' : `the ${defender.name}`} with a ${boltName} for ${dmg} damage!`,
      defender.isPlayer ? 'damage' : 'combat'
    );
    state.recentPopups.push({ x: defender.x, y: defender.y, text: `-${dmg}${isThermal ? ' LASER' : ''}`, color: '#38bdf8' });
    if (isPlayerInvolved) state.pendingAudio.push(defender.isPlayer ? 'hurt' : 'hit');
  }
  if (defender.isPlayer && defender.hp <= 0) {
    killPlayer(
      state,
      `${isThermal ? 'Incinerated' : 'Struck down'} by ${/^The |['’]s /.test(attacker.name) ? '' : 'a '}${attacker.name} in ${state.zoneName}`,
      { kind: isThermal ? 'laser' : 'melee', killerName: attacker.name, killerFaction: attacker.faction }
    );
  } else if (!defender.isPlayer && defender.hp <= 0) {
    handleEnemyDeath(state, defender, attacker);
  }
}
