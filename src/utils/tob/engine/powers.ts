/**
 * Caverns of Tob engine: active mutations: performUseAbility.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isChromePyramid } from '../tobEndgame';
import { buildTemporalCloneActor, isActorUnderNormality } from '../tobChrono';
import { isArcActor } from '../tobCompanionArc';
import { swapActorBodies } from '../tobMind';
import { GLAZE_BEGUILE_BONUS, canBurrowWall } from '../tobMatter';
import { MERCHANT_DOM_MA_BONUS } from '../tobPrecog';
import {
  getBeguilingCooldown,
  getBeguilingProfile,
  getBorrowedYearsCooldown,
  getBorrowedYearsHealFraction,
  getClairvoyanceCooldownFloor,
  getClairvoyanceProfile,
  getCorrosiveGasCooldownFloor,
  getCorrosiveGasProfile,
  getCryoGlandsCooldownFloor,
  getCryoGlandsProfile,
  getDominationCooldown,
  getDominationDuration,
  getDowsingCooldown,
  getForceBubbleCooldownFloor,
  getForceBubbleProfile,
  getForceWallCooldownFloor,
  getForceWallProfile,
  getFugueCooldownFloor,
  getFugueProfile,
  getMentalMirrorCooldownFloor,
  getMentalMirrorProfile,
  getPhasingProfile,
  getSunderMindCooldown,
  getSunderMindProfile,
} from '../tobMutations';
import type { MutationId, TobGameState } from './model';
import {
  MAP_H,
  MAP_W,
  cloneForMutation,
  getActorAt,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isWalkableTile,
  nextRand,
  pushLog,
  randInt,
} from './core';
import { MUTATION_DEFS } from './defs';
import {
  applyClairvoyanceToFov,
  applyWillpowerCooldown,
  computeFov,
  getBaseMutationRank,
  getEffectiveMutationRank,
  getMutationRank,
  getStateFovRadius,
  hasCybernetic,
  hasRespiratorGear,
  resolveMentalContest,
  rollStrengthKnockbackResist,
  rollToughnessSave,
} from './stats';
import { isZoneTileWalkable } from './joinery';
import { noteSoundingByMind } from './quests';
import { noteQuarrySpared } from './contracts';
import { registerAssault } from './crime';
import {
  dischargeVoltaic,
  finalizePlayerOffensiveHit,
  fireLaseBeam,
  handleEnemyDeath,
  isOutOfPhaseWith,
} from './combat';
import { checkShot } from './missiles';
import { detachNestedRefs } from './domination';
import { damageWallTile } from './walls';
import { ENEMY_TEMPLATES } from './enemyTemplates';
import { buildTemplateEnemy } from './population';
import { getTicGround } from './joinery';
import { performEndMetamorphosis, performRevertPrecognition, performStartPrecognition } from './precog';
import { advanceScheduler, releaseThrall } from './scheduler';
import { mendWardOnPower } from './vows';

// ============================================================================
// Active Mental Mutations
// ============================================================================
export function performUseAbility(
  prev: TobGameState,
  abilityId: MutationId,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || !inBounds(targetX, targetY)) return prev;
  const abPrev = prev.player.abilities.find((a) => a.id === abilityId);
  if (!abPrev) return prev;
  // Used again, these two undo themselves: out of the vision, or back into the pilgrim's own shape.
  if (abilityId === 'precognition' && prev.precog) return performRevertPrecognition(prev);
  if (abilityId === 'metamorphosis' && prev.player.metamorphosis) return performEndMetamorphosis(prev);
  if (abPrev.cooldownLeft > 0) return prev;
  if (abPrev.maxCharges > 0 && abPrev.charges <= 0) return prev;
  if (abilityId !== 'clairvoyance' && prev.visible[idxOf(targetX, targetY)] !== 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You can only target tiles within your line of sight.', 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  const ab = state.player.abilities.find((a) => a.id === abilityId)!;
  const def = MUTATION_DEFS[abilityId];
  const astralMutSet = new Set<MutationId>([
    'phasing',
    'force_bubble',
    'teleportation',
    'temporal_fugue',
    'light_manipulation',
    'beguiling',
    'domination',
    'kinetic_lash',
    'dread_hymn',
    'sunder_mind',
    'clairvoyance',
    'mental_mirror',
    'force_wall',
    'precognition',
    'burgeoning',
    'teleport_other',
    'metamorphosis',
  ]);
  if (
    astralMutSet.has(abilityId) &&
    isActorUnderNormality(state.tiles[idxOf(state.player.x, state.player.y)], state.player)
  ) {
    pushLog(state, `Ontological normality collapses ${def.name} before it can manifest!`, 'info');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'ANCHORED', color: '#cbd5e1' });
    return state;
  }

  if (abilityId === 'electrical_generation') {
    if (!dischargeVoltaic(state, state.player)) {
      pushLog(state, 'Static crawls over your skin, but no hostile is within 3 tiles. You hold the charge.', 'info');
      return state;
    }
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'phasing') {
    const pRank = getMutationRank(state.player, 'phasing');
    const { duration: dur, cooldown } = getPhasingProfile(pRank);
    state.player.phaseTurns = dur;
    ab.cooldownLeft = Math.max(dur + 6, applyWillpowerCooldown(state.player, cooldown));
    pushLog(
      state,
      `Your matter desynchronizes for ${dur} turns — walls, blades and bolts all pass through you. Striking will end it.`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PHASED', color: '#c084fc' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'temporal_fugue') {
    const fRank = getMutationRank(state.player, 'temporal_fugue');
    const { cloneCount: desiredCount, duration, cooldown } = getFugueProfile(fRank);
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [-1, 1], [1, -1], [-1, -1],
      [2, 0], [-2, 0], [0, 2], [0, -2],
    ];
    let spawned = 0;
    for (const [dx, dy] of dirs) {
      if (spawned >= desiredCount) break;
      const sx = state.player.x + dx;
      const sy = state.player.y + dy;
      if (!inBounds(sx, sy)) continue;
      if (!isWalkableTile(state.tiles[idxOf(sx, sy)].kind) || getActorAt(state, sx, sy)) continue;
      spawned++;
      const clone = buildTemporalCloneActor(
        state.player,
        sx,
        sy,
        duration,
        spawned,
        () => state.nextId++
      );
      state.enemies.push(clone);
      state.recentPopups.push({ x: sx, y: sy, text: 'FUGUE', color: '#c084fc' });
    }
    if (spawned === 0) {
      pushLog(state, 'No open space nearby to pull temporal clones through.', 'info');
      return state;
    }
    ab.cooldownLeft = Math.max(getFugueCooldownFloor(duration), applyWillpowerCooldown(state.player, cooldown));
    pushLog(
      state,
      `Timeline bifurcates! ${spawned} armed temporal clone${spawned > 1 ? 's' : ''} step beside you for ${duration} turns.`,
      'mutation'
    );
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'force_bubble') {
    const fRank = getMutationRank(state.player, 'force_bubble');
    const { duration: bubbleDur, cooldown: bubbleBaseCd } = getForceBubbleProfile(fRank);
    state.player.forceBubbleTurns = bubbleDur;
    ab.cooldownLeft = Math.max(
      getForceBubbleCooldownFloor(bubbleDur),
      applyWillpowerCooldown(state.player, bubbleBaseCd)
    );
    let pushed = 0;
    for (const foe of state.enemies) {
      if (foe.isFollower || foe.hp <= 0 || (foe.isMerchant && !isHostileToPlayer(state, foe))) continue;
      const dx = foe.x - state.player.x;
      const dy = foe.y - state.player.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) === 1) {
        const shoveResist = rollStrengthKnockbackResist(foe, state.player, () => nextRand(state), 2);
        if (shoveResist.resisted) {
          state.recentPopups.push({ x: foe.x, y: foe.y, text: 'BRACED', color: '#94a3b8' });
          continue;
        }
        const nx = foe.x + Math.sign(dx);
        const ny = foe.y + Math.sign(dy);
        if (inBounds(nx, ny) && isWalkableTile(state.tiles[idxOf(nx, ny)].kind) && !getActorAt(state, nx, ny)) {
          foe.x = nx;
          foe.y = ny;
          pushed++;
          state.recentPopups.push({ x: nx, y: ny, text: 'PUSHED', color: '#22d3ee' });
        }
      }
    }
    pushLog(
      state,
      `A shimmering Force Bubble expands around you for ${bubbleDur} turns${pushed > 0 ? ` (shoved ${pushed} foe${pushed > 1 ? 's' : ''} back)` : ''}!`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'FORCE BUBBLE', color: '#22d3ee' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const finishAbility = (): TobGameState => {
    mendWardOnPower(state);
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  };

  if (abilityId === 'spore_bellows') {
    const rank = getMutationRank(state.player, 'spore_bellows');
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown);
    const hits = state.enemies.filter(
      (e) =>
        isHostileToPlayer(state, e) &&
        e.hp > 0 &&
        Math.max(Math.abs(e.x - state.player.x), Math.abs(e.y - state.player.y)) <= 2
    );
    for (const foe of hits) {
      foe.poisonTurns = Math.max(foe.poisonTurns ?? 0, 4 + rank);
      state.recentPopups.push({ x: foe.x, y: foe.y, text: 'POISONED', color: '#a3e635' });
    }
    pushLog(
      state,
      hits.length > 0
        ? `You exhale a choking green cloud. ${hits.length} foe${hits.length > 1 ? 's' : ''} gag on the spores (poisoned ${4 + rank} turns)!`
        : 'You exhale a choking green cloud. It drifts off, finding nobody to bother.',
      'mutation'
    );
    return finishAbility();
  }

  if (abilityId === 'dowsing') {
    ab.cooldownLeft = applyWillpowerCooldown(
      state.player,
      getDowsingCooldown(getEffectiveMutationRank(state.player, 'dowsing'))
    );
    let stairs = 0;
    let pools = 0;
    let caches = 0;
    for (let i = 0; i < state.tiles.length; i++) {
      const t = state.tiles[i];
      if (t.kind === 'stairs_down' || t.kind === 'stairs_up') {
        state.explored[i] = 1;
        stairs++;
      } else if (t.liquid) {
        state.explored[i] = 1;
        pools++;
      }
      if (t.isHiddenCache) {
        // Chart the walls and vault doors ringing the cache too: a lone explored floor tile in the
        // dark reads as nothing.
        const cx = i % MAP_W;
        const cy = Math.floor(i / MAP_W);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (inBounds(cx + dx, cy + dy)) state.explored[idxOf(cx + dx, cy + dy)] = 1;
          }
        }
        state.recentPopups.push({ x: cx, y: cy, text: 'CACHE', color: '#38bdf8' });
        caches++;
      }
    }
    pushLog(
      state,
      `You still your breath and listen for water. The zone answers: ${stairs} stairway${stairs === 1 ? '' : 's'}, ${pools} pool${pools === 1 ? '' : 's'}${caches > 0 ? `, and ${caches} hollow${caches === 1 ? '' : 's'} where something is hidden` : ''}.`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'DOWSED', color: '#38bdf8' });
    return finishAbility();
  }

  if (abilityId === 'dread_hymn') {
    const baseRank = Math.max(1, state.player.mutationRanks?.dread_hymn ?? 1);
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown);
    let stunned = 0;
    let resisted = 0;
    for (const foe of state.enemies) {
      if (!isHostileToPlayer(state, foe) || foe.hp <= 0) continue;
      if (Math.max(Math.abs(foe.x - state.player.x), Math.abs(foe.y - state.player.y)) > 5) continue;
      if (state.visible[idxOf(foe.x, foe.y)] !== 1) continue;
      const contest = resolveMentalContest(state.player, foe, () => nextRand(state), {
        bonus: Math.max(0, baseRank - 1),
        defenseBonus: Math.floor(Math.max(0, (foe.level ?? 1) - 1) / 2),
      });
      if (!contest.success) {
        resisted++;
        continue;
      }
      foe.stunTurns = Math.max(foe.stunTurns ?? 0, 2);
      stunned++;
      state.recentPopups.push({ x: foe.x, y: foe.y, text: 'DREAD', color: '#a78bfa' });
    }
    pushLog(
      state,
      stunned + resisted === 0
        ? 'You hum the impossible note. The stones shiver; nothing else is close enough to hear.'
        : `You hum the impossible note. ${stunned} foe${stunned === 1 ? '' : 's'} freeze${stunned === 1 ? 's' : ''} in dread${resisted > 0 ? `; ${resisted} shake${resisted === 1 ? 's' : ''} it off` : ''}.`,
      'mutation'
    );
    return finishAbility();
  }

  if (abilityId === 'borrowed_years') {
    if (state.player.hp >= state.player.maxHp && state.player.bleedTurns <= 0) {
      pushLog(state, 'You are whole. You will not spend a year on nothing.', 'info');
      return state;
    }
    const yRank = getEffectiveMutationRank(state.player, 'borrowed_years');
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getBorrowedYearsCooldown(yRank));
    const heal = Math.round(state.player.maxHp * getBorrowedYearsHealFraction(yRank));
    state.player.maxHp = Math.max(10, state.player.maxHp - 1);
    const before = state.player.hp;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    state.player.bleedTurns = 0;
    pushLog(
      state,
      `You spend a year you had not lived yet. Wounds close (+${state.player.hp - before} HP), and something in you is permanently older (-1 Max HP).`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${state.player.hp - before} HP`, color: '#fbbf24' });
    return finishAbility();
  }

  if (abilityId === 'teleportation') {
    const tile = state.tiles[idxOf(targetX, targetY)];
    if (!isWalkableTile(tile.kind) || (tile.forceWallTurns ?? 0) > 0 || getActorAt(state, targetX, targetY)) {
      pushLog(state, 'Cannot teleport into an occupied or solid tile.', 'info');
      return state;
    }
    state.player.x = targetX;
    state.player.y = targetY;
    ab.cooldownLeft = applyWillpowerCooldown(state.player, Math.max(6, def.cooldown - (getMutationRank(state.player, 'teleportation') - 1) * 2));
    pushLog(state, 'Space folds with a dry snap—you blink across the cavern!', 'mutation');
    state.recentPopups.push({ x: targetX, y: targetY, text: 'BLINK', color: '#d8b4fe' });
    state.pendingAudio.push('mutation');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'cryo_glands') {
    const rank = getBaseMutationRank(state.player, 'cryo_glands');
    const prof = getCryoGlandsProfile(rank);
    const dist = Math.max(Math.abs(targetX - state.player.x), Math.abs(targetY - state.player.y));
    if (dist > prof.range) {
      pushLog(state, `Cryo Glands reach up to ${prof.range} tiles.`, 'info');
      return state;
    }
    ab.cooldownLeft = Math.max(
      getCryoGlandsCooldownFloor(prof.freezeTurns),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    let frozenPools = 0;
    let dousedFires = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = targetX + dx;
        const ty = targetY + dy;
        if (!inBounds(tx, ty)) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (t.kind === 'wall' || t.kind === 'pillar' || t.kind === 'vault_door') continue;
        if ((t.fireTurns ?? 0) > 0) {
          t.fireTurns = 0;
          dousedFires++;
        }
        if (t.liquid) {
          t.iceTurns = Math.max(t.iceTurns ?? 0, prof.iceTurns);
          frozenPools++;
        }
      }
    }
    let hitCount = 0;
    const victims = [...state.enemies].filter(
      (e) => e.hp > 0 && Math.abs(e.x - targetX) <= 1 && Math.abs(e.y - targetY) <= 1
    );
    for (const foe of victims) {
      if (isOutOfPhaseWith(foe, state.player)) continue;
      if ((foe.forceBubbleTurns ?? 0) > 0) {
        state.recentPopups.push({ x: foe.x, y: foe.y, text: 'BUBBLE', color: '#22d3ee' });
        continue;
      }
      const wasHostile = isHostileToPlayer(state, foe);
      let dmg = prof.dmgBonus;
      for (let d = 0; d < prof.diceCount; d++) dmg += randInt(state, 1, prof.diceSides);
      foe.hp -= dmg;
      foe.hitFlash = 1;
      foe.burnTurns = 0;
      foe.temp = (foe.temp ?? 25) + prof.tempDelta;
      const save = rollToughnessSave(foe, 12 + rank, () => nextRand(state));
      if (!save.success) {
        foe.freezeTurns = Math.max(foe.freezeTurns ?? 0, prof.freezeTurns);
      }
      hitCount++;
      state.recentPopups.push({ x: foe.x, y: foe.y, text: `-${dmg} CRYO`, color: '#67e8f9' });
      finalizePlayerOffensiveHit(state, foe, wasHostile);
    }
    const notes: string[] = [];
    if (hitCount > 0) notes.push(`${hitCount} creature${hitCount === 1 ? '' : 's'} blasted`);
    if (frozenPools > 0) notes.push(`${frozenPools} pool${frozenPools === 1 ? '' : 's'} frozen`);
    if (dousedFires > 0) notes.push(`${dousedFires} flame${dousedFires === 1 ? '' : 's'} doused`);
    pushLog(
      state,
      `A howling cone of frost erupts at (${targetX},${targetY})${notes.length > 0 ? `: ${notes.join(', ')}` : ''}.`,
      'mutation'
    );
    return finishAbility();
  }

  if (abilityId === 'corrosive_gas') {
    const rank = getBaseMutationRank(state.player, 'corrosive_gas');
    const prof = getCorrosiveGasProfile(rank);
    ab.cooldownLeft = Math.max(
      getCorrosiveGasCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    let cells = 0;
    for (let dy = -prof.radius; dy <= prof.radius; dy++) {
      for (let dx = -prof.radius; dx <= prof.radius; dx++) {
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (!inBounds(tx, ty)) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (!isWalkableTile(t.kind)) {
          if (rank >= 4 && canBurrowWall(t, tx, ty, MAP_W, MAP_H)) {
            damageWallTile(state, tx, ty, 4 + rank, 'Corrosive gas', false, false);
          }
          continue;
        }
        t.gasTurns = Math.max(t.gasTurns ?? 0, prof.duration);
        t.gasDmg = Math.max(t.gasDmg ?? 0, prof.dmgPerTurn);
        t.gasKind = 'corrosive';
        cells++;
      }
    }
    let hitCount = 0;
    const victims = [...state.enemies].filter(
      (e) =>
        e.hp > 0 &&
        Math.abs(e.x - state.player.x) <= prof.radius &&
        Math.abs(e.y - state.player.y) <= prof.radius
    );
    for (const foe of victims) {
      if (isOutOfPhaseWith(foe, state.player)) continue;
      if ((foe.forceBubbleTurns ?? 0) > 0 || hasCybernetic(foe, 'filter_lung') || foe.mutations.includes('corrosive_gas')) continue;
      const wasHostile = isHostileToPlayer(state, foe);
      const dmg = hasRespiratorGear(foe) ? Math.max(1, Math.floor(prof.dmgPerTurn / 2)) : prof.dmgPerTurn;
      foe.hp -= dmg;
      foe.hitFlash = 1;
      hitCount++;
      state.recentPopups.push({ x: foe.x, y: foe.y, text: `-${dmg} GAS`, color: '#a3e635' });
      finalizePlayerOffensiveHit(state, foe, wasHostile);
    }
    pushLog(
      state,
      `You vent a hissing corrosive cloud across ${cells} tiles for ${prof.duration} turns${hitCount > 0 ? ` (${hitCount} seared)` : ''}!`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'CORROSIVE GAS', color: '#a3e635' });
    return finishAbility();
  }

  if (abilityId === 'clairvoyance') {
    const effRank = getEffectiveMutationRank(state.player, 'clairvoyance');
    const prof = getClairvoyanceProfile(effRank);
    ab.cooldownLeft = Math.max(
      getClairvoyanceCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    state.clairvoyance = { x: targetX, y: targetY, radius: prof.radius, turnsLeft: prof.duration };
    applyClairvoyanceToFov(state);
    noteSoundingByMind(state);
    pushLog(
      state,
      `Your mind peels back the stone around (${targetX},${targetY}) — radius ${prof.radius} revealed for ${prof.duration} turns.`,
      'mutation'
    );
    state.recentPopups.push({ x: targetX, y: targetY, text: 'SCRIED', color: '#c084fc' });
    return finishAbility();
  }

  if (abilityId === 'mental_mirror') {
    const effRank = getEffectiveMutationRank(state.player, 'mental_mirror');
    const prof = getMentalMirrorProfile(effRank);
    state.player.mentalMirrorTurns = prof.duration;
    ab.cooldownLeft = Math.max(
      getMentalMirrorCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    pushLog(
      state,
      `You polish your psychic shell into a Mental Mirror for ${prof.duration} turns (+${prof.activeMA} bonus MA, reflects hostile psionics).`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'MIRROR UP', color: '#e879f9' });
    return finishAbility();
  }

  if (abilityId === 'force_wall') {
    const effRank = getEffectiveMutationRank(state.player, 'force_wall');
    const prof = getForceWallProfile(effRank);
    const dx = targetX - state.player.x;
    const dy = targetY - state.player.y;
    const perpX = Math.abs(dx) >= Math.abs(dy) ? 0 : 1;
    const perpY = Math.abs(dx) >= Math.abs(dy) ? 1 : 0;
    const half = Math.floor(prof.length / 2);
    let placed = 0;
    for (let offset = -half; offset <= half; offset++) {
      const wx = targetX + perpX * offset;
      const wy = targetY + perpY * offset;
      if (!inBounds(wx, wy)) continue;
      const t = state.tiles[idxOf(wx, wy)];
      if (!isWalkableTile(t.kind) || (t.normalityTurns ?? 0) > 0 || getActorAt(state, wx, wy)) continue;
      t.forceWallTurns = Math.max(t.forceWallTurns ?? 0, prof.duration);
      placed++;
    }
    if (placed === 0) {
      pushLog(state, 'No clear tiles to anchor a Force Wall there.', 'info');
      return state;
    }
    ab.cooldownLeft = Math.max(
      getForceWallCooldownFloor(prof.duration),
      applyWillpowerCooldown(state.player, prof.cooldown)
    );
    pushLog(
      state,
      `A shimmering ${placed}-tile Force Wall snaps across the passage for ${prof.duration} turns.`,
      'mutation'
    );
    state.recentPopups.push({ x: targetX, y: targetY, text: 'FORCE WALL', color: '#22d3ee' });
    return finishAbility();
  }

  if (abilityId === 'precognition') {
    return performStartPrecognition(prev);
  }

  if (abilityId === 'burgeoning') {
    const rank = getEffectiveMutationRank(state.player, 'burgeoning');
    const count = Math.min(4, 2 + Math.floor(rank / 3));
    const floraTpl = ENEMY_TEMPLATES.find((t) => t.name === 'Spore Puffer') ?? ENEMY_TEMPLATES[0];
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown ?? 24);
    let spawned = 0;
    const offsets = [
      [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1],
    ];
    for (const [dx, dy] of offsets) {
      if (spawned >= count) break;
      const fx = targetX + dx;
      const fy = targetY + dy;
      if (!inBounds(fx, fy)) continue;
      if (!isWalkableTile(state.tiles[idxOf(fx, fy)].kind) || getActorAt(state, fx, fy)) continue;
      const flora = buildTemplateEnemy(state, floraTpl, fx, fy, 0);
      flora.isTemporalClone = true;
      flora.temporalTurnsLeft = 18;
      flora.faction = 'hive';
      flora.aiState = 'hunting';
      state.enemies.push(flora);
      spawned++;
    }
    pushLog(state, `Volatile flora erupts around (${targetX}, ${targetY}) (${spawned} spawned)!`, 'mutation');
    state.recentPopups.push({ x: targetX, y: targetY, text: 'BURGEONING', color: '#4ade80' });
    return finishAbility();
  }

  const targetEnemy = state.enemies.find((e) => e.x === targetX && e.y === targetY);
  if (!targetEnemy) {
    pushLog(state, 'No creature stands on that tile.', 'info');
    return state;
  }

  if (abilityId === 'kinetic_lash') {
    if (targetEnemy.isFollower || (targetEnemy.isMerchant && !isHostileToPlayer(state, targetEnemy))) {
      pushLog(state, `You cannot bring yourself to hurl ${targetEnemy.name}.`, 'info');
      return state;
    }
    const rank = getEffectiveMutationRank(state.player, 'kinetic_lash');
    const sx = Math.sign(targetEnemy.x - state.player.x);
    const sy = Math.sign(targetEnemy.y - state.player.y);
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown);
    const brace = rollStrengthKnockbackResist(targetEnemy, state.player, () => nextRand(state), 1);
    const maxSteps = brace.resisted ? 1 : 3;
    let moved = 0;
    let slammed = false;
    for (let step = 0; step < maxSteps; step++) {
      const nx = targetEnemy.x + sx;
      const ny = targetEnemy.y + sy;
      if (
        !inBounds(nx, ny) ||
        !isZoneTileWalkable(state.tiles[idxOf(nx, ny)]) ||
        getActorAt(state, nx, ny)
      ) {
        slammed = true;
        break;
      }
      targetEnemy.x = nx;
      targetEnemy.y = ny;
      moved++;
    }
    if (slammed) {
      const dmg = randInt(state, 1, 4) + randInt(state, 1, 4) + rank;
      targetEnemy.hp -= dmg;
      targetEnemy.hitFlash = 1;
      targetEnemy.stunTurns = Math.max(targetEnemy.stunTurns ?? 0, 1);
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: `-${dmg} SLAM`, color: '#e879f9' });
      pushLog(state, `A kinetic lash hurls the ${targetEnemy.name} ${moved} tile${moved === 1 ? '' : 's'} into an obstacle for ${dmg} damage (stunned)!`, 'mutation');
      if (targetEnemy.hp <= 0) handleEnemyDeath(state, targetEnemy);
    } else {
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'HURLED', color: '#e879f9' });
      pushLog(state, `A kinetic lash flings the ${targetEnemy.name} ${moved} tiles away!`, 'mutation');
    }
    return finishAbility();
  }

  if (abilityId === 'light_manipulation') {
    const shot = checkShot(state, state.player, targetX, targetY, 'beam');
    if (shot.verdict === 'wall' || shot.verdict === 'friend') {
      pushLog(state, `No clear line for the beam: ${shot.what} is in the way.`, 'info');
      return state;
    }
    const struck = shot.blocker ?? targetEnemy;
    if (shot.blocker) pushLog(state, `The ${struck.name} stands in the beam's path.`, 'info');
    if (!struck.isFollower && !struck.isDormantBody && !isHostileToPlayer(state, struck)) registerAssault(state, struck);
    struck.struck = true;
    fireLaseBeam(state, state.player, struck);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (abilityId === 'sunder_mind') {
    if (targetEnemy.isFollower || targetEnemy.isDormantBody) {
      pushLog(state, `You will not sunder ${targetEnemy.name}'s mind.`, 'info');
      return state;
    }
    if (targetEnemy.aiRole === 'turret') {
      pushLog(state, `There is no mind inside the ${targetEnemy.name} to sunder.`, 'info');
      return state;
    }
    const baseRank = getBaseMutationRank(state.player, 'sunder_mind');
    const effRank = getEffectiveMutationRank(state.player, 'sunder_mind');
    const prof = getSunderMindProfile(effRank);
    const wasHostile = isHostileToPlayer(state, targetEnemy);
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getSunderMindCooldown(baseRank));
    const check = resolveMentalContest(state.player, targetEnemy, () => nextRand(state), {
      bonus: Math.max(0, baseRank - 1),
      defenseBonus: Math.floor(Math.max(0, (targetEnemy.level ?? 1) - 1) / 2),
    });
    if (!check.success) {
      pushLog(
        state,
        `${targetEnemy.name}'s mental armor shrugs off your Sunder Mind (${check.attackScore} vs MA ${check.defenseMA})!`,
        'info'
      );
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'MA RESIST', color: '#c084fc' });
      return finishAbility();
    }
    let dmg = prof.dmgBonus;
    for (let d = 0; d < prof.diceCount; d++) dmg += randInt(state, 1, prof.diceSides);
    targetEnemy.hp -= dmg;
    targetEnemy.hitFlash = 1;
    targetEnemy.maPenalty = Math.max(targetEnemy.maPenalty ?? 0, prof.maShred);
    targetEnemy.maPenaltyTurns = Math.max(targetEnemy.maPenaltyTurns ?? 0, prof.shredTurns);
    state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: `-${dmg} SUNDER`, color: '#e879f9' });
    pushLog(
      state,
      `You drive a psychic lance through ${targetEnemy.name}'s mind (${check.attackScore} vs MA ${check.defenseMA}) for ${dmg} damage (-${prof.maShred} MA for ${prof.shredTurns}t)!`,
      'mutation'
    );
    finalizePlayerOffensiveHit(state, targetEnemy, wasHostile);
    return finishAbility();
  }

  if (abilityId === 'beguiling') {
    if (
      targetEnemy.isFollower ||
      targetEnemy.isMerchant ||
      targetEnemy.isBoss ||
      isChromePyramid(targetEnemy) ||
      targetEnemy.isDormantBody ||
      isArcActor(targetEnemy)
    ) {
      pushLog(state, `You cannot beguile ${targetEnemy.name}.`, 'info');
      return state;
    }
    if (targetEnemy.animated?.rooted) {
      pushLog(state, `The ${targetEnemy.name} has a mind now, but no feet to follow you with.`, 'info');
      return state;
    }
    const baseRank = Math.max(1, state.player.mutationRanks?.beguiling ?? 1);
    const check = resolveMentalContest(state.player, targetEnemy, () => nextRand(state), {
      bonus: Math.max(0, baseRank - 1) + ((state.player.tempBeguileTurns ?? 0) > 0 ? GLAZE_BEGUILE_BONUS : 0),
      defenseBonus: Math.floor(Math.max(0, (targetEnemy.level ?? 1) - 1) / 2),
    });
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getBeguilingCooldown(baseRank));
    if (!check.success) {
      pushLog(
        state,
        `${targetEnemy.name}'s mental armor repels your beguiling (${check.attackScore} vs MA ${check.defenseMA})!`,
        'info'
      );
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'MA RESIST', color: '#c084fc' });
      return finishAbility();
    }
    const { followerCap, bonusHp } = getBeguilingProfile(getEffectiveMutationRank(state.player, 'beguiling'));
    // Only thralls count against the cap. Hired, recruited and summoned followers are untouched.
    const thralls = state.enemies
      .filter((e) => e.isFollower && e.beguiled)
      .sort((a, b) => a.beguiled!.sinceTurn - b.beguiled!.sinceTurn);
    for (const old of thralls.slice(0, Math.max(0, thralls.length - followerCap + 1))) releaseThrall(state, old);
    noteQuarrySpared(state, targetEnemy);
    targetEnemy.beguiled = { fromFaction: targetEnemy.faction, sinceTurn: state.turn, bonusHp };
    targetEnemy.isFollower = true;
    targetEnemy.faction = 'player';
    targetEnemy.maxHp += bonusHp;
    targetEnemy.hp += bonusHp;
    targetEnemy.aiState = 'idle';
    targetEnemy.lastSeenPlayer = null;
    if (state.lockedTargetId === targetEnemy.id) state.lockedTargetId = null;
    const held = state.enemies.filter((e) => e.isFollower && e.beguiled).length;
    pushLog(
      state,
      `Your ego overwhelms the ${targetEnemy.name} (${check.attackScore} vs MA ${check.defenseMA})—it now fights at your side, +${bonusHp} HP (thralls ${held}/${followerCap})! Press ' to see to its gear.`,
      'mutation'
    );
    state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'BEGUILED', color: '#38bdf8' });
    return finishAbility();
  }

  if (abilityId === 'domination') {
    if (state.domination) {
      pushLog(state, 'Your consciousness is already projected into a host.', 'info');
      return state;
    }
    if (targetEnemy.isFollower || targetEnemy.isBoss || targetEnemy.isDormantBody || isArcActor(targetEnemy)) {
      pushLog(state, `You cannot dominate ${targetEnemy.name}.`, 'info');
      return state;
    }
    if (targetEnemy.animated?.rooted) {
      pushLog(state, `The ${targetEnemy.name} is rooted where it stands: there would be nowhere to take it.`, 'info');
      return state;
    }
    if (targetEnemy.aiRole === 'turret') {
      pushLog(state, `There is no mind inside the ${targetEnemy.name} to push out.`, 'info');
      return state;
    }
    const baseRank = Math.max(1, state.player.mutationRanks?.domination ?? 1);
    const effRank = getEffectiveMutationRank(state.player, 'domination');
    const check = resolveMentalContest(state.player, targetEnemy, () => nextRand(state), {
      bonus: Math.max(0, baseRank - 1),
      defenseBonus: Math.floor(Math.max(0, (targetEnemy.level ?? 1) - 1) / 2) + (targetEnemy.isMerchant ? MERCHANT_DOM_MA_BONUS : 0),
    });
    ab.cooldownLeft = applyWillpowerCooldown(state.player, getDominationCooldown(baseRank));
    if (!check.success) {
      pushLog(
        state,
        `${targetEnemy.name}'s mental armor repels your Domination (${check.attackScore} vs MA ${check.defenseMA})!`,
        'info'
      );
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'MA RESIST', color: '#c084fc' });
      return finishAbility();
    }
    const origId = state.player.id;
    const duration = getDominationDuration(effRank);
    state.domination = {
      originalBodyId: origId,
      turnsLeft: duration,
      bodyHpStart: state.player.hp,
      hostXpStart: targetEnemy.xp ?? 0,
    };
    const { nextPlayer, nextEnemies } = swapActorBodies(state.player, targetEnemy, state.enemies, true);
    state.player = detachNestedRefs(nextPlayer);
    state.enemies = nextEnemies;
    // A new mind at the wheel: what had the host reeling does not hold it.
    state.player.stunTurns = 0;
    state.player.freezeTurns = 0;
    // The host starts level; finishAbility() then charges it for the turn the swap took.
    state.player.energy = 100;
    state.lockedTargetId = null;
    computeFov(
      state.tiles,
      state.player.x,
      state.player.y,
      getStateFovRadius(state),
      state.visible,
      state.explored
    );
    pushLog(
      state,
      `Your mind pierces ${targetEnemy.name}'s mental armor (${check.attackScore} vs MA ${check.defenseMA}) — dominating host for ${duration} turns!`,
      'mutation'
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'DOMINATED', color: '#e879f9' });
    return finishAbility();
  }

  if (abilityId === 'teleport_other') {
    if (!targetEnemy || targetEnemy.isBoss) {
      pushLog(state, 'There is no valid target to displace.', 'info');
      return state;
    }
    const baseRank = getBaseMutationRank(state.player, 'teleport_other');
    const check = resolveMentalContest(state.player, targetEnemy, () => nextRand(state), {
      bonus: Math.max(0, baseRank - 1),
    });
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown ?? 18);
    if (!check.success) {
      pushLog(state, `${targetEnemy.name} resists Teleport Other (${check.attackScore} vs MA ${check.defenseMA})!`, 'info');
      return finishAbility();
    }
    const ground = Array.from(getTicGround(state, targetEnemy) ?? []).filter((i) => {
      const gx = i % MAP_W;
      const gy = Math.floor(i / MAP_W);
      return !(gx === targetEnemy.x && gy === targetEnemy.y) && !getActorAt(state, gx, gy);
    });
    if (ground.length === 0) {
      pushLog(state, 'Nowhere to send them!', 'info');
      return state;
    }
    const pick = ground[Math.floor(nextRand(state) * ground.length)];
    targetEnemy.x = pick % MAP_W;
    targetEnemy.y = Math.floor(pick / MAP_W);
    targetEnemy.stunTurns = Math.max(targetEnemy.stunTurns ?? 0, 2);
    pushLog(state, `You fold space and hurl ${targetEnemy.name} across the room!`, 'mutation');
    state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'WARPED', color: '#38bdf8' });
    return finishAbility();
  }

  if (abilityId === 'metamorphosis') {
    if (!targetEnemy || targetEnemy.isBoss || targetEnemy.isDormantBody) {
      pushLog(state, 'You cannot copy that form.', 'info');
      return state;
    }
    if (state.player.metamorphosis) {
      pushLog(state, 'You are already wearing a morphed form.', 'info');
      return state;
    }
    ab.cooldownLeft = applyWillpowerCooldown(state.player, def.cooldown ?? 40);
    const p = state.player;
    p.metamorphosis = {
      originalName: p.name,
      originalGlyph: p.glyph,
      originalColor: p.color,
      originalSpriteSlug: p.spriteSlug,
      originalStr: p.attrs.str,
      originalAgi: p.attrs.agi,
      originalTou: p.attrs.tou,
      originalBaseAV: p.baseAV,
      originalBaseDV: p.baseDV,
      originalQuickness: p.quickness,
      originalNaturalWeapon: { ...p.naturalWeapon },
      originalBodyParts: p.bodyParts.map((bp) => ({ ...bp })),
      formName: targetEnemy.name,
    };
    p.name = targetEnemy.name;
    p.glyph = targetEnemy.glyph;
    p.color = targetEnemy.color;
    p.spriteSlug = targetEnemy.spriteSlug;
    p.attrs = {
      ...p.attrs,
      str: targetEnemy.attrs.str,
      agi: targetEnemy.attrs.agi,
      tou: targetEnemy.attrs.tou,
    };
    p.baseAV = targetEnemy.baseAV;
    p.baseDV = targetEnemy.baseDV;
    p.quickness = targetEnemy.quickness;
    p.naturalWeapon = { ...targetEnemy.naturalWeapon };
    p.bodyParts = targetEnemy.bodyParts.map((bp) => ({ ...bp, equipped: null }));
    pushLog(state, `Your flesh reshapes into ${targetEnemy.name}!`, 'mutation');
    state.recentPopups.push({ x: p.x, y: p.y, text: 'MORPHED', color: '#e879f9' });
    return finishAbility();
  }

  return prev;
}
