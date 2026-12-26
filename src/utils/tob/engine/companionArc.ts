/**
 * Caverns of Tob engine: Tally-00: met at the Rust Wells, its two errands, and the reckoning (words in tobCompanionArc).
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { buildBodyPlanParts } from '../tobAnatomy';
import {
  RECKONER_DEPTHS,
  RECKONER_ID,
  RECKONER_NAME,
  RECKONER_STANDING,
  RECKONER_STATS,
  RECONCILED_REP,
  type CompanionArcState,
  type LoyaltyOutcome,
  type ReckoningWay,
  TALLY_ID,
  TALLY_LANDMARK,
  TALLY_NAME,
  TALLY_QUEST_ID,
  TALLY_READING,
  TALLY_READING_ID,
  TALLY_READING_REACH,
  TALLY_REPAIR_TURNS,
  TALLY_WORDS,
  describeTallyStep,
  getTallyRecruitRefusal,
  isReckoner,
  isTallyActor,
} from '../tobCompanionArc';
import { feudRoll } from '../tobFeuds';
import { buildEffectiveFactionRep } from '../tobHistory';
import { getTalkDownChance } from '../tobReactions';
import type { BodyPart, TobActor, TobGameState, TobQuest } from './model';
import { MAP_W, cloneForMutation, findOpenBeside, idxOf, nextRand, owIdxOf, pushLog } from './core';
import { ENEMY_TEMPLATES } from './enemyTemplates';
import { getActorEffectiveEgo, getActorEffectiveWil } from './stats';
import { isEvicted } from './act3';
import { dropCompanionGear, settleLevelUps } from './combat';
import { getPilotBody } from './domination';
import { getReachableFloor } from './joinery';
import { buildHashedEnemy } from './population';
import { advanceScheduler, hasVisibleHostile } from './scheduler';
import { getMindPullOdds, isSlateReadingSpot, pilgrimReadsMinds } from './sultans';
import { getSumpStratumHere, isMindSpared } from './sump';
import { provokeActor } from './towns';

const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const at = (i: number) => ({ x: i % MAP_W, y: Math.floor(i / MAP_W) });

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

/** Tally-00 at the pilgrim's side in this zone. Render-safe. */
export function getTallyHere(state: TobGameState): TobActor | undefined {
  return state.viewMode === 'local' ? state.enemies.find((e) => isTallyActor(e) && e.isFollower && e.hp > 0) : undefined;
}

export function hasTallyReading(state: TobGameState): boolean {
  return getPilotBody(state).inventory.some((it) => it.id === TALLY_READING_ID);
}

/** Moves the arc, and the journal with it. */
function setArc(state: TobGameState, next: CompanionArcState): void {
  state.companionArc = next;
  const done = next.stage === 'died' || next.stage === 'reconciled' || next.stage === 'grown';
  const patch: Partial<TobQuest> = {
    description: describeTallyStep(next, hasTallyReading(state)),
    progress: next.stage === 'errand_1' ? 0 : next.stage === 'errand_2' ? 1 : next.stage === 'loyalty' ? 2 : 3,
    placeX: next.reckonerAt?.x,
    placeY: next.reckonerAt?.y,
    placeDepth: next.reckonerAt?.depth,
    completed: done,
  };
  state.quests = state.quests.map((q) => (q.id === TALLY_QUEST_ID ? { ...q, ...patch } : q));
}

// ----------------------------------------------------------------------------
// The meeting
// ----------------------------------------------------------------------------

/**
 * Puts Tally-00 at the lip of the dry wells whenever the pilgrim arrives there and has not yet taken it along.
 * It is not part of the zone's generation: it stands there on arrival, in cached ground as in new. Hash-chosen.
 */
function placeTally(state: TobGameState): void {
  if (state.depth !== 0 || (state.companionArc && state.companionArc.stage !== 'unmet')) return;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId !== TALLY_LANDMARK) return;
  if (state.enemies.some((e) => isTallyActor(e))) return;
  const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
  const spots = getReachableFloor(state, state.player, busy).filter((i) => {
    const d = cheb(at(i), state.player);
    return d >= 4 && d <= 9;
  });
  const seen = spots.filter((i) => state.visible[i] === 1);
  const pool = seen.length > 0 ? seen : spots;
  if (pool.length === 0) return;
  const i = pool[feudRoll(state.seed, state.owX, state.owY, 0, 'tally') % pool.length];
  state.enemies = [
    ...state.enemies,
    {
      ...buildTallyActor(at(i).x, at(i).y),
      isFollower: false,
      faction: 'robots',
      auditTruce: true,
      post: i,
      npcQuote: isEvicted(state) ? TALLY_WORDS.offLedger : TALLY_WORDS.greeting,
    },
  ];
  pushLog(state, TALLY_WORDS.seen, 'info');
}

/** Why Tally-00 will not come along, or null. Render-safe. */
export function getTallyRefusal(state: TobGameState): string | null {
  const eff = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  return getTallyRecruitRefusal(eff.robots ?? 0, state.companionArc, isEvicted(state));
}

/** Takes Tally-00 along from where it stands, once the machines no longer hunt the pilgrim (or never could stop). One action. */
export function performBefriendTally(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const met = prev.enemies.find((e) => isTallyActor(e) && !e.isFollower && e.hp > 0 && !e.provoked && cheb(e, prev.player) <= 1);
  if (!met) return prev;
  const state = cloneForMutation(prev);
  const refusal = getTallyRefusal(prev);
  if (refusal) {
    pushLog(state, `${TALLY_WORDS.hunted} (${refusal}.)`, 'info');
    return state;
  }
  state.enemies = state.enemies.map((e) =>
    e.id === met.id ? { ...e, isFollower: true, faction: 'player' as const, auditTruce: undefined, post: undefined, npcQuote: undefined, ledgerSworn: undefined } : e
  );
  state.activeTalkNpcId = null;
  state.quests = [
    ...state.quests.filter((q) => q.id !== TALLY_QUEST_ID),
    {
      id: TALLY_QUEST_ID,
      title: 'Struck Off, Still Counting',
      giver: 'Tally-00',
      description: '',
      kind: 'tally',
      targetCount: 3,
      progress: 0,
      rewardDrams: 0,
      rewardXp: 300,
      completed: false,
    },
  ];
  setArc(state, { stage: 'errand_1', recruited: true, retreated: false });
  pushLog(state, `Tally-00 ${isEvicted(state) ? TALLY_WORDS.joinedOffLedger : TALLY_WORDS.joined}`, 'mutation');
  state.recentPopups.push({ x: met.x, y: met.y, text: 'TALLY-00 JOINED', color: '#67e8f9' });
  state.pendingAudio.push('pickup');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

// ----------------------------------------------------------------------------
// The errands
// ----------------------------------------------------------------------------

/** Ground seen for the first time just now: never cached, and nothing explored beyond what is in sight. */
function isFreshGround(state: TobGameState): boolean {
  const tail = `:${state.depth}`;
  const here = Object.entries(state.zoneCache).some(
    ([k, z]) => (z.owX === state.owX && z.owY === state.owY && z.depth === state.depth) || k === `${state.owX}:${state.owY}${tail}`
  );
  return !here && state.explored.every((v, i) => v !== 1 || state.visible[i] === 1);
}

/**
 * Sends the Auditor: on the first arrival with Tally-00 at a middle stratum never walked before, away from any
 * landmark. Placed after the zone has finished generating, from hashes alone, so no roll and no cached ground moves.
 */
function placeReckoner(state: TobGameState): void {
  const arc = state.companionArc;
  if (arc?.stage !== 'errand_2' || arc.reckonerAt || !getTallyHere(state)) return;
  if (state.depth < RECKONER_DEPTHS[0] || state.depth > RECKONER_DEPTHS[1]) return;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId || !isFreshGround(state)) return;
  const tpl = ENEMY_TEMPLATES.find((t) => t.name === 'Salvage Automaton');
  const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
  // Clear of anything with a name or a war of its own; the common wild gives a stamping auditor room.
  const notable = state.enemies.filter((e) => !e.isFollower && (e.isLegendary || e.isBoss || e.isGuardian || e.feud || e.purge));
  const spots = getReachableFloor(state, state.player, busy).filter((i) => {
    const d = cheb(at(i), state.player);
    return d >= 8 && d <= 24 && notable.every((e) => cheb(at(i), e) > 9);
  });
  if (!tpl || spots.length === 0) return;
  const i = spots[feudRoll(state.seed, state.owX, state.owY, state.depth, 'reckoner') % spots.length];
  const named = new Set(notable.map((e) => e.id));
  state.enemies = state.enemies.filter((e) => e.isFollower || e.isMerchant || named.has(e.id) || cheb(at(i), e) > 6);
  const r = buildHashedEnemy(state, tpl, i, 0);
  state.enemies.push({
    ...r,
    id: RECKONER_ID,
    name: RECKONER_NAME,
    hp: RECKONER_STATS.hp,
    maxHp: RECKONER_STATS.hp,
    baseAV: RECKONER_STATS.av,
    baseDV: RECKONER_STATS.dv,
    level: RECKONER_STATS.level,
    quickness: RECKONER_STATS.quickness,
    attrs: { ...r.attrs, wil: RECKONER_STATS.wil },
    xpReward: RECKONER_STATS.xpReward,
    naturalWeapon: { ...RECKONER_STATS.weapon },
    color: '#fda4af',
    auditTruce: true,
    post: i,
    npcQuote: TALLY_WORDS.demand,
  });
  setArc(state, { ...arc, reckonerAt: { x: state.owX, y: state.owY, depth: state.depth } });
  pushLog(state, TALLY_WORDS.waiting, 'info');
}

/** Every arrival: Tally-00 at its dial, back from repairs, sent for, or with a word at the sanctum's door (called by settleOnArrival). */
export function settleTally(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  placeTally(state);
  returnTally(state);
  placeReckoner(state);
  const arc = state.companionArc;
  if (arc && !arc.sanctumSaid && getSumpStratumHere(state) === 'sanctum' && getTallyHere(state) && state.enemies.some((e) => isMindSpared(state, e))) {
    state.companionArc = { ...arc, sanctumSaid: true };
    pushLog(state, TALLY_WORDS.sanctum, 'info');
  }
}

/** Every turn (from checkQuestProgress): whether an errand is done where the pilgrim stands. */
export function advanceTally(state: TobGameState): void {
  const arc = state.companionArc;
  if (!arc?.recruited || arc.retreated || (arc.stage !== 'errand_1' && arc.stage !== 'errand_2')) return;
  const tally = getTallyHere(state);
  if (!tally) return;
  if (arc.stage === 'errand_1') {
    if (cheb(tally, state.player) > TALLY_READING_REACH || !isSlateReadingSpot(state) || hasVisibleHostile(state)) return;
    const body = getPilotBody(state);
    body.inventory = [
      ...body.inventory.filter((it) => it.id !== TALLY_READING_ID),
      { ...TALLY_READING, kind: 'relic', glyph: '~', color: '#67e8f9', weight: 0.1, valueDrams: 0, questId: TALLY_QUEST_ID },
    ];
    setArc(state, { ...arc, stage: 'errand_2' });
    pushLog(state, TALLY_WORDS.read, 'loot');
    pushLog(state, TALLY_WORDS.recalled, 'mutation');
    state.recentPopups.push({ x: tally.x, y: tally.y, text: 'READING TAKEN', color: '#67e8f9' });
    state.pendingAudio.push('pickup');
    return;
  }
  const r = state.enemies.find((e) => isReckoner(e) && e.hp > 0);
  if (!r || state.visible[idxOf(r.x, r.y)] !== 1) return;
  setArc(state, { ...arc, stage: 'loyalty' });
  pushLog(state, `${RECKONER_NAME}: “${TALLY_WORDS.demand}”`, 'crit');
  pushLog(state, TALLY_WORDS.reckoning, 'mutation');
}

// ----------------------------------------------------------------------------
// The reckoning
// ----------------------------------------------------------------------------

export interface ReckoningTerms {
  /** Why each case cannot be stated, or null. */
  bars: Record<ReckoningWay, string | null>;
  /** Odds of being believed, and by what: Ego, or a telepath's Will if that is the better. */
  odds: number;
  by: 'Ego' | 'Will';
}

/** What may be said to the Auditor while no blood is drawn; null when there is nothing to settle. Render-safe. */
export function getReckoningTerms(state: TobGameState, npc: TobActor): ReckoningTerms | null {
  if (!isReckoner(npc) || npc.provoked || state.companionArc?.stage !== 'loyalty' || !getTallyHere(state)) return null;
  const ego = getTalkDownChance(getActorEffectiveEgo(state.player), getActorEffectiveWil(npc), state.player.level, npc.level ?? 1);
  const will = pilgrimReadsMinds(state) ? getMindPullOdds(state, npc) : 0;
  const robots = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans).robots ?? 0;
  return {
    bars: {
      reading: hasTallyReading(state) ? null : 'You are not carrying it',
      words: null,
      standing: isEvicted(state) ? 'The ledger has you filed as an error' : robots >= RECKONER_STANDING ? null : `Needs ${RECKONER_STANDING} standing`,
    },
    odds: Math.max(ego, will),
    by: will > ego ? 'Will' : 'Ego',
  };
}

/** States a case to the Auditor, or refuses it. Refusing, or not being believed, draws blood. One action. */
export function performFaceReckoner(prev: TobGameState, way: ReckoningWay | 'refuse'): TobGameState {
  const before = prev.enemies.find((e) => isReckoner(e) && e.hp > 0);
  const terms = before && getReckoningTerms(prev, before);
  if (prev.gameOver || !before || !terms || cheb(before, prev.player) > 2) return prev;
  if (way !== 'refuse' && terms.bars[way]) return prev;
  const state = cloneForMutation(prev);
  const r = state.enemies.find((e) => e.id === before.id)!;
  state.activeTalkNpcId = null;
  if (way === 'refuse' || (way === 'words' && nextRand(state) >= terms.odds)) {
    pushLog(state, way === 'refuse' ? TALLY_WORDS.refused : `${TALLY_WORDS.unmoved} (${terms.by}, ${Math.round(terms.odds * 100)}%.)`, 'damage');
    provokeActor(state, r);
    state.recentPopups.push({ x: r.x, y: r.y, text: 'RECALL ENFORCED', color: '#f87171' });
  } else settleReckoning(state, 'reconciled', way);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** The arc's end. `way` says how it was settled in words. */
function settleReckoning(state: TobGameState, outcome: LoyaltyOutcome, way?: ReckoningWay): void {
  const body = getPilotBody(state);
  body.inventory = body.inventory.filter((it) => it.id !== TALLY_READING_ID);
  const arc = state.companionArc!;
  setArc(state, { ...arc, stage: outcome, recruited: outcome !== 'died', outcome, reckonerAt: undefined });
  if (outcome === 'died') {
    pushLog(state, TALLY_WORDS.died, 'damage');
    return;
  }
  const tally = getTallyHere(state) ?? state.player;
  if (outcome === 'grown') {
    // The lesson is the pilgrim's own, in whatever body they came down in.
    body.taughtWardUnbind = true;
    pushLog(state, TALLY_WORDS.grown, 'mutation');
    state.recentPopups.push({ x: tally.x, y: tally.y, text: 'ITS OWN BOOK', color: '#67e8f9' });
  } else {
    const rep = RECONCILED_REP[way ?? 'reading'];
    state.enemies = state.enemies.filter((e) => !isReckoner(e));
    state.factionRep.robots = (state.factionRep.robots ?? 0) + rep;
    pushLog(state, `${TALLY_WORDS[way ?? 'reading']} (+${rep} Eater Automata.)`, 'mutation');
    state.recentPopups.push({ x: tally.x, y: tally.y, text: 'RECALL VOID', color: '#67e8f9' });
  }
  const reward = state.quests.find((q) => q.id === TALLY_QUEST_ID)?.rewardXp ?? 0;
  state.player.xp += reward;
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
}

/**
 * The Auditor's end (from handleEnemyDeath). Once blood was drawn over Tally-00 and it is here to see it, the arc is
 * settled. Killed by anything else, or with Tally-00 away, it settles nothing: another is sent to the next new ground.
 */
export function handleReckonerDeath(state: TobGameState, enemy: TobActor): void {
  const arc = state.companionArc;
  if (!isReckoner(enemy) || !arc || (arc.stage !== 'errand_2' && arc.stage !== 'loyalty')) return;
  if (arc.stage === 'loyalty' && enemy.provoked && getTallyHere(state)) {
    settleReckoning(state, 'grown');
    return;
  }
  setArc(state, { ...arc, stage: 'errand_2', reckonerAt: undefined });
  pushLog(state, TALLY_WORDS.lost, 'info');
}

/** Its repairs done, Tally-00 falls in again at the pilgrim's next arrival. */
function returnTally(state: TobGameState): void {
  const arc = state.companionArc;
  if (!arc?.retreated || state.turn - (arc.retreatedAt ?? 0) < TALLY_REPAIR_TURNS) return;
  const spot = findOpenBeside(state, state.player.x, state.player.y, 3);
  if (!spot) return;
  state.enemies = [...state.enemies, buildTallyActor(spot.x, spot.y)];
  state.companionArc = { ...arc, retreated: false, retreatedAt: undefined };
  pushLog(state, 'Tally-00 is waiting for you here, one plate newer than the rest.', 'mutation');
}

/**
 * A fallen Tally-00 retreats, its gear left where it fell, everywhere but in the fight over its own number: with
 * blood drawn and the Auditor still standing it stays, and is lost for good. True when it got away.
 */
export function handleTallyDefeat(state: TobGameState, enemy: TobActor): boolean {
  if (!isTallyActor(enemy)) return false;
  const arc = state.companionArc;
  if (!arc?.recruited) {
    // Not yet anyone's: the pilgrim's own hand ends it; wildlife only sends it off until they next come by.
    if (enemy.provoked) {
      state.companionArc = { stage: 'died', recruited: false, outcome: 'died' };
      return false;
    }
    state.enemies = state.enemies.filter((e) => e.id !== enemy.id);
    pushLog(state, 'The one at the dial folds itself small and is gone between two stones, book and all.', 'info');
    return true;
  }
  if (arc.stage === 'loyalty' && state.enemies.some((e) => isReckoner(e) && e.provoked && e.hp > 0)) {
    settleReckoning(state, 'died');
    return false;
  }
  dropCompanionGear(state, enemy);
  state.enemies = state.enemies.filter((e) => e.id !== enemy.id);
  if (state.lockedTargetId === enemy.id) state.lockedTargetId = null;
  state.companionArc = { ...arc, retreated: true, retreatedAt: state.turn };
  pushLog(state, 'Tally-00 vents steam and retreats from the field to repair.', 'info');
  return true;
}
