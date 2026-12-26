/**
 * Caverns of Tob engine: the main quest and Act II: steps, elders, places, markers, checkQuestProgress.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { describeTallyStep } from '../tobCompanionArc';
import { getSideQuestOffer, getSideQuestPlace, getSideQuestTask, getSideQuestTurnIn, syncSideQuests } from './sideQuests';
import { isWardenLike } from '../tobCrime';
import { GRUDGE_FADE_PER_DAY } from '../tobFactions';
import { buildEffectiveFactionRep } from '../tobHistory';
import {
  ACT2_QUEST_ID,
  ACT2_QUEST_TITLE,
  ACT2_STEP,
  ACT2_WORDS,
  MAIN_NAMES_DRAMS,
  MAIN_NAMES_XP,
  MAIN_QUEST_ID,
  MAIN_QUEST_TITLE,
  MAIN_REWARD_DRAMS,
  MAIN_REWARD_XP,
  MAIN_STEP,
  MAIN_WORDS,
  MAX_OPEN_CONTRACTS,
  NAMES_NEEDED,
  NAME_AV_LOSS,
  NAME_HP_LOSS,
  describeAct2Step,
  describeMainStep,
  describeTownGrudge,
  describeWay,
} from '../tobQuests';
import { ACT3_STEP, VERDICT_SUMMARY, describeAct3Step } from '../tobSump';
import { TEETH_MAX } from '../tobTeeth';
import { getGuardianBlow } from '../tobGuardians';
import { getSettlementBlueprint, resolveSettlementId } from '../tobVillages';
import type {
  LandmarkId,
  OverworldTile,
  SultanRecord,
  TileCell,
  TobActor,
  TobGameState,
  TobItem,
  TobQuest,
} from './model';
import { MAP_W, cloneForMutation, idxOf, isHostileToPlayer, owIdxOf, pushLog } from './core';
import { ENEMY_TEMPLATES, type EnemyTemplate } from './enemyTemplates';
import { createMerchantActor } from './merchants';
import { announceFeud, buildTemplateEnemy } from './population';
import { getReachableFloor } from './joinery';
import {
  completeQuest,
  decodeSlateNearby,
  placeCherubConduit,
  revealHistoricSiteForSultan,
  unlockFourthName,
} from './sultans';
import { announceReady, getContractWith, getOpenContracts, givesWork, placeContractThings } from './contracts';
import { getOpenErrand, talkToErrandGiver } from './errand';
import { advanceAct3, getSumpSeals } from './act3';
import { getVerdictOutcomeOf } from './sump';
import { isCherub, spawnSultanVaultBoss } from './bosses';
import { isPlayerOathbreaker, settleRoutines } from './towns';
import { LITURGY_ID } from './stealth';
import { getArtDeedCount } from './rituals';
import { advanceTally, hasTallyReading } from './companionArc';
import { findRelicWrit } from './wildcards';
import { settleLevelUps } from './combat';
import { getPilotBody } from './domination';

// ============================================================================
// Phase 20: the main quest, contracts and where they point
// ============================================================================
export function createMainQuest(homeX: number, homeY: number): TobQuest {
  return {
    id: MAIN_QUEST_ID,
    title: MAIN_QUEST_TITLE,
    giver: 'Any town elder',
    description: describeMainStep(MAIN_STEP.ASK, 0),
    kind: 'main',
    homeX,
    homeY,
    targetCount: MAIN_STEP.DONE,
    progress: MAIN_STEP.ASK,
    rewardDrams: MAIN_REWARD_DRAMS,
    rewardXp: MAIN_REWARD_XP,
    rewardRep: 100,
    completed: false,
  };
}

export function getMainQuest(state: TobGameState): TobQuest | undefined {
  return (state.quests ?? []).find((q) => q.kind === 'main');
}

export function updateQuest(state: TobGameState, id: string, change: Partial<TobQuest>): void {
  state.quests = state.quests.map((q) => (q.id === id ? { ...q, ...change } : q));
}

/** 0-based order of a Sultan's tomb among the 3 historic sites on the overworld. */
export function getSultanTombRank(state: TobGameState, sultanIdx: number): number {
  return state.sultans.filter((s) => s.historicSiteCoords).findIndex((s) => s.index === sultanIdx);
}

/** Stratum depth where this Sultan's tomb relic rests (1 for the 1st tomb, 2 for the 2nd & 3rd). */
export function getSultanTombDepth(state: TobGameState, sultanIdx: number): number {
  return getSultanTombRank(state, sultanIdx) >= 1 ? 2 : 1;
}

/** Names the pilgrim can speak, counting only Sultans who have a tomb. */
export function getKnownNames(state: TobGameState): number[] {
  return (state.sultanNames ?? []).filter((i) => Boolean(state.sultans[i]?.historicSiteCoords));
}

/** Tombs whose name is still unread, nearest first. */
function getUnreadTombs(state: TobGameState): SultanRecord[] {
  const known = getKnownNames(state);
  const far = (s: SultanRecord) =>
    Math.max(Math.abs(s.historicSiteCoords!.x - state.owX), Math.abs(s.historicSiteCoords!.y - state.owY));
  return state.sultans.filter((s) => s.historicSiteCoords && !known.includes(s.index)).sort((a, b) => far(a) - far(b));
}

const isTombCharted = (state: TobGameState, s: SultanRecord): boolean => {
  const t = s.historicSiteCoords && state.overworld[owIdxOf(s.historicSiteCoords.x, s.historicSiteCoords.y)];
  return Boolean(t && (t.historicSiteRevealed || t.visited));
};

/** Makes sure the pilgrim knows where one unread tomb is, and returns it. */
function chartNextTomb(state: TobGameState): SultanRecord | undefined {
  const tombs = getUnreadTombs(state);
  const charted = tombs.find((s) => isTombCharted(state, s));
  if (charted || tombs.length === 0) return charted;
  revealHistoricSiteForSultan(state, tombs[0].index);
  return tombs[0];
}

/** Whoever speaks for a town: its mayor, or Elder Mehmed in Oakhaven. */
export function isTownElder(state: TobGameState, npc: TobActor): boolean {
  if (state.viewMode !== 'local' || state.depth !== 0) return false;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.biome !== 'settlement') return false;
  return npc.id.startsWith('mayor-') || npc.name === 'Elder Mehmed' || Boolean(npc.tookElderSeat);
}

/**
 * A town whose elder is dead has chosen another by the time the pilgrim walks back in; one with nobody left is
 * settled by someone off the road. Only an elder can open or close Act I, so without this four murders ended the
 * main quest. Touches the RNG only for the stranger.
 */
export function seatNewElder(state: TobGameState): void {
  if (state.viewMode !== 'local' || state.depth !== 0 || (state.subX ?? 1) !== 1 || (state.subY ?? 1) !== 1) return;
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  if (town?.biome !== 'settlement' || state.enemies.some((e) => e.hp > 0 && isTownElder(state, e))) return;
  const folk = state.enemies.filter(
    (e) => e.hp > 0 && e.faction === 'merchants' && e.isMerchant && !e.isFollower && !e.isDormantBody && !e.isTemporalClone && !e.animated && !isWardenLike(e)
  );
  // Someone with no quarrel with the pilgrim, if there is anyone.
  let heir = folk.find((e) => !e.provoked && !e.bondBroken) ?? folk[0];
  if (heir) {
    heir.tookElderSeat = true;
    pushLog(state, `${town.name} has buried its elder. ${heir.name} speaks for the town now.`, 'info');
    return;
  }
  const at = getReachableFloor(state, state.player, new Set(state.enemies.map((e) => idxOf(e.x, e.y))))[8];
  if (at === undefined) return;
  heir = createMerchantActor(state, at % MAP_W, Math.floor(at / MAP_W), 'Reeve Tamsin of the Empty House');
  heir.tookElderSeat = true;
  heir.npcQuote = 'Nobody left to ask, so I moved in. If you did this, do not tell me.';
  state.enemies.push(heir);
  pushLog(state, `${town.name} stood empty, and someone off the road has swept a doorstep and called it an office: ${heir.name}.`, 'info');
}

/** Post-Cherub Act II main quest: The Souring Tide. */
export const ENDGAME_PYLON_QUEST_ID = ACT2_QUEST_ID;

/** True when this elder still wants their starter errand finished before starting the main quest. */
export function isElderWaitingOnErrand(state: TobGameState, npc: TobActor): boolean {
  const q = getMainQuest(state);
  const errand = getOpenErrand(state);
  return Boolean(
    q &&
      q.progress === MAIN_STEP.ASK &&
      errand &&
      errand.giver === npc.name &&
      isQuestHome(state, errand)
  );
}

/** The main quest's answer to an elder. True if it moved. */
function talkToElder(state: TobGameState, npc: TobActor): boolean {
  const q = getMainQuest(state);
  if (!q || !isTownElder(state, npc)) return false;
  const say = (words: string) => {
    npc.npcQuote = words;
  };
  const step = (progress: number) => updateQuest(state, q.id, { progress, homeX: state.owX, homeY: state.owY });
  const finish = () => {
    say(MAIN_WORDS.word);
    const done = completeQuest(state, { ...q, progress: MAIN_STEP.DONE });
    updateQuest(state, q.id, done);
    if (!state.quests.some((o) => o.id === ACT2_QUEST_ID)) {
      const rust = state.overworld.find((t) => t.landmarkId === 'rust_wells');
      state.quests = [
        ...state.quests,
        {
          id: ACT2_QUEST_ID,
          title: ACT2_QUEST_TITLE,
          giver: npc.name,
          description: describeAct2Step(ACT2_STEP.PARTS, false, false),
          kind: 'act2',
          placeX: rust?.x,
          placeY: rust?.y,
          placeDepth: 2,
          targetCount: ACT2_STEP.DONE,
          progress: ACT2_STEP.PARTS,
          rewardDrams: 0,
          rewardXp: 600,
          completed: false,
        },
      ];
      pushLog(state, ACT2_WORDS.start, 'water');
      pushLog(state, `Act II begun: ${ACT2_QUEST_TITLE} (J for your journal).`, 'loot');
    }
    settleLevelUps(state);
  };
  const tellNames = (before = '') => {
    getPilotBody(state).waterDrams += MAIN_NAMES_DRAMS;
    state.player.xp += MAIN_NAMES_XP;
    pushLog(state, `${npc.name} pays the town's thanks for the three names (+${MAIN_NAMES_DRAMS} drams, +${MAIN_NAMES_XP} XP).`, 'loot');
    if (state.cherubBroken) return finish();
    say(before + MAIN_WORDS.names);
    step(MAIN_STEP.CHERUB);
    settleLevelUps(state);
  };

  if (q.progress === MAIN_STEP.ASK) {
    if (isElderWaitingOnErrand(state, npc)) {
      say('Bring me what I asked for from the first stratum first, pilgrim — then I will tell you why the wells are falling.');
      return false;
    }
    pushLog(state, `Main quest begun: ${MAIN_QUEST_TITLE}. (J for your journal)`, 'loot');
    if (state.cherubBroken) {
      finish();
      say(MAIN_WORDS.brokenFirst);
      return true;
    }
    const tomb = chartNextTomb(state);
    if (!tomb) {
      tellNames(`${MAIN_WORDS.askAllKnown} `);
      return true;
    }
    step(MAIN_STEP.NAMES);
    say(MAIN_WORDS.ask(tomb.historicSiteName!, `${tomb.name} ${tomb.epithet}`, describeWay({ x: state.owX, y: state.owY }, tomb.historicSiteCoords!)));
    return true;
  }
  if (q.progress === MAIN_STEP.REPORT) {
    tellNames();
    return true;
  }
  if (q.progress === MAIN_STEP.WORD) {
    finish();
    return true;
  }
  say(
    q.progress === MAIN_STEP.NAMES
      ? MAIN_WORDS.nag(getKnownNames(state).length)
      : q.progress === MAIN_STEP.CHERUB
        ? MAIN_WORDS.nagCherub
        : MAIN_WORDS.after
  );
  return false;
}

/** The pilgrim stands in this quest's home town. */
const isQuestHome = (state: TobGameState, q: TobQuest): boolean => q.homeX === state.owX && q.homeY === state.owY && state.depth === 0;

export const carriesQuestItem = (state: TobGameState, q: TobQuest): boolean => state.player.inventory.some((it) => it.questId === q.id);

/** The work is finished and only the telling is left. */
export function isQuestReady(q: TobQuest): boolean {
  return !q.completed && q.homeX !== undefined && q.kind !== 'main' && q.kind !== 'errand' && q.kind !== 'deliver' && q.kind !== 'side' && q.progress >= q.targetCount;
}

/** Quests this person would close if spoken to now. */
function getQuestsToClose(state: TobGameState, npc: TobActor): TobQuest[] {
  return state.quests.filter((q) => {
    if (q.completed) return false;
    if (q.kind === 'deliver') {
      return q.toName === npc.name && q.placeX === state.owX && q.placeY === state.owY && state.depth === 0 && carriesQuestItem(state, q);
    }
    return isQuestReady(q) && q.giver === npc.name && isQuestHome(state, q);
  });
}

/** Everything a conversation can do for a quest. The most important thing said ends up in npcQuote. */
export function talkToQuestFolk(state: TobGameState, npc: TobActor): void {
  // Whatever changed since the last turn (a trade, a companion's pack) is counted before anyone pays.
  checkQuestProgress(state);
  if (npc.homeQuote === undefined) npc.homeQuote = npc.npcQuote ?? '';
  npc.npcQuote = npc.homeQuote || undefined;
  const closing = getQuestsToClose(state, npc);
  const errandBefore = getOpenErrand(state);
  const errandWasNag = Boolean(errandBefore && errandBefore.progress > 0 && !carriesQuestItem(state, errandBefore));
  const onErrand = talkToErrandGiver(state, npc);
  const errandWords = npc.npcQuote;
  // An elder who also gave the first errand still answers the main quest; both are said, errand first,
  // unless the errand was only nagging ("Still dropping") while the main quest moved or finished.
  const mainMoved = talkToElder(state, npc);
  if (onErrand) {
    if (mainMoved && npc.npcQuote) {
      npc.npcQuote = errandWasNag ? npc.npcQuote : `${errandWords ?? ''} ${npc.npcQuote}`.trim();
    } else {
      npc.npcQuote = errandWords;
    }
  }
  for (const q of closing) {
    if (q.kind === 'fetch' || q.kind === 'deliver') {
      state.player.inventory = state.player.inventory.filter((it) => it.questId !== q.id);
      pushLog(state, `${npc.name} takes the ${q.itemName}.`, 'loot');
    }
    updateQuest(state, q.id, completeQuest(state, q));
    if (mainMoved || onErrand) continue;
    npc.npcQuote =
      q.thanks ?? (q.kind === 'relic' ? 'Hold it to the light. There, where the edge is worn. I have what I need. Keep it, pilgrim, it was never ours.' : npc.npcQuote);
  }
  if (closing.length > 0) settleLevelUps(state);
}

/** People with a fixed home in a settlement who can take in a parcel or hand out work. */
export function getTownFolk(state: TobGameState, tile: OverworldTile | undefined): string[] {
  if (tile?.biome !== 'settlement') return [];
  return getSettlementBlueprint({
    settlementId: resolveSettlementId(tile),
    settlementName: tile.name,
    originBiome: tile.originBiome,
    seed: state.seed,
    owX: tile.x,
    owY: tile.y,
    sultans: state.sultans,
  })
    .npcs.filter((n) => (n.role === 'merchant' || n.role === 'resident') && n.name !== 'Elder Mehmed')
    .map((n) => n.name);
}

/** Take the work a townsperson is offering. */
/** The talk card's "ask about the main quest" choice: the elder answers (and moves the quest) without a fresh bump. */
export function performAskElder(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !npc || !isTownElder(prev, npc)) return prev;
  const state = cloneForMutation(prev);
  const live = state.enemies.find((e) => e.id === npcId)!;
  talkToElder(state, live);
  return state;
}

const ACT2_PARTS = [
  {
    id: 'act2-regulator',
    landmark: 'rust_wells' as LandmarkId,
    depth: 2,
    name: 'Chrome-Lined Regulator',
    color: '#38bdf8',
    weight: 4,
    description: 'Corrosion-proof chrome valve assembly tuned to stabilize Tob’s deep weir.',
    line: 'A Chrome-Lined Regulator hums somewhere on Stratum -2 of The Rust Wells.',
    guardianBase: 'Caustic Ooze',
    guardianName: 'Oxblood the Rust-Warden',
    guardianColor: '#fb923c',
    guardianLine:
      'Something on this stratum has swallowed the Chrome-Lined Regulator whole: Oxblood the Rust-Warden, a slow red tide that rusts whatever it touches.',
  },
  {
    id: 'act2-filter-heart',
    landmark: 'golgotha_pit' as LandmarkId,
    depth: 3,
    name: 'Mycelial Filter-Heart',
    color: '#4ade80',
    weight: 3,
    description: 'Living fungal bio-core that purges iron-salt brine from deep aquifers.',
    line: 'A Mycelial Filter-Heart pulses somewhere in the sludge of Golgotha Pit Stratum -3.',
    guardianBase: 'Ossuary Hound',
    guardianName: 'Marrowgrin the Chute-Stalker',
    guardianColor: '#e2e8f0',
    guardianLine:
      'Something quick is carrying the Mycelial Filter-Heart through the chutes of this stratum: Marrowgrin the Chute-Stalker, and it will not stand still to be caught.',
  },
];

/** Whether an item with this id is anywhere in the run: carried, worn, lying, boxed or in a cached zone. */
export function isItemInWorld(state: TobGameState, id: string): boolean {
  const has = (list?: TobItem[] | null) => Boolean(list?.some((it) => it.id === id));
  const carried = (a: TobActor) => has(a.inventory) || Boolean(a.bodyParts?.some((bp) => bp.equipped?.id === id));
  const boxed = (tiles: TileCell[]) => tiles.some((t) => has(t.container?.loot));
  if (carried(state.player) || has(state.groundItems) || state.enemies.some(carried) || boxed(state.tiles)) return true;
  if ((state.retinue ?? []).some(carried)) return true;
  return Object.values(state.zoneCache ?? {}).some((z) => has(z.groundItems) || z.enemies.some(carried) || boxed(z.tiles));
}

/**
 * Act II's two parts wait on their strata whenever the pilgrim arrives there and the part is nowhere else in
 * the world, so ground explored before Act II began (and cached without them) still yields them. Each is
 * carried by a named guardian (`isGuardian`: always hostile, never a boss), placed out of sight on the far
 * side of the reachable floor; killing it spills the part like any pack. Placement itself draws no RNG.
 */
function placeAct2Parts(state: TobGameState): void {
  if (state.viewMode !== 'local' || state.depth < 2) return;
  // At every step, not only while they are being gathered: a part lost later (in a borrowed body a Vortex took) must
  // still have somewhere to be found, or the Pylon could never be answered.
  const act2 = state.quests.find((q) => q.kind === 'act2' && !q.completed);
  if (!act2) return;
  const lm = state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId;
  const part = ACT2_PARTS.find((p) => p.landmark === lm && p.depth === state.depth);
  if (!part || isItemInWorld(state, part.id)) return;
  const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
  const spots = getReachableFloor(state, state.player, busy);
  const unseen = spots.filter((i) => state.visible[i] !== 1);
  const pool = unseen.length > 0 ? unseen : spots;
  const at = pool[Math.floor(pool.length * 0.75)];
  if (at === undefined) return;
  const thing: TobItem = {
    id: part.id,
    name: part.name,
    kind: 'relic',
    glyph: '*',
    color: part.color,
    weight: part.weight,
    valueDrams: 0,
    questId: ACT2_QUEST_ID,
    description: part.description,
  };
  const x = at % MAP_W;
  const y = Math.floor(at / MAP_W);
  const tpl = ENEMY_TEMPLATES.find((t) => t.name === part.guardianBase);
  if (!tpl) {
    state.groundItems = [...state.groundItems, { ...thing, x, y }];
    pushLog(state, part.line, 'loot');
    return;
  }
  state.enemies.push(buildAct2Guardian(state, tpl, part, x, y, thing));
  pushLog(state, part.guardianLine, 'crit');
}

/** A named guardian for an Act II part: the base creature, made tougher, carrying the part. */
function buildAct2Guardian(state: TobGameState, tpl: EnemyTemplate, part: (typeof ACT2_PARTS)[number], x: number, y: number, thing: TobItem): TobActor {
  const g = buildTemplateEnemy(state, tpl, x, y, Math.max(0, state.depth - tpl.minDepth));
  g.id = `guardian-${part.id}`;
  const own = getGuardianBlow(g.id);
  g.name = `${part.guardianName} (Legendary ${tpl.name})`;
  g.isGuardian = true;
  if (own?.teeth) g.teeth = Math.min(TEETH_MAX, (g.teeth ?? 0) + own.teeth);
  g.color = part.guardianColor;
  g.maxHp = Math.round(g.maxHp * (own?.hpFactor ?? 2.4)) + (own?.hpBonus ?? 30);
  g.hp = g.maxHp;
  g.baseAV += 2;
  g.baseDV += 1;
  g.quickness += 10;
  g.xpReward = Math.round(g.xpReward * 3);
  g.inventory = [...(g.inventory ?? []), thing];
  return g;
}

/**
 * Before deaths from the elements went through handleEnemyDeath, a Cherub that bled or burned out vanished
 * unbroken and its Sanctum was cached without it. A pilgrim standing in such a Sanctum finds it guarded again.
 */
function restoreLostCherub(state: TobGameState): void {
  if (state.cherubBroken || state.viewMode !== 'local' || state.depth !== 5) return;
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId !== 'spindle_spire') return;
  if (state.enemies.some((e) => isCherub(e))) return;
  const occupied = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
  const floor = getReachableFloor(state, state.player, occupied).map((i) => ({ x: i % MAP_W, y: Math.floor(i / MAP_W) }));
  if (floor.length === 0) return;
  spawnSultanVaultBoss(state, floor, occupied);
  pushLog(state, 'Something gilded unfolds from the Sanctum wall. The Cherub was never broken; it was only waiting.', 'combat');
}

/** The hottest and coldest a body gets: about 18 turns of burning, or 13 of freezing, once the source is gone. */
export const BODY_TEMP_MAX = 240;
export const BODY_TEMP_MIN = -120;

export interface QuestPlace {
  x: number;
  y: number;
  name: string;
  /** Stratum to go down to; 0 or absent is the surface. */
  depth?: number;
}

/** Where the next step of a quest is, or null if it can be done anywhere. Never names a tomb the pilgrim has not heard of. */
export function getQuestPlace(state: TobGameState, q: TobQuest): QuestPlace | null {
  if (q.completed) return null;
  const at = (x: number | undefined, y: number | undefined, depth?: number): QuestPlace | null => {
    const t = x === undefined || y === undefined ? undefined : state.overworld[owIdxOf(x, y)];
    return t ? { x: t.x, y: t.y, name: t.name, depth } : null;
  };
  if (q.kind === 'act3') {
    const sump = state.overworld.find((o) => o.landmarkId === 'deep_sump');
    return sump ? at(sump.x, sump.y, q.progress >= ACT3_STEP.DESCEND ? 3 : 0) : null;
  }
  if (q.kind === 'act2') {
    const hasReg = state.player.inventory.some((i) => i.id === 'act2-regulator');
    const hasHeart = state.player.inventory.some((i) => i.id === 'act2-filter-heart');
    if (q.progress === ACT2_STEP.PARTS) {
      const lm = hasReg ? 'golgotha_pit' : 'rust_wells';
      const t = state.overworld.find((o) => o.landmarkId === lm);
      return t ? at(t.x, t.y, hasReg ? 3 : 2) : null;
    }
    if (q.progress === ACT2_STEP.NAME) {
      const far = (t: OverworldTile) => Math.max(Math.abs(t.x - state.owX), Math.abs(t.y - state.owY));
      const town = state.overworld.filter((t) => t.biome === 'settlement').sort((a, b) => far(a) - far(b))[0];
      return town ? at(town.x, town.y) : null;
    }
    if (q.progress === ACT2_STEP.PYLON) {
      const spire = state.overworld.find((o) => o.landmarkId === 'spindle_spire');
      return spire ? at(spire.x, spire.y, 6) : null;
    }
    void hasHeart;
    return null;
  }
  if (q.kind === 'main') {
    if (q.progress === MAIN_STEP.CHERUB) {
      const spire = state.overworld.find((t) => t.landmarkId === 'spindle_spire');
      return spire ? at(spire.x, spire.y, 5) : null;
    }
    if (q.progress === MAIN_STEP.NAMES) {
      const tomb = getUnreadTombs(state).find((s) => isTombCharted(state, s));
      return tomb ? at(tomb.historicSiteCoords!.x, tomb.historicSiteCoords!.y, getSultanTombDepth(state, tomb.index)) : null;
    }
    const far = (t: OverworldTile) => Math.max(Math.abs(t.x - state.owX), Math.abs(t.y - state.owY));
    const town = state.overworld.filter((t) => t.biome === 'settlement').sort((a, b) => far(a) - far(b))[0];
    return town ? at(town.x, town.y) : null;
  }
  if (q.kind === 'side') return getSideQuestPlace(state, q);
  if (q.kind === 'errand') return at(q.homeX, q.homeY, q.progress === 1 ? 1 : undefined);
  if (isQuestReady(q)) return at(q.homeX, q.homeY);
  if (q.kind === 'relic' && q.homeX !== undefined) {
    const s = state.sultans[q.targetSultanIdx ?? 0];
    return s?.historicSiteCoords && isTombCharted(state, s) ? at(s.historicSiteCoords.x, s.historicSiteCoords.y, getSultanTombDepth(state, s.index)) : null;
  }
  return at(q.placeX, q.placeY, q.placeDepth);
}

/** What the journal says is to be done now. */
/** Strata a scrying mind reaches below the pilgrim when sounding a contract's depth. */
export const SCRY_SOUNDING_REACH = 2;

/**
 * Clairvoyance cast above a sounding contract's place, within SCRY_SOUNDING_REACH strata of the depth asked
 * for, counts as having been there: the mind went down even if the feet did not.
 */
export function noteSoundingByMind(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'depth' || q.progress >= q.targetCount) continue;
    if (q.placeX !== state.owX || q.placeY !== state.owY) continue;
    if (state.depth + SCRY_SOUNDING_REACH < (q.placeDepth ?? 1)) continue;
    updateQuest(state, q.id, { progress: q.targetCount });
    pushLog(state, `Your mind sinks through the stone to Stratum -${q.placeDepth}, and comes back able to describe it.`, 'mutation');
    announceReady(state, { ...q, progress: q.targetCount });
  }
}

/**
 * Days until the towns stop striking the pilgrim on sight, or null while they are at peace. Every elder,
 * merchant and warden is Water Guild, so one low standing shuts every town at once. Infinity for an
 * Oathbreaker, whose grudges never fade. Render-safe.
 */
export function getTownGrudgeDays(state: TobGameState): number | null {
  const standing = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans).merchants;
  if (standing >= 0) return null;
  return isPlayerOathbreaker(state) ? Infinity : Math.ceil(-standing / GRUDGE_FADE_PER_DAY);
}

export function getQuestTask(state: TobGameState, q: TobQuest): string {
  if (q.kind === 'main') {
    const words = describeMainStep(q.progress, getKnownNames(state).length);
    const needsElder = q.progress === MAIN_STEP.ASK || q.progress === MAIN_STEP.REPORT || q.progress === MAIN_STEP.WORD;
    const days = needsElder ? getTownGrudgeDays(state) : null;
    return days === null ? words : `${words} ${describeTownGrudge(days)}`;
  }
  if (q.kind === 'act3') {
    const v = state.sump?.verdict;
    if (q.completed && v) return VERDICT_SUMMARY[getVerdictOutcomeOf(state, v)];
    return describeAct3Step(q.progress, getSumpSeals(state));
  }
  if (q.kind === 'side') return getSideQuestTask(state, q);
  if (q.kind === 'tally') return describeTallyStep(state.companionArc, hasTallyReading(state));
  if (q.kind === 'act2') {
    const hasReg = state.player.inventory.some((i) => i.id === 'act2-regulator');
    const hasHeart = state.player.inventory.some((i) => i.id === 'act2-filter-heart');
    return describeAct2Step(q.progress, hasReg, hasHeart);
  }
  if (q.completed || q.homeX === undefined || q.homeY === undefined || q.kind === 'errand') return q.description;
  const home = state.overworld[owIdxOf(q.homeX, q.homeY)]?.name ?? 'town';
  if (isQuestReady(q)) {
    if (q.kind === 'fetch') return `You have the ${q.itemName}. Take it back to ${q.giver} in ${home}.`;
    if (q.kind === 'relic') return `You have the relic. Show it to ${q.giver} in ${home}. It stays yours.`;
    return `Done. Tell ${q.giver} in ${home} and be paid.`;
  }
  if (q.kind === 'relic') {
    const s = state.sultans[q.targetSultanIdx ?? 0];
    return `Bring up the ${s?.relicName ?? 'lost relic'} from under the ${s?.historicSiteName ?? 'old tomb'}, and show it to ${q.giver} in ${home}.`;
  }
  if (q.kind === 'deliver' && !carriesQuestItem(state, q)) return `${q.description} You are not carrying it.`;
  if (q.kind === 'trial') return `${q.description} (${q.progress}/${q.targetCount}), then return to ${q.giver} in ${home}.`;
  if (q.kind === 'fetch' && q.carrierName) {
    return `${q.description} It is a ${q.carrierName} that has it: kill it, or make it a companion and take it.`;
  }
  return q.description;
}

export interface QuestMarker extends QuestPlace {
  questId: string;
  title: string;
  isMain: boolean;
  /** Going there finishes the quest. */
  ready: boolean;
}

/** Pennants for the overworld: the next place of every open quest the pilgrim wants to see. */
export function getQuestMarkers(state: TobGameState): QuestMarker[] {
  const out: QuestMarker[] = [];
  for (const q of state.quests ?? []) {
    const place = q.unmarked ? null : getQuestPlace(state, q);
    if (!place) continue;
    out.push({ ...place, questId: q.id, title: q.title, isMain: q.kind === 'main', ready: isQuestReady(q) });
  }
  return out;
}

/** Whether speaking to this person would move a quest ('act') or they have fresh work ('offer'). */
export function getQuestInterest(state: TobGameState, npc: TobActor): 'act' | 'offer' | null {
  if (getSideQuestTurnIn(state, npc)) return 'act';
  if (getSideQuestOffer(state, npc)) return 'offer';
  if (!npc.isMerchant || npc.isFollower || isHostileToPlayer(state, npc)) return null;
  if (getQuestsToClose(state, npc).length > 0) return 'act';
  const errand = getOpenErrand(state);
  const errandIsTheirs = errand?.giver === npc.name && isQuestHome(state, errand);
  if (errandIsTheirs && (errand!.progress === 0 || carriesQuestItem(state, errand!))) return 'act';
  if (isTownElder(state, npc)) {
    const step = getMainQuest(state)?.progress;
    if (step === MAIN_STEP.ASK || step === MAIN_STEP.REPORT || step === MAIN_STEP.WORD) return 'act';
    return null;
  }
  return getOpenContracts(state).length < MAX_OPEN_CONTRACTS && givesWork(state, npc) && !getContractWith(state, npc) ? 'offer' : null;
}

/** Remembers every name read off a relic, and charts the next tomb while the main quest wants one. */
function noteSultanNames(state: TobGameState): void {
  // An archive rubbing gives the name as surely as the relic does (quirk batch 6), without the relic's pull.
  const held = state.player.inventory.filter(
    (it) => (it.kind === 'relic' && typeof it.sultanIdx === 'number') || typeof it.rubbingOf === 'number'
  );
  for (const it of held) {
    const idx = (typeof it.sultanIdx === 'number' ? it.sultanIdx : it.rubbingOf) as number;
    if ((state.sultanNames ?? []).includes(idx)) continue;
    state.sultanNames = [...(state.sultanNames ?? []), idx];
    if (!state.sultans[idx]?.historicSiteCoords) continue;
    const have = getKnownNames(state).length;
    pushLog(state, `A name is cut into the ${it.name}, where a thumb would cover it. You will not forget it. (${have} of ${NAMES_NEEDED})`, 'mutation');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'NAME READ', color: '#fde047' });
    if (it.kind === 'relic') findRelicWrit(state);
    if (getMainQuest(state)?.progress !== MAIN_STEP.NAMES) continue;
    const next = chartNextTomb(state);
    if (next) {
      const way = describeWay({ x: state.owX, y: state.owY }, next.historicSiteCoords!);
      const nextDepth = getSultanTombDepth(state, next.index);
      pushLog(state, `The next name lies on Stratum -${nextDepth} under the ${next.historicSiteName}, ${way}.`, 'loot');
    }
  }
}

/** Once an elder has explained them, each name spoken in the Cherub's sight costs it a plate. */
function speakNamesAtCherub(state: TobGameState): void {
  if ((getMainQuest(state)?.progress ?? 0) < MAIN_STEP.CHERUB) return;
  const names = getKnownNames(state);
  for (const boss of state.enemies) {
    if (!isCherub(boss) || boss.isFollower || state.visible[idxOf(boss.x, boss.y)] !== 1) continue;
    const spoken = boss.namesSpoken ?? 0;
    if (spoken >= names.length) continue;
    for (const idx of names.slice(spoken)) {
      pushLog(state, `You say the name that ${state.sultans[idx].name} kept. A plate drops off the Cherub and rings on the floor (-${NAME_AV_LOSS} AV, -${NAME_HP_LOSS} HP).`, 'crit');
    }
    const fresh = names.length - spoken;
    boss.baseAV -= NAME_AV_LOSS * fresh;
    boss.maxHp -= NAME_HP_LOSS * fresh;
    boss.hp = Math.max(1, boss.hp - NAME_HP_LOSS * fresh);
    boss.namesSpoken = names.length;
    state.recentPopups.push({ x: boss.x, y: boss.y, text: `${fresh} PLATE${fresh === 1 ? '' : 'S'} FALL${fresh === 1 ? 'S' : ''}`, color: '#fde047' });
  }
}

/** Saves from before Phase 20: give them the main quest, and their open work a fair goal and a home. */
export function migrateQuests(state: TobGameState): void {
  if (state.waterBondCount === undefined) {
    // Saves from before: count every water-bonded soul the save still holds.
    const zonesB = [...Object.values(state.zoneCache ?? {}), ...Object.values((state as any).zoneCacheCompressed ?? {})] as Array<{ enemies?: TobActor[] }>;
    state.waterBondCount = [...state.enemies, ...zonesB.flatMap((z) => z.enemies ?? [])].filter((a) => a?.waterRitualDone).length;
  }
  if (state.relicsMinted === undefined) {
    // Saves from before relics were unique: every Sultan relic already in the world counts as made.
    const seen = new Set<number>(state.sultanNames ?? []);
    const note = (it: TobItem | null | undefined) => {
      if (it?.kind === 'relic' && typeof it.sultanIdx === 'number') seen.add(it.sultanIdx);
    };
    const noteActor = (a: TobActor) => {
      (a.inventory ?? []).forEach(note);
      (a.bodyParts ?? []).forEach((bp) => note(bp.equipped));
    };
    noteActor(state.player);
    state.enemies.forEach(noteActor);
    state.groundItems.forEach(note);
    // Runs on the raw save, so the cached zones may still be in their compressed form.
    const zones = [...Object.values(state.zoneCache ?? {}), ...Object.values((state as any).zoneCacheCompressed ?? {})] as Array<{
      groundItems?: TobItem[];
      enemies?: TobActor[];
    }>;
    for (const z of zones) {
      (z.groundItems ?? []).forEach(note);
      (z.enemies ?? []).forEach(noteActor);
    }
    state.relicsMinted = [...seen].sort((a, b) => a - b);
  }
  if (state.cherubBroken === undefined && (state.victorySummary ?? '').startsWith('You shattered')) state.cherubBroken = true;
  state.quests = state.quests.map((q) => {
    if (q.completed) return q;
    // The old shrine contract asked for lore known + 2, but counted shrines read.
    if (q.kind === 'shrines' && !q.contract && q.baseline === undefined && q.id !== 'quest-shrines-1') {
      return { ...q, baseline: state.shrinesInspected ?? 0, targetCount: 2, progress: 0, description: 'Read 2 Sultan Shrines (&) you have not read before.' };
    }
    if (q.kind === 'relic' && q.homeX === undefined && q.id.startsWith('errand-')) {
      const town = state.overworld.find((t) => t.biome === 'settlement' && q.title === `Errand of ${t.name}`);
      if (town) return { ...q, homeX: town.x, homeY: town.y };
    }
    return q;
  });
  if (!getMainQuest(state)) {
    const near = state.overworld.find((t) => t.biome === 'settlement');
    state.quests = [createMainQuest(near?.x ?? state.owX, near?.y ?? state.owY), ...state.quests];
  }
}

export function checkQuestProgress(state: TobGameState): void {
  if (!state.quests) return;
  noteSultanNames(state);
  announceFeud(state);
  placeContractThings(state);
  placeAct2Parts(state);
  advanceAct3(state);
  advanceTally(state);
  syncSideQuests(state);
  restoreLostCherub(state);
  placeCherubConduit(state);
  settleRoutines(state);
  speakNamesAtCherub(state);
  // Two water-bonds, made anywhere and at any time, give the Fourth Name once Act II asks for it.
  if ((state.waterBondCount ?? 0) >= 2 && !state.fourthNameKnown) {
    unlockFourthName(state, 'Those you share water with piece the Fourth Sultan’s override name together for you!', 'water');
  }
  // Quirk batch 6: a liturgy strip lifted off a water-sib carries the name, written out for the faithful.
  if (!state.fourthNameKnown && state.player.inventory.some((it) => it.id === LITURGY_ID)) {
    unlockFourthName(state, 'You unroll the stolen liturgy strip: the Fourth Sultan’s override name is written out for the faithful, and now for you.', 'stolen');
  }
  decodeSlateNearby(state);
  // Shrines: only physically inspected Sultan Shrines count (books and lore trades add the same
  // sultan-* lore keys, so the lore list is not a shrine tally).
  const shrineCount = state.shrinesInspected ?? 0;
  // Relics: only an engraved Sultan Relic counts, and only the quest's own Sultan when it names one.
  // Starting gear such as the Oakhaven Recoiler and implant kits are also kind 'relic'.
  const relicCountFor = (q: TobQuest) =>
    state.player.inventory.filter(
      (i) =>
        i.kind === 'relic' &&
        typeof i.sultanIdx === 'number' &&
        (q.targetSultanIdx === undefined || i.sultanIdx === q.targetSultanIdx)
    ).length;

  let changed = false;
  const nextQuests = state.quests.map((q) => {
    if (q.completed) return q;
    let progress = q.progress;
    if (q.kind === 'main') {
      // Broken without every name (or without any): the names are moot, and word is all that is left.
      if ((progress === MAIN_STEP.NAMES || progress === MAIN_STEP.CHERUB) && state.cherubBroken) progress = MAIN_STEP.WORD;
      else if (progress === MAIN_STEP.NAMES && getUnreadTombs(state).length === 0) progress = MAIN_STEP.REPORT;
    } else if (q.kind === 'act2') {
      const hasReg = state.player.inventory.some((i) => i.id === 'act2-regulator');
      const hasHeart = state.player.inventory.some((i) => i.id === 'act2-filter-heart');
      if (progress === ACT2_STEP.PARTS && hasReg && hasHeart) {
        progress = ACT2_STEP.NAME;
        if (!state.player.inventory.some((i) => i.id === 'act2-fourth-slate') && !state.fourthNameKnown) {
          state.player.inventory.push({
            id: 'act2-fourth-slate',
            name: 'Fourth-Reign Override Slate',
            kind: 'relic',
            glyph: '*',
            color: '#c084fc',
            weight: 1,
            valueDrams: 35,
            unidentified: true,
            unidentifiedName: 'Corrupted Fourth-Reign Slate',
            questId: ACT2_QUEST_ID,
            description: 'A salt-corroded slate etched with the Fourth Sultan’s override cipher.',
          });
        }
        pushLog(state, ACT2_WORDS.needName, 'mutation');
      } else if (progress === ACT2_STEP.NAME && state.fourthNameKnown) {
        progress = ACT2_STEP.PYLON;
        pushLog(state, ACT2_WORDS.pylon, 'loot');
      }
    } else if (q.kind === 'shrines') progress = shrineCount + (q.contract ? state.codicesRead ?? 0 : 0) - (q.baseline ?? 0);
    else if (q.kind === 'relic') progress = relicCountFor(q);
    else if (q.kind === 'trial') progress = getArtDeedCount(state, q) - (q.baseline ?? 0);
    else if (q.kind === 'depth') {
      if (q.id === ENDGAME_PYLON_QUEST_ID) return q;
      if (!q.contract) progress = Math.max(q.progress, state.depth);
      else if (state.owX === q.placeX && state.owY === q.placeY && state.viewMode === 'local' && state.depth >= (q.placeDepth ?? 1)) progress = q.targetCount;
    } else if (q.kind === 'fetch') progress = carriesQuestItem(state, q) ? 1 : 0;
    else if (q.kind === 'errand' && q.progress < 2 && carriesQuestItem(state, q)) progress = 2;
    progress = Math.min(progress, q.targetCount);

    if (progress === q.progress && progress < q.targetCount) return q;
    // Work with a giver is paid in person (talkToQuestFolk). Only the first errand, whose giver has just
    // taken the thing, and contracts from older saves pay out here.
    if (progress >= q.targetCount && (q.kind === 'errand' || q.homeX === undefined)) {
      changed = true;
      return completeQuest(state, q);
    }
    if (progress === q.progress) return q;
    changed = true;
    const next = { ...q, progress, description: q.steps?.[progress] ?? q.description };
    if (isQuestReady(next)) announceReady(state, next);
    if (q.kind === 'main') pushLog(state, `${q.title}: ${describeMainStep(progress, getKnownNames(state).length)}`, 'loot');
    return next;
  });

  if (changed) state.quests = nextQuests;
  // Runs every turn, so quest, shrine and codex XP (and older saves holding unspent XP) all level here.
  settleLevelUps(state);
}
