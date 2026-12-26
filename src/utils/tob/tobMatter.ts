/**
 * Step 4: Matter, Destructive Chemistry & Exotic Cooking — typed gas clouds,
 * actor wetness/staining, sparse liquid mixtures, fresh-water vessel mix guards,
 * wall burrowing/erosion, and exotic cooking bridges (pure, no engine imports, no RNG).
 */
import type { LiquidKind, TileLiquid } from './tobLiquids';

export type GasKind = 'corrosive' | 'sleep' | 'poison' | 'flammable';

export interface ActorStain {
  liquid: LiquidKind;
  turns: number;
}

export type ExoticIngredientKind = 'love_resin' | 'nectar_drop' | 'spore_cap' | 'beast_organ';

export const GAS_DEFS: Record<GasKind, { id: GasKind; name: string; color: string }> = {
  corrosive: { id: 'corrosive', name: 'Corrosive Gas', color: '#a3e635' },
  sleep: { id: 'sleep', name: 'Sleep Gas', color: '#c084fc' },
  poison: { id: 'poison', name: 'Poison Gas', color: '#4ade80' },
  flammable: { id: 'flammable', name: 'Firedamp', color: '#fb923c' },
};

export const STAIN_DURATION: Partial<Record<LiquidKind, number>> = {
  water: 10,
  brackish_water: 10,
  oil: 14,
  acid: 8,
  blood: 12,
  lava: 4,
};

/** Pheromone Glaze: how much easier it makes Beguile, and for how long. */
export const GLAZE_BEGUILE_BONUS = 4;
export const GLAZE_TURNS = 120;

export const EXOTIC_COOK_DEFS: Record<
  ExoticIngredientKind,
  { id: ExoticIngredientKind; name: string; summary: string; /** What it is made of and where that is had. */ wants: string }
> = {
  love_resin: {
    id: 'love_resin',
    name: 'Distilled Pheromone Glaze',
    summary: `+4 Ego, and +${GLAZE_BEGUILE_BONUS} to every Beguile, for ${GLAZE_TURNS} turns.`,
    wants: 'Pheromone Resin, from butchering a fresh Mantis Stalker or any legendary insect',
  },
  nectar_drop: {
    id: 'nectar_drop',
    name: 'Eater’s Nectar Reduction',
    summary: 'Heals +15 HP and mends stat drain; 25% chance of +1 to all attributes, otherwise +4 Max HP.',
    wants: 'a Drop of Eater Nectar, sealed in chrome vaults on stratum -3 and deeper',
  },
  spore_cap: {
    id: 'spore_cap',
    name: 'Purified Mycelial Broth',
    summary: 'Cures every disease (Glotrot, Glowcrust, Ash-Lung and Salt-Palsy) and restores 10 HP.',
    wants: 'a Luminous Spore-Cap, from butchering a fresh Spore Puffer or Mycelial Stalker, or under some marsh glow-caps',
  },
  beast_organ: {
    id: 'beast_organ',
    name: 'Searing Heart-Stew',
    summary: 'Restores 25 HP, purges bleeding and poison, and mends stat drain.',
    wants: 'a Beast Heart, from butchering a big fresh beast or ape, or any legendary one',
  },
};

/** Returns the active gas kind on a tile, defaulting legacy gasTurns clouds to 'corrosive'. */
export function getGasKind(tile: { gasTurns?: number; gasKind?: GasKind }): GasKind | null {
  if ((tile.gasTurns ?? 0) <= 0) return null;
  return tile.gasKind ?? 'corrosive';
}

/** True when a vessel currently holds only fresh water (and is not empty). */
export function isFreshWaterVessel(vessel: {
  liquidKind?: LiquidKind | null;
  liquidDrams?: number;
}): boolean {
  return (vessel.liquidDrams ?? 0) > 0 && vessel.liquidKind === 'water';
}

/** Guards pure fresh-water vessels from accidental contamination unless explicitly allowed. */
export function checkVesselMixGuard(
  vessel: {
    liquidKind?: LiquidKind | null;
    liquidDrams?: number;
  },
  incoming: LiquidKind,
  allowContaminate = false
): string | null {
  if (allowContaminate || incoming === 'water') return null;
  if (isFreshWaterVessel(vessel)) {
    return 'That vessel holds pure fresh water (currency). Empty it first or confirm contamination.';
  }
  return null;
}

/** Keeps tile liquid mixtures sparse: omits `mixture` when only one liquid is present. */
export function compactTileMixture(liquid?: TileLiquid | null): TileLiquid | undefined {
  if (!liquid || liquid.drams <= 0) return undefined;
  if (!liquid.mixture) return { kind: liquid.kind, drams: liquid.drams };
  const entries = Object.entries(liquid.mixture).filter(([, v]) => (v ?? 0) > 0) as Array<[LiquidKind, number]>;
  if (entries.length <= 1) {
    const onlyKind = entries[0]?.[0] ?? liquid.kind;
    return { kind: onlyKind, drams: liquid.drams };
  }
  const mixture: Partial<Record<LiquidKind, number>> = {};
  for (const [k, v] of entries) mixture[k] = v;
  return { kind: liquid.kind, drams: liquid.drams, mixture };
}

/** Whether a tile is an interior plain wall (salt or stone) safe for burrowing or gas erosion. */
export function canBurrowWall(
  tile: { kind: string; material?: string },
  x: number,
  y: number,
  mapW: number,
  mapH: number
): boolean {
  if (x <= 0 || y <= 0 || x >= mapW - 1 || y >= mapH - 1) return false;
  if (tile.kind !== 'wall') return false;
  return tile.material === 'salt' || tile.material === 'stone' || tile.material === undefined;
}
