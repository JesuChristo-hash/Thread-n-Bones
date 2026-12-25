/**
 * Invariance gate: legacy 40x25 zone generation (two seeds, every overworld tile, some sub-screens and every
 * depth on a sample) and turn-1 start zones (rngState, creatures, loot, tiles, Sultans, overworld, and two
 * turns on) must stay byte-identical to the committed baseline. Later deeds are left out of the Sultans: they
 * are layered from their own stream (tobDeeds). The overworld here is the old forty columns: the far shore is
 * hashed on afterwards and must not move them (check-tob-far-shore.ts covers the new land).
 * Run: npx tsx scripts/check-tob-invariance.ts          (compare)
 *      npx tsx scripts/check-tob-invariance.ts --write  (only when a change is meant to move generation)
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as E from '../src/utils/tobEngine';
import { getSubScreenBiome } from '../src/utils/tob/tobZones';

const BASELINE = join(dirname(fileURLToPath(import.meta.url)), 'tob-invariance-baseline.txt');
const md5 = (x: unknown) => createHash('md5').update(JSON.stringify(x)).digest('hex');
const lines: string[] = [];
const oldWorld = (s: E.TobGameState) => s.overworld.filter((t) => t.x < E.LEGACY_OW_W);

// 1. Legacy 40x25 generation.
const legacy = { w: 40, h: 25 };
for (const seed of ['FP-ALPHA', 'FP-BRAVO']) {
  const s = E.createInitialTobState(seed);
  lines.push(`OW ${seed} ${md5(oldWorld(s))}`);
  for (let i = 0; i < oldWorld(s).length; i++) {
    const t = oldWorld(s)[i];
    const owX = t.x;
    const owY = t.y;
    const subs = i % 7 === 0 ? [[1, 1], [0, 0], [2, 1], [1, 2]] : [[1, 1]];
    const depths = i % 13 === 0 ? [0, 1, 2, 3, 4, 5, 6] : [0];
    for (const [sx, sy] of subs)
      for (const d of depths) {
        if (d > 0 && (sx !== 1 || sy !== 1)) continue;
        const biome = d > 0 ? t.biome : getSubScreenBiome(t.biome, sx, sy, t.originBiome);
        const ctx = E.buildZoneGenContext(t, s.sultans, sx, sy);
        const tiles = E.buildBaseTilesForZone(seed, owX, owY, sx, sy, d, biome, ctx, legacy);
        lines.push(`${seed} ${owX},${owY} ${sx},${sy} d${d} ${tiles.length} ${md5(tiles)}`);
      }
  }
}

// 2. Turn-1 start zones, default and roleplay builds.
const strip = (s: E.TobGameState['sultans'][number]) => ({ ...s, laterDeeds: undefined });
for (const seed of ['DEEDS-A', 'DEEDS-B', 'BENCH-1', 'QUESTLINE-5']) {
  for (const build of [undefined, { ...E.DEFAULT_BUILD, playMode: 'roleplay' as const }]) {
    const s = E.createInitialTobState(seed, build as never);
    const after = E.performWait(E.performWait(s));
    lines.push(
      ['START', seed, build ? 'rp' : 'def', s.rngState, md5(s.enemies), md5(s.groundItems), md5(s.tiles), md5(s.sultans.map(strip)), md5(oldWorld(s)), after.rngState, md5(after.enemies)].join(' ')
    );
  }
}

if (process.argv.includes('--write')) {
  writeFileSync(BASELINE, lines.join('\n') + '\n');
  console.log(`Wrote ${lines.length} fingerprints to the baseline.`);
} else {
  const want = readFileSync(BASELINE, 'utf8').replace(/\r/g, '').trimEnd().split('\n');
  const diff = lines.filter((l, i) => l !== want[i]);
  if (want.length !== lines.length || diff.length > 0) {
    console.error(`FAIL generation moved: ${diff.length} of ${lines.length} fingerprints differ (baseline has ${want.length}).`);
    for (const l of diff.slice(0, 8)) console.error(`  now: ${l}`);
    process.exit(1);
  }
  console.log(`Invariance: ${lines.length} fingerprints match the baseline.`);
}
