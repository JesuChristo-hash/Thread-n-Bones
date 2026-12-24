/**
 * Caverns of Tob engine: towns, vaults and landmarks laid over generated ground.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { LiquidKind } from '../tobLiquids';
import { getGlimmerHunterChance } from '../tobMind';
import { SUMP_LAYOUT, SUMP_PLAN_H, SUMP_PLAN_W, SUMP_STRATA } from '../tobSump';
import { buildSettlementLayout } from '../tobVillages';
import { buildSumpStratum } from '../../tobEngine';
import type { OverworldBiome, TileCell, TileFeature, TileKind, TobGameState, WallMaterial } from './model';
import {
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  MAP_H,
  MAP_W,
  idxOf,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
  withMapDims,
} from './core';
import { ITEM_TEMPLATES } from './itemTemplates';
import { buildBodyParts } from './stats';
import { createItemFromTemplate } from './items';
import { assignWallMaterials } from './walls';
import { isZoneTileWalkable } from './joinery';
import type { ZoneGenContext } from './worldgen';
import { getPsychicGlimmer } from './chargen';
import { getErrandHere } from './errand';

// ============================================================================
// Phase 2.4: Built-Out Oakhaven, Architectural Vaults, Ranged AI & Stratum -5 Boss
// ============================================================================
/** Phase 24A: whether the live map is larger than the 40x25 frame towns and landmarks are drawn for. */
export function isFramedMap(): boolean {
  return MAP_W !== LEGACY_MAP_W || MAP_H !== LEGACY_MAP_H;
}

/**
 * Phase 24A: where a 40x25 town or landmark frame sits on the live map: centred, or at (0, 0) on a legacy map.
 * Town residents, the pickaxe and every other spot a layout names in frame coordinates shift by this.
 */
export function getSetPieceFrame(): { ox: number; oy: number } {
  return {
    ox: Math.max(0, Math.floor((MAP_W - LEGACY_MAP_W) / 2)),
    oy: Math.max(0, Math.floor((MAP_H - LEGACY_MAP_H) / 2)),
  };
}

/**
 * Phase 24A: draws a town or landmark on a 40x25 frame exactly as before, then sets it in the middle of the
 * live map. The frame's outermost ring (its old map border) is dropped so the town opens onto the country
 * around it, every pocket is joined back to the main ground (carving wild rock, never the frame), and a
 * town's outskirts stay dry: its water is the cistern's, not free puddles.
 */
function frameLegacySetPiece(
  rng: { rngState: number },
  tiles: TileCell[],
  depth: number,
  biome: OverworldBiome,
  ctx?: ZoneGenContext
): {
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number };
  floorCoords: Array<{ x: number; y: number }>;
} {
  const W = MAP_W;
  const H = MAP_H;
  const FW = LEGACY_MAP_W;
  const FH = LEGACY_MAP_H;
  const { ox, oy } = getSetPieceFrame();
  const sub: TileCell[] = new Array(FW * FH);
  const subFloors: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      sub[y * FW + x] = { ...tiles[(y + oy) * W + (x + ox)] };
      if (sub[y * FW + x].kind === 'floor') subFloors.push({ x, y });
    }
  }
  const mid = { x: Math.floor(FW / 2), y: Math.floor(FH / 2) };
  const built = withMapDims(FW, FH, () =>
    applyArchitecturalSetPieces(rng, sub, depth, biome, mid, mid, mid, subFloors, ctx)
  );
  const inFrame = (x: number, y: number) => x > ox && y > oy && x < ox + FW - 1 && y < oy + FH - 1;
  for (let y = 1; y < FH - 1; y++) {
    for (let x = 1; x < FW - 1; x++) tiles[(y + oy) * W + (x + ox)] = sub[y * FW + x];
  }
  for (let i = 0; i < tiles.length; i++) {
    const x = i % W;
    const y = Math.floor(i / W);
    if (inFrame(x, y)) continue;
    // The country's own stairs were placed before the frame: the frame's stairs are the zone's.
    if (tiles[i].kind === 'stairs_up' || tiles[i].kind === 'stairs_down') tiles[i] = { ...tiles[i], kind: 'floor' };
    if (biome === 'settlement' && tiles[i].liquid) tiles[i] = { ...tiles[i], liquid: null };
  }

  // Join every pocket of open ground to the spawn's, cheapest through wild rock (Dijkstra, no RNG).
  const spawn = { x: built.spawn.x + ox, y: built.spawn.y + oy };
  const open = (i: number) => isZoneTileWalkable(tiles[i]) || tiles[i].kind === 'door';
  const region = new Int32Array(W * H).fill(-1);
  const flood = (start: number, id: number) => {
    const q = [start];
    region[start] = id;
    for (let k = 0; k < q.length; k++) {
      const cx = q[k] % W;
      const cy = Math.floor(q[k] / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx <= 0 || ny <= 0 || nx >= W - 1 || ny >= H - 1) continue;
        const ni = ny * W + nx;
        if (region[ni] === -1 && open(ni)) {
          region[ni] = id;
          q.push(ni);
        }
      }
    }
  };
  flood(spawn.y * W + spawn.x, 0);
  for (let i = 0; i < W * H; i++) {
    const x = i % W;
    const y = Math.floor(i / W);
    if (region[i] !== -1 || x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1 || !open(i)) continue;
    // Shortest carve from this pocket to ground already joined. Frame cells cost far more than wild rock.
    const pocket: number[] = [];
    const pq = [i];
    const mark = new Uint8Array(W * H);
    mark[i] = 1;
    for (let k = 0; k < pq.length; k++) {
      pocket.push(pq[k]);
      const px = pq[k] % W;
      const py = Math.floor(pq[k] / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx <= 0 || ny <= 0 || nx >= W - 1 || ny >= H - 1) continue;
        const ni = ny * W + nx;
        if (!mark[ni] && region[ni] === -1 && open(ni)) {
          mark[ni] = 1;
          pq.push(ni);
        }
      }
    }
    if (pocket.every((c) => inFrame(c % W, Math.floor(c / W)))) {
      // Sealed by the layout itself (a vault behind its door): left as drawn.
      for (const c of pocket) region[c] = -2;
      continue;
    }
    const dist = new Float64Array(W * H).fill(Infinity);
    const from = new Int32Array(W * H).fill(-1);
    const frontier: number[] = [];
    for (const c of pocket) {
      dist[c] = 0;
      frontier.push(c);
    }
    let reached = -1;
    while (frontier.length > 0) {
      let best = 0;
      for (let k = 1; k < frontier.length; k++) if (dist[frontier[k]] < dist[frontier[best]]) best = k;
      const cur = frontier.splice(best, 1)[0];
      if (region[cur] === 0) {
        reached = cur;
        break;
      }
      const px = cur % W;
      const py = Math.floor(cur / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx <= 0 || ny <= 0 || nx >= W - 1 || ny >= H - 1) continue;
        const ni = ny * W + nx;
        const step = open(ni) ? 0.01 : inFrame(nx, ny) ? 60 : 1;
        if (dist[cur] + step < dist[ni]) {
          if (dist[ni] === Infinity) frontier.push(ni);
          dist[ni] = dist[cur] + step;
          from[ni] = cur;
        }
      }
    }
    for (let c = reached; c !== -1; c = from[c]) {
      if (!open(c)) tiles[c] = { kind: 'floor', liquid: null, glyphVariant: tiles[c].glyphVariant ?? 0 };
    }
    for (const c of pocket) region[c] = 0;
    flood(spawn.y * W + spawn.x, 0);
  }
  assignWallMaterials(tiles, depth, biome);

  const floorCoords: Array<{ x: number; y: number }> = [];
  for (const f of built.floorCoords) floorCoords.push({ x: f.x + ox, y: f.y + oy });
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      if (!inFrame(x, y) && tiles[y * W + x].kind === 'floor') floorCoords.push({ x, y });
    }
  }
  return {
    spawn,
    stairsDown: { x: built.stairsDown.x + ox, y: built.stairsDown.y + oy },
    stairsUp: { x: built.stairsUp.x + ox, y: built.stairsUp.y + oy },
    floorCoords,
  };
}

export function applyArchitecturalSetPieces(
  rng: { rngState: number },
  tiles: TileCell[],
  depth: number,
  biome: OverworldBiome,
  spawn: { x: number; y: number },
  stairsDown: { x: number; y: number },
  stairsUp: { x: number; y: number },
  floorCoords: Array<{ x: number; y: number }>,
  ctx?: ZoneGenContext
): {
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number };
  floorCoords: Array<{ x: number; y: number }>;
} {
  // Phase 24A: towns and named landmarks are drawn for a 40x25 frame. On a larger map they are drawn at that
  // size and set in the middle of the wider country around them (identical layouts, just more room).
  if (depth === 0 && (biome === 'settlement' || ctx?.landmarkId) && isFramedMap()) {
    return frameLegacySetPiece(rng, tiles, depth, biome, ctx);
  }

  const cx = Math.floor(MAP_W / 2);
  const cy = Math.floor(MAP_H / 2);

  // 1. Settlements: per-settlement layout generator (Oakhaven, Salt-Well, Spindle Bazaar, Frontier)
  if (depth === 0 && biome === 'settlement') {
    const built = buildSettlementLayout({
      settlementId: ctx?.settlementId ?? 'oakhaven',
      originBiome: ctx?.originBiome,
      tiles,
      mapW: MAP_W,
      mapH: MAP_H,
      idxOf,
      nextRand: () => nextRand(rng),
    });
    // Phase 12.3: every pool the layout lays down belongs to the town.
    for (const t of tiles) {
      if (t.liquid?.kind === 'water') t.civicWater = true;
    }
    assignWallMaterials(tiles, depth, biome);
    return built;
  }

  // 1b. Named Destination Landmarks (Surface entry architecture)
  if (depth === 0 && ctx?.landmarkId) {
    const put = (
      x: number,
      y: number,
      kind: TileKind,
      feature?: TileFeature,
      material?: WallMaterial
    ) => {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return;
      tiles[idxOf(x, y)] = { kind, liquid: null, glyphVariant: (x * 7 + y * 3) % 4, feature };
      if (kind === 'wall') tiles[idxOf(x, y)].material = material ?? 'stone';
    };
    const collectAllFloors = () => {
      const out: Array<{ x: number; y: number }> = [];
      for (let y = 1; y < MAP_H - 1; y++) {
        for (let x = 1; x < MAP_W - 1; x++) {
          if (tiles[idxOf(x, y)].kind === 'floor') out.push({ x, y });
        }
      }
      return out;
    };

    if (ctx.landmarkId === 'rust_wells') {
      // Three iron-ringed bore-wells connected by slag catwalks & a scavenger gantry
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          const rim =
            (x === 1 || y === 1 || x === MAP_W - 2 || y === MAP_H - 2) && nextRand(rng) < 0.55;
          put(x, y, border || rim ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      for (let x = 3; x <= 34; x++) put(x, cy, 'floor', 'path');
      for (let y = 5; y <= 19; y++) put(15, y, 'floor', 'path');
      for (let y = 6; y <= 18; y++) put(28, y, 'floor', 'path');

      const wells: Array<[number, number, LiquidKind]> = [
        [15, 7, 'water'],
        [15, 17, 'oil'],
        [28, cy, 'water'],
      ];
      for (const [wx, wy, lq] of wells) {
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d = Math.abs(dx) + Math.abs(dy);
            if (d === 3) {
              put(wx + dx, wy + dy, 'pillar');
            } else if (d === 2 && (Math.abs(dx) === 2 || Math.abs(dy) === 2)) {
              put(wx + dx, wy + dy, 'floor', 'path');
            } else if (d === 1) {
              tiles[idxOf(wx + dx, wy + dy)] = { kind: 'floor', liquid: { kind: lq, drams: 10 }, glyphVariant: 0 };
            }
          }
        }
      }
      for (let y = 4; y <= 8; y++) {
        for (let x = 4; x <= 9; x++) {
          const edge = x === 4 || x === 9 || y === 4 || y === 8;
          put(x, y, edge ? 'wall' : 'floor', edge ? 'hut_wall' : 'hut_floor', 'chrome');
        }
      }
      put(7, 8, 'door', 'hut_door');
      put(5, 5, 'furniture', 'workbench');
      put(8, 5, 'furniture', 'shelf');
      for (let y = 9; y < cy; y++) put(7, y, 'floor', 'path');

      put(26, cy, 'floor', 'path');
      put(27, cy, 'floor', 'path');
      const newSpawn = { x: 6, y: cy };
      const newUp = { x: 4, y: cy };
      const newDown = { x: 28, y: cy };
      put(newUp.x, newUp.y, 'stairs_up');
      put(newDown.x, newDown.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectAllFloors() };
    }

    if (ctx.landmarkId === 'golgotha_pit') {
      // Concentric sunken sump with four cardinal chute gates and caustic trenches
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          put(x, y, border ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      for (let y = 5; y <= 19; y++) {
        for (let x = 8; x <= 32; x++) {
          const edge = x === 8 || x === 32 || y === 5 || y === 19;
          if (!edge) continue;
          const gate =
            (x === cx && (y === 5 || y === 19)) ||
            (y === cy && (x === 8 || x === 32));
          put(x, y, gate ? 'door' : 'wall', undefined, 'stone');
        }
      }
      for (let y = 8; y <= 16; y++) {
        for (let x = 13; x <= 27; x++) {
          const onRing = x === 13 || x === 27 || y === 8 || y === 16;
          if (!onRing) continue;
          if (x === cx || y === cy) {
            put(x, y, 'floor', 'path');
          } else {
            tiles[idxOf(x, y)] = {
              kind: 'floor',
              liquid: { kind: (x + y) % 2 === 0 ? 'acid' : 'oil', drams: 8 },
              glyphVariant: 0,
            };
          }
        }
      }
      for (const [px, py] of [[15, 10], [25, 10], [15, 14], [25, 14], [10, 7], [30, 7], [10, 17], [30, 17]] as Array<[number, number]>) {
        put(px, py, 'pillar');
      }
      for (let y = 2; y <= 22; y++) {
        if (y !== 5 && y !== 19) put(cx, y, 'floor', 'path');
      }
      for (let x = 4; x <= 36; x++) {
        if (x !== 8 && x !== 32) put(x, cy, 'floor', 'path');
      }

      const newSpawn = { x: cx, y: 3 };
      const newUp = { x: cx, y: 2 };
      const newDown = { x: cx, y: cy };
      put(newUp.x, newUp.y, 'stairs_up');
      put(newDown.x, newDown.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectAllFloors() };
    }

    if (ctx.landmarkId === 'deep_sump') {
      // Act III: the Deep Sump's collar (tobSump.SUMP_LAYOUT), the audit camp before it, wet ground all round.
      const L = SUMP_LAYOUT;
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          put(x, y, border ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      const pool = (x: number, y: number, kind: LiquidKind, drams: number) => {
        tiles[idxOf(x, y)] = { kind: 'floor', liquid: { kind, drams }, glyphVariant: (x * 7 + y * 3) % 4 };
      };
      for (const [x, y] of [[5, 4], [6, 4], [5, 5], [8, 19], [9, 19], [9, 20], [29, 21], [30, 21], [31, 20], [17, 3], [18, 3]] as Array<[number, number]>) {
        pool(x, y, 'brackish_water', 6);
      }
      const c = L.collar;
      for (let y = c.y0; y <= c.y1; y++) {
        for (let x = c.x0; x <= c.x1; x++) {
          // The west wall is two thick: the throat runs through both.
          const wall = x <= c.x0 + 1 || x === c.x1 || y === c.y0 || y === c.y1;
          put(x, y, wall ? 'wall' : 'floor', undefined, 'chrome');
        }
      }
      for (const [x, y] of [[25, 8], [25, 16], [34, 8], [34, 16], [27, 15]] as Array<[number, number]>) pool(x, y, 'brackish_water', 5);
      const g = L.gateRoom;
      for (let y = g.y0; y <= g.y1; y++) {
        for (let x = g.x0; x <= g.x1; x++) {
          const wall = x === g.x0 || x === g.x1 || y === g.y0 || y === g.y1;
          put(x, y, wall ? 'wall' : 'floor', undefined, 'stone');
        }
      }
      for (const f of L.flotsam) put(f.x, f.y, 'floor', 'flotsam');
      put(L.plug.x, L.plug.y, 'furniture', 'bio_plug');
      put(L.leaseStone.x, L.leaseStone.y, 'furniture', 'lease_stone');
      put(L.gate.x, L.gate.y, 'furniture', 'pressure_gate');
      // The audit camp: a folding desk, a survey bench, a stake.
      put(12, 13, 'furniture', 'table');
      put(16, 10, 'furniture', 'workbench');
      put(17, 14, 'furniture', 'standing_stone');
      put(L.up.x, L.up.y, 'stairs_up');
      put(L.shaft.x, L.shaft.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      // The collar is Sultanate chrome; the shaft room and its gate frame are plain stone (dig or melt round it).
      for (let y = c.y0; y <= c.y1; y++) {
        for (let x = c.x0; x <= c.x1; x++) {
          const t = tiles[idxOf(x, y)];
          if (t.kind !== 'wall') continue;
          const inGateRoom = x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1;
          t.material = inGateRoom && x !== c.x1 ? 'stone' : 'chrome';
        }
      }
      return { spawn: { ...L.spawn }, stairsDown: { ...L.shaft }, stairsUp: { ...L.up }, floorCoords: collectAllFloors() };
    }

    if (ctx.landmarkId === 'spindle_spire') {
      // Mirrored chrome colonnade leading to an octagonal pre-collapse Spire Plinth
      for (let y = 0; y < MAP_H; y++) {
        for (let x = 0; x < MAP_W; x++) {
          const border = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
          const mountainFlank = (x <= 5 || x >= MAP_W - 6) && y <= 14;
          put(x, y, border || mountainFlank ? 'wall' : 'floor', undefined, mountainFlank ? 'stone' : 'chrome');
        }
      }
      for (let y = 6; y <= MAP_H - 2; y++) {
        put(cx - 1, y, 'floor', 'path');
        put(cx, y, 'floor', 'path');
        put(cx + 1, y, 'floor', 'path');
      }
      for (const py of [12, 15, 18, 21]) {
        put(cx - 4, py, 'pillar');
        put(cx + 4, py, 'pillar');
        put(cx - 2, py, 'furniture', 'torch');
        put(cx + 2, py, 'furniture', 'torch');
      }
      for (let y = 3; y <= 11; y++) {
        for (let x = 13; x <= 27; x++) {
          const cornerCut =
            (x <= 14 || x >= 26) && (y <= 4 || y >= 10);
          if (cornerCut) continue;
          const edge =
            x === 13 || x === 27 || y === 3 || y === 11 ||
            ((x === 15 || x === 25) && (y === 4 || y === 10));
          const southEntry = y === 11 && Math.abs(x - cx) <= 1;
          const sideVault = y === 7 && (x === 13 || x === 27);
          if (sideVault) {
            tiles[idxOf(x, y)] = {
              kind: 'vault_door',
              material: 'chrome',
              wallHp: 28,
              maxWallHp: 28,
              liquid: null,
              glyphVariant: 0,
            };
          } else {
            put(x, y, edge && !southEntry ? 'wall' : 'floor', undefined, 'chrome');
          }
        }
      }
      for (const [px, py] of [[16, 6], [24, 6], [16, 9], [24, 9]] as Array<[number, number]>) {
        put(px, py, 'pillar');
      }
      tiles[idxOf(cx, 5)].isBecomingNook = true;

      const newSpawn = { x: cx, y: 20 };
      const newUp = { x: cx, y: MAP_H - 2 };
      const newDown = { x: cx, y: 7 };
      put(newUp.x, newUp.y, 'stairs_up');
      put(newDown.x, newDown.y, 'stairs_down');
      assignWallMaterials(tiles, depth, biome);
      return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectAllFloors() };
    }
  }

  // 1c. Sultan Historic Site surface reliquary dais (distinct domain-themed temple court)
  if (depth === 0 && ctx?.historicDomain && !ctx.landmarkId && biome !== 'settlement') {
    const wallMat: WallMaterial =
      ctx.historicDomain === 'chrome'
        ? 'chrome'
        : ctx.historicDomain === 'salt' || ctx.historicDomain === 'frost'
          ? 'salt'
          : 'stone';
    const x1 = cx - 6;
    const x2 = cx + 6;
    const y1 = cy - 4;
    const y2 = cy + 4;
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const edge = x === x1 || x === x2 || y === y1 || y === y2;
        const gate =
          (x === cx && (y === y1 || y === y2)) ||
          (y === cy && (x === x1 || x === x2));
        tiles[idxOf(x, y)] = {
          kind: edge && !gate ? 'wall' : 'floor',
          material: edge && !gate ? wallMat : undefined,
          liquid: null,
          glyphVariant: (x * 5 + y * 3) % 4,
          feature: !edge ? 'path' : undefined,
        };
      }
    }
    for (const [px, py] of [[x1 + 2, y1 + 2], [x2 - 2, y1 + 2], [x1 + 2, y2 - 2], [x2 - 2, y2 - 2]] as Array<[number, number]>) {
      tiles[idxOf(px, py)] = { kind: 'furniture', liquid: null, glyphVariant: 0, feature: 'standing_stone' };
    }
    tiles[idxOf(cx, y1 + 1)] = {
      kind: 'shrine',
      liquid: null,
      glyphVariant: 0,
      shrineSultanIdx: ctx.historicSultanIdx ?? 0,
      shrineInspected: false,
    };
    let curX = spawn.x;
    let curY = spawn.y;
    while (curX !== cx) {
      if (tiles[idxOf(curX, curY)].kind !== 'stairs_up') {
        tiles[idxOf(curX, curY)] = { kind: 'floor', liquid: null, glyphVariant: 0, feature: 'path' };
      }
      curX += curX < cx ? 1 : -1;
    }
    while (curY !== cy) {
      if (tiles[idxOf(curX, curY)].kind !== 'stairs_up') {
        tiles[idxOf(curX, curY)] = { kind: 'floor', liquid: null, glyphVariant: 0, feature: 'path' };
      }
      curY += curY < cy ? 1 : -1;
    }
    if (tiles[idxOf(stairsDown.x, stairsDown.y)].kind === 'stairs_down') {
      tiles[idxOf(stairsDown.x, stairsDown.y)].kind = 'floor';
    }
    const newDown = { x: cx, y: cy + 1 };
    tiles[idxOf(newDown.x, newDown.y)] = { kind: 'stairs_down', liquid: null, glyphVariant: 0 };

    assignWallMaterials(tiles, depth, biome);
    const rebuilt: Array<{ x: number; y: number }> = [];
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        if (tiles[idxOf(x, y)].kind === 'floor') rebuilt.push({ x, y });
      }
    }
    return { spawn, stairsDown: newDown, stairsUp, floorCoords: rebuilt };
  }

  // Act III: the strata under the Deep Sump are drawn from fixed plans (tobSump).
  if (depth >= 1 && ctx?.landmarkId === 'deep_sump' && SUMP_STRATA[depth] && MAP_W === SUMP_PLAN_W && MAP_H === SUMP_PLAN_H) {
    return buildSumpStratum(tiles, depth, biome, SUMP_STRATA[depth]);
  }

  // 2. Stratum -5: Grand Sultan Sanctum Boss Vault
  if (depth === 5) {
    const x1 = cx - 7;
    const x2 = cx + 7;
    const y1 = cy - 4;
    const y2 = cy + 4;
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const edge = x === x1 || x === x2 || y === y1 || y === y2;
        const door = (x === x1 || x === x2) && Math.abs(y - cy) <= 1;
        tiles[idxOf(x, y)] = {
          kind: edge && !door ? 'wall' : 'floor',
          liquid: null,
          glyphVariant: 0,
        };
      }
    }
    // Carve clear approach corridors from both doors
    for (let x = Math.max(2, x1 - 5); x <= Math.min(MAP_W - 3, x2 + 5); x++) {
      if (x < x1 || x > x2) {
        tiles[idxOf(x, cy)].kind = 'floor';
        tiles[idxOf(x, cy)].liquid = null;
      }
    }
    // Four Sanctum pillars + flanking flame braziers + shrine behind throne
    for (const [px, py] of [
      [cx - 4, cy - 2],
      [cx + 4, cy - 2],
      [cx - 4, cy + 2],
      [cx + 4, cy + 2],
    ]) {
      tiles[idxOf(px, py)].kind = 'pillar';
    }
    tiles[idxOf(cx, y1 + 1)].kind = 'shrine';
    tiles[idxOf(cx - 2, cy - 2)].fireTurns = 99;
    tiles[idxOf(cx + 2, cy - 2)].fireTurns = 99;
    // The vault is carved over whatever lay there: put back a stair it covered (a pilgrim who arrived on
    // the vault's door had no way back up, and a lost down-stair cut off the sixth stratum).
    for (const [at, kind] of [
      [stairsUp, 'stairs_up'],
      [stairsDown, 'stairs_down'],
    ] as const) {
      if (at && tiles[idxOf(at.x, at.y)].kind !== kind) tiles[idxOf(at.x, at.y)] = { kind, liquid: null, glyphVariant: 0 };
    }
    assignWallMaterials(tiles, depth, biome);

    const rebuilt: Array<{ x: number; y: number }> = [];
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        if (tiles[idxOf(x, y)].kind === 'floor') rebuilt.push({ x, y });
      }
    }
    return { spawn, stairsDown, stairsUp, floorCoords: rebuilt };
  }

  // 3. Subterranean Set-Piece Chamber (Strata 1-4)
  if (depth >= 1) {
    const vw = 9;
    const vh = 7;
    const vx = Math.max(3, Math.min(MAP_W - vw - 4, cx - 4 + randInt(rng, -5, 5)));
    const vy = Math.max(3, Math.min(MAP_H - vh - 4, cy - 3 + randInt(rng, -3, 3)));
    const avoidSpawn = Math.hypot(vx + 4 - spawn.x, vy + 3 - spawn.y) > 5;
    if (avoidSpawn) {
      for (let y = vy; y < vy + vh; y++) {
        for (let x = vx; x < vx + vw; x++) {
          if (x === stairsDown.x && y === stairsDown.y) continue;
          if (x === stairsUp.x && y === stairsUp.y) continue;
          const edge = x === vx || x === vx + vw - 1 || y === vy || y === vy + vh - 1;
          const door = (x === vx + 4 && (y === vy || y === vy + vh - 1)) || (y === vy + 3 && (x === vx || x === vx + vw - 1));
          tiles[idxOf(x, y)] = {
            kind: edge ? (door ? 'door' : 'wall') : 'floor',
            liquid: null,
            glyphVariant: 1,
          };
        }
      }
      tiles[idxOf(vx + 2, vy + 2)].kind = 'pillar';
      tiles[idxOf(vx + vw - 3, vy + 2)].kind = 'pillar';
      tiles[idxOf(vx + 2, vy + vh - 3)].kind = 'pillar';
      tiles[idxOf(vx + vw - 3, vy + vh - 3)].kind = 'pillar';

      if (biome === 'fungal_marshes' || depth === 2) {
        tiles[idxOf(vx + 4, vy + 3)].liquid = { kind: 'acid', drams: 8 };
      } else if (depth >= 3) {
        tiles[idxOf(vx + 4, vy + 3)].isBecomingNook = true;
      } else {
        tiles[idxOf(vx + 4, vy + 3)].liquid = { kind: 'oil', drams: 10 };
        tiles[idxOf(vx + 4, vy + 3)].fireTurns = 12;
      }

      // Carve a sealed 3x3 Chrome Cache pocket with a vault_door for diggers/phasers
      const cacheX = vx > cx ? 4 : MAP_W - 8;
      const cacheY = vy > cy ? 4 : MAP_H - 8;
      const farEnough =
        Math.hypot(cacheX + 1 - spawn.x, cacheY + 1 - spawn.y) > 4 &&
        Math.hypot(cacheX + 1 - stairsDown.x, cacheY + 1 - stairsDown.y) > 3;
      if (farEnough) {
        const doorSideX = cacheX < cx ? cacheX + 2 : cacheX;
        for (let y = cacheY; y < cacheY + 3; y++) {
          for (let x = cacheX; x < cacheX + 3; x++) {
            const isCenter = x === cacheX + 1 && y === cacheY + 1;
            const isVaultDoor = x === doorSideX && y === cacheY + 1;
            tiles[idxOf(x, y)] = {
              kind: isCenter ? 'floor' : isVaultDoor ? 'vault_door' : 'wall',
              material: 'chrome',
              wallHp: isCenter ? undefined : isVaultDoor ? 28 : 48,
              maxWallHp: isCenter ? undefined : isVaultDoor ? 28 : 48,
              isHiddenCache: isCenter,
              liquid: null,
              glyphVariant: 0,
            };
          }
        }
        // Ensure walkable approach outside the vault_door
        const outerX = doorSideX + (cacheX < cx ? 1 : -1);
        if (outerX > 1 && outerX < MAP_W - 2) {
          tiles[idxOf(outerX, cacheY + 1)] = {
            kind: 'floor',
            liquid: null,
            glyphVariant: 0,
          };
        }
      }

      assignWallMaterials(tiles, depth, biome);
      const rebuilt: Array<{ x: number; y: number }> = [];
      for (let y = 1; y < MAP_H - 1; y++) {
        for (let x = 1; x < MAP_W - 1; x++) {
          if (tiles[idxOf(x, y)].kind === 'floor' && !tiles[idxOf(x, y)].isHiddenCache) {
            rebuilt.push({ x, y });
          }
        }
      }
      return { spawn, stairsDown, stairsUp, floorCoords: rebuilt };
    }
  }

  assignWallMaterials(tiles, depth, biome);
  return { spawn, stairsDown, stairsUp, floorCoords };
}

// ============================================================================
// Phase 3.4: Named Landmarks, Endless Abyss (-6+) & Psychic Glimmer Hunters
// ============================================================================
export function applyLandmarkAndAbyssHooks(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  occupied: Set<number>
): void {
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  const lm = owTile?.landmarkId;

  // 1. Named Landmark flavor & signature caches
  if (lm === 'rust_wells') {
    if (state.depth >= 1) {
      const cellTpl = ITEM_TEMPLATES.find((t) => t.ammoKind === 'cell');
      if (cellTpl && floorCoords.length > 4) {
        const pt = pickOne(state, floorCoords);
        state.groundItems.push(createItemFromTemplate(state, cellTpl, pt.x, pt.y));
      }
    }
    pushLog(
      state,
      state.depth === 0
        ? 'The Rust Wells yawn open — corroded shafts humming with salvaged Eater cells.'
        : `Rust-caked conduits drip down Stratum -${state.depth} of The Rust Wells.`,
      'system'
    );
  } else if (lm === 'golgotha_pit') {
    // Scatter caustic sludge pools in Golgotha Pit
    for (let i = 0; i < Math.min(8, floorCoords.length); i++) {
      const pt = pickOne(state, floorCoords);
      const t = state.tiles[idxOf(pt.x, pt.y)];
      if (t.kind === 'floor' && !t.liquid) {
        t.liquid = { kind: nextRand(state) < 0.6 ? 'acid' : 'oil', drams: 4 };
      }
    }
    if (state.depth >= 2) {
      const implants = ITEM_TEMPLATES.filter((t) => Boolean(t.cyberneticId));
      if (implants.length > 0 && floorCoords.length > 4) {
        const pt = pickOne(state, floorCoords);
        state.groundItems.push(createItemFromTemplate(state, pickOne(state, implants), pt.x, pt.y));
      }
    }
    pushLog(
      state,
      state.depth === 0
        ? 'Golgotha Pit reeks of caustic sludge and ancient refuse chutes.'
        : `Conveyor shafts groan overhead in Golgotha Pit (Stratum -${state.depth}).`,
      'system'
    );
  } else if (lm === 'spindle_spire') {
    if (state.depth >= 1 && floorCoords.length > 4) {
      const highGear = ITEM_TEMPLATES.filter(
        (t) => (t.kind === 'weapon' || t.kind === 'armor') && t.minDepth >= 3 && t.minDepth <= Math.max(4, state.depth + 1)
      );
      if (highGear.length > 0) {
        const pt = pickOne(state, floorCoords);
        const gear = createItemFromTemplate(state, pickOne(state, highGear), pt.x, pt.y);
        gear.unidentified = false;
        state.groundItems.push(gear);
      }
    }
    pushLog(
      state,
      state.depth === 0
        ? 'The Spindle Spire pierces the clouds in silent chrome geometry.'
        : `High-altitude Eater alloys hum along Spindle Spire (Stratum -${state.depth}).`,
      'system'
    );
  }

  // 2. Endless Abyss (Stratum -6+) extra scaling & Zetachrome drops
  if (state.depth >= 6) {
    const abyssTier = state.depth - 5;
    for (const e of state.enemies) {
      if (e.isMerchant || e.isFollower) continue;
      e.maxHp += abyssTier * 14;
      e.hp = e.maxHp;
      e.baseAV += Math.min(6, abyssTier);
      e.xpReward += abyssTier * 35;
    }
    if ((lm === 'spindle_spire' && state.depth >= 5) || state.depth >= 7) {
      const pPt = floorCoords.find((c) => !occupied.has(idxOf(c.x, c.y)) && Math.hypot(c.x - state.player.x, c.y - state.player.y) >= 6);
      if (pPt) {
        occupied.add(idxOf(pPt.x, pPt.y));
        state.tiles[idxOf(pPt.x, pPt.y)].isAscensionPylon = true;
        pushLog(
          state,
          'An Ascension Pylon hums in the dark—bump it to ride the Spindle beam beyond the strata!',
          'crit'
        );
      }
    }
    if (nextRand(state) < 0.55 && floorCoords.length > 4) {
      const zetaPool = ITEM_TEMPLATES.filter((t) => t.minDepth >= 6);
      if (zetaPool.length > 0) {
        const pt = pickOne(state, floorCoords);
        const zItem = createItemFromTemplate(state, pickOne(state, zetaPool), pt.x, pt.y);
        zItem.unidentified = false;
        state.groundItems.push(zItem);
      }
    }
    pushLog(
      state,
      `ENDLESS ABYSS (Stratum -${state.depth}): Reality thins. Zetachrome relics and apex foes stir in the dark.`,
      'mutation'
    );
  }

  // 3. Psychic Glimmer Hunters for seasoned Espers (Glimmer 20+, level 6+; see getGlimmerHunterChance)
  const glimmer = getPsychicGlimmer(state.player);
  // (They hold off while a first errand is still being run.)
  const hunterChance = getGlimmerHunterChance(glimmer, state.player.level);
  if (!getErrandHere(state) && hunterChance > 0 && state.depth >= 1 && nextRand(state) < hunterChance) {
    const spots = floorCoords.filter(
      (pt) => !occupied.has(idxOf(pt.x, pt.y)) && Math.hypot(pt.x - state.player.x, pt.y - state.player.y) >= 6
    );
    if (spots.length > 0) {
      const pt = pickOne(state, spots);
      occupied.add(idxOf(pt.x, pt.y));
      const hunterHp = 48 + state.depth * 10 + Math.floor(glimmer / 2);
      state.enemies.push({
        id: `glimmer-hunter-${state.nextId++}`,
        name: 'Extradimensional Glimmer Assassin',
        isPlayer: false,
        isFollower: false,
        isLegendary: true,
        aiRole: 'skirmisher',
        rangedRange: 7,
        specialCooldown: 0,
        faction: 'zealots',
        mutations: ['light_manipulation', 'teleportation'],
        cybernetic: null,
        abilities: [],
        bodyParts: buildBodyParts(false),
        x: pt.x,
        y: pt.y,
        hp: hunterHp,
        maxHp: hunterHp,
        attrs: { str: 18, agi: 20, tou: 18, int: 18, wil: 20, ego: 22 },
        baseAV: 4 + Math.floor(state.depth / 2),
        baseDV: 10,
        quickness: 115,
        energy: 50,
        level: Math.max(3, state.depth + 2),
        xp: 0,
        xpReward: 160 + state.depth * 30,
        glyph: 'Ψ',
        color: '#e879f9',
        spriteSlug: 'mothman',
        naturalWeapon: {
          name: 'psionic lance',
          diceCount: 2,
          diceSides: 6,
          basePV: 9,
          maxPV: 12,
        },
        inventory: [],
        waterDrams: 18,
        thirst: 0,
        bleedTurns: 0,
        ammo: 0,
        sprintTurns: 0,
        sprintCooldown: 0,
        salveTurns: 0,
        shadeTurns: 0,
        temp: 25,
        burnTurns: 0,
        freezeTurns: 0,
        poisonTurns: 0,
        glotrot: false,
        glowcrust: false,
        bits: 4,
        hitFlash: 0,
        aiState: 'hunting',
        lastSeenPlayer: { x: state.player.x, y: state.player.y },
      });
      pushLog(
        state,
        `PSYCHIC GLIMMER (${glimmer}): Reality tears open! An Extradimensional Glimmer Assassin locks onto your mind!`,
        'damage'
      );
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'GLIMMER HUNTER!', color: '#e879f9' });
    }
  }
}
