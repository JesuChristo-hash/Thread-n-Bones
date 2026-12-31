/**
 * Guards src/data/megaLooks.ts: dressing a campaign sector may change how it looks, never how it plays.
 *   npx tsx scripts/check-mega-looks.ts
 */
import {
  buildMegastructureSector,
  getMegastructureSector,
  isSolidDungeonTile,
  type DungeonLayout,
  type MegaLayerVariant,
} from '../src/data/dungeonLayouts';
import { computeSolidScenerySet } from '../src/utils/fpsRenderer';
import { getMegaDecor, isMegaDecor } from '../src/utils/fpsMegaDecor';
import { getWardStage, setWardStage } from '../src/data/megaLooks';

let failed = 0;
const ok = (cond: boolean, what: string): void => {
  if (!cond) {
    failed++;
    console.error('FAIL', what);
  }
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const VOID = -5.5;
/** Clear height a pilgrim needs under anything hung overhead. */
const HEADROOM = 2.2;

const asLayer = (base: DungeonLayout, ly: MegaLayerVariant): DungeonLayout => ({ ...base, ...ly, id: base.id });

for (const depth of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
  const bare = buildMegastructureSector(depth);
  const worn = getMegastructureSector(depth);
  const dressed = [0, 1, 2, 3, 4, 5, 9].includes(depth);
  if (!dressed) {
    ok(same(bare, worn), `sector ${depth} should pass through undressed`);
    continue;
  }
  for (const key of ['start', 'ascentStart', 'exit', 'portalSwaps', 'terminals', 'bulkheads', 'inscriptions', 'turnBackZones'] as const) {
    ok(same(bare[key], worn[key]), `sector ${depth}: ${key} changed`);
  }
  for (const [id, a] of Object.entries(bare.megaLayers ?? {})) {
    const b = worn.megaLayers![id];
    const at = `${id}`;
    if (id === '00-BLANK') {
      ok(same(a, b), `${at} must stay as it was`);
      continue;
    }
    ok(!!b.look, `${at} has no look`);
    for (const key of ['portalSwaps', 'terminals', 'bulkheads', 'exit', 'inscriptions', 'shiftZones', 'turnBackZones'] as const) {
      ok(same(a[key], b[key]), `${at}: ${key} changed`);
    }
    for (let y = 0; y < a.grid.length; y++) {
      for (let x = 0; x < a.grid[0].length; x++) {
        const fa = a.floorH?.[y][x] ?? 0;
        const fb = b.floorH?.[y][x] ?? 0;
        if (!isSolidDungeonTile(a.grid[y][x])) {
          if (fa <= VOID) {
            ok(fb <= VOID, `${at} ${x},${y}: a void turned into ground`);
            continue;
          }
          ok(b.grid[y][x] === a.grid[y][x], `${at} ${x},${y}: a walkable tile was blocked`);
          ok(fa === fb, `${at} ${x},${y}: the ground moved`);
          const ca = a.ceilH?.[y][x] ?? 99;
          const cb = b.ceilH?.[y][x] ?? 99;
          ok(cb === ca || cb - fb >= HEADROOM, `${at} ${x},${y}: too low to walk under (${cb - fb})`);
        } else if (!isSolidDungeonTile(b.grid[y][x])) {
          ok(depth === 9 && id === '09-INTRO', `${at} ${x},${y}: a wall was opened`);
        } else if (a.grid[y][x] !== b.grid[y][x]) {
          ok(a.grid[y][x] === 1 || a.grid[y][x] === 7 || a.grid[y][x] === 8, `${at} ${x},${y}: a fitting was replaced`);
        }
      }
    }
    // Props that stop a pilgrim: none may appear, and moved ones may not close a way
    const solidA = computeSolidScenerySet(asLayer(bare, a));
    const solidB = computeSolidScenerySet(asLayer(worn, b));
    for (const k of solidB) ok(solidA.has(k), `${at}: a prop now blocks ${k}`);
    for (const p of b.scenery ?? []) {
      if (!isMegaDecor(p.kind)) continue;
      const d = getMegaDecor({ ...p, kind: p.kind }, b.floorH?.[p.y]?.[p.x] ?? 0, b.ceilH?.[p.y]?.[p.x] ?? 99, 1.5);
      ok(d.w > 0 && d.h > 0 && d.spr.a.some((v) => v > 0), `${at}: ${p.kind} draws nothing`);
      ok(!isSolidDungeonTile(b.grid[p.y]?.[p.x] ?? 1), `${at}: ${p.kind} at ${p.x},${p.y} is inside a wall`);
    }
    for (const l of b.customLights ?? []) ok(l.radius > 0 && l.intensity > 0, `${at}: a lamp without light`);
  }
}

// The booth under Sector 00 stays unseen until the terminal has been worked
{
  const s = getMegastructureSector(0);
  ok(!s.megaLayers!['00-A'].portalSwaps?.length, '00-A shows a way into the booth');
  ok(s.megaLayerId === '00-A' || s.megaLayerId === '00-BLANK', `Sector 00 opens on ${s.megaLayerId}`);
  ok(!!s.megaLayers!['00-UNLOCKED'].portalSwaps?.some((p) => p.id === 'booth-00-in'), 'the booth has no door');
}

// Loops: whatever stands along one must stand the same a turn further on
function loops(ly: MegaLayerVariant, dx: number, dy: number, x0: number, y0: number, x1: number, y1: number): void {
  const panelAt = (x: number, y: number): string =>
    (ly.look?.panels ?? [])
      .filter((p) => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1 && (x - p.x0) % (p.every?.[0] ?? 1) === 0 && (y - p.y0) % (p.every?.[1] ?? 1) === 0)
      .map((p) => p.on + p.pattern + p.rgb + p.em + p.mode)
      .join('|');
  const decorAt = (x: number, y: number): string => (ly.scenery ?? []).filter((p) => p.x === x && p.y === y).map((p) => p.kind).join('|');
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (isSolidDungeonTile(ly.grid[y][x]) || isSolidDungeonTile(ly.grid[y + dy]?.[x + dx] ?? 1)) continue;
      const w = `${ly.id} ${x},${y} against ${x + dx},${y + dy}`;
      ok(ly.ceilH![y][x] === ly.ceilH![y + dy][x + dx], `${w}: ceiling`);
      ok(panelAt(x, y) === panelAt(x + dx, y + dy), `${w}: panels`);
      ok(decorAt(x, y) === decorAt(x + dx, y + dy), `${w}: decor`);
    }
  }
}
{
  const s1 = getMegastructureSector(1);
  loops(s1.megaLayers!['01-L0'], 0, 17, 16, 5, 16, 11);
  loops(s1.megaLayers!['01-L0'], 17, 0, 5, 16, 11, 16);
  const s4 = getMegastructureSector(4);
  for (const id of ['04-R0', '04-R1', '04-R2']) loops(s4.megaLayers![id], 10, 0, 9, 5, 14, 7);
}

// The ward: every stage reached in order, and back to clean on a fresh start
{
  const s = getMegastructureSector(5);
  const seen = new Set<unknown>();
  for (const [stage, hp] of [[1, 1], [2, 0.6], [3, 0.3], [3, 0.1]] as const) {
    setWardStage(s, getWardStage(stage, hp));
    seen.add(s.megaLayers!['05-WARD'].look);
  }
  setWardStage(s, 'SPENT');
  seen.add(s.megaLayers!['05-WARD'].look);
  ok(seen.size === 5, `the ward has ${seen.size} faces, not five`);
  setWardStage(s, 'CLINICAL');
  ok(s.megaLayers!['05-WARD'].look === getMegastructureSector(5).megaLayers!['05-WARD'].look, 'a restart leaves the ward in ruins');
}

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log('mega looks: all sectors dressed, nothing blocked');
