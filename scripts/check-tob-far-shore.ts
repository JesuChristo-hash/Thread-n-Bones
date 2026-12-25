/**
 * The far shore: ten columns added east of the old forty-column world. The new land must be sound and reachable,
 * the old world must not move, and a save from before it must gain the same land without losing anything.
 * Run: npx tsx scripts/check-tob-far-shore.ts
 */
import * as E from '../src/utils/tobEngine';

let failed = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || !detail ? '' : `: ${detail}`}`);
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

const bad: Record<string, string[]> = { order: [], hamlet: [], names: [], town: [], edge: [], sites: [], old: [] };
const mix: Record<string, number> = {};
const SEEDS = 60;
for (let k = 0; k < SEEDS; k++) {
  const seed = `SHORE-${k}`;
  const s = E.createInitialTobState(seed, k % 3 === 0 ? { ...E.DEFAULT_BUILD, startingVillage: 'random_frontier' } : undefined);
  if (s.overworld.length !== E.OW_W * E.OW_H || s.overworld.some((t, i) => t.x !== i % E.OW_W || t.y !== Math.floor(i / E.OW_W))) bad.order.push(seed);
  const shore = s.overworld.filter((t) => t.x >= E.LEGACY_OW_W);
  for (const t of shore) mix[t.biome] = (mix[t.biome] ?? 0) + 1;
  const towns = s.overworld.filter((t) => t.biome === 'settlement');
  if (shore.filter((t) => t.biome === 'settlement').length !== 1) bad.hamlet.push(seed);
  if (new Set(towns.map((t) => t.name)).size !== towns.length) bad.names.push(seed);
  if (s.owX >= E.LEGACY_OW_W) bad.town.push(seed);
  if (shore.some((t) => t.landmarkId || typeof t.historicSiteSultanIdx === 'number')) bad.sites.push(seed);

  // A save from before the far shore: the same run with only its old columns
  const saved = clone({ state: s });
  saved.state.overworld = saved.state.overworld.filter((t) => t.x < E.LEGACY_OW_W);
  const back = E.hydrateTobPayload(saved);
  const whole = E.hydrateTobPayload(clone({ state: s }));
  if (!back || JSON.stringify(back.overworld) !== JSON.stringify(whole?.overworld)) bad.old.push(seed);
}
check('Every tile sits where its index says', bad.order.length === 0, bad.order.join(' '));
check('One hamlet on the far shore in every world', bad.hamlet.length === 0, bad.hamlet.join(' '));
check('No two towns share a name', bad.names.length === 0, bad.names.join(' '));
check('A frontier start still begins in the old world', bad.town.length === 0, bad.town.join(' '));
check('No landmark or tomb is set there at the start', bad.sites.length === 0, bad.sites.join(' '));
check('An old forty-column save gains exactly the same land', bad.old.length === 0, bad.old.join(' '));

// Go there: walk in over the old edge of the world, enter the hamlet, and find it lived in
const s = E.createInitialTobState('SHORE-WALK');
const town = s.overworld.find((t) => t.x >= E.LEGACY_OW_W && t.biome === 'settlement')!;
let at = E.performExitToOverworld(s);
at = { ...at, owX: E.LEGACY_OW_W - 1, owY: town.y, roadOffer: null } as E.TobGameState;
const over = E.performOverworldMove(at, 1, 0);
check('The old edge of the world can be crossed', over.owX === E.LEGACY_OW_W, `${over.owX}`);
const rim = E.performOverworldMove({ ...at, owX: E.OW_W - 1 } as E.TobGameState, 1, 0);
check('The new edge cannot', rim.owX === E.OW_W - 1);
const route = E.getOverworldTravelPath({ ...at, viewMode: 'overworld' } as E.TobGameState, town.x, town.y);
check('A click on the hamlet finds a route', route.length > 0, String(route.length));
const inside = E.performEnterHere({ ...at, viewMode: 'overworld', owX: town.x, owY: town.y } as E.TobGameState);
const folk = inside.enemies.filter((a) => a.faction === 'merchants');
check('The hamlet is lived in, elder and all', inside.viewMode === 'local' && folk.length >= 3 && folk.some((a) => a.id.startsWith('mayor-')), folk.map((a) => a.name).join(', '));

// Act I's three name rubbings are dealt among the old four towns, so the new hamlet never holds or moves one
check('The hamlet keeps no Sultan name', !E.performWait(inside).tiles.some((t) => t.container?.loot.some((it) => typeof it.rubbingOf === 'number')));

const n = Object.values(mix).reduce((a, b) => a + b, 0);
console.log(`     ${Object.entries(mix).sort((a, b) => b[1] - a[1]).map(([b, c]) => `${b} ${Math.round((100 * c) / n)}%`).join(', ')}`);
if (failed > 0) {
  console.error(`${failed} check(s) failed.`);
  process.exit(1);
}
console.log('Far shore: all checks passed.');
