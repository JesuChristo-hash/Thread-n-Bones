/**
 * Caverns of Tob engine: being noticed: shadow, spotting, noise, and lifting from pockets.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { WITNESS_RADIUS } from '../tobCrime';
import { getFactionDisplayName } from '../tobFactions';
import { ACT2_QUEST_ID, ACT2_STEP } from '../tobQuests';
import {
  BOND_BREAK_REP,
  DARK_SPOT_RANGE,
  EYELESS,
  LIFT_NOISE,
  OOZE_REACH_BURN,
  OOZE_REACH_RUST,
  POCKETLESS,
  SPOT_RANGE,
  getLiftChance,
  getPurseTake,
  getSpotRange,
  isDarkAt,
  spreadNoise,
} from '../tobStealth';
import { getClockPhase } from '../tobTime';
import { QUIET_TILES } from '../tobSkills';
import type { TobActor, TobGameState } from './model';
import { hasSkill } from './defs';
import {
  MAP_H,
  MAP_W,
  cloneForMutation,
  idxOf,
  isHostileToPlayer,
  isWalkableTile,
  nextRand,
  pushLog,
  randInt,
} from './core';
import { getActorEffectiveAgi, hasCybernetic, isPlayerLit, rustActorGear } from './stats';
import { isItemInWorld } from './quests';
import { receiveItem } from './containers';
import { isAtWork, provokeActor } from './towns';
import { reportCrime } from './crime';
import { killPlayer } from './domination';
import { advanceScheduler } from './scheduler';

// ----------------------------------------------------------------------------
// Quirk batch 6: noticing, routines, noise and lifting (rules in tob/tobStealth.ts).
// ----------------------------------------------------------------------------
export const WAKE_TURNS = 100;
export const LITURGY_ID = 'act2-liturgy-strip';

/** The pilgrim stands in the dark (night above, anywhere below) with no light carried and no fire near. */
export function isPilgrimInShadow(state: TobGameState): boolean {
  return state.viewMode === 'local' && isDarkAt(state.depth, getClockPhase(state.turn)) && !isPlayerLit(state);
}

/**
 * Pass B: the exact Batch 6 detection radius around the pilgrim (5 dark vs. 9 lit, adjusted for Quiet Step).
 * Pure/render-safe: drives both the canvas radial falloff ring and the sky-widget telemetry.
 */
export function getPilgrimDetectionRadius(state: TobGameState): { radius: number; dark: boolean; lit: boolean } {
  const dark = state.viewMode === 'local' && isDarkAt(state.depth, getClockPhase(state.turn));
  const lit = isPlayerLit(state);
  const base = dark && !lit ? DARK_SPOT_RANGE : SPOT_RANGE;
  const radius = hasSkill(state.player, 'wf_quiet') ? Math.max(1, base - QUIET_TILES) : base;
  return { radius, dark, lit };
}

function hasDarkSight(a: TobActor): boolean {
  return Boolean(a.mutations?.includes('lantern_eyes')) || hasCybernetic(a, 'night_vision') || hasCybernetic(a, 'nocturnal_thermograph');
}

function isDarkFor(state: TobGameState, observer: TobActor): boolean {
  return state.viewMode === 'local' && isDarkAt(state.depth, getClockPhase(state.turn)) && !hasDarkSight(observer);
}

/**
 * How far `npc` first picks out the pilgrim's side right now. Stealth only decides the first sighting: a
 * creature already hunting, or hurt by anything, sees at its full range. Render-safe.
 */
export function getNpcSpotRange(state: TobGameState, npc: TobActor): number {
  if (npc.aiState === 'hunting' || npc.hp < npc.maxHp) return SPOT_RANGE;
  const range = getSpotRange({ faction: npc.faction, dark: isDarkFor(state, npc), lit: isPlayerLit(state), distracted: isAtWork(state, npc) });
  return hasSkill(state.player, 'wf_quiet') ? Math.max(1, range - QUIET_TILES) : range;
}

export function getWitnessRadius(state: TobGameState, a: TobActor): number {
  return getSpotRange({
    faction: a.faction,
    dark: isDarkFor(state, a),
    lit: isPlayerLit(state),
    distracted: isAtWork(state, a),
    base: WITNESS_RADIUS,
  });
}

/**
 * A noise carried by walking distance through open ground (walls and shut doors stop it). Sleepers it
 * reaches wake; with `alertHostiles`, hostiles that had not noticed the pilgrim come to look. A feud's
 * standoff keeps to its own earshot rule.
 */
/** Post-audit: sleepers a noise this many steps from (x, y) would wake. Changes nothing; render-safe. */
export function getSleepersInEarshot(state: TobGameState, x: number, y: number, steps: number): TobActor[] {
  if (state.viewMode !== 'local' || !state.enemies.some((a) => a.asleep && a.hp > 0)) return [];
  const reach = spreadNoise(MAP_W, MAP_H, x, y, steps, (i) => isWalkableTile(state.tiles[i].kind));
  return state.enemies.filter((a) => a.asleep && a.hp > 0 && reach.has(idxOf(a.x, a.y)));
}

/** Returns how many hostiles it set on the pilgrim's trail. */
export function makeNoise(state: TobGameState, x: number, y: number, steps: number, alertHostiles: boolean): number {
  if (state.viewMode !== 'local') return 0;
  const reach = spreadNoise(MAP_W, MAP_H, x, y, steps, (i) => isWalkableTile(state.tiles[i].kind));
  let woke = 0;
  let roused = 0;
  for (const a of state.enemies) {
    if (a.hp <= 0 || !reach.has(idxOf(a.x, a.y))) continue;
    if (a.asleep) {
      a.asleep = false;
      a.wokeUntil = state.turn + WAKE_TURNS;
      woke++;
      if (state.visible[idxOf(a.x, a.y)] === 1) state.recentPopups.push({ x: a.x, y: a.y, text: 'AWAKE', color: '#fde68a' });
    }
    if (alertHostiles && a.aiState !== 'hunting' && !a.feud?.waiting && !a.isFollower && !a.isDormantBody && isHostileToPlayer(state, a)) {
      a.aiState = 'hunting';
      a.lastSeenPlayer = { x, y };
      roused++;
    }
  }
  if (woke > 0) pushLog(state, woke === 1 ? 'Someone nearby wakes with a start.' : `${woke} sleepers nearby wake with a start.`, 'info');
  return roused;
}

/** Why the pilgrim cannot lift from this one (null = they can try). Render-safe. */
export function getLiftRefusal(state: TobGameState, npc: TobActor): string | null {
  if (npc.hp <= 0) return 'There is no one there to lift from.';
  if (npc.isFollower) return 'You do not pick a companion’s pocket: ask for what you want.';
  if (npc.isDormantBody || state.domination?.originalBodyId === npc.id) return 'That is your own body.';
  if (npc.isBoss) return `Nothing on ${npc.name} is within a thief’s reach.`;
  if (POCKETLESS.has(npc.faction)) {
    return npc.inventory.some((it) => it.questId)
      ? `The ${npc.name} carries it in its jaws: there is no pocket to pick.`
      : `The ${npc.name} has nothing a hand could lift.`;
  }
  if (state.activeTalkNpcId === npc.id || state.activeTradeNpcId === npc.id) return 'Not while they are looking you in the eye.';
  if (isHostileToPlayer(state, npc) && (npc.aiState === 'hunting' || npc.hp < npc.maxHp)) {
    return `The ${npc.name} has seen you: there is no lifting from it now.`;
  }
  return null;
}

/** The odds of a clean lift from `npc` right now (after getLiftRefusal). Render-safe. */
export function getLiftOdds(state: TobGameState, npc: TobActor): number {
  const hands = state.player.bodyParts.filter((bp) => bp.slot === 'hand' && !bp.severed).length;
  return getLiftChance({
    agi: getActorEffectiveAgi(state.player),
    wil: npc.attrs?.wil ?? 10,
    level: npc.level ?? 1,
    asleep: npc.asleep,
    distracted: isAtWork(state, npc),
    dark: !EYELESS.has(npc.faction) && isPilgrimInShadow(state),
    extraHands: hands - 2,
  });
}

/** A water-sib who would sell the Fourth Name keeps it written on a liturgy strip, while Act II asks for it. */
function carriesLiturgy(state: TobGameState, npc: TobActor): boolean {
  if (state.fourthNameKnown || !npc.waterRitualDone || npc.bondBroken) return false;
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  return act2?.progress === ACT2_STEP.NAME;
}

/**
 * Lift from the person (or the unaware creature) beside you. One roll: a clean lift takes one thing from
 * their own pocket (never a stall's shelves), or a slice of their purse once; goods lifted from the peaceful
 * are stolen goods. A botch is a theft in plain sight: the mark turns, the room hears it, and a water-sib's
 * bond breaks for good (waterBondCount keeps its tally). Reaching into an ooze burns, clean or not.
 */
export function performLift(prev: TobGameState, dx: number, dy: number): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || (!dx && !dy) || Math.abs(dx) > 1 || Math.abs(dy) > 1) return prev;
  const markPrev = prev.enemies.find((e) => e.x === prev.player.x + dx && e.y === prev.player.y + dy && e.hp > 0);
  const why = markPrev ? getLiftRefusal(prev, markPrev) : 'There is no one there to lift from.';
  if (why || !markPrev) {
    const s = cloneForMutation(prev);
    pushLog(s, why ?? 'There is no one there to lift from.', 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === markPrev.id)!;
  const hostile = isHostileToPlayer(state, npc);
  const chance = getLiftOdds(state, npc);
  if (carriesLiturgy(state, npc) && !isItemInWorld(state, LITURGY_ID)) {
    npc.inventory = [
      ...npc.inventory,
      {
        id: LITURGY_ID,
        name: 'Liturgy Strip of the Fourth Reign',
        kind: 'relic',
        glyph: '~',
        color: '#fde047',
        weight: 0.1,
        valueDrams: 0,
        questId: ACT2_QUEST_ID,
        description: 'A strip of oiled linen lettered for the faithful, wound tight. The Fourth Sultan’s override name is on it.',
      },
    ];
  }
  const clean = nextRand(state) < chance;
  if (EYELESS.has(npc.faction)) {
    const burn = randInt(state, OOZE_REACH_BURN[0], OOZE_REACH_BURN[1]);
    state.player.hp -= burn;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${burn} ACID`, color: '#a3e635' });
    pushLog(state, `You reach into the ${npc.name} to the elbow; its acid bites (-${burn} HP).`, 'damage');
    rustActorGear(state, state.player, OOZE_REACH_RUST, ['hand', 'arm'], `the ${npc.name}`);
    if (state.player.hp <= 0 && killPlayer(state, `Dissolved reaching into ${npc.name}`, { kind: 'acid', killerName: npc.name, killerFaction: npc.faction })) return state;
  }
  if (clean) {
    const take = npc.purseLifted ? 0 : getPurseTake(npc.waterDrams ?? 0);
    const options = npc.inventory.length + (take > 0 ? 1 : 0);
    if (options === 0) {
      pushLog(state, `${npc.name}’s pockets are empty.`, 'info');
    } else {
      const k = randInt(state, 0, options - 1);
      if (k === npc.inventory.length) {
        npc.waterDrams = (npc.waterDrams ?? 0) - take;
        npc.purseLifted = true;
        state.player.waterDrams += take;
        pushLog(state, `You lift ${take} drams from ${npc.name}’s purse${npc.asleep ? ' as they sleep' : ''}, unnoticed.`, 'loot');
      } else {
        const item = npc.inventory[k];
        npc.inventory = npc.inventory.filter((_, j) => j !== k);
        const mark = !item.questId && !hostile && npc.faction !== 'player' ? npc.faction : undefined;
        const got = receiveItem(state, item, mark);
        pushLog(state, `You lift ${got} off ${npc.name}${npc.asleep ? ' as they sleep' : ''}, unnoticed.`, 'loot');
      }
      state.recentPopups.push({ x: npc.x, y: npc.y, text: 'LIFTED', color: '#a5f3fc' });
    }
  } else {
    pushLog(state, `${npc.name} catches your hand${npc.asleep ? ' as they wake' : ''}!`, 'damage');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'CAUGHT', color: '#f87171' });
    npc.asleep = false;
    npc.wokeUntil = state.turn + WAKE_TURNS;
    if (hostile) {
      npc.aiState = 'hunting';
      npc.lastSeenPlayer = { x: state.player.x, y: state.player.y };
    } else {
      const sib = Boolean(npc.waterRitualDone) && !state.domination;
      provokeActor(state, npc);
      reportCrime(state, 'theft', { x: npc.x, y: npc.y, victimFaction: npc.faction, victimId: npc.id, thing: 'purse' }, true);
      if (sib) {
        // The oldest taboo: the bond ends for good. What they told you stays told (waterBondCount keeps its tally).
        npc.waterRitualDone = false;
        npc.bondBroken = true;
        if (npc.faction !== 'player') state.factionRep[npc.faction] = (state.factionRep[npc.faction] ?? 0) - BOND_BREAK_REP;
        pushLog(state, `"We shared water, and you put your hand in my purse." ${npc.name} will never pour for you again (-${BOND_BREAK_REP} ${getFactionDisplayName(npc.faction, state.sultans)}).`, 'damage');
      }
    }
    makeNoise(state, npc.x, npc.y, LIFT_NOISE, true);
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
