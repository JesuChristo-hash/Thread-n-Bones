/**
 * Caverns of Tob engine: examining, scrapping, building, modding and repairing.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import {
  BLUEPRINT_MIN_INT,
  type BitTier,
  POWER_CELL_DEFS,
  type PowerCellKind,
  WEAPON_MOD_DEFS,
  type WeaponModKind,
  bitTierToTinkerTier,
  computeDisassembleYield,
  fitWeaponMod,
  formatDisassembleGate,
  formatTinkerTierGate,
  getBlueprintCost,
  getItemMods,
  getModClash,
  getUnmoddedName,
  hydrateBitLocker,
  paySalvage,
  rollArtifactExamine,
} from '../tobArtifacts';
import { PHASE12_RECIPE_TEMPLATE_NAMES, type Phase12TinkerRecipeId } from '../tobCatalog';
import { SLATE_DECODE_INT, SLATE_NOTE_INT } from '../tobReactions';
import { RUST_REPAIR_COST, canScourRust, getRustServiceCost } from '../tobRust';
import { MAGNET_CUFF_BONUS_BITS } from '../tobHoard';
import { getLockedItemRefusal, isItemProtectedFromBulk } from '../tobItemMeta';
import { hasMagnetCuff } from './hoard';
import { isSaltWellFreeService } from './sideQuests';
import type { AmmoKind, TinkerRecipeId, TobActor, TobGameState, TobItem } from './model';
import { cloneForMutation, isHostileToPlayer, pushLog, randInt } from './core';
import { AMMO_LABELS, TINKER_RECIPES, hasSkill } from './defs';
import { ITEM_TEMPLATES, type ItemTemplate } from './itemTemplates';
import {
  canCraftTinkerRecipe,
  canDisassemble,
  canHoldPowerCell,
  findHeldItem,
  firesCells,
  getActorEffectiveInt,
  getItemWeight,
  getKnownTinkerRecipes,
  hasCybernetic,
  hasLearnedTinkerRecipe,
  sumEquippedStatBonus,
  updateHeldItem,
} from './stats';
import { createItemFromTemplate } from './items';
import { canReadSlateHere, decodeSlateNearby } from './sultans';
import { isShunnedByTowns } from './act3';
import { judgeStolenBreakup } from './crime';
import { absorbShock, settleLevelUps } from './combat';
import { killPlayer } from './domination';
import { advanceScheduler } from './scheduler';

// ============================================================================
// Tier 3: Artifact Examination, Disassembly (Bits), & Weapon Modding
// ============================================================================
export function performExamineItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const target = prev.player.inventory.find((i) => i.id === itemId && i.unidentified);
  if (!target) return prev;

  const state = cloneForMutation(prev);
  const roll = randInt(state, 1, 20);
  const isTinker =
    (state.player.bits ?? 0) >= 6 ||
    Boolean(state.player.learnedBlueprints?.length) ||
    hasCybernetic(state.player, 'neural_coprocessor');
  const coprocessorBonus = hasCybernetic(state.player, 'neural_coprocessor') ? 2 : 0;
  const loupeBonus = sumEquippedStatBonus(state.player, 'examineBonus');
  const outcome = rollArtifactExamine(
    getActorEffectiveInt(state.player),
    isTinker,
    target.valueDrams,
    Math.min(20, roll + coprocessorBonus + loupeBonus)
  );

  if (outcome.result === 'success') {
    state.player.inventory = state.player.inventory.map((i) =>
      i.id === itemId ? { ...i, unidentified: false } : i
    );
    state.player.xp += 15;
    pushLog(
      state,
      `You examine the ${target.unidentifiedName || 'artifact'} (Roll ${outcome.rollTotal} vs DC ${outcome.difficulty}) and identify: ${target.name}! (+15 XP)`,
      'mutation'
    );
    if (target.id === 'act2-fourth-slate' && !state.fourthNameKnown) {
      if (!canReadSlateHere(state)) {
        pushLog(state, 'The cipher is legible now, but it is keyed to a Sultan’s presence: carry the slate to a Sultan Shrine or a Becoming Nook and it will read.', 'mutation');
        // Quirk batch 7: a keen mind sees how near it came.
        if (getActorEffectiveInt(state.player) >= SLATE_NOTE_INT) {
          pushLog(
            state,
            `You can almost follow it yourself: the rows repeat in fours, a liturgy one turn of thought from plain. A mind of Intelligence ${SLATE_DECODE_INT}, or a coprocessor or bioscanner, would read it anywhere.`,
            'mutation'
          );
        }
      }
      decodeSlateNearby(state);
    }
    state.pendingAudio.push('mutation');
  } else if (outcome.result === 'arc') {
    const dmg = absorbShock(state, state.player, outcome.arcDamage ?? 4);
    state.player.hp -= dmg;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${dmg} ARC`, color: '#38bdf8' });
    pushLog(
      state,
      `Short-circuit! The ${target.unidentifiedName || 'artifact'} arcs across your fingers (-${dmg} HP, Roll ${outcome.rollTotal} vs DC ${outcome.difficulty}).`,
      'damage'
    );
    state.pendingAudio.push('hurt');
    if (state.player.hp <= 0) {
      killPlayer(state, `Electrocuted examining ${target.unidentifiedName || 'an artifact'}`, {
        kind: 'electric',
        killerName: target.unidentifiedName || 'artifact',
      });
    }
  } else if (outcome.result === 'brick' && !target.questId) {
    state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
    state.player.bits = (state.player.bits ?? 0) + 1;
    pushLog(
      state,
      `Catastrophic mis-wiring! The ${target.unidentifiedName || 'artifact'} melts into slag (+1 salvaged Bit).`,
      'damage'
    );
    state.pendingAudio.push('clang');
  } else {
    pushLog(
      state,
      `You poke at the ${target.unidentifiedName || 'artifact'} (Roll ${outcome.rollTotal} vs DC ${outcome.difficulty}) and learn nothing yet.`,
      'info'
    );
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Strip for Parts: half as many bits again. */
function stripBits(p: TobActor, bits: number): number {
  return hasSkill(p, 'tk_strip') ? Math.ceil(bits * 1.5) : bits;
}

/** Shared disassemble yield for both single-item and bulk scrap (Magnet-Cuff caps at +1 and skips crafted gear). */
export function computeActorDisassembleYield(
  player: TobActor,
  item: TobItem
): { bits: number; tier: BitTier; tierCount: number } {
  const base = item.salvageYield ?? computeDisassembleYield(item.valueDrams);
  const coproc = hasCybernetic(player, 'neural_coprocessor') ? 1 : 0;
  const cuff = !item.craftedByPlayer && hasMagnetCuff(player) ? MAGNET_CUFF_BONUS_BITS : 0;
  return {
    bits: stripBits(player, base.bits) + coproc + cuff,
    tier: base.tier,
    tierCount: base.tierCount,
  };
}

export function performDisassembleItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item || item.kind === 'consumable' || item.questId) return prev;

  const state = cloneForMutation(prev);
  if (item.locked) {
    pushLog(state, getLockedItemRefusal(item, 'scrap'), 'info');
    return state;
  }
  if (!canDisassemble(state.player)) {
    const disBar = formatDisassembleGate(state.player.skills, getActorEffectiveInt(state.player));
    pushLog(state, `Cannot disassemble ${item.unidentified ? item.unidentifiedName || 'artifact' : item.name}: ${disBar}.`, 'info');
    return state;
  }
  if (judgeStolenBreakup(state, item, 'Scrap it again to break it up anyway.')) return state;
  const { bits: gain, tier, tierCount } = computeActorDisassembleYield(state.player, item);
  const locker = hydrateBitLocker(state.player.bitLocker);
  locker[tier] += tierCount;
  state.player.bitLocker = locker;
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  state.player.bits = (state.player.bits ?? 0) + gain;
  pushLog(
    state,
    `Disassembled ${item.unidentified ? item.unidentifiedName || 'artifact' : item.name} into +${gain} Bits & +${tierCount} Tier-${tier} salvage.`,
    'system'
  );
  state.pendingAudio.push('pickup');
  return state;
}

/** Bulk scrapping never touches deep-strata materials or gear worth selling rather than breaking down. */
export const SCRAP_JUNK_SPARED_MATERIAL = /crysteel|zetachrome/i;
export const SCRAP_JUNK_MAX_VALUE = 150;

/**
 * True for unmodded, identified, non-quest, non-utility mundane weapons/armor and pure Salvage Oddments.
 * Spares Capacitor Coils, Collector Curios, crysteel, zetachrome and anything worth `SCRAP_JUNK_MAX_VALUE`+.
 */
export function isScrapJunk(item: TobItem): boolean {
  if (isItemProtectedFromBulk(item)) return false;
  if (item.questId || item.unidentified || item.curioPatron) return false;
  if (item.salvageOddment && !item.capacitorCharge) return true;
  if (item.kind !== 'weapon' && item.kind !== 'armor') return false;
  if (SCRAP_JUNK_SPARED_MATERIAL.test(item.name) || (item.valueDrams ?? 0) >= SCRAP_JUNK_MAX_VALUE) return false;
  if (
    item.isPickaxe ||
    item.isVibro ||
    item.recoilerKind ||
    item.grantsExtraHands ||
    item.lightSource ||
    item.disguiseFaction ||
    item.magnetCuff ||
    item.acidWader ||
    item.examineBonus ||
    typeof item.sultanIdx === 'number'
  ) {
    return false;
  }
  return getItemMods(item).length === 0;
}

/** Bulk-scrap all mundane unequipped weapons/armor and pure salvage oddments in the pack into Bits & salvage. */
export function performScrapAllJunk(prev: TobGameState): TobGameState {
  if (prev.gameOver) return prev;
  if (!canDisassemble(prev.player)) {
    const disBar = formatDisassembleGate(prev.player.skills, getActorEffectiveInt(prev.player));
    const s = cloneForMutation(prev);
    pushLog(s, `Cannot scrap junk: ${disBar}.`, 'info');
    return s;
  }
  // Stolen goods are left for the pilgrim to decide about one at a time.
  const junk = prev.player.inventory.filter((it) => isScrapJunk(it) && !it.stolenFrom);
  if (junk.length === 0) return prev;

  const state = cloneForMutation(prev);
  const locker = hydrateBitLocker(state.player.bitLocker);
  let totalBits = 0;
  for (const it of junk) {
    const { bits: gain, tier, tierCount } = computeActorDisassembleYield(state.player, it);
    totalBits += gain;
    locker[tier] += tierCount;
  }
  const junkIds = new Set(junk.map((j) => j.id));
  state.player.bitLocker = locker;
  state.player.inventory = state.player.inventory.filter((i) => !junkIds.has(i.id));
  state.player.bits = (state.player.bits ?? 0) + totalBits;
  pushLog(
    state,
    `Scrapped ${junk.length} mundane item${junk.length === 1 ? '' : 's'} into +${totalBits} Bits & salvage.`,
    'system'
  );
  state.pendingAudio.push('pickup');
  return state;
}

/** Toggle whether Auto-Explore (O) skips heavy (>= 8#) mundane gear on the floor. */
export function performToggleAutoLootFilter(prev: TobGameState): TobGameState {
  const state = cloneForMutation(prev);
  state.autoLootSkipHeavy = !prev.autoLootSkipHeavy;
  pushLog(
    state,
    state.autoLootSkipHeavy
      ? 'Auto-Loot: Light & Valuables (skipping heavy mundane gear >= 8#).'
      : 'Auto-Loot: All (gathering all unowned gear).',
    'system'
  );
  return state;
}

/** What studying an item would teach: a Fabricate recipe if there is one, otherwise a blueprint of its own. */
function getItemDesign(item: TobItem): { template: ItemTemplate; recipeId?: TinkerRecipeId } | null {
  if (item.unidentified || (item.kind !== 'weapon' && item.kind !== 'armor')) return null;
  const find = (name: string) => ITEM_TEMPLATES.find((t) => t.name === name && t.kind === item.kind);
  const template = find(getUnmoddedName(item.name, (n) => Boolean(find(n))));
  if (!template) return null;
  const recipeId = template.isPickaxe
    ? 'mining_pickaxe'
    : (Object.entries(PHASE12_RECIPE_TEMPLATE_NAMES).find(([, n]) => n === template.name)?.[0] as TinkerRecipeId | undefined);
  return { template, recipeId };
}

/** Why there is nothing to gain from reverse engineering this item, or null. */
export function getReverseEngineerBar(player: TobActor, item: TobItem): string | null {
  if (item.unidentified) return 'Examine it first';
  if (item.questId) return 'It is promised to someone';
  if (item.locked) return 'Locked — unlock it first';
  const design = getItemDesign(item);
  if (!design) return 'One of a kind: it cannot be copied';
  const known = design.recipeId
    ? hasLearnedTinkerRecipe(player, design.recipeId)
    : getLearnedBlueprints(player).some((bp) => bp.name === design.template.name);
  if (known) return 'You already know how it is made';
  return formatTinkerTierGate(player.skills, getActorEffectiveInt(player), 1);
}

export function performReverseEngineerItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item) return prev;
  const bar = getReverseEngineerBar(prev.player, item);
  const design = getItemDesign(item);
  const state = cloneForMutation(prev);
  if (bar || !design) {
    pushLog(state, `No point taking ${item.unidentified ? item.unidentifiedName || 'that' : item.name} apart: ${(bar ?? '').toLowerCase()}.`, 'info');
    return state;
  }

  if (judgeStolenBreakup(state, item, 'Take it apart again to do it anyway.')) return state;
  const { template, recipeId } = design;
  if (recipeId) state.player.knownTinkerRecipes = [...getKnownTinkerRecipes(state.player), recipeId];
  else state.player.learnedBlueprints = [...(state.player.learnedBlueprints ?? []), template.name];
  // Careful work spares the rare parts but not the loose bits: scrapping pays better, this teaches.
  const { tier, tierCount } = computeDisassembleYield(item.valueDrams);
  const locker = hydrateBitLocker(state.player.bitLocker);
  locker[tier] += tierCount;
  state.player.bitLocker = locker;
  state.player.xp += 25;
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  pushLog(
    state,
    `You take ${item.name} apart piece by piece and learn to build ${template.name} (+${tierCount} ${tier} salvage, +25 XP). See the Tinkering tab.`,
    'mutation'
  );
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  return state;
}

export interface TobBlueprint {
  name: string;
  template: ItemTemplate;
  bitsCost: number;
  tier: BitTier;
  tierCost: number;
  minInt: number;
}

/** Blueprints the pilgrim has worked out. Old saves logged modded names: those count for the plain item. */
export function getLearnedBlueprints(player: TobActor): TobBlueprint[] {
  const find = (name: string) => ITEM_TEMPLATES.find((t) => t.name === name && (t.kind === 'weapon' || t.kind === 'armor'));
  const names = new Set((player.learnedBlueprints ?? []).map((n) => getUnmoddedName(n, (x) => Boolean(find(x)))));
  return [...names].flatMap((name) => {
    const template = find(name);
    if (!template) return [];
    const cost = getBlueprintCost(template.valueDrams);
    return [{ name, template, ...cost, minInt: BLUEPRINT_MIN_INT[cost.tier] }];
  });
}

/** Why the pilgrim cannot build this yet, or null. */
export function getBlueprintBar(player: TobActor, bp: TobBlueprint): string | null {
  const gate = formatTinkerTierGate(player.skills, getActorEffectiveInt(player), bitTierToTinkerTier(bp.tier));
  if (gate) return gate;
  return getCostBar(player, bp.bitsCost, bp.tier, bp.tierCost);
}

export function getCostBar(player: TobActor, bits: number, tier: BitTier, count: number): string | null {
  if ((player.bits ?? 0) < bits) return `Needs ${bits} bits`;
  if (!paySalvage(player.bitLocker, tier, count)) return `Needs ${count} ${tier} salvage: scrap something finer`;
  return null;
}

export function payTinkerCost(player: TobActor, bits: number, tier: BitTier, count: number): void {
  player.bits = (player.bits ?? 0) - bits;
  player.bitLocker = paySalvage(player.bitLocker, tier, count) ?? player.bitLocker;
}

export function performBuildBlueprint(prev: TobGameState, name: string): TobGameState {
  if (prev.gameOver) return prev;
  const bp = getLearnedBlueprints(prev.player).find((b) => b.name === name);
  if (!bp) return prev;
  const state = cloneForMutation(prev);
  const bar = getBlueprintBar(prev.player, bp);
  if (bar) {
    pushLog(state, `You cannot build ${bp.name} yet. ${bar}.`, 'info');
    return state;
  }
  payTinkerCost(state.player, bp.bitsCost, bp.tier, bp.tierCost);
  const built = createItemFromTemplate(state, bp.template);
  built.unidentified = false;
  built.craftedByPlayer = true;
  state.player.inventory.push(built);
  pushLog(state, `You build ${built.name} from your own blueprint (-${bp.bitsCost} bits, -${bp.tierCost} ${bp.tier} salvage).`, 'mutation');
  state.pendingAudio.push('mutation');
  return state;
}

/** Why this mod cannot go on this weapon now, or null. */
export function getModBar(player: TobActor, item: TobItem, mod: WeaponModKind): string | null {
  const def = WEAPON_MOD_DEFS[mod];
  const clash = getModClash(item, mod, firesCells(item));
  if (clash) return clash;
  const gate = formatTinkerTierGate(player.skills, getActorEffectiveInt(player), bitTierToTinkerTier(def.tier));
  if (gate) return gate;
  return getCostBar(player, def.bitsCost, def.tier, 1);
}

/** Fits a mod to a weapon in the pack or in hand. */
export function performModItem(
  prev: TobGameState,
  itemId: string,
  mod: WeaponModKind
): TobGameState {
  if (prev.gameOver) return prev;
  const item = findHeldItem(prev.player, itemId);
  if (!item || item.kind !== 'weapon' || item.unidentified) return prev;

  const def = WEAPON_MOD_DEFS[mod];
  const state = cloneForMutation(prev);
  const bar = getModBar(prev.player, item, mod);
  if (bar) {
    pushLog(state, `${def.label} will not go on ${item.name}. ${bar}.`, 'info');
    return state;
  }

  payTinkerCost(state.player, def.bitsCost, def.tier, 1);
  updateHeldItem(state.player, itemId, (it) => fitWeaponMod(it, mod, getItemWeight(it)));
  pushLog(
    state,
    `Tinkered ${def.label} onto ${item.name} (-${def.bitsCost} bits, -1 ${def.tier} salvage, ${getItemMods(item).length + 1}/3 mod slots).`,
    'mutation'
  );
  state.pendingAudio.push('mutation');
  return state;
}

/** Phase 23: why this item cannot be scoured of rust at your own bench now, or null. */
export function getRustRepairBar(player: TobActor, item: TobItem): string | null {
  if (!item.rusted) return 'Not rusted';
  return getCostBar(player, RUST_REPAIR_COST.bitsCost, RUST_REPAIR_COST.tier, RUST_REPAIR_COST.count);
}

/** Phase 23: scour the rust off an item in the pack or in hand, for a few bits and a piece of salvage. */
export function performRepairRust(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = findHeldItem(prev.player, itemId);
  if (!item?.rusted) return prev;
  const state = cloneForMutation(prev);
  const bar = getRustRepairBar(prev.player, item);
  if (bar) {
    pushLog(state, `You cannot scour ${item.name} yet. ${bar}.`, 'info');
    return state;
  }
  payTinkerCost(state.player, RUST_REPAIR_COST.bitsCost, RUST_REPAIR_COST.tier, RUST_REPAIR_COST.count);
  updateHeldItem(state.player, itemId, (it) => ({ ...it, rusted: false }));
  pushLog(
    state,
    `You scour the rust from ${item.name} and oil it bright (-${RUST_REPAIR_COST.bitsCost} bits, -${RUST_REPAIR_COST.count} ${RUST_REPAIR_COST.tier} salvage).`,
    'mutation'
  );
  state.pendingAudio.push('mutation');
  return state;
}

/** Phase 23: every rusted item the pilgrim carries or wears. */
export function getRustedGear(player: TobActor): TobItem[] {
  return [
    ...player.inventory.filter((it) => it.rusted),
    ...player.bodyParts.flatMap((bp) => (bp.equipped?.rusted ? [bp.equipped] : [])),
  ];
}

/** Phase 23: what this townsperson asks to scour all your rust, or null if they do not do the work. */
export function getTownRepairQuote(state: TobGameState, npc: TobActor): { count: number; cost: number } | null {
  if (!canScourRust(npc) || isHostileToPlayer(state, npc) || isShunnedByTowns(state)) return null;
  const count = getRustedGear(state.player).length;
  const free = isSaltWellFreeService(state, npc);
  return { count, cost: free ? 0 : getRustServiceCost(count, Boolean(npc.waterRitualDone)) };
}

/** Phase 23: a town tinker or smith scours every rusted thing you carry, for drams. */
export function performTownRepair(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npc = prev.enemies.find((e) => e.id === npcId);
  const quote = npc ? getTownRepairQuote(prev, npc) : null;
  if (!npc || !quote) return prev;
  const state = cloneForMutation(prev);
  if (quote.count === 0) {
    pushLog(state, `${npc.name} turns your gear over in the light. "No rust on any of it. Come back when the wells have had a lick."`, 'info');
    return state;
  }
  if (state.player.waterDrams < quote.cost) {
    pushLog(state, `${npc.name} wants ${quote.cost} drams to scour ${quote.count} rusted piece${quote.count === 1 ? '' : 's'}.`, 'water');
    return state;
  }
  state.player.waterDrams -= quote.cost;
  npc.waterDrams = (npc.waterDrams ?? 0) + quote.cost;
  const p = state.player;
  p.inventory = p.inventory.map((it) => (it.rusted ? { ...it, rusted: false } : it));
  for (const bp of p.bodyParts) if (bp.equipped?.rusted) bp.equipped = { ...bp.equipped, rusted: false };
  pushLog(state, `${npc.name} scours and oils ${quote.count} rusted piece${quote.count === 1 ? '' : 's'} (-${quote.cost} drams).`, 'water');
  state.pendingAudio.push('pickup');
  return state;
}

/** Why this cell cannot be made and socketed now, or null. */
export function getPowerCellBar(player: TobActor, cellKind: PowerCellKind): string | null {
  const def = POWER_CELL_DEFS[cellKind];
  const gate = formatTinkerTierGate(player.skills, getActorEffectiveInt(player), bitTierToTinkerTier(def.tier));
  if (gate) return gate;
  return getCostBar(player, def.bitsCost, def.tier, 1);
}

/** Makes a fresh cell and sockets it, in the pack or in hand. Whatever charge the old one held is lost. */
export function performSwapPowerCell(
  prev: TobGameState,
  itemId: string,
  cellKind: PowerCellKind
): TobGameState {
  if (prev.gameOver) return prev;
  const item = findHeldItem(prev.player, itemId);
  if (!item || item.unidentified || !canHoldPowerCell(item)) return prev;

  const def = POWER_CELL_DEFS[cellKind];
  const state = cloneForMutation(prev);
  const bar = getPowerCellBar(prev.player, cellKind);
  if (bar) {
    pushLog(state, `You cannot make a ${def.label}. ${bar}.`, 'info');
    return state;
  }

  payTinkerCost(state.player, def.bitsCost, def.tier, 1);
  updateHeldItem(state.player, itemId, (it) => ({ ...it, powerCell: cellKind, cellCharge: def.maxCharge }));
  pushLog(
    state,
    `Socketed a ${def.label} (${def.maxCharge} charge) into ${item.name} (-${def.bitsCost} bits, -1 ${def.tier} salvage).`,
    'mutation'
  );
  state.pendingAudio.push('pickup');
  return state;
}

export function performCraftTinkerItem(prev: TobGameState, recipeId: TinkerRecipeId): TobGameState {
  if (prev.gameOver) return prev;
  const recipe = TINKER_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return prev;
  const gate = canCraftTinkerRecipe(prev.player, recipe);
  if (!gate.ok) {
    const s = cloneForMutation(prev);
    if (gate.reason === 'schematic') {
      pushLog(
        s,
        `Schematic locked: ${recipe.name} requires a Tinker Data Disk before you can fabricate it.`,
        'info'
      );
    } else if (gate.missingGate) {
      pushLog(s, `Cannot fabricate ${recipe.name}: ${gate.missingGate}.`, 'info');
    } else {
      pushLog(s, `Need ${recipe.bitsCost} Tinker Bits to fabricate ${recipe.name}.`, 'info');
    }
    return s;
  }

  const bits = prev.player.bits ?? 0;
  const state = cloneForMutation(prev);
  state.player.bits = bits - recipe.bitsCost;

  if (recipeId === 'energy_cells' || recipeId === 'lead_slugs' || recipeId === 'arrows_bundle') {
    const kind: AmmoKind = recipeId === 'energy_cells' ? 'cell' : recipeId === 'lead_slugs' ? 'slug' : 'arrow';
    const count = recipeId === 'energy_cells' ? 6 : recipeId === 'lead_slugs' ? 10 : 12;
    const pool = state.player.ammoPool ?? { arrow: state.player.ammo, slug: 0, cell: 0 };
    pool[kind] = (pool[kind] ?? 0) + count;
    state.player.ammoPool = pool;
    state.player.ammo = pool.arrow + pool.slug + pool.cell;
    pushLog(state, `Fabricated +${count} ${AMMO_LABELS[kind]} (-${recipe.bitsCost} Bits).`, 'loot');
  } else {
    let tpl: ItemTemplate | undefined;
    if (recipeId === 'thermal_grenade') tpl = ITEM_TEMPLATES.find((t) => t.grenadeKind === 'thermal');
    else if (recipeId === 'freeze_grenade') tpl = ITEM_TEMPLATES.find((t) => t.grenadeKind === 'freeze');
    else if (recipeId === 'acid_grenade') tpl = ITEM_TEMPLATES.find((t) => t.grenadeKind === 'acid');
    else if (recipeId === 'oakhaven_recoiler') tpl = ITEM_TEMPLATES.find((t) => t.recoilerKind === 'oakhaven');
    else if (recipeId === 'spray_a_brain') tpl = ITEM_TEMPLATES.find((t) => t.isSprayABrain);
    else if (recipeId === 'mining_pickaxe') tpl = ITEM_TEMPLATES.find((t) => t.isPickaxe);
    else {
      const targetName = PHASE12_RECIPE_TEMPLATE_NAMES[recipeId as Phase12TinkerRecipeId];
      if (targetName) tpl = ITEM_TEMPLATES.find((t) => t.name === targetName);
    }
    if (!tpl) return prev;
    const crafted = createItemFromTemplate(state, tpl);
    crafted.unidentified = false;
    crafted.craftedByPlayer = true;
    state.player.inventory.push(crafted);
    pushLog(
      state,
      recipeId === 'spray_a_brain'
        ? `Tinkered a Spray-a-Brain Canister (-${recipe.bitsCost} Bits)! Use it, then pick a direction: what wakes answers to itself.`
        : `Fabricated ${crafted.name} at the Tinker Bench (-${recipe.bitsCost} Bits).`,
      'mutation'
    );
  }

  state.pendingAudio.push('mutation');
  return state;
}
