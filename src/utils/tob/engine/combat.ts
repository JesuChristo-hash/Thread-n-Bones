/**
 * Caverns of Tob engine: melee, penetration, dismemberment, experience, and every death (handleEnemyDeath).
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { WeaponModKind } from '../tobArtifacts';
import { isRapidAdvanceLevel } from '../tobBody';
import { isArcActor, isReckoner } from '../tobCompanionArc';
import { noteSideNpcDeath } from './sideQuests';
import { GLIMMER_HUNTER_EGO_CHANCE } from '../tobPrecog';
import { describeSeveredLimb, isPluralLimbLabel } from '../tobAnatomy';
import { buildSeveredFaceMeta } from '../tobBuilds';
import { LIMB_GUARD_TURNS, getSeverChance, rollQudPenetrations } from '../tobCombat';
import { leavesCorpse } from '../tobCorpses';
import { getKillRepCost } from '../tobCrime';
import { canPierceForceBubble, isChromePyramid } from '../tobEndgame';
import { ALL_NON_PLAYER_FACTIONS, getFactionDisplayName } from '../tobFactions';
import { getFeudAid } from '../tobFeuds';
import { isConductiveLiquid } from '../tobLiquids';
import {
  findPhaseExit,
  getDischargeStunChance,
  getElectricalProfile,
  getMentalMirrorProfile,
  getPhasingProfile,
  getRecallXpMultiplier,
} from '../tobMutations';
import { describeTownGrudge } from '../tobQuests';
import { getRustTouchChance } from '../tobRust';
import { FIGHT_NOISE } from '../tobStealth';
import { VOW_MIN_LEVEL } from '../tobVows';
import type { Attributes, BodyPartSlot, LogTone, TobActor, TobGameState, TobItem } from './model';
import {
  MAP_H,
  MAP_W,
  attrMod,
  cloneForMutation,
  getActorAt,
  idxOf,
  isHostileToPlayer,
  isWalkableTile,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
  recordChronicleMilestone,
} from './core';
import { MUTATION_DEFS, hasSkill, isBelowHpFraction } from './defs';
import { ITEM_TEMPLATES } from './itemTemplates';
import {
  type WeaponProfile,
  applyWillpowerCooldown,
  computeLevelUpSpGain,
  getActorAV,
  getActorDV,
  getActorEffectiveAgi,
  getActorWeapons,
  getBaseMutationRank,
  getEffectiveMutationRank,
  getMutationRank,
  getOffhandTerms,
  hasCybernetic,
  hasEquippedWeaponClass,
  resolveMentalContest,
  rollStrengthKnockbackResist,
  rustActorGear,
  rustWieldedWeapon,
} from './stats';
import { syncRankPools } from './chemistry';
import { createItemFromTemplate, pickWeightedItemTemplate } from './items';
import { isZoneTileWalkable } from './joinery';
import { getTownGrudgeDays } from './quests';
import { noteQuarryKill, noteQuarryLostToWild } from './contracts';
import { patchSump } from './act3';
import { getSumpStratumHere } from './sump';
import { burstPuffer, taintWound } from './foulAir';
import { isCherub } from './bosses';
import { makeNoise } from './stealth';
import { isBraced } from './held';
import { registerAssault, reportCrime } from './crime';
import { noteShot } from './missiles';
import { getPilotBody, killPlayer, markMindTrapped } from './domination';
import { getCompanionWorn } from './companions';
import { corpseSourceOf, dropCorpse } from './corpses';
import { triggerCustomMealEffect } from './cooking';
import { triggerUnstableGenomeMutation } from './growth';
import { answerMiss, shockAttacker, soakWard, supOnWound } from './vows';
import { handleReckonerDeath, handleTallyDefeat } from './companionArc';
import { feedGolem, markGolemBlow, recastGolem } from './golem';

// ============================================================================
// Combat & Dismemberment
// ============================================================================
function rollExplodingD10Minus2(state: { rngState: number }): number {
  let total = 0;
  for (let guard = 0; guard < 8; guard++) {
    const r = randInt(state, 1, 10) - 2;
    total += r;
    if (r < 8) break;
  }
  return total;
}

function rollPenetrations(
  state: { rngState: number },
  pv: number,
  av: number,
  maxPV?: number,
  isVibro = false,
  bonusPV = 0
): number {
  return rollQudPenetrations(
    (min, max) => randInt(state, min, max),
    pv,
    av,
    maxPV,
    isVibro,
    bonusPV
  );
}

export function attemptDismember(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor
): void {
  const intact = defender.bodyParts.filter((bp) => bp.severable && !bp.severed);
  if (intact.length === 0) return;

  const victimLimb = pickOne(state, intact);
  victimLimb.severed = true;
  defender.limbGuardUntil = state.turn + LIMB_GUARD_TURNS;
  victimLimb.regrowTurns = defender.mutations.includes('regeneration') ? 30 : 0;
  // An arm takes its hand with it (and what the hand held): a pilgrim once lost the arm and kept the hand.
  if (victimLimb.slot === 'arm') {
    const hand = defender.bodyParts.find((bp) => bp.slot === 'hand' && !bp.severed && bp.label === victimLimb.label.replace(/Arm$/, 'Hand'));
    if (hand) {
      hand.severed = true;
      hand.regrowTurns = victimLimb.regrowTurns;
      if (hand.equipped) {
        if (!defender.isTemporalClone) state.groundItems.push({ ...hand.equipped, x: defender.x, y: defender.y });
        hand.equipped = null;
      }
    }
  }

  // A Fugue echo's gear is a copy of the caster's: it dissolves with the limb, never drops.
  const isEcho = Boolean(defender.isTemporalClone);
  if (victimLimb.equipped) {
    const droppedEq: TobItem = { ...victimLimb.equipped, x: defender.x, y: defender.y };
    if (!isEcho) state.groundItems.push(droppedEq);
    victimLimb.equipped = null;
  }

  const faceMeta =
    victimLimb.slot === 'face'
      ? buildSeveredFaceMeta(defender.name, defender.level, defender.isBoss, defender.isLegendary)
      : null;
  const limbItem: TobItem = {
    id: `limb-${state.nextId++}`,
    name: `${defender.name}'s Severed ${victimLimb.label}`,
    kind: 'limb',
    ...(faceMeta ? { slot: 'face' as BodyPartSlot, egoBonus: faceMeta.egoBonus } : {}),
    glyph: faceMeta ? '"' : '%',
    color: faceMeta ? '#f472b6' : '#ef4444',
    valueDrams: faceMeta ? faceMeta.valueDrams : 3,
    description: faceMeta
      ? faceMeta.description
      : describeSeveredLimb(victimLimb.label),
    x: defender.x,
    y: defender.y,
  };
  if (!isEcho) state.groundItems.push(limbItem);

  defender.bleedTurns = Math.max(defender.bleedTurns, 6);
  const cell = state.tiles[idxOf(defender.x, defender.y)];
  cell.liquid = { kind: 'blood', drams: (cell.liquid?.drams ?? 0) + randInt(state, 3, 6) };

  const atkName = attacker.isPlayer ? 'You' : `The ${attacker.name}`;
  const defPoss = defender.isPlayer ? 'your' : `the ${defender.name}'s`;
  pushLog(
    state,
    `DISMEMBERED! ${atkName} ${attacker.isPlayer ? 'sever' : 'severs'} ${defPoss} ${victimLimb.label}! ${isPluralLimbLabel(victimLimb.label) ? 'They hit' : 'It hits'} the stone!`,
    'damage'
  );
  state.recentPopups.push({
    x: defender.x,
    y: defender.y,
    text: `SEVERED ${victimLimb.label.toUpperCase()}!`,
    color: '#ef4444',
  });
  state.pendingAudio.push('sever');
}

export function resolveSingleWeaponSwing(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  weapon: WeaponProfile,
  isOffhand: boolean,
  bonusPV = 0
): void {
  if (defender.hp <= 0) return;

  if (isOutOfPhaseWith(defender, attacker) && !weapon.name.toLowerCase().includes('phase cannon')) {
    if (!isOffhand && (defender.isPlayer || attacker.isPlayer || state.visible[idxOf(defender.x, defender.y)] === 1)) {
      pushLog(
        state,
        `${attacker.isPlayer ? 'Your' : `The ${attacker.name}'s`} ${weapon.name} passes straight through ${defender.isPlayer ? 'your' : `the ${defender.name}'s`} phase-shifted body.`,
        'mutation'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'OUT OF PHASE', color: '#c084fc' });
    }
    return;
  }

  if ((defender.forceBubbleTurns ?? 0) > 0 && !canPierceForceBubble(attacker, weapon.name)) {
    const label = defender.isPlayer ? 'Your Force Bubble' : `The ${defender.name}'s chrome forcefield`;
    pushLog(state, `${label} deflects ${attacker.isPlayer ? 'your' : `${attacker.name}'s`} ${weapon.name}! ${isChromePyramid(defender) ? '(Its own salvo opens it; so do EMP, Normality and a Phase Cannon)' : '(Use EMP, Normality, or Phase Cannon)'}`, 'mutation');
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'SHIELDED', color: '#22d3ee' });
    state.pendingAudio.push('clang');
    return;
  }

  if (defender.isPlayer && !attacker.isPlayer && defender.mutations.includes('afterimage')) {
    const chance = 0.12 + 0.02 * (getMutationRank(defender, 'afterimage') - 1);
    if (nextRand(state) < chance) {
      pushLog(state, `The ${attacker.name}'s ${weapon.name} tears through your lagging afterimage!`, 'mutation');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'AFTERIMAGE', color: '#c4b5fd' });
      return;
    }
  }

  const agiMod = attrMod(getActorEffectiveAgi(attacker));
  const targetDV = getActorDV(defender);
  const targetAV = getActorAV(defender);

  // Skill: Parry. A long blade in the player's hand turns aside some melee blows.
  if (
    !weapon.isMissile &&
    !attacker.isPlayer &&
    hasSkill(defender, 'lb_parry') &&
    hasEquippedWeaponClass(defender, 'long_blade') &&
    nextRand(state) < ((defender.stance ?? 'dueling') === 'defensive' ? 0.25 : 0.15)
  ) {
    pushLog(state, `You parry the ${attacker.name}'s ${weapon.name}!`, 'combat');
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'PARRY', color: '#93c5fd' });
    state.pendingAudio.push('clang');
    return;
  }

  const d20 = randInt(state, 1, 20);
  const modded = (mod: WeaponModKind) => Boolean(weapon.mods?.includes(mod));
  const critFloor = modded('masterwork') || Boolean(weapon.expandedCrit) ? 19 : 20;
  const isCrit = d20 >= critFloor;
  const isFumble = d20 === 1;
  const hitRoll = d20 + agiMod + weapon.hitBonus - (isOffhand ? getOffhandTerms(attacker, weapon).penalty : 0);

  const atkName = attacker.isPlayer ? 'You' : `The ${attacker.name}`;
  const defName = defender.isPlayer ? 'you' : `the ${defender.name}`;
  const isPlayerInvolved =
    attacker.isPlayer || defender.isPlayer || Boolean(attacker.isFollower) || Boolean(defender.isFollower);
  const isObserved =
    isPlayerInvolved ||
    state.visible[idxOf(attacker.x, attacker.y)] === 1 ||
    state.visible[idxOf(defender.x, defender.y)] === 1;

  if (isFumble || (!isCrit && hitRoll < targetDV)) {
    if (defender.isPlayer && !weapon.isMissile) defender.missedThisBlow = true;
    if (!isOffhand && isObserved) {
      pushLog(
        state,
        `${atkName} ${attacker.isPlayer ? 'miss' : 'misses'} ${defName} (${hitRoll} vs DV ${targetDV}).`,
        'info'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#94a3b8' });
      if (isPlayerInvolved) state.pendingAudio.push('miss');
    }
    return;
  }

  const extraPV = bonusPV + (isCrit ? 2 : 0);
  let pens = rollPenetrations(
    state,
    weapon.uncappedPV ?? weapon.pv,
    targetAV,
    weapon.maxPV,
    Boolean(weapon.isVibro),
    extraPV
  );
  if (isCrit && pens === 0) pens = 1;
  if (pens > 1 && defender.isPlayer && defender.vow === 'iron') pens -= 1;
  if (weapon.isVibro && pens > 0 && targetAV >= 6 && isObserved) {
    pushLog(state, `${weapon.name} harmonizes straight through AV ${targetAV} (x${pens})!`, 'mutation');
  }

  if (pens === 0) {
    if (isObserved) {
      pushLog(
        state,
        `${atkName} ${attacker.isPlayer ? 'strike' : 'strikes'} ${defName}, failing to pierce AV ${targetAV}!`,
        'info'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'CLANG', color: '#cbd5e1' });
      if (isPlayerInvolved) state.pendingAudio.push('clang');
    }
    return;
  }

  let totalDmg = 0;
  for (let p = 0; p < pens; p++) {
    for (let d = 0; d < weapon.diceCount; d++) {
      totalDmg += randInt(state, 1, weapon.diceSides);
    }
    totalDmg += weapon.dmgBonus;
  }
  // Skill trees: damage against a foe already in trouble.
  if (attacker.isPlayer) {
    const reeling = defender.bleedTurns > 0 || (defender.stunTurns ?? 0) > 0 || (defender.freezeTurns ?? 0) > 0;
    if (weapon.weaponClass === 'short_blade' && hasSkill(attacker, 'sb_backstab') && reeling) totalDmg += 3;
    if (weapon.weaponClass === 'cudgel' && hasSkill(attacker, 'cg_shatterer') && (defender.stunTurns ?? 0) > 0) totalDmg += 3;
    if (weapon.isMissile && hasSkill(attacker, 'ar_kill_shot') && isBelowHpFraction(defender, 0.5)) totalDmg += 3;
  }
  totalDmg = Math.max(1, totalDmg);
  totalDmg = soakWard(state, defender, totalDmg);

  defender.hp -= totalDmg;
  defender.hitFlash = 1;
  if (totalDmg > 0) markGolemBlow(state, attacker, defender);

  if (!weapon.isMissile) {
    supOnWound(state, attacker);
    shockAttacker(state, attacker, defender);
  }

  // Phase 23: a rusting touch corrodes the armour it strikes, and the metal that strikes it.
  if (!attacker.isPlayer) {
    const touch = getRustTouchChance(attacker.name);
    if (touch > 0) rustActorGear(state, defender, touch, ['body', 'arm', 'head', 'face', 'back', 'feet'], `The ${attacker.name}'s touch`);
  }
  if (!attacker.isPlayer && !weapon.isMissile && totalDmg > 0) taintWound(state, attacker, defender);
  if (!defender.isPlayer) {
    const hide = getRustTouchChance(defender.name);
    if (hide > 0) rustWieldedWeapon(state, attacker, weapon.name, hide, `The ${defender.name}'s hide`);
  }

  if (defender.isPlayer && !attacker.isPlayer && defender.mutations.includes('ember_blood') && attacker.hp > 0) {
    const burn = randInt(state, 1, 4) + getMutationRank(defender, 'ember_blood');
    attacker.hp -= burn;
    attacker.hitFlash = 1;
    attacker.temp = (attacker.temp ?? 25) + 30;
    state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${burn} EMBER`, color: '#fb923c' });
    pushLog(state, `Your smouldering blood spatters the ${attacker.name} (-${burn} HP)!`, 'mutation');
    if (attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
  }

  if (modded('electrified')) {
    const voltDmg = absorbShock(state, defender, randInt(state, 1, 4));
    defender.hp -= voltDmg;
    if (isObserved) {
      state.recentPopups.push({ x: defender.x, y: defender.y, text: `-${voltDmg} VOLT`, color: '#38bdf8' });
    }
    const underTile = state.tiles[idxOf(defender.x, defender.y)];
    if (isConductiveLiquid(underTile?.liquid)) {
      const arcTargets = [state.player, ...state.enemies].filter(
        (a) =>
          a.id !== defender.id &&
          a.id !== attacker.id &&
          a.hp > 0 &&
          Math.max(Math.abs(a.x - defender.x), Math.abs(a.y - defender.y)) <= 2 &&
          isConductiveLiquid(state.tiles[idxOf(a.x, a.y)]?.liquid)
      );
      for (const arcT of arcTargets) {
        const arcDmg = absorbShock(state, arcT, randInt(state, 2, 5));
        arcT.hp -= arcDmg;
        if (isObserved || arcT.isPlayer) {
          pushLog(state, `Current arcs across the liquid pool into ${arcT.isPlayer ? 'you' : arcT.name} (-${arcDmg} HP)!`, 'mutation');
          state.recentPopups.push({ x: arcT.x, y: arcT.y, text: `-${arcDmg} ARC`, color: '#67e8f9' });
        }
        if (!arcT.isPlayer && arcT.hp <= 0) handleEnemyDeath(state, arcT, attacker);
      }
    }
  }
  if (modded('serrated') && defender.hp > 0 && nextRand(state) < 0.45) {
    defender.bleedTurns = Math.max(defender.bleedTurns, 3);
    if (isObserved) state.recentPopups.push({ x: defender.x, y: defender.y, text: 'SERRATED BLEED', color: '#f87171' });
  }
  if (
    weapon.bleedChance !== undefined &&
    defender.hp > 0 &&
    (weapon.bleedChance >= 1 || nextRand(state) < weapon.bleedChance)
  ) {
    defender.bleedTurns = Math.max(defender.bleedTurns, weapon.bleedTurns ?? 3);
    if (isObserved) state.recentPopups.push({ x: defender.x, y: defender.y, text: 'GORED', color: '#f87171' });
  }
  if (modded('flaming') || weapon.name.includes('Laser')) {
    defender.temp = (defender.temp ?? 25) + 45;
    const lit = attacker.isPlayer || attacker.isFollower ? undefined : attacker.id;
    defender.burnBy = lit;
    const tileUnder = state.tiles[idxOf(defender.x, defender.y)];
    if (tileUnder.liquid?.kind === 'oil') {
      tileUnder.fireTurns = Math.max(tileUnder.fireTurns ?? 0, 6);
      tileUnder.fireBy = lit;
      pushLog(state, 'The oil pool beneath them erupts into flame!', 'crit');
    }
    if (defender.temp >= 100) {
      defender.burnTurns = Math.max(defender.burnTurns ?? 0, 3);
      pushLog(state, `${defender.isPlayer ? 'You catch' : `The ${defender.name} catches`} fire!`, 'damage');
    }
  }
  if (modded('freezing')) {
    defender.temp = (defender.temp ?? 25) - 45;
    if (defender.temp <= -20 && !isBraced(state, defender)) {
      defender.freezeTurns = Math.max(defender.freezeTurns ?? 0, 2);
      pushLog(state, `${defender.isPlayer ? 'You freeze' : `The ${defender.name} freezes`} solid!`, 'mutation');
    }
  }

  if (pens >= 2) {
    const cell = state.tiles[idxOf(defender.x, defender.y)];
    if (!cell.liquid) {
      cell.liquid = { kind: 'blood', drams: randInt(state, 2, 5) };
    }
  }

  // Phase 2.2: Weapon-Class Skill Procs
  if (defender.hp > 0 && attacker.isPlayer) {
    if (weapon.weaponClass === 'axe' && attacker.skills?.includes('axe_cleave') && nextRand(state) < (hasSkill(attacker, 'axe_headsman') ? 0.8 : 0.55)) {
      const nextPen = Math.min(hasSkill(attacker, 'axe_headsman') ? 8 : 5, (defender.cleavePenalty ?? 0) + 1);
      if (nextPen > (defender.cleavePenalty ?? 0)) {
        defender.cleavePenalty = nextPen;
        pushLog(state, `Your ${weapon.name} cleaves ${defName}'s armor (-1 AV, total -${nextPen})!`, 'crit');
        state.recentPopups.push({ x: defender.x, y: defender.y, text: 'CLEAVE -1 AV', color: '#f97316' });
      }
    } else if (
      weapon.weaponClass === 'short_blade' &&
      attacker.skills?.includes('short_blade_flurry') &&
      nextRand(state) < (hasSkill(attacker, 'sb_rapid_jab') ? 0.7 : 0.45)
    ) {
      defender.bleedTurns = Math.max(defender.bleedTurns, 3);
      pushLog(state, `Your ${weapon.name} opens a bleeding gash on ${defName}!`, 'combat');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'BLEED', color: '#f87171' });
    } else if (
      weapon.weaponClass === 'cudgel' &&
      attacker.skills?.includes('cudgel_slam') &&
      nextRand(state) < 0.4
    ) {
      const stun = hasSkill(attacker, 'cg_concussive') ? 3 : 2;
      defender.stunTurns = Math.max(defender.stunTurns ?? 0, stun);
      pushLog(state, `Your ${weapon.name} slams ${defName}, stunning them for ${stun} turns!`, 'crit');
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'STUNNED!', color: '#fde047' });
    }
  }

  const critTag = isCrit ? 'CRITICAL! ' : '';
  const penTag = `(x${pens})`;
  const tone: LogTone = defender.isPlayer
    ? 'damage'
    : pens >= 2 || isCrit
      ? 'crit'
      : 'combat';

  if (isObserved) {
    pushLog(
      state,
      `${critTag}${atkName} ${attacker.isPlayer ? 'hit' : 'hits'} ${defName} ${penTag} with ${weapon.name} for ${totalDmg} damage!`,
      tone
    );

    state.recentPopups.push({
      x: defender.x,
      y: defender.y,
      text: `-${totalDmg}${pens > 1 ? ` x${pens}` : ''}`,
      color: defender.isPlayer ? '#f87171' : pens >= 2 ? '#facc15' : '#fef08a',
    });

    if (defender.isPlayer) {
      state.pendingAudio.push('hurt');
    } else if (isPlayerInvolved) {
      state.pendingAudio.push(pens >= 2 || isCrit ? 'crit' : 'hit');
    }
  }

  // Phase 4.4: Cudgel Slam wall-smashing knockback
  if (
    defender.hp > 0 &&
    weapon.weaponClass === 'cudgel' &&
    attacker.skills?.includes('cudgel_slam') &&
    (isCrit || nextRand(state) < 0.45)
  ) {
    const kdx = Math.sign(defender.x - attacker.x);
    const kdy = Math.sign(defender.y - attacker.y);
    const kx = defender.x + kdx;
    const ky = defender.y + kdy;
    const kbResist = rollStrengthKnockbackResist(defender, attacker, () => nextRand(state), 1);
    if (kbResist.resisted) {
      pushLog(state, `${defender.name} braces hard and resists ${attacker.name}'s slam!`, 'combat');
    } else if (kx > 0 && kx < MAP_W - 1 && ky > 0 && ky < MAP_H - 1) {
      const kt = state.tiles[idxOf(kx, ky)];
      const occupied = state.enemies.some((e) => e.x === kx && e.y === ky) || (state.player.x === kx && state.player.y === ky);
      if (kt && (kt.kind === 'wall' || kt.kind === 'door' || kt.kind === 'pillar')) {
        kt.kind = 'floor';
        if ('wallHp' in kt) (kt as any).wallHp = undefined;
        defender.x = kx;
        defender.y = ky;
        defender.hp -= 8;
        state.recentPopups.push({ x: kx, y: ky, text: 'WALL SLAM -8', color: '#fb923c' });
        pushLog(state, `${attacker.name} slams ${defender.name} straight through the stone wall (+8 impact damage)!`, 'crit');
      } else if (kt && isZoneTileWalkable(kt) && !occupied) {
        defender.x = kx;
        defender.y = ky;
        pushLog(state, `${attacker.name} knocks ${defender.name} backward!`, 'combat');
      }
    }
  }

  const severChance =
    defender.hp > 0 && weapon.canDismember
      ? getSeverChance({
          crit: isCrit,
          pens,
          nanon: modded('nanon'),
          onPilgrimSide: Boolean(defender.isPlayer || defender.isFollower) && !attacker.isPlayer && !attacker.isFollower,
          guarded: (defender.limbGuardUntil ?? 0) > state.turn,
        })
      : 0;
  if (severChance >= 1 || (severChance > 0 && nextRand(state) < severChance)) {
    const aegisBlocked =
      hasCybernetic(defender, 'subdermal_aegis_weave') && (!isCrit || nextRand(state) < 0.5);
    if (aegisBlocked) {
      if (defender.isPlayer) {
        pushLog(state, 'Your Subdermal Aegis Weave turns the severing blow!', 'mutation');
        state.recentPopups.push({ x: defender.x, y: defender.y, text: 'AEGIS WARD', color: '#22d3ee' });
      }
    } else {
      attemptDismember(state, attacker, defender);
    }
  }

  if (defender.hp <= 0) {
    if (defender.isPlayer) {
      const headSevered = defender.bodyParts.some((bp) => bp.slot === 'head' && bp.severed);
      const cause = headSevered
        ? `Decapitated by ${attacker.name} in ${state.zoneName}`
        : `Slain by ${attacker.name} in ${state.zoneName}`;
      if (
        killPlayer(state, cause, {
          kind: headSevered ? 'decapitation' : 'melee',
          killerName: attacker.name,
          killerFaction: attacker.faction,
        })
      ) {
        pushLog(state, `You perish in the dark. (${state.deathCause})`, 'damage');
      }
    } else {
      handleEnemyDeath(state, defender, attacker);
    }
  }
}

/** True when blows aimed at `target` find nothing solid to land on. */
export function isOutOfPhaseWith(target: TobActor, attacker: TobActor): boolean {
  return (target.phaseTurns ?? 0) > 0 && (attacker.phaseTurns ?? 0) <= 0;
}

export function resolveMeleeAttack(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  bonusPV = 0,
  isCharge = false
): void {
  // Quirk batch 6: a fight is loud; sleepers within earshot wake.
  if (state.depth === 0 && state.enemies.some((e) => e.asleep)) makeNoise(state, defender.x, defender.y, FIGHT_NOISE, false);
  if (
    attacker.isPlayer &&
    !defender.isPlayer &&
    !defender.isFollower &&
    !defender.isDormantBody &&
    !isHostileToPlayer(state, defender)
  ) {
    registerAssault(state, defender);
  }
  if (attacker.isPlayer) defender.struck = true;
  const weapons = getActorWeapons(attacker);
  for (let i = 0; i < weapons.length; i++) {
    if (defender.hp <= 0 || attacker.hp <= 0 || state.gameOver) break;
    const chargePV = isCharge ? weapons[i].chargePV : undefined;
    if (chargePV !== undefined) {
      // Horns lead a charge: they always swing, at full accuracy, and a piercing hit always bleeds.
      resolveSingleWeaponSwing(state, attacker, defender, { ...weapons[i], bleedChance: 1 }, false, bonusPV + chargePV);
      continue;
    }
    if (i > 0 && nextRand(state) > getOffhandTerms(attacker, weapons[i]).chance) continue;
    resolveSingleWeaponSwing(state, attacker, defender, weapons[i], i > 0, bonusPV);
  }
  endPhaseOnStrike(state, attacker);
  answerMiss(state, attacker, defender);
}

/** Landing a blow takes solid hands: attacking from out of phase ends the phase. */
export function endPhaseOnStrike(state: TobGameState, attacker: TobActor): void {
  if ((attacker.phaseTurns ?? 0) <= 0 || attacker.hp <= 0 || state.gameOver) return;
  attacker.phaseTurns = 0;
  if (attacker.isPlayer) pushLog(state, 'The blow drags you back into phase with the world.', 'mutation');
  settlePhaseExit(state, attacker);
}

export function findOpenTileNear(state: TobGameState, fromX: number, fromY: number): { x: number; y: number } | null {
  return findPhaseExit(
    fromX,
    fromY,
    MAP_W,
    MAP_H,
    (x, y) => isWalkableTile(state.tiles[idxOf(x, y)].kind) && !getActorAt(state, x, y),
    (x, y) => {
      const t = state.tiles[idxOf(x, y)];
      return (t.fireTurns ?? 0) > 0 || t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava';
    }
  );
}

/**
 * Player and `other` trade tiles. A phased player may be standing in solid rock, where an in-phase
 * creature cannot go: it steps aside to the nearest open tile instead of being entombed.
 */
export function swapPlacesWithPlayer(state: TobGameState, other: TobActor): void {
  const { x: fromX, y: fromY } = state.player;
  state.player.x = other.x;
  state.player.y = other.y;
  other.x = fromX;
  other.y = fromY;
  if (isWalkableTile(state.tiles[idxOf(fromX, fromY)].kind) || (other.phaseTurns ?? 0) > 0) return;
  const aside = findOpenTileNear(state, state.player.x, state.player.y);
  if (aside) {
    other.x = aside.x;
    other.y = aside.y;
  }
}

/**
 * Call whenever an actor's phase ends, for any reason. If they are inside solid matter they are
 * shunted to the nearest open tile, for rank-reduced damage that can never kill.
 * Returns true if a shunt happened.
 */
export function settlePhaseExit(state: TobGameState, actor: TobActor): boolean {
  const here = state.tiles[idxOf(actor.x, actor.y)];
  if (isWalkableTile(here.kind)) return false;
  const exit = findOpenTileNear(state, actor.x, actor.y);
  if (exit) {
    actor.x = exit.x;
    actor.y = exit.y;
  } else {
    here.kind = 'rubble';
  }
  const rank = Math.max(1, getMutationRank(actor, 'phasing'));
  const dmg = Math.min(getPhasingProfile(rank).shuntDamage, Math.max(0, actor.hp - 1));
  actor.hp -= dmg;
  actor.hitFlash = 1;
  if (actor.isPlayer) {
    pushLog(state, `PHASE COLLAPSE! Solid matter closes around you and spits you out (-${dmg} HP)!`, 'damage');
    state.pendingAudio.push('hurt');
  }
  state.recentPopups.push({ x: actor.x, y: actor.y, text: `SHUNT -${dmg}`, color: '#f87171' });
  return true;
}

/** Electrical Generation drinks part of any shock and banks it as charge. Returns the damage left. */
export function absorbShock(state: TobGameState, actor: TobActor, dmg: number): number {
  const rank = getMutationRank(actor, 'electrical_generation');
  if (rank <= 0 || dmg <= 0) return dmg;
  const ab = actor.abilities.find((a) => a.id === 'electrical_generation');
  if (ab && ab.charges < ab.maxCharges) {
    actor.abilities = actor.abilities.map((a) => (a === ab ? { ...a, charges: a.charges + 1 } : a));
    state.recentPopups.push({ x: actor.x, y: actor.y, text: '+1 CHARGE', color: '#38bdf8' });
  }
  return Math.max(0, Math.round(dmg * (1 - getElectricalProfile(rank).shockResist)));
}

/** Spends the whole capacitor on every hostile in reach. Returns false (spending nothing) if none are. */
export function dischargeVoltaic(state: TobGameState, source: TobActor): boolean {
  const ab = source.abilities.find((a) => a.id === 'electrical_generation');
  if (!ab || ab.charges <= 0) return false;
  const profile = getElectricalProfile(getMutationRank(source, 'electrical_generation'));
  const hits = state.enemies.filter(
    (e) =>
      e.id !== source.id &&
      isHostileToPlayer(state, e) &&
      e.hp > 0 &&
      Math.max(Math.abs(e.x - source.x), Math.abs(e.y - source.y)) <= profile.radius
  );
  if (hits.length === 0) return false;

  const spent = ab.charges;
  const cooldownLeft = applyWillpowerCooldown(source, profile.cooldown);
  source.abilities = source.abilities.map((a) =>
    a === ab ? { ...a, charges: 0, rechargeCounter: 0, cooldownLeft } : a
  );
  for (const foe of hits) {
    let dmg = 0;
    for (let c = 0; c < spent; c++) dmg += randInt(state, 1, 4) + profile.dmgPerCharge;
    foe.hp -= dmg;
    foe.hitFlash = 1;
    let stunNote = '';
    if (foe.hp > 0 && nextRand(state) < getDischargeStunChance(spent)) {
      foe.stunTurns = Math.max(foe.stunTurns ?? 0, 1);
      stunNote = ' (STUNNED)';
    }
    pushLog(
      state,
      `${source.isPlayer ? 'Your' : `${source.name}'s`} ${spent}-charge discharge jolts the ${foe.name} for ${dmg} shock damage${stunNote}!`,
      'crit'
    );
    state.recentPopups.push({ x: foe.x, y: foe.y, text: `-${dmg} ZAP`, color: '#38bdf8' });
    if (foe.hp <= 0) handleEnemyDeath(state, foe, source);
  }
  return true;
}

/** Light Manipulation's lase beam, usable by the player or an echo of them. */
export function fireLaseBeam(state: TobGameState, source: TobActor, target: TobActor): boolean {
  const ab = source.abilities.find((a) => a.id === 'light_manipulation');
  if (!ab || ab.charges <= 0) return false;
  noteShot(state, source, target, 'beam', '#fde047');
  const cooldownLeft = applyWillpowerCooldown(source, MUTATION_DEFS.light_manipulation.cooldown);
  source.abilities = source.abilities.map((a) =>
    a === ab ? { ...a, charges: a.charges - 1, cooldownLeft } : a
  );
  const lRank = getEffectiveMutationRank(source, 'light_manipulation');
  const dmg = randInt(state, 1, 6) + randInt(state, 1, 6) + 1 + lRank;
  target.hp -= dmg;
  target.hitFlash = 1;
  pushLog(
    state,
    `${source.isPlayer ? 'A' : `${source.name}'s`} searing lase beam strikes the ${target.name} for ${dmg} light damage!`,
    'mutation'
  );
  state.recentPopups.push({ x: target.x, y: target.y, text: `-${dmg} LASER`, color: '#fde047' });
  state.pendingAudio.push('mutation');
  if (target.hp <= 0) handleEnemyDeath(state, target, source);
  return true;
}

function scaleKillXp(player: TobActor, xp: number): number {
  const rank = getEffectiveMutationRank(player, 'ancestral_recall');
  // Round up so even a 1 XP kill is worth more.
  return rank > 0 ? Math.ceil(xp * getRecallXpMultiplier(rank)) : xp;
}

/** Credits a kill and returns the XP actually earned. The pilot's memory counts, not the host's. */
function awardKillXp(state: TobGameState, xp: number): number {
  const gained = scaleKillXp(getPilotBody(state), xp);
  state.player.xp += gained;
  return gained;
}

/** Cashes in every level the pilgrim's XP covers. Call after any XP award, once its own log line is out. */
export function settleLevelUps(state: TobGameState): void {
  while (applyPlayerLevelUp(state)) {
    // Each pass spends one level's worth of XP.
  }
}

/** Spends one attribute point. A Toughness modifier gained pays out its Max HP for every level already earned. */
export function performSpendAttribute(prev: TobGameState, key: keyof Attributes): TobGameState {
  if (prev.gameOver || prev.domination || (prev.player.attributePoints ?? 0) <= 0) return prev;
  const state = cloneForMutation(prev);
  const p = state.player;
  const oldMod = attrMod(p.attrs[key]);
  p.attrs[key] += 1;
  p.attributePoints = (p.attributePoints ?? 1) - 1;
  const retroHp = key === 'tou' && attrMod(p.attrs.tou) > oldMod ? p.level : 0;
  p.maxHp += retroHp;
  p.hp = Math.min(p.maxHp, p.hp + retroHp);
  pushLog(state, `${key.toUpperCase()} rises to ${p.attrs[key]}${retroHp ? ` (+${retroHp} Max HP)` : ''}.`, 'mutation');
  state.pendingAudio.push('mutation');
  return state;
}

function applyPlayerLevelUp(state: TobGameState): boolean {
  // A borrowed body learns nothing: XP earned while piloting is banked and goes home with the mind.
  if (state.domination) return false;
  const xpNeeded = state.player.level * 100;
  if (state.player.xp < xpNeeded) return false;
  const ranksBefore = state.player.mutations.map((m) => getBaseMutationRank(state.player, m));
  state.player.xp -= xpNeeded;
  state.player.level += 1;
  // Ranks a surge gave ahead of its time wake as the level reaches them.
  state.player.mutations.forEach((m, i) => {
    const rank = getBaseMutationRank(state.player, m);
    if (rank > ranksBefore[i]) pushLog(state, `You grow into your ${MUTATION_DEFS[m].name}: it now works as Rank ${rank}.`, 'mutation');
  });
  syncRankPools(state.player);
  const hpGain = Math.max(2, 5 + attrMod(state.player.attrs.tou));
  state.player.maxHp += hpGain;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + hpGain);
  // Two points on even levels, one on odd: what levels always granted, now the pilgrim's to place.
  const apGain = state.player.level % 2 === 0 ? 2 : 1;
  state.player.attributePoints = (state.player.attributePoints ?? 0) + apGain;
  const spRes = computeLevelUpSpGain(state.player.attrs.int, state.player.spRemainder ?? 0);
  const spGain = spRes.spGain;
  state.player.spRemainder = spRes.nextRemainder;
  state.player.skillPoints = (state.player.skillPoints ?? 0) + spGain;
  const gainedMp = state.player.genotype === 'mutant';
  if (gainedMp) {
    state.player.mutationPoints = (state.player.mutationPoints ?? 0) + 1;
    if (isRapidAdvanceLevel(state.player.level)) {
      state.player.rapidAdvancePending = (state.player.rapidAdvancePending ?? 0) + 1;
      pushLog(
        state,
        'RAPID ADVANCEMENT! Your genome surges (+3 ranks to a physical mutation).',
        'mutation'
      );
    }
  }
  pushLog(
    state,
    `LEVEL UP! You reach Level ${state.player.level} (+${hpGain} Max HP, +${apGain} AP, +${spGain} SP${gainedMp ? ', +1 MP' : ''} — press K).`,
    'mutation'
  );
  if (state.player.level === VOW_MIN_LEVEL && !state.player.vow) {
    pushLog(state, 'You are seasoned enough to swear a vow: one, for the whole run (press K).', 'mutation');
  }
  if (
    state.player.genotype === 'mutant' &&
    (state.player.unstableGenome ?? 0) > 0 &&
    (nextRand(state) < 0.45 || state.player.level >= 4)
  ) {
    triggerUnstableGenomeMutation(state);
  }
  return true;
}

/** Phase 13.3: routes kills to handleEnemyDeath (murder) and surviving peaceful victims to registerAssault. */
export function finalizePlayerOffensiveHit(state: TobGameState, victim: TobActor, wasHostileBefore: boolean): void {
  victim.struck = true;
  if (victim.hp <= 0) {
    handleEnemyDeath(state, victim, state.player);
  } else if (!wasHostileBefore && !victim.isFollower && !victim.isDormantBody) {
    registerAssault(state, victim);
  }
}

/**
 * Phase 13.3: Resolves a hostile psionic attack (Ego vs MA) against a defender,
 * triggering Mental Mirror reflection or Cranial Faraday Lattice feedback.
 */
export function resolveHostileMentalAttack(
  state: TobGameState,
  attacker: TobActor,
  defender: TobActor,
  attackName: string,
  diceCount = 2,
  diceSides = 5
): { landed: boolean; reflected: boolean; damage: number; reflectedDamage: number } {
  const check = resolveMentalContest(attacker, defender, () => nextRand(state));
  const mirrorActive = defender.mutations.includes('mental_mirror') && (defender.mentalMirrorTurns ?? 0) > 0;
  const faraday = hasCybernetic(defender, 'cranial_faraday_lattice');

  if (mirrorActive) {
    const mm = getMentalMirrorProfile(getEffectiveMutationRank(defender, 'mental_mirror'));
    const refDmg = randInt(state, 1, 6) + mm.reflectDmgBonus;
    attacker.hp -= refDmg;
    attacker.hitFlash = 1;
    state.recentPopups.push({ x: defender.x, y: defender.y, text: 'MIRRORED!', color: '#e879f9' });
    state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${refDmg} REFLECT`, color: '#e879f9' });
    pushLog(
      state,
      `${defender.isPlayer ? 'Your' : `${defender.name}'s`} Mental Mirror reflects ${attacker.name}'s ${attackName} back for ${refDmg} psychic damage!`,
      'mutation'
    );
    state.pendingAudio.push('mutation');
    if (!attacker.isPlayer && attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
    return { landed: false, reflected: true, damage: 0, reflectedDamage: refDmg };
  }

  if (!check.success) {
    let refDmg = 0;
    if (faraday) {
      refDmg = randInt(state, 1, 4) + 2;
      attacker.hp -= refDmg;
      attacker.hitFlash = 1;
      state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${refDmg} FARADAY`, color: '#38bdf8' });
      if (!attacker.isPlayer && attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
    }
    if (defender.isPlayer || state.visible[idxOf(defender.x, defender.y)] === 1) {
      pushLog(
        state,
        `${defender.isPlayer ? 'Your' : `${defender.name}'s`} Mental Armor (${check.defenseMA}) repels ${attacker.name}'s ${attackName}${refDmg > 0 ? ` — Faraday feedback shocks it for ${refDmg}!` : '!'}`,
        'mutation'
      );
      state.recentPopups.push({ x: defender.x, y: defender.y, text: 'MA RESIST', color: '#c084fc' });
    }
    return { landed: false, reflected: refDmg > 0, damage: 0, reflectedDamage: refDmg };
  }

  let dmg = Math.max(0, check.margin);
  for (let i = 0; i < diceCount; i++) dmg += randInt(state, 1, diceSides);
  if (faraday) dmg = Math.max(1, Math.floor(dmg * 0.65));
  defender.hp -= dmg;
  defender.hitFlash = 1;
  let refDmg = 0;
  if (faraday) {
    refDmg = randInt(state, 1, 4) + 2;
    attacker.hp -= refDmg;
    attacker.hitFlash = 1;
    state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${refDmg} FARADAY`, color: '#38bdf8' });
    if (!attacker.isPlayer && attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
  }
  pushLog(
    state,
    `${attacker.name}'s ${attackName} pierces ${defender.isPlayer ? 'your' : `${defender.name}'s`} mind (${check.attackScore} vs MA ${check.defenseMA}) for ${dmg} psychic damage${refDmg > 0 ? ` (Faraday shocks back for ${refDmg})` : ''}!`,
    defender.isPlayer ? 'damage' : 'combat'
  );
  state.recentPopups.push({ x: defender.x, y: defender.y, text: `-${dmg} PSY`, color: '#e879f9' });
  if (defender.isPlayer) {
    state.pendingAudio.push('hurt');
    if (defender.hp <= 0)
      killPlayer(state, `Mind shattered by ${attacker.name} in ${state.zoneName}`, {
        kind: 'psychic',
        killerName: attacker.name,
        killerFaction: attacker.faction,
      });
  } else if (defender.hp <= 0) {
    handleEnemyDeath(state, defender, attacker);
  }
  return { landed: true, reflected: refDmg > 0, damage: dmg, reflectedDamage: refDmg };
}

/** Everything a fallen companion wore, carried and had to shoot. Echoes and holograms leave nothing. */
export function dropCompanionGear(state: TobGameState, npc: TobActor): void {
  if (npc.isTemporalClone || npc.aiRole === 'decoy') return;
  // What a Golem was given is part of it, and breaks with it.
  const gear = [...(npc.golem ? [] : getCompanionWorn(npc)), ...npc.inventory];
  for (const kind of ['arrow', 'slug', 'cell'] as const) {
    const left = npc.ammoPool?.[kind] ?? 0;
    const tpl = left > 0 ? ITEM_TEMPLATES.find((t) => t.kind === 'ammo' && t.ammoKind === kind) : undefined;
    if (tpl) gear.push({ ...createItemFromTemplate(state, tpl), ammoCount: left });
  }
  for (const bp of npc.bodyParts) bp.equipped = null;
  npc.inventory = [];
  npc.ammoPool = undefined;
  if (gear.length === 0) return;
  for (const it of gear) state.groundItems.push({ ...it, x: npc.x, y: npc.y });
  pushLog(state, `${npc.name} leaves behind ${gear.map((it) => it.name).join(', ')}.`, 'loot');
}

/** Sweeps up whoever a blast of the pilgrim's killed. Companions leave their gear, and a boss still counts as beaten. */
export function clearBlastDead(state: TobGameState): void {
  for (const e of state.enemies.filter((a) => a.hp <= 0)) {
    if (e.isFollower || e.isBoss || isArcActor(e)) {
      handleEnemyDeath(state, e, state.player);
      continue;
    }
    state.enemies = state.enemies.filter((a) => a.id !== e.id);
    // Packs survive the blast (an Act II guardian's part above all), as they do any other death.
    if (e.inventory.length > 0) state.groundItems.push(...e.inventory.map((it) => ({ ...it, x: e.x, y: e.y })));
    const gainedXp = awardKillXp(state, e.xpReward);
    triggerCustomMealEffect(state, 'on_kill');
    pushLog(state, `The ${e.name} is obliterated (+${gainedXp} XP).`, 'crit');
  }
}

export function handleEnemyDeath(state: TobGameState, enemy: TobActor, killer?: TobActor): void {
  if (handleTallyDefeat(state, enemy) || recastGolem(state, enemy)) return;
  feedGolem(state, killer);
  handleReckonerDeath(state, enemy);
  noteSideNpcDeath(state, enemy);
  burstPuffer(state, enemy);
  const isOriginalBody = state.domination?.originalBodyId === enemy.id;
  // Judged before the corpse leaves the roster and before any standing changes below.
  const wasWronged =
    !isOriginalBody &&
    !enemy.isFollower &&
    !enemy.isDormantBody &&
    enemy.faction !== 'player' &&
    // Cutting down a bounty warden who rode you down is self-defence, not murder.
    !enemy.id.startsWith('bounty-') &&
    // Nor is refusing the Auditor what it came to take.
    !isReckoner(enemy) &&
    (Boolean(enemy.provoked) || !isHostileToPlayer(state, enemy));
  state.enemies = state.enemies.filter((e) => e.id !== enemy.id);
  if (state.lockedTargetId === enemy.id) state.lockedTargetId = null;

  const creditedToPlayer = !killer || killer.isPlayer || Boolean(killer.isFollower);
  // A water-sworn companion who bleeds out or falls to a foe was not slain by you.
  const isOathbreaking =
    creditedToPlayer && Boolean(enemy.waterBonded || enemy.waterRitualDone) && (!enemy.isFollower || Boolean(killer?.isPlayer));
  // A killer-less death (bleed tick, hazard) only counts as murder if the player already wronged them.
  const isMurder = creditedToPlayer && wasWronged && (Boolean(killer) || Boolean(enemy.provoked));
  if (isMurder || isOathbreaking) {
    reportCrime(state, isOathbreaking ? 'oathbreaking' : 'murder', {
      x: enemy.x,
      y: enemy.y,
      victimFaction: enemy.faction,
      victimId: enemy.id,
      thing: enemy.name,
    });
  }
  const isObserved = creditedToPlayer || state.visible[idxOf(enemy.x, enemy.y)] === 1;
  if (creditedToPlayer) state.pendingAudio.push('kill');

  const cell = state.tiles[idxOf(enemy.x, enemy.y)];
  cell.liquid = { kind: 'blood', drams: (cell.liquid?.drams ?? 0) + randInt(state, 3, 6) };

  if (!creditedToPlayer && killer && killer.id !== enemy.id && isObserved) {
    pushLog(state, `The ${killer.name} slays the ${enemy.name}!`, 'combat');
  }

  // Taking a side in a feud: the other band sees whose side you are on, while any of them still stand.
  if (creditedToPlayer && enemy.feud && enemy.feud.rival !== 'player') {
    const { rival, key } = enemy.feud;
    const earned = state.feudAid?.[key] ?? 0;
    const aid = getFeudAid(earned);
    const witnesses = state.enemies.some((e) => e.hp > 0 && e.faction === rival && e.feud?.key === key);
    if (getSumpStratumHere(state) === 'spillway' && state.sump) patchSump(state, { spillwaySide: rival });
    if (aid > 0 && witnesses) {
      state.factionRep[rival] = (state.factionRep[rival] ?? 0) + aid;
      state.feudAid = { ...(state.feudAid ?? {}), [key]: earned + aid };
      pushLog(state, `The ${getFactionDisplayName(rival, state.sultans)} saw whose side you took (+${aid} standing).`, 'info');
    }
  }

  if (creditedToPlayer && !enemy.isFollower && enemy.faction !== 'player') {
    const standing = state.factionRep[enemy.faction] ?? 0;
    state.factionRep[enemy.faction] = standing - getKillRepCost(standing, Boolean(enemy.isLegendary));
    if (!enemy.isTemporalClone) noteQuarryKill(state, enemy);
    if (enemy.id.startsWith('glimmer-hunter-') && nextRand(state) < GLIMMER_HUNTER_EGO_CHANCE) {
      state.player.attrs.ego += 1;
      pushLog(state, `You siphon psychic residue from ${enemy.name} (+1 permanent EGO)!`, 'mutation');
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+1 EGO', color: '#e879f9' });
    }
  }
  if (!creditedToPlayer && !enemy.isTemporalClone && !enemy.isFollower) noteQuarryLostToWild(state, enemy);

  // Pass B: remember fallen companions, legendaries, and bosses for procedural tombstones (capped at 12).
  if (enemy.isFollower || enemy.isLegendary || enemy.isBoss) {
    const rec = {
      name: enemy.name,
      killerName: killer?.name,
      cause: killer ? `Slain by ${killer.name}` : `Fell in ${state.zoneName}`,
      zoneName: state.zoneName,
      depth: state.depth,
      turn: state.turn,
    };
    state.recentDeaths = [...(state.recentDeaths ?? []), rec].slice(-12);
  }
  if (enemy.isBoss || enemy.isLegendary) {
    recordChronicleMilestone(
      state,
      'boss',
      `Felled ${enemy.name}`,
      killer ? `Brought down by ${killer.name} in ${state.zoneName}.` : `Fell in ${state.zoneName}.`,
      `kill:${enemy.id}`
    );
  }

  if (isOathbreaking) {
    getPilotBody(state).oathbreaker = true;
    for (const f of ALL_NON_PLAYER_FACTIONS) {
      state.factionRep[f] = (state.factionRep[f] ?? 0) - 150;
    }
    pushLog(
      state,
      `OATHBREAKER! You slew your water-sib ${enemy.name}! Every faction in Tob recoils (-150 all rep)!`,
      'damage'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'OATHBREAKER!', color: '#ef4444' });
  }

  if (creditedToPlayer && enemy.isLegendary && !enemy.isFollower) {
    const townsWereOpen = getTownGrudgeDays(state) === null;
    const ripples: string[] = [];
    for (const lf of enemy.lovedBy ?? []) {
      state.factionRep[lf] = (state.factionRep[lf] ?? 0) - 100;
      ripples.push(`-100 ${getFactionDisplayName(lf, state.sultans)}`);
    }
    for (const hf of enemy.hatedBy ?? []) {
      state.factionRep[hf] = (state.factionRep[hf] ?? 0) + 100;
      ripples.push(`+100 ${getFactionDisplayName(hf, state.sultans)}`);
    }
    if (ripples.length > 0) {
      pushLog(state, `Word of ${enemy.name}'s fall spreads: ${ripples.join(', ')}.`, 'system');
    }
    const grudge = getTownGrudgeDays(state);
    if (townsWereOpen && grudge !== null) pushLog(state, describeTownGrudge(grudge), 'damage');
  }

  const droppedPhysicalGear: TobItem[] = [];
  if (!enemy.isFollower) {
    for (const bp of enemy.bodyParts) {
      if (!bp.severed && bp.equipped) {
        droppedPhysicalGear.push({ ...bp.equipped, x: enemy.x, y: enemy.y });
        bp.equipped = null;
      }
    }
    if (droppedPhysicalGear.length > 0) {
      for (const gear of droppedPhysicalGear) {
        if (
          !isOriginalBody &&
          (gear.kind === 'weapon' || gear.kind === 'armor') &&
          gear.sultanIdx === undefined &&
          state.sultans.length > 0 &&
          nextRand(state) < 0.22
        ) {
          const s = state.sultans[randInt(state, 0, Math.min(2, state.sultans.length - 1))];
          gear.sultanIdx = s.index;
          gear.name = `Engraved ${gear.name}`;
          gear.valueDrams += 15;
          gear.loreText = s.deeds[0];
          gear.description = `${gear.description} Engraved with the sigil of ${s.name} (+100 cult standing while carried).`;
        }
        state.groundItems.push(gear);
      }
      if (isObserved) {
        pushLog(
          state,
          `${enemy.name} drops ${droppedPhysicalGear.map((g) => g.name).join(', ')}.`,
          'loot'
        );
      }
    } else if (nextRand(state) < 0.3) {
      const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
      const tpl = pickWeightedItemTemplate(state, {
        depth: state.depth,
        biome: owTile?.biome,
        landmarkId: owTile?.landmarkId,
        mode: 'enemy',
      });
      if (tpl) state.groundItems.push(createItemFromTemplate(state, tpl, enemy.x, enemy.y));
    }
  }

  // A contract's lost thing on a trader's stall is not lost again with the trader.
  const stallQuestGoods = (enemy.shopStock ?? []).filter((it) => it.questId);
  if (stallQuestGoods.length > 0) {
    enemy.shopStock = enemy.shopStock!.filter((it) => !it.questId);
    enemy.inventory = [...enemy.inventory, ...stallQuestGoods];
  }
  if (!enemy.isFollower && (!enemy.isDormantBody || isOriginalBody) && enemy.inventory.length > 0) {
    for (const it of enemy.inventory) state.groundItems.push({ ...it, x: enemy.x, y: enemy.y });
    if (isObserved) pushLog(state, `${enemy.name}'s pack spills open: ${enemy.inventory.map((it) => it.name).join(', ')}.`, 'loot');
    enemy.inventory = [];
  }

  // Quirk batch 8: what is left of the body, by a hash of the seed and its id (never the RNG). It lies last in
  // the pile, so G and auto-explore take the gear first.
  if (!isOriginalBody && !enemy.isDormantBody && leavesCorpse(state.seed, corpseSourceOf(enemy))) dropCorpse(state, enemy);

  if (isOriginalBody) {
    markMindTrapped(state);
    return;
  }

  if (enemy.isFollower) {
    pushLog(state, `Your companion ${enemy.name} falls in battle!`, 'damage');
    dropCompanionGear(state, enemy);
    return;
  }

  if (enemy.bossId === 'cistern_mind' && state.sump && !state.sump.mindSilenced) {
    patchSump(state, { mindSilenced: 'broken' });
    pushLog(state, 'The Cistern-Mind comes apart along its seams. Its sluice-arms fall still, and every sluice in the sanctum stops mid-cycle. The console on the rim goes on glowing.', 'crit');
    state.pendingAudio.push('mutation');
  }
  if (isCherub(enemy)) {
    const sultanName = state.sultans[0]?.name || 'the Ancient Sultan';
    const mythicBlade: TobItem = {
      id: `item-${state.nextId++}`,
      name: `${sultanName}'s Chrome Halberd`,
      kind: 'weapon',
      slot: 'hand',
      weaponClass: 'long_blade',
      glyph: '/',
      color: '#fde047',
      diceCount: 2,
      diceSides: 8,
      dmgBonus: 3,
      basePV: 12,
      maxPV: 16,
      hitBonus: 4,
      canDismember: true,
      mod: 'masterwork',
      valueDrams: 180,
      description: `Mythic chrome halberd claimed from the Stratum -5 Vault of ${sultanName}.`,
      x: enemy.x,
      y: enemy.y,
    };
    state.groundItems.push(mythicBlade);
    state.victory = true;
    state.victoryDismissed = false;
    state.victorySummary = `You shattered ${enemy.name} in the Stratum -5 Sultan Vault; ${mythicBlade.name} lies on the sanctum floor. Under the floor, for the first time in living memory, water is running.`;
    state.cherubBroken = true;
    pushLog(
      state,
      `VICTORY! ${enemy.name} shatters into gilded shards! Claim ${mythicBlade.name} from the sanctum floor!`,
      'crit'
    );
    state.recentPopups.push({ x: enemy.x, y: enemy.y, text: 'VAULT CONQUERED!', color: '#fde047' });
    state.pendingAudio.push('mutation');
  }

  if (nextRand(state) < 0.35) {
    const ammoTpls = ITEM_TEMPLATES.filter((it) => it.kind === 'ammo' && it.minDepth <= state.depth + 1);
    if (ammoTpls.length > 0) {
      state.groundItems.push(createItemFromTemplate(state, pickOne(state, ammoTpls), enemy.x, enemy.y));
    }
  }
  if (!creditedToPlayer) return;
  const gainedXp = awardKillXp(state, enemy.xpReward);
  triggerCustomMealEffect(state, 'on_kill');
  pushLog(state, `The ${enemy.name} collapses! (+${gainedXp} XP)`, 'loot');

  settleLevelUps(state);
}
