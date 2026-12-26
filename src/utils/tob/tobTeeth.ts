/**
 * How hard the deep bites. Pure: no engine imports, no RNG.
 *
 * Creatures of the lower strata, and everything met once the Souring Tide is running, are set harder than their
 * kind: `teeth` on the actor, added where a blow or bolt is read (never baked into its weapon, so nothing it drops
 * is any better for it). Without this, any pilgrim in found armour walked the back half of the game unhurt.
 */
export const TEETH_PER = 2;
/** The first stratum is as its creatures are; the second is where a pilgrim learns to look. */
export const TEETH_FREE_DEPTH = 1;
export const TEETH_SOURED = 4;
export const TEETH_ACT3 = 1;
export const TEETH_MAX = 12;
export const TEETH_HP = 6;

export function getTeeth(spawnDepth: number, act: 1 | 2 | 3): number {
  const deep = TEETH_PER * Math.max(0, spawnDepth - TEETH_FREE_DEPTH);
  // The open sky stays as it was: only what lives below has drunk from it.
  const soured = spawnDepth <= 0 || act === 1 ? 0 : TEETH_SOURED + (act === 3 ? TEETH_ACT3 : 0);
  return Math.min(TEETH_MAX, deep + soured);
}

/** What each point of teeth adds to a creature's blows. */
export function getTeethBonus(teeth: number): { hit: number; pv: number; dmg: number } {
  return { hit: Math.floor(teeth / 2), pv: teeth, dmg: Math.ceil(teeth / 2) };
}
