/**
 * Phase 22 checks for Caverns of Tob: held-key/dig rules, brackish water, the revealed overworld and the
 * keymap. Run with `npx tsx scripts/check-tob-phase22.ts`; exits non-zero on the first failed check.
 */
import { readFileSync } from 'node:fs';
import { isCommittedLf } from './tobSourceEol';
import * as E from '../src/utils/tobEngine';
import {
  ALL_LIQUID_KINDS,
  LIQUID_DEFS,
  VESSEL_DEFS,
  fillVessel,
  getBoiledYield,
  getVesselDrams,
  isPotableLiquid,
  isWaterLike,
} from '../src/utils/tob/tobLiquids';
import { ALL_LIQUID_KINDS_ART, LIQUID_ART_PALETTES } from '../src/utils/tob/tobLocalTiles';
import { HISTORIC_SITE_EMBLEM, drawOverworldTerrain, isSiteCharted } from '../src/utils/tob/tobOverworldArt';
import { REMAPPABLE_KEYS } from '../src/utils/tob/tobKeymap';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

// ── 1. Pure art files ───────────────────────────────────────────────────────────
for (const f of ['tobLocalTiles.ts', 'tobActorSprites.ts', 'tobOverworldArt.ts', 'tobLiquids.ts']) {
  const src = readFileSync(new URL(`../src/utils/tob/${f}`, import.meta.url), 'utf8');
  check(`${f} is LF only`, isCommittedLf(`src/utils/tob/${f}`));
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check(`${f} never calls Math.random`, !/Math\.random\s*\(/.test(code));
  check(`${f} has no runtime tobEngine import`, !/^import (?!type)[^;]*from '\.\.\/tobEngine'/m.test(src));
}
check('brackish_water is a liquid', ALL_LIQUID_KINDS.includes('brackish_water') && Boolean(LIQUID_DEFS.brackish_water));
check(
  'tileset covers every liquid',
  ALL_LIQUID_KINDS.every((k) => ALL_LIQUID_KINDS_ART.includes(k) && Boolean(LIQUID_ART_PALETTES[k])) &&
    ALL_LIQUID_KINDS_ART.length === ALL_LIQUID_KINDS.length
);
check(
  'brackish palette differs from fresh water',
  LIQUID_ART_PALETTES.brackish_water.rim !== LIQUID_ART_PALETTES.water.rim &&
    LIQUID_ART_PALETTES.brackish_water.mid !== LIQUID_ART_PALETTES.water.mid
);
check('every vessel that holds water holds brackish', Object.values(VESSEL_DEFS).every((v) => !v.safe.includes('water') || v.safe.includes('brackish_water')));
check('brackish is water-like but not potable', isWaterLike('brackish_water') && !isPotableLiquid('brackish_water') && isPotableLiquid('water'));

// ── 2. Walking into a wall never digs it; Ctrl (force) does ────────────────────
type S = E.TobGameState;
const base = E.createInitialTobState('PHASE22-WALLS');
function withWallEast(s: S, wall: Partial<E.TileCell>): S {
  const t = s.tiles.slice();
  const i = s.player.y * E.MAP_W + s.player.x + 1;
  t[i] = { kind: 'wall', liquid: null, glyphVariant: 0, ...wall } as E.TileCell;
  return { ...s, tiles: t, enemies: s.enemies.filter((e) => !(e.x === s.player.x + 1 && e.y === s.player.y)) };
}
{
  // Put the pilgrim somewhere interior with an east neighbour to work on.
  const p0 = { ...base, player: { ...base.player, x: 10, y: 10 } };
  const cracked = withWallEast(p0, { material: 'salt', wallHp: 6, maxWallHp: 14 });
  const idx = 10 * E.MAP_W + 11;
  check('a cracked salt wall is workable', E.getWallDig(cracked, cracked.tiles[idx], 11, 10) !== null);
  const bump1 = E.performMoveOrAttack(cracked, 1, 0);
  check('bump leaves the wall standing', bump1.tiles[idx].kind === 'wall' && bump1.tiles[idx].wallHp === 6);
  check('bump costs no time', bump1.turn === cracked.turn && bump1.player.x === 10);
  check('first bump explains digging', Boolean(bump1.digHintShown) && bump1.logs.some((l) => l.text.includes('Ctrl')));
  const bump2 = E.performMoveOrAttack(bump1, 1, 0);
  check('the hint is shown once', bump2 === bump1);
  let dug: S = cracked;
  for (let i = 0; i < 8 && dug.tiles[idx].kind === 'wall'; i++) dug = E.performMoveOrAttack(dug, 1, 0, true);
  check('Ctrl + direction digs it to rubble', dug.tiles[idx].kind === 'rubble');

  const plain = withWallEast(p0, { material: 'stone' });
  const bumpPlain = E.performMoveOrAttack(plain, 1, 0);
  check('bumping an unworkable wall changes nothing', bumpPlain === plain);
  // Hold a key into a wall for 60 repeats: never broken.
  let held: S = cracked;
  for (let i = 0; i < 60; i++) held = E.performMoveOrAttack(held, 1, 0);
  check('sixty held bumps never break the wall', held.tiles[idx].kind === 'wall' && held.tiles[idx].wallHp === 6);
}

// ── 3. Brackish water in the wild, fresh in town ───────────────────────────────
check('marsh/reef/canyon surface pools are brackish', ['fungal_marshes', 'brine_reef', 'salt_canyons'].every((b) => E.getWildWaterKind(0, b as E.OverworldBiome, 0.3) === 'brackish_water'));
check('river and dune surface pools stay fresh', E.getWildWaterKind(0, 'river', 0.3) === 'water' && E.getWildWaterKind(0, 'salt_dunes', 0.3) === 'water');
{
  let brackish = 0;
  let fresh = 0;
  for (let i = 0; i < 4000; i++) (E.getWildWaterKind(2, 'salt_dunes', i / 4000) === 'brackish_water' ? brackish++ : fresh++);
  check('most underground pools are brackish', brackish / (brackish + fresh) > 0.6, `${Math.round((100 * brackish) / (brackish + fresh))}%`);
}
function countLiquids(s: S): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of s.tiles) if (t.liquid) out[t.liquid.kind + (t.civicWater ? ':civic' : '')] = (out[t.liquid.kind + (t.civicWater ? ':civic' : '')] ?? 0) + 1;
  return out;
}
{
  const town = countLiquids(base);
  check('start town water is all civic and fresh', !town.brackish_water && !town['brackish_water:civic'] && !town.water, JSON.stringify(town));
  // Enter every marsh and reef tile we can find, then go one stratum down from a few dune tiles.
  let wildBrackish = 0;
  let wildFresh = 0;
  const marshy = base.overworld.filter((t) => t.biome === 'fungal_marshes' || t.biome === 'brine_reef').slice(0, 10);
  for (const t of marshy) {
    const s = E.performEnterZone({ ...base, viewMode: 'overworld', owX: t.x, owY: t.y });
    const c = countLiquids(s);
    wildBrackish += c.brackish_water ?? 0;
    wildFresh += c.water ?? 0;
  }
  check('entered marsh/reef zones hold brackish pools', wildBrackish > 0 && wildFresh === 0, `${wildBrackish} brackish, ${wildFresh} fresh`);
  let deepBrackish = 0;
  let deepFresh = 0;
  const dunes = base.overworld.filter((t) => t.biome === 'salt_dunes' || t.biome === 'bone_jungle').slice(0, 8);
  for (const t of dunes) {
    let s = E.performEnterZone({ ...base, viewMode: 'overworld', owX: t.x, owY: t.y });
    const down = s.tiles.findIndex((c) => c.kind === 'stairs_down');
    if (down < 0) continue;
    s = E.performStairs({ ...s, player: { ...s.player, x: down % E.MAP_W, y: Math.floor(down / E.MAP_W) } }, 'down');
    if (s.depth !== 1) continue;
    const c = countLiquids(s);
    deepBrackish += c.brackish_water ?? 0;
    deepFresh += c.water ?? 0;
  }
  check('stratum-1 pools are mostly brackish', deepBrackish > deepFresh, `${deepBrackish} brackish, ${deepFresh} fresh`);
}

// ── 4. Drinking and boiling ─────────────────────────────────────────────────────
{
  const skin = base.player.inventory.find((it) => it.vesselKind);
  const s0: S = skin
    ? { ...base, player: { ...base.player, thirst: 0, inventory: base.player.inventory.map((it) => (it.id === skin.id ? fillVessel({ ...it, liquidKind: null, liquidDrams: 0 }, 'brackish_water', 9).item : it)) } }
    : base;
  const v = s0.player.inventory.find((it) => it.vesselKind && it.liquidKind === 'brackish_water');
  check('a starting vessel can be filled with brackish water', Boolean(v) && getVesselDrams(v!) === 9);
  const ask = E.performDrinkVessel(s0, v!.id, false);
  check('drinking brackish asks first', getVesselDrams(ask.player.inventory.find((it) => it.id === v!.id)!) === 9 && ask.logs.some((l) => l.text.includes('thirstier')));
  const drunk = E.performDrinkVessel(s0, v!.id, true);
  check('brackish leaves you thirstier', drunk.player.thirst >= E.BRACKISH_THIRST - 1, `thirst ${drunk.player.thirst}`);
  const boiled = E.performBoilBrackish(s0);
  check('boiling yields half as fresh reserve', boiled.player.waterDrams === s0.player.waterDrams + getBoiledYield(9), `${s0.player.waterDrams} -> ${boiled.player.waterDrams}`);
  check('boiling empties the brackish', getVesselDrams(boiled.player.inventory.find((it) => it.id === v!.id)!) === 0);
  check('boiling takes time', boiled.turn > s0.turn);
  const reloaded = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s0).payload)));
  check('a save holding brackish water reloads', Boolean(reloaded) && reloaded!.player.inventory.some((it) => it.liquidKind === 'brackish_water'));
}

// ── 5. The overworld is known from turn 1; Sultan sites are not ────────────────
{
  const sites = base.overworld.filter((t) => typeof t.historicSiteSultanIdx === 'number');
  check('the world has Sultan sites', sites.length > 0, `${sites.length}`);
  check('no site is charted on turn 1', sites.every((t) => !isSiteCharted(t)));
  check('no hover name leaks a site', sites.every((t) => E.getOverworldTileName(t) !== t.name));
  check('no quest marker sits on an uncharted site', E.getQuestMarkers(base).every((m) => !sites.some((t) => t.x === m.x && t.y === m.y && !isSiteCharted(t))));
  // Paint the terrain into a recording context. The Ω emblem is the only art stroked in its accent gold.
  const paint = (tiles: typeof base.overworld) => {
    let siteStrokes = 0;
    let tileFills = 0;
    const ctx = new Proxy({} as Record<string, unknown>, {
      get(target, key: string) {
        if (key in target) return target[key];
        if (key === 'fillRect') return () => tileFills++;
        return () => undefined;
      },
      set(target, key: string, value: unknown) {
        target[key] = value;
        if (key === 'strokeStyle' && value === HISTORIC_SITE_EMBLEM.accent) siteStrokes++;
        return true;
      },
    }) as unknown as CanvasRenderingContext2D;
    drawOverworldTerrain(ctx, { tiles, cols: E.OW_W, rows: E.OW_H, width: 1024, height: 640, seed: 7 });
    return { siteStrokes, tileFills };
  };
  const fresh = paint(base.overworld);
  check('turn-1 terrain paints without any Ω emblem', fresh.siteStrokes === 0);
  const charted = paint(base.overworld.map((t) => (t === sites[0] ? { ...t, historicSiteRevealed: true } : t)));
  check('a charted site does paint its Ω emblem', charted.siteStrokes > 0);
  const unwalked = base.overworld.filter((t) => !t.visited).length;
  check('unwalked ground is washed, not blacked out', unwalked > 900 && fresh.tileFills >= unwalked, `${unwalked} unwalked tiles`);
}

// ── 6. Keys ─────────────────────────────────────────────────────────────────────
{
  const keys = REMAPPABLE_KEYS.map((k) => k.key);
  check('Dig is a remappable key', keys.includes('-'));
  check('no key is listed twice', new Set(keys).size === keys.length);
  check('[ and ] are free for tab cycling', !keys.includes('[') && !keys.includes(']'));
}

console.log(`\nPhase 22: ${passed} checks passed.`);
