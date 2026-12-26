/**
 * Phase 23: how the Equipment tab lays out a body and a pack. Pure, no engine imports, no RNG.
 *
 * The body diagram reads top to bottom: Head, Face, Body, Back, Arms, Hands, Feet, then the three
 * gear lines that hang off no single limb (Floating, Missile, Thrown). Extra limbs from mutations,
 * cybernetics or worn rigs land in the region of their slot, so the diagram grows with the body.
 */

export type BodyRegionId = 'head' | 'face' | 'body' | 'back' | 'arms' | 'hands' | 'feet' | 'floating' | 'missile' | 'thrown';

export const BODY_REGIONS: ReadonlyArray<{ id: BodyRegionId; label: string }> = [
  { id: 'head', label: 'Head' },
  { id: 'face', label: 'Face' },
  { id: 'body', label: 'Body' },
  { id: 'back', label: 'Back' },
  { id: 'arms', label: 'Arms' },
  { id: 'hands', label: 'Hands' },
  { id: 'feet', label: 'Feet' },
  { id: 'floating', label: 'Floating' },
  { id: 'missile', label: 'Missile' },
  { id: 'thrown', label: 'Thrown' },
];

const SLOT_REGION: Record<string, BodyRegionId> = {
  head: 'head',
  face: 'face',
  body: 'body',
  back: 'back',
  arm: 'arms',
  hand: 'hands',
  feet: 'feet',
  missile: 'missile',
  floating: 'floating',
  thrown: 'thrown',
};

export function getBodyRegionOf(slot: string): BodyRegionId {
  return SLOT_REGION[slot] ?? 'body';
}

/** Every region in diagram order, each with the limbs that belong to it (Thrown holds no limb). */
export function getBodyRegions<P extends { slot: string }>(parts: readonly P[]): Array<{ id: BodyRegionId; label: string; parts: P[] }> {
  return BODY_REGIONS.map((r) => ({ ...r, parts: parts.filter((p) => getBodyRegionOf(p.slot) === r.id) }));
}

export type PackSectionId = 'melee' | 'missile' | 'armor' | 'meds' | 'tools' | 'liquids' | 'trade' | 'quest' | 'misc';

export const PACK_SECTIONS: ReadonlyArray<{ id: PackSectionId; label: string }> = [
  { id: 'melee', label: 'Melee' },
  { id: 'missile', label: 'Missile' },
  { id: 'armor', label: 'Armor' },
  { id: 'meds', label: 'Meds' },
  { id: 'tools', label: 'Tools' },
  { id: 'liquids', label: 'Liquids' },
  { id: 'trade', label: 'Trade Goods' },
  { id: 'quest', label: 'Quest Items' },
  { id: 'misc', label: 'Misc' },
];

export interface PackSortable {
  kind: string;
  slot?: string;
  questId?: string;
  isTradeGood?: boolean;
  unidentified?: boolean;
  healHp?: number;
  tonicKind?: string;
  grenadeKind?: string;
  gadgetKind?: string;
  recoilerKind?: string;
  reprogrammable?: boolean;
  isPickaxe?: boolean;
  dataDiskRecipeId?: string;
  powerCell?: string;
  ingredientKind?: string;
  isBook?: boolean;
  curioPatron?: string;
  salvageOddment?: boolean;
  capacitorCharge?: number;
  consumableEffect?: unknown;
}

/** Which pack section an item is filed under. Quest goods first, so an errand's parcel is never lost in Misc. */
export function getPackSection(it: PackSortable): PackSectionId {
  if (it.questId) return 'quest';
  if (it.unidentified) return 'misc';
  if (it.isTradeGood || it.curioPatron) return 'trade';
  if (it.kind === 'weapon') return it.slot === 'missile' ? 'missile' : 'melee';
  if (it.kind === 'ammo') return 'missile';
  if (it.kind === 'armor') return 'armor';
  if (it.kind === 'waterskin') return 'liquids';
  if (it.tonicKind || it.healHp || it.consumableEffect) return 'meds';
  if (it.grenadeKind || it.gadgetKind || it.recoilerKind || it.reprogrammable || it.isPickaxe || it.dataDiskRecipeId || it.powerCell || it.capacitorCharge) return 'tools';
  return 'misc';
}
