/**
 * Caverns of Tob engine: using and wearing items.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isPluralLimbLabel } from '../tobAnatomy';
import { POWER_CELL_DEFS, formatTinkerTierGate } from '../tobArtifacts';
import { getItemDisplayLabel, sanitizeItemNote } from '../tobItemMeta';
import { CAPACITOR_RECHARGE_AMOUNT, CENSER_RADIUS, PITON_AV_BONUS, PITON_TURNS, SONGBIRD_NOISE_RADIUS } from '../tobHoard';
import { makeNoise } from './stealth';
import { cureActorCondition } from './body';
import { syncActorDynamicAnatomy } from '../tobBuilds';
import { buildCloningDraughtActor, cloneItemDeep, isActorUnderNormality, pickPolygelTarget } from '../tobChrono';
import { BOUND_LINE, MASK_LINE } from '../tobFugitive';
import { buildHologramDecoyActor } from '../tobGadgets';
import { GOLEM_RIVETED, isGolemActor } from '../tobGolem';
import { LIQUID_DEFS, VESSEL_DEFS, isVesselItem } from '../tobLiquids';
import type { MutationDef, MutationId, TobActor, TobGameState, TobItem } from './model';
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
  pickOne,
  pushLog,
  recordChronicleMilestone,
} from './core';
import { MUTATION_DEFS, TINKER_RECIPES, hasSkill } from './defs';
import {
  computeFov,
  getActorEffectiveEgo,
  getActorEffectiveInt,
  getBrainBrineBacklashChance,
  getHazardAvoidanceChance,
  getKnownTinkerRecipes,
  getStateFovRadius,
  hasCybernetic,
  hasLearnedTinkerRecipe,
  rollToughnessSave,
  rollWillpowerSave,
  scanIntPassiveDetection,
} from './stats';
import { getPsychicGlimmer } from './chargen';
import { revealHistoricSiteForSultan } from './sultans';
import { checkQuestProgress } from './quests';
import { isEvicted } from './act3';
import { readLeaseMargin } from './sump';
import { clearBlastDead } from './combat';
import { detonateCatalogGrenade, detonateChronoGrenade } from './grenades';
import { resolveOriginalBodyDeath } from './domination';
import { performEatCorpse } from './corpses';
import { advanceScheduler } from './scheduler';
import { readRecipeLeaf } from './recipes';
import { HOLD_GUARD_TURNS, bracePilgrim } from './held';
import { performActivateRecoiler } from './travel';
import { performImprintRecoiler, performTriggerImprintedRecoiler } from './wildcards';
import { performDrinkVessel, replacePlayerItem } from './liquids';

/**
 * Transcribes any Sultan deed, historic site, or Act III lease margin carried inside `item` into the journal.
 * Shared between reading a codex (`performUseOrEquipItem`) and handing an unread codex to Relic-Assayer Thal,
 * so archiving a volume never strands Sultan clues. Returns true if new lore/progress was recorded.
 */
export function transcribeCodexKnowledge(state: TobGameState, item: TobItem): boolean {
  if (!item.bookRead) {
    state.codicesRead = (state.codicesRead ?? 0) + 1;
    if (typeof item.sultanIdx === 'number' && state.sultans?.[item.sultanIdx]) {
      const k0 = `sultan-${item.sultanIdx}-0`;
      const k1 = `sultan-${item.sultanIdx}-1`;
      const addKey = !state.discoveredLoreIds.includes(k0) ? k0 : !state.discoveredLoreIds.includes(k1) ? k1 : null;
      if (addKey) state.discoveredLoreIds = [...state.discoveredLoreIds, addKey];
      revealHistoricSiteForSultan(state, item.sultanIdx);
    }
    readLeaseMargin(state, item.sultanIdx);
    checkQuestProgress(state);
    return true;
  }
  const before = state.discoveredLoreIds.length;
  readLeaseMargin(state, item.sultanIdx);
  if (state.discoveredLoreIds.length > before) {
    checkQuestProgress(state);
    return true;
  }
  return false;
}

/**
 * Use a consumable or equip gear. When `targetPartId` is given and names an intact body part
 * whose slot matches the item, gear goes onto that exact limb (quick-swap from the limb tree);
 * otherwise the first free matching limb is used, falling back to the first matching limb.
 */
export function performUseOrEquipItem(prev: TobGameState, itemId: string, targetPartId?: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item) return prev;
  if (item.recoilerKind) return performActivateRecoiler(prev);
  if (item.reprogrammable) return item.imprintedZone ? performTriggerImprintedRecoiler(prev, itemId) : performImprintRecoiler(prev, itemId);
  if (item.corpse) return performEatCorpse(prev, itemId);
  if (isVesselItem(item)) return performDrinkVessel(prev, itemId);

  const state = cloneForMutation(prev);

  if (item.recipeLeaf) {
    readRecipeLeaf(state, item);
    return state;
  }
  if (item.exoticIngredient) {
    pushLog(state, `Raw, ${item.name} is only a waste of it. It wants a campfire, and someone who knows the dish.`, 'info');
    return state;
  }
  if (item.capacitorCharge) {
    const needsCharge = (it: TobItem) =>
      it.id !== item.id &&
      it.powerCell &&
      (it.cellCharge ?? 0) < POWER_CELL_DEFS[it.powerCell].maxCharge;
    const invHits = state.player.inventory.filter(needsCharge);
    const wornHits = state.player.bodyParts
      .filter((bp) => !bp.severed && bp.equipped && needsCharge(bp.equipped))
      .map((bp) => bp.equipped!);
    const target = [...invHits, ...wornHits].sort((a, b) => (a.cellCharge ?? 0) - (b.cellCharge ?? 0))[0];
    if (!target || !target.powerCell) {
      pushLog(state, 'Nothing you carry or wear holds a drained power cell.', 'info');
      return state;
    }
    const maxC = POWER_CELL_DEFS[target.powerCell].maxCharge;
    const nextC = Math.min(maxC, (target.cellCharge ?? 0) + (item.capacitorCharge || CAPACITOR_RECHARGE_AMOUNT));
    const gain = nextC - (target.cellCharge ?? 0);
    const patch = (it: TobItem) => (it.id === target.id ? { ...it, cellCharge: nextC } : it);
    state.player.inventory = state.player.inventory
      .filter((it) => it.id !== item.id)
      .map(patch);
    state.player.bodyParts = state.player.bodyParts.map((bp) =>
      bp.equipped?.id === target.id ? { ...bp, equipped: patch(bp.equipped) } : bp
    );
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${gain} CHARGE`, color: '#38bdf8' });
    pushLog(state, `Drained the ${item.name} into ${target.name} (+${gain} charge → ${nextC}/${maxC}).`, 'mutation');
    state.pendingAudio.push('pickup');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (item.kind === 'consumable') {
    if (item.dataDiskRecipeId) {
      const recipe = TINKER_RECIPES.find((r) => r.id === item.dataDiskRecipeId);
      if (!recipe) return state;
      if (hasLearnedTinkerRecipe(state.player, recipe.id)) {
        pushLog(
          state,
          `You already know the ${recipe.name} schematic. Keep the disk to barter.`,
          'info'
        );
        return state;
      }
      const effInt = getActorEffectiveInt(state.player);
      const gateMsg = formatTinkerTierGate(state.player.skills, effInt, recipe.tinkerTier);
      if (gateMsg) {
        pushLog(state, `Cannot decode Data Disk (${recipe.name}): ${gateMsg}.`, 'info');
        return state;
      }
      state.player.knownTinkerRecipes = [...getKnownTinkerRecipes(state.player), recipe.id];
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SCHEMATIC LEARNED!', color: '#38bdf8' });
      pushLog(
        state,
        `Uploaded Data Disk: ${recipe.name} (Tinker Tier ${recipe.tinkerTier}). Ready to fabricate in the Tinkering tab.`,
        'mutation'
      );
      state.pendingAudio.push('mutation');
      return state;
    }
    if (item.gadgetKind === 'portable_wall') {
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      let placed = 0;
      for (const [dx, dy] of dirs) {
        if (placed >= 3) break;
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (tx <= 0 || tx >= MAP_W - 1 || ty <= 0 || ty >= MAP_H - 1) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (t && t.kind === 'floor' && !getActorAt(state, tx, ty)) {
          t.kind = 'wall';
          (t as any).wallHp = 18;
          placed++;
        }
      }
      if (placed === 0) {
        pushLog(state, 'No open adjacent floor tiles to deploy Portable Wall.', 'info');
        return state;
      }
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WALL DEPLOYED!', color: '#cbd5e1' });
      pushLog(state, `Portable Wall expands with a hiss, sealing ${placed} adjacent tiles in solid stone.`, 'mutation');
      state.pendingAudio.push('pickup');
      return state;
    }
    if (item.gadgetKind === 'hologram_bracelet') {
      if (isActorUnderNormality(state.tiles[idxOf(state.player.x, state.player.y)], state.player)) {
        pushLog(state, 'Ontological normality scrambles the Hologram Bracelet projection!', 'info');
        return state;
      }
      const charge = item.cellCharge ?? 1;
      if (charge <= 0) {
        pushLog(state, 'Hologram Bracelet is drained! Socket a fresh Power Cell.', 'info');
        return state;
      }
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      let spot: { x: number; y: number } | null = null;
      for (const [dx, dy] of dirs) {
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (tx <= 0 || tx >= MAP_W - 1 || ty <= 0 || ty >= MAP_H - 1) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (t && isWalkableTile(t.kind) && !getActorAt(state, tx, ty)) {
          spot = { x: tx, y: ty };
          break;
        }
      }
      if (!spot) {
        pushLog(state, 'No open adjacent tile to project a Hologram Decoy.', 'info');
        return state;
      }
      const decoy = buildHologramDecoyActor(`holo_${state.nextId++}`, spot.x, spot.y);
      state.enemies.push(decoy as unknown as TobActor);
      state.player.inventory = state.player.inventory.map((it) =>
        it.id === item.id ? { ...it, cellCharge: Math.max(0, charge - 1) } : it
      );
      state.recentPopups.push({ x: spot.x, y: spot.y, text: 'HOLOGRAM!', color: '#38bdf8' });
      pushLog(state, `Your Hologram Bracelet projects a shimmering decoy (${Math.max(0, charge - 1)} charge left).`, 'mutation');
      state.pendingAudio.push('mutation');
      return state;
    }
    if (item.gadgetKind === 'force_bracelet') {
      if (isActorUnderNormality(state.tiles[idxOf(state.player.x, state.player.y)], state.player)) {
        pushLog(state, 'Ontological normality collapses the Force Bracelet field immediately!', 'info');
        return state;
      }
      const charge = item.cellCharge ?? 1;
      if (charge <= 0) {
        pushLog(state, 'Force Bracelet is drained! Socket a fresh Power Cell.', 'info');
        return state;
      }
      state.player.shadeTurns = Math.max(state.player.shadeTurns, 5);
      state.player.inventory = state.player.inventory.map((it) =>
        it.id === item.id ? { ...it, cellCharge: Math.max(0, charge - 1) } : it
      );
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'FORCEFIELD!', color: '#a855f7' });
      pushLog(state, `Force Bracelet hums to life — a personal phase-forcefield shields you for 5 turns (${Math.max(0, charge - 1)} charge left).`, 'mutation');
      state.pendingAudio.push('mutation');
      return state;
    }
    if (item.gadgetKind === 'phase_silt_censer') {
      let cleared = 0;
      for (let dy = -CENSER_RADIUS; dy <= CENSER_RADIUS; dy++) {
        for (let dx = -CENSER_RADIUS; dx <= CENSER_RADIUS; dx++) {
          const tx = state.player.x + dx;
          const ty = state.player.y + dy;
          if (!inBounds(tx, ty)) continue;
          const ti = idxOf(tx, ty);
          const t = state.tiles[ti];
          if ((t.gasTurns ?? 0) > 0 || (t.mistTurns ?? 0) > 0) {
            state.tiles[ti] = { ...t, gasTurns: 0, gasKind: undefined, gasDmg: undefined, mistTurns: 0 };
            cleared++;
          }
        }
      }
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'AIR CLEARED', color: '#99f6e4' });
      pushLog(
        state,
        cleared > 0
          ? `Phase-Silt Censer purges gas and rust mist across ${cleared} tile${cleared === 1 ? '' : 's'} (steam untouched).`
          : 'Phase-Silt Censer puffs dry mineral dust across clear air.',
        'info'
      );
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.gadgetKind === 'clockwork_songbird') {
      const charge = item.cellCharge ?? 0;
      if (charge <= 0) {
        pushLog(state, 'Clockwork Songbird is wound down! Socket a fresh Solar Cell.', 'info');
        return state;
      }
      state.player.inventory = state.player.inventory.map((it) =>
        it.id === item.id ? { ...it, cellCharge: Math.max(0, charge - 1) } : it
      );
      const roused = makeNoise(state, state.player.x, state.player.y, SONGBIRD_NOISE_RADIUS, true);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'CHIRP!', color: '#fde68a' });
      pushLog(
        state,
        `Clockwork Songbird lets out a piercing brass trill (radius ${SONGBIRD_NOISE_RADIUS}; ${roused} hostile${roused === 1 ? '' : 's'} stirred, ${charge - 1} charge left).`,
        'info'
      );
      state.pendingAudio.push('pickup');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.gadgetKind === 'silt_anchor_piton') {
      state.player.pitonAnchor = { x: state.player.x, y: state.player.y, untilTurn: state.turn + PITON_TURNS };
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'ANCHORED', color: '#cbd5e1' });
      pushLog(
        state,
        `You drive the Silt-Anchor Piton home (${PITON_TURNS} turns: +${PITON_AV_BONUS} AV, braced, teleport-immune; stepping off breaks it).`,
        'info'
      );
      state.pendingAudio.push('clang');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.gadgetKind === 'sounding_rod') {
      if (state.viewMode !== 'local') {
        pushLog(state, 'Brass Sounding Rod only pings underground strata or local ground.', 'info');
        return state;
      }
      const charge = item.cellCharge ?? 0;
      if (charge <= 0) {
        pushLog(state, 'Brass Sounding Rod is drained! Socket a fresh Chem Cell.', 'info');
        return state;
      }
      state.player.inventory = state.player.inventory.map((it) =>
        it.id === item.id ? { ...it, cellCharge: Math.max(0, charge - 1) } : it
      );
      let stairs = 0;
      let vaults = 0;
      let chests = 0;
      for (let i = 0; i < state.tiles.length; i++) {
        const t = state.tiles[i];
        if (t.kind === 'stairs_down' || t.kind === 'stairs_up') {
          state.explored[i] = 1;
          stairs++;
        } else if (t.kind === 'vault_door') {
          state.explored[i] = 1;
          vaults++;
        } else if (t.container && !t.container.opened) {
          state.explored[i] = 1;
          chests++;
        }
      }
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PING!', color: '#fbbf24' });
      pushLog(
        state,
        `Sounding Rod echoes back: ${stairs} stair${stairs === 1 ? '' : 's'}, ${vaults} vault${vaults === 1 ? '' : 's'}, ${chests} sealed container${chests === 1 ? '' : 's'} marked on this map (${charge - 1} charge left).`,
        'info'
      );
      state.pendingAudio.push('stairs');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.isSprayABrain) {
      pushLog(state, 'Spray-a-Brain needs aiming: use it from the pack, then pick a direction.', 'info');
      return state;
    }
    if (item.isEatersNectar) {
      state.player.attrs.str += 1;
      state.player.attrs.agi += 1;
      state.player.attrs.tou += 1;
      state.player.attrs.int += 1;
      state.player.attrs.wil += 1;
      state.player.attrs.ego += 1;
      state.player.maxHp += 12;
      state.player.hp = state.player.maxHp;
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+1 ALL STATS', color: '#fde047' });
      pushLog(
        state,
        "Golden Eater's Nectar floods your veins: +1 to all attributes, +12 Max HP, and full restoration!",
        'mutation'
      );
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.isBrainBrine) {
      state.player.attrs.int += 2;
      state.player.attrs.ego += 1;
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      // Draw only from real mental mutations (the old list named two that do not exist and crashed).
      const mentalPool: MutationId[] = (Object.values(MUTATION_DEFS) as MutationDef[])
        .filter((d) => d.category === 'mental' && !state.player.mutations.includes(d.id))
        .map((d) => d.id);
      let granted = '';
      if (state.player.genotype === 'mutant' && mentalPool.length > 0) {
        const gained = pickOne(state, mentalPool);
        state.player.mutations.push(gained);
        const mDef = MUTATION_DEFS[gained];
        if (mDef.active) {
          state.player.abilities.push({
            id: gained,
            cooldownLeft: 0,
            charges: mDef.maxCharges ?? 0,
            maxCharges: mDef.maxCharges ?? 0,
            rechargeCounter: 0,
          });
        }
        granted = ` Gained mental mutation: ${mDef.name}!`;
      }
      const backlashChance = getBrainBrineBacklashChance(state.player);
      if (nextRand(state) < backlashChance) {
        state.player.attrs.wil = Math.max(8, state.player.attrs.wil - 2);
        state.player.hp = Math.max(1, state.player.hp - 14);
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'BRAIN BURN!', color: '#f43f5e' });
        pushLog(
          state,
          `Brain Brine sears your cortex! (Failed WIL resist — +2 INT, +1 EGO, -2 WIL, -14 HP).${granted}`,
          'damage'
        );
      } else {
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+2 INT +1 EGO', color: '#c084fc' });
        pushLog(
          state,
          `Brain Brine crystallizes your thoughts! (+2 INT, +1 EGO).${granted}`,
          'mutation'
        );
      }
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.isBook) {
      const title = item.bookTitle || item.name;
      const excerpt = item.bookExcerpt || item.loreText || item.description;
      pushLog(state, `[${title}] — ${excerpt}`, 'system');
      if (!item.bookRead) {
        state.player.inventory = state.player.inventory.map((it) =>
          it.id === item.id ? { ...it, bookRead: true } : it
        );
        state.player.xp += 30;
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+30 XP CODEX', color: '#fde047' });
        transcribeCodexKnowledge(state, item);
        recordChronicleMilestone(
          state,
          'lore',
          `Read ${title}`,
          excerpt,
          `book:${item.name}`
        );
        state.pendingAudio.push('mutation');
      } else {
        if (!transcribeCodexKnowledge(state, item)) {
          pushLog(state, '(Already studied—Relic-Assayer Thal still pays a paper fee for it.)', 'info');
        }
      }
      return state;
    }
    if (item.isCloningDraught) {
      const adjTarget = state.enemies.find(
        (e) => !e.isTemporalClone && e.hp > 0 && Math.max(Math.abs(e.x - state.player.x), Math.abs(e.y - state.player.y)) <= 1
      );
      const sourceActor = adjTarget ?? state.player;
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      let spot: { x: number; y: number } | null = null;
      for (const [dx, dy] of dirs) {
        const sx = sourceActor.x + dx;
        const sy = sourceActor.y + dy;
        if (inBounds(sx, sy) && isWalkableTile(state.tiles[idxOf(sx, sy)].kind) && !getActorAt(state, sx, sy)) {
          spot = { x: sx, y: sy };
          break;
        }
      }
      if (!spot) {
        pushLog(state, 'No adjacent open tile for the Cloning Draught to coalesce.', 'info');
        return state;
      }
      const cloned = buildCloningDraughtActor(sourceActor, spot.x, spot.y, () => state.nextId++);
      state.enemies.push(cloned);
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.recentPopups.push({ x: spot.x, y: spot.y, text: 'CLONED!', color: '#f472b6' });
      pushLog(
        state,
        `Pink bio-foam surges and hardens into ${cloned.name}!`,
        'mutation'
      );
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.isMetamorphicPolygel) {
      const targetItem = pickPolygelTarget(state.player, item.id);
      if (!targetItem) {
        pushLog(state, 'You have no eligible item or relic to replicate with Metamorphic Polygel.', 'info');
        return state;
      }
      const dup = cloneItemDeep(targetItem, () => state.nextId++);
      state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
      state.player.inventory.push(dup);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'DUPLICATED!', color: '#38bdf8' });
      pushLog(
        state,
        `Metamorphic Polygel flows over ${targetItem.name} and hardens into an exact replica!`,
        'loot'
      );
      state.pendingAudio.push('mutation');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (item.exoticPhial && !item.vesselKind) {
      // Legacy consumable phial (pre-13.2 save): it becomes a real Glass Phial vessel in place.
      const phial: TobItem = {
        ...item,
        kind: 'waterskin',
        vesselKind: 'glass_phial',
        liquidKind: item.exoticPhial,
        liquidDrams: 2,
        liquidCapacity: VESSEL_DEFS.glass_phial.capacity,
      };
      replacePlayerItem(state, phial);
      const label = LIQUID_DEFS[item.exoticPhial]?.label ?? item.exoticPhial;
      pushLog(state, `You check the seal on ${item.name}: 2 drams of ${label}, ready to pour, splash or throw from your pack.`, 'mutation');
      return state;
    }
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    if (item.consumableEffect) {
      applyCatalogConsumable(state, item);
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    const medPort = hasCybernetic(state.player, 'intravenous_med_port');
    const allergic = Boolean(state.player.defects?.includes('tonic_allergy'));
    const medHeal = (base: number) => {
      const strong = hasSkill(state.player, 'ph_strong_medicine') ? Math.ceil(base * 1.5) : base;
      const full = medPort ? Math.ceil(strong * 1.5) : strong;
      const vowAdj = state.player.vow === 'flesh' ? Math.ceil(full / 2) : full;
      return allergic ? Math.max(1, Math.floor(vowAdj / 2)) : vowAdj;
    };
    const medDur = (base: number) => (medPort ? base + 2 : base);
    if (item.tonicKind === 'salve') {
      const before = state.player.hp;
      const dur = medDur(4);
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + medHeal(item.healHp ?? 8));
      state.player.salveTurns = Math.max(state.player.salveTurns, dur);
      if (allergic) {
        state.player.poisonTurns += 3;
        pushLog(state, 'Your Tonic Allergy flares—the salve sickens your blood (+3 poison)!', 'damage');
      }
      pushLog(state, `You inject Salve (+${state.player.hp - before} HP, +${state.player.vow === 'flesh' ? 2 : 3} HP/turn for ${dur} turns${medPort ? ' via Med-Port' : ''}).`, 'mutation');
      state.pendingAudio.push('drink');
    } else if (item.tonicKind === 'ubernostrum') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + medHeal(item.healHp ?? 10));
      state.player.bleedTurns = 0;
      if (allergic) {
        state.player.poisonTurns += 3;
        pushLog(state, 'Your Tonic Allergy flares—the injector sickens your blood (+3 poison)!', 'damage');
      }
      const severed = state.player.bodyParts.find((bp) => bp.severed);
      if (severed) {
        severed.severed = false;
        severed.regrowTurns = 0;
        pushLog(state, `Ubernostrum surges through you—your severed ${severed.label} ${isPluralLimbLabel(severed.label) ? 'regrow' : 'regrows'} instantly!`, 'mutation');
      } else {
        pushLog(state, `You inject Ubernostrum (+${state.player.hp - before} HP, bleeding stopped${medPort ? ', Med-Port boosted' : ''}).`, 'mutation');
      }
      state.pendingAudio.push('mutation');
    } else if (item.tonicKind === 'cure') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + medHeal(item.healHp ?? 6));
      cureActorCondition(state, state.player, 'all');
      state.player.poisonTurns = allergic ? 3 : 0;
      if (allergic) {
        pushLog(state, 'Your Tonic Allergy flares—the draught purges the rot but leaves you poisoned (+3)!', 'damage');
      }
      pushLog(state, `You drink the Corpus Draught (+${state.player.hp - before} HP). All diseases and venoms are purged!`, 'mutation');
      state.pendingAudio.push('drink');
    } else if (item.grenadeKind) {
      const hostiles = state.enemies
        .filter((e) => !e.isFollower && isHostileToPlayer(state, e) && state.visible[idxOf(e.x, e.y)] === 1)
        .sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y));
      const target = hostiles[0];
      const cx = target ? target.x : state.player.x;
      const cy = target ? target.y : state.player.y;
      const kind = item.grenadeKind;
      pushLog(state, `You hurl ${item.name} at (${cx},${cy})!`, 'crit');
      state.pendingAudio.push('mutation');
      if (kind === 'normality' || kind === 'vortex' || kind === 'emp') {
        detonateChronoGrenade(state, kind, cx, cy);
        state.player.energy -= 100;
        advanceScheduler(state);
        return state;
      }
      if (kind === 'flare' || kind === 'concussion' || kind === 'brine') {
        detonateCatalogGrenade(state, kind, cx, cy);
        state.player.energy -= 100;
        advanceScheduler(state);
        return state;
      }

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = cx + dx;
          const ty = cy + dy;
          if (!inBounds(tx, ty)) continue;
          const tile = state.tiles[idxOf(tx, ty)];
          if (tile.kind === 'wall' || tile.kind === 'pillar') continue;
          if (kind === 'thermal') {
            tile.fireTurns = Math.max(tile.fireTurns ?? 0, 5);
            tile.fireBy = undefined;
          } else if (kind === 'freeze') {
            tile.fireTurns = 0;
          } else if (kind === 'acid') {
            tile.liquid = { kind: 'acid', drams: 4 };
          }
        }
      }

      const blastActors: TobActor[] = [state.player, ...state.enemies];
      for (const a of blastActors) {
        if (Math.abs(a.x - cx) <= 1 && Math.abs(a.y - cy) <= 1) {
          const evaded = nextRand(state) < getHazardAvoidanceChance(a);
          const mult = evaded ? 0.5 : 1;
          if (kind === 'thermal') {
            const dmg = Math.max(1, Math.round(10 * mult));
            a.temp = (a.temp ?? 25) + (evaded ? 40 : 85);
            if (!evaded) a.burnTurns = Math.max(a.burnTurns ?? 0, 3);
            a.hp -= dmg;
            state.recentPopups.push({ x: a.x, y: a.y, text: evaded ? `-${dmg} EVADE` : `-${dmg} FIRE`, color: '#fb923c' });
          } else if (kind === 'freeze') {
            const dmg = Math.max(1, Math.round(6 * mult));
            a.temp = (a.temp ?? 25) - (evaded ? 35 : 75);
            if (!evaded) a.freezeTurns = Math.max(a.freezeTurns ?? 0, 3);
            a.burnTurns = 0;
            a.hp -= dmg;
            state.recentPopups.push({ x: a.x, y: a.y, text: evaded ? `-${dmg} EVADE` : 'FROZEN', color: '#67e8f9' });
          } else if (kind === 'acid') {
            const dmg = Math.max(1, Math.round(8 * mult));
            a.hp -= dmg;
            state.recentPopups.push({ x: a.x, y: a.y, text: evaded ? `-${dmg} EVADE` : `-${dmg} ACID`, color: '#a3e635' });
          }
        }
      }
      resolveOriginalBodyDeath(state);
      clearBlastDead(state);
    } else if (item.tonicKind === 'shade') {
      const sDur = medDur(6);
      state.player.shadeTurns = Math.max(state.player.shadeTurns, sDur);
      pushLog(state, `You inject Shade Oil—your silhouette blurs out of phase (+10 DV for ${sDur} turns${medPort ? ' via Med-Port' : ''})!`, 'mutation');
      state.pendingAudio.push('mutation');
    } else if (item.ingredientKind === 'witchwood') {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + medHeal(item.healHp ?? 14));
      const wilSave = rollWillpowerSave(state.player, 12, () => nextRand(state));
      if (!wilSave.success) {
        state.player.stunTurns = Math.max(state.player.stunTurns ?? 0, 2);
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WITCHWOOD DAZE', color: '#c084fc' });
        pushLog(
          state,
          `You chew ${item.name} (+${state.player.hp - before} HP), but the bitter sap clouds your mind (WIL fail: 2t stun)!`,
          'damage'
        );
      } else {
        pushLog(
          state,
          `You chew ${item.name} (+${state.player.hp - before} HP) and steady your mind against its stupor.`,
          'mutation'
        );
      }
      state.player.lastAteTurn = state.turn;
      state.player.hungerState = undefined;
      state.pendingAudio.push('drink');
    } else if (item.healHp) {
      const before = state.player.hp;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + item.healHp);
      state.player.lastAteTurn = state.turn;
      state.player.hungerState = undefined;
      pushLog(state, `You consume ${item.name} (+${state.player.hp - before} HP).`, 'mutation');
      state.pendingAudio.push('drink');
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (item.slot) {
    if (isGolemActor(state.player)) {
      pushLog(state, GOLEM_RIVETED, 'info');
      return state;
    }
    const intactMatching = state.player.bodyParts.filter(
      (bp) => bp.slot === item.slot && !bp.severed
    );
    if (intactMatching.length === 0) {
      pushLog(state, `You have no intact ${item.slot} to equip ${item.name}!`, 'damage');
      return state;
    }
    if (item.slot === 'floating' && intactMatching.every((bp) => bp.equipped?.bound)) {
      pushLog(state, `There is no room beside you for ${item.name}. ${BOUND_LINE}`, 'info');
      return state;
    }
    const targetPart =
      (targetPartId ? intactMatching.find((bp) => bp.id === targetPartId) : undefined) ??
      intactMatching.find((bp) => !bp.equipped) ??
      intactMatching[0];
    if (targetPart.equipped?.isFungus) {
      pushLog(state, `Fungal growth blocks your ${targetPart.label}; only a cure can strip it.`, 'info');
      return state;
    }
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    if (targetPart.equipped) {
      state.player.inventory.push(targetPart.equipped);
    }
    targetPart.equipped = item;
    if (item.disguiseFaction === 'robots' && isEvicted(state)) pushLog(state, MASK_LINE, 'info');
    const syncRes = syncActorDynamicAnatomy(state.player);
    pushLog(state, `Equipped ${item.name} on ${targetPart.label}.`, 'system');
    if (syncRes.addedLabels.length > 0) {
      pushLog(state, `Dynamic anatomy online: +${syncRes.addedLabels.join(', ')}!`, 'mutation');
    }
    if (syncRes.returnedItems.length > 0) {
      pushLog(
        state,
        `Retracted limbs returned to pack: ${syncRes.returnedItems.map((it) => it.name).join(', ')}.`,
        'info'
      );
    }
    if (item.egoBonus) {
      const effEgo = getActorEffectiveEgo(state.player);
      const glim = getPsychicGlimmer(state.player);
      pushLog(
        state,
        `Your psyche swells (+${item.egoBonus} EGO → ${effEgo}${glim > 0 ? '; Glimmer ' + glim : ''}).`,
        'mutation'
      );
    }
    const statNotes: string[] = [];
    if (item.maBonus) statNotes.push('MA ' + (item.maBonus > 0 ? '+' : '') + item.maBonus);
    if (item.intBonus) statNotes.push('INT ' + (item.intBonus > 0 ? '+' : '') + item.intBonus);
    if (item.wilBonus) statNotes.push('WIL ' + (item.wilBonus > 0 ? '+' : '') + item.wilBonus);
    if (item.touBonus) statNotes.push('TOU ' + (item.touBonus > 0 ? '+' : '') + item.touBonus);
    if (item.agiBonus) statNotes.push('AGI ' + (item.agiBonus > 0 ? '+' : '') + item.agiBonus);
    if (item.strBonus) statNotes.push('STR ' + (item.strBonus > 0 ? '+' : '') + item.strBonus);
    if (item.fovBonus) statNotes.push('FOV +' + item.fovBonus);
    if (item.respirator) statNotes.push('Respirator');
    if (item.thermalResist) statNotes.push('Insulated');
    if (statNotes.length > 0) {
      pushLog(state, 'Worn gear online: ' + statNotes.join(', ') + '.', 'info');
    }
    state.pendingAudio.push('pickup');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  return prev;
}

export function performUnequipPart(prev: TobGameState, partId: string): TobGameState {
  if (prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  const part = state.player.bodyParts.find((bp) => bp.id === partId);
  if (!part || !part.equipped) return prev;
  const removed = part.equipped;
  if (isGolemActor(state.player)) {
    pushLog(state, GOLEM_RIVETED, 'info');
    return state;
  }
  if (removed.bound) {
    pushLog(state, BOUND_LINE, 'info');
    return state;
  }
  if (removed.isFungus) {
    pushLog(state, 'The fungal growth is rooted in your flesh; only a cure can strip it.', 'info');
    return state;
  }
  part.equipped = null;
  state.player.inventory.push(removed);
  const syncRes = syncActorDynamicAnatomy(state.player);
  pushLog(state, `Unequipped ${removed.name} from ${part.label}.`, 'info');
  if (syncRes.removedLabels.length > 0) {
    pushLog(state, `Retracted ${syncRes.removedLabels.join(', ')}.`, 'info');
  }
  if (syncRes.returnedItems.length > 0) {
    pushLog(
      state,
      `Returned held gear to inventory: ${syncRes.returnedItems.map((it) => it.name).join(', ')}.`,
      'info'
    );
  }
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

function applyCatalogConsumable(state: TobGameState, item: TobItem): void {
  const p = state.player;
  const eff = item.consumableEffect;
  if (!eff) return;
  const medBoost = hasCybernetic(p, 'intravenous_med_port');
  const strong = hasSkill(p, 'ph_strong_medicine') ? 1.5 : 1;
  const boostHeal = (n: number) => Math.ceil(Math.ceil(n * strong) * (medBoost ? 1.5 : 1));

  if (eff === 'thermal_regulator') {
    const before = p.hp;
    p.temp = 25;
    p.burnTurns = 0;
    p.freezeTurns = 0;
    p.hp = Math.min(p.maxHp, p.hp + boostHeal(6));
    state.recentPopups.push({ x: p.x, y: p.y, text: 'TEMP 25°C', color: '#67e8f9' });
    pushLog(state, 'Thermal Regulator clicks cool — body temp locked at 25°C, burn/freeze cleared (+' + (p.hp - before) + ' HP).', 'mutation');
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'alkali_purger') {
    p.poisonTurns = 0;
    p.bleedTurns = 0;
    p.thirst = Math.max(0, (p.thirst ?? 0) - 20);
    const save = rollToughnessSave(p, 12, () => nextRand(state));
    if (save.success) {
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + 10);
      pushLog(state, 'Alkali Purger scours venom & bleeding (TOU save passed: +' + (p.hp - before) + ' HP).', 'mutation');
    } else {
      p.hp = Math.max(1, p.hp - 2);
      pushLog(state, 'Alkali Purger purges venom & bleeding, but scalds your gut (TOU save failed: -2 HP).', 'damage');
    }
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'mycelium_lucid') {
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + 10);
    const save = rollWillpowerSave(p, 14, () => nextRand(state));
    if (save.success) {
      bracePilgrim(state);
      p.shadeTurns = Math.max(p.shadeTurns, 4);
      p.xp += 25;
      const secrets = scanIntPassiveDetection(state);
      state.recentPopups.push({ x: p.x, y: p.y, text: 'LUCID +25 XP', color: '#c084fc' });
      pushLog(
        state,
        'Mycelium Lucid Extract opens your sight (+' + (p.hp - before) + ' HP, +25 XP, 4t blur' + (secrets > 0 ? ', ' + secrets + ' secret(s) spotted' : '') + ').',
        'mutation'
      );
    } else {
      p.stunTurns = Math.max(p.stunTurns ?? 0, 2);
      state.recentPopups.push({ x: p.x, y: p.y, text: 'SPORE STUPOR', color: '#c084fc' });
      pushLog(state, 'Mycelium Extract heals +' + (p.hp - before) + ' HP, then overwhelms your mind (WIL save failed: 2t stun).', 'damage');
    }
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'mnemon_salt') {
    for (const ab of p.abilities ?? []) {
      if (ab.cooldownLeft > 0) ab.cooldownLeft = Math.max(0, ab.cooldownLeft - 3);
    }
    const save = rollWillpowerSave(p, 13, () => nextRand(state));
    if (!save.success) {
      p.hp = Math.max(1, p.hp - 6);
      pushLog(state, 'Mnemon-Salt snaps cooldowns down (-3 turns), drawing a sharp cortical nosebleed (WIL fail: -6 HP).', 'damage');
    } else {
      pushLog(state, 'Mnemon-Salt snaps all ability cooldowns down by 3 turns cleanly.', 'mutation');
    }
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'cortex_grounding') {
    const before = p.hp;
    bracePilgrim(state);
    p.temp = 25;
    p.hp = Math.min(p.maxHp, p.hp + 12);
    for (const ab of p.abilities ?? []) {
      if (ab.cooldownLeft > 0) ab.cooldownLeft = Math.max(0, ab.cooldownLeft - 2);
    }
    pushLog(state, 'Cortex Grounding Tonic settles your nerves (+' + (p.hp - before) + ' HP, cooldowns -2t, and nothing can stun or freeze you for ' + HOLD_GUARD_TURNS + 't).', 'mutation');
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'marrow_clot') {
    const before = p.hp;
    p.bleedTurns = 0;
    p.hp = Math.min(p.maxHp, p.hp + 18);
    const save = rollToughnessSave(p, 12, () => nextRand(state));
    if (!save.success) {
      p.temp -= 25;
      p.stunTurns = Math.max(p.stunTurns ?? 0, 1);
      pushLog(state, 'Marrow Clot-Spike seals your wounds (+' + (p.hp - before) + ' HP), leaving a brutal bone chill (TOU fail: -25°C, 1t stun).', 'damage');
    } else {
      pushLog(state, 'Marrow Clot-Spike knits your torn flesh (+' + (p.hp - before) + ' HP, bleeding stopped).', 'mutation');
    }
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'prism_flare') {
    p.lightTurns = Math.max(p.lightTurns ?? 0, 60);
    const r = 14;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const tx = p.x + dx;
        const ty = p.y + dy;
        if (inBounds(tx, ty)) state.explored[idxOf(tx, ty)] = 1;
      }
    }
    const secrets = scanIntPassiveDetection(state);
    let stunned = 0;
    for (const e of state.enemies) {
      if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 3) {
        e.stunTurns = Math.max(e.stunTurns ?? 0, 2);
        stunned++;
      }
    }
    state.recentPopups.push({ x: p.x, y: p.y, text: 'FLASH!', color: '#fde047' });
    pushLog(
      state,
      'Prism Flare erupts! Terrain mapped within 14 tiles' + (secrets > 0 ? ', ' + secrets + ' secret(s) exposed' : '') + ', ' + stunned + ' foe(s) dazzled.',
      'crit'
    );
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'voltaic_overcharger') {
    let recharged = 0;
    const refillList = (arr: TobItem[]) =>
      arr.map((it) => {
        if (!it.powerCell) return it;
        const maxC = POWER_CELL_DEFS[it.powerCell].maxCharge;
        if ((it.cellCharge ?? 0) < maxC) {
          recharged++;
          return { ...it, cellCharge: maxC };
        }
        return it;
      });
    p.inventory = refillList(p.inventory);
    for (const bp of p.bodyParts) {
      if (bp.equipped && bp.equipped.powerCell) {
        const maxC = POWER_CELL_DEFS[bp.equipped.powerCell].maxCharge;
        if ((bp.equipped.cellCharge ?? 0) < maxC) {
          recharged++;
          bp.equipped = { ...bp.equipped, cellCharge: maxC };
        }
      }
    }
    const pool = p.ammoPool ?? { arrow: p.ammo, slug: 0, cell: 0 };
    pool.cell = (pool.cell ?? 0) + 4;
    p.ammoPool = pool;
    p.ammo = pool.arrow + pool.slug + pool.cell;
    const eg = p.abilities?.find((ab) => ab.id === 'electrical_generation');
    if (eg && eg.maxCharges > 0) eg.charges = eg.maxCharges;
    state.recentPopups.push({ x: p.x, y: p.y, text: 'OVERCHARGED!', color: '#38bdf8' });
    pushLog(state, 'Voltaic Overcharger spikes your pack: ' + recharged + ' device(s) topped to max charge, +4 Energy Cells.', 'mutation');
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'normality_phial') {
    bracePilgrim(state);
    let stripped = 0;
    for (const e of state.enemies) {
      if (Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) <= 3) {
        if ((e.forceBubbleTurns ?? 0) > 0 || (e.phaseTurns ?? 0) > 0) {
          e.forceBubbleTurns = 0;
          e.phaseTurns = 0;
          stripped++;
          state.recentPopups.push({ x: e.x, y: e.y, text: 'ANCHORED!', color: '#cbd5e1' });
        }
      }
    }
    pushLog(state, 'Normality Phial snaps local space flat — nothing can stun or freeze you for ' + HOLD_GUARD_TURNS + 't, ' + stripped + ' hostile astral effect(s) collapsed.', 'mutation');
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'nerve_sap') {
    const save = rollToughnessSave(p, 14, () => nextRand(state));
    if (save.success) {
      const before = p.hp;
      p.sprintTurns = Math.max(p.sprintTurns, 8);
      p.hp = Math.min(p.maxHp, p.hp + 12);
      pushLog(state, 'Gilded Nerve-Sap lights your reflexes (TOU passed: 8t Sprint, +' + (p.hp - before) + ' HP).', 'mutation');
    } else {
      p.sprintTurns = Math.max(p.sprintTurns, 5);
      p.poisonTurns = Math.max(p.poisonTurns, 3);
      pushLog(state, 'Gilded Nerve-Sap spurs a frantic 5t Sprint, tainted with 3t venom (TOU fail).', 'damage');
    }
    state.pendingAudio.push('drink');
    return;
  }
  if (eff === 'ambrosia_vault') {
    p.attrs.wil += 1;
    p.attrs.tou += 1;
    p.maxHp += 8;
    p.hp = Math.min(p.maxHp, p.hp + 8);
    const save = rollWillpowerSave(p, 16, () => nextRand(state));
    if (save.success) {
      p.attrs.ego += 1;
      state.recentPopups.push({ x: p.x, y: p.y, text: '+WIL +TOU +EGO', color: '#fde68a' });
      pushLog(state, 'Sovereign Ambrosia crowns your nervous system: permanently +1 WIL, +1 TOU, +1 EGO, +8 Max HP!', 'mutation');
    } else {
      p.waterDrams = Math.max(0, p.waterDrams - 6);
      p.hp = Math.max(1, p.hp - 8);
      state.recentPopups.push({ x: p.x, y: p.y, text: '+WIL +TOU', color: '#fde68a' });
      pushLog(state, 'Sovereign Ambrosia burns permanently into +1 WIL, +1 TOU, +8 Max HP (WIL fail: -6 drams water, -8 HP).', 'damage');
    }
    state.pendingAudio.push('mutation');
    return;
  }
  if (eff === 'chrono_ampoule') {
    p.attrs.int += 1;
    p.attrs.agi += 1;
    for (const ab of p.abilities ?? []) ab.cooldownLeft = 0;
    const heal = Math.floor((p.maxHp - p.hp) * 0.5);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    const save = rollToughnessSave(p, 15, () => nextRand(state));
    if (!save.success) {
      p.stunTurns = Math.max(p.stunTurns ?? 0, 2);
      state.recentPopups.push({ x: p.x, y: p.y, text: '+INT +AGI (SHEAR)', color: '#f59e0b' });
      pushLog(state, 'Chrono-Glass Ampoule rewrites your tempo: +1 INT, +1 AGI, cooldowns reset, +' + heal + ' HP (TOU fail: 2t shear stun).', 'damage');
    } else {
      state.recentPopups.push({ x: p.x, y: p.y, text: '+INT +AGI', color: '#f59e0b' });
      pushLog(state, 'Chrono-Glass Ampoule snaps your future forward: +1 INT, +1 AGI, cooldowns reset, +' + heal + ' HP!', 'mutation');
    }
    state.pendingAudio.push('mutation');
  }
}

/** Update an item copy-on-write whether it lives in the pilgrim's pack or on a body part. */
function updatePlayerItem(state: TobGameState, itemId: string, fn: (it: TobItem) => TobItem): TobItem | null {
  const invIdx = state.player.inventory.findIndex((i) => i.id === itemId);
  if (invIdx >= 0) {
    const next = fn(state.player.inventory[invIdx]);
    state.player.inventory = state.player.inventory.map((it, idx) => (idx === invIdx ? next : it));
    return next;
  }
  const partIdx = state.player.bodyParts.findIndex((bp) => bp.equipped?.id === itemId);
  if (partIdx >= 0) {
    const part = state.player.bodyParts[partIdx];
    const next = fn(part.equipped!);
    state.player.bodyParts = state.player.bodyParts.map((bp, idx) => (idx === partIdx ? { ...bp, equipped: next } : bp));
    return next;
  }
  return null;
}

/** Pass A: toggle `locked` on a pack or equipped item. Costs zero time, touches zero RNG. */
export function performToggleItemLock(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const hasItem =
    prev.player.inventory.some((i) => i.id === itemId) ||
    prev.player.bodyParts.some((bp) => bp.equipped?.id === itemId);
  if (!hasItem) return prev;
  const state = cloneForMutation(prev);
  const updated = updatePlayerItem(state, itemId, (it) => ({ ...it, locked: it.locked ? undefined : true }));
  if (!updated) return prev;
  pushLog(state, `${updated.locked ? 'Locked' : 'Unlocked'} ${getItemDisplayLabel(updated)}.`, 'system');
  return state;
}

/** Pass A: toggle `important` on a pack or equipped item. Costs zero time, touches zero RNG. */
export function performToggleItemImportant(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const hasItem =
    prev.player.inventory.some((i) => i.id === itemId) ||
    prev.player.bodyParts.some((bp) => bp.equipped?.id === itemId);
  if (!hasItem) return prev;
  const state = cloneForMutation(prev);
  const updated = updatePlayerItem(state, itemId, (it) => ({ ...it, important: it.important ? undefined : true }));
  if (!updated) return prev;
  pushLog(
    state,
    updated.important
      ? `Marked ${getItemDisplayLabel(updated)} important.`
      : `Unmarked ${getItemDisplayLabel(updated)}.`,
    'system'
  );
  return state;
}

/** Pass A: attach, replace, or clear a short player note on a pack or equipped item. Costs zero time, touches zero RNG. */
export function performSetItemNote(prev: TobGameState, itemId: string, rawNote: string): TobGameState {
  if (prev.gameOver) return prev;
  const hasItem =
    prev.player.inventory.some((i) => i.id === itemId) ||
    prev.player.bodyParts.some((bp) => bp.equipped?.id === itemId);
  if (!hasItem) return prev;
  const state = cloneForMutation(prev);
  const clean = sanitizeItemNote(rawNote);
  const updated = updatePlayerItem(state, itemId, (it) => ({ ...it, note: clean }));
  if (!updated) return prev;
  pushLog(
    state,
    clean
      ? `Noted on ${getItemDisplayLabel(updated)}: "${clean}".`
      : `Cleared note on ${getItemDisplayLabel(updated)}.`,
    'system'
  );
  return state;
}
