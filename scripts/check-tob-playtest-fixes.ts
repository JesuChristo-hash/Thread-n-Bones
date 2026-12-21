/**
 * Pre-playtest fixes: the Amphibious thirst rate, when Glimmer hunters come, and what Brine Gills say.
 * Run: npx tsx scripts/check-tob-playtest-fixes.ts
 */
import * as E from '../src/utils/tobEngine';
import { GLIMMER_HUNTER_MIN_LEVEL, getGlimmerHunterChance } from '../src/utils/tob/tobMind';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

// ── 1. Thirst per turn ──────────────────────────────────────────────────────────
const thirstPerTurn = (defects: E.DefectId[], mutations: E.MutationId[]): number => {
  let s = E.createInitialTobState('THIRST', { ...E.DEFAULT_BUILD, defects, mutations });
  s.player.thirst = 0;
  const from = s.turn;
  for (let i = 0; i < 20; i++) s = E.performWait(s);
  return s.player.thirst / (s.turn - from);
};
const plain = thirstPerTurn([], ['carapace']);
const amphibious = thirstPerTurn(['amphibious'], ['carapace']);
const gilled = thirstPerTurn(['amphibious'], ['brine_gills']);
check('Amphibious thirst builds 50% quicker, as its card says', Math.abs(amphibious / plain - 1.5) < 1e-6, `x${(amphibious / plain).toFixed(3)}`);
check('Brine Gills still slow it by 35%', Math.abs(gilled / amphibious - 0.65) < 1e-6, `x${(gilled / amphibious).toFixed(3)}`);

// ── 2. Glimmer hunters ──────────────────────────────────────────────────────────
check('No hunter below 20 glimmer', getGlimmerHunterChance(19, 30) === 0);
check('No hunter below the level floor', getGlimmerHunterChance(90, GLIMMER_HUNTER_MIN_LEVEL - 1) === 0);
const odds = [6, 7, 8, 9, 10, 30].map((lv) => Math.round(getGlimmerHunterChance(20, lv) * 100));
check('Odds climb from 12% to 48%', odds.join() === '12,21,30,39,48,48', odds.join('/'));

/** Share of fresh first strata under wild ground that hold a hunter, for a high-glimmer esper. */
const huntedShare = (level: number, runs: number): number => {
  const esper = E.CHARACTER_PRESETS.find((p) => p.id === 'mind_scribe')!.build;
  let hunted = 0;
  for (let i = 0; i < runs; i++) {
    let s = E.createInitialTobState(`HUNT-${level}-${i}`, esper);
    s.player.level = level;
    // Step off the home tile: a first errand under the home town keeps hunters away.
    s = { ...s, owX: s.owX + 2, tiles: s.tiles.slice() };
    const at = s.player.y * E.MAP_W + s.player.x;
    s.tiles[at] = { ...s.tiles[at], kind: 'stairs_down' };
    s = E.performStairs(s, 'down');
    if (s.depth !== 1) throw new Error('did not descend');
    if (s.enemies.some((e) => e.name.includes('Glimmer Assassin'))) hunted++;
  }
  return hunted / runs;
};
check('A level 1-5 esper is never hunted', [1, 3, 5].every((lv) => huntedShare(lv, 60) === 0));
const seasoned = huntedShare(10, 150);
check('A level 10 esper still is', seasoned > 0.33 && seasoned < 0.63, `${Math.round(seasoned * 100)}% of strata`);

// ── 3. Brine Gills ──────────────────────────────────────────────────────────────
check('The Brine Gills card mentions brackish water', /brackish/i.test(E.MUTATION_DEFS.brine_gills.summary));

console.log(`\nPlaytest fixes: ${passed} checks passed.`);
