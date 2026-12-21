import assert from "node:assert/strict";
import {
  bindStateMap,
  buildBaseTilesForZone,
  buildZoneGenContext,
  createInitialTobState,
  DEFAULT_BUILD,
  getMapDims,
  isWalkableTile,
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  OW_H,
  OW_W,
  performMoveOrAttack,
  SURFACE_MAP_H,
  SURFACE_MAP_W,
  type TobActor,
  type TobGameState,
} from "../src/utils/tobEngine";
import { getSubScreenBiome, makeZoneCacheKey, rescaleEdgeEntry } from "../src/utils/tob/tobZones";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  OK  ${name}`);
}

function makeCleanSurfaceState(seed = 242424): TobGameState {
  const s = createInitialTobState(String(seed), DEFAULT_BUILD);
  // Clear hostiles so edge-step tests are not blocked by spawn RNG
  s.enemies = s.enemies.filter((e) => e.isFollower);
  // Ensure we are well inside the overworld away from edges
  s.owX = Math.max(2, Math.min(OW_W - 3, s.owX));
  s.owY = Math.max(2, Math.min(OW_H - 3, s.owY));
  return s;
}

console.log("Phase 24B — 1-to-1 Overworld Edge-Stepping checks");

check("64x40 surface map has walkable openings on all 4 outer borders", () => {
  const s = makeCleanSurfaceState();
  const d = getMapDims(s);
  assert.equal(d.w, SURFACE_MAP_W);
  assert.equal(d.h, SURFACE_MAP_H);
  let n = 0, so = 0, w = 0, e = 0;
  for (let x = 0; x < d.w; x++) {
    if (isWalkableTile(s.tiles[x].kind)) n++;
    if (isWalkableTile(s.tiles[(d.h - 1) * d.w + x].kind)) so++;
  }
  for (let y = 0; y < d.h; y++) {
    if (isWalkableTile(s.tiles[y * d.w].kind)) w++;
    if (isWalkableTile(s.tiles[y * d.w + (d.w - 1)].kind)) e++;
  }
  assert.ok(n > 0 && so > 0 && w > 0 && e > 0, `Expected walkable borders on N/S/W/E, got ${n}/${so}/${w}/${e}`);
});

check("Stepping off E/W/N/S edges enters adjacent overworld tile and lands via rescaleEdgeEntry", () => {
  const dirs: Array<{ name: string; dx: number; dy: number; px: (w: number) => number; py: (h: number) => number }> = [
    { name: "East", dx: 1, dy: 0, px: (w) => w - 1, py: (h) => Math.floor(h / 2) },
    { name: "West", dx: -1, dy: 0, px: () => 0, py: (h) => Math.floor(h / 2) },
    { name: "South", dx: 0, dy: 1, px: (w) => Math.floor(w / 2), py: (h) => h - 1 },
    { name: "North", dx: 0, dy: -1, px: (w) => Math.floor(w / 2), py: () => 0 },
  ];
  for (const dir of dirs) {
    const s = makeCleanSurfaceState(9001);
    const d = getMapDims(s);
    const origOwX = s.owX;
    const origOwY = s.owY;
    s.player.x = dir.px(d.w);
    s.player.y = dir.py(d.h);
    const nx = s.player.x + dir.dx;
    const ny = s.player.y + dir.dy;
    const next = performMoveOrAttack(s, dir.dx, dir.dy);
    assert.equal(next.owX, origOwX + dir.dx, `${dir.name} owX`);
    assert.equal(next.owY, origOwY + dir.dy, `${dir.name} owY`);
    assert.equal(next.subX, 1, `${dir.name} subX stays 1`);
    assert.equal(next.subY, 1, `${dir.name} subY stays 1`);
    const nd = getMapDims(next);
    const expected = rescaleEdgeEntry(nx, ny, d.w, d.h, nd.w, nd.h);
    assert.ok(Math.abs(next.player.x - expected.x) <= 4 && Math.abs(next.player.y - expected.y) <= 4,
      `${dir.name} landing (${next.player.x},${next.player.y}) near expected (${expected.x},${expected.y})`);
    assert.ok(isWalkableTile(next.tiles[next.player.y * nd.w + next.player.x].kind), `${dir.name} landing walkable`);
  }
});

check("Mixed 64x40 <-> 40x25 legacy cached zone edge-stepping rescales cleanly", () => {
  const s = makeCleanSurfaceState(777);
  const targetOwX = s.owX + 1;
  const targetOwY = s.owY;
  const legacyTiles = Array.from({ length: LEGACY_MAP_W * LEGACY_MAP_H }, () => ({
    kind: "floor" as const,
    liquid: null,
    glyphVariant: 0,
  }));
  const destKey = makeZoneCacheKey(targetOwX, targetOwY, 1, 1, 0);
  s.zoneCache[destKey] = {
    zoneName: "Legacy Salt Flat (Surface)",
    biomeTint: "#d4b483",
    biome: "salt_dunes",
    owX: targetOwX,
    owY: targetOwY,
    subX: 1,
    subY: 1,
    depth: 0,
    mapW: LEGACY_MAP_W,
    mapH: LEGACY_MAP_H,
    tiles: legacyTiles,
    explored: new Uint8Array(LEGACY_MAP_W * LEGACY_MAP_H),
    enemies: [],
    groundItems: [],
    playerX: 10,
    playerY: 10,
  };
  s.player.x = SURFACE_MAP_W - 1;
  s.player.y = 20;
  const entered = performMoveOrAttack(s, 1, 0);
  assert.equal(getMapDims(entered).w, LEGACY_MAP_W);
  assert.equal(getMapDims(entered).h, LEGACY_MAP_H);
  const exp = rescaleEdgeEntry(SURFACE_MAP_W, 20, SURFACE_MAP_W, SURFACE_MAP_H, LEGACY_MAP_W, LEGACY_MAP_H);
  assert.equal(entered.player.x, exp.x);
  assert.equal(entered.player.y, exp.y);

  // Step back West into the 64x40 cached origin
  entered.player.x = 0;
  const back = performMoveOrAttack(entered, -1, 0);
  assert.equal(getMapDims(back).w, SURFACE_MAP_W);
  assert.equal(getMapDims(back).h, SURFACE_MAP_H);
});

check("Active companions cross border and land on walkable tiles near pilgrim", () => {
  const s = makeCleanSurfaceState(4242);
  const follower: TobActor = {
    ...s.player,
    id: "ally-1",
    name: "Salt Hound",
    isPlayer: false,
    isFollower: true,
    x: SURFACE_MAP_W - 2,
    y: 20,
  };
  s.enemies.push(follower);
  s.player.x = SURFACE_MAP_W - 1;
  s.player.y = 20;
  const next = performMoveOrAttack(s, 1, 0);
  const arrived = next.enemies.find((e) => e.id === "ally-1");
  assert.ok(arrived, "Companion should migrate to destination zone");
  const nd = getMapDims(next);
  assert.ok(isWalkableTile(next.tiles[arrived!.y * nd.w + arrived!.x].kind), "Companion tile walkable");
  assert.ok(!(arrived!.x === next.player.x && arrived!.y === next.player.y), "Companion does not overlap pilgrim");
});

check("World edges, underground strata, and visible hostiles block edge-stepping cleanly", () => {
  // World edge
  const wEdge = makeCleanSurfaceState(101);
  wEdge.owX = 0;
  wEdge.player.x = 0;
  wEdge.player.y = 20;
  const wTurn = wEdge.turn;
  const wRes = performMoveOrAttack(wEdge, -1, 0);
  assert.equal(wRes.owX, 0);
  assert.equal(wRes.turn, wTurn);

  // Underground stratum (depth > 0)
  const deep = makeCleanSurfaceState(102);
  deep.depth = 1;
  deep.player.x = 0;
  deep.player.y = 20;
  const dTurn = deep.turn;
  const dRes = performMoveOrAttack(deep, -1, 0);
  assert.equal(dRes.owX, deep.owX);
  assert.equal(dRes.turn, dTurn);

  // Hostile in sight
  const host = makeCleanSurfaceState(103);
  host.player.x = 0;
  host.player.y = 20;
  bindStateMap(host);
  host.visible[20 * SURFACE_MAP_W + 2] = 1;
  host.enemies.push({
    ...host.player,
    id: "foe-1",
    name: "Snapjaw",
    isPlayer: false,
    isFollower: false,
    faction: "beasts",
    x: 2,
    y: 20,
  });
  const hTurn = host.turn;
  const hRes = performMoveOrAttack(host, -1, 0);
  assert.equal(hRes.owX, host.owX);
  assert.equal(hRes.turn, hTurn);
});

check("Entering a new tile marks only that tile visited and preserves zone deltas round-trip", () => {
  const s = makeCleanSurfaceState(555);
  // Clear visited flags on destination and its far neighbor
  const destIdx = s.owY * OW_W + (s.owX + 1);
  const farIdx = s.owY * OW_W + (s.owX + 2);
  s.overworld[destIdx].visited = false;
  s.overworld[farIdx].visited = false;
  // Leave a unique delta in origin zone
  const markIdx = 5 * SURFACE_MAP_W + 5;
  s.tiles[markIdx].kind = "rubble";

  s.player.x = SURFACE_MAP_W - 1;
  s.player.y = 20;
  const next = performMoveOrAttack(s, 1, 0);
  assert.equal(next.overworld[destIdx].visited, true, "Destination marked visited");
  assert.equal(next.overworld[farIdx].visited, false, "Unvisited neighbor not leaked");

  // Step back West and verify origin delta survived
  next.enemies = next.enemies.filter((e) => e.isFollower);
  next.player.x = 0;
  const back = performMoveOrAttack(next, -1, 0);
  assert.equal(back.tiles[markIdx].kind, "rubble", "Origin zone delta preserved on return");
});

check("Every open border cell of a 64x40 surface map reaches the main open ground, and every edge has one", () => {
  const s = createInitialTobState("PHASE24B-REACH", DEFAULT_BUILD);
  const W = SURFACE_MAP_W;
  const H = SURFACE_MAP_H;
  const open = (k: string) => isWalkableTile(k as never) || k === "door";
  let zones = 0;
  for (let i = 0; i < s.overworld.length; i++) {
    const t = s.overworld[i];
    if (i % 3 !== 0 && t.biome !== "settlement" && !t.landmarkId && t.biome !== "mountains") continue;
    const owX = i % OW_W;
    const owY = Math.floor(i / OW_W);
    const biome = getSubScreenBiome(t.biome, 1, 1, t.originBiome) as typeof t.biome;
    const tiles = buildBaseTilesForZone(s.seed, owX, owY, 1, 1, 0, biome, buildZoneGenContext(t, s.sultans, 1, 1), { w: W, h: H });
    const region = new Int32Array(W * H).fill(-1);
    const sizes: number[] = [];
    for (let k = 0; k < W * H; k++) {
      if (region[k] !== -1 || !open(tiles[k].kind)) continue;
      const id = sizes.length;
      let count = 0;
      const stack = [k];
      region[k] = id;
      while (stack.length) {
        const c = stack.pop()!;
        count++;
        const x = c % W;
        const y = Math.floor(c / W);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ax = x + dx;
          const ay = y + dy;
          if (ax < 0 || ay < 0 || ax >= W || ay >= H) continue;
          const a = ay * W + ax;
          if (region[a] === -1 && open(tiles[a].kind)) {
            region[a] = id;
            stack.push(a);
          }
        }
      }
      sizes.push(count);
    }
    const main = sizes.indexOf(Math.max(...sizes));
    const edges = [0, 0, 0, 0];
    for (let k = 0; k < W * H; k++) {
      const x = k % W;
      const y = Math.floor(k / W);
      if (!(x === 0 || y === 0 || x === W - 1 || y === H - 1) || !open(tiles[k].kind)) continue;
      assert.equal(region[k], main, `Stranded border cell ${x},${y} in ${t.biome} zone ${owX},${owY}`);
      if (y === 0) edges[0]++;
      if (y === H - 1) edges[1]++;
      if (x === 0) edges[2]++;
      if (x === W - 1) edges[3]++;
    }
    assert.ok(edges.every((e) => e > 0), `Zone ${owX},${owY} (${t.biome}) lacks a reachable edge: N/S/W/E ${edges.join("/")}`);
    zones++;
  }
  assert.ok(zones > 300, `sampled ${zones} zones`);
});

console.log(`\nPhase 24B: ${passed}/${passed} checks passed.`);
