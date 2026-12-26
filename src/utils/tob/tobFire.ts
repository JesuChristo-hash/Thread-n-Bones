/**
 * Fire that travels (Phase 2, batch 2). Pure: no engine import, no RNG.
 *
 * Oil still catches at once (tobEngine). Everything else here burns on a steady clock: a tile that catches
 * burns for its fuel's turns and, when it is down to FIRE_SPREAD_AT, lights every neighbour that can burn.
 * Wet, frozen, scorched and stone tiles never catch. What is left when a tile burns out is `burnOut`.
 */
import { isWaterLike, type LiquidKind } from './tobLiquids';
import { ROOM_PROP_RULES } from './tobProps';

/** Surface biomes whose bare ground is dry undergrowth. Marshes are too wet, dunes and salt too bare. */
export const UNDERGROWTH_BIOMES: ReadonlySet<string> = new Set(['bone_jungle', 'banana_grove']);

/** A burning tile lights its neighbours when its remaining turns fall to this. */
export const FIRE_SPREAD_AT = 3;

/** Turns each kind of fuel burns for. */
const FEATURE_FUEL: Record<string, number> = {
  witchwood_tree: 10,
  hedge: 6,
  crop: 5,
  fence: 6,
  bed: 7,
  table: 7,
  shelf: 7,
  workbench: 7,
  stall: 7,
  chest: 7,
  scav_pack: 5,
  hut_door: 6,
  // Act III: the Sump's flood-wrack and the living plug it chokes, dry enough to burn on stone strata.
  flotsam: 4,
  bio_plug: 8,
  // Pass B: wooden room props burn; stone/iron props resist.
  chair: ROOM_PROP_RULES.chair.fuelTurns,
  curio_harp: ROOM_PROP_RULES.curio_harp.fuelTurns,
};
const KIND_FUEL: Record<string, number> = { ...FEATURE_FUEL, door: 6 };

/** Undergrowth burns for this long, so a front moves about one tile every two turns: a walking pilgrim outpaces it. */
export const UNDERGROWTH_FUEL = 5;

/**
 * Bare ground carries undergrowth on three tiles in four (ground variants run 0 to 3; variant 0 is bare),
 * set at generation, so seeds keep their layouts and a fire leaves gaps and islands rather than a clean
 * sweep. Below about three in five a fire cannot carry at all.
 */
export function hasUndergrowth(tile: { glyphVariant?: number }): boolean {
  return (tile.glyphVariant ?? 0) % 4 !== 0;
}

export interface FlammableTile {
  kind: string;
  material?: string;
  feature?: string;
  liquid: { kind: LiquidKind } | null;
  iceTurns?: number;
  fireTurns?: number;
  scorched?: boolean;
  openDoor?: boolean;
  glyphVariant?: number;
}

/** Turns this tile would burn for if fire reached it, or 0 if it cannot catch. Oil is not counted here. */
export function getFuel(tile: FlammableTile, undergrowth: boolean): number {
  if (tile.scorched || (tile.iceTurns ?? 0) > 0) return 0;
  if (tile.liquid && isWaterLike(tile.liquid.kind)) return 0;
  if (tile.feature && FEATURE_FUEL[tile.feature]) return FEATURE_FUEL[tile.feature];
  if (KIND_FUEL[tile.kind]) return KIND_FUEL[tile.kind];
  if (undergrowth && tile.kind === 'floor' && !tile.material && !tile.feature && !tile.openDoor && hasUndergrowth(tile)) return UNDERGROWTH_FUEL;
  return 0;
}

/**
 * What a tile becomes once its fuel is spent: furniture, trees, crops and hedges leave scorched ground,
 * a door leaves an open, empty doorway (it cannot be shut again), undergrowth is scorched. Anything that
 * was not fuel is returned as it was.
 */
export function burnOut<T extends FlammableTile>(tile: T, undergrowth: boolean): T {
  const fuel = getFuel({ ...tile, fireTurns: 0 }, undergrowth);
  if (fuel === 0) return tile;
  if (tile.kind === 'door' || tile.kind === 'hut_door' || tile.feature === 'hut_door') {
    return { ...tile, kind: 'floor', feature: undefined, openDoor: false, scorched: true };
  }
  return { ...tile, kind: 'floor', feature: undefined, scorched: true, container: undefined } as T;
}

/** Names of things that come through a fire whole: metal, stone, glass and the like. */
const FIREPROOF = /(iron|steel|bronze|copper|brass|tin|lead|alloy|carbide|fullerite|zetachrome|crysteel|chrome|glass|stone|gem|crystal|prism|bone|ceramic|clay|coin|ingot|canteen|thermos|cell)/i;

/** Whether a container's item survives the container burning around it. */
export function survivesFire(item: { name: string; kind?: string; questId?: string }): boolean {
  if (item.questId) return true;
  if (item.kind === 'ammo') return false;
  return FIREPROOF.test(item.name);
}
