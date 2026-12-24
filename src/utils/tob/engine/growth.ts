/**
 * Caverns of Tob engine: spending points: skills and mutations.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { syncActorDynamicAnatomy } from '../tobBuilds';
import { describeSkillNeeds, meetsSkillNeeds } from '../tobSkills';
import type { LongBladeStance, MutationId, SkillId, TobGameState } from './model';
import { cloneForMutation, pickOne, pushLog } from './core';
import { MUTATION_DEFS, SKILL_DEFS, grantSkill } from './defs';
import { getBaseMutationRank } from './stats';
import { syncElectricalPool } from './chemistry';

// ============================================================================
// Phase 2.2: Weapon-Class Skills & Long Blade Stance Actions
// ============================================================================
export function performUnlockSkill(prev: TobGameState, skillId: SkillId): TobGameState {
  if (prev.gameOver) return prev;
  const def = SKILL_DEFS[skillId];
  if (!def) return prev;
  const currentSkills = prev.player.skills ?? [];
  if (currentSkills.includes(skillId)) return prev;
  if (def.requires && !currentSkills.includes(def.requires)) {
    const s = cloneForMutation(prev);
    pushLog(s, `Learn ${SKILL_DEFS[def.requires].name} before ${def.name}.`, 'info');
    return s;
  }
  if (!meetsSkillNeeds(prev.player.attrs, skillId)) {
    const s = cloneForMutation(prev);
    pushLog(s, `${def.name} asks for ${describeSkillNeeds(skillId)}.`, 'info');
    return s;
  }
  const sp = prev.player.skillPoints ?? 0;
  if (sp < def.cost) {
    const s = cloneForMutation(prev);
    pushLog(s, `Need ${def.cost} Skill Point${def.cost === 1 ? '' : 's'} to learn ${def.name}.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  state.player.skillPoints = sp - def.cost;
  grantSkill(state.player, skillId);
  pushLog(state, `Learned skill: ${def.name} — ${def.summary}`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: def.name.toUpperCase(), color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

export function performCycleStance(prev: TobGameState): TobGameState {
  if (prev.gameOver) return prev;
  if (!prev.player.skills?.includes('long_blade_stance')) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Learn Long Blade Stances (K) before shifting combat stances.', 'info');
    return s;
  }
  const order: LongBladeStance[] = ['defensive', 'dueling', 'aggressive'];
  const cur = prev.player.stance ?? 'dueling';
  const next = order[(order.indexOf(cur) + 1) % order.length];
  const state = cloneForMutation(prev);
  state.player.stance = next;
  const desc =
    next === 'defensive'
      ? '+1 AV, +2 DV'
      : next === 'dueling'
        ? '+2 Hit, +1 PV'
        : '+2 PV, +2 DMG, -2 DV';
  pushLog(state, `Shifted Long Blade stance to ${next.toUpperCase()} (${desc}).`, 'system');
  state.pendingAudio.push('step');
  return state;
}

// ============================================================================
// Phase 2.5: Mid-Run Mutations, Tinker Bench Crafting & Named NPC Services
// ============================================================================
export function performUpgradeOrLearnMutation(prev: TobGameState, mutId: MutationId): TobGameState {
  if (prev.gameOver || prev.player.genotype !== 'mutant') return prev;
  const def = MUTATION_DEFS[mutId];
  if (!def) return prev;

  const owned = prev.player.mutations.includes(mutId);
  if (!owned && prev.player.morphotype === 'chimera' && def.category !== 'physical') {
    const s = cloneForMutation(prev);
    pushLog(s, 'Chimeras can only manifest physical mutations.', 'info');
    return s;
  }
  if (!owned && prev.player.morphotype === 'esper' && def.category !== 'mental') {
    const s = cloneForMutation(prev);
    pushLog(s, 'Espers can only manifest mental mutations.', 'info');
    return s;
  }
  // Base rank, not effective: the effective one already contains Ego, and storing it back here
  // would count Ego twice and let a high-Ego esper skip straight to the cap.
  const currentRank = getBaseMutationRank(prev.player, mutId);
  if (owned && currentRank >= 5) {
    const s = cloneForMutation(prev);
    pushLog(s, `${def.name} is already at maximum Rank 5.`, 'info');
    return s;
  }

  const cost = owned ? 1 : 2;
  const mp = prev.player.mutationPoints ?? 0;
  if (mp < cost) {
    const s = cloneForMutation(prev);
    pushLog(s, `Need ${cost} Mutation Point${cost > 1 ? 's' : ''} to ${owned ? 'rank up' : 'manifest'} ${def.name}.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  state.player.mutationPoints = mp - cost;
  state.player.mutationRanks = { ...(state.player.mutationRanks ?? {}) };

  if (owned) {
    const nextRank = currentRank + 1;
    state.player.mutationRanks[mutId] = nextRank;
    if (mutId === 'light_manipulation') {
      const ab = state.player.abilities.find((a) => a.id === 'light_manipulation');
      if (ab) {
        ab.maxCharges = 4 + (nextRank - 1);
        ab.charges = ab.maxCharges;
      }
    }
    if (mutId === 'electrical_generation') syncElectricalPool(state.player, true);
    pushLog(state, `Your ${def.name} intensifies to Rank ${nextRank}!`, 'mutation');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `${def.name.toUpperCase()} R${nextRank}`, color: '#d8b4fe' });
  } else {
    state.player.mutations = [...state.player.mutations, mutId];
    state.player.mutationRanks[mutId] = 1;
    if (mutId === 'mule_spine') {
      state.player.maxHp += 4;
      state.player.hp += 4;
    }
    syncActorDynamicAnatomy(state.player);
    if (def.active && !state.player.abilities.some((a) => a.id === mutId)) {
      state.player.abilities.push({
        id: mutId,
        cooldownLeft: 0,
        charges: def.maxCharges ?? 0,
        maxCharges: def.maxCharges ?? 0,
        rechargeCounter: 0,
      });
    }
    if (state.player.morphotype === 'chimera') {
      const limbLabel = sproutChimeraLimb(state);
      pushLog(state, `Chimeric growth! You sprout an extra ${limbLabel} alongside ${def.name}!`, 'mutation');
    } else {
      pushLog(state, `Your genome erupts — manifested ${def.name} (Rank 1)!`, 'mutation');
    }
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `MUTATED: ${def.name.toUpperCase()}`, color: '#e879f9' });
  }

  state.pendingAudio.push('mutation');
  return state;
}

function sproutChimeraLimb(state: TobGameState): string {
  const names = ['Chimera Hand', 'Chitinous Appendage', 'Extra Bone Arm', 'Spore Tendril'];
  const idx = state.player.bodyParts.filter((bp) => bp.id.startsWith('chimera_')).length;
  const label = names[idx % names.length];
  state.player.bodyParts.push({
    id: `chimera_hand_${state.nextId++}`,
    label,
    slot: 'hand',
    severable: true,
    severed: false,
    regrowTurns: 0,
    equipped: null,
  });
  return label;
}

export function triggerUnstableGenomeMutation(state: TobGameState): void {
  const allIds = Object.keys(MUTATION_DEFS) as MutationId[];
  const pool = allIds.filter((id) => {
    if (state.player.mutations.includes(id)) return false;
    const def = MUTATION_DEFS[id];
    if (state.player.morphotype === 'chimera' && def.category !== 'physical') return false;
    if (state.player.morphotype === 'esper' && def.category !== 'mental') return false;
    return true;
  });
  if (pool.length === 0) {
    state.player.unstableGenome = 0;
    return;
  }
  const picked = pickOne(state, pool);
  const def = MUTATION_DEFS[picked];
  state.player.unstableGenome = Math.max(0, (state.player.unstableGenome ?? 1) - 1);
  state.player.mutations = [...state.player.mutations, picked];
  state.player.mutationRanks = { ...(state.player.mutationRanks ?? {}), [picked]: 1 };
  if (picked === 'mule_spine') {
    state.player.maxHp += 4;
    state.player.hp += 4;
  }
  syncActorDynamicAnatomy(state.player);
  if (def.active && !state.player.abilities.some((a) => a.id === picked)) {
    state.player.abilities.push({
      id: picked,
      cooldownLeft: 0,
      charges: def.maxCharges ?? 0,
      maxCharges: def.maxCharges ?? 0,
      rechargeCounter: 0,
    });
  }
  if (state.player.morphotype === 'chimera') {
    const limb = sproutChimeraLimb(state);
    pushLog(state, `UNSTABLE GENOME ERUPTS! Manifested ${def.name} and sprouted an extra ${limb}!`, 'mutation');
  } else {
    pushLog(state, `UNSTABLE GENOME ERUPTS! Your DNA rewrites itself — manifested ${def.name}!`, 'mutation');
  }
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `UNSTABLE: ${def.name.toUpperCase()}`, color: '#f0abfc' });
  state.pendingAudio.push('mutation');
}
