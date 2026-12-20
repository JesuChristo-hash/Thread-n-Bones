export type LiquidKind =
  | 'water'
  | 'brackish_water'
  | 'blood'
  | 'oil'
  | 'acid'
  | 'cloning_draught'
  | 'neutron_flux'
  | 'lava'
  | 'warm_static';

export type LiquidMixture = Partial<Record<LiquidKind, number>>;

export interface TileLiquid {
  kind: LiquidKind;
  drams: number;
  mixture?: LiquidMixture;
}

export interface LiquidDef {
  id: LiquidKind;
  label: string;
  shortLabel: string;
  color: string;
  exotic: boolean;
  description: string;
}

export const ALL_LIQUID_KINDS: LiquidKind[] = [
  'water',
  'brackish_water',
  'oil',
  'acid',
  'blood',
  'cloning_draught',
  'neutron_flux',
  'lava',
  'warm_static',
];

export const LIQUID_DEFS: Record<LiquidKind, LiquidDef> = {
  water: {
    id: 'water',
    label: 'Fresh Water',
    shortLabel: 'Water',
    color: '#38bdf8',
    exotic: false,
    description: 'Life-giving currency. Extinguishes fire and solidifies lava.',
  },
  brackish_water: {
    id: 'brackish_water',
    label: 'Brackish Water',
    shortLabel: 'Brackish',
    color: '#6b8f71',
    exotic: false,
    description: 'Salt-sour and silty. Douses fire like any water, but drinking it parches more than it slakes. Boil it down at a campfire.',
  },
  oil: {
    id: 'oil',
    label: 'Crude Oil',
    shortLabel: 'Oil',
    color: '#475569',
    exotic: false,
    description: 'Flammable slick. Ignites rapidly into spreading fire.',
  },
  acid: {
    id: 'acid',
    label: 'Corrosive Acid',
    shortLabel: 'Acid',
    color: '#a3e635',
    exotic: false,
    description: 'Eats through flesh and armor on contact.',
  },
  blood: {
    id: 'blood',
    label: 'Blood',
    shortLabel: 'Blood',
    color: '#dc2626',
    exotic: false,
    description: 'Spilled crimson. Inert on its own, slick underfoot.',
  },
  cloning_draught: {
    id: 'cloning_draught',
    label: 'Cloning Draught',
    shortLabel: 'Clone',
    color: '#f472b6',
    exotic: true,
    description: 'Iridescent pink serum. Poured on any creature, spawns a live twin with duplicated stock.',
  },
  neutron_flux: {
    id: 'neutron_flux',
    label: 'Neutron Flux',
    shortLabel: 'Flux',
    color: '#e879f9',
    exotic: true,
    description: 'Dense degenerate matter. +1 permanent AV on self (15% collapse), or detonates on impact.',
  },
  lava: {
    id: 'lava',
    label: 'Molten Lava',
    shortLabel: 'Lava',
    color: '#f97316',
    exotic: true,
    description: 'Incandescent magma. Burns everything; cools into walkable shale when doused.',
  },
  warm_static: {
    id: 'warm_static',
    label: 'Warm Static',
    shortLabel: 'Static',
    color: '#2dd4bf',
    exotic: true,
    description: 'Entropic liquid glitch. Scrambles tiles, transmutes items, and mutates creatures.',
  },
};

export function normalizeMixture(liquid: TileLiquid | null | undefined): LiquidMixture {
  if (!liquid) return {};
  if (liquid.mixture && Object.keys(liquid.mixture).length > 0) {
    const clean: LiquidMixture = {};
    for (const [k, v] of Object.entries(liquid.mixture)) {
      if (typeof v === 'number' && v > 0) {
        clean[k as LiquidKind] = Math.round(v * 10) / 10;
      }
    }
    if (Object.keys(clean).length > 0) return clean;
  }
  return { [liquid.kind]: Math.max(1, liquid.drams || 1) };
}

export function getDominantLiquid(mix: LiquidMixture): LiquidKind {
  let best: LiquidKind = 'water';
  let bestScore = -1;
  for (const [k, v] of Object.entries(mix)) {
    if (!v || v <= 0) continue;
    const lk = k as LiquidKind;
    // Exotic liquids assert visual dominance slightly over plain water/blood
    const score = v + (LIQUID_DEFS[lk]?.exotic ? 0.5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = lk;
    }
  }
  return best;
}

export function addLiquidToPool(
  existing: TileLiquid | null | undefined,
  kind: LiquidKind,
  drams: number
): TileLiquid {
  const mix = normalizeMixture(existing);
  mix[kind] = Math.round(((mix[kind] ?? 0) + drams) * 10) / 10;
  let total = 0;
  for (const v of Object.values(mix)) {
    if (typeof v === 'number' && v > 0) total += v;
  }
  return {
    kind: getDominantLiquid(mix),
    drams: Math.round(total * 10) / 10,
    mixture: mix,
  };
}

export function getMixtureSummary(liquid: TileLiquid | null | undefined): string {
  if (!liquid) return '';
  const mix = normalizeMixture(liquid);
  const entries = Object.entries(mix)
    .filter(([, v]) => typeof v === 'number' && v > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  if (entries.length === 0) return '';
  const total = Math.round(entries.reduce((s, [, v]) => s + (v ?? 0), 0) * 10) / 10;
  if (entries.length === 1) {
    const def = LIQUID_DEFS[entries[0][0] as LiquidKind];
    return `${total} drams of ${def?.label.toLowerCase() ?? entries[0][0]}`;
  }
  const primary = LIQUID_DEFS[entries[0][0] as LiquidKind]?.label.toLowerCase() ?? entries[0][0];
  const secondary = LIQUID_DEFS[entries[1][0] as LiquidKind]?.shortLabel.toLowerCase() ?? entries[1][0];
  return `${total} drams of ${secondary}-diluted ${primary}`;
}

export function getLiquidColor(liquid: TileLiquid | null | undefined): string {
  if (!liquid) return '#38bdf8';
  return LIQUID_DEFS[liquid.kind]?.color ?? '#38bdf8';
}

export function isConductiveLiquid(liquid: TileLiquid | null | undefined): boolean {
  if (!liquid || liquid.drams <= 0) return false;
  const mix = normalizeMixture(liquid);
  return (mix.water ?? 0) > 0 || (mix.brackish_water ?? 0) > 0 || (mix.blood ?? 0) > 0 || (mix.acid ?? 0) > 0;
}

/** Water in the physical sense: it douses fire, cools lava, freezes and conducts. Says nothing about drinking. */
export function isWaterLike(kind: LiquidKind | null | undefined): boolean {
  return kind === 'water' || kind === 'brackish_water';
}

/** Only fresh water slakes thirst and joins the hydration/currency ledger (`player.waterDrams`). */
export function isPotableLiquid(kind: LiquidKind | null | undefined): boolean {
  return kind === 'water';
}

/** Fresh drams a campfire boil recovers from brackish drams: half, rounded down, salt and silt left behind. */
export function getBoiledYield(brackishDrams: number): number {
  return Math.max(0, Math.floor(brackishDrams / 2));
}

// ── Phase 13.2: utility vessels ─────────────────────────────────────────────────
// A vessel is an inventory item (kind 'waterskin' + `vesselKind`) that carries one liquid at a time.
// `player.waterDrams` stays the hydration/currency ledger; vessels are the tactical liquid kit.

export type VesselKind = 'waterskin' | 'alloy_canteen' | 'glass_phial' | 'lead_thermos';

export interface VesselDef {
  id: VesselKind;
  label: string;
  capacity: number;
  /** Empty weight in lbs; contents add 0.25 lbs per dram. */
  tare: number;
  valueDrams: number;
  glyph: string;
  color: string;
  /** Short trait badge shown in the pack. */
  trait: string;
  /** Can be hurled at range; bursts on impact for a stronger splash. */
  shatters: boolean;
  safe: LiquidKind[];
  /** Set on vessels named for their contents: "Phial" gives "Phial of Molten Lava". Others keep `label`. */
  filledNoun?: string;
  description: string;
}

export const ALL_VESSEL_KINDS: VesselKind[] = ['waterskin', 'alloy_canteen', 'glass_phial', 'lead_thermos'];

export const VESSEL_DEFS: Record<VesselKind, VesselDef> = {
  waterskin: {
    id: 'waterskin',
    label: 'Waterskin',
    capacity: 16,
    tare: 1,
    valueDrams: 8,
    glyph: '~',
    color: '#c08457',
    trait: 'standard',
    shatters: false,
    safe: ['water', 'brackish_water', 'blood', 'oil', 'cloning_draught'],
    description: 'Tanned bladder with a bone stopper. Holds 16 drams of anything that will not eat leather.',
  },
  alloy_canteen: {
    id: 'alloy_canteen',
    label: 'Alloy Canteen',
    capacity: 24,
    tare: 3,
    valueDrams: 26,
    glyph: '~',
    color: '#94a3b8',
    trait: 'sturdy',
    shatters: false,
    safe: ['water', 'brackish_water', 'blood', 'oil', 'cloning_draught', 'warm_static'],
    description: 'Dented two-wall alloy flask, 24 drams. Grounded seams keep static from crawling out; acid still pits it.',
  },
  glass_phial: {
    id: 'glass_phial',
    label: 'Glass Phial',
    capacity: 4,
    tare: 0.3,
    valueDrams: 6,
    glyph: '!',
    color: '#bae6fd',
    trait: 'shatters',
    shatters: true,
    safe: ['water', 'brackish_water', 'blood', 'oil', 'acid', 'cloning_draught', 'warm_static', 'lava', 'neutron_flux'],
    filledNoun: 'Phial',
    description: 'Wax-stoppered vitrified glass, 4 drams. Inert to acid and heat. Thrown, it bursts and spatters its contents.',
  },
  lead_thermos: {
    id: 'lead_thermos',
    label: 'Lead-Lined Thermos',
    capacity: 12,
    tare: 4,
    valueDrams: 48,
    glyph: '~',
    color: '#a78bfa',
    trait: 'insulated',
    shatters: false,
    safe: ['water', 'brackish_water', 'blood', 'oil', 'acid', 'cloning_draught', 'warm_static', 'lava', 'neutron_flux'],
    filledNoun: 'Thermos',
    description: 'Vacuum-walled cylinder sleeved in lead, 12 drams. Holds magma and degenerate flux without complaint.',
  },
};

/** Liquids that hurt whatever they touch. */
export const VOLATILE_LIQUIDS: ReadonlySet<LiquidKind> = new Set<LiquidKind>(['acid', 'lava', 'neutron_flux', 'warm_static']);
/** Liquids whose harm to a bystander counts as assault. */
export const HARMFUL_LIQUIDS: ReadonlySet<LiquidKind> = new Set<LiquidKind>(['acid', 'lava', 'neutron_flux']);

export function isVolatileLiquid(kind: LiquidKind | null | undefined): boolean {
  return Boolean(kind && VOLATILE_LIQUIDS.has(kind));
}

export interface VesselLike {
  name?: string;
  color?: string;
  vesselKind?: VesselKind;
  liquidKind?: LiquidKind | null;
  liquidDrams?: number;
  liquidCapacity?: number;
  valueDrams?: number;
}

const roundDram = (n: number): number => Math.round(n * 10) / 10;

export function isVesselItem<T extends VesselLike>(item: T | null | undefined): item is T & { vesselKind: VesselKind } {
  return Boolean(item && item.vesselKind && VESSEL_DEFS[item.vesselKind]);
}

export function getVesselCapacity(item: VesselLike): number {
  if (typeof item.liquidCapacity === 'number' && item.liquidCapacity > 0) return item.liquidCapacity;
  return item.vesselKind ? VESSEL_DEFS[item.vesselKind]?.capacity ?? 0 : 0;
}

export function getVesselDrams(item: VesselLike): number {
  return item.liquidKind && (item.liquidDrams ?? 0) > 0 ? roundDram(item.liquidDrams ?? 0) : 0;
}

/** Name and glyph colour for what the vessel holds right now, matching the pre-filled catalog items. */
function getVesselIdentity(vessel: VesselKind, held: LiquidKind | null): { name: string; color: string } {
  const def = VESSEL_DEFS[vessel];
  if (!held || !def.filledNoun) return { name: def.label, color: def.color };
  const contents = held === 'oil' ? 'Lamp Oil' : LIQUID_DEFS[held].label;
  return { name: `${def.filledNoun} of ${contents}`, color: LIQUID_DEFS[held].color };
}

/** Copy-on-write: bring a vessel's stored name and colour in line with its contents. */
export function relabelVessel<T extends VesselLike>(item: T): T {
  if (!isVesselItem(item)) return item;
  const next = getVesselIdentity(item.vesselKind, getVesselDrams(item) > 0 ? item.liquidKind ?? null : null);
  return item.name === next.name && item.color === next.color ? item : { ...item, ...next };
}

/** Live description: the container, then whatever it holds. Amounts are left to the gauge. */
export function getVesselBlurb(item: VesselLike & { vesselKind: VesselKind }): string {
  const base = VESSEL_DEFS[item.vesselKind].description;
  return getVesselDrams(item) > 0 && item.liquidKind ? `${base} ${LIQUID_DEFS[item.liquidKind].description}` : base;
}

export function getVesselFreeSpace(item: VesselLike): number {
  return Math.max(0, roundDram(getVesselCapacity(item) - getVesselDrams(item)));
}

export function canVesselHold(vessel: VesselKind | undefined, liquid: LiquidKind): boolean {
  return Boolean(vessel && VESSEL_DEFS[vessel]?.safe.includes(liquid));
}

const UNSAFE_REASON: Partial<Record<LiquidKind, string>> = {
  acid: 'would eat straight through',
  lava: 'would sear straight through',
  neutron_flux: 'would crush and rupture',
  warm_static: 'would crawl out through the seams of',
};

/** Why `item` cannot take `liquid` right now, or null if it can. */
export function getVesselRefusal(item: VesselLike, liquid: LiquidKind): string | null {
  if (!isVesselItem(item)) return 'That is not a vessel.';
  const def = VESSEL_DEFS[item.vesselKind];
  const label = LIQUID_DEFS[liquid]?.label ?? liquid;
  if (!canVesselHold(item.vesselKind, liquid)) {
    return `${label} ${UNSAFE_REASON[liquid] ?? 'would ruin'} the ${def.label.toLowerCase()}.`;
  }
  const held = getVesselDrams(item);
  if (held > 0 && item.liquidKind && item.liquidKind !== liquid) {
    const heldLabel = LIQUID_DEFS[item.liquidKind]?.label.toLowerCase() ?? item.liquidKind;
    return `The ${def.label.toLowerCase()} already holds ${heldLabel}; empty it first.`;
  }
  if (getVesselFreeSpace(item) <= 0) return `The ${def.label.toLowerCase()} is full.`;
  return null;
}

/**
 * Trade value of each dram the player adds, whatever the liquid: the same as water, the currency.
 * Keep it at or below 1. Poured lava and shattered phials leave more drams than they used, so paying
 * catalog rates for scooped liquid would be free money.
 */
export const SCOOPED_DRAM_VALUE = 1;

/** Value of a vessel after its contents go from `held` to `next` drams; emptied, only the container counts. */
function getRefilledValue(item: VesselLike & { vesselKind: VesselKind }, held: number, next: number): number {
  const empty = VESSEL_DEFS[item.vesselKind].valueDrams;
  const contents = held > 0 ? Math.max(0, (item.valueDrams ?? empty) - empty) : 0;
  const after = next > held ? contents + (next - held) * SCOOPED_DRAM_VALUE : held > 0 ? (contents * next) / held : 0;
  return empty + Math.floor(after);
}

/**
 * Pre-13.4 saves: drop value left behind by contents that are gone. `original` is the exotic liquid the
 * vessel was found with, if any. Idempotent, copy-on-write.
 */
export function repairVesselValue<T extends VesselLike>(item: T, original?: LiquidKind): T {
  if (!isVesselItem(item)) return item;
  const held = getVesselDrams(item);
  if (held > 0 && (!original || item.liquidKind === original)) return item;
  const cap = getRefilledValue(item, 0, held);
  return (item.valueDrams ?? 0) > cap ? { ...item, valueDrams: cap } : item;
}

/** Copy-on-write fill; renames and revalues the vessel for its contents. Returns a new item and how many drams it accepted (0 if refused). */
export function fillVessel<T extends VesselLike>(item: T, liquid: LiquidKind, drams: number): { item: T; accepted: number } {
  if (drams <= 0 || getVesselRefusal(item, liquid)) return { item, accepted: 0 };
  const accepted = roundDram(Math.min(drams, getVesselFreeSpace(item)));
  if (accepted <= 0 || !isVesselItem(item)) return { item, accepted: 0 };
  const held = getVesselDrams(item);
  const total = roundDram(held + accepted);
  return {
    item: relabelVessel({ ...item, liquidKind: liquid, liquidDrams: total, valueDrams: getRefilledValue(item, held, total) }),
    accepted,
  };
}

/** Copy-on-write drain. An emptied vessel forgets its liquid and goes back to its plain name and value. */
export function drainVessel<T extends VesselLike>(
  item: T,
  drams: number
): { item: T; drained: number; kind: LiquidKind | null } {
  const held = getVesselDrams(item);
  const kind = held > 0 ? item.liquidKind ?? null : null;
  if (!kind || drams <= 0 || !isVesselItem(item)) return { item, drained: 0, kind };
  const drained = roundDram(Math.min(held, drams));
  const left = roundDram(held - drained);
  return {
    item: relabelVessel({
      ...item,
      liquidKind: left > 0 ? kind : null,
      liquidDrams: left > 0 ? left : 0,
      valueDrams: getRefilledValue(item, held, left),
    }),
    drained,
    kind,
  };
}

/** Remove up to `drams` of one component from a pool. Pure: returns the new pool. */
export function takeLiquidFromPool(
  pool: TileLiquid | null | undefined,
  kind: LiquidKind,
  drams: number
): { taken: number; remaining: TileLiquid | null } {
  if (!pool || pool.drams <= 0 || drams <= 0) return { taken: 0, remaining: pool ?? null };
  const mix = normalizeMixture(pool);
  const have = mix[kind] ?? 0;
  const taken = roundDram(Math.min(have, drams));
  if (taken <= 0) return { taken: 0, remaining: pool };
  const left = roundDram(have - taken);
  if (left > 0) mix[kind] = left;
  else delete mix[kind];
  let total = 0;
  for (const v of Object.values(mix)) if (typeof v === 'number' && v > 0) total += v;
  total = roundDram(total);
  if (total <= 0) return { taken, remaining: null };
  return { taken, remaining: { kind: getDominantLiquid(mix), drams: total, mixture: mix } };
}

/** Preferred home for loose legacy flask liquid, by safety then capacity. */
export function getLegacyVesselFor(liquid: LiquidKind): VesselKind {
  if (liquid === 'lava' || liquid === 'neutron_flux') return 'lead_thermos';
  if (liquid === 'acid') return 'glass_phial';
  if (liquid === 'warm_static') return 'alloy_canteen';
  return 'waterskin';
}

/** "Glass Phial [Acid 2/4]" style tag for logs and pack rows. */
export function describeVesselContents(item: VesselLike): string {
  const held = getVesselDrams(item);
  const cap = getVesselCapacity(item);
  if (held <= 0 || !item.liquidKind) return `empty 0/${cap}`;
  return `${LIQUID_DEFS[item.liquidKind]?.shortLabel ?? item.liquidKind} ${held}/${cap}`;
}
