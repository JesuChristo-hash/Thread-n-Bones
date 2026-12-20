/**
 * Phase 11.4: Weighted depth-band loot curves, biome/landmark identity,
 * trade goods, armor-slot parity, and Tinker Data Disks (pure, no engine imports).
 */

export type LootRarity = 'common' | 'uncommon' | 'rare' | 'vault';

export type LootTag =
  | 'salvage'
  | 'tech'
  | 'cyber'
  | 'energy'
  | 'organic'
  | 'tonic'
  | 'biohazard'
  | 'trade'
  | 'schematic'
  | 'armor'
  | 'weapon'
  | 'ammo'
  | 'gadget'
  | 'brine'
  | 'glass'
  | 'mental'
  | 'fungal'
  | 'bone'
  | 'desert';

export type LootSpawnMode = 'floor' | 'cache' | 'enemy' | 'merchant';

export interface LootTemplateLike {
  name: string;
  kind: 'weapon' | 'armor' | 'consumable' | 'waterskin' | 'relic' | 'limb' | 'ammo';
  slot?: string;
  minDepth: number;
  valueDrams: number;
  isTradeGood?: boolean;
  isPickaxe?: boolean;
  isVibro?: boolean;
  isSprayABrain?: boolean;
  isEatersNectar?: boolean;
  isBrainBrine?: boolean;
  isOntologicalAnchor?: boolean;
  isCloningDraught?: boolean;
  isMetamorphicPolygel?: boolean;
  isCreditWedge?: boolean;
  exoticPhial?: string;
  /** Phase 13.2: utility vessels are kind 'waterskin' but trade and drop like gear. */
  vesselKind?: string;
  ammoKind?: string;
  ingredientKind?: string;
  recoilerKind?: string;
  cyberneticId?: string;
  tonicKind?: string;
  grenadeKind?: string;
  powerCell?: string;
  gadgetKind?: string;
  dataDiskRecipeId?: string;
  maBonus?: number;
  intBonus?: number;
  wilBonus?: number;
  touBonus?: number;
  agiBonus?: number;
  strBonus?: number;
  fovBonus?: number;
  egoBonus?: number;
  respirator?: boolean;
  thermalResist?: boolean;
  consumableEffect?: string;
  rarity?: LootRarity;
  lootTags?: LootTag[];
}

export interface Phase11TradeGoodTemplate {
  name: string;
  kind: 'relic';
  glyph: string;
  color: string;
  weight: number;
  isTradeGood: true;
  valueDrams: number;
  minDepth: number;
  rarity: LootRarity;
  lootTags: LootTag[];
  description: string;
}

export interface Phase11ArmorTemplate {
  name: string;
  kind: 'armor';
  slot: 'head' | 'face' | 'body' | 'arm' | 'feet' | 'back';
  glyph: string;
  color: string;
  av: number;
  dv: number;
  respirator?: boolean;
  weight?: number;
  valueDrams: number;
  minDepth: number;
  rarity?: LootRarity;
  lootTags?: LootTag[];
  description: string;
}

export interface Phase11DataDiskTemplate {
  name: string;
  kind: 'consumable';
  glyph: string;
  color: string;
  weight: number;
  dataDiskRecipeId: 'acid_grenade' | 'energy_cells' | 'oakhaven_recoiler' | 'spray_a_brain';
  valueDrams: number;
  minDepth: number;
  rarity: LootRarity;
  lootTags: LootTag[];
  description: string;
}

/** Depth-scaled fixed-value haulables for Phase 11.2's 100%-value barter ledger. */
export const PHASE11_TRADE_GOODS: Phase11TradeGoodTemplate[] = [
  {
    name: 'Fossilized Amber',
    kind: 'relic',
    glyph: '*',
    color: '#f59e0b',
    weight: 0.3,
    isTradeGood: true,
    valueDrams: 25,
    minDepth: 0,
    rarity: 'common',
    lootTags: ['trade', 'organic'],
    description: 'Trade good (0.3 lbs). Ancient resin trapping prehistoric spores; always trades at 25 drams.',
  },
  {
    name: 'Stamped Sultanate Coin',
    kind: 'relic',
    glyph: '$',
    color: '#fbbf24',
    weight: 0.1,
    isTradeGood: true,
    valueDrams: 40,
    minDepth: 1,
    rarity: 'common',
    lootTags: ['trade', 'salvage'],
    description: 'Trade good (0.1 lbs). Minted brass-alloy token honored at face value (40 drams) by every caravan.',
  },
  {
    name: 'Gold Nugget',
    kind: 'relic',
    glyph: '$',
    color: '#fde047',
    weight: 0.5,
    isTradeGood: true,
    valueDrams: 100,
    minDepth: 2,
    rarity: 'uncommon',
    lootTags: ['trade', 'salvage'],
    description: 'Trade good (0.5 lbs). Dense river-washed bullion that always buys and sells for 100 drams.',
  },
  {
    name: 'Carved Alabaster Idol',
    kind: 'relic',
    glyph: '&',
    color: '#f1f5f9',
    weight: 1.0,
    isTradeGood: true,
    valueDrams: 160,
    minDepth: 2,
    rarity: 'uncommon',
    lootTags: ['trade'],
    description: 'Trade good (1.0 lbs). Pre-collapse shrine votive prized by collectors at a fixed 160 drams.',
  },
  {
    name: 'Chrome Filigree Medallion',
    kind: 'relic',
    glyph: '$',
    color: '#38bdf8',
    weight: 0.3,
    isTradeGood: true,
    valueDrams: 220,
    minDepth: 3,
    rarity: 'uncommon',
    lootTags: ['trade', 'tech'],
    description: 'Trade good (0.3 lbs). Micro-etched Eater seal worth an unshakeable 220 drams.',
  },
  {
    name: 'Sovereign Electrum Ingot',
    kind: 'relic',
    glyph: '=',
    color: '#fef08a',
    weight: 1.2,
    isTradeGood: true,
    valueDrams: 340,
    minDepth: 4,
    rarity: 'uncommon',
    lootTags: ['trade', 'tech'],
    description: 'Trade good (1.2 lbs). Vault-grade gold-silver bar exchanging cleanly at 340 drams.',
  },
  {
    name: 'Star-Sapphire Cabochon',
    kind: 'relic',
    glyph: '*',
    color: '#818cf8',
    weight: 0.1,
    isTradeGood: true,
    valueDrams: 480,
    minDepth: 5,
    rarity: 'rare',
    lootTags: ['trade'],
    description: 'Trade good (0.1 lbs). Feather-light asteriated gem always valued at 480 drams.',
  },
  {
    name: 'Prism-Cut Sunstone',
    kind: 'relic',
    glyph: '*',
    color: '#e879f9',
    weight: 0.1,
    isTradeGood: true,
    valueDrams: 650,
    minDepth: 6,
    rarity: 'rare',
    lootTags: ['trade', 'energy'],
    description: 'Trade good (0.1 lbs). Abyssal optical crystal humming with trapped light; trades flat at 650 drams.',
  },
];

/** Mid-to-late armor coverage closing slot gaps across head, face, body, arm, feet, and back. */
export const PHASE11_ARMOR_PARITY: Phase11ArmorTemplate[] = [
  // Head (closes d=2, d=3, d=4)
  {
    name: 'Carbide Greathelm',
    kind: 'armor',
    slot: 'head',
    glyph: '^',
    color: '#94a3b8',
    av: 2,
    dv: -1,
    weight: 5,
    valueDrams: 62,
    minDepth: 2,
    lootTags: ['armor', 'salvage'],
    description: 'Riveted carbide bucket helm with narrow sighting slits.',
  },
  {
    name: 'Fullerite Casque',
    kind: 'armor',
    slot: 'head',
    glyph: '^',
    color: '#38bdf8',
    av: 3,
    dv: -1,
    weight: 4.5,
    valueDrams: 95,
    minDepth: 3,
    lootTags: ['armor', 'tech'],
    description: 'Carbon-lattice dome forged to turn heavy rifle slugs.',
  },
  {
    name: 'Crysteel Visored Helm',
    kind: 'armor',
    slot: 'head',
    glyph: '^',
    color: '#34d399',
    av: 3,
    dv: 1,
    weight: 4,
    valueDrams: 125,
    minDepth: 4,
    lootTags: ['armor', 'tech'],
    description: 'Faceted emerald-steel helm balanced for unobstructed footwork; the visor widens your read of a feint (+1 DV).',
  },

  // Face (closes d=1, d=3, d=5, d=6)
  {
    name: 'Filter Respirator Mask',
    kind: 'armor',
    slot: 'face',
    glyph: '[',
    color: '#a3e635',
    av: 1,
    dv: 0,
    respirator: true,
    weight: 1.5,
    valueDrams: 42,
    minDepth: 1,
    lootTags: ['armor', 'salvage', 'biohazard'],
    description: 'Charcoal-baffled salvage mask favored by Golgotha scavengers.',
  },
  {
    name: 'Fullerite Half-Mask',
    kind: 'armor',
    slot: 'face',
    glyph: '[',
    color: '#38bdf8',
    av: 2,
    dv: 0,
    weight: 2,
    valueDrams: 88,
    minDepth: 3,
    lootTags: ['armor', 'tech'],
    description: 'Segmented fullerite jawplate shielding the lower face without hampering sight.',
  },
  {
    name: 'Crysteel Lattice Visor',
    kind: 'armor',
    slot: 'face',
    glyph: '[',
    color: '#34d399',
    av: 2,
    dv: 1,
    weight: 1.5,
    valueDrams: 145,
    minDepth: 5,
    lootTags: ['armor', 'tech'],
    description: 'Refractive crysteel faceplate that breaks up enemy aim.',
  },
  {
    name: 'Zetachrome Facemask',
    kind: 'armor',
    slot: 'face',
    glyph: '[',
    color: '#e879f9',
    av: 3,
    dv: 1,
    weight: 1.5,
    valueDrams: 190,
    minDepth: 6,
    rarity: 'uncommon',
    lootTags: ['armor', 'tech', 'energy'],
    description: 'Prismatic Eater war-mask bent from a single wafer of zetachrome.',
  },

  // Body (closes d=4)
  {
    name: 'Crysteel Brigandine',
    kind: 'armor',
    slot: 'body',
    glyph: '[',
    color: '#34d399',
    av: 5,
    dv: 0,
    weight: 9,
    valueDrams: 145,
    minDepth: 4,
    lootTags: ['armor', 'tech'],
    description: 'Overlapping crysteel scales sewn into reinforced canvas—solid defense with zero dodge drag, and the lightest 5 AV coat there is.',
  },

  // Arm (closes d=1, d=2, d=5, d=6)
  {
    name: 'Carbide Vambraces',
    kind: 'armor',
    slot: 'arm',
    glyph: '[',
    color: '#94a3b8',
    av: 2,
    dv: -1,
    weight: 3,
    valueDrams: 38,
    minDepth: 1,
    lootTags: ['armor', 'salvage'],
    description: 'Strapped carbide forearm guards hammered out of conduit plating.',
  },
  {
    name: 'Fullerite Gauntlets',
    kind: 'armor',
    slot: 'arm',
    glyph: '[',
    color: '#38bdf8',
    av: 2,
    dv: 0,
    weight: 3.5,
    valueDrams: 74,
    minDepth: 2,
    lootTags: ['armor', 'tech'],
    description: 'Articulated fullerite knuckle-plates built to parry heavy cleavers.',
  },
  {
    name: 'Crysteel Pauldrons',
    kind: 'armor',
    slot: 'arm',
    glyph: '[',
    color: '#34d399',
    av: 3,
    dv: 0,
    weight: 4,
    valueDrams: 140,
    minDepth: 5,
    lootTags: ['armor', 'tech'],
    description: 'Glassy green shoulder-and-arm guards that shed glancing blows.',
  },
  {
    name: 'Zetachrome Bracers',
    kind: 'armor',
    slot: 'arm',
    glyph: '[',
    color: '#e879f9',
    av: 3,
    dv: 1,
    weight: 3,
    valueDrams: 185,
    minDepth: 6,
    rarity: 'uncommon',
    lootTags: ['armor', 'tech', 'energy'],
    description: 'Iridescent cuff-shields humming with micro-deflector filaments.',
  },

  // Feet (closes d=1, d=3, d=5)
  {
    name: 'Carbide Greaves',
    kind: 'armor',
    slot: 'feet',
    glyph: '[',
    color: '#94a3b8',
    av: 2,
    dv: -1,
    weight: 4,
    valueDrams: 40,
    minDepth: 1,
    lootTags: ['armor', 'salvage'],
    description: 'Shin-plated salvage boots built for jagged rubble and scrap heaps.',
  },
  {
    name: 'Fullerite Sabatons',
    kind: 'armor',
    slot: 'feet',
    glyph: '[',
    color: '#38bdf8',
    av: 2,
    dv: 0,
    weight: 4,
    valueDrams: 92,
    minDepth: 3,
    lootTags: ['armor', 'tech'],
    description: 'Shock-absorbing fullerite boots with reinforced toe caps.',
  },
  {
    name: 'Crysteel Stride-Boots',
    kind: 'armor',
    slot: 'feet',
    glyph: '[',
    color: '#34d399',
    av: 2,
    dv: 1,
    weight: 3.5,
    valueDrams: 148,
    minDepth: 5,
    lootTags: ['armor', 'tech'],
    description: 'Whisper-light crysteel footwear engineered for swift footing in deep strata.',
  },

  // Back (closes d=1, d=5, d=6)
  {
    name: 'Salt-Hide Duster',
    kind: 'armor',
    slot: 'back',
    glyph: ')',
    color: '#d6d3d1',
    av: 1,
    dv: 1,
    weight: 3,
    valueDrams: 44,
    minDepth: 1,
    lootTags: ['armor', 'organic'],
    description: 'Brine-cured traveler coat that shrugs off windblown grit and shallow cuts.',
  },
  {
    name: 'Crysteel Lamellar Cape',
    kind: 'armor',
    slot: 'back',
    glyph: ')',
    color: '#34d399',
    av: 3,
    dv: 1,
    weight: 4,
    valueDrams: 155,
    minDepth: 5,
    lootTags: ['armor', 'tech'],
    description: 'Shimmering mantle woven with crysteel micro-plates that turn flank strikes (+3 AV, +1 DV).',
  },
  {
    name: 'Zetachrome Mantle',
    kind: 'armor',
    slot: 'back',
    glyph: ')',
    color: '#e879f9',
    av: 3,
    dv: 2,
    weight: 3.5,
    valueDrams: 210,
    minDepth: 6,
    rarity: 'uncommon',
    lootTags: ['armor', 'tech', 'energy'],
    description: 'Liquid-violet Eater cloak that ripples out of phase with incoming blades.',
  },
];

/** Lootable / buyable schematics teaching Tier 2 & Tier 3 Tinkering recipes (respecting 11.1 INT gates). */
export const PHASE11_DATA_DISKS: Phase11DataDiskTemplate[] = [
  {
    name: 'Data Disk: Acid Grenade',
    kind: 'consumable',
    glyph: '=',
    color: '#38bdf8',
    weight: 0.2,
    dataDiskRecipeId: 'acid_grenade',
    valueDrams: 45,
    minDepth: 1,
    rarity: 'uncommon',
    lootTags: ['schematic', 'tech', 'biohazard'],
    description: 'Optical schematic wafer. Use to learn the Acid Grenade blueprint (Tinker Tier 2, INT 16).',
  },
  {
    name: 'Data Disk: Energy Cells',
    kind: 'consumable',
    glyph: '=',
    color: '#38bdf8',
    weight: 0.2,
    dataDiskRecipeId: 'energy_cells',
    valueDrams: 55,
    minDepth: 1,
    rarity: 'uncommon',
    lootTags: ['schematic', 'tech', 'energy'],
    description: 'Optical schematic wafer. Use to learn the Energy Cells blueprint (Tinker Tier 2, INT 16).',
  },
  {
    name: 'Data Disk: Oakhaven Recoiler',
    kind: 'consumable',
    glyph: '=',
    color: '#c084fc',
    weight: 0.2,
    dataDiskRecipeId: 'oakhaven_recoiler',
    valueDrams: 110,
    minDepth: 3,
    rarity: 'rare',
    lootTags: ['schematic', 'tech', 'energy'],
    description: 'High-density schematic wafer. Use to learn the Oakhaven Recoiler blueprint (Tinker Tier 3, INT 20).',
  },
  {
    name: 'Data Disk: Spray-a-Brain',
    kind: 'consumable',
    glyph: '=',
    color: '#c084fc',
    weight: 0.2,
    dataDiskRecipeId: 'spray_a_brain',
    valueDrams: 120,
    minDepth: 3,
    rarity: 'rare',
    lootTags: ['schematic', 'tech', 'biohazard'],
    description: 'High-density schematic wafer. Use to learn the Spray-a-Brain blueprint (Tinker Tier 3, INT 20).',
  },
];

export function classifyItemRarity(tpl: LootTemplateLike): LootRarity {
  if (tpl.rarity) return tpl.rarity;
  if (
    tpl.isEatersNectar ||
    tpl.isBrainBrine ||
    tpl.isMetamorphicPolygel ||
    tpl.isCloningDraught ||
    tpl.exoticPhial === 'cloning_draught' ||
    tpl.exoticPhial === 'neutron_flux' ||
    tpl.exoticPhial === 'warm_static'
  ) {
    return 'vault';
  }
  if (
    tpl.grenadeKind === 'emp' ||
    tpl.grenadeKind === 'vortex' ||
    tpl.grenadeKind === 'normality' ||
    tpl.isSprayABrain ||
    Boolean(tpl.cyberneticId) ||
    tpl.isCreditWedge ||
    tpl.isOntologicalAnchor ||
    tpl.gadgetKind === 'force_bracelet' ||
    tpl.exoticPhial === 'lava'
  ) {
    return 'rare';
  }
  if (
    Boolean(tpl.dataDiskRecipeId) ||
    Boolean(tpl.powerCell) ||
    tpl.isVibro ||
    Boolean(tpl.gadgetKind) ||
    (tpl.isTradeGood && tpl.minDepth >= 2)
  ) {
    return 'uncommon';
  }
  return 'common';
}

export function classifyItemTags(tpl: LootTemplateLike): LootTag[] {
  const tags = new Set<LootTag>(tpl.lootTags ?? []);
  const n = tpl.name.toLowerCase();

  if (tpl.isTradeGood) tags.add('trade');
  if (tpl.dataDiskRecipeId) {
    tags.add('schematic');
    tags.add('tech');
  }
  if (tpl.kind === 'armor') tags.add('armor');
  if (tpl.kind === 'weapon') tags.add('weapon');
  if (tpl.kind === 'ammo') tags.add('ammo');
  if (tpl.gadgetKind) {
    tags.add('gadget');
    tags.add('tech');
  }
  if (tpl.cyberneticId || tpl.isCreditWedge) {
    tags.add('cyber');
    tags.add('tech');
  }
  if (
    tpl.ammoKind === 'cell' ||
    tpl.powerCell ||
    tpl.isVibro ||
    /laser|electro|phase|eigen|zetachrome|thermo-weave|hydraulic|chrono|recoiler|emp|vortex|normality/.test(n)
  ) {
    tags.add('energy');
    tags.add('tech');
  }
  if (
    tpl.isPickaxe ||
    tpl.ammoKind === 'slug' ||
    /copper|iron|bronze|carbide|lead|portable wall|buckler|automaton|mining/.test(n)
  ) {
    tags.add('salvage');
  }
  if (
    tpl.ingredientKind ||
    tpl.tonicKind ||
    /fungus|bark|jerky|salt|chitin|ape-fur|bone|leather|snapjaw|stalker/.test(n)
  ) {
    tags.add('organic');
  }
  if (tpl.tonicKind) tags.add('tonic');
  if (tpl.respirator) tags.add('biohazard');
  if (tpl.maBonus || tpl.intBonus || tpl.wilBonus || tpl.egoBonus) tags.add('mental');
  if (
    tpl.grenadeKind === 'acid' ||
    tpl.grenadeKind === 'brine' ||
    tpl.exoticPhial ||
    tpl.isSprayABrain ||
    tpl.isBrainBrine ||
    /acid|sludge|caustic|respirator|corpus/.test(n)
  ) {
    tags.add('biohazard');
  }

  return [...tags];
}

export const BIOME_TAG_WEIGHTS: Record<string, Partial<Record<LootTag, number>>> = {
  kiln_ruins: { tech: 2.1, energy: 1.9, cyber: 2.0, schematic: 2.0, trade: 1.35, mental: 1.55 },
  banana_grove: { organic: 2.6, tonic: 2.4, trade: 1.35, mental: 1.25 },
  fungal_marshes: { fungal: 3.3, organic: 2.1, tonic: 2.0, biohazard: 1.9 },
  salt_dunes: { desert: 3.1, trade: 1.9, salvage: 1.4, mental: 1.25 },
  mountains: { desert: 2.0, trade: 1.8, armor: 1.5, salvage: 1.45, mental: 1.35 },
  bone_jungle: { bone: 3.2, organic: 1.85, weapon: 1.4, tonic: 1.35 },
  river: { brine: 1.9, organic: 1.75, trade: 1.55, tonic: 1.4 },
  settlement: { trade: 1.45, salvage: 1.3, mental: 1.25 },
  brine_reef: { brine: 3.5, energy: 1.8, trade: 1.95, salvage: 1.5, tonic: 1.45 },
  glass_steppe: { glass: 3.5, tech: 1.95, energy: 1.85, mental: 1.55, armor: 1.45 },
  salt_canyons: { desert: 2.7, salvage: 1.95, ammo: 1.7, weapon: 1.5, trade: 1.4 },
};

export const LANDMARK_TAG_WEIGHTS: Record<string, Partial<Record<LootTag, number>>> = {
  rust_wells: { salvage: 3.0, ammo: 2.1, energy: 1.7, cyber: 1.75, schematic: 2.0 },
  golgotha_pit: { biohazard: 2.9, salvage: 2.15, cyber: 1.85, schematic: 1.8, fungal: 1.65 },
  spindle_spire: { tech: 2.6, cyber: 2.7, energy: 2.4, schematic: 2.2, mental: 2.1, glass: 1.6 },
};

const RARITY_WEIGHTS: Record<LootSpawnMode, Record<LootRarity, number>> = {
  floor: { common: 1.0, uncommon: 0.55, rare: 0.16, vault: 0.03 },
  enemy: { common: 1.0, uncommon: 0.48, rare: 0.12, vault: 0.02 },
  cache: { common: 0.35, uncommon: 1.0, rare: 1.55, vault: 0.95 },
  merchant: { common: 1.0, uncommon: 0.72, rare: 0.24, vault: 0.035 },
};

function maxTagBias(tags: LootTag[], table?: Partial<Record<LootTag, number>>): number {
  if (!table || tags.length === 0) return 1;
  let best = 1;
  for (const tag of tags) {
    const mult = table[tag];
    if (mult !== undefined && mult > best) best = mult;
  }
  return best;
}

function isEvergreenUtility(tpl: LootTemplateLike): boolean {
  return (
    tpl.kind === 'ammo' ||
    tpl.tonicKind === 'salve' ||
    tpl.tonicKind === 'ubernostrum' ||
    tpl.tonicKind === 'cure' ||
    Boolean(tpl.ingredientKind)
  );
}

export interface LootWeightOptions {
  depth: number;
  biome?: string;
  landmarkId?: string;
  tagBoosts?: Partial<Record<LootTag, number>>;
  mode: LootSpawnMode;
}

export function computeLootWeight(tpl: LootTemplateLike, opts: LootWeightOptions): number {
  const { depth, biome, landmarkId, tagBoosts, mode } = opts;
  const rarity = classifyItemRarity(tpl);

  if (mode === 'merchant') {
    if (tpl.minDepth > depth || (tpl.kind === 'waterskin' && !tpl.vesselKind) || tpl.kind === 'ammo') return 0;
  } else if (mode === 'cache') {
    if (tpl.minDepth > depth + 2) return 0;
    const minCacheDepth = Math.min(2, depth);
    if (tpl.minDepth < minCacheDepth && rarity !== 'vault' && !tpl.dataDiskRecipeId) return 0;
    const cacheEligible =
      tpl.kind === 'weapon' ||
      tpl.kind === 'armor' ||
      Boolean(tpl.cyberneticId) ||
      Boolean(tpl.dataDiskRecipeId) ||
      Boolean(tpl.isTradeGood) ||
      rarity === 'rare' ||
      rarity === 'vault';
    if (!cacheEligible) return 0;
  } else {
    if (tpl.minDepth > depth) return 0;
  }

  // Depth-band progression curve (cap effective depth at 6 so Endless Abyss doesn't deflate apex Zetachrome)
  const effectiveDepth = Math.min(depth, 6);
  const delta = effectiveDepth - tpl.minDepth;
  let depthWeight = 1;
  if (mode === 'cache') {
    depthWeight = delta <= 0 ? 1.5 : delta === 1 ? 1.15 : Math.max(0.25, Math.pow(0.6, delta - 1));
  } else if (delta <= 0) {
    depthWeight = 1.45;
  } else if (delta === 1) {
    depthWeight = 1.0;
  } else if (isEvergreenUtility(tpl)) {
    depthWeight = Math.max(0.08, Math.pow(0.56, delta - 1));
  } else {
    depthWeight = Math.max(0.004, Math.pow(0.35, delta - 1));
  }

  // Canteens shouldn't crowd deep dungeon floors
  if (tpl.kind === 'waterskin' && !tpl.vesselKind && depth >= 2 && mode !== 'merchant') {
    depthWeight *= 0.25;
  }

  const rarityMult = RARITY_WEIGHTS[mode][rarity];
  const tags = classifyItemTags(tpl);
  const biomeMult = maxTagBias(tags, biome ? BIOME_TAG_WEIGHTS[biome] : undefined);
  const landmarkMult = maxTagBias(tags, landmarkId ? LANDMARK_TAG_WEIGHTS[landmarkId] : undefined);
  // Named landmarks override the host biome's primary bias so host tags don't drown out signature loot.
  const identityMult = landmarkId
    ? Math.max(landmarkMult, 1 + (biomeMult - 1) * 0.3)
    : biomeMult;

  const merchantMult = tagBoosts ? maxTagBias(tags, tagBoosts) : 1;
  return depthWeight * rarityMult * identityMult * merchantMult;
}

export function weightedPick<T>(items: T[], weightFn: (item: T) => number, randFn: () => number): T | undefined {
  if (items.length === 0) return undefined;
  let total = 0;
  const weights = new Array<number>(items.length);
  for (let i = 0; i < items.length; i++) {
    const w = Math.max(0, weightFn(items[i]));
    weights[i] = w;
    total += w;
  }
  if (total <= 0) {
    return items[Math.floor(randFn() * items.length) % items.length];
  }
  let roll = randFn() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
}

// ============================================================================
// Phase 13.1: Floor loot density & searchable containers
// ============================================================================

/**
 * settlement = town centre surface (owned gear lives in stalls/merchants), standard = wilds & strata,
 * ruins = landmarks, historic sites, kiln ruins and the depth-5+ Sultan vault / Abyss.
 */
export type FloorLootProfile = 'settlement' | 'standard' | 'ruins';

export interface FloorLootBudget {
  looseMin: number;
  looseMax: number;
  containerMin: number;
  containerMax: number;
}

/**
 * Pre-13.1 every stratum rolled a flat 5-8 loose items (mean 6.5). Loose clutter is now trimmed and
 * most of that budget sits inside containers (each spills 1-3 'floor'-mode items, mean 1.95):
 * standard ~2.5 loose + ~3.9 contained = ~6.4; ruins ~4 + ~2.9 = ~6.9; town centres ~1.5 loose.
 */
export const FLOOR_LOOT_BUDGETS: Record<FloorLootProfile, FloorLootBudget> = {
  settlement: { looseMin: 1, looseMax: 2, containerMin: 0, containerMax: 0 },
  standard: { looseMin: 2, looseMax: 3, containerMin: 1, containerMax: 3 },
  ruins: { looseMin: 3, looseMax: 5, containerMin: 1, containerMax: 2 },
};

export interface FloorLootContext {
  depth: number;
  biome?: string;
  landmarkId?: string;
  isHistoricSite?: boolean;
}

export function getFloorLootProfile(ctx: FloorLootContext): FloorLootProfile {
  if (ctx.depth === 0 && ctx.biome === 'settlement') return 'settlement';
  // Strata vault rooms already carry guaranteed hidden caches, so a vault door alone doesn't upgrade the floor.
  if (ctx.landmarkId || ctx.isHistoricSite || ctx.biome === 'kiln_ruins' || ctx.depth >= 5) {
    return 'ruins';
  }
  return 'standard';
}

export function getFloorLootBudget(ctx: FloorLootContext): FloorLootBudget {
  return FLOOR_LOOT_BUDGETS[getFloorLootProfile(ctx)];
}

/** Items one container spills: 1 (30%), 2 (45%), 3 (25%). */
export function rollContainerSpillCount(randFn: () => number): number {
  const r = randFn();
  return r < 0.3 ? 1 : r < 0.75 ? 2 : 3;
}

/** 'shelf' is household furniture: only furnishHomes fills it, pickDungeonContainerKind never rolls it. */
export type DungeonContainerKind = 'chest' | 'locker' | 'scav_pack' | 'urn' | 'shelf';

export const DUNGEON_CONTAINER_META: Record<
  DungeonContainerKind,
  { name: string; openLine: string; emptyLine: string }
> = {
  chest: {
    name: 'Iron-Bound Chest',
    openLine: 'You pry back the iron-bound lid.',
    emptyLine: 'The chest holds only dust and a smell of old oil.',
  },
  locker: {
    name: 'Rusted Locker',
    openLine: 'The rusted locker door shrieks open.',
    emptyLine: 'The locker is empty except for a stencilled number nobody remembers.',
  },
  scav_pack: {
    name: 'Scavenger Pack',
    openLine: 'You unbuckle the abandoned scavenger pack.',
    emptyLine: 'The pack has been picked clean by someone faster.',
  },
  urn: {
    name: 'Sealed Urn',
    openLine: 'You crack the wax seal on the urn.',
    emptyLine: 'The urn is full of fine grey ash and nothing else.',
  },
  shelf: {
    name: 'Pot Shelf',
    openLine: 'You feel along the shelf behind the pots.',
    emptyLine: 'Pots, a chipped ladle, and no reason to keep looking.',
  },
};

/** Container dressing by place: packs and urns in the wilds, lockers in ruins, chests down deep. */
export function pickDungeonContainerKind(
  randFn: () => number,
  ctx: { depth: number; biome?: string; profile: FloorLootProfile }
): DungeonContainerKind {
  const r = randFn();
  if (ctx.profile === 'ruins') return r < 0.45 ? 'locker' : r < 0.8 ? 'chest' : 'urn';
  if (ctx.depth === 0) return r < 0.55 ? 'scav_pack' : r < 0.85 ? 'urn' : 'chest';
  if (ctx.depth >= 3) return r < 0.45 ? 'chest' : r < 0.75 ? 'locker' : 'urn';
  return r < 0.35 ? 'urn' : r < 0.65 ? 'scav_pack' : r < 0.85 ? 'chest' : 'locker';
}
