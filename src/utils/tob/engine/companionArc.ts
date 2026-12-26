/**
 * Caverns of Tob engine: Tally-00 companion arc and loyalty climax.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { buildBodyPlanParts } from '../tobAnatomy';
import {
  type LoyaltyOutcome,
  TALLY_ID,
  TALLY_NAME,
  TALLY_REPAIR_TURNS,
  getTallyRecruitRefusal,
  isTallyActor,
} from '../tobCompanionArc';
import { buildEffectiveFactionRep } from '../tobHistory';
import type { BodyPart, TobActor, TobGameState } from './model';
import { cloneForMutation, findOpenBeside, pushLog } from './core';
import { dropCompanionGear } from './combat';

function buildTallyActor(x: number, y: number): TobActor {
  return {
    id: TALLY_ID,
    name: TALLY_NAME,
    isPlayer: false,
    isFollower: true,
    isLoyaltyCompanion: true,
    aiRole: 'melee',
    faction: 'player',
    genotype: 'truekin',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyPlanParts('construct') as BodyPart[],
    x,
    y,
    hp: 110,
    maxHp: 110,
    attrs: { str: 18, agi: 16, tou: 20, int: 18, wil: 18, ego: 14 },
    baseAV: 10,
    baseDV: 6,
    quickness: 105,
    energy: 0,
    level: 8,
    xp: 0,
    xpReward: 0,
    glyph: 'T',
    color: '#67e8f9',
    spriteSlug: 'automaton',
    naturalWeapon: {
      name: 'calibrated caliper',
      diceCount: 2,
      diceSides: 6,
      basePV: 7,
      maxPV: 10,
    },
    inventory: [],
    waterDrams: 0,
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
}

/** Recruits Tally-00 once Eater Machine standing reaches 50+. */
export function performBefriendTally(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const eff = buildEffectiveFactionRep(prev.factionRep, prev.player, prev.sultans);
  const refusal = getTallyRecruitRefusal(eff.robots ?? 0, prev.companionArc);
  if (refusal) {
    const s = cloneForMutation(prev);
    pushLog(s, refusal, 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const spot = findOpenBeside(state, state.player.x, state.player.y, 3);
  if (!spot) {
    pushLog(state, 'There is no room here for Tally-00 to stand.', 'info');
    return state;
  }
  state.enemies = [...state.enemies.filter((e) => !isTallyActor(e)), buildTallyActor(spot.x, spot.y)];
  state.companionArc = { stage: 'errand_1', recruited: true, retreated: false };
  pushLog(state, `${TALLY_NAME} falls in behind you, clicking its ledger-wheel.`, 'mutation');
  state.recentPopups.push({ x: spot.x, y: spot.y, text: 'TALLY-00 JOINED', color: '#67e8f9' });
  state.pendingAudio.push('pickup');
  return state;
}

/** Advances Tally-00's multi-quest arc (`errand_1` -> `errand_2` -> `loyalty` -> outcome). */
export function performAdvanceTallyArc(
  prev: TobGameState,
  outcome?: LoyaltyOutcome
): TobGameState {
  if (prev.gameOver || !prev.companionArc) return prev;
  const cur = prev.companionArc.stage;
  const state = cloneForMutation(prev);
  const tally = state.enemies.find((e) => isTallyActor(e) && e.hp > 0);
  if (!tally && prev.companionArc.recruited) {
    pushLog(state, 'Tally-00 is not here to hear it.', 'info');
    return state;
  }

  if (cur === 'errand_1') {
    state.companionArc = { ...state.companionArc!, stage: 'errand_2' };
    pushLog(state, 'Tally-00 logs the first calibration and asks to inspect the lower manifolds.', 'info');
    return state;
  }
  if (cur === 'errand_2') {
    state.companionArc = { ...state.companionArc!, stage: 'loyalty' };
    pushLog(state, 'Tally-00 opens its sealed register: one last reckoning remains.', 'mutation');
    return state;
  }
  if (cur === 'loyalty' && outcome) {
    if (outcome === 'died') {
      if (tally) dropCompanionGear(state, tally);
      state.enemies = state.enemies.filter((e) => !isTallyActor(e));
      state.companionArc = { stage: 'died', recruited: false, outcome: 'died' };
      pushLog(state, 'Tally-00 locks its joints and goes dark for good.', 'damage');
    } else if (outcome === 'reconciled') {
      state.companionArc = { stage: 'reconciled', recruited: true, outcome: 'reconciled' };
      state.factionRep.robots = (state.factionRep.robots ?? 0) + 100;
      pushLog(state, 'Tally-00 reconciles its old ledger (+100 Eater Machines).', 'mutation');
    } else if (outcome === 'grown') {
      state.companionArc = { stage: 'grown', recruited: true, outcome: 'grown' };
      state.player.taughtWardUnbind = true;
      pushLog(
        state,
        'Tally-00 scratches a quiet unbinding cadence into your palm: the Cistern-Mind’s ward will never close again.',
        'mutation'
      );
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WARD UNBOUND', color: '#67e8f9' });
    }
    return state;
  }
  return prev;
}

/** Its repairs done, Tally-00 falls in again at the pilgrim's next arrival (called by settleOnArrival). */
export function returnTally(state: TobGameState): void {
  const arc = state.companionArc;
  if (!arc?.retreated || state.viewMode !== 'local' || state.turn - (arc.retreatedAt ?? 0) < TALLY_REPAIR_TURNS) return;
  const spot = findOpenBeside(state, state.player.x, state.player.y, 3);
  if (!spot) return;
  state.enemies = [...state.enemies, buildTallyActor(spot.x, spot.y)];
  state.companionArc = { ...arc, retreated: false, retreatedAt: undefined };
  pushLog(state, 'Tally-00 is waiting for you here, one plate newer than the rest.', 'mutation');
}

/** Outside the loyalty climax, Tally-00 retreats rather than dying permanently. Its gear is left where it fell. */
export function handleTallyDefeat(state: TobGameState, enemy: TobActor): boolean {
  if (!isTallyActor(enemy)) return false;
  if (state.companionArc?.stage === 'loyalty') {
    // This one is for keeps: the arc ends here, and the caller sees to the body.
    state.companionArc = { stage: 'died', recruited: false, outcome: 'died' };
    pushLog(state, 'Tally-00 goes dark with its last register open.', 'damage');
    return false;
  }
  dropCompanionGear(state, enemy);
  state.enemies = state.enemies.filter((e) => e.id !== enemy.id);
  if (state.lockedTargetId === enemy.id) state.lockedTargetId = null;
  state.companionArc = {
    ...(state.companionArc ?? { stage: 'errand_1', recruited: true }),
    retreated: true,
    retreatedAt: state.turn,
  };
  pushLog(state, 'Tally-00 vents steam and retreats from the field to repair.', 'info');
  return true;
}
