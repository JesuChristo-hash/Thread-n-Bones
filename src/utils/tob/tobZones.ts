export const PARASANG_SIZE = 3;

export interface ZoneCoords {
  owX: number;
  owY: number;
  subX: number;
  subY: number;
  depth: number;
}

export interface CompressedZoneRecord {
  zoneName: string;
  biomeTint: string;
  biome: string;
  owX: number;
  owY: number;
  subX: number;
  subY: number;
  depth: number;
  tileDeltas: Array<[number, any]>;
  /** Phase 24A: the zone's map size. Missing in saves from before it, which were all 40x25. */
  mapW?: number;
  mapH?: number;
  exploredB64: string;
  exploredLen: number;
  enemies: any[];
  groundItems: any[];
  playerX: number;
  playerY: number;
}

export function makeZoneCacheKey(
  owX: number,
  owY: number,
  subX: number,
  subY: number,
  depth: number
): string {
  return `${owX}:${owY}:${subX}:${subY}:${depth}`;
}

export function parseZoneCacheKey(key: string): ZoneCoords | null {
  const parts = key.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return null;
  if (parts.length === 5) {
    return { owX: parts[0], owY: parts[1], subX: parts[2], subY: parts[3], depth: parts[4] };
  }
  if (parts.length === 3) {
    return { owX: parts[0], owY: parts[1], subX: 1, subY: 1, depth: parts[2] };
  }
  return null;
}

/**
 * Center sub-screen (1,1) preserves the legacy seed so settlements and landmarks
 * generate identically; the 8 surrounding parasang screens get distinct seeds.
 */
export function getSubScreenSeed(
  seed: string,
  owX: number,
  owY: number,
  subX: number,
  subY: number,
  depth: number
): string {
  if (subX === 1 && subY === 1) {
    return `${seed}:ow:${owX}:${owY}:${depth}`;
  }
  return `${seed}:ow:${owX}:${owY}:sub:${subX}:${subY}:${depth}`;
}

/**
 * Settlements occupy the center screen [1,1] of their 3x3 parasang;
 * the 8 surrounding sub-screens render as wild outskirts of the town's origin biome
 * (Salt-Well sits in dunes, Spindle Bazaar in mountains). Falls back to bone jungle for
 * settlements with no recorded origin (pre-12.2 saves). Cached zones keep their stored biome.
 */
export function getSubScreenBiome<T extends string>(
  owBiome: T,
  subX: number,
  subY: number,
  originBiome?: T
): T {
  if (owBiome === 'settlement' && (subX !== 1 || subY !== 1)) {
    return (originBiome && originBiome !== 'settlement' ? originBiome : 'bone_jungle') as T;
  }
  return owBiome;
}

export function packBitArray(arr: Uint8Array): string {
  const byteLen = Math.ceil(arr.length / 8);
  const packed = new Uint8Array(byteLen);
  for (let i = 0; i < arr.length; i++) {
    if (arr[i]) {
      packed[i >> 3] |= 1 << (i & 7);
    }
  }
  let bin = '';
  for (let i = 0; i < packed.length; i++) {
    bin += String.fromCharCode(packed[i]);
  }
  if (typeof btoa === 'function') {
    return btoa(bin);
  }
  return Buffer.from(packed).toString('base64');
}

export function unpackBitArray(b64: string, expectedLen: number): Uint8Array {
  const out = new Uint8Array(expectedLen);
  if (!b64) return out;
  let bytes: Uint8Array;
  if (typeof atob === 'function') {
    const bin = atob(b64);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } else {
    bytes = new Uint8Array(Buffer.from(b64, 'base64'));
  }
  for (let i = 0; i < expectedLen; i++) {
    const byteIdx = i >> 3;
    if (byteIdx < bytes.length && (bytes[byteIdx] & (1 << (i & 7))) !== 0) {
      out[i] = 1;
    }
  }
  return out;
}

export function compressZoneRecord(
  zone: {
    zoneName: string;
    biomeTint: string;
    tiles: any[];
    explored: Uint8Array | number[];
    enemies: any[];
    groundItems: any[];
    playerX: number;
    playerY: number;
  },
  baseTiles: any[],
  meta: ZoneCoords & { biome: string; mapW?: number; mapH?: number }
): CompressedZoneRecord {
  const tileDeltas: Array<[number, any]> = [];
  const len = Math.min(zone.tiles.length, baseTiles.length);
  for (let i = 0; i < len; i++) {
    if (JSON.stringify(zone.tiles[i]) !== JSON.stringify(baseTiles[i])) {
      tileDeltas.push([i, zone.tiles[i]]);
    }
  }
  const exploredArr =
    zone.explored instanceof Uint8Array ? zone.explored : new Uint8Array(zone.explored || []);
  return {
    zoneName: zone.zoneName,
    biomeTint: zone.biomeTint,
    biome: meta.biome,
    owX: meta.owX,
    owY: meta.owY,
    subX: meta.subX,
    subY: meta.subY,
    depth: meta.depth,
    ...(meta.mapW && meta.mapH ? { mapW: meta.mapW, mapH: meta.mapH } : {}),
    tileDeltas,
    exploredB64: packBitArray(exploredArr),
    exploredLen: exploredArr.length,
    enemies: zone.enemies || [],
    groundItems: zone.groundItems || [],
    playerX: zone.playerX,
    playerY: zone.playerY,
  };
}

export function decompressZoneRecord(
  rec: CompressedZoneRecord,
  baseTiles: any[]
): {
  zoneName: string;
  biomeTint: string;
  biome: string;
  owX: number;
  owY: number;
  subX: number;
  subY: number;
  depth: number;
  mapW?: number;
  mapH?: number;
  tiles: any[];
  explored: Uint8Array;
  enemies: any[];
  groundItems: any[];
  playerX: number;
  playerY: number;
} {
  const tiles = baseTiles.slice();
  if (Array.isArray(rec.tileDeltas)) {
    for (const [idx, cell] of rec.tileDeltas) {
      if (idx >= 0 && idx < tiles.length) {
        tiles[idx] = cell;
      }
    }
  }
  return {
    zoneName: rec.zoneName,
    biomeTint: rec.biomeTint,
    biome: rec.biome,
    owX: rec.owX,
    owY: rec.owY,
    subX: rec.subX,
    subY: rec.subY,
    depth: rec.depth,
    mapW: rec.mapW,
    mapH: rec.mapH,
    tiles,
    explored: unpackBitArray(rec.exploredB64, rec.exploredLen || tiles.length),
    enemies: rec.enemies || [],
    groundItems: rec.groundItems || [],
    playerX: rec.playerX,
    playerY: rec.playerY,
  };
}

export interface ScreenEdgeTransition {
  owX: number;
  owY: number;
  subX: number;
  subY: number;
  entryX: number;
  entryY: number;
  crossedParasang: boolean;
}

export function resolveScreenEdgeStep(
  owX: number,
  owY: number,
  subX: number,
  subY: number,
  nx: number,
  ny: number,
  mapW: number,
  mapH: number,
  owW: number,
  owH: number
): ScreenEdgeTransition | null {
  let nextOwX = owX;
  let nextOwY = owY;
  let nextSubX = subX;
  let nextSubY = subY;
  let entryX = Math.max(1, Math.min(mapW - 2, nx));
  let entryY = Math.max(1, Math.min(mapH - 2, ny));

  if (nx < 0) {
    nextSubX -= 1;
    entryX = mapW - 2;
    if (nextSubX < 0) {
      nextOwX -= 1;
      nextSubX = PARASANG_SIZE - 1;
    }
  } else if (nx >= mapW) {
    nextSubX += 1;
    entryX = 1;
    if (nextSubX >= PARASANG_SIZE) {
      nextOwX += 1;
      nextSubX = 0;
    }
  }

  if (ny < 0) {
    nextSubY -= 1;
    entryY = mapH - 2;
    if (nextSubY < 0) {
      nextOwY -= 1;
      nextSubY = PARASANG_SIZE - 1;
    }
  } else if (ny >= mapH) {
    nextSubY += 1;
    entryY = 1;
    if (nextSubY >= PARASANG_SIZE) {
      nextOwY += 1;
      nextSubY = 0;
    }
  }

  if (nextOwX < 0 || nextOwX >= owW || nextOwY < 0 || nextOwY >= owH) {
    return null;
  }

  return {
    owX: nextOwX,
    owY: nextOwY,
    subX: nextSubX,
    subY: nextSubY,
    entryX,
    entryY,
    crossedParasang: nextOwX !== owX || nextOwY !== owY,
  };
}

/**
 * Places migrating followers on valid walkable tiles around (playerX, playerY)
 * without stacking on walls, closed doors, or other actors.
 */
export function placeRetinueNearPlayer<T extends { x: number; y: number }, Tile>(
  retinue: T[],
  tiles: Tile[],
  isTileWalkable: (tile: Tile | undefined) => boolean,
  existingActors: Array<{ x: number; y: number }>,
  playerX: number,
  playerY: number,
  mapW: number,
  mapH: number
): T[] {
  if (!retinue || retinue.length === 0) return [];
  const occupied = new Set<number>([playerY * mapW + playerX]);
  for (const a of existingActors) {
    occupied.add(a.y * mapW + a.x);
  }

  const placed: T[] = [];
  for (const member of retinue) {
    let found: { x: number; y: number } | null = null;
    for (let r = 1; r <= 5 && !found; r++) {
      for (let dy = -r; dy <= r && !found; dy++) {
        for (let dx = -r; dx <= r && !found; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const tx = playerX + dx;
          const ty = playerY + dy;
          if (tx <= 0 || tx >= mapW - 1 || ty <= 0 || ty >= mapH - 1) continue;
          const idx = ty * mapW + tx;
          if (!occupied.has(idx) && isTileWalkable(tiles[idx])) {
            found = { x: tx, y: ty };
            occupied.add(idx);
          }
        }
      }
    }
    if (found) {
      placed.push({ ...member, x: found.x, y: found.y });
    } else {
      placed.push({ ...member, x: playerX, y: playerY });
    }
  }
  return placed;
}

/**
 * Phase 24A: where a step off one zone's edge lands in a neighbour of another size. The crossed edge maps to
 * the far edge of the destination; the other coordinate keeps its place along the edge, scaled. With equal
 * sizes this is exactly `resolveScreenEdgeStep`'s own entry point.
 */
export function rescaleEdgeEntry(
  nx: number,
  ny: number,
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): { x: number; y: number } {
  const along = (v: number, src: number, dst: number) =>
    Math.max(1, Math.min(dst - 2, src > 1 ? Math.round((v * (dst - 1)) / (src - 1)) : v));
  const x = nx < 0 ? dstW - 2 : nx >= srcW ? 1 : along(nx, srcW, dstW);
  const y = ny < 0 ? dstH - 2 : ny >= srcH ? 1 : along(ny, srcH, dstH);
  return { x, y };
}
