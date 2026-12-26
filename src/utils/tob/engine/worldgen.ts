/**
 * Caverns of Tob engine: the overworld and the zones: generation, and what an ending does to fresh ground.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { floodZoneSeed, getFloodBasins } from '../tobEndings';
import type { SultanDomain } from '../tobHistory';
import type { LiquidKind } from '../tobLiquids';
import { hashTile, hashUnit } from '../tobOverworldArt';
import { FLOOD_LAYOUT, SUMP_LAYOUT } from '../tobSump';
import {
  type FrontierOriginBiome,
  type SettlementId,
  generateFrontierVillageName,
  resolveSettlementId,
} from '../tobVillages';
import type {
  LandmarkId,
  LiquidPool,
  OverworldBiome,
  OverworldTile,
  SultanRecord,
  TileCell,
  TileKind,
  TobGameState,
} from './model';
import {
  MAP_H,
  MAP_W,
  type MapDims,
  OW_H,
  OW_W,
  STRATUM_MAP_H,
  STRATUM_MAP_W,
  SURFACE_MAP_H,
  SURFACE_MAP_W,
  LEGACY_OW_W,
  bindMapDims,
  getZoneDims,
  hashSeed,
  idxOf,
  inBounds,
  nextRand,
  owIdxOf,
  pickOne,
  randInt,
} from './core';
import { isZoneTileWalkable, joinStairsToArrival, joinStrandedBorderPockets } from './joinery';
import { applyArchitecturalSetPieces, getSetPieceFrame } from './setPieces';

/**
 * Phase 22: the name an overworld tile goes by on the map. An uncharted Sultan site answers to its plain
 * terrain, so hovering the revealed map never names a tomb before a shrine, a codex or a visit charts it.
 */
export function getOverworldTileName(t: OverworldTile): string {
  const hiddenSite = typeof t.historicSiteSultanIdx === 'number' && !(t.historicSiteRevealed || t.visited);
  return hiddenSite ? BIOME_META[t.biome].name : t.name;
}

const BIOME_META: Record<OverworldBiome, { name: string; glyph: string; color: string }> = {
  salt_dunes: { name: 'Salt Dunes', glyph: '~', color: '#e6d5a7' },
  bone_jungle: { name: 'Bone Jungle', glyph: 'T', color: '#86efac' },
  banana_grove: { name: 'Banana Grove', glyph: '¥', color: '#facc15' },
  kiln_ruins: { name: 'Kiln Ruins', glyph: 'Π', color: '#fca5a5' },
  fungal_marshes: { name: 'Fungal Marshes', glyph: '"', color: '#c084fc' },
  mountains: { name: 'Spindle Mountains', glyph: '^', color: '#cbd5e1' },
  river: { name: 'Salt River', glyph: '≈', color: '#38bdf8' },
  settlement: { name: 'Oakhaven Cistern', glyph: '♦', color: '#38bdf8' },
  brine_reef: { name: 'Brine Reef', glyph: '◊', color: '#2dd4bf' },
  glass_steppe: { name: 'Vitrified Steppe', glyph: '≡', color: '#f59e0b' },
  salt_canyons: { name: 'Red-Salt Canyons', glyph: '∩', color: '#e07a45' },
};

// ============================================================================
// 7x7 Overworld Generator
// ============================================================================
function generateOldWorld(rng: { rngState: number }): OverworldTile[] {
  const tiles: OverworldTile[] = [];
  const riverX = new Int32Array(OW_H);
  let rx = 16 + randInt(rng, -2, 2);
  for (let y = 0; y < OW_H; y++) {
    riverX[y] = rx;
    rx = Math.max(10, Math.min(26, rx + randInt(rng, -1, 1)));
  }

  const lakeCx = 32;
  const lakeCy = 18;
  // Banana groves grow in a few tight pockets (~4% of the map), not as basin-wide speckle.
  // Centres come from a private LCG seeded off the world rng, so the shared stream is untouched.
  let groveSeed = (rng.rngState ^ 0x9e3779b9) >>> 0;
  const groveRand = () => {
    groveSeed = (Math.imul(groveSeed, 1664525) + 1013904223) >>> 0;
    return groveSeed / 4294967296;
  };
  const groveCentres: Array<{ x: number; y: number; r: number }> = [];
  for (let tries = 0; groveCentres.length < 3 && tries < 200; tries++) {
    const gx = 11 + Math.floor(groveRand() * 17);
    const gy = 5 + Math.floor(groveRand() * 16);
    if (Math.hypot(gx - 18, gy - 12) < 4) continue; // keep the home village clear
    if (groveCentres.some((c) => Math.hypot(c.x - gx, c.y - gy) < 7)) continue;
    groveCentres.push({ x: gx, y: gy, r: 2.0 + groveRand() * 0.8 });
  }

  for (let y = 0; y < OW_H; y++) {
    for (let x = 0; x < LEGACY_OW_W; x++) {
      let biome: OverworldBiome;
      let customName: string | null = null;
      let settlementId: SettlementId | undefined;
      let originBiome: OverworldBiome | undefined;

      // 3 named settlements, then three tiles of plain ground. The named landmarks used to stand on those three
      // (spreadLandmarks sets them now); they still draw nothing, so every later tile keeps its roll.
      if (x === 18 && y === 12) {
        biome = 'settlement';
        settlementId = 'oakhaven';
        originBiome = 'bone_jungle';
        customName = 'Oakhaven Cistern';
      } else if (x === 7 && y === 17) {
        biome = 'settlement';
        settlementId = 'salt_well';
        originBiome = 'salt_dunes';
        customName = 'Salt-Well Outpost';
      } else if (x === 31 && y === 6) {
        biome = 'settlement';
        settlementId = 'spindle_bazaar';
        originBiome = 'mountains';
        customName = 'Spindle Bazaar';
      } else if (x === 13 && y === 15) {
        biome = 'kiln_ruins';
      } else if (x === 25 && y === 16) {
        biome = 'brine_reef';
      } else if (x === 29 && y === 3) {
        biome = 'mountains';
      } else {
        // Southeastern Salt Lake
        const lakeDist = Math.hypot((x - lakeCx) * 0.85, (y - lakeCy) * 1.15);
        // Winding River
        const onRiver = Math.abs(x - riverX[y]) <= (y > 14 && y < 20 ? 1 : 0);

        if (lakeDist < 3.6 || onRiver) {
          biome = 'river';
          customName = lakeDist < 3.6 ? 'Brine Mere' : 'Salt River';
        } else if (y <= 2 + (x % 3 === 0 ? 1 : 0) || (x > 24 && y < 6 && nextRand(rng) < 0.55)) {
          biome = 'mountains';
        } else if (lakeDist < 5.7) {
          biome = 'brine_reef';
        } else if (x < 9 + Math.floor(Math.sin(y * 0.4) * 2)) {
          biome = 'salt_dunes';
        } else if (x > 28 + Math.floor(Math.cos(y * 0.35) * 2)) {
          biome = 'fungal_marshes';
        } else if (y <= 5 + ((x * 7 + 3) % 3 === 0 ? 1 : 0) && x >= 11 && x <= 26) {
          biome = 'glass_steppe';
        } else {
          // Central basin: Bone Jungle with pockets of Kiln Ruins
          const ruinNoise = Math.sin(x * 0.55) * Math.cos(y * 0.55) + (nextRand(rng) - 0.5) * 0.6;
          const inGrove = groveCentres.some(
            (c) => Math.hypot(x - c.x, (y - c.y) * 1.15) < c.r + ruinNoise * 0.6
          );
          biome = inGrove ? 'banana_grove' : ruinNoise > 0.35 ? 'kiln_ruins' : 'bone_jungle';
        }
      }

      const meta = BIOME_META[biome];
      tiles.push({
        x,
        y,
        biome,
        settlementId,
        originBiome,
        landmarkId: undefined,
        name: customName || meta.name,
        glyph: meta.glyph,
        color: meta.color,
        visited: Math.hypot(x - 18, y - 12) <= 2.2,
      });
    }
  }

  // 4th Settlement: Seeded Procedural Frontier Hamlet (isolated LCG so shared rng stream stays untouched)
  const reservedAnchors: Array<[number, number]> = [
    [18, 12], [7, 17], [31, 6],
    [13, 15], [25, 16], [29, 3],
    [9, 6], [34, 12], [19, 21],
  ];
  const frontierPool = tiles.filter((t) => {
    if (t.x < 3 || t.x >= LEGACY_OW_W - 3 || t.y < 3 || t.y >= OW_H - 3) return false;
    if (t.biome !== 'salt_dunes' && t.biome !== 'kiln_ruins' && t.biome !== 'fungal_marshes') return false;
    if (t.settlementId) return false;
    return FIXED_SITES.every((a) => Math.hypot(t.x - a.x, t.y - a.y) >= FRONTIER_GAP);
  });
  if (frontierPool.length > 0) {
    let fSeed = (rng.rngState ^ 0x517cc1b7) >>> 0;
    fSeed = (Math.imul(fSeed, 1664525) + 1013904223) >>> 0;
    const chosen = frontierPool[fSeed % frontierPool.length];
    const hostBiome = chosen.biome as FrontierOriginBiome;
    chosen.originBiome = hostBiome;
    chosen.biome = 'settlement';
    chosen.settlementId = 'frontier_village';
    chosen.name = generateFrontierVillageName(fSeed, hostBiome);
    chosen.glyph = BIOME_META.settlement.glyph;
    chosen.color = BIOME_META.settlement.color;
  }

  // Phase 13.1: Red-Salt Canyons — mesa ravines eroded into the inland rim of the dune sea.
  // Pure post-pass with no rng draws, run after every settlement/landmark/frontier pick, so the
  // shared stream and every named site stay exactly where they were.
  for (const t of tiles) {
    if (t.biome !== 'salt_dunes' || t.settlementId || t.landmarkId) continue;
    if (t.y < 4 || t.y > OW_H - 3) continue;
    const duneEdge = 9 + Math.floor(Math.sin(t.y * 0.4) * 2);
    if (t.x < duneEdge - 4) continue;
    if (reservedAnchors.some(([ax, ay]) => Math.hypot(t.x - ax, t.y - ay) < 1.5)) continue;
    const mesa = Math.sin(t.x * 1.3 + t.y * 0.45) + Math.cos(t.y * 0.8 - t.x * 0.35);
    if (mesa < 0.15) continue;
    t.biome = 'salt_canyons';
    t.name = BIOME_META.salt_canyons.name;
    t.glyph = BIOME_META.salt_canyons.glyph;
    t.color = BIOME_META.salt_canyons.color;
  }

  return tiles;
}

/** The world a seed makes: the old forty columns, drawn from the run's RNG, and the far shore beyond them. */
export function generateOverworld(rng: { rngState: number }, seed: string): OverworldTile[] {
  return spreadLandmarks(addFarShore(generateOldWorld(rng), seed), seed);
}

/** The three named towns and the three Sultan tombs (SITE_COORDS in tobHistory): the same in every world. */
const FIXED_SITES = [
  { x: 18, y: 12 }, { x: 7, y: 17 }, { x: 31, y: 6 },
  { x: 9, y: 6 }, { x: 34, y: 12 }, { x: 19, y: 21 },
];
/** The old world's hamlet keeps at least this many tiles from every fixed site. */
const FRONTIER_GAP = 6;

/**
 * Where each named landmark may stand, and the ground it asks for between it and every town, tomb and other
 * landmark. The Spire keeps to the northeast mountains, as the elder says; the first errand's Rust Wells stay
 * within reach of Oakhaven; Golgotha lies out past the river country.
 */
const LANDMARK_SITES: Array<{
  id: LandmarkId; name: string; biome: OverworldBiome; ground: OverworldBiome[]; gap: number;
  within: (x: number, y: number, fromOakhaven: number) => boolean;
}> = [
  {
    id: 'spindle_spire', name: 'Spindle Spire', biome: 'mountains', ground: ['mountains'], gap: 9,
    within: (x, y) => x >= 34 && x < OW_W - 1 && y >= 1 && y <= 6,
  },
  {
    id: 'rust_wells', name: 'The Rust Wells', biome: 'kiln_ruins', ground: ['kiln_ruins', 'bone_jungle', 'glass_steppe'], gap: 7.5,
    within: (x, y, d) => x >= 2 && y >= 2 && y < OW_H - 2 && d <= 13,
  },
  {
    id: 'golgotha_pit', name: 'Golgotha Pit', biome: 'fungal_marshes', ground: ['fungal_marshes', 'bone_jungle'], gap: 7.5,
    within: (x, y, d) => x >= 20 && x < OW_W - 2 && y >= 2 && y < OW_H - 2 && d >= 11 && d <= 22,
  },
];

/**
 * Sets the three named landmarks down, well apart. Drawn from the seed by hash alone, never the run's RNG. A world
 * with no ground at the full gap takes the roomiest it has. New worlds only: a save keeps its landmarks where
 * they were, so never call this from hydrate.
 */
function spreadLandmarks(world: OverworldTile[], seed: string): OverworldTile[] {
  const placed: Array<{ x: number; y: number }> = [...FIXED_SITES, ...world.filter((t) => t.settlementId === 'frontier_village')];
  for (const site of LANDMARK_SITES) {
    const salt = hashSeed(`${seed || 'tob'}:landmark:${site.id}`);
    const open = world
      .filter(
        (t) =>
          !t.settlementId && !t.landmarkId && site.ground.includes(t.biome) &&
          site.within(t.x, t.y, Math.hypot(t.x - FIXED_SITES[0].x, t.y - FIXED_SITES[0].y))
      )
      .map((t) => ({ t, gap: Math.min(...placed.map((p) => Math.hypot(p.x - t.x, p.y - t.y))), h: hashTile(t.x, t.y, salt) }));
    const want = Math.min(site.gap, Math.max(...open.map((o) => o.gap)));
    const { t } = open.filter((o) => o.gap >= want).reduce((a, b) => (b.h < a.h ? b : a));
    const meta = BIOME_META[site.biome];
    Object.assign(t, { landmarkId: site.id, name: site.name, biome: site.biome, glyph: meta.glyph, color: meta.color });
    placed.push(t);
  }
  return world;
}

/**
 * The far shore: the columns east of the old world. Drawn from the seed by hash alone, never the run's RNG, so
 * the old columns keep every tile and roll they had, and a save from before it gains the same land on load.
 * Takes the old world's tiles and returns the whole map in row order; a map already whole comes back as it is.
 */
export function addFarShore(old: OverworldTile[], seed: string): OverworldTile[] {
  if (old.length !== LEGACY_OW_W * OW_H) return old;
  const salt = hashSeed(`${seed || 'tob'}:far-shore`);
  const knot = (x: number, y: number, n: number) => hashUnit(x, y, salt ^ n);
  // Smooth noise in -1..1, so regions meet in ragged edges rather than straight ones
  const drift = (x: number, y: number, n: number) => {
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - x0, y - y0].map((t) => t * t * (3 - 2 * t));
    const top = knot(x0, y0, n) * (1 - u) + knot(x0 + 1, y0, n) * u;
    const low = knot(x0, y0 + 1, n) * (1 - u) + knot(x0 + 1, y0 + 1, n) * u;
    return (top * (1 - v) + low * v) * 2 - 1;
  };
  const riverAt: number[] = [];
  let rx = 44.5 + knot(0, 0, 1) * 2;
  for (let y = 0; y < OW_H; y++) {
    riverAt.push(Math.round(rx));
    rx = Math.max(42.6, Math.min(47.4, rx + (knot(1, y, 2) - 0.5) * 2.2));
  }
  const grove = { x: 41.5 + knot(2, 0, 3) * 6, y: 19 + knot(2, 1, 3) * 3 };

  const tileAt = (x: number, y: number): OverworldTile => {
    const wx = x + drift(x * 0.33, y * 0.33, 11) * 2.6;
    const wy = y + drift(x * 0.33, y * 0.33, 23) * 2.6;
    let biome: OverworldBiome;
    if (x === riverAt[y] && y >= 2) biome = 'river';
    else if (y <= 2 || wy < 3.6 || (wx > 47.2 && wy < 14)) biome = 'mountains';
    else if (wx < 41.4 + drift(7, y * 0.4, 31)) biome = 'fungal_marshes';
    else if (wy < 13) biome = drift(x * 0.6, y * 0.6, 43) > 0.12 ? 'salt_canyons' : wy < 6.5 ? 'glass_steppe' : 'salt_dunes';
    else if (Math.hypot(wx - grove.x, wy - grove.y) < 1.9) biome = 'banana_grove';
    else biome = drift(x * 0.55, y * 0.55, 57) > 0.34 ? 'kiln_ruins' : 'bone_jungle';
    const meta = BIOME_META[biome];
    return {
      x, y, biome,
      settlementId: undefined, originBiome: undefined, landmarkId: undefined,
      name: biome === 'river' ? 'Far Water' : meta.name,
      glyph: meta.glyph, color: meta.color, visited: false,
    };
  };
  const shore: OverworldTile[] = [];
  for (let y = 0; y < OW_H; y++) for (let x = LEGACY_OW_W; x < OW_W; x++) shore.push(tileAt(x, y));

  // One hamlet, on ground a frontier town can stand on, well out from the old world and off the map's rim
  const oldTowns = old.filter((t) => t.biome === 'settlement');
  const sites = shore.filter(
    (t) =>
      (t.biome === 'salt_dunes' || t.biome === 'kiln_ruins') &&
      t.x >= LEGACY_OW_W + 2 && t.x < OW_W - 2 && t.y >= 6 && t.y < OW_H - 3 &&
      oldTowns.every((o) => Math.hypot(t.x - o.x, t.y - o.y) >= 6)
  );
  if (sites.length > 0) {
    const nameSeed = Math.floor(knot(3, 0, 5) * 4294967296) >>> 0;
    const site = sites[nameSeed % sites.length];
    site.originBiome = site.biome;
    site.biome = 'settlement';
    site.settlementId = 'frontier_village';
    const taken = new Set(oldTowns.map((t) => t.name));
    for (let k = 0; k < 8; k++) {
      site.name = generateFrontierVillageName((nameSeed + k * 7919) >>> 0, site.originBiome as FrontierOriginBiome);
      if (!taken.has(site.name)) break;
    }
    site.glyph = BIOME_META.settlement.glyph;
    site.color = BIOME_META.settlement.color;
  }

  const whole: OverworldTile[] = [];
  for (let y = 0; y < OW_H; y++) {
    whole.push(...old.slice(y * LEGACY_OW_W, (y + 1) * LEGACY_OW_W));
    whole.push(...shore.slice(y * (OW_W - LEGACY_OW_W), (y + 1) * (OW_W - LEGACY_OW_W)));
  }
  return whole;
}

/**
 * Phase 13.1: Red-Salt Canyons surface geometry — meandering east-west ravines pinching to 1-tile
 * choke points, north-south slot canyons tying them together, and open sunlit flats.
 */
function carveCanyonRavines(rng: { rngState: number }) {
  const solid = new Uint8Array(MAP_W * MAP_H).fill(1);
  const carve = (x: number, y: number) => {
    if (x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1) solid[idxOf(x, y)] = 0;
  };
  const ravines = randInt(rng, 2, 3);
  for (let r = 0; r < ravines; r++) {
    let cy = Math.round(((r + 1) * MAP_H) / (ravines + 1)) + randInt(rng, -1, 1);
    let width = randInt(rng, 2, 3);
    for (let x = 1; x < MAP_W - 1; x++) {
      const m = nextRand(rng);
      if (m < 0.2) cy -= 1;
      else if (m > 0.8) cy += 1;
      cy = Math.max(2, Math.min(MAP_H - 3, cy));
      const w = nextRand(rng);
      if (w < 0.1) width = 1;
      else if (w < 0.32) width = randInt(rng, 2, 4);
      const top = cy - Math.floor((width - 1) / 2);
      for (let y = top; y < top + width; y++) carve(x, y);
    }
  }
  const slots = randInt(rng, 2, 4);
  for (let s = 0; s < slots; s++) {
    let cx = Math.round(((s + 1) * MAP_W) / (slots + 1)) + randInt(rng, -3, 3);
    const w = randInt(rng, 1, 2);
    for (let y = 1; y < MAP_H - 1; y++) {
      const m = nextRand(rng);
      if (m < 0.25) cx -= 1;
      else if (m > 0.75) cx += 1;
      cx = Math.max(2, Math.min(MAP_W - 3, cx));
      for (let x = cx; x < cx + w; x++) carve(x, y);
    }
  }
  const flats = randInt(rng, 2, 3);
  for (let f = 0; f < flats; f++) {
    const fx = randInt(rng, 6, MAP_W - 7);
    const fy = randInt(rng, 5, MAP_H - 6);
    const rx = randInt(rng, 3, 5);
    const ry = randInt(rng, 2, 3);
    for (let y = fy - ry - 1; y <= fy + ry + 1; y++) {
      for (let x = fx - rx - 1; x <= fx + rx + 1; x++) {
        const d = ((x - fx) / rx) ** 2 + ((y - fy) / ry) ** 2;
        if (d <= 1 + (nextRand(rng) - 0.5) * 0.35) carve(x, y);
      }
    }
  }
  return solid;
}

// ============================================================================
// Procedural Zone / Stratum Generator
// ============================================================================
export interface ZoneGenContext {
  settlementId?: SettlementId;
  originBiome?: OverworldBiome;
  landmarkId?: LandmarkId;
  historicDomain?: SultanDomain;
  historicSultanIdx?: number;
  subX?: number;
  subY?: number;
}

export function buildZoneGenContext(
  owTile: OverworldTile | undefined,
  sultans: SultanRecord[] | undefined,
  subX = 1,
  subY = 1
): ZoneGenContext {
  const isCenter = subX === 1 && subY === 1;
  const historicSultan =
    isCenter && typeof owTile?.historicSiteSultanIdx === 'number'
      ? sultans?.[owTile.historicSiteSultanIdx]
      : undefined;
  return {
    settlementId: isCenter && owTile?.biome === 'settlement' ? resolveSettlementId(owTile) : undefined,
    originBiome: owTile?.originBiome,
    landmarkId: isCenter ? owTile?.landmarkId : undefined,
    historicDomain: historicSultan?.domains?.[0],
    historicSultanIdx: historicSultan?.index,
    subX,
    subY,
  };
}

/**
 * Phase 22: fresh water is scarce. Wild pools in the fungal marshes, on the brine reefs and in the salt
 * canyons are brackish, and so are three in four pools underground. Rivers, other surface puddles and every
 * town cistern stay fresh. Decided from the roll already made for the pool, so seeds keep their layouts.
 */
/** Brine drinks clean for brine gills, and for everyone once the Flood has salted their blood. */
/** The body the pilgrim is in wears the Signatory Seal: brackish water runs fresh as they draw it. Render-safe. */
export function bearsSeal(state: TobGameState): boolean {
  return state.player.bodyParts.some((bp) => bp.equipped?.bound === 'seal');
}

export function drinksBrineClean(state: TobGameState): boolean {
  return state.player.mutations.includes('brine_gills') || state.pylonEnding === 'flood' || bearsSeal(state);
}

/**
 * What an Act II ending does to a surface zone generated after it (never to one already walked, which keeps
 * its cache). Weir: wild brackish pools run fresh. Flood: hash-picked brackish basins on open floor.
 * Draws no RNG, so the zone's spawns and loot roll exactly as they would have.
 */
export function applyEndingToFreshZone(state: TobGameState, spawn: { x: number; y: number }): void {
  if (state.depth !== 0 || !state.pylonEnding) return;
  // The breach turned no water; only Usurp does, and it runs clear like the Weir's.
  if (state.pylonEnding === 'weir' || (state.pylonEnding === 'breach' && state.sump?.verdict === 'usurp')) {
    // Act III: a shattered ledger leaves the water to the rock.
    if (state.sump?.verdict === 'shatter') return;
    state.tiles.forEach((t, i) => {
      if (t.liquid?.kind === 'brackish_water') state.tiles[i] = { ...t, liquid: { ...t.liquid, kind: 'water' } };
    });
  } else if (state.pylonEnding === 'flood') {
    const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
    if (owTile?.landmarkId === 'deep_sump') {
      dressFloodIntake(state, spawn);
      return;
    }
    // Act III: a shattered ledger lets the tide go out.
    if (state.sump?.verdict === 'shatter') return;
    if (owTile?.biome === 'settlement' || owTile?.landmarkId) return;
    const open = (i: number) => {
      const t = state.tiles[i];
      if (!t || t.kind !== 'floor' || t.liquid || t.feature || t.isHiddenCache || t.isBecomingNook || t.container) return false;
      return Math.max(Math.abs((i % MAP_W) - spawn.x), Math.abs(Math.floor(i / MAP_W) - spawn.y)) > 2;
    };
    for (const { i, drams } of getFloodBasins(MAP_W, MAP_H, floodZoneSeed(state.seed, state.owX, state.owY), open)) {
      state.tiles[i] = { ...state.tiles[i], liquid: { kind: 'brackish_water', drams } };
    }
  }
}

/**
 * Act III under the Flood: the Sump's collar as the Weir finds it, then drowned. The plug and its dry flotsam
 * are gone, brine lies over the threshold, and flood basins cover the ground outside. Same walls, stone, gate
 * and shaft; no RNG.
 */
function dressFloodIntake(state: TobGameState, spawn: { x: number; y: number }): void {
  const c = SUMP_LAYOUT.collar;
  const { ox, oy } = getSetPieceFrame();
  state.tiles.forEach((t, i) => {
    if (t.feature === 'bio_plug' || t.feature === 'flotsam') state.tiles[i] = { ...t, kind: 'floor', feature: undefined };
  });
  const brine = (i: number, drams: number) => {
    const t = state.tiles[i];
    if (t.kind === 'floor' && !t.feature) state.tiles[i] = { ...t, liquid: { kind: 'brackish_water', drams } };
  };
  const open = (i: number) => {
    const x = i % MAP_W;
    const y = Math.floor(i / MAP_W);
    const t = state.tiles[i];
    if (!t || t.kind !== 'floor' || t.liquid || t.feature || t.container) return false;
    if (x - ox >= c.x0 && x - ox <= c.x1 && y - oy >= c.y0 && y - oy <= c.y1) return false;
    return Math.max(Math.abs(x - spawn.x), Math.abs(y - spawn.y)) > 2;
  };
  for (const b of getFloodBasins(MAP_W, MAP_H, floodZoneSeed(state.seed, state.owX, state.owY), open)) brine(b.i, b.drams);
  for (const p of FLOOD_LAYOUT.brine) brine(idxOf(p.x + ox, p.y + oy), 8);
}

export function getWildWaterKind(depth: number, biome: OverworldBiome, lRoll: number): LiquidKind {
  if (depth === 0) {
    return biome === 'fungal_marshes' || biome === 'brine_reef' || biome === 'salt_canyons' ? 'brackish_water' : 'water';
  }
  return Math.floor(lRoll * 4096) % 4 === 0 ? 'water' : 'brackish_water';
}

export function generateStratumMap(
  rng: { rngState: number },
  depth: number,
  biome: OverworldBiome,
  ctx?: ZoneGenContext,
  dims: MapDims = getZoneDims(depth)
): {
  tiles: TileCell[];
  mapW: number;
  mapH: number;
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number } | null;
  floorCoords: Array<{ x: number; y: number }>;
} {
  // Phase 24A: the engine now works on the new zone's grid; the caller installs it (installZoneMap).
  bindMapDims(dims.w, dims.h);
  let solid = new Uint8Array(MAP_W * MAP_H);
  const wallDensity =
    depth === 0 && biome === 'settlement'
      ? 0.14
      : depth === 0 && biome === 'salt_dunes'
        ? 0.28
        : depth === 0 && biome === 'glass_steppe'
          ? 0.3
          : depth === 0 && biome === 'brine_reef'
            ? 0.38
            : depth === 0 && biome === 'banana_grove'
              ? 0.4
              : depth === 0 && biome === 'mountains'
                ? 0.52
                : 0.45;

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
      solid[idxOf(x, y)] = border ? 1 : nextRand(rng) < wallDensity ? 1 : 0;
    }
  }

  for (let pass = 0; pass < 4; pass++) {
    const next = new Uint8Array(MAP_W * MAP_H);
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) {
          next[idxOf(x, y)] = 1;
          continue;
        }
        let walls = 0;
        for (let oy = -1; oy <= 1; oy++) {
          for (let ox = -1; ox <= 1; ox++) {
            if (ox === 0 && oy === 0) continue;
            if (solid[idxOf(x + ox, y + oy)]) walls++;
          }
        }
        next[idxOf(x, y)] = walls >= 5 || (walls === 4 && solid[idxOf(x, y)]) ? 1 : 0;
      }
    }
    solid = next;
  }

  const chamberCount = depth === 0 && biome === 'settlement' ? 5 : randInt(rng, 3, 4);
  for (let c = 0; c < chamberCount; c++) {
    const rw = randInt(rng, 5, 9);
    const rh = randInt(rng, 4, 6);
    const rx = randInt(rng, 2, MAP_W - rw - 3);
    const ry = randInt(rng, 2, MAP_H - rh - 3);
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        solid[idxOf(x, y)] = 0;
      }
    }
  }

  // Phase 13.1: Red-Salt Canyons swap cave noise for carved ravines (new biome; other biomes' rng untouched).
  if (depth === 0 && biome === 'salt_canyons') solid = carveCanyonRavines(rng);

  const comp = new Int32Array(MAP_W * MAP_H).fill(-1);
  const regions: Array<Array<{ x: number; y: number }>> = [];

  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      const startIdx = idxOf(x, y);
      if (solid[startIdx] || comp[startIdx] !== -1) continue;
      const cid = regions.length;
      const cells: Array<{ x: number; y: number }> = [];
      const queue: Array<{ x: number; y: number }> = [{ x, y }];
      comp[startIdx] = cid;
      while (queue.length > 0) {
        const cur = queue.shift()!;
        cells.push(cur);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          if (nx <= 0 || ny <= 0 || nx >= MAP_W - 1 || ny >= MAP_H - 1) continue;
          const ni = idxOf(nx, ny);
          if (!solid[ni] && comp[ni] === -1) {
            comp[ni] = cid;
            queue.push({ x: nx, y: ny });
          }
        }
      }
      regions.push(cells);
    }
  }

  regions.sort((a, b) => b.length - a.length);
  if (regions.length > 1) {
    const main = regions[0];
    for (let r = 1; r < regions.length; r++) {
      const src = pickOne(rng, regions[r]);
      const dst = pickOne(rng, main);
      let cx = src.x;
      let cy = src.y;
      while (cx !== dst.x) {
        solid[idxOf(cx, cy)] = 0;
        cx += cx < dst.x ? 1 : -1;
      }
      while (cy !== dst.y) {
        solid[idxOf(cx, cy)] = 0;
        cy += cy < dst.y ? 1 : -1;
      }
    }
  }

  const tiles: TileCell[] = new Array(MAP_W * MAP_H);
  const floorCoords: Array<{ x: number; y: number }> = [];

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = idxOf(x, y);
      if (solid[i]) {
        tiles[i] = { kind: 'wall', liquid: null, glyphVariant: randInt(rng, 0, 3) };
      } else {
        const roll = nextRand(rng);
        const kind: TileKind = roll < 0.08 ? 'rubble' : 'floor';
        let liquid: LiquidPool | null = null;
        const puddleChance =
          biome === 'river'
            ? 0.14
            : biome === 'brine_reef'
              ? 0.11
              : biome === 'fungal_marshes'
                ? 0.07
                : biome === 'glass_steppe'
                  ? 0.045
                  : biome === 'salt_canyons'
                    ? 0.02
                    : 0.035;
        if (roll >= 0.08 && roll < 0.08 + puddleChance) {
          const lRoll = nextRand(rng);
          const lKind: LiquidKind =
            biome === 'settlement'
              ? 'water'
              : biome === 'brine_reef'
                ? lRoll < 0.65
                  ? 'water'
                  : 'acid'
                : biome === 'glass_steppe'
                  ? lRoll < 0.55
                    ? 'oil'
                    : lRoll < 0.85
                      ? 'acid'
                      : 'water'
                  : biome === 'salt_canyons'
                    ? lRoll < 0.6
                      ? 'water'
                      : 'oil'
                  : lRoll < 0.55
                    ? 'water'
                    : lRoll < 0.78
                      ? 'blood'
                      : lRoll < 0.9
                        ? 'oil'
                        : 'acid';
          liquid = { kind: lKind === 'water' ? getWildWaterKind(depth, biome, lRoll) : lKind, drams: randInt(rng, 5, 16) };
        }
        tiles[i] = { kind, liquid, glyphVariant: randInt(rng, 0, 3) };
        floorCoords.push({ x, y });
      }
    }
  }

  if (floorCoords.length < 10) {
    for (let y = 8; y <= 16; y++) {
      for (let x = 10; x <= 30; x++) {
        tiles[idxOf(x, y)] = { kind: 'floor', liquid: null, glyphVariant: 0 };
        floorCoords.push({ x, y });
      }
    }
  }

  const spawn = pickOne(rng, floorCoords);
  let stairsDown = floorCoords[0];
  let bestDist = -1;
  for (const pt of floorCoords) {
    const d = Math.hypot(pt.x - spawn.x, pt.y - spawn.y);
    if (d > bestDist) {
      bestDist = d;
      stairsDown = pt;
    }
  }
  tiles[idxOf(stairsDown.x, stairsDown.y)].kind = 'stairs_down';
  tiles[idxOf(stairsDown.x, stairsDown.y)].liquid = null;

  const stairsUp = { x: spawn.x, y: spawn.y };
  tiles[idxOf(spawn.x, spawn.y)].kind = 'stairs_up';
  tiles[idxOf(spawn.x, spawn.y)].liquid = null;

  const built = applyArchitecturalSetPieces(rng, tiles, depth, biome, spawn, stairsDown, stairsUp, floorCoords, ctx);

  // Phase 24B: open 64x40 surface outer borders where interior terrain is walkable, plus guaranteed
  // cardinal trailheads. Legacy 40x25 maps are untouched so they stay byte-identical.
  if (depth === 0 && dims.w === SURFACE_MAP_W && dims.h === SURFACE_MAP_H) {
    const openBorderCell = (x: number, y: number) => {
      const t = tiles[idxOf(x, y)];
      if (t && t.kind === 'wall') {
        t.kind = 'floor';
        t.liquid = null;
        if ('wallHp' in t) (t as any).wallHp = undefined;
        built.floorCoords.push({ x, y });
      }
    };
    for (let x = 1; x < MAP_W - 1; x++) {
      if (isZoneTileWalkable(tiles[idxOf(x, 1)])) openBorderCell(x, 0);
      if (isZoneTileWalkable(tiles[idxOf(x, MAP_H - 2)])) openBorderCell(x, MAP_H - 1);
    }
    for (let y = 1; y < MAP_H - 1; y++) {
      if (isZoneTileWalkable(tiles[idxOf(1, y)])) openBorderCell(0, y);
      if (isZoneTileWalkable(tiles[idxOf(MAP_W - 2, y)])) openBorderCell(MAP_W - 1, y);
    }
    // Guarantee a 3-tile trailhead on each cardinal edge, carving inward until it meets walkable floor.
    const cx = Math.floor(MAP_W / 2);
    const cy = Math.floor(MAP_H / 2);
    const carveInward = (sx: number, sy: number, dx: number, dy: number) => {
      for (let step = 0; step < 10; step++) {
        const tx = sx + dx * step;
        const ty = sy + dy * step;
        if (!inBounds(tx, ty)) break;
        const t = tiles[idxOf(tx, ty)];
        if (step > 0 && isZoneTileWalkable(t)) break;
        if (t.kind === 'wall') openBorderCell(tx, ty);
      }
    };
    for (const off of [-1, 0, 1]) {
      carveInward(cx + off, 0, 0, 1);
      carveInward(cx + off, MAP_H - 1, 0, -1);
      carveInward(0, cy + off, 1, 0);
      carveInward(MAP_W - 1, cy + off, -1, 0);
    }
    // A trailhead or border opening can end short of open ground and leave a stub cut off from the map.
    // Join every such pocket to the largest region of open ground.
    for (const c of joinStrandedBorderPockets(tiles)) built.floorCoords.push(c);
  }

  // A cave pocket can wall the arrival point off from the way down, and a cached stratum never re-rolls.
  // New-size maps only (56x36 strata, 64x40 surface): legacy 40x25 maps stay byte-identical.
  if (
    (depth >= 1 && dims.w === STRATUM_MAP_W && dims.h === STRATUM_MAP_H) ||
    (depth === 0 && dims.w === SURFACE_MAP_W && dims.h === SURFACE_MAP_H)
  ) {
    // The Deep Sump's shaft is sealed on purpose: its seals are the way down, never a carved corridor.
    if (ctx?.landmarkId !== 'deep_sump') joinStairsToArrival(tiles, built.spawn, built.stairsDown);
  }

  return {
    tiles,
    mapW: dims.w,
    mapH: dims.h,
    spawn: built.spawn,
    stairsDown: built.stairsDown,
    stairsUp: built.stairsUp,
    floorCoords: built.floorCoords,
  };
}
