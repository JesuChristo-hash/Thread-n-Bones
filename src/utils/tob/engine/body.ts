/**
 * Caverns of Tob engine: conditions, wearable fungus, hunger helpers, and Rapid Advancement.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import {
  CONDITION_DEFS,
  CONDITION_ONSET_TURNS,
  type ConditionId,
  RAPID_ADVANCE_BONUS,
  canHostFungus,
  getSurgeRankLevel,
  makeFungalGrowthItem,
  syncLegacyConditionFlags,
} from '../tobBody';
import { feudRoll } from '../tobFeuds';
import type { MutationId, TobActor, TobGameState, TobItem } from './model';
import { cloneForMutation, pushLog } from './core';
import { MUTATION_DEFS } from './defs';
import { getBaseMutationRank, getBoughtMutationRank, getOwnedMutationRank } from './stats';
import { syncRankPools } from './chemistry';

/** Infects an actor with a condition in its onset stage (no-op if already present). */
export function infectActorCondition(state: TobGameState, actor: TobActor, id: ConditionId): boolean {
  const list = [...(actor.conditions ?? [])];
  if (list.some((c) => c.id === id)) return false;
  list.push({ id, stage: 'onset', startedTurn: state.turn });
  actor.conditions = list;
  syncLegacyConditionFlags(actor);
  if (actor.isPlayer) {
    pushLog(state, CONDITION_DEFS[id].onsetLine, 'damage');
    state.recentPopups.push({ x: actor.x, y: actor.y, text: CONDITION_DEFS[id].name.toUpperCase(), color: '#a3e635' });
  }
  return true;
}

/** Cures one condition or all conditions, stripping any rooted fungal growth if glowcrust is cleared. */
export function cureActorCondition(state: TobGameState, actor: TobActor, id: ConditionId | 'all'): boolean {
  const prev = actor.conditions ?? [];
  const hadLegacy =
    (id === 'all' && (actor.glotrot || actor.glowcrust)) ||
    (id === 'glotrot' && actor.glotrot) ||
    (id === 'glowcrust' && actor.glowcrust);
  const hadCond = id === 'all' ? prev.length > 0 : prev.some((c) => c.id === id);
  const hasFungus = (id === 'all' || id === 'glowcrust') && actor.bodyParts.some((bp) => bp.equipped?.isFungus);
  if (!hadLegacy && !hadCond && !hasFungus) return false;

  actor.conditions = id === 'all' ? [] : prev.filter((c) => c.id !== id);
  if (id === 'all' || id === 'glowcrust') {
    for (const bp of actor.bodyParts) {
      if (bp.equipped?.isFungus) {
        bp.equipped = null;
      }
    }
  }
  syncLegacyConditionFlags(actor);
  if (actor.isPlayer && id !== 'all') {
    pushLog(state, `Your ${CONDITION_DEFS[id].name} clears cleanly.`, 'mutation');
  }
  return true;
}

/** Advances onset conditions to active and roots glowcrust onto an eligible limb. */
export function tickActorConditions(state: TobGameState): void {
  const list = state.player.conditions;
  if (!list || list.length === 0) return;
  let changed = false;
  const nextList = list.map((c) => ({ ...c }));

  for (const cond of nextList) {
    if (cond.stage !== 'onset') continue;
    if (state.turn - cond.startedTurn < CONDITION_ONSET_TURNS) continue;
    cond.stage = 'active';
    changed = true;
    pushLog(state, CONDITION_DEFS[cond.id].activeLine, 'damage');
    state.recentPopups.push({
      x: state.player.x,
      y: state.player.y,
      text: CONDITION_DEFS[cond.id].name.toUpperCase(),
      color: '#a3e635',
    });

    if (cond.id === 'glowcrust') {
      const hosts = state.player.bodyParts.filter((bp) => canHostFungus(bp));
      const host =
        hosts.length > 0
          ? hosts[feudRoll(state.seed, state.owX, state.owY, state.depth, `fungus-limb:${state.turn}`) % hosts.length]
          : undefined;
      if (host) {
        if (host.equipped && !host.equipped.bound) {
          state.player.inventory = [...state.player.inventory, host.equipped];
        }
        const growth = makeFungalGrowthItem(`fungus-${state.nextId++}`, host.slot) as TobItem;
        host.equipped = growth;
        cond.limbId = host.id;
        pushLog(state, `Luminous Glowcrust takes root on your ${host.label}!`, 'damage');
      }
    }
  }

  if (changed) {
    state.player.conditions = nextList;
    syncLegacyConditionFlags(state.player);
  }
}

/** Render-safe: returns owned physical mutations eligible for Rapid Advancement. */
export function getRapidAdvanceChoices(state: TobGameState): MutationId[] {
  if (state.player.genotype !== 'mutant' || (state.player.rapidAdvancePending ?? 0) <= 0) return [];
  return state.player.mutations.filter((m) => MUTATION_DEFS[m]?.category === 'physical');
}

/**
 * Applies a pending Rapid Advancement (+3 ranks) to an owned physical mutation. The ranks are kept apart from the
 * bought ones: they never use up a purchase, and work only as far as the level carries them (getSurgeRankLimit).
 */
export function performRapidAdvance(prev: TobGameState, mutId: MutationId): TobGameState {
  if (prev.gameOver || prev.player.genotype !== 'mutant' || (prev.player.rapidAdvancePending ?? 0) <= 0) {
    return prev;
  }
  const def = MUTATION_DEFS[mutId];
  if (!def || def.category !== 'physical' || !prev.player.mutations.includes(mutId)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Rapid Advancement can only surge an owned physical mutation.', 'info');
    return s;
  }
  const current = getOwnedMutationRank(prev.player, mutId);
  const surged = current - getBoughtMutationRank(prev.player, mutId);

  const state = cloneForMutation(prev);
  const nextRank = current + RAPID_ADVANCE_BONUS;
  state.player.mutationSurges = { ...(state.player.mutationSurges ?? {}), [mutId]: surged + RAPID_ADVANCE_BONUS };
  state.player.mutationRanks = { ...(state.player.mutationRanks ?? {}), [mutId]: nextRank };
  state.player.rapidAdvancePending = Math.max(0, (state.player.rapidAdvancePending ?? 1) - 1);

  if (mutId === 'light_manipulation' || mutId === 'electrical_generation') syncRankPools(state.player, true);

  const works = getBaseMutationRank(state.player, mutId);
  pushLog(
    state,
    `Rapid Advancement! ${def.name} surges to Rank ${nextRank}${works < nextRank ? `, and works as Rank ${works} until you grow into it (level ${getSurgeRankLevel(nextRank)} for all of it)` : ''}!`,
    'mutation'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `${def.name.toUpperCase()} R${nextRank}`, color: '#d8b4fe' });
  state.pendingAudio.push('mutation');
  return state;
}
