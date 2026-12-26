/**
 * Caverns of Tob engine: Act III above ground: the news, the shard, the lease, and advanceAct3.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isArcActor } from '../tobCompanionArc';
import { getCounterSignatory, getKnownLeaseFragments } from '../tobDeeds';
import { BAILIFF_NAME, BREACH_ACT3_WORDS, EVICTED_ROBOT_CAP, USURP_ROBOT_REP } from '../tobFugitive';
import {
  ACT3_QUEST_ID,
  ACT3_QUEST_TITLE,
  ACT3_STEP,
  ACT3_WORDS,
  ANATHEMA_WORDS,
  ANATHEMA_ZEALOT_REP,
  FLOOD_ACT3_WORDS,
  SHUN_GUILD_REP,
  SUMP_LAYOUT,
  type SumpSeals,
  describeAct3Step,
  getAnathemaGuildRep,
} from '../tobSump';
import type { BodyPart, SumpState, TobActor, TobGameState, TobQuest } from './model';
import { cloneForMutation, isHostileToPlayer, nextRand, owIdxOf, pushLog } from './core';
import { getSetPieceFrame } from './setPieces';
import { chartDeepSump, getMindPullOdds, hasTalkingMind, pilgrimReadsMinds } from './sultans';
import { updateQuest } from './quests';
import { noteQuarrySpared } from './contracts';
import {
  advanceSumpStrata,
  getSumpStratumHere,
  openFloodThroat,
  placeSumpAudit,
  resolveCounterSignatory,
} from './sump';
import { provokeActor } from './towns';
import { settleLevelUps } from './combat';
import { getPilotBody } from './domination';
import { advanceScheduler } from './scheduler';

// ============================================================================
// Act III: the Aquifer's Reply (Weir slice). Words and numbers live in tobSump.
// ============================================================================

export function getAct3Quest(state: TobGameState): TobQuest | undefined {
  return state.quests?.find((q) => q.kind === 'act3' && !q.completed);
}

/** The run ended Act II by the Flood: the Sump, the Spillway and the verdict have their drowned forms. Render-safe. */
export function isFloodRun(state: TobGameState): boolean {
  return state.pylonEnding === 'flood';
}

/**
 * Under the anathema, with the Guild's standing below SHUN_GUILD_REP, the towns give no work and mend nothing.
 * They still trade. The verdict ends it. Render-safe.
 */
export function isShunnedByTowns(state: TobGameState): boolean {
  return Boolean(state.sump?.anathema || state.fugitive) && !state.sump?.verdict && (state.factionRep.merchants ?? 0) < SHUN_GUILD_REP;
}

/** The Flood's reckoning, once, with the drowned scout's news. The Guild cools but never turns hostile by it. */
function declareAnathema(state: TobGameState): void {
  if (!state.sump || state.sump.anathema) return;
  patchSump(state, { anathema: true });
  const guild = state.factionRep.merchants ?? 0;
  const cooled = getAnathemaGuildRep(guild);
  state.factionRep.zealots = (state.factionRep.zealots ?? 0) - ANATHEMA_ZEALOT_REP;
  state.factionRep.merchants = cooled;
  pushLog(state, `${ANATHEMA_WORDS} (-${ANATHEMA_ZEALOT_REP} Kiln Zealots, -${guild - cooled} Water Guild.)`, 'damage');
}

/** The Fugitive, until the console has their verdict: listed as an error, hunted by the ledger's machines. Render-safe. */
export function isEvicted(state: TobGameState): boolean {
  return Boolean(state.fugitive) && !state.sump?.verdict;
}

/** The item bound beside the pilgrim, whichever body they are in. */
export function findBoundPart(state: TobGameState): BodyPart | undefined {
  return getPilotBody(state).bodyParts.find((bp) => bp.equipped?.bound);
}

/** Every turn: the machines' standing stays where the ledger puts it, and under Usurp those here take orders. */
export function keepLedgerTerms(state: TobGameState): void {
  if (!state.fugitive) return;
  if (isEvicted(state)) {
    if (state.factionRep.robots > EVICTED_ROBOT_CAP) state.factionRep.robots = EVICTED_ROBOT_CAP;
    return;
  }
  if (state.sump?.verdict !== 'usurp') return;
  if (state.factionRep.robots < USURP_ROBOT_REP) state.factionRep.robots = USURP_ROBOT_REP;
  for (const e of state.enemies) {
    if (e.faction !== 'robots' || e.ledgerSworn || e.isBoss || e.isGuardian || e.isFollower) continue;
    // What it held against the old number is struck from the record.
    e.ledgerSworn = true;
    e.provoked = false;
    e.purge = undefined;
    e.holds = undefined;
    e.feud = undefined;
    e.aiState = 'idle';
    e.lastSeenPlayer = null;
  }
}

/** Why a machine cannot be ordered to follow; null when it can; 'Not now' hides the choice. Render-safe. */
export function getMachineOrderRefusal(state: TobGameState, npc: TobActor): string | null {
  if (state.sump?.verdict !== 'usurp' || npc.faction !== 'robots' || npc.isFollower || npc.isBoss || npc.isGuardian || npc.isMerchant || isArcActor(npc)) return 'Not now';
  if (isHostileToPlayer(state, npc)) return 'Not now';
  if (npc.aiRole === 'turret' || npc.animated?.rooted) return 'It is bolted where it stands';
  return null;
}

/** Usurp's machine authority: the order is simply obeyed. No ritual, no contest, no standing spent. One action. */
export function performOrderMachine(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before || getMachineOrderRefusal(prev, before) !== null) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  noteQuarrySpared(state, npc);
  npc.isFollower = true;
  npc.faction = 'player';
  npc.ledgerSworn = undefined;
  state.activeTalkNpcId = null;
  state.activeTradeNpcId = null;
  pushLog(state, `“SIGNATORY RECOGNISED.” ${npc.name} falls in behind you.`, 'water');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'UNDER ORDERS', color: '#fde047' });
  state.pendingAudio.push('mutation');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** A telepath's way to the Null Name through the Ledger-Bailiff. 'Not now' hides the choice. Render-safe. */
export function getBailiffPullRefusal(state: TobGameState, npc: TobActor): string | null {
  if (npc.name !== BAILIFF_NAME || !getAct3Quest(state) || state.sump?.nameKnown || !state.lease) return 'Not now';
  if (!pilgrimReadsMinds(state) || !hasTalkingMind(npc) || isHostileToPlayer(state, npc)) return 'Not now';
  return npc.mindPulled ? 'Their mind is shut to you' : null;
}

export function performPullCounterSignatory(prev: TobGameState, npcId: string): TobGameState {
  const before = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !before || getBailiffPullRefusal(prev, before) !== null) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  const odds = getMindPullOdds(state, npc);
  const pct = Math.round(odds * 100);
  npc.mindPulled = true;
  if (nextRand(state) < odds) {
    patchSump(state, { nameKnown: true, namePath: 'pulled' });
    pushLog(state, `The bailiff has read the folio so often it reads itself (Will, ${pct}%). The Fourth Sultan leased the basin from ${getCounterSignatory(state.lease!)}. Speak it at the Sump’s lease-stone.`, 'mutation');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'COUNTER-SIGNATORY', color: '#fde047' });
    state.pendingAudio.push('mutation');
  } else {
    provokeActor(state, npc);
    pushLog(state, `${npc.name} feels a hand among their papers (Will, ${pct}%), and there is a form for this too. They draw.`, 'damage');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'MIND SHUT', color: '#f87171' });
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function patchSump(state: TobGameState, change: Partial<SumpState>): SumpState {
  state.sump = { ...(state.sump ?? { chimeAt: state.turn }), ...change };
  return state.sump;
}

/** The pilgrim stands on the Deep Sump's surface ground. */
export function isInDeepSump(state: TobGameState): boolean {
  return state.viewMode === 'local' && state.depth === 0 && state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId === 'deep_sump';
}

/** A Sump layout point on the live map (the collar is drawn on the 40x25 frame and set in the middle). */
export function sumpAt(p: { x: number; y: number }): { x: number; y: number } {
  const { ox, oy } = getSetPieceFrame();
  return { x: p.x + ox, y: p.y + oy };
}

export function inSumpRect(x: number, y: number, r: { x0: number; y0: number; x1: number; y1: number }): boolean {
  const { ox, oy } = getSetPieceFrame();
  return x - ox > r.x0 && x - ox < r.x1 && y - oy > r.y0 && y - oy < r.y1;
}

/** Lease fragments the pilgrim has heard, and whether their mind reads ciphers (the slate's thresholds). */
export function getLeaseFragmentCount(state: TobGameState): number {
  return getKnownLeaseFragments(state.sultans ?? [], state.discoveredLoreIds ?? []).length;
}

/** The seals as the journal tells them. Render-safe. */
export function getSumpSeals(state: TobGameState): SumpSeals {
  const s = state.sump;
  return {
    plugOpen: Boolean(s?.plugOpen),
    nameKnown: Boolean(s?.nameKnown),
    drained: Boolean(s?.drained),
    gateOpen: Boolean(s?.gateOpen),
    fragments: getLeaseFragmentCount(state),
    flood: isFloodRun(state),
    evicted: Boolean(state.fugitive),
  };
}

/** The Counter-Signatory, once the pilgrim knows them; null before. Render-safe. */
export function getKnownCounterSignatory(state: TobGameState): string | null {
  return state.sump?.nameKnown && state.lease ? getCounterSignatory(state.lease) : null;
}

/** The chime, the quest, the audit on arrival, the name and the seals. Runs with every quest check. */
export function advanceAct3(state: TobGameState): void {
  keepLedgerTerms(state);
  if (!state.sump) return;
  if (!state.sump.charted && state.turn >= state.sump.chimeAt) {
    // No free ground (every tile walked): the chime waits for the map to change, which it will not; never fires.
    if (!chartDeepSump(state)) return;
    const t = state.overworld.find((o) => o.landmarkId === 'deep_sump')!;
    patchSump(state, { charted: true });
    state.quests = [
      ...state.quests,
      {
        id: ACT3_QUEST_ID,
        title: ACT3_QUEST_TITLE,
        giver: isFloodRun(state) ? FLOOD_ACT3_WORDS.giver : state.fugitive ? BREACH_ACT3_WORDS.giver : 'the chime',
        description: describeAct3Step(ACT3_STEP.REACH, getSumpSeals(state)),
        kind: 'act3',
        placeX: t.x,
        placeY: t.y,
        placeDepth: 0,
        targetCount: ACT3_STEP.DONE,
        progress: ACT3_STEP.REACH,
        rewardDrams: 0,
        rewardXp: 800,
        completed: false,
      },
    ];
    const words = isFloodRun(state) ? FLOOD_ACT3_WORDS : state.fugitive ? BREACH_ACT3_WORDS : ACT3_WORDS;
    pushLog(state, words.chime, 'crit');
    pushLog(state, words.start, 'water');
    if (isFloodRun(state)) declareAnathema(state);
    pushLog(state, `Act III begun: ${ACT3_QUEST_TITLE}. The Deep Sump is charted at (${t.x}, ${t.y}) (J for your journal).`, 'loot');
    state.pendingAudio.push('mutation');
  }
  if (state.fugitive && state.sump.verdict && isInDeepSump(state) && state.enemies.some((e) => (e.auditTruce || e.purge) && e.hp > 0)) {
    state.enemies = state.enemies.filter((e) => !e.auditTruce && !e.purge);
    pushLog(
      state,
      state.sump.verdict === 'usurp'
        ? 'The cordon’s drones dip their lenses as you pass. The bailiff has put in for a transfer, and gone.'
        : 'The cordon is gone. There is a neat square of flattened ground where the bailiff’s desk stood, and a receipt under a stone.',
      'info'
    );
  }
  if ((state.sump.verdict === 'shatter' || state.sump.verdict === 'amend') && isInDeepSump(state) && state.enemies.some((e) => e.auditTruce && e.hp > 0)) {
    // The audit's charter is slag: the band packs up and goes (after Act III is closed, too).
    state.enemies = state.enemies.filter((e) => !e.auditTruce);
    pushLog(
      state,
      state.sump.verdict === 'amend'
        ? 'The audit’s camp is gone. The desk was carried off level, and somebody swept.'
        : 'The audit’s camp is struck: flags down, desk folded, and the Templars gone up the road with their ledger’s ashes.',
      'info'
    );
  }
  const q = getAct3Quest(state);
  if (!q) return;
  const here = isInDeepSump(state);
  if (here) placeSumpAudit(state);
  resolveCounterSignatory(state);
  if (here) {
    const { x, y } = state.player;
    const insideCollar = inSumpRect(x, y, SUMP_LAYOUT.collar);
    const plugGone = !state.tiles.some((t) => t.feature === 'bio_plug');
    if (isFloodRun(state)) {
      if (!state.sump.plugOpen) openFloodThroat(state);
    } else if (!state.sump.plugOpen && (plugGone || insideCollar)) {
      patchSump(state, { plugOpen: true });
      if (plugGone) pushLog(state, 'The Sump’s throat is clear: what was left of the Bio-Plug sloughs away into the dark.', 'loot');
    }
    const gateGone = !state.tiles.some((t) => t.feature === 'pressure_gate');
    if (!state.sump.gateOpen && (gateGone || inSumpRect(x, y, SUMP_LAYOUT.gateRoom))) {
      patchSump(state, { gateOpen: true });
      if (!gateGone) pushLog(state, 'You are past the Pressure Gate without ever turning its valve.', 'loot');
    }
    // An audit is one body: strike one auditor and the band answers as one.
    if (state.enemies.some((e) => e.auditTruce && e.provoked)) {
      for (const e of state.enemies) if (e.auditTruce && !e.provoked) provokeActor(state, e);
    }
  }
  const sumpKind = state.viewMode === 'local' ? getSumpStratumHere(state) : null;
  if (sumpKind) advanceSumpStrata(state, sumpKind);
  let progress = q.progress;
  if (progress === ACT3_STEP.REACH && here) {
    progress = ACT3_STEP.SEALS;
    pushLog(state, isFloodRun(state) ? FLOOD_ACT3_WORDS.seals : state.fugitive ? BREACH_ACT3_WORDS.seals : ACT3_WORDS.seals, 'water');
  }
  const seals = getSumpSeals(state);
  if (progress === ACT3_STEP.SEALS && seals.plugOpen && seals.drained && seals.gateOpen) {
    progress = ACT3_STEP.DESCEND;
    state.player.xp += 400;
    pushLog(state, 'The collar is open: throat clear, shaft drained, gate behind you (+400 XP).', 'crit');
    state.pendingAudio.push('mutation');
    settleLevelUps(state);
  }
  if (progress === ACT3_STEP.DESCEND && sumpKind === 'sanctum') {
    progress = ACT3_STEP.SANCTUM;
    pushLog(state, 'The sanctum of the Cistern-Mind: a great oval floor ringed in chrome, sluice-channels across it, and on the far rim a console that still glows.', 'water');
  }
  if (progress === ACT3_STEP.SANCTUM && state.sump.mindSilenced) {
    progress = ACT3_STEP.VERDICT;
    state.player.xp += 300;
    settleLevelUps(state);
  }
  if (progress !== q.progress || q.description !== describeAct3Step(progress, seals)) {
    updateQuest(state, q.id, { progress, description: describeAct3Step(progress, seals) });
  }
}
