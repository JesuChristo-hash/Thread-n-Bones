/**
 * Pass C: Character creation miniature biome dioramas & live starting faction rep preview.
 * Pure LF module, zero runtime engine imports, zero RNG.
 * Renders directly through tobLocalTiles.ts palettes/tiles — zero duplicate copy.
 */
import type {
  CasteId,
  DefectId,
  Genotype,
  OverworldBiome,
  PlayMode,
  StartingVillageId,
  TileCell,
} from '../tobEngine';
import { type FactionId, buildInitialFactionRep } from './tobFactions';
import { FUGITIVE_START_REP } from './tobFugitive';
import type { LiquidKind } from './tobLiquids';
import type { LocalTileLike } from './tobLocalTiles';

export const DIORAMA_W = 8;
export const DIORAMA_H = 4;

export interface StartingVillageDiorama {
  id: StartingVillageId;
  biome: OverworldBiome;
  subtitle: string;
  tiles: LocalTileLike[];
}

function cell(
  kind: TileCell['kind'],
  extra: Partial<LocalTileLike> = {}
): LocalTileLike {
  return {
    kind,
    material: extra.material,
    feature: extra.feature,
    liquid: extra.liquid ?? null,
    glyphVariant: extra.glyphVariant ?? 0,
    civicWater: extra.civicWater,
    container: extra.container,
    openDoor: extra.openDoor,
    shrineInspected: extra.shrineInspected,
    isBecomingNook: extra.isBecomingNook,
    isAscensionPylon: extra.isAscensionPylon,
    fireTurns: extra.fireTurns,
    steamTurns: extra.steamTurns,
    mistTurns: extra.mistTurns,
    iceTurns: extra.iceTurns,
    scorched: extra.scorched,
  };
}

const f = (feature?: TileCell['feature'], extra: Partial<LocalTileLike> = {}) =>
  cell('floor', { feature, ...extra });
const w = (material: TileCell['material'] = 'stone', feature?: TileCell['feature']) =>
  cell('wall', { material, feature });
const liq = (kind: LiquidKind, civicWater = false) =>
  cell('floor', { liquid: { kind, drams: 8 }, civicWater });
const furn = (feature: TileCell['feature']) => cell('furniture', { feature });

export const STARTING_VILLAGE_DIORAMAS: Record<StartingVillageId, StartingVillageDiorama> = {
  oakhaven: {
    id: 'oakhaven',
    biome: 'settlement',
    subtitle: 'Walled oasis & cistern',
    tiles: [
      w('stone'), f('hut_wall'), f('hut_wall'), f('path'), liq('water', true), liq('water', true), f('hedge'), w('stone'),
      f('crop'), f('hut_floor'), f('hut_door'), f('path'), liq('water', true), liq('water', true), f('torch'), f('path'),
      f('crop'), f('furrow'), f('path'), f('path'), f('path'), furn('brazier'), f('path'), f('witchwood_tree'),
      w('stone'), f('fence'), f('fence'), f('path'), f('old_cistern'), f('path'), f('stall'), w('stone'),
    ],
  },
  salt_well: {
    id: 'salt_well',
    biome: 'salt_dunes',
    subtitle: 'Dune well & salt wall',
    tiles: [
      w('salt'), w('salt'), f('brine_crust'), f('path'), f('path'), f('brine_crust'), w('salt'), w('salt'),
      w('salt'), f('brine_crust'), furn('brazier'), liq('brackish_water'), liq('water', true), f('path'), f('stall'), w('salt'),
      f('brine_crust'), f('path'), f('path'), f('path'), f('path'), f('path'), furn('chair'), f('brine_crust'),
      f('brine_crust'), cell('rubble'), f('standing_stone'), f('path'), cell('rubble'), f('brine_crust'), f('brine_crust'), w('salt'),
    ],
  },
  spindle_bazaar: {
    id: 'spindle_bazaar',
    biome: 'mountains',
    subtitle: 'Highland chrome bazaar',
    tiles: [
      w('chrome'), w('stone'), f('conduit'), f('conduit'), f('conduit'), w('stone'), w('chrome'), w('chrome'),
      w('stone'), f('stall'), f('path'), f('path'), f('path'), f('stall'), cell('floor', { isBecomingNook: true }), w('stone'),
      w('stone'), f('path'), furn('brazier'), f('path'), f('path'), f('path'), f('path'), w('stone'),
      cell('rubble'), f('path'), f('standing_stone'), f('path'), f('path'), furn('table'), f('path'), cell('rubble'),
    ],
  },
  random_frontier: {
    id: 'random_frontier',
    biome: 'kiln_ruins',
    subtitle: 'Seeded frontier ruins',
    tiles: [
      w('stone'), cell('rubble'), f('witchwood_tree'), f('path'), w('stone'), w('stone'), cell('rubble'), w('stone'),
      f('path'), f('path'), f('path'), f('path'), furn('altar'), f('path'), f('glowcap_patch'), f('path'),
      w('stone'), furn('chair'), f('path'), f('path'), f('path'), f('torch'), f('path'), cell('rubble'),
      w('stone'), w('stone'), cell('rubble'), f('path'), f('path'), cell('rubble'), w('stone'), w('stone'),
    ],
  },
};

export interface StartingRepPreview {
  baseRep: Record<FactionId, number>;
  highlights: Array<{ faction: FactionId; value: number; reason: string }>;
}

/**
 * Mirrors engine/newGame.ts faction standing math exactly so chargen never drifts from a real run.
 */
export function buildStartingRepPreview(cfg: {
  playMode: PlayMode;
  genotype: Genotype;
  caste?: CasteId;
  defects?: readonly DefectId[];
  fugitive?: boolean;
}): StartingRepPreview {
  const caste = cfg.genotype === 'truekin' ? cfg.caste : undefined;
  const consulBonus = caste === 'consul' ? 100 : 0;
  const baseRep = buildInitialFactionRep(cfg.playMode, consulBonus);
  if (caste === 'hydrarch') {
    baseRep.merchants = (baseRep.merchants ?? 0) + 100;
  }
  if (cfg.fugitive) {
    Object.assign(baseRep, FUGITIVE_START_REP);
  }
  if (cfg.genotype !== 'truekin' && cfg.defects?.includes('socially_repugnant')) {
    for (const k of Object.keys(baseRep) as FactionId[]) {
      if (k !== 'player') baseRep[k] = (baseRep[k] ?? 0) - 25;
    }
  }

  const highlights: Array<{ faction: FactionId; value: number; reason: string }> = [
    { faction: 'merchants', value: baseRep.merchants, reason: 'Water Guild' },
    { faction: 'zealots', value: baseRep.zealots, reason: 'Kiln Zealots' },
    { faction: 'robots', value: baseRep.robots, reason: 'Eater Automata' },
    { faction: 'beasts', value: baseRep.beasts, reason: 'Salt Beasts' },
  ];
  return { baseRep, highlights };
}
