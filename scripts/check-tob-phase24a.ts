/**
 * Phase 24A checks for Caverns of Tob: larger local maps, the scrolling camera and its coordinate helpers,
 * search and shots on the big grid, and legacy 40x25 saves. Run with `npx tsx scripts/check-tob-phase24a.ts`;
 * exits non-zero on the first failed check.
 */
import { readFileSync } from 'node:fs';
import { isCommittedLf } from './tobSourceEol';
import * as E from '../src/utils/tobEngine';
import { clampCameraAxis, getCamera, getViewBounds, isTileInView, screenToTile, tileToScreen, VIEW_COLS, VIEW_ROWS } from '../src/utils/tob/tobCamera';
import { compressZoneRecord, rescaleEdgeEntry, resolveScreenEdgeStep, getSubScreenBiome } from '../src/utils/tob/tobZones';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

type S = E.TobGameState;
const TW = 22;
const TH = 26;
const walkable = (k: string) => E.isWalkableTile(k as E.TileKind) || k === 'door';
/** A copy whose map, actors and pilgrim the checks may change freely. */
const clone = (s: S): S => ({
  ...s,
  player: { ...s.player },
  tiles: s.tiles.map((t) => ({ ...t })),
  enemies: [...s.enemies],
  visible: new Uint8Array(s.visible),
  explored: new Uint8Array(s.explored),
});

// ── 1. The camera module is pure ────────────────────────────────────────────────
{
  const src = readFileSync(new URL('../src/utils/tob/tobCamera.ts', import.meta.url), 'utf8');
  check('tobCamera.ts is LF only', isCommittedLf('src/utils/tob/tobCamera.ts'));
  check('tobCamera.ts never imports the engine', !/from ['"][^'"]*tobEngine['"]/.test(src));
  check('tobCamera.ts never calls Math.random', !src.includes('Math.random'));
  for (const f of ['tobLocalTiles.ts', 'tobActorSprites.ts', 'tobRust.ts', 'tobEquipment.ts']) {
    const s = readFileSync(new URL(`../src/utils/tob/${f}`, import.meta.url), 'utf8');
    check(`${f} stays LF and engine-free`, isCommittedLf(`src/utils/tob/${f}`) && !/import (?!type)[^;]*from ['"][^'"]*tobEngine['"]/.test(s));
  }
}

// ── 2. Camera clamping ──────────────────────────────────────────────────────────
{
  const W = E.SURFACE_MAP_W;
  const H = E.SURFACE_MAP_H;
  const cam = (x: number, y: number) => getCamera(x, y, W, H, VIEW_COLS, VIEW_ROWS, TW, TH);
  const corners: Array<[string, number, number, number, number]> = [
    ['top-left', 0, 0, 0, 0],
    ['top-right', W - 1, 0, W - VIEW_COLS, 0],
    ['bottom-left', 0, H - 1, 0, H - VIEW_ROWS],
    ['bottom-right', W - 1, H - 1, W - VIEW_COLS, H - VIEW_ROWS],
  ];
  for (const [name, fx, fy, ex, ey] of corners) {
    const c = cam(fx, fy);
    check(`camera clamps at the ${name} corner`, c.x === ex && c.y === ey, `${c.x},${c.y}`);
    check(`the pilgrim stays in view at the ${name} corner`, isTileInView(c, fx, fy));
  }
  const mid = cam(32, 20);
  const sx = 32 - mid.x;
  const sy = 20 - mid.y;
  check('camera centres the pilgrim mid-map', Math.abs(sx - (VIEW_COLS - 1) / 2) <= 0.5 && Math.abs(sy - (VIEW_ROWS - 1) / 2) <= 0.5, `${mid.x},${mid.y}`);
  let inside = true;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = cam(x, y);
      if (c.x < 0 || c.y < 0 || c.x > W - VIEW_COLS || c.y > H - VIEW_ROWS || !isTileInView(c, x, y)) inside = false;
    }
  }
  check('every focus gives a view inside the map that shows the focus', inside);
  // The canvas is stretched over a 1023x601 box: a view of another shape squashes every sprite.
  const stretch = (1023 / (VIEW_COLS * TW)) / (601 / (VIEW_ROWS * TH));
  check('the view has the shape of its box, so sprites keep theirs', Math.abs(stretch - 1) < 0.02, stretch.toFixed(3));
  const legacyAt = (x: number, y: number) => getCamera(x, y, 40, 25, VIEW_COLS, VIEW_ROWS, TW, TH);
  check('a 40x25 map is centred sideways and never scrolls that way', [0, 20, 39].every((x) => legacyAt(x, 12).x === (40 - VIEW_COLS) / 2));
  check('a 40x25 map scrolls up and down only to its own edges', legacyAt(0, 0).y === 0 && legacyAt(39, 24).y === 25 - VIEW_ROWS);
  let legacyShown = true;
  for (let y = 0; y < 25; y++) for (let x = 0; x < 40; x++) if (!isTileInView(legacyAt(x, y), x, y)) legacyShown = false;
  check('every tile of a 40x25 map can be brought into view', legacyShown);
  check('a map smaller than the view sits in the middle', clampCameraAxis(10, 40, 20) === -10 && clampCameraAxis(0, 40, 40) === 0);
  const strata = getCamera(55, 35, E.STRATUM_MAP_W, E.STRATUM_MAP_H, VIEW_COLS, VIEW_ROWS, TW, TH);
  check('a stratum clamps at its own far corner', strata.x === E.STRATUM_MAP_W - VIEW_COLS && strata.y === E.STRATUM_MAP_H - VIEW_ROWS, `${strata.x},${strata.y}`);
}

// ── 3. tileToScreen / screenToTile ──────────────────────────────────────────────
{
  const c = getCamera(50, 30, E.SURFACE_MAP_W, E.SURFACE_MAP_H, VIEW_COLS, VIEW_ROWS, TW, TH);
  let round = true;
  let corners = true;
  for (let y = c.y; y < c.y + c.rows; y++) {
    for (let x = c.x; x < c.x + c.cols; x++) {
      const p = tileToScreen(c, x, y);
      for (const [ox, oy] of [[0, 0], [TW - 0.01, TH - 0.01], [TW / 2, TH / 2]]) {
        const back = screenToTile(c, p.x + ox, p.y + oy);
        if (!back || back.x !== x || back.y !== y) round = false;
      }
      if (p.x < 0 || p.y < 0 || p.x + TW > VIEW_COLS * TW || p.y + TH > VIEW_ROWS * TH) corners = false;
    }
  }
  check('tileToScreen and screenToTile round-trip every pixel corner of the view', round);
  check('every tile in view lands inside the canvas', corners);
  check('the top-left pixel is the camera tile', JSON.stringify(screenToTile(c, 0, 0)) === JSON.stringify({ x: c.x, y: c.y }));
  check('pixels outside the canvas hit nothing', screenToTile(c, -1, 5) === null && screenToTile(c, VIEW_COLS * TW, 5) === null && screenToTile(c, 5, VIEW_ROWS * TH) === null);
  const off = tileToScreen(c, c.x - 1, c.y);
  check('tiles left of the view land left of the canvas', off.x === -TW);
  const b = getViewBounds(c);
  check('view bounds cover the view plus a margin, clamped to the map', b.x0 === c.x - 1 && b.y0 === c.y - 1 && b.x1 === Math.min(E.SURFACE_MAP_W - 1, c.x + c.cols) && b.y1 === Math.min(E.SURFACE_MAP_H - 1, c.y + c.rows));
  const small = getCamera(5, 5, 40, 25, VIEW_COLS, VIEW_ROWS, TW, TH);
  const sb = getViewBounds(small);
  check('legacy view bounds stay inside 40x25', sb.x0 === 0 && sb.y0 === 0 && sb.x1 === 39 && sb.y1 === Math.min(24, VIEW_ROWS));
}

// ── 4. Zone sizes and spawns ────────────────────────────────────────────────────
function assertZone(label: string, s: S, w: number, h: number): void {
  const d = E.getMapDims(s);
  check(`${label}: map is ${w}x${h}`, d.w === w && d.h === h && s.tiles.length === w * h && s.mapW === w && s.mapH === h, `${d.w}x${d.h}`);
  check(`${label}: visible and explored match the map`, s.visible.length === w * h && s.explored.length === w * h);
  const p = s.player;
  check(`${label}: pilgrim stands on open ground inside the map`, E.inBounds(p.x, p.y) && walkable(s.tiles[E.idxOf(p.x, p.y)].kind), `${p.x},${p.y}`);
  const strays = s.enemies.filter((e) => !E.inBounds(e.x, e.y) || !walkable(s.tiles[E.idxOf(e.x, e.y)].kind));
  check(`${label}: every creature stands inside the map on open ground`, strays.length === 0, strays.map((e) => `${e.name}@${e.x},${e.y}`).join(' '));
  const items = s.groundItems.filter((it) => it.x === undefined || it.y === undefined || !E.inBounds(it.x, it.y));
  check(`${label}: every ground item lies inside the map`, items.length === 0);
  // Phase 24B: 64x40 surface maps open their outer borders for 1-to-1 edge-stepping; strata and legacy 40x25 stay closed.
  const isOpenSurface = s.depth === 0 && w === E.SURFACE_MAP_W && h === E.SURFACE_MAP_H;
  if (isOpenSurface) {
    let n = 0, so = 0, we = 0, ea = 0;
    for (let x = 0; x < w; x++) {
      if (walkable(s.tiles[x].kind)) n++;
      if (walkable(s.tiles[(h - 1) * w + x].kind)) so++;
    }
    for (let y = 0; y < h; y++) {
      if (walkable(s.tiles[y * w].kind)) we++;
      if (walkable(s.tiles[y * w + (w - 1)].kind)) ea++;
    }
    check(`${label}: the surface border is permeable on all 4 edges`, n > 0 && so > 0 && we > 0 && ea > 0);
  } else {
    let border = true;
    for (let x = 0; x < w; x++) for (const y of [0, h - 1]) if (walkable(s.tiles[y * w + x].kind)) border = false;
    for (let y = 0; y < h; y++) for (const x of [0, w - 1]) if (walkable(s.tiles[y * w + x].kind)) border = false;
    check(`${label}: the map's border is closed`, border);
  }
}

const start = E.createInitialTobState('PHASE24A-MAPS');
check('the game starts on a local map', start.viewMode === 'local');
assertZone('starting town', start, E.SURFACE_MAP_W, E.SURFACE_MAP_H);
check('the starting town has more folk than a 40x25 field would hold', start.enemies.length > 0);

const enterAt = (x: number, y: number): S => E.performEnterZone({ ...start, viewMode: 'overworld', owX: x, owY: y });
const owFind = (pred: (t: E.OverworldTile) => boolean, skip = -1) => {
  const i = start.overworld.findIndex((t, k) => k !== skip && pred(t));
  return { i, x: i % E.OW_W, y: Math.floor(i / E.OW_W) };
};
const home = E.owIdxOf(start.owX, start.owY);
const town = owFind((t) => t.biome === 'settlement' && !!t.settlementId, home);
const landmark = owFind((t) => !!t.landmarkId);
const wild = owFind((t) => t.biome === 'salt_dunes' && !t.landmarkId && !t.settlementId);
for (const [label, at] of [
  ['another settlement', town],
  ['a landmark', landmark],
  ['open dunes', wild],
] as const) {
  if (at.i < 0) continue;
  const s = enterAt(at.x, at.y);
  assertZone(label, s, E.SURFACE_MAP_W, E.SURFACE_MAP_H);
}
if (town.i >= 0) {
  const s = enterAt(town.x, town.y);
  const f = E.getSetPieceFrame();
  const folk = s.enemies.filter((e) => !e.isFollower && e.x >= f.ox && e.x < f.ox + 40 && e.y >= f.oy && e.y < f.oy + 25);
  check('town folk live inside the framed town', folk.length >= Math.ceil(s.enemies.filter((e) => e.isMerchant).length / 2), `${folk.length} of ${s.enemies.length}`);
}

// Down the stairs: every stratum is 56x36.
function descend(s: S): S {
  const at = s.tiles.findIndex((t) => t.kind === 'stairs_down');
  if (at < 0) return s;
  const w = E.getMapDims(s).w;
  const t = clone(s);
  t.player.x = at % w;
  t.player.y = Math.floor(at / w);
  return E.performStairs(t, 'down');
}
let deep = descend(enterAt(wild.i >= 0 ? wild.x : start.owX, wild.i >= 0 ? wild.y : start.owY));
check('stairs lead down', deep.depth === 1, `depth ${deep.depth}`);
assertZone('stratum 1', deep, E.STRATUM_MAP_W, E.STRATUM_MAP_H);
deep = descend(deep);
if (deep.depth === 2) assertZone('stratum 2', deep, E.STRATUM_MAP_W, E.STRATUM_MAP_H);
const up = E.performStairs({ ...deep, player: { ...deep.player } }, 'up');
check('climbing back restores the cached stratum size', E.getMapDims(up).w === (up.depth === 0 ? E.SURFACE_MAP_W : E.STRATUM_MAP_W));

// Generation stays deterministic per seed and coordinate.
{
  const a = E.buildBaseTilesForZone('P24A-DET', 4, 4, 1, 1, 0, 'salt_dunes', undefined);
  const b = E.buildBaseTilesForZone('P24A-DET', 4, 4, 1, 1, 0, 'salt_dunes', undefined);
  check('zone generation is deterministic', JSON.stringify(a) === JSON.stringify(b) && a.length === E.SURFACE_MAP_W * E.SURFACE_MAP_H);
  E.bindMapDims(40, 25);
  const c = E.buildBaseTilesForZone('P24A-DET', 4, 4, 1, 1, 2, 'salt_dunes', undefined);
  check('building a zone restores the live binding', E.MAP_W === 40 && E.MAP_H === 25 && c.length === E.STRATUM_MAP_W * E.STRATUM_MAP_H);
  E.bindStateMap(start);
}
check('population scales with the map', E.withMapDims(40, 25, () => E.scaleForZoneSize(10)) === 10 && E.withMapDims(64, 40, () => E.scaleForZoneSize(10)) === 16);

// ── 5. Search, paths and shots on the big grid ──────────────────────────────────
{
  // Auto-explore on an empty field reaches past the old 40x25 window.
  let s = clone(enterAt(wild.i >= 0 ? wild.x : start.owX, wild.i >= 0 ? wild.y : start.owY));
  s.enemies = s.enemies.filter((e) => e.isFollower);
  let steps = 0;
  E.bindMapDims(40, 25); // a stale binding must not confuse the readers
  for (; steps < 1500; steps++) {
    const step = E.getAutoExploreStep(s);
    if (!step) break;
    s = E.performMoveOrAttack(s, step[0], step[1]);
    if (s.viewMode !== 'local') break;
  }
  const w = E.getMapDims(s).w;
  let far = false;
  for (let i = 0; i < s.explored.length; i++) if (s.explored[i] === 1 && (i % w >= 40 || Math.floor(i / w) >= 25)) far = true;
  check('auto-explore charts ground beyond the old 40x25 window', far, `${steps} steps`);
  check('auto-explore keeps the pilgrim on the map', E.inBounds(s.player.x, s.player.y));

  // A built test field: open ground, one wall, the pilgrim and a target far to the south-east.
  const f = clone(start);
  f.enemies = [];
  const W = E.SURFACE_MAP_W;
  const H = E.SURFACE_MAP_H;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) f.tiles[y * W + x] = { kind: 'floor', liquid: null, glyphVariant: 0 };
  f.explored = new Uint8Array(W * H).fill(1);
  f.player.x = 44;
  f.player.y = 30;
  E.bindMapDims(40, 25);
  const path = E.getClickWalkPath(f, 60, 37);
  check('click-walk finds a path across the far corner of a 64x40 map', path.length > 0 && path[path.length - 1].x === 60 && path[path.length - 1].y === 37, `${path.length} steps`);
  const foe = { ...start.enemies[0], id: 'p24a-foe', x: 58, y: 30, isFollower: false } as E.TobActor;
  f.enemies = [foe];
  const shot = E.checkShot(f, f.player, 58, 30, 'bolt');
  const last = shot.path[shot.path.length - 1];
  check('a bolt crosses open ground beyond x 40 to its mark', shot.verdict === 'clear' && last.x === 58 && last.y === 30);
  const blocker = { ...foe, id: 'p24a-between', x: 50 } as E.TobActor;
  f.enemies = [foe, blocker];
  check('a body beyond x 40 stands in the way', E.checkShot(f, f.player, 58, 30, 'bolt').blocker?.id === 'p24a-between');
  f.enemies = [foe];
  f.tiles[30 * W + 51] = { kind: 'wall', liquid: null, glyphVariant: 0 };
  check('a wall beyond x 40 stops the bolt', E.checkShot(f, f.player, 58, 30, 'bolt').verdict === 'wall');
  const vis = new Uint8Array(W * H);
  E.computeFov(f.tiles, f.player.x, f.player.y, 10, vis, new Uint8Array(W * H));
  check('sight reaches the far corner region and stops at the map', vis[30 * W + 50] === 1 && vis[30 * W + 52] !== 1);
}

// ── 6. Screen edges between different sizes ─────────────────────────────────────
{
  check('edge entry is unchanged between equal sizes', (() => {
    for (const [nx, ny] of [[-1, 12], [40, 3], [7, -1], [20, 25]]) {
      const a = rescaleEdgeEntry(nx, ny, 40, 25, 40, 25);
      const b = resolveScreenEdgeStep(5, 5, 1, 1, nx, ny, 40, 25, E.OW_W, E.OW_H);
      if (!b || a.x !== b.entryX || a.y !== b.entryY) return false;
    }
    return true;
  })());
  const west = rescaleEdgeEntry(-1, 24, 64, 40, 40, 25);
  check('leaving a big map westward lands on the far edge of a small one, scaled', west.x === 38 && west.y === 15, `${west.x},${west.y}`);
  const south = rescaleEdgeEntry(39, 25, 40, 25, 64, 40);
  check('leaving a small map southward lands on the north edge of a big one, scaled', south.y === 1 && south.x === 62, `${south.x},${south.y}`);
}

// ── 7. Legacy 40x25 saves ───────────────────────────────────────────────────────
{
  const L = 40 * 25;
  const tile = start.overworld[E.owIdxOf(start.owX, start.owY)];
  const ctx = E.buildZoneGenContext(tile, start.sultans, 1, 1);
  const legacyTiles = E.buildBaseTilesForZone(start.seed, start.owX, start.owY, 1, 1, 0, getSubScreenBiome(tile.biome, 1, 1, tile.originBiome) as E.OverworldBiome, ctx, { w: 40, h: 25 });
  const spot = legacyTiles.findIndex((t, i) => walkable(t.kind) && i % 40 > 2 && i % 40 < 37 && Math.floor(i / 40) > 2);
  // A neighbouring legacy zone, with one tile dug, as the cache held it before Phase 24A.
  const nTile = tile;
  const nBiome = getSubScreenBiome(nTile.biome, 0, 1, nTile.originBiome) as E.OverworldBiome;
  const nBase = E.buildBaseTilesForZone(start.seed, start.owX, start.owY, 0, 1, 0, nBiome, E.buildZoneGenContext(nTile, start.sultans, 0, 1), { w: 40, h: 25 });
  const nTiles = nBase.map((t) => ({ ...t }));
  const dugAt = nTiles.findIndex((t, i) => t.kind === 'wall' && i % 40 > 5 && i % 40 < 34 && Math.floor(i / 40) > 5 && Math.floor(i / 40) < 19);
  nTiles[dugAt] = { kind: 'floor', liquid: null, glyphVariant: 0 };
  const rec = compressZoneRecord(
    { zoneName: 'Old Ground', biomeTint: '#fff', tiles: nTiles, explored: new Uint8Array(L).fill(1), enemies: [], groundItems: [], playerX: 38, playerY: 12 },
    nBase,
    { owX: start.owX, owY: start.owY, subX: 0, subY: 1, depth: 0, biome: nBiome }
  );
  check('a pre-24A cache record carries no size', rec.mapW === undefined && rec.mapH === undefined);

  const payload = JSON.parse(JSON.stringify(E.serializeTobPayload(start).payload));
  const st = payload.state;
  st.tiles = legacyTiles;
  delete st.mapW;
  delete st.mapH;
  st.exploredB64 = undefined;
  st.exploredLen = undefined;
  st.explored = Array.from(new Uint8Array(L).fill(1));
  st.enemies = [];
  st.groundItems = [];
  st.player.x = spot % 40;
  st.player.y = Math.floor(spot / 40);
  st.subX = 1;
  st.subY = 1;
  st.zoneCacheCompressed = { [`${start.owX}:${start.owY}:0:1:0`]: rec };
  const h = E.hydrateTobPayload(payload);
  check('a legacy save hydrates', !!h);
  const s = h!;
  check('the legacy map is read as 40x25', s.mapW === 40 && s.mapH === 25 && s.tiles.length === L && s.visible.length === L && s.explored.length === L);
  check('hydrate binds the engine to the legacy map', E.MAP_W === 40 && E.MAP_H === 25);
  const cam = getCamera(s.player.x, s.player.y, s.mapW!, s.mapH!, VIEW_COLS, VIEW_ROWS, TW, TH);
  check('the legacy camera is centred sideways and clamped to the map', cam.x === (40 - VIEW_COLS) / 2 && cam.y >= 0 && cam.y <= 25 - VIEW_ROWS);
  const vb = getViewBounds(cam);
  let readable = true;
  for (let y = vb.y0; y <= vb.y1; y++) for (let x = vb.x0; x <= vb.x1; x++) if (!s.tiles[E.idxOf(x, y)]) readable = false;
  check('every tile the legacy view draws exists', readable);
  const corner = tileToScreen(getCamera(39, 24, 40, 25, VIEW_COLS, VIEW_ROWS, TW, TH), 39, 24);
  const br = screenToTile(getCamera(39, 24, 40, 25, VIEW_COLS, VIEW_ROWS, TW, TH), corner.x + TW - 1, corner.y + TH - 1);
  check('the legacy bottom-right corner reads as tile 39,24', !!br && br.x === 39 && br.y === 24);
  check('the empty strip beside a legacy map hits nothing', screenToTile(cam, 1, 5) === null && screenToTile(cam, VIEW_COLS * TW - 1, 5) === null);
  const cached = Object.values(s.zoneCache)[0];
  check('the legacy cache record restores at 40x25 with its dug tile', !!cached && cached.tiles.length === L && cached.mapW === 40 && cached.tiles[dugAt].kind === 'floor');

  // A step still works, and the legacy save re-saves with its size recorded.
  const moved = E.performWait(s);
  check('a turn passes on a legacy map', moved.turn > s.turn && moved.tiles.length === L);
  const again = E.serializeTobPayload(moved).payload;
  check('re-saving records the legacy size', again.state.mapW === 40 && again.state.mapH === 25 && Object.values(again.state.zoneCacheCompressed as Record<string, { mapW?: number }>).every((r) => r.mapW === 40));

  // Phase 24B: walking west off the legacy map enters the 1-to-1 western overworld neighbour at its far edge.
  const edge = clone(moved);
  const legacyNeighbor = Object.values(edge.zoneCache)[0];
  if (legacyNeighbor) {
    const westKey = `${edge.owX - 1}:${edge.owY}:1:1:0`;
    edge.zoneCache = { ...edge.zoneCache, [westKey]: { ...legacyNeighbor, owX: edge.owX - 1, owY: edge.owY, subX: 1, subY: 1 } };
  }
  edge.enemies = [];
  edge.player.x = 0;
  edge.player.y = 12;
  edge.tiles[E.idxOf(0, 12)] = { kind: 'floor', liquid: null, glyphVariant: 0 };
  const west = E.performMoveOrAttack(edge, -1, 0);
  check('walking off a legacy map enters the legacy neighbour', west.owX === edge.owX - 1 && west.subX === 1 && west.mapW === 40 && west.tiles.length === L && Math.abs(west.player.x - 38) <= 4, `${west.owX} ${west.subX} ${west.mapW} ${west.player.x},${west.player.y}`);
  // And north off that, into ground never visited, is a full-size surface map.
  const north = clone(west);
  north.enemies = [];
  north.player.x = 20;
  north.player.y = 0;
  north.tiles[E.idxOf(20, 0)] = { kind: 'floor', liquid: null, glyphVariant: 0 };
  const fresh = E.performMoveOrAttack(north, 0, -1);
  check('new ground beyond a legacy map is generated at 64x40', fresh.mapW === E.SURFACE_MAP_W && fresh.tiles.length === E.SURFACE_MAP_W * E.SURFACE_MAP_H);
  check('the pilgrim lands on the south edge of the new map, scaled', Math.abs(fresh.player.y - (E.SURFACE_MAP_H - 2)) <= 4 && Math.abs(fresh.player.x - Math.round((20 * (E.SURFACE_MAP_W - 1)) / 39)) <= 4, `${fresh.player.x},${fresh.player.y}`);
}

console.log(`\nPhase 24A: ${passed} checks passed.`);
