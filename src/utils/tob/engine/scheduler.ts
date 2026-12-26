/**
 * Caverns of Tob engine: advanceScheduler: time passing.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isPluralLimbLabel } from '../tobAnatomy';
import { ASH_LUNG_THIRST_MULT, getHungerState, hasCondition } from '../tobBody';
import { isActorUnderNormality } from '../tobChrono';
import { COMPANION_MEND_TURNS, getCompanionMend } from '../tobCompanions';
import { isWaterLike } from '../tobLiquids';
import { getElectricalProfile, getPhotosyntheticProfile } from '../tobMutations';
import { didClockPhaseChange, getClockPhase, getTobTime } from '../tobTime';
import type { MutationId, TobActor, TobGameState } from './model';
import { idxOf, isHostileToPlayer, nextRand, pushLog } from './core';
import { hasArt } from './defs';
import {
  announceClockPhase,
  applyClairvoyanceToFov,
  computeFov,
  getActorEffectiveQuickness,
  getBaseMutationRank,
  getCurrentZoneBiome,
  getMutationRank,
  getPlayerHeatThirstMultiplier,
  getStateFovRadius,
  hasCybernetic,
  isPlayerChilled,
  rollToughnessSave,
} from './stats';
import { checkQuestProgress } from './quests';
import { dischargeVoltaic, fireLaseBeam } from './combat';
import { checkShot } from './missiles';
import { checkDominationTether, killPlayer } from './domination';
import { takeNpcTurn } from './creatures';
import { getCompanions } from './companions';
import { rotAwayCorpses } from './corpses';
import { tickChemistryAndStatuses, tickElectricalCapacitor } from './chemistry';
import { easeGrudges } from './travel';
import { triggerCustomMealEffect } from './cooking';
import { tickWard } from './vows';
import { tickActorConditions } from './body';
import { tickPrecognition } from './precog';
import { takeHold } from './held';

/** Lets a Fugue echo use the caster's combat powers. Returns true if it spent its turn. */
export function useEchoAbility(
  state: TobGameState,
  echo: TobActor,
  hostiles: TobActor[],
  nearest: TobActor,
  nearestDist: number
): boolean {
  if (isActorUnderNormality(state.tiles[idxOf(echo.x, echo.y)], echo)) return false;
  echo.abilities = echo.abilities.map((a) => (a.cooldownLeft > 0 ? { ...a, cooldownLeft: a.cooldownLeft - 1 } : a));
  const ready = (id: MutationId) => echo.abilities.some((a) => a.id === id && a.cooldownLeft <= 0 && a.charges > 0);
  if (ready('electrical_generation')) {
    const reach = getElectricalProfile(getMutationRank(echo, 'electrical_generation')).radius;
    const inReach = hostiles.filter((h) => Math.max(Math.abs(h.x - echo.x), Math.abs(h.y - echo.y)) <= reach).length;
    // Echoes cannot recharge, so they hold the discharge until it is worth a turn.
    if ((inReach >= 2 || nearestDist === 1) && dischargeVoltaic(state, echo)) return true;
  }
  if (
    nearestDist >= 2 &&
    nearestDist <= 8 &&
    ready('light_manipulation') &&
    checkShot(state, echo, nearest.x, nearest.y, 'beam').verdict === 'clear'
  ) {
    return fireLaseBeam(state, echo, nearest);
  }
  return false;
}

/** Frees a beguiled creature: its old allegiance returns and the borrowed vigour leaves. */
export function releaseThrall(state: TobGameState, thrall: TobActor): void {
  const bond = thrall.beguiled;
  if (!bond) return;
  thrall.isFollower = false;
  thrall.faction = bond.fromFaction;
  thrall.maxHp = Math.max(1, thrall.maxHp - bond.bonusHp);
  thrall.hp = Math.min(thrall.hp, thrall.maxHp);
  thrall.beguiled = undefined;
  pushLog(state, `Your hold on the ${thrall.name} slips, and it remembers itself.`, 'info');
  state.recentPopups.push({ x: thrall.x, y: thrall.y, text: 'FREED', color: '#94a3b8' });
}

/** A death that ended a vision put the pilgrim back at its anchor: whatever was left of this turn never happened. */
function dropRevertedTurn(state: TobGameState): boolean {
  if (state.timelineReverted === undefined) return false;
  state.player.energy = state.timelineReverted;
  return true;
}

/** Lets the world answer the pilgrim's action, then takes from them whatever turns a stun or freeze names. */
export function advanceScheduler(state: TobGameState): void {
  runTurn(state);
  if (state.gameOver || state.timelineReverted !== undefined) return;
  const held = state.player.id;
  const lost = takeHold(state);
  for (let i = 0; i < lost; i++) {
    state.player.energy -= 100;
    runTurn(state);
    // Dead, back at an anchor, or shaken out of a borrowed body: the hold ends there.
    if (state.gameOver || state.timelineReverted !== undefined || state.player.id !== held) return;
    state.player.stunTurns = 0;
    state.player.freezeTurns = 0;
  }
  if (lost > 0) pushLog(state, 'You can move again.', 'info');
}

function runTurn(state: TobGameState): void {
  if (dropRevertedTurn(state)) return;
  state.player.hitFlash = Math.max(0, state.player.hitFlash - 0.5);
  for (const e of state.enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - 0.5);
  }

  let guard = 0;
  while (state.player.energy < 100 && !state.gameOver && guard < 120) {
    guard++;
    const actors: TobActor[] = [state.player, ...state.enemies];
    let minTicks = Infinity;
    const clockCtx = { turn: state.turn, depth: state.depth };
    for (const a of actors) {
      const needed = Math.max(0, 100 - a.energy);
      const effQn = getActorEffectiveQuickness(a, clockCtx);
      const ticks = needed / Math.max(25, effQn);
      if (ticks < minTicks) minTicks = ticks;
    }
    if (minTicks > 0 && Number.isFinite(minTicks)) {
      for (const a of actors) {
        const effQn = getActorEffectiveQuickness(a, clockCtx);
        a.energy += effQn * minTicks;
      }
    }

    const readyNpcs = state.enemies
      .filter((e) => e.energy >= 100)
      .sort((a, b) => b.energy - a.energy);

    for (const npc of readyNpcs) {
      if (state.gameOver) break;
      // The second test skips a body the player has snapped back into earlier in this same round.
      if (npc.hp <= 0 || npc.isPlayer) continue;
      takeNpcTurn(state, npc);
      if (dropRevertedTurn(state)) return;
      checkDominationTether(state);
    }
  }

  if (!state.gameOver) {
    state.turn += 1;
    easeGrudges(state, state.turn - 1);
    if (state.turn % 50 === 0) rotAwayCorpses(state);
    if (state.depth === 0 && didClockPhaseChange(state.turn - 1, state.turn)) {
      announceClockPhase(state, getCurrentZoneBiome(state), state.zoneName);
    }
    if ((state.player.lightTurns ?? 0) > 0) {
      state.player.lightTurns = (state.player.lightTurns ?? 1) - 1;
      if (state.player.lightTurns === 0 && state.depth === 0 && getTobTime(state.turn).isDark) {
        pushLog(state, 'Your flare-light gutters out. The dark closes back in.', 'info');
      }
    }
    if (state.clairvoyance && state.clairvoyance.turnsLeft > 0) {
      state.clairvoyance.turnsLeft -= 1;
      if (state.clairvoyance.turnsLeft <= 0) {
        state.clairvoyance = null;
        pushLog(state, 'Your Clairvoyance recedes; the stone turns opaque again.', 'info');
      }
    }

    for (const ab of state.player.abilities) {
      if (ab.cooldownLeft > 0) ab.cooldownLeft -= 1;
      if (ab.id === 'electrical_generation') {
        tickElectricalCapacitor(state, ab);
      } else if (ab.maxCharges > 0 && ab.charges < ab.maxCharges) {
        ab.rechargeCounter += 1;
        if (ab.rechargeCounter >= 8) {
          ab.rechargeCounter = 0;
          ab.charges += 1;
        }
      }
    }

    if (state.isLost) {
      state.lostTurns -= 1;
      if (state.lostTurns <= 0) {
        state.isLost = false;
        state.lostTurns = 0;
        pushLog(state, 'You recognize a ridge landmark and regain your bearings!', 'system');
      }
    }

    if (state.player.sprintTurns > 0) {
      state.player.sprintTurns -= 1;
      if (state.player.sprintTurns === 0) pushLog(state, 'Your sprint ends.', 'info');
    }
    if (state.player.sprintCooldown > 0) state.player.sprintCooldown -= 1;
    tickWard(state);
    if (state.player.salveTurns > 0) {
      state.player.salveTurns -= 1;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + (state.player.vow === 'flesh' ? 2 : 3));
    }
    if (state.player.shadeTurns > 0) {
      state.player.shadeTurns -= 1;
      if (state.player.shadeTurns === 0) pushLog(state, 'The shade oil fades—you return to full phase.', 'mutation');
    }

    tickChemistryAndStatuses(state);
    tickActorConditions(state);
    if (dropRevertedTurn(state)) return;
    tickPrecognition(state);
    checkQuestProgress(state);
    if (state.gameOver) return;

    if (state.player.bleedTurns > 0 && state.player.shadeTurns === 0) {
      state.player.bleedTurns -= 1;
      if (hasCybernetic(state.player, 'subdermal_aegis_weave') && state.player.bleedTurns > 0) {
        state.player.bleedTurns = Math.max(0, state.player.bleedTurns - 1);
      }
      const bleedLoss = state.player.defects?.includes('thin_blood') ? 2 : 1;
      state.player.hp -= bleedLoss;
      pushLog(state, `Blood trickles from your wound (-${bleedLoss} HP).`, 'damage');
      if (hasArt(state.player, 'stanching') && state.player.bleedTurns > 0) {
        state.player.bleedTurns = 0;
        pushLog(state, 'Your hands find the wound and close it.', 'info');
      }
      if (
        state.player.bleedTurns > 0 &&
        !state.player.defects?.includes('thin_blood') &&
        rollToughnessSave(state.player, 14, () => nextRand(state)).success
      ) {
        state.player.bleedTurns = Math.max(0, state.player.bleedTurns - 1);
        if (state.player.bleedTurns === 0) {
          pushLog(state, 'Your wound clots cleanly.', 'info');
        }
      }
      if (state.player.hp <= 0) {
        killPlayer(state, `Bled out in ${state.zoneName}`, { kind: 'bleed' });
        return;
      }
    }

    if (state.player.mutations.includes('regeneration')) {
      for (const bp of state.player.bodyParts) {
        if (bp.severed) {
          if (bp.regrowTurns <= 1) {
            bp.severed = false;
            bp.regrowTurns = 0;
            pushLog(state, `Your severed ${bp.label} ${isPluralLimbLabel(bp.label) ? 'knit' : 'knits'} back into place!`, 'mutation');
            state.pendingAudio.push('mutation');
          } else {
            bp.regrowTurns -= 1;
          }
        }
      }
    }

    const photoProfile = state.player.mutations.includes('photosynthetic_skin')
      ? getPhotosyntheticProfile(
          getBaseMutationRank(state.player, 'photosynthetic_skin'),
          getClockPhase(state.turn),
          state.depth
        )
      : null;
    const thirstRate =
      (hasCybernetic(state.player, 'biodynamic_power_plant') ? 0.22 : 0.35) *
      (state.player.mutations.includes('brine_gills') ? 0.65 : 1) *
      (state.player.defects?.includes('amphibious') ? 1.5 : 1) *
      (photoProfile?.active ? photoProfile.thirstMult : 1) *
      getPlayerHeatThirstMultiplier(state) *
      (hasArt(state.player, 'dry_fast') ? 0.6 : 1) *
      (hasCondition(state.player, 'ash_lung', 'active') ? ASH_LUNG_THIRST_MULT : 1);
    // Nobody arrives hungry: a pilgrim (or a borrowed body) counts from the first turn it is lived in.
    state.player.lastAteTurn ??= state.turn;
    {
      const nextHunger = getHungerState(state.turn, state.player.lastAteTurn, {
        photosynthetic: state.player.mutations.includes('photosynthetic_skin'),
        daylightSurface: Boolean(photoProfile?.active),
      });
      if (nextHunger === 'sated') state.player.hungerState = undefined;
      else if (state.player.hungerState !== nextHunger) {
        state.player.hungerState = nextHunger;
        pushLog(
          state,
          nextHunger === 'famished' ? 'You are famished (-1 STR, -1 AGI).' : 'Your stomach rumbles; you are hungry.',
          nextHunger === 'famished' ? 'damage' : 'info'
        );
      }
    }
    if (
      photoProfile?.active &&
      photoProfile.regenInterval > 0 &&
      state.turn % photoProfile.regenInterval === 0 &&
      state.player.hp < state.player.maxHp &&
      !isPlayerChilled(state)
    ) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    }
    if (
      state.player.mutations.includes('brine_gills') &&
      isWaterLike(state.tiles[idxOf(state.player.x, state.player.y)].liquid?.kind) &&
      state.turn % 2 === 0 &&
      state.player.hp < state.player.maxHp
    ) {
      state.player.hp += 1;
    }
    state.player.thirst += thirstRate;
    if (state.player.thirst >= 35 && state.player.waterDrams > 0) {
      state.player.waterDrams -= 1;
      state.player.thirst = 0;
      pushLog(state, 'You sip a dram of cool water from your waterskin.', 'water');
      triggerCustomMealEffect(state, 'on_drink');
      if (state.player.mealBuff?.id === 'hydration_surge' && state.player.hp < state.player.maxHp) {
        const before = state.player.hp;
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 6);
        pushLog(state, `Your Spiced Brine Stew surges as you drink (+${state.player.hp - before} HP)!`, 'mutation');
      }
      state.pendingAudio.push('drink');
    } else if (state.player.thirst >= 90) {
      state.player.hp -= 1;
      pushLog(state, 'Your throat cracks from dehydration (-1 HP)!', 'damage');
      if (state.player.hp <= 0) {
        killPlayer(state, `Died of thirst in ${state.zoneName}`, { kind: 'thirst' });
        return;
      }
    }

    const regenInterval = state.player.mutations.includes('regeneration') ? 4 : 12;
    if (
      state.turn % regenInterval === 0 &&
      state.player.hp < state.player.maxHp &&
      state.player.thirst < 75 &&
      !isPlayerChilled(state) &&
      (state.player.mutations.includes('regeneration') || !hasVisibleHostile(state))
    ) {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 1);
    }
    if (state.turn % COMPANION_MEND_TURNS === 0 && !hasVisibleHostile(state)) {
      for (const e of getCompanions(state)) {
        if (!e.isTemporalClone && e.bleedTurns <= 0) e.hp = Math.min(e.maxHp, e.hp + getCompanionMend(e.maxHp));
      }
    }

    computeFov(
      state.tiles,
      state.player.x,
      state.player.y,
      getStateFovRadius(state),
      state.visible,
      state.explored
    );
    applyClairvoyanceToFov(state);
  }
}

export function hasVisibleHostile(state: TobGameState): boolean {
  return state.enemies.some((e) => isHostileToPlayer(state, e) && state.visible[idxOf(e.x, e.y)] === 1);
}
