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
  flammable: { id: 'flammable', name: 'Flammable Vapour', color: '#fb923c' },
};

export const STAIN_DURATION: Partial<Record<LiquidKind, number>> = {
  water: 10,
  brackish_water: 10,
  oil: 14,
  acid: 8,
  blood: 12,
  lava: 4,
};

export const EXOTIC_COOK_DEFS: Record<
  ExoticIngredientKind,
  { id: ExoticIngredientKind; name: string; summary: string }
> = {
  love_resin: {
    id: 'love_resin',
    name: 'Distilled Pheromone Glaze',
    summary: '+4 Ego and temporary Beguile aura for 120 turns.',
  },
  nectar_drop: {
    id: 'nectar_drop',
    name: 'Eater’s Nectar Reduction',
    summary: 'Heals +15 HP; 25% chance of +1 to all attributes, otherwise +4 Max HP.',
  },
  spore_cap: {
    id: 'spore_cap',
    name: 'Purified Mycelial Broth',
    summary: 'Cures Ash-Lung and Salt-Palsy and restores 10 HP.',
  },
  beast_organ: {
    id: 'beast_organ',
    name: 'Searing Heart-Stew',
    summary: 'Restores 25 HP and purges bleeding and poison.',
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
  liquidMixture?: Partial<Record<LiquidKind, number>>;
}): boolean {
  if ((vessel.liquidDrams ?? 0) <= 0) return false;
  if (vessel.liquidMixture) {
    const keys = Object.entries(vessel.liquidMixture)
      .filter(([, amt]) => (amt ?? 0) > 0)
      .map(([k]) => k);
    return keys.length === 1 && keys[0] === 'water';
  }
  return vessel.liquidKind === 'water';
}

/** Guards pure fresh-water vessels from accidental contamination unless explicitly allowed. */
export function checkVesselMixGuard(
  vessel: {
    liquidKind?: LiquidKind | null;
    liquidDrams?: number;
    liquidMixture?: Partial<Record<LiquidKind, number>>;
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
