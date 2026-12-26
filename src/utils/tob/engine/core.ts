/**
 * Caverns of Tob engine: the ground floor: map size bindings, seeded RNG, tile tests, the log, cloneForMutation. It imports no other engine code.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { type ChronicleKind, appendChronicleEntry, encodeChronicleSnapshot } from '../tobChronicle';
import { areActorsHostile } from '../tobFactions';
import { buildEffectiveFactionRep } from '../tobHistory';
import type { LogTone, TileCell, TileKind, TobActor, TobGameState } from './model';

// Caverns of Tob — Core Roguelike Engine (Phase 3: Overworld, Strata, Factions, Water Economy & Trading)

/**
 * Phase 24A: the live local map's size. Zones differ in size (saves from before Phase 24A hold 40x25 zones,
 * new surface zones are 64x40 and strata 56x36), so these are rebound to whichever map the engine is working
 * on (bindStateMap, installZoneMap, withMapDims, generateStratumMap) and everything reads them through
 * idxOf / inBounds. Never assign them directly; outside the engine ask getMapDims(state).
 */
export let MAP_W = 40;
export let MAP_H = 25;
export const LEGACY_MAP_W = 40;
export const LEGACY_MAP_H = 25;
export const SURFACE_MAP_W = 64;
export const SURFACE_MAP_H = 40;
export const STRATUM_MAP_W = 56;
export const STRATUM_MAP_H = 36;
/** The world map. Its first LEGACY_OW_W columns are the old world, tile for tile; the rest is the far shore. */
export const OW_W = 50;
export const LEGACY_OW_W = 40;
export const OW_H = 25;

// ============================================================================
// Seeded PRNG
// ============================================================================
export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

export function nextRand(state: { rngState: number }): number {
  let t = (state.rngState = (state.rngState + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(state: { rngState: number }, min: number, max: number): number {
  return min + Math.floor(nextRand(state) * (max - min + 1));
}

export function pickOne<T>(state: { rngState: number }, list: readonly T[]): T {
  return list[Math.floor(nextRand(state) * list.length)];
}

export function idxOf(x: number, y: number): number {
  return y * MAP_W + x;
}

export function owIdxOf(x: number, y: number): number {
  return y * OW_W + x;
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
}

export interface MapDims {
  w: number;
  h: number;
}

/** Points the engine at a map of this size. */
export function bindMapDims(w: number, h: number): void {
  MAP_W = w;
  MAP_H = h;
}

/** The size a newly generated zone gets: surface (towns and landmarks included) 64x40, every stratum 56x36. */
export function getZoneDims(depth: number): MapDims {
  return depth > 0 ? { w: STRATUM_MAP_W, h: STRATUM_MAP_H } : { w: SURFACE_MAP_W, h: SURFACE_MAP_H };
}

/** A map's size from its cell count, for saves that never recorded one (all 40x25 before Phase 24A). */
export function inferMapDims(cells: number | undefined): MapDims {
  for (const d of [
    { w: SURFACE_MAP_W, h: SURFACE_MAP_H },
    { w: STRATUM_MAP_W, h: STRATUM_MAP_H },
  ]) {
    if (cells === d.w * d.h) return d;
  }
  return { w: LEGACY_MAP_W, h: LEGACY_MAP_H };
}

/** The live map's size for this state. */
export function getMapDims(state: { mapW?: number; mapH?: number; tiles?: readonly unknown[] }): MapDims {
  if (state.mapW && state.mapH && (!state.tiles || state.tiles.length === state.mapW * state.mapH)) {
    return { w: state.mapW, h: state.mapH };
  }
  return inferMapDims(state.tiles?.length);
}

/** Binds the engine to this state's map. The UI calls it once per render; every action does it on cloning. */
export function bindStateMap(state: { mapW?: number; mapH?: number; tiles?: readonly unknown[] }): MapDims {
  const d = getMapDims(state);
  bindMapDims(d.w, d.h);
  return d;
}

/** Runs `fn` against a map of another size and rebinds the previous one afterwards. */
export function withMapDims<T>(w: number, h: number, fn: () => T): T {
  const prevW = MAP_W;
  const prevH = MAP_H;
  bindMapDims(w, h);
  try {
    return fn();
  } finally {
    bindMapDims(prevW, prevH);
  }
}

export function isWalkableTile(kind: TileKind): boolean {
  return (
    kind !== 'wall' &&
    kind !== 'pillar' &&
    kind !== 'shrine' &&
    kind !== 'door' &&
    kind !== 'vault_door' &&
    kind !== 'furniture'
  );
}

export function isOpaqueTile(kind: TileKind): boolean {
  return kind === 'wall' || kind === 'pillar' || kind === 'door' || kind === 'vault_door';
}

/** Quirk batch 5: what stops an eye: anything opaque, or a cloud of steam. */
export function isSightBlocked(tile: TileCell): boolean {
  return isOpaqueTile(tile.kind) || (tile.steamTurns ?? 0) > 0;
}

export function attrMod(score: number): number {
  return Math.floor((score - 16) / 2);
}

export function isHostileToPlayer(state: TobGameState, actor: TobActor): boolean {
  if (actor.isPlayer || actor.isFollower || actor.isDormantBody) return false;
  const effRep = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  return areActorsHostile(state.player, actor, effRep);
}
export function pushLog(state: TobGameState, text: string, tone: LogTone = 'info'): void {
  state.logs.push({
    id: state.nextId++,
    turn: state.turn,
    // A name that brings its own article ("The Cistern-Mind") keeps just the one.
    text: text.replace(/\b([Tt])he The /g, '$1he '),
    tone,
  });
  if (state.logs.length > 140) {
    state.logs.splice(0, state.logs.length - 140);
  }
}

// ============================================================================
// Enemy & Follower AI + Turn Scheduler
// ============================================================================
export function getActorAt(state: TobGameState, x: number, y: number): TobActor | null {
  if (state.player.x === x && state.player.y === y) return state.player;
  return state.enemies.find((e) => e.x === x && e.y === y) ?? null;
}

// ============================================================================
// Player Actions
// ============================================================================
/**
 * Phase 24A: makes `tiles` the live local map, binds the engine to its size and resizes `visible`.
 * Every zone change goes through here; `explored` is the caller's to set (fresh or from the cache).
 */
export function installZoneMap(state: TobGameState, tiles: TileCell[], mapW?: number, mapH?: number): void {
  const d = mapW && mapH && tiles.length === mapW * mapH ? { w: mapW, h: mapH } : inferMapDims(tiles.length);
  state.tiles = tiles;
  state.mapW = d.w;
  state.mapH = d.h;
  bindMapDims(d.w, d.h);
  state.visible = new Uint8Array(d.w * d.h);
  state.routineZoneKey = undefined;
}

/** The nearest open, unoccupied tile within `reach` of a spot (never acid or lava), or null. Draws no RNG. */
export function findOpenBeside(state: TobGameState, x: number, y: number, reach = 1): { x: number; y: number } | null {
  for (let r = 1; r <= reach; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !inBounds(x + dx, y + dy)) continue;
        const t = state.tiles[idxOf(x + dx, y + dy)];
        if (!isWalkableTile(t.kind) || t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava') continue;
        if (!getActorAt(state, x + dx, y + dy)) return { x: x + dx, y: y + dy };
      }
    }
  }
  return null;
}

export function cloneForMutation(prev: TobGameState): TobGameState {
  bindStateMap(prev);
  return {
    ...prev,
    // Phase 13.2: copy every cell so in-place writes to liquid / fireTurns / iceTurns / kind on the
    // clone can never leak into `prev.tiles` (React may replay an update against the old state).
    tiles: prev.tiles.map((c) => ({ ...c })),
    visible: new Uint8Array(prev.visible),
    explored: new Uint8Array(prev.explored),
    factionRep: { ...prev.factionRep },
    player: {
      ...prev.player,
      attrs: { ...prev.player.attrs },
      mutations: [...prev.player.mutations],
      mutationRanks: prev.player.mutationRanks ? { ...prev.player.mutationRanks } : prev.player.mutationRanks,
      installedCybernetics: prev.player.installedCybernetics ? [...prev.player.installedCybernetics] : prev.player.installedCybernetics,
      abilities: prev.player.abilities.map((a) => ({ ...a })),
      bodyParts: prev.player.bodyParts.map((bp) => ({ ...bp })),
      // Vessels are replaced copy-on-write by the liquid verbs; copy them anyway so a stray
      // in-place write cannot reach the previous state.
      inventory: prev.player.inventory.map((it) => (it.vesselKind ? { ...it } : it)),
      // Mutated in place by pour/scoop/decant and the per-turn meal countdowns; copy so the
      // previous state is never edited (React may replay an update against it).
      flasks: prev.player.flasks ? { ...prev.player.flasks } : prev.player.flasks,
      ammoPool: prev.player.ammoPool ? { ...prev.player.ammoPool } : prev.player.ammoPool,
      mealBuff: prev.player.mealBuff ? { ...prev.player.mealBuff } : prev.player.mealBuff,
      customMeal: prev.player.customMeal ? { ...prev.player.customMeal } : prev.player.customMeal,
      combatCooldowns: prev.player.combatCooldowns ? { ...prev.player.combatCooldowns } : prev.player.combatCooldowns,
      skillCooldowns: prev.player.skillCooldowns ? { ...prev.player.skillCooldowns } : prev.player.skillCooldowns,
      skillTurns: prev.player.skillTurns ? { ...prev.player.skillTurns } : prev.player.skillTurns,
      crimes: prev.player.crimes ? { ...prev.player.crimes } : prev.player.crimes,
    },
    enemies: prev.enemies.map((e) => ({
      ...e,
      bodyParts: e.bodyParts.map((bp) => ({ ...bp })),
      shopStock: e.shopStock ? [...e.shopStock] : undefined,
      ammoPool: e.ammoPool ? { ...e.ammoPool } : e.ammoPool,
      mealBuff: e.mealBuff ? { ...e.mealBuff } : e.mealBuff,
      // Present on a dominator's empty body and on bodies they have left.
      combatCooldowns: e.combatCooldowns ? { ...e.combatCooldowns } : undefined,
      skillCooldowns: e.skillCooldowns ? { ...e.skillCooldowns } : undefined,
      skillTurns: e.skillTurns ? { ...e.skillTurns } : undefined,
      // A dominator's empty body carries the crime tally.
      crimes: e.crimes ? { ...e.crimes } : e.crimes,
    })),
    // The pilgrim's own body in a Golem's cockpit is in no roster, so it is copied here.
    domination: prev.domination?.cockpit
      ? { ...prev.domination, cockpit: { ...prev.domination.cockpit, bodyParts: prev.domination.cockpit.bodyParts.map((bp) => ({ ...bp })) } }
      : prev.domination,
    timelineReverted: undefined,
    clairvoyance: prev.clairvoyance ? { ...prev.clairvoyance } : prev.clairvoyance,
    groundItems: [...prev.groundItems],
    logs: [...prev.logs],
    pendingAudio: [],
    recentPopups: [],
    recentShots: [],
  };
}

/**
 * Pass C: records a deterministic Journal Chronology milestone with a compact 11x7 tile snapshot.
 * Zero RNG, zero nextId mutations, deduped on dedupeKey, capped at CHRONICLE_MAX_ENTRIES (20).
 */
export function recordChronicleMilestone(
  state: TobGameState,
  kind: ChronicleKind,
  title: string,
  detail: string,
  dedupeKey?: string
): void {
  if (!state.tiles || state.tiles.length === 0) return;
  const dims = getMapDims(state);
  const owTile = state.overworld?.[owIdxOf(state.owX, state.owY)];
  const snap = encodeChronicleSnapshot({
    tiles: state.tiles,
    mapW: dims.w,
    mapH: dims.h,
    explored: state.explored,
    visible: state.visible,
    enemies: state.enemies,
    px: state.player.x,
    py: state.player.y,
    biome: owTile?.biome ?? 'salt_dunes',
    depth: state.depth,
  });
  const id = `chr-${state.turn}-${(state.chronicle?.length ?? 0) + 1}`;
  state.chronicle = appendChronicleEntry(state.chronicle, {
    id,
    turn: state.turn,
    kind,
    title,
    detail,
    zoneName: state.zoneName,
    depth: state.depth,
    owX: state.owX,
    owY: state.owY,
    ...(dedupeKey ? { dedupeKey } : {}),
    snap,
  });
}
