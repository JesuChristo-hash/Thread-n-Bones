import type { LootRarity, LootTag } from './tobLoot';

/**
 * Phase 21: items for the thin shelves (pure, no engine imports).
 *
 * At most one new rule per family, each a plain number or flag on the item:
 * - `volley` (missile): shots loosed per trigger pull, each rolled and each paid for in ammunition.
 * - `offhand` (short blades): no accuracy penalty in an off hand, and it strikes more often there.
 * - `aimBonus` (arms): to-hit with missile weapons while worn.
 * - `wayfinding` (feet): share of the odds of getting lost on the overworld that it takes away.
 */

export interface OutfitTemplate {
  name: string;
  kind: 'weapon' | 'armor';
  slot: 'hand' | 'missile' | 'body' | 'head' | 'arm' | 'feet';
  weaponClass?: 'short_blade';
  ammoKind?: 'arrow' | 'slug';
  isRanged?: boolean;
  glyph: string;
  color: string;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  volley?: number;
  offhand?: boolean;
  aimBonus?: number;
  wayfinding?: number;
  av?: number;
  dv?: number;
  moveSpeedBonus?: number;
  thermalResist?: boolean;
  weight: number;
  valueDrams: number;
  minDepth: number;
  rarity: LootRarity;
  lootTags: LootTag[];
  description: string;
}

/** Chance that an extra hand swings at all, and for a blade made for it. */
export const OFFHAND_SWING_CHANCE = 0.55;
export const BALANCED_OFFHAND_SWING_CHANCE = 0.75;
/** To-hit lost by an ordinary weapon in an off hand. */
export const OFFHAND_HIT_PENALTY = 2;

type Gun = Pick<OutfitTemplate, 'ammoKind' | 'diceCount' | 'diceSides' | 'dmgBonus' | 'basePV' | 'maxPV' | 'hitBonus' | 'volley'>;
type Meta = Pick<OutfitTemplate, 'name' | 'color' | 'weight' | 'valueDrams' | 'minDepth' | 'rarity' | 'lootTags' | 'description'>;

const gun = (m: Meta, g: Gun): OutfitTemplate => ({ ...m, ...g, kind: 'weapon', slot: 'missile', glyph: '}', isRanged: true });
const knife = (m: Meta, k: Omit<Gun, 'ammoKind' | 'volley'> & { offhand?: boolean }): OutfitTemplate => ({
  ...m,
  ...k,
  kind: 'weapon',
  slot: 'hand',
  weaponClass: 'short_blade',
  glyph: '/',
});
const worn = (
  slot: 'hand' | 'body' | 'head' | 'arm' | 'feet',
  m: Meta,
  a: Pick<OutfitTemplate, 'av' | 'dv' | 'aimBonus' | 'wayfinding' | 'moveSpeedBonus' | 'thermalResist'>
): OutfitTemplate => ({ ...m, ...a, kind: 'armor', slot, glyph: slot === 'head' ? '^' : slot === 'hand' ? ')' : '[' });

const MISSILES: OutfitTemplate[] = [
  gun(
    {
      name: 'Scrap Pistol', color: '#a8a29e', weight: 2, valueDrams: 20, minDepth: 0, rarity: 'common', lootTags: ['weapon', 'salvage'],
      description: 'Pipe, nail and spring, bound in wet gut that dried hard. The cheapest way to put a lead slug through a carapace.',
    },
    { ammoKind: 'slug', diceCount: 1, diceSides: 7, dmgBonus: 0, basePV: 6, maxPV: 8, hitBonus: 1 }
  ),
  gun(
    {
      name: 'Drover\'s Crossbow', color: '#b08d57', weight: 5, valueDrams: 40, minDepth: 1, rarity: 'common', lootTags: ['weapon', 'desert'],
      description: 'A lever-drawn stockbow for putting down lame beasts. Slow in the hand, and it bites deep.',
    },
    { ammoKind: 'arrow', diceCount: 1, diceSides: 8, dmgBonus: 0, basePV: 8, maxPV: 10, hitBonus: 0 }
  ),
  gun(
    {
      name: 'Saltshot Blunderbuss', color: '#d6d3d1', weight: 6, valueDrams: 62, minDepth: 1, rarity: 'uncommon', lootTags: ['weapon', 'salvage', 'brine'],
      description: 'Fires 3 slugs at once from a bell mouth. Ruinous to soft flesh, and only noise to good plate.',
    },
    { ammoKind: 'slug', diceCount: 1, diceSides: 5, dmgBonus: 0, basePV: 4, maxPV: 6, hitBonus: 1, volley: 3 }
  ),
  gun(
    {
      name: 'Long-Barrel Musket', color: '#94a3b8', weight: 8, valueDrams: 86, minDepth: 2, rarity: 'common', lootTags: ['weapon', 'salvage'],
      description: 'Taller than most who carry it. One careful slug, thrown hard enough to matter to plate.',
    },
    { ammoKind: 'slug', diceCount: 1, diceSides: 12, dmgBonus: 0, basePV: 9, maxPV: 12, hitBonus: 1 }
  ),
  gun(
    {
      name: 'Twin-Hammer Revolver', color: '#fbbf24', weight: 3, valueDrams: 134, minDepth: 3, rarity: 'uncommon', lootTags: ['weapon', 'salvage', 'tech'],
      description: 'Two hammers on one trigger: it fires 2 slugs a pull. Bazaar duellists file the second one quieter.',
    },
    { ammoKind: 'slug', diceCount: 1, diceSides: 8, dmgBonus: 0, basePV: 7, maxPV: 9, hitBonus: 2, volley: 2 }
  ),
  gun(
    {
      name: 'Sinew Longbow', color: '#e7dcc0', weight: 4, valueDrams: 162, minDepth: 4, rarity: 'uncommon', lootTags: ['weapon', 'bone', 'organic'],
      description: 'Laminated rib and tendon, as long as a door. It asks for a straight back and gives distance.',
    },
    { ammoKind: 'arrow', diceCount: 2, diceSides: 6, dmgBonus: 1, basePV: 9, maxPV: 12, hitBonus: 2 }
  ),
  gun(
    {
      name: 'Breaching Volley-Gun', color: '#f97316', weight: 9, valueDrams: 184, minDepth: 4, rarity: 'uncommon', lootTags: ['weapon', 'salvage', 'tech'],
      description: 'Four short barrels on one block. It fires 4 slugs at once and empties a pouch before the echo dies.',
    },
    { ammoKind: 'slug', diceCount: 1, diceSides: 7, dmgBonus: 0, basePV: 5, maxPV: 7, hitBonus: 1, volley: 4 }
  ),
  gun(
    {
      name: 'Crysteel Long Rifle', color: '#34d399', weight: 6, valueDrams: 208, minDepth: 5, rarity: 'common', lootTags: ['weapon', 'tech'],
      description: 'A grown barrel without seam or flaw. The slug leaves straighter than it was cast.',
    },
    { ammoKind: 'slug', diceCount: 2, diceSides: 8, dmgBonus: 1, basePV: 12, maxPV: 15, hitBonus: 3 }
  ),
  gun(
    {
      name: 'Zetachrome Repeater', color: '#e879f9', weight: 5, valueDrams: 262, minDepth: 6, rarity: 'uncommon', lootTags: ['weapon', 'tech'],
      description: 'Feeds itself from any pouch held near it and fires 3 slugs a pull. Nobody living knows how it counts.',
    },
    { ammoKind: 'slug', diceCount: 1, diceSides: 10, dmgBonus: 1, basePV: 8, maxPV: 11, hitBonus: 2, volley: 3 }
  ),
];

const SHORT_BLADES: OutfitTemplate[] = [
  knife(
    {
      name: 'Bone Stiletto', color: '#e7e5e4', weight: 1, valueDrams: 14, minDepth: 0, rarity: 'common', lootTags: ['weapon', 'bone', 'organic'],
      description: 'A heron\'s shin ground to a needle. It slips between plates a broader edge would skate off.',
    },
    { diceCount: 1, diceSides: 4, dmgBonus: 0, basePV: 6, maxPV: 8, hitBonus: 1 }
  ),
  knife(
    {
      name: 'Smuggler\'s Dirk', color: '#a3a3a3', weight: 1.5, valueDrams: 38, minDepth: 1, rarity: 'common', lootTags: ['weapon', 'salvage', 'trade'],
      description: 'Weighted for the left hand: no penalty in an off hand, and it strikes from there more often.',
    },
    { diceCount: 1, diceSides: 6, dmgBonus: 0, basePV: 5, maxPV: 8, hitBonus: 1, offhand: true }
  ),
  knife(
    {
      name: 'Fullerite Parrying Knife', color: '#818cf8', weight: 2, valueDrams: 96, minDepth: 3, rarity: 'uncommon', lootTags: ['weapon', 'tech'],
      description: 'Long quillons, short temper. No penalty in an off hand, and it strikes from there more often.',
    },
    { diceCount: 1, diceSides: 8, dmgBonus: 1, basePV: 8, maxPV: 11, hitBonus: 1, offhand: true }
  ),
  knife(
    {
      name: 'Obsidian Needle', color: '#a78bfa', weight: 1, valueDrams: 138, minDepth: 4, rarity: 'uncommon', lootTags: ['weapon', 'glass'],
      description: 'Volcanic glass pressed to a point you cannot see, only find.',
    },
    { diceCount: 2, diceSides: 5, dmgBonus: 2, basePV: 10, maxPV: 14, hitBonus: 3 }
  ),
  knife(
    {
      name: 'Flawless Crysteel Dirk', color: '#34d399', weight: 1.5, valueDrams: 156, minDepth: 5, rarity: 'common', lootTags: ['weapon', 'tech'],
      description: 'Emerald crystal grown around a hollow balance. No penalty in an off hand, and it strikes from there more often.',
    },
    { diceCount: 2, diceSides: 5, dmgBonus: 2, basePV: 10, maxPV: 14, hitBonus: 2, offhand: true }
  ),
];

const ARMOR: OutfitTemplate[] = [
  // Feet
  worn('feet', {
    name: 'Hide Boots', color: '#a16207', weight: 2, valueDrams: 15, minDepth: 0, rarity: 'common', lootTags: ['armor', 'organic', 'desert'],
    description: 'Double-stitched brine-cured hide. Nothing clever, and your toes stay where you left them.',
  }, { av: 1, dv: 0 }),
  worn('feet', {
    name: 'Trailwright Boots', color: '#d97706', weight: 2.5, valueDrams: 46, minDepth: 1, rarity: 'common', lootTags: ['armor', 'desert', 'trade'],
    description: 'Notched at the heel so the wearer can read their own tracks. A quarter less likely to get lost on the overworld.',
  }, { av: 1, dv: 0, wayfinding: 0.25 }),
  worn('feet', {
    name: 'Salt-Crust Waders', color: '#67e8f9', weight: 3, valueDrams: 72, minDepth: 2, rarity: 'common', lootTags: ['armor', 'brine'],
    description: 'Thigh-high, lacquered with old salt. Keeps out heat, cold and most opinions.',
  }, { av: 1, dv: 1, thermalResist: true }),
  worn('feet', {
    name: 'Dune-Reader Sandals', color: '#fde68a', weight: 1, valueDrams: 148, minDepth: 4, rarity: 'uncommon', lootTags: ['armor', 'desert', 'glass'],
    description: 'Glass-beaded soles that hum when north is wrong. Two fifths less likely to get lost, and light on the sand.',
  }, { av: 1, dv: 2, wayfinding: 0.4, moveSpeedBonus: 10 }),
  // Arms
  worn('arm', {
    name: 'Bowyer\'s Bracer', color: '#c2884f', weight: 1, valueDrams: 34, minDepth: 1, rarity: 'common', lootTags: ['armor', 'desert', 'bone'],
    description: 'Stiff horn on the inner arm to steady the draw or the stock. +1 to hit with missile weapons.',
  }, { av: 0, dv: 1, aimBonus: 1 }),
  worn('arm', {
    name: 'Sighting Gauntlet', color: '#7dd3fc', weight: 2, valueDrams: 112, minDepth: 3, rarity: 'uncommon', lootTags: ['armor', 'tech', 'salvage'],
    description: 'A folding wire sight riveted over the knuckles. +2 to hit with missile weapons.',
  }, { av: 1, dv: 0, aimBonus: 2 }),
  worn('arm', {
    name: 'Duelist\'s Cuff', color: '#f0abfc', weight: 1.5, valueDrams: 136, minDepth: 4, rarity: 'uncommon', lootTags: ['armor', 'trade'],
    description: 'Layered lamellar cut to turn the wrist, not stop the blade.',
  }, { av: 1, dv: 2 }),
  // Shields (held in a hand)
  worn('hand', {
    name: 'Barrel-Lid Shield', color: '#a8a29e', weight: 4, valueDrams: 18, minDepth: 0, rarity: 'common', lootTags: ['armor', 'salvage'],
    description: 'It says PICKLED EEL on the inside. It has stopped worse than eels. Held in a hand.',
  }, { av: 2, dv: -1 }),
  worn('hand', {
    name: 'Chitin Targe', color: '#84cc16', weight: 3, valueDrams: 48, minDepth: 1, rarity: 'common', lootTags: ['armor', 'organic', 'bone'],
    description: 'One beetle plate, one strap. Light enough to forget until it saves you. Held in a hand.',
  }, { av: 2, dv: 0 }),
  worn('hand', {
    name: 'Crysteel Kite', color: '#34d399', weight: 5, valueDrams: 188, minDepth: 5, rarity: 'common', lootTags: ['armor', 'tech'],
    description: 'A single emerald facet, taller than your arm. It rings for an hour after a good blow. Held in a hand.',
  }, { av: 5, dv: 1 }),
  // Body and head
  worn('body', {
    name: 'Quilted Salt-Jack', color: '#d6d3d1', weight: 7, valueDrams: 24, minDepth: 0, rarity: 'common', lootTags: ['armor', 'organic'],
    description: 'Sailcloth stuffed with rag and packed salt. Heavy when dry, unbearable when wet, and it works.',
  }, { av: 3, dv: -1 }),
  worn('body', {
    name: 'Drover\'s Long Coat', color: '#b45309', weight: 6, valueDrams: 54, minDepth: 1, rarity: 'common', lootTags: ['armor', 'desert', 'organic'],
    description: 'Boiled hide to the knee, split behind for riding. Moves when you do.',
  }, { av: 3, dv: 1 }),
  worn('body', {
    name: 'Fullerite Ringcoat', color: '#818cf8', weight: 10, valueDrams: 126, minDepth: 3, rarity: 'common', lootTags: ['armor', 'tech'],
    description: 'Ten thousand black rings, each one closed by hand. It pours on like water.',
  }, { av: 5, dv: 0 }),
  worn('head', {
    name: 'Wide-Brim Sun Hat', color: '#eab308', weight: 0.5, valueDrams: 22, minDepth: 0, rarity: 'common', lootTags: ['armor', 'desert', 'organic'],
    description: 'Woven reed over a damp band. Takes most of the thirst out of High Sun, and the chill off the night.',
  }, { av: 0, dv: 1, thermalResist: true }),
];

export const PHASE21_ITEMS: OutfitTemplate[] = [...MISSILES, ...SHORT_BLADES, ...ARMOR];
