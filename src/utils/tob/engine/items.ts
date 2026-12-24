/**
 * Caverns of Tob engine: an item made from its template, and weighted picks.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { type LootSpawnMode, type LootTag, computeLootWeight, weightedPick } from '../tobLoot';
import type { TobItem } from './model';
import { nextRand } from './core';
import { ITEM_TEMPLATES, type ItemTemplate } from './itemTemplates';

// ============================================================================
// Game Initialization & Zone Population
// ============================================================================
export function createItemFromTemplate(
  state: { nextId: number },
  tpl: ItemTemplate,
  x?: number,
  y?: number
): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: tpl.name,
    kind: tpl.kind,
    slot: tpl.slot,
    glyph: tpl.glyph,
    color: tpl.color,
    spriteSlug: tpl.spriteSlug,
    diceCount: tpl.diceCount,
    diceSides: tpl.diceSides,
    dmgBonus: tpl.dmgBonus,
    basePV: tpl.basePV,
    maxPV: tpl.maxPV,
    isVibro: tpl.isVibro,
    volley: tpl.volley,
    offhand: tpl.offhand,
    aimBonus: tpl.aimBonus,
    wayfinding: tpl.wayfinding,
    quicknessBonus: tpl.quicknessBonus,
    moveSpeedBonus: tpl.moveSpeedBonus,
    egoBonus: tpl.egoBonus,
    maBonus: tpl.maBonus,
    intBonus: tpl.intBonus,
    wilBonus: tpl.wilBonus,
    touBonus: tpl.touBonus,
    agiBonus: tpl.agiBonus,
    strBonus: tpl.strBonus,
    fovBonus: tpl.fovBonus,
    respirator: tpl.respirator,
    thermalResist: tpl.thermalResist,
    consumableEffect: tpl.consumableEffect,
    grantsExtraHands: tpl.grantsExtraHands,
    hitBonus: tpl.hitBonus,
    canDismember: tpl.canDismember,
    isPickaxe: tpl.isPickaxe,
    weight: tpl.weight,
    isTradeGood: tpl.isTradeGood,
    exoticPhial: tpl.exoticPhial,
    isSprayABrain: tpl.isSprayABrain,
    av: tpl.av,
    dv: tpl.dv,
    healHp: tpl.healHp,
    waterDrams: tpl.waterDrams,
    vesselKind: tpl.vesselKind,
    liquidKind: tpl.vesselKind ? tpl.liquidKind ?? null : undefined,
    liquidDrams: tpl.vesselKind ? tpl.liquidDrams ?? 0 : undefined,
    liquidCapacity: tpl.liquidCapacity,
    isRanged: tpl.isRanged,
    weaponClass: tpl.weaponClass,
    ammoKind: tpl.ammoKind,
    ammoCount: tpl.ammoCount,
    ingredientKind: tpl.ingredientKind,
    recoilerKind: tpl.recoilerKind,
    cyberneticId: tpl.cyberneticId,
    tonicKind: tpl.tonicKind,
    grenadeKind: tpl.grenadeKind,
    isOntologicalAnchor: tpl.isOntologicalAnchor,
    isCloningDraught: tpl.isCloningDraught,
    isMetamorphicPolygel: tpl.isMetamorphicPolygel,
    isEatersNectar: tpl.isEatersNectar,
    isBrainBrine: tpl.isBrainBrine,
    unidentified: tpl.unidentified,
    unidentifiedName: tpl.unidentifiedName,
    mod: tpl.mod,
    mods: tpl.mods ? [...tpl.mods] : tpl.mod ? [tpl.mod] : undefined,
    powerCell: tpl.powerCell,
    cellCharge: tpl.cellCharge,
    isCreditWedge: tpl.isCreditWedge,
    gadgetKind: tpl.gadgetKind,
    disguiseFaction: tpl.disguiseFaction,
    dataDiskRecipeId: tpl.dataDiskRecipeId,
    valueDrams: tpl.valueDrams,
    description: tpl.description,
    x,
    y,
  };
}

export function pickWeightedItemTemplate(
  rng: { rngState: number },
  opts: {
    depth: number;
    biome?: string;
    landmarkId?: string;
    tagBoosts?: Partial<Record<LootTag, number>>;
    mode: LootSpawnMode;
  }
): ItemTemplate | undefined {
  return weightedPick(ITEM_TEMPLATES, (tpl) => computeLootWeight(tpl, opts), () => nextRand(rng));
}
