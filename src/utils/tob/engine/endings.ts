/**
 * Caverns of Tob engine: the Pylon and its endings.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { type EpitaphInput, buildAscensionEpitaph } from '../tobEndings';
import { BREACH_SUMMARY } from '../tobFugitive';
import { isSiteCharted } from '../tobOverworldArt';
import { ACT2_STEP, type PylonEnding } from '../tobQuests';
import { SUMP_CHIME_TURNS } from '../tobSump';
import type { TobGameState } from './model';
import { cloneForMutation, pushLog, recordChronicleMilestone } from './core';
import { CYBERNETIC_DEFS, MUTATION_DEFS } from './defs';
import { completeQuest } from './sultans';
import { advanceAct3 } from './act3';
import { settleLevelUps } from './combat';

export function performDismissVictory(prev: TobGameState): TobGameState {
  // The Ascension ends the run: there is no Tob left to delve.
  if (!prev.victory || prev.pylonEnding === 'ascend') return prev;
  const state = cloneForMutation(prev);
  state.victoryDismissed = true;
  pushLog(state, 'You choose to remain in the deep strata. The cavern remembers your triumph.', 'system');
  return state;
}

export function performDismissPylonPrompt(prev: TobGameState): TobGameState {
  if (!prev.pylonPromptOpen) return prev;
  const state = cloneForMutation(prev);
  state.pylonPromptOpen = false;
  return state;
}

/**
 * What the Ascension Pylon still lacks before it will answer at all. Every ending (weir, ascend, flood) needs
 * Act II at its PYLON step with both parts in hand and the Fourth Name known: before that, the lattice is deaf.
 */
export function getPylonMissing(state: TobGameState): string[] {
  const act2 = state.quests?.find((q) => q.kind === 'act2' && !q.completed);
  const has = (id: string) => state.player.inventory.some((i) => i.id === id);
  const missing: string[] = [];
  if (!act2) missing.push('the word of the souring tide (Act II)');
  if (!has('act2-regulator')) missing.push('the Chrome-Lined Regulator');
  if (!has('act2-filter-heart')) missing.push('the Mycelial Filter-Heart');
  if (!state.fourthNameKnown || (act2 && act2.progress < ACT2_STEP.PYLON)) missing.push('the Fourth Name');
  return missing;
}

export const PYLON_DEAF_LINE = 'The lattice is deaf. Without the Fourth Name and the missing hardware, the Pylon answers nothing you could ask of it.';

/** What the Ascension's epitaph is written from. */
export function getEpitaphInput(state: TobGameState): EpitaphInput {
  const p = state.player;
  const sultanName = (i: number | undefined) => (typeof i === 'number' ? state.sultans?.[i]?.name : undefined);
  return {
    name: p.name,
    level: p.level,
    turn: state.turn,
    mutations: p.mutations.map((m) => MUTATION_DEFS[m]?.name ?? m),
    cybernetics: (p.installedCybernetics ?? []).map((c) => CYBERNETIC_DEFS[c]?.name ?? c),
    chartedSultans: state.overworld
      .filter((t) => isSiteCharted(t))
      .map((t) => sultanName(t.historicSiteSultanIdx))
      .filter((n): n is string => Boolean(n)),
    namesSpoken: state.sultanNames?.length ?? 0,
    fourthNamePath: state.fourthNamePath ?? null,
    cherubBroken: Boolean(state.cherubBroken),
  };
}

/** Resolve the Ascension Pylon choice: re-key Tob's weir, ascend, or shatter the counterweight. */
export function performResolvePylon(prev: TobGameState, choice: PylonEnding): TobGameState {
  if (prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  const missing = getPylonMissing(state);
  if (missing.length > 0) {
    pushLog(state, `${PYLON_DEAF_LINE} (Missing: ${missing.join(', ')}.)`, 'info');
    return state;
  }
  // The Pylon offers the Fugitive the breach and nothing else, and offers it to no one else.
  if ((choice === 'breach') !== Boolean(state.fugitive)) return prev;

  // Every ending spends the hardware: fitted into the weir, burned to ride the beam, or lost in the breach.
  const consumed = new Set(['act2-regulator', 'act2-filter-heart', 'act2-fourth-slate']);
  state.player.inventory = state.player.inventory.filter((i) => !consumed.has(i.id));
  state.pylonPromptOpen = false;
  state.pylonEnding = choice;
  state.victory = true;
  state.victoryDismissed = false;
  if (choice === 'weir') {
    state.victorySummary =
      'You fit the Chrome-Lined Regulator and Mycelial Filter-Heart into the Spindle Pylon and spoke the Fourth Name. Sweet, clear water rises in every cistern across Tob.';
    state.factionRep.zealots = Math.max(0, state.factionRep.zealots ?? 0);
    // Act III: re-keying the weir countersigned the lease. The Sump will call to collect.
    if (!state.sump) state.sump = { chimeAt: state.turn + SUMP_CHIME_TURNS };
    pushLog(state, 'THE WEIR HOLDS! Sweet water surges back up the Spindle shaft!', 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WEIR RESTORED!', color: '#4ade80' });
  } else if (choice === 'breach') {
    state.victorySummary = BREACH_SUMMARY;
    // Act III at once: the Pylon itself reads the notice.
    state.sump = { ...(state.sump ?? {}), chimeAt: state.turn };
    pushLog(state, BREACH_SUMMARY, 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'BREACH', color: '#a78bfa' });
  } else if (choice === 'ascend') {
    state.victorySummary = buildAscensionEpitaph(getEpitaphInput(state));
    pushLog(state, 'ASCENSION! The Spindle Pylon locks onto your signal and lifts you into the upper firmament!', 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'ASCENDED!', color: '#fde047' });
  } else {
    state.victorySummary = `You shattered the Fourth Sultan’s counterweight on Stratum -${state.depth}, drowning the old chrome order in a wild, rising deep flood.`;
    // Act III: the tide went down as well as up, and broke the lock on the Sump.
    if (!state.sump) state.sump = { chimeAt: state.turn + SUMP_CHIME_TURNS };
    pushLog(state, 'THE DEEP FLOOD! The Pylon fractures, unleashing the untamed abyssal tide!', 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'COUNTERWEIGHT SHATTERED!', color: '#38bdf8' });
  }
  state.quests = state.quests.map((q) =>
    q.kind === 'act2' && !q.completed ? completeQuest(state, { ...q, progress: ACT2_STEP.DONE, ...(choice === 'breach' ? { rewardRep: 0 } : {}) }) : q
  );
  if (choice === 'breach') advanceAct3(state);
  recordChronicleMilestone(
    state,
    'ending',
    `Pylon: ${choice.toUpperCase()}`,
    state.victorySummary ?? `Decided Tob’s fate at the Ascension Pylon (${choice}).`,
    `pylon:${choice}`
  );
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  return state;
}
