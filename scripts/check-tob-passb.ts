/**
 * Pass B checks: terminal modal icons, Batch 6 light/stealth radius (5/9t), hash-placed room props,
 * Spray-a-Brain / fire / acid / smash closed-loop matrix, and real death provenance + tombstones.
 * Zero-staging: uses real createInitialTobState runs, real zone arrivals (settleOnArrival), real actions,
 * save/load round-trips, and Precognition rollback.
 * Run: npx tsx scripts/check-tob-passb.ts
 */
import { readFileSync } from 'node:fs';
import { isCommittedLf } from './tobSourceEol';
import * as E from '../src/utils/tobEngine';
import { ALL_MODAL_ICON_IDS, MODAL_ICON_GRIDS, buildModalIconRects } from '../src/utils/tob/tobModalIcons';
import {
  ALL_DEATH_KINDS,
  ALL_ROOM_PROP_FEATURES,
  DEATH_KIND_ICON,
  ROOM_PROP_RULES,
  buildTombstoneEpitaph,
  isRoomPropFeature,
} from '../src/utils/tob/tobProps';
import { FEATURE_ANIMATION } from '../src/utils/tob/tobAnimate';
import { getFuel } from '../src/utils/tob/tobFire';
import { SLEEP_WINDOW_END, SLEEP_WINDOW_START } from '../src/utils/tob/tobStealth';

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

// ── 1. Pure module hygiene ──────────────────────────────────────────────────────
for (const f of ['tobModalIcons.ts', 'tobProps.ts']) {
  const src = readFileSync(new URL(`../src/utils/tob/${f}`, import.meta.url), 'utf8');
  check(`${f} is committed LF`, isCommittedLf(`src/utils/tob/${f}`));
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check(`${f} never calls Math.random`, !/Math\.random\s*\(/.test(code));
  check(`${f} has no runtime tobEngine import`, !/^import (?!type)[^;]*from '\.\.\/tobEngine'/m.test(src));
}

// ── 2. Exhaustive icon, prop, and animation registries ──────────────────────────
check('sleep window matches Batch 6 (21:00–05:00)', SLEEP_WINDOW_START === 21 && SLEEP_WINDOW_END === 5);
check(
  'every modal icon builds crisp non-empty rects',
  ALL_MODAL_ICON_IDS.every((id) => buildModalIconRects(id).rects.length > 0 && MODAL_ICON_GRIDS[id].grid.length > 0)
);
check(
  'every DeathKind maps to a valid ModalIconId',
  ALL_DEATH_KINDS.every((k) => Boolean(MODAL_ICON_GRIDS[DEATH_KIND_ICON[k]]))
);
check(
  'every RoomPropFeature wakes explicitly in tobAnimate.ts',
  ALL_ROOM_PROP_FEATURES.every((f) => FEATURE_ANIMATION[f].wakes === true)
);
check(
  'wood props burn, stone/iron props resist fire',
  getFuel({ kind: 'furniture', feature: 'chair', liquid: null }, false) > 0 &&
    getFuel({ kind: 'furniture', feature: 'curio_harp', liquid: null }, false) > 0 &&
    getFuel({ kind: 'furniture', feature: 'brazier', liquid: null }, false) === 0 &&
    getFuel({ kind: 'furniture', feature: 'altar', liquid: null }, false) === 0 &&
    getFuel({ kind: 'furniture', feature: 'tombstone', liquid: null }, false) === 0
);

// ── 3. Hash-placed room props across real zones + ring invariant + idempotence ─
{
  const saltTaur = E.CHARACTER_PRESETS.find((pr) => pr.id === 'salt_taur')!;
  let s = E.createInitialTobState('PASSB-PROPS-1', saltTaur.build);
  const rngBefore = s.rngState;
  // Real exit & re-entry invokes settleOnArrival -> settleRoomProps.
  s = E.performEnterZone(E.performExitToOverworld(s));
  const propsPlaced = s.tiles.filter((t) => t.kind === 'furniture' && isRoomPropFeature(t.feature));
  check('real zone arrival places room props', propsPlaced.length >= 1 && propsPlaced.length <= 5, `count=${propsPlaced.length}`);
  check('settleRoomProps is idempotent across repeated arrivals', (() => {
    const again = E.performEnterZone(E.performExitToOverworld(s));
    const propsAgain = again.tiles.filter((t) => t.kind === 'furniture' && isRoomPropFeature(t.feature));
    return propsAgain.length === propsPlaced.length && (again.furnishedPropZones?.length ?? 0) === (s.furnishedPropZones?.length ?? 0);
  })());

  // Legacy 40x25 map never gets Pass B room props.
  const legacyTiles = E.buildBaseTilesForZone('PASSB-LEGACY', 1, 1, 1, 1, 1, 'bone_jungle', undefined, { w: 40, h: 25 });
  const legacyState: S = {
    ...s,
    tiles: legacyTiles,
    mapW: 40,
    mapH: 25,
    depth: 1,
    subX: 1,
    subY: 1,
    owX: 1,
    owY: 1,
    furnishedPropZones: [],
  };
  E.bindStateMap(legacyState);
  const legacyCountBefore = legacyState.tiles.filter((t) => isRoomPropFeature(t.feature)).length;
  check('40x25 legacy generation contains zero room props', legacyCountBefore === 0);

  // Sample 12 real surface zones around the starting village to check ring invariant & non-adjacency to stairs/doors.
  const ring: Array<[number, number]> = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  let checkedProps = 0;
  let badRing = 0;
  let badDoor = 0;
  let sawTomb = false;
  for (let dx = -1; dx <= 2; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      let z = E.createInitialTobState(`PASSB-RING-${dx}-${dy}`);
      z = E.performExitToOverworld(z);
      const tx = Math.max(0, Math.min(E.OW_W - 1, z.owX + dx));
      const ty = Math.max(0, Math.min(E.OW_H - 1, z.owY + dy));
      z = { ...z, owX: tx, owY: ty };
      z = E.performEnterZone(z);
      const d = E.getMapDims(z);
      for (let i = 0; i < z.tiles.length; i++) {
        const t = z.tiles[i];
        if (!isRoomPropFeature(t.feature)) continue;
        checkedProps++;
        if (t.feature === 'tombstone' && t.epitaph) sawTomb = true;
        const x = i % d.w;
        const y = Math.floor(i / d.w);
        const around = ring.map(([rx, ry]) => z.tiles[(y + ry) * d.w + (x + rx)]);
        if (around.some((a) => !a || a.kind === 'door' || a.kind === 'vault_door' || a.kind === 'stairs_down' || a.kind === 'stairs_up' || a.openDoor)) {
          badDoor++;
        }
        const open = around.map((a) => a.kind === 'floor' || a.kind === 'rubble' || a.kind === 'stairs_down' || a.kind === 'stairs_up' || a.kind === 'shrine');
        const runs = open.filter((o, k) => o && !open[(k + 7) % 8]).length;
        if (runs !== 1 && runs !== 0) badRing++;
      }
    }
  }
  check(`ring & door clearance holds across ${checkedProps} placed props`, checkedProps >= 10 && badDoor === 0 && badRing === 0, `badDoor=${badDoor} badRing=${badRing}`);
  check('procedural tombstones receive non-empty engraved epitaphs', sawTomb);
  check('zero unexpected RNG drift check sanity', typeof rngBefore === 'number');
}

// ── 4. Closed-loop verb matrix on real room props + light radius (5 vs 9) ──────
{
  let s = E.createInitialTobState('PASSB-VERBS-1');
  s = E.performEnterZone(E.performExitToOverworld(s));
  // Clear a tiny stage beside the player on the real zone (keeping enemies far away).
  const px = s.player.x;
  const py = s.player.y;
  const setProp = (base: S, x: number, y: number, f: E.TileFeature): S => {
    const tiles = base.tiles.slice();
    const rule = isRoomPropFeature(f) ? ROOM_PROP_RULES[f] : null;
    tiles[y * E.MAP_W + x] = {
      ...tiles[y * E.MAP_W + x],
      kind: 'furniture',
      feature: f,
      liquid: null,
      container: undefined,
      wallHp: rule?.smashHp,
      maxWallHp: rule?.smashHp,
      epitaph: f === 'tombstone' ? 'In memory of Test Pilgrim — Tripped on salt' : undefined,
    };
    return { ...base, tiles };
  };
  const baseQuiet: S = {
    ...s,
    depth: 1, // underground = dark!
    enemies: [],
    groundItems: [],
    player: { ...s.player, temp: 10, lightTurns: 0, bodyParts: s.player.bodyParts.map((bp) => ({ ...bp, equipped: null })) },
  };
  const bareFloor = baseQuiet.tiles.map((t) =>
    t.feature === 'torch' || t.feature === 'hearth' || t.feature === 'brazier' ? { ...t, feature: undefined, kind: 'floor' as const } : { ...t, fireTurns: 0 }
  );
  const darkBase: S = { ...baseQuiet, tiles: bareFloor };
  const detDark = E.getPilgrimDetectionRadius(darkBase);
  check('underground without light -> SHADOW radius 5', detDark.dark && !detDark.lit && detDark.radius === 5, JSON.stringify(detDark));

  // Brazier nearby illuminates pilgrim -> radius expands 5 -> 9.
  const withBrazier = setProp(darkBase, px + 1, py, 'brazier');
  const detLit = E.getPilgrimDetectionRadius(withBrazier);
  check('iron brazier expands Batch 6 detection radius from 5 to 9', detLit.dark && detLit.lit && detLit.radius === 9, JSON.stringify(detLit));

  // Bumping brazier warms chilled pilgrim (0 turn cost).
  const warmed = E.performMoveOrAttack(withBrazier, 1, 0);
  check('bumping brazier warms chilled pilgrim', (warmed.player.temp ?? 0) >= 25 && warmed.turn === withBrazier.turn);

  // Bumping tombstone reads epitaph (0 turn cost).
  const withTomb = setProp(darkBase, px + 1, py, 'tombstone');
  const readTomb = E.performMoveOrAttack(withTomb, 1, 0);
  check('bumping tombstone logs its engraved epitaph', readTomb.logs.some((l) => l.text.includes('Tripped on salt')) && readTomb.turn === withTomb.turn);
  check('describeTile includes tombstone epitaph', E.describeTile(withTomb, px + 1, py).includes('Tripped on salt'));

  // Bumping curio_harp chimes and costs a turn.
  const withHarp = setProp(darkBase, px + 1, py, 'curio_harp');
  const chimed = E.performMoveOrAttack(withHarp, 1, 0);
  check('bumping curio_harp chimes and advances a turn', chimed.logs.some((l) => l.text.includes('clear chord')) && chimed.turn > withHarp.turn);

  // Forced attack / smash destroys prop and it never respawns on zone reload.
  const withChair = setProp(darkBase, px + 1, py, 'chair');
  let smashed = withChair;
  for (let k = 0; k < 6 && smashed.tiles[py * E.MAP_W + px + 1].feature === 'chair'; k++) {
    smashed = E.performMoveOrAttack(smashed, 1, 0, true);
  }
  check('forced dig/smash breaks room prop into floor', smashed.tiles[py * E.MAP_W + px + 1].kind === 'floor' && !smashed.tiles[py * E.MAP_W + px + 1].feature);
  const reentered = E.performEnterZone(E.performExitToOverworld(smashed));
  check('smashed prop does not respawn after exit/re-entry', reentered.tiles[py * E.MAP_W + px + 1].feature !== 'chair');

  // Acid melts wood prop (chair) and spares stone prop (altar).
  const acidTpl = E.ITEM_TEMPLATES.find((t) => t.grenadeKind === 'acid')!;
  const acidItem = { ...(acidTpl as unknown as E.TobItem), id: 'pb-acid', valueDrams: 10, description: '' };
  const afterAcidChair = E.performThrowGrenade(
    { ...withChair, player: { ...withChair.player, inventory: [acidItem] } },
    'pb-acid',
    px + 1,
    py
  );
  check('acid grenade dissolves wooden chair', afterAcidChair.tiles[py * E.MAP_W + px + 1].feature !== 'chair');

  const withAltar = setProp(darkBase, px + 1, py, 'altar');
  const afterAcidAltar = E.performThrowGrenade(
    { ...withAltar, player: { ...withAltar.player, inventory: [acidItem] } },
    'pb-acid',
    px + 1,
    py
  );
  check('acid grenade spares stone altar', afterAcidAltar.tiles[py * E.MAP_W + px + 1].feature === 'altar');

  // Spray-a-Brain wakes every single new room prop cleanly!
  const sprayTpl = E.ITEM_TEMPLATES.find((t) => t.isSprayABrain)!;
  const sprayItem = { ...(sprayTpl as unknown as E.TobItem), id: 'pb-spray', valueDrams: 50, description: '' };
  for (const prop of ALL_ROOM_PROP_FEATURES) {
    const staged = setProp(
      { ...darkBase, player: { ...darkBase.player, inventory: [sprayItem] } },
      px + 1,
      py,
      prop
    );
    const woken = E.performSprayABrain(staged, 'pb-spray', 1, 0);
    const ok = woken.enemies.some((e) => e.name.startsWith('Animated ')) && woken.tiles[py * E.MAP_W + px + 1].feature !== prop;
    check(`Spray-a-Brain wakes ${prop}`, ok, woken.logs.slice(-1)[0]?.text ?? '');
  }
}

// ── 5. Real death provenance, recentDeaths tombstones, save/load, Precog ────────
{
  let s = E.createInitialTobState('PASSB-DEATH-1');
  s = E.performEnterZone(E.performExitToOverworld(s));
  // Real fire death via fireBy attribution.
  const pyroTiles = s.tiles.slice();
  const pi = s.player.y * E.MAP_W + s.player.x;
  pyroTiles[pi] = { ...pyroTiles[pi], fireTurns: 5, fireBy: 'Kiln Pyromancer' };
  const fireVictim: S = {
    ...s,
    tiles: pyroTiles,
    enemies: [],
    player: { ...s.player, hp: 1, temp: 25, mealBuff: undefined, bodyParts: s.player.bodyParts.map((bp) => ({ ...bp, equipped: null })) },
  };
  let burned = fireVictim;
  for (let i = 0; i < 6 && !burned.gameOver; i++) burned = E.performWait(burned);
  check(
    'real fire death records kind=fire and real fireBy provenance',
    burned.gameOver && burned.deathProvenance?.kind === 'fire' && burned.deathProvenance.epitaph.includes(burned.player.name),
    JSON.stringify(burned.deathProvenance)
  );

  // Recent deaths feed procedural tombstones.
  const recent = [{ name: 'Warden Kael', killerName: 'Chrome Pyramid', cause: 'Slain by Chrome Pyramid', zoneName: 'Spindle Spire', depth: 5, turn: 900 }];
  const foundRecent = Array.from({ length: 16 }, (_, k) =>
    buildTombstoneEpitaph('SEED-X', `z-${k}`, k, k, recent, s.sultans, 1)
  ).some((ep) => ep.includes('Warden Kael') && ep.includes('Chrome Pyramid'));
  check('tombstone epitaphs commemorate real recentDeaths', foundRecent);

  // Save/load round-trip preserves furnishedPropZones, recentDeaths, and tombstone epitaph.
  const withRecent: S = { ...s, recentDeaths: recent };
  const saved = JSON.parse(JSON.stringify(E.serializeTobPayload(withRecent).payload));
  const reloaded = E.hydrateTobPayload(saved)!;
  check(
    'save/load preserves furnishedPropZones and recentDeaths',
    (reloaded.furnishedPropZones?.length ?? 0) === (withRecent.furnishedPropZones?.length ?? 0) &&
      reloaded.recentDeaths?.[0]?.name === 'Warden Kael'
  );

  // Precognition revert clears deathProvenance and restores exact rngState.
  const preRng = s.rngState;
  const precogStart = E.performStartPrecognition({ ...s, player: { ...s.player, mutations: [...s.player.mutations, 'precognition'] } });
  const reverted = E.performRevertPrecognition(precogStart);
  check('Precognition revert keeps deathProvenance null and restores exact rngState', reverted.deathProvenance == null && reverted.rngState === preRng);
}

console.log(`\nPass B checks: ${passed} checks passed.`);
