/**
 * Phase 2 (Qud-style quirk), batch 1: companion orders and a dominated host among its kind.
 * - Companions cycle follow -> hold -> stand down; standing down they strike only the marked foe.
 * - Companions leave a runaway hunt's quarry alone unless it is marked.
 * - A dominated host's own kind treat the pilgrim as one of theirs, until wronged; bosses and guardians never.
 * Run: npx tsx scripts/check-tob-quirks.ts
 */
import * as E from '../src/utils/tobEngine';
import { areActorsHostile, isKinOfHost } from '../src/utils/tob/tobFactions';
import { getFuel, survivesFire, UNDERGROWTH_FUEL } from '../src/utils/tob/tobFire';
import { FEUD_AID_CAP, FEUD_AID_REP, FEUD_ODDS, FEUD_WAKE_RANGE, FEUDS, getFeudAid, pickFeud } from '../src/utils/tob/tobFeuds';
import { getBaselinePairwiseStanding } from '../src/utils/tob/tobFactions';
import { getCurriculum, getKnownSchematics, getSkillLessonPrice, getTeachTrees, type TeachSchematic, type Teacher } from '../src/utils/tob/tobTeaching';
import { getBlueprintCost } from '../src/utils/tob/tobArtifacts';
import { ARTS, getArtsTaughtBy, type ArtId } from '../src/utils/tob/tobArts';
import { ACID_WALL_DAMAGE, getFencePrice, survivesAcid, STEAM_TURNS, WATER_CALM_TURNS, WATER_INSULT_REP } from '../src/utils/tob/tobCollisions';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

/** A cleared 7x7 yard round the pilgrim, one companion east of them and one hostile beast east of that. */
function yard(foeName = 'Dune Skitter'): { s: E.TobGameState; mate: string; foe: string } {
  const s0 = E.createInitialTobState('QUIRKS-1', { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const { w } = E.getMapDims(s0);
  const { x: px, y: py } = s0.player;
  const tiles = s0.tiles.map((t, i) => {
    const x = i % w;
    const y = Math.floor(i / w);
    return Math.abs(x - px) <= 3 && Math.abs(y - py) <= 3 ? { ...t, kind: 'floor', liquid: null, feature: undefined, container: undefined } : t;
  }) as E.TileCell[];
  // Any two actors will do as bodies: their roles are rewritten below.
  const [a, b] = s0.enemies;
  const enemies = [
    { ...a, x: px + 1, y: py, isFollower: true, faction: 'player' as const, hp: 400, maxHp: 400, isMerchant: false, aiRole: undefined, isDormantBody: false },
    { ...b, name: foeName, x: px + 2, y: py, faction: 'beasts' as const, hp: 400, maxHp: 400, isMerchant: false, provoked: true, aiRole: undefined, isDormantBody: false },
  ];
  return { s: { ...s0, tiles, enemies, factionRep: { ...s0.factionRep, beasts: -200 } }, mate: a.id, foe: b.id };
}

const hpOf = (s: E.TobGameState, id: string) => s.enemies.find((e) => e.id === id)?.hp ?? -1;
function waitTurns(s: E.TobGameState, n: number): E.TobGameState {
  for (let i = 0; i < n; i++) s = E.performWait(s);
  return s;
}

// Orders cycle.
{
  const { s, mate } = yard();
  const orders: string[] = [];
  let t = s;
  for (let i = 0; i < 4; i++) {
    t = E.performToggleCompanionHold(t);
    orders.push(E.getCompanionOrder(t, t.enemies.find((e) => e.id === mate)!));
  }
  check('orders cycle follow -> hold -> stand down -> follow', orders.join(',') === 'hold,stand_down,follow,hold', orders.join(','));
}

// Following, a companion fights the beast beside it; standing down, it does not until it is marked.
{
  const { s, foe } = yard();
  const after = waitTurns(s, 6);
  check('a following companion fights a hostile beside it', hpOf(after, foe) < 400, `${hpOf(after, foe)}`);
  let down = E.performToggleCompanionHold(E.performToggleCompanionHold(s));
  down = waitTurns(down, 6);
  check('a companion standing down leaves it be', hpOf(down, foe) === 400, `${hpOf(down, foe)}`);
  const marked = waitTurns(E.performSetTargetLock(down, foe), 6);
  check('...and strikes it once it is marked', hpOf(marked, foe) < 400, `${hpOf(marked, foe)}`);
}

// Runaways: companions leave the quarry of an open runaway hunt alone unless marked.
{
  const { s, foe } = yard('Dune Skitter');
  const hunt: E.TobQuest = {
    id: 'contract-quirk', title: 'Runaways: 2 Dune Skitters', giver: 'Someone', description: '', kind: 'hunt', contract: true,
    homeX: s.owX, homeY: s.owY, quarry: 'Dune Skitter', sparedBonus: 12, targetCount: 2, progress: 0, rewardDrams: 30, rewardXp: 50, completed: false,
  };
  const withRunaway = { ...s, quests: [...s.quests, hunt] };
  const spared = waitTurns(withRunaway, 6);
  check('companions leave a runaway hunt\'s quarry alone', hpOf(spared, foe) === 400, `${hpOf(spared, foe)}`);
  const plain = waitTurns({ ...s, quests: [...s.quests, { ...hunt, sparedBonus: undefined }] }, 6);
  check('...but not an ordinary hunt\'s', hpOf(plain, foe) < 400, `${hpOf(plain, foe)}`);
  const markedRunaway = waitTurns(E.performSetTargetLock(withRunaway, foe), 6);
  check('...and not a runaway the pilgrim marks', hpOf(markedRunaway, foe) < 400, `${hpOf(markedRunaway, foe)}`);
}

// A dominated host among its kind (pure rule).
{
  const rep = { beasts: -200 } as unknown as Record<E.FactionId, number>;
  const host = { id: 'host', x: 0, y: 0, hp: 10, faction: 'beasts' as E.FactionId, isPlayer: true };
  const kin = { id: 'kin', x: 1, y: 0, hp: 10, faction: 'beasts' as E.FactionId, isPlayer: false };
  const other = { id: 'other', x: 1, y: 0, hp: 10, faction: 'apes' as E.FactionId, isPlayer: false };
  const pilgrim = { ...host, faction: 'player' as E.FactionId };
  check('a host\'s own kind take the pilgrim for one of theirs', !areActorsHostile(host, kin, rep) && !areActorsHostile(kin, host, rep));
  check('...not once wronged', areActorsHostile(host, { ...kin, provoked: true }, rep));
  check('...nor a boss or guardian of that kind', areActorsHostile(host, { ...kin, isBoss: true }, rep) && areActorsHostile(host, { ...kin, isGuardian: true }, rep));
  check('other kinds are unchanged', areActorsHostile(host, other, { ...rep, apes: -200 }) === areActorsHostile(pilgrim, other, { ...rep, apes: -200 }));
  check('in their own body the pilgrim is kin to no one', !isKinOfHost(pilgrim, kin) && areActorsHostile(pilgrim, kin, rep));
}

// In a host, bumping one of its kind trades places with it, as with a companion; it is not a conversation.
{
  const { s, foe } = yard('Dune Skitter');
  const px = s.player.x;
  const host: E.TobGameState = {
    ...s,
    player: { ...s.player, faction: 'beasts' },
    enemies: s.enemies.filter((e) => e.id === foe).map((e) => ({ ...e, x: px + 1, provoked: false })),
  };
  check('the host\'s kind is not hostile to it in the engine', !E.isHostileToPlayer(host, host.enemies[0]));
  const moved = E.performMoveOrAttack(host, 1, 0);
  check('bumping kin trades places, no talk', moved.player.x === px + 1 && !moved.activeTalkNpcId, `x ${moved.player.x - px}, talk ${moved.activeTalkNpcId}`);
}

// ---- Batch 2: fire that travels ----
{
  const floor = { kind: 'floor', liquid: null, glyphVariant: 1 };
  check('undergrowth burns only where the biome is dry', getFuel(floor, true) === UNDERGROWTH_FUEL && getFuel(floor, false) === 0);
  check('...and only on three tiles in four', [0, 1, 2, 3].filter((v) => getFuel({ ...floor, glyphVariant: v }, true) > 0).length === 3);
  check('wet, frozen, scorched and paved ground never catch', [
    { ...floor, liquid: { kind: 'water' as const } },
    { ...floor, liquid: { kind: 'brackish_water' as const } },
    { ...floor, iceTurns: 3 },
    { ...floor, scorched: true },
    { ...floor, material: 'stone' },
    { kind: 'wall', material: 'stone', liquid: null },
  ].every((t) => getFuel(t, true) === 0));
  check('wood catches anywhere', getFuel({ kind: 'door', liquid: null }, false) > 0 && getFuel({ kind: 'furniture', feature: 'chest', liquid: null }, false) > 0 && getFuel({ kind: 'floor', feature: 'witchwood_tree', liquid: null }, false) > 0);
  check('metal, glass and quest goods come through; cloth and ammunition do not',
    survivesFire({ name: 'Iron Short Sword' }) && survivesFire({ name: 'Glass Phial' }) && survivesFire({ name: 'Sealed Parcel', questId: 'q' }) &&
    !survivesFire({ name: 'Leather Jerkin' }) && !survivesFire({ name: 'Witchwood Bark' }) && !survivesFire({ name: 'Iron Arrows', kind: 'ammo' }));
}

/** The surface of the first wild tile of this biome, entered. */
function surfaceOf(biome: string, seed = 'QUIRKS-FIRE'): E.TobGameState {
  const s0 = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const t = s0.overworld.find((o) => o.biome === biome)!;
  const s = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: t.x, owY: t.y } as E.TobGameState);
  // Quiet the zone: only the fire matters here.
  return { ...s, enemies: [] };
}

/** A plain-floor patch at least `away` tiles from the pilgrim, as tile indices: a centre and its 8 neighbours. */
function patchFar(s: E.TobGameState, away = 10): number[] {
  const { w, h } = E.getMapDims(s);
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      if (Math.max(Math.abs(x - s.player.x), Math.abs(y - s.player.y)) < away) continue;
      const ring = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => (y + dy) * w + x + dx));
      if (ring.every((i) => s.tiles[i].kind === 'floor' && !s.tiles[i].liquid && getFuel(s.tiles[i], true) > 0)) return ring;
    }
  return [];
}

function lightAndWait(s: E.TobGameState, at: number, turns: number): E.TobGameState {
  const tiles = s.tiles.slice();
  tiles[at] = { ...tiles[at], fireTurns: UNDERGROWTH_FUEL };
  let t: E.TobGameState = { ...s, tiles };
  for (let i = 0; i < turns; i++) t = E.performWait(t);
  return t;
}

{
  const jungle = surfaceOf('bone_jungle');
  const ring = patchFar(jungle);
  check('a jungle surface has a dry patch to test', ring.length === 9);
  const early = lightAndWait(jungle, ring[4], 12);
  const front = early.tiles.filter((t) => t.scorched || (t.fireTurns ?? 0) > 0).length;
  check('a fire in the jungle travels through the undergrowth', front >= 9, `${front} tiles burning or burned after 12 turns`);
  check('...no faster than a walk', front <= 12 * 12, `${front}`);
  let burned = early;
  for (let i = 0; i < 1500 && burned.tiles.some((t) => (t.fireTurns ?? 0) > 0); i++) burned = E.performWait(burned);
  const scorched = burned.tiles.filter((t) => t.scorched).length;
  const dry = jungle.tiles.filter((t) => getFuel(t, true) > 0).length;
  check('...and burns itself out', burned.tiles.every((t) => (t.fireTurns ?? 0) === 0), `${scorched} of ${dry} dry tiles scorched`);
  check('...leaving some of the zone unburned', scorched < dry, `${scorched}/${dry}`);
  check('...after spreading well beyond where it started', scorched > 60, `${scorched}`);
  const again = lightAndWait(burned, ring[4], 12);
  check('scorched ground does not burn twice', again.tiles.filter((t) => t.scorched).length === scorched);

  // A wet ring stops it.
  const { w } = E.getMapDims(jungle);
  const wetTiles = jungle.tiles.slice();
  for (const i of ring) if (i !== ring[4]) wetTiles[i] = { ...wetTiles[i], liquid: { kind: 'water', drams: 10 } };
  const wet = lightAndWait({ ...jungle, tiles: wetTiles }, ring[4], 12);
  check('a ring of water stops it', wet.tiles.filter((t) => t.scorched).length === 1, `${wet.tiles.filter((t) => t.scorched).length} scorched (w ${w})`);

  // A chest in the path burns, and only what is fireproof comes out.
  const chestTiles = jungle.tiles.slice();
  const chestAt = ring[5];
  chestTiles[chestAt] = {
    ...chestTiles[chestAt],
    kind: 'furniture',
    feature: 'chest',
    container: { loot: [
      { id: 'c-1', name: 'Iron Short Sword', kind: 'weapon', glyph: '/', color: '#fff', valueDrams: 10, weight: 3, description: '' },
      { id: 'c-2', name: 'Witchwood Bark', kind: 'consumable', glyph: '%', color: '#fff', valueDrams: 4, weight: 1, description: '' },
    ] },
  };
  const chest = lightAndWait({ ...jungle, tiles: chestTiles }, ring[4], 16);
  const x = chestAt % w, y = Math.floor(chestAt / w);
  const left = chest.groundItems.filter((it) => it.x === x && it.y === y).map((it) => it.name);
  check('a chest burns away and the sword comes through', chest.tiles[chestAt].kind === 'floor' && left.includes('Iron Short Sword') && !left.includes('Witchwood Bark'), left.join(', '));

  // A door burns to an empty doorway.
  const doorTiles = jungle.tiles.slice();
  doorTiles[ring[3]] = { ...doorTiles[ring[3]], kind: 'door' };
  const door = lightAndWait({ ...jungle, tiles: doorTiles }, ring[4], 14);
  check('a door burns to an open doorway that cannot be shut', door.tiles[ring[3]].kind === 'floor' && door.tiles[ring[3]].openDoor === false);
}

{
  const dunes = surfaceOf('salt_dunes');
  const ring = patchFar(dunes);
  if (ring.length === 9) {
    const t = lightAndWait(dunes, ring[4], 12);
    check('fire on bare dune floor goes nowhere', t.tiles.filter((c) => c.scorched).length === 0);
  }
}

// A burning creature lights the undergrowth it runs through, and a quarry the fire kills counts as the pilgrim's.
{
  const jungle = surfaceOf('bone_jungle', 'QUIRKS-FIRE-2');
  const ring = patchFar(jungle);
  const { w } = E.getMapDims(jungle);
  const proto = E.createInitialTobState('QUIRKS-FIRE-2').enemies[0];
  const beast: E.TobActor = {
    ...proto, id: 'burning-beast', name: 'Dune Skitter', faction: 'beasts', isMerchant: false, aiRole: undefined, isFollower: false,
    x: ring[4] % w, y: Math.floor(ring[4] / w), hp: 4, maxHp: 4, burnTurns: 3, stunTurns: 5, provoked: true,
  };
  const hunt: E.TobQuest = {
    id: 'contract-fire', title: 'Hunt: 1 Dune Skitter', giver: 'Someone', description: '', kind: 'hunt', contract: true,
    homeX: 0, homeY: 0, quarry: 'Dune Skitter', targetCount: 1, progress: 0, rewardDrams: 10, rewardXp: 10, completed: false,
  };
  let s: E.TobGameState = { ...jungle, enemies: [beast], quests: [...jungle.quests, hunt] };
  s = E.performWait(s);
  check('a burning creature sets the undergrowth under it alight', (s.tiles[ring[4]].fireTurns ?? 0) > 0 || s.tiles[ring[4]].scorched === true);
  for (let i = 0; i < 6; i++) s = E.performWait(s);
  check('the fire kills it', !s.enemies.some((e) => e.id === 'burning-beast'));
  check('...and the kill counts toward the hunt', (s.quests.find((q) => q.id === 'contract-fire')?.progress ?? 0) === 1);
}

// ---- Batch 3: feuds ----
{
  check('every feud pairs factions already at war', FEUDS.every((f) => getBaselinePairwiseStanding(f.a, f.b) < 0));
  let found = 0, surface = 0, again = true;
  for (let x = 0; x < 40; x++)
    for (let d = 0; d < 7; d++) {
      const f = pickFeud('FEUD-ODDS', x, x % 5, d, () => true);
      if (f && d === 0) surface++;
      if (f && d > 0) found++;
      if (f?.id !== pickFeud('FEUD-ODDS', x, x % 5, d, () => true)?.id) again = false;
    }
  check('feuds are never on the surface', surface === 0);
  check('about one stratum in five holds one', found > 240 / FEUD_ODDS / 2 && found < (240 / FEUD_ODDS) * 2, `${found} of 240`);
  check('a place always has the same feud', again);
  check('a feud pays standing up to its cap, then nothing', getFeudAid(0) === FEUD_AID_REP && getFeudAid(FEUD_AID_CAP - 3) === 3 && getFeudAid(FEUD_AID_CAP) === 0);
}

/** The first stratum (of a few seeds' wild tiles) that holds a feud, entered by the stairs. */
function feudStratum(): E.TobGameState | null {
  for (const seed of ['F1', 'F2', 'F3']) {
    const s0 = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
    for (const t of s0.overworld.filter((o) => !o.settlementId && !o.landmarkId).filter((_, i) => i % 29 === 0).slice(0, 6)) {
      let s = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: t.x, owY: t.y } as E.TobGameState);
      for (let d = 1; d <= 3; d++) {
        const st = s.tiles.findIndex((c) => c.kind === 'stairs_down');
        if (st < 0) break;
        const { w } = E.getMapDims(s);
        s = E.performStairs({ ...s, player: { ...s.player, x: st % w, y: Math.floor(st / w) } }, 'down');
        if (s.enemies.some((e) => e.feud)) return s;
      }
    }
  }
  return null;
}

{
  const arrived = feudStratum();
  check('a feud is found within a few strata', arrived !== null);
  if (arrived) {
    const s0 = { ...arrived, player: { ...arrived.player, hp: 9999, maxHp: 9999 } };
    const band = s0.enemies.filter((e) => e.feud);
    const sides = [...new Set(band.map((e) => e.faction))];
    const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    check('two bands, two or more each, rivals of each other', sides.length === 2 && sides.every((f) => band.filter((e) => e.faction === f).length >= 2) &&
      band.every((e) => e.feud!.rival !== e.faction && sides.includes(e.feud!.rival as typeof sides[number])));
    check('...set well away from where the pilgrim arrives', band.every((e) => cheb(e, s0.player) > FEUD_WAKE_RANGE));
    check('...and their arrival is heard', s0.logs.some((l) => /fighting|breaking|laying|settling|war here|sentence|salvaging/.test(l.text)));
    const beast = { id: 'b', faction: 'beasts' as const, isPlayer: false, x: 0, y: 0, hp: 1 };
    check('the wild leaves a standoff be', !areActorsHostile(beast, band[0], s0.factionRep) && !areActorsHostile(band[0], beast, s0.factionRep));

    let waited = s0;
    for (let i = 0; i < 30; i++) waited = { ...E.performWait(waited), player: { ...waited.player, hp: 9999 } };
    const still = waited.enemies.filter((e) => e.feud);
    check('with the pilgrim far off, the standoff holds', still.length === band.length && still.every((e) => e.hp === e.maxHp && e.feud!.waiting));

    // Walk up (teleport) to the edge of hearing: the fight breaks and blood is drawn.
    const { w } = E.getMapDims(waited);
    const c = band[0];
    const near = waited.tiles.findIndex((cell, i) => cell.kind === 'floor' && !cell.liquid && cheb({ x: i % w, y: Math.floor(i / w) }, c) === 10 &&
      !waited.enemies.some((e) => e.x === i % w && e.y === Math.floor(i / w)));
    let fight: E.TobGameState = { ...waited, player: { ...waited.player, x: near % w, y: Math.floor(near / w) } };
    for (let i = 0; i < 30; i++) fight = { ...E.performWait(fight), player: { ...fight.player, hp: 9999 } };
    const after = fight.enemies.filter((e) => e.feud);
    check('the pilgrim near, the bands fall on each other', after.every((e) => !e.feud!.waiting) &&
      (after.length < band.length || after.some((e) => e.hp < e.maxHp)), `${band.length} -> ${after.length}`);

    // Taking a side: kill a member of one band while the other still stands.
    const victim = band.find((e) => e.faction === sides[1])!;
    const rival = sides[0];
    let side: E.TobGameState = {
      ...s0,
      enemies: s0.enemies.map((e) => (e.id === victim.id ? { ...e, hp: 1, baseDV: -20, baseAV: 0, x: s0.player.x + 1, y: s0.player.y } : e)),
    };
    const tiles = side.tiles.slice();
    tiles[side.player.y * w + side.player.x + 1] = { ...tiles[side.player.y * w + side.player.x + 1], kind: 'floor', liquid: null };
    side = { ...side, tiles };
    const before = side.factionRep[rival] ?? 0;
    for (let i = 0; i < 20 && side.enemies.some((e) => e.id === victim.id); i++) {
      side = E.performMoveOrAttack({ ...side, player: { ...side.player, hp: 9999 } }, 1, 0, true);
    }
    check('killing one side earns standing with the other', !side.enemies.some((e) => e.id === victim.id) && (side.factionRep[rival] ?? 0) - before === FEUD_AID_REP,
      `${before} -> ${side.factionRep[rival]}`);
    check('...and says so', side.logs.some((l) => /saw whose side you took/.test(l.text)));
    // With the rival band gone, there is no one left to see it.
    const noWitness: E.TobGameState = { ...side, enemies: side.enemies.filter((e) => e.faction !== rival) };
    const victim2 = noWitness.enemies.find((e) => e.feud && e.faction === sides[1]);
    if (victim2) {
      let lone: E.TobGameState = { ...noWitness, enemies: noWitness.enemies.map((e) => (e.id === victim2.id ? { ...e, hp: 1, baseDV: -20, x: side.player.x + 1, y: side.player.y } : e)) };
      const repBefore = lone.factionRep[rival] ?? 0;
      for (let i = 0; i < 20 && lone.enemies.some((e) => e.id === victim2.id); i++) {
        lone = E.performMoveOrAttack({ ...lone, player: { ...lone.player, hp: 9999 } }, 1, 0, true);
      }
      check('...but only while the other side still stands to see it', (lone.factionRep[rival] ?? 0) === repBefore);
    }
  }
}

// ---- Batch 4: water-ritual teaching ----
{
  const skills = Object.values(E.SKILL_DEFS);
  const schematics: TeachSchematic[] = E.ITEM_TEMPLATES.filter((t) => t.kind === 'weapon' || t.kind === 'armor').map((t) => ({
    name: t.name, kind: t.kind as 'weapon' | 'armor', slot: t.slot, weaponClass: t.weaponClass, isRanged: t.isRanged, tier: getBlueprintCost(t.valueDrams).tier,
  }));
  const zealot: Teacher = { id: 'z-1', faction: 'zealots' };
  const elder: Teacher = { id: 'mayor-1', faction: 'merchants', isElder: true };
  const beast: Teacher = { id: 'b-1', faction: 'beasts' };
  check('a teacher teaches their own kind\'s trees', getTeachTrees(zealot).includes('long_blade') && !getTeachTrees(zealot).includes('axe') && getTeachTrees(beast).join() === 'survival');
  check('elders also teach survival and tactics', ['survival', 'tactics'].every((t) => getTeachTrees(elder).includes(t as never)));
  check('beasts teach no schematics', getKnownSchematics('S', beast, schematics).length === 0);
  const zs = getKnownSchematics('S', zealot, schematics);
  check('a zealot knows two blades or helms, none of the finest', zs.length === 2 &&
    zs.every((x) => x.tier !== 'D' && (x.weaponClass === 'long_blade' || x.slot === 'head' || x.slot === 'face')), zs.map((x) => x.name).join(', '));
  check('...the same two every time, and another zealot knows others', getKnownSchematics('S', zealot, schematics).map((x) => x.name).join() === zs.map((x) => x.name).join() &&
    ['z-2', 'z-3', 'z-4'].some((id) => getKnownSchematics('S', { ...zealot, id }, schematics).map((x) => x.name).join() !== zs.map((x) => x.name).join()));
  const fresh = getCurriculum('S', zealot, skills, [], schematics, []);
  check('a curriculum starts at the root of each tree', fresh.filter((l) => l.kind === 'skill').every((l) => !E.SKILL_DEFS[l.id as E.SkillId].requires) && fresh.length <= 6,
    fresh.map((l) => l.name).join(', '));
  const deep = getCurriculum('S', zealot, skills, ['long_blade_stance', 'lb_discipline'], schematics, []);
  check('only a master teaches the third tier', !deep.some((l) => l.id === 'lb_master') &&
    getCurriculum('S', { ...zealot, isLegendary: true }, skills, ['long_blade_stance', 'lb_discipline'], schematics, []).some((l) => l.id === 'lb_master'));
  check('what is known is not taught again', !getCurriculum('S', zealot, skills, ['long_blade_stance'], schematics, [zs[0].name]).some((l) => l.id === 'long_blade_stance' || l.id === zs[0].name));
  check('lessons cost more the deeper they go', getSkillLessonPrice(1) < getSkillLessonPrice(2) && getSkillLessonPrice(2) < getSkillLessonPrice(3));

  // In the engine: a water-sib in town.
  const t0 = E.createInitialTobState('QUIRKS-TEACH', { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const sib = t0.enemies.find((e) => e.isMerchant && !e.isFollower)!;
  check('a stranger teaches nothing', E.getLessonsFrom(t0, sib).length === 0);
  const bonded: E.TobGameState = { ...t0, enemies: t0.enemies.map((e) => (e.id === sib.id ? { ...e, waterRitualDone: true } : e)), factionRep: { ...t0.factionRep, [sib.faction]: 300 } };
  const lessons = E.getLessonsFrom(bonded, bonded.enemies.find((e) => e.id === sib.id)!);
  check('a water-sib has lessons', lessons.length > 0, lessons.map((l) => `${l.name} ${l.price}`).join(', '));
  const sk = lessons.find((l) => l.kind === 'skill')!;
  const taught = E.performRitualLearnSkill(bonded, sib.id, sk.id as E.SkillId);
  check('a skill lesson teaches the skill and costs its price in standing', (taught.player.skills ?? []).includes(sk.id as E.SkillId) && taught.factionRep[sib.faction] === 300 - sk.price);
  const outside = (Object.keys(E.SKILL_DEFS) as E.SkillId[]).find((id) => !lessons.some((l) => l.id === id) && !E.SKILL_DEFS[id].requires && !(bonded.player.skills ?? []).includes(id))!;
  const refused = E.performRitualLearnSkill(bonded, sib.id, outside);
  check('...but nothing outside what they know', !(refused.player.skills ?? []).includes(outside) && refused.factionRep[sib.faction] === 300, outside);
  const bp = lessons.find((l) => l.kind === 'schematic');
  if (bp) {
    const made = E.performRitualLearnSchematic(bonded, sib.id, bp.id);
    check('a schematic lesson gives the blueprint', E.getLearnedBlueprints(made.player).some((b) => b.name === bp.id) && made.factionRep[sib.faction] === 300 - bp.price);
  }
  const poor: E.TobGameState = { ...bonded, factionRep: { ...bonded.factionRep, [sib.faction]: sk.price - 1 } };
  const tooPoor = E.performRitualLearnSkill(poor, sib.id, sk.id as E.SkillId);
  check('too little standing buys no lesson', !(tooPoor.player.skills ?? []).includes(sk.id as E.SkillId) && tooPoor.factionRep[sib.faction] === sk.price - 1);
}

// ---- Batch 4: arts ----
{
  // Every master is someone who lives in their town, whatever the seed.
  for (const seed of ['ARTS-1', 'ARTS-2', 'ARTS-3']) {
    const s0 = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
    const found = new Set<string>();
    for (const t of s0.overworld.filter((o) => o.biome === 'settlement')) {
      const s = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: t.x, owY: t.y } as E.TobGameState);
      for (const e of s.enemies) for (const o of E.getArtOffersFrom(s, e)) found.add(o.art.id);
    }
    check(`every art has its master in ${seed}`, ARTS.every((a) => found.has(a.id)), [...found].join(', '));
  }
  check('no one teaches an art outside their town', getArtsTaughtBy('salt_well', 'Elder Mehmed', false).length === 0 && getArtsTaughtBy(undefined, 'Elder Mehmed', false).length === 0);

  // The Dry Fast, start to finish.
  const s0 = E.createInitialTobState('ARTS-1', { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const oak = s0.overworld.find((o) => o.settlementId === 'oakhaven')!;
  let s = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: oak.x, owY: oak.y } as E.TobGameState);
  const elder = s.enemies.find((e) => e.name === 'Elder Mehmed')!;
  const { w } = E.getMapDims(s);
  const beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: elder.x + dx, y: elder.y + dy, dx: -dx, dy: -dy }))
    .find((p) => s.tiles[p.y * w + p.x].kind === 'floor' && !s.enemies.some((e) => e.x === p.x && e.y === p.y))!;
  s = { ...s, player: { ...s.player, x: beside.x, y: beside.y } };
  const offer = () => E.getArtOffersFrom(s, s.enemies.find((e) => e.id === elder.id)!).find((o) => o.art.id === 'dry_fast')!;
  check('a stranger is told to share water first', offer().status === 'ask' && offer().bar === 'Share water first');
  s = { ...s, enemies: s.enemies.map((e) => (e.id === elder.id ? { ...e, waterRitualDone: true } : e)) };
  check('a water-sib without the standing is turned away', offer().bar !== null && /Water Guild|Merchant|\+250/.test(offer().bar ?? ''), offer().bar ?? '');
  s = { ...s, factionRep: { ...s.factionRep, merchants: 400 } };
  check('with the standing, the master offers a trial', offer().status === 'ask' && offer().bar === null);
  s = E.performAskForTrial(s, elder.id, 'dry_fast');
  const trial = () => s.quests.find((q) => q.kind === 'trial' && q.artId === 'dry_fast');
  check('...which is set as a quest of three deeds', trial()?.targetCount === 3 && trial()?.progress === 0 && offer().status === 'trial');
  check('the journal says what to do', /three pieces of work/i.test(E.getQuestTask(s, trial()!)));
  // Work done for another town does not count; work for Oakhaven does.
  const done = (homeX: number, homeY: number, n: number): E.TobQuest => ({
    id: `c-${homeX}-${n}`, title: 'x', giver: 'y', description: '', kind: 'hunt', contract: true, homeX, homeY, targetCount: 1, progress: 1,
    rewardDrams: 0, rewardXp: 0, completed: true,
  });
  s = { ...s, quests: [...s.quests, done(oak.x + 7, oak.y, 1)] };
  s = E.performWait(s);
  check('work for another town does not count', trial()?.progress === 0);
  s = { ...s, quests: [...s.quests, done(oak.x, oak.y, 1), done(oak.x, oak.y, 2), done(oak.x, oak.y, 3)] };
  s = E.performWait(s);
  check('three for Oakhaven make the trial ready', trial()?.progress === 3 && E.isQuestReady(trial()!));
  s = E.performMoveOrAttack(s, beside.dx, beside.dy);
  check('reporting back closes the trial', trial()?.completed === true && offer().status === 'learn', `${trial()?.completed} ${offer().status}`);
  const before = s.factionRep.merchants;
  s = E.performLearnArt(s, elder.id, 'dry_fast');
  check('the master teaches the art for its price', (s.player.arts ?? []).includes('dry_fast') && s.factionRep.merchants === before - 100 && offer().status === 'known');
  check('...and it is not taught twice', E.performLearnArt(s, elder.id, 'dry_fast') === s);

  // Each rule does what it says.
  const plain = { ...s, player: { ...s.player, arts: [] as ArtId[], thirst: 0 } };
  const thirstOf = (st: E.TobGameState) => { let t = { ...st, player: { ...st.player, thirst: 0 } }; for (let i = 0; i < 40; i++) t = E.performWait(t); return t.player.thirst + t.player.waterDrams * 1000; };
  const tPlain = thirstOf(plain), tFast = thirstOf({ ...plain, player: { ...plain.player, arts: ['dry_fast'] } });
  check('The Dry Fast slows thirst', tFast < tPlain, `${tFast} < ${tPlain}`);
  const withArt = (a: ArtId) => ({ ...plain.player, arts: [a] });
  check('Brine Ward: +2 AV and +2 DV', E.getActorAV(withArt('brine_ward')) - E.getActorAV(plain.player) === 2 && E.getActorDV(withArt('brine_ward')) - E.getActorDV(plain.player) === 2);
  check('Salt-Road Stride: +15 move speed and never lost', E.getActorMoveSpeed(withArt('salt_road')) - E.getActorMoveSpeed(plain.player) === 15 &&
    E.getOverworldLostChance({ ...plain, player: withArt('salt_road') }, 'salt_dunes') === 0 && E.getOverworldLostChance(plain, 'salt_dunes') > 0);
  const w0 = E.getActorWeapons(plain.player)[0], w1 = E.getActorWeapons(withArt('rustless_hand'))[0];
  check('Rustless Hand: +1 hit and +1 PV in melee', w1.hitBonus - w0.hitBonus === 1 && w1.pv - w0.pv === 1, `${w0.hitBonus}/${w0.pv} -> ${w1.hitBonus}/${w1.pv}`);
  const bleeding = E.performWait({ ...plain, player: { ...withArt('stanching'), bleedTurns: 6, hp: 40 } });
  const bleedingPlain = E.performWait({ ...plain, player: { ...plain.player, bleedTurns: 6, hp: 40 } });
  check('Stanching Hands: a wound closes after one turn', bleeding.player.bleedTurns === 0 && bleedingPlain.player.bleedTurns > 0);
}

// ---------------------------------------------------------------------------------------------------------
// Batch 5: verb collisions. Stolen goods, acid, steam, water as manners, hosts.
// ---------------------------------------------------------------------------------------------------------
type Town = { s: E.TobGameState; w: number; at: (x: number, y: number) => number };
function townOf(settlement: string, seed = 'QUIRKS-B5'): Town {
  const s0 = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const t = s0.overworld.find((o) => o.settlementId === settlement)!;
  const s = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: t.x, owY: t.y } as E.TobGameState);
  const { w } = E.getMapDims(s);
  return { s, w, at: (x, y) => y * w + x };
}
/** Clears a 7x7 yard round the pilgrim and sends everyone else away, so nothing is witnessed by accident. */
function emptyYard(town: Town, keep: E.TobActor[] = []): E.TobGameState {
  const { s, w } = town;
  const { x: px, y: py } = s.player;
  const tiles = s.tiles.map((t, i) => {
    const x = i % w, y = Math.floor(i / w);
    return Math.abs(x - px) <= 3 && Math.abs(y - py) <= 3 ? { ...t, kind: 'floor', liquid: null, feature: undefined, container: undefined, fireTurns: 0, steamTurns: 0 } : t;
  }) as E.TileCell[];
  const enemies = s.enemies.map((e) => (keep.some((k) => k.id === e.id) ? e : { ...e, x: 1 + (e.x % 3), y: 1 + (e.y % 3) }));
  return E.performWait({ ...s, tiles, enemies, groundItems: [] });
}
const tpl = (re: RegExp) => E.ITEM_TEMPLATES.find((t) => re.test(t.name) && (t.kind === 'weapon' || t.kind === 'armor'))!;
const make = (s: E.TobGameState, re: RegExp) => E.createItemFromTemplate({ nextId: s.nextId }, tpl(re));
const acidPhial = (s: E.TobGameState, id: string) => ({ ...E.makeVesselItem({ nextId: 9000 }, 'glass_phial', 'acid', 4), id });

// The fence.
{
  const towns = ['oakhaven', 'spindle_bazaar', 'salt_well'].map((t) => townOf(t));
  const fences = towns.map((t) => E.getTownFence(t.s));
  check('every town has a fence, and it is nobody official', fences.every((f, i) => f && !f.npcService && !E.isTownElder(towns[i].s, f) && !/Warden/.test(f.name) && f.faction === 'merchants'),
    fences.map((f) => f?.name).join(', '));
  const t = towns[0];
  const rng = t.s.rngState, id = t.s.nextId;
  check('...the same one each time, asked without a roll', E.getTownFence(t.s)?.id === fences[0]!.id && t.s.rngState === rng && t.s.nextId === id);
  const wildTile = t.s.overworld.find((o) => o.biome !== 'settlement' && !o.landmarkId)!;
  const wild = E.performEnterZone({ ...t.s, viewMode: 'overworld', owX: wildTile.x, owY: wildTile.y } as E.TobGameState);
  check('...and none in the wild', E.getTownFence(wild) === null);
}

// Owned stores: forced open, taken from, put back; burned; melted.
{
  const town = townOf('oakhaven');
  let s = emptyYard(town);
  const { x: px, y: py } = s.player;
  const box = town.at(px + 1, py);
  const dagger = make(s, /Iron|Bronze|Steel/);
  const burnsTpl = E.ITEM_TEMPLATES.find((t) => t.kind === 'armor' && !survivesFire({ name: t.name }) && !survivesAcid({ name: t.name }))!;
  const coat = E.createItemFromTemplate({ nextId: s.nextId + 50 }, burnsTpl);
  const owner = { faction: 'merchants' as E.FactionId, label: 'Oakhaven', npcId: 'nobody' };
  const withBox = (st: E.TobGameState, loot: E.TobItem[], extra: Partial<E.TileCell> = {}) => {
    const tiles = st.tiles.slice();
    tiles[box] = { ...tiles[box], kind: 'floor', feature: 'chest', container: { loot, owner }, ...extra } as E.TileCell;
    return { ...st, tiles };
  };
  s = withBox(s, [dagger, coat]);
  s = E.performMoveOrAttack(s, 1, 0);
  s = E.performMoveOrAttack(s, 1, 0);
  check('breaking into a guarded store marks it forced', s.tiles[box].container?.forced === true && s.tiles[box].container?.opened === true);
  s = E.performTakeFromContainer(s, dagger.id);
  const taken = s.player.inventory.find((it) => it.id === dagger.id);
  check('...and what comes out of it is stolen', taken?.stolenFrom === 'merchants');
  s = E.performStoreInContainer(s, dagger.id);
  check('putting it back in its owners\' store makes it theirs again', !s.tiles[box].container?.loot.find((it) => it.id === dagger.id)?.stolenFrom);

  // Arson: a guarded chest burns; metal comes through, still the town's, and lifting it is theft.
  let b = withBox(emptyYard(town), [dagger, coat], { fireTurns: 1 });
  for (let i = 0; i < 3 && b.tiles[box].container; i++) b = E.performWait(b);
  const ash = b.groundItems.filter((it) => it.x === px + 1 && it.y === py);
  check('a burned store spills its metal, still owned by the town', ash.some((it) => it.id === dagger.id && it.ownerFaction === 'merchants') && !ash.some((it) => it.id === coat.id),
    ash.map((it) => `${it.name}:${it.ownerFaction}`).join(', '));
  b = E.performMoveOrAttack(b, 1, 0);
  b = E.performPickup(b);
  check('...so lifting it from the ashes is still theft', b.player.inventory.find((it) => it.id === dagger.id)?.stolenFrom === 'merchants');

  // Acid: the same store melted.
  let a = withBox(emptyYard(town), [dagger, coat, make(s, /Glass|Crysteel/)]);
  a = { ...a, player: { ...a.player, inventory: [...a.player.inventory, acidPhial(a, 'acid-a')] } };
  a = E.performPourLiquid(a, 'acid', px + 1, py, 'acid-a');
  const slag = a.groundItems.filter((it) => it.x === px + 1 && it.y === py);
  check('acid eats a store away and spills only what acid cannot eat', !a.tiles[box].container && slag.length === 1 && /Glass|Crysteel/.test(slag[0].name) && slag[0].ownerFaction === 'merchants',
    slag.map((it) => it.name).join(', '));
  const quest = { ...coat, id: 'q-coat', questId: 'q1' };
  let qa = withBox(emptyYard(town), [quest]);
  qa = { ...qa, player: { ...qa.player, inventory: [...qa.player.inventory, acidPhial(qa, 'acid-q')] } };
  qa = E.performPourLiquid(qa, 'acid', px + 1, py, 'acid-q');
  check('...and never a quest\'s goods', qa.groundItems.some((it) => it.id === 'q-coat'));

  // Stolen goods: their owners will not buy them; the fence will, and keeps no record.
  const fence = E.getTownFence(town.s)!;
  const merchant = town.s.enemies.find((e) => e.isMerchant && e.faction === 'merchants' && e.id !== fence.id)!;
  const stolen = { ...dagger, id: 'hot-1', stolenFrom: 'merchants' as E.FactionId };
  let f = { ...town.s, player: { ...town.s.player, inventory: [...town.s.player.inventory, stolen] } };
  const q = E.quoteBarterTrade(f, merchant, [], ['hot-1']);
  check('a Guild merchant will not buy the Guild\'s own goods', q.sells.length === 0);
  check('...not even the fence, at their stall', E.quoteBarterTrade(f, fence, [], ['hot-1']).sells.length === 0);
  const offer = E.getStolenGoodsOffer(f, fence);
  check('the fence offers half its worth', offer?.items.length === 1 && offer.drams === getFencePrice(stolen.valueDrams), `${offer?.drams}`);
  check('...and nobody else does', E.getStolenGoodsOffer(f, merchant) === null);
  const crimes = JSON.stringify(f.player.crimes ?? null), rep = f.factionRep.merchants, drams = f.player.waterDrams;
  f = E.performFenceStolenGoods(f, fence.id);
  check('fencing pays, clears the goods, and leaves no record', !f.player.inventory.some((it) => it.id === 'hot-1') && f.player.waterDrams === drams + offer!.drams &&
    f.factionRep.merchants === rep && JSON.stringify(f.player.crimes ?? null) === crimes);

  // Breaking up stolen goods: out of sight it is only a waste; in sight it is theft again.
  let alone = emptyYard(town);
  alone = { ...alone, player: { ...alone.player, inventory: [...alone.player.inventory, stolen] } };
  const repAlone = alone.factionRep.merchants;
  alone = E.performDisassembleItem(alone, 'hot-1');
  check('scrapping stolen goods unseen is allowed', !alone.player.inventory.some((it) => it.id === 'hot-1') && alone.factionRep.merchants === repAlone);
  const watcher = town.s.enemies.find((e) => e.faction === 'merchants' && !/Warden/.test(e.name) && e.id !== fence.id && !E.isTownElder(town.s, e))!;
  let seen = emptyYard(town, [watcher]);
  seen = { ...seen, enemies: seen.enemies.map((e) => (e.id === watcher.id ? { ...e, x: px - 2, y: py } : e)),
    player: { ...seen.player, inventory: [...seen.player.inventory, stolen] } };
  const repSeen = seen.factionRep.merchants;
  seen = E.performDisassembleItem(seen, 'hot-1');
  check('scrapping it in front of its owners warns first', seen.player.inventory.some((it) => it.id === 'hot-1') && seen.factionRep.merchants === repSeen);
  seen = E.performDisassembleItem(seen, 'hot-1');
  check('...then it is theft', !seen.player.inventory.some((it) => it.id === 'hot-1') && seen.factionRep.merchants < repSeen &&
    Boolean(seen.enemies.find((e) => e.id === watcher.id)?.provoked));
  check('Scrap Junk leaves stolen goods alone', E.performScrapAllJunk({ ...town.s, player: { ...town.s.player, inventory: [stolen] } }).player.inventory.length === 1);
}

// Acid on doors, walls and vault doors; never on the world's edge.
{
  const town = townOf('oakhaven');
  const base = emptyYard(town);
  const { x: px, y: py } = base.player;
  const pourUntil = (kind: E.TileCell['kind'], extra: Partial<E.TileCell> = {}) => {
    let st = base;
    const tiles = st.tiles.slice();
    tiles[town.at(px + 1, py)] = { ...tiles[town.at(px + 1, py)], kind, liquid: null, ...extra } as E.TileCell;
    st = { ...st, tiles };
    let pours = 0;
    while (st.tiles[town.at(px + 1, py)].kind === kind && pours < 10) {
      st = { ...st, player: { ...st.player, inventory: [...st.player.inventory, acidPhial(st, `acid-${pours}`)] } };
      st = E.performPourLiquid(st, 'acid', px + 1, py, `acid-${pours}`);
      pours++;
    }
    return { pours, after: st.tiles[town.at(px + 1, py)].kind };
  };
  const door = pourUntil('door');
  check('acid eats a door at once', door.pours === 1 && door.after === 'rubble');
  const vault = pourUntil('vault_door', { material: 'chrome' });
  check('acid opens a vault door in a few pours, no pickaxe', vault.after === 'rubble' && vault.pours === Math.ceil(28 / ACID_WALL_DAMAGE.vault), `${vault.pours}`);
  const stone = pourUntil('wall', { material: 'stone' });
  check('...and a stone wall', stone.after === 'rubble' && stone.pours === 2, `${stone.pours}`);
  const chrome = pourUntil('wall', { material: 'chrome' });
  check('...and, slowly, a chrome bulkhead', chrome.after === 'rubble' && chrome.pours === Math.ceil(48 / ACID_WALL_DAMAGE.chrome), `${chrome.pours}`);
  const edgeTiles = base.tiles.slice();
  edgeTiles[town.at(0, 5)] = { ...edgeTiles[town.at(0, 5)], kind: 'wall', material: 'stone', liquid: null } as E.TileCell;
  edgeTiles[town.at(1, 5)] = { ...edgeTiles[town.at(1, 5)], kind: 'floor', liquid: null } as E.TileCell;
  const edge = { ...base, tiles: edgeTiles, player: { ...base.player, x: 1, y: 5, inventory: [...base.player.inventory, acidPhial(base, 'acid-e')] } };
  const edged = E.performPourLiquid(edge, 'acid', 0, 5, 'acid-e');
  check('the world\'s edge does not dissolve, and costs nothing', edged.tiles[town.at(0, 5)].kind === edge.tiles[town.at(0, 5)].kind &&
    edged.player.inventory.some((it) => it.id === 'acid-e' && (it.liquidDrams ?? 0) === 4) && edged.turn === edge.turn);
  // Through the breach: the vault behind it is reachable on foot.
  const sealed = (() => {
    const tiles = base.tiles.slice();
    for (let dy = -2; dy <= 2; dy++) for (let dx = 2; dx <= 6; dx++) {
      const edgeTile = Math.abs(dy) === 2 || dx === 2 || dx === 6;
      tiles[town.at(px + dx, py + dy)] = { ...tiles[town.at(px + dx, py + dy)], kind: edgeTile ? 'wall' : 'floor', material: 'chrome', liquid: null } as E.TileCell;
    }
    tiles[town.at(px + 2, py)] = { ...tiles[town.at(px + 2, py)], kind: 'vault_door', material: 'chrome' } as E.TileCell;
    return { ...base, player: { ...base.player, x: px + 1 }, tiles };
  })();
  let dig = sealed;
  for (let i = 0; i < 5 && dig.tiles[town.at(px + 2, py)].kind === 'vault_door'; i++) {
    dig = { ...dig, player: { ...dig.player, inventory: [...dig.player.inventory, acidPhial(dig, `acid-v${i}`)] } };
    dig = E.performPourLiquid(dig, 'acid', px + 2, py, `acid-v${i}`);
  }
  for (let i = 0; i < 6; i++) dig = E.performWait(dig);
  const path = E.getClickWalkPath(dig, px + 4, py);
  check('a vault opened with acid can be walked into', dig.tiles[town.at(px + 2, py)].kind === 'rubble' && Array.isArray(path) && path.length > 0, `${path?.length}`);
}

// Steam: water on fire hides what lies behind it, then clears.
{
  const town = townOf('oakhaven');
  let s = emptyYard(town);
  const { x: px, y: py } = s.player;
  const tiles = s.tiles.slice();
  tiles[town.at(px + 1, py)] = { ...tiles[town.at(px + 1, py)], fireTurns: 6 };
  s = { ...s, tiles, player: { ...s.player, waterDrams: 40 } };
  const behind = town.at(px + 3, py);
  check('before: the ground past the fire is in sight', E.performWait(s).visible[behind] === 1);
  s = E.performPourLiquid(s, 'water', px + 1, py);
  check('water on fire puts it out in a cloud of steam', (s.tiles[town.at(px + 1, py)].fireTurns ?? 0) === 0 && (s.tiles[town.at(px + 1, py)].steamTurns ?? 0) > 0 &&
    E.isSightBlocked(s.tiles[town.at(px + 2, py)]));
  check('...that hides what lies behind it', s.visible[behind] !== 1);
  for (let i = 0; i < STEAM_TURNS; i++) s = E.performWait(s);
  check('...and clears in a few turns', (s.tiles[town.at(px + 1, py)].steamTurns ?? 0) === 0 && s.visible[behind] === 1);

  // A burning creature doused: the steam rises where it stood.
  const { s: y0, foe } = yard();
  const fx = y0.player.x + 1, fy = y0.player.y;
  let y1 = { ...y0, enemies: y0.enemies.filter((e) => e.id === foe).map((e) => ({ ...e, x: fx, y: fy, burnTurns: 4 })), player: { ...y0.player, waterDrams: 40 } };
  y1 = E.performPourLiquid(y1, 'water', fx, fy);
  const { w } = E.getMapDims(y1);
  check('dousing a burning creature raises steam too', (y1.enemies[0]?.burnTurns ?? 0) === 0 && (y1.tiles[fy * w + fx].steamTurns ?? 0) > 0);
}

// Water as manners: a dram calms a beast; a splash insults a person.
{
  const { s: y0, foe } = yard();
  const { x: px, y: py } = y0.player;
  const beast = { ...y0.enemies.find((e) => e.id === foe)!, x: px + 1, y: py, provoked: false, aiState: 'hunting' as const };
  let s: E.TobGameState = { ...y0, enemies: [beast as E.TobActor], player: { ...y0.player, waterDrams: 40 } };
  check('the beast starts hostile', E.isHostileToPlayer(s, s.enemies[0]));
  const brackish = E.performPourLiquid({ ...s, player: { ...s.player, inventory: [...s.player.inventory, { ...E.makeVesselItem({ nextId: 9100 }, 'waterskin', 'brackish_water', 8), id: 'br' }] } }, 'brackish_water', px + 1, py, 'br');
  check('brackish water does not calm it', !brackish.enemies[0]?.calmTurns);
  s = E.performPourLiquid(s, 'water', px + 1, py);
  check('fresh water poured for it calms it', s.enemies[0].calmTurns !== undefined && s.enemies[0].calmTurns >= WATER_CALM_TURNS - 2 && !E.isHostileToPlayer(s, s.enemies[0]));
  const hp = s.player.hp;
  s = waitTurns(s, 6);
  check('...and it leaves you be', s.player.hp >= hp && s.enemies[0].hp > 0);
  const beastRep = s.factionRep.beasts;
  const bx = s.enemies[0].x - s.player.x, by = s.enemies[0].y - s.player.y;
  check('...and it stays within reach to test', Math.max(Math.abs(bx), Math.abs(by)) === 1, `${bx},${by}`);
  s = E.performMoveOrAttack(s, bx, by, true);
  check('strike it and it remembers, at no cost in standing', E.isHostileToPlayer(s, s.enemies[0]) && !s.enemies[0].calmTurns && s.factionRep.beasts === beastRep);

  const town = townOf('oakhaven');
  const person = town.s.enemies.find((e) => e.faction === 'merchants' && !/Warden/.test(e.name) && !E.isTownElder(town.s, e))!;
  let t = emptyYard(town, [person]);
  const { x: tx, y: ty } = t.player;
  const skin = { ...E.makeVesselItem({ nextId: 9200 }, 'waterskin', 'water', 8), id: 'skin' };
  t = { ...t, enemies: t.enemies.map((e) => (e.id === person.id ? { ...e, x: tx + 2, y: ty } : e)), player: { ...t.player, inventory: [...t.player.inventory, skin] } };
  const rep = t.factionRep.merchants;
  const burning = E.performSplashLiquid({ ...t, enemies: t.enemies.map((e) => (e.id === person.id ? { ...e, burnTurns: 3 } : e)) }, 'skin', tx + 2, ty);
  check('water thrown on a burning townsman is a rescue', burning.factionRep.merchants === rep && !burning.enemies.find((e) => e.id === person.id)?.provoked);
  t = E.performSplashLiquid(t, 'skin', tx + 2, ty);
  check('water thrown in a dry face is an insult', t.factionRep.merchants === rep - WATER_INSULT_REP && Boolean(t.enemies.find((e) => e.id === person.id)?.provoked));
}

// A host is judged as itself, and its own kind trade with it as kin.
{
  const town = townOf('oakhaven');
  // Stallholders cannot be dominated; a town's warden can.
  const hostNpc = town.s.enemies.find((e) => /Warden/.test(e.name) && !e.isMerchant)!;
  const witness = town.s.enemies.find((e) => e.faction === 'merchants' && !e.npcService && !/Warden/.test(e.name) && !E.isTownElder(town.s, e))!;
  const merchant = town.s.enemies.find((e) => e.isMerchant && e.faction === 'merchants' && e.id !== hostNpc.id && e.id !== witness.id && !E.isTownElder(town.s, e))!;
  let s = emptyYard(town, [hostNpc, witness, merchant]);
  const { x: px, y: py } = s.player;
  s = {
    ...s,
    enemies: s.enemies.map((e) =>
      e.id === hostNpc.id ? { ...e, x: px + 2, y: py } : e.id === witness.id ? { ...e, x: px + 2, y: py + 2 } : e.id === merchant.id ? { ...e, x: 1, y: 1 } : e
    ),
    player: {
      ...s.player,
      mutations: [...s.player.mutations, 'domination'],
      mutationRanks: { ...(s.player.mutationRanks ?? {}), domination: 10 },
      abilities: [...s.player.abilities, { id: 'domination', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
    },
  };
  let d = s;
  for (let k = 0; k < 40 && !d.domination; k++) d = E.performUseAbility({ ...s, rngState: s.rngState + k * 7919 }, 'domination', px + 2, py);
  check('the pilgrim can take a town warden as host', Boolean(d.domination) && d.player.id === hostNpc.id);
  // In the host: steal from the town, under the witness's eyes.
  const pilgrimRep = d.factionRep.merchants, pilgrimCrimes = E.getCrimeRecord(d).thefts;
  const hx = d.player.x, hy = d.player.y;
  const loot = { ...make(d, /Iron|Bronze|Steel/), id: 'town-loot', x: hx, y: hy, ownerFaction: 'merchants' as E.FactionId, ownerLabel: 'Oakhaven' };
  d = { ...d, groundItems: [loot] };
  d = E.performPickup(d);
  d = E.performPickup(d);
  const w = d.enemies.find((e) => e.id === witness.id)!;
  check('a theft done in a host is blamed on the host', d.player.inventory.some((it) => it.id === 'town-loot') && Boolean(w.provoked) && w.blamesHost === hostNpc.id &&
    d.factionRep.merchants === pilgrimRep && E.getCrimeRecord(d).thefts === pilgrimCrimes);
  // A pilgrim the Guild has turned away still trades in a warden's body.
  const hated = { ...d, factionRep: { ...d.factionRep, merchants: -150 } };
  const mHated = hated.enemies.find((e) => e.id === merchant.id)!;
  const asSelf = { ...s, factionRep: { ...s.factionRep, merchants: -150 } };
  check('a host\'s own kind trade with it as kin, whatever they think of the pilgrim',
    E.canTradeWith(hated, mHated) && E.getTradeTerms(hated, mHated).repNudge > 0 && !E.canTradeWith(asSelf, asSelf.enemies.find((e) => e.id === merchant.id)!),
    `${E.getTradeTerms(hated, mHated).repNudge}`);
  const m = d.enemies.find((e) => e.id === merchant.id)!;
  const beside = E.performMoveOrAttack({ ...d, enemies: d.enemies.map((e) => (e.id === merchant.id ? { ...e, x: hx + 1, y: hy } : e)) }, 1, 0);
  check('bumping a merchant of its kind opens talk, not a shuffle', beside.activeTalkNpcId === m.id && beside.player.x === hx);
  const home = E.performReleaseDomination(d);
  const w2 = home.enemies.find((e) => e.id === witness.id)!;
  check('going home, the pilgrim leaves the blame with the host', !home.domination && !w2.provoked && !w2.blamesHost && home.factionRep.merchants === pilgrimRep);
  check('...and the host keeps what it carried', home.enemies.find((e) => e.id === hostNpc.id)?.inventory.some((it) => it.id === 'town-loot') === true);
}

// Rustless Hand, against every way rust is dealt.
{
  const { s: y0, foe } = yard('Caustic Ooze');
  const metal = (s: E.TobGameState) => s.player.bodyParts.filter((bp) => bp.equipped && isRustProneName(bp.equipped.name));
  const rustedCount = (s: E.TobGameState) => s.player.bodyParts.filter((bp) => bp.equipped?.rusted).length + s.player.inventory.filter((it) => it.rusted).length;
  function isRustProneName(n: string) { return /iron|steel|bronze|copper|tin|lead|brass/i.test(n); }
  const armour = make(y0, /Iron|Steel|Bronze/);
  const dressed = (art: boolean): E.TobGameState => ({
    ...y0,
    player: {
      ...y0.player,
      arts: art ? ['rustless_hand'] : [],
      hp: 900, maxHp: 900,
      bodyParts: y0.player.bodyParts.map((bp) => (bp.slot === 'body' || bp.slot === 'feet' || bp.slot === 'hand' ? { ...bp, equipped: { ...armour, id: `arm-${bp.id}` } } : bp)),
    },
  });
  const sources: Array<[string, (s: E.TobGameState) => E.TobGameState]> = [
    ['an acid pool', (s) => {
      const { w } = E.getMapDims(s);
      const tiles = s.tiles.slice();
      tiles[s.player.y * w + s.player.x] = { ...tiles[s.player.y * w + s.player.x], liquid: { kind: 'acid', drams: 8 } };
      return waitTurns({ ...s, tiles, enemies: [] }, 12);
    }],
    ['acid splashed on you', (s) => {
      let t = { ...s, enemies: [] as E.TobActor[] };
      for (let i = 0; i < 12; i++) {
        t = { ...t, player: { ...t.player, hp: 900, inventory: [...t.player.inventory, acidPhial(t, `ac${i}`)] } };
        t = E.performPourLiquid(t, 'acid', t.player.x, t.player.y, `ac${i}`);
      }
      return t;
    }],
    ['a corrosive creature', (s) => {
      let t = { ...s, enemies: s.enemies.filter((e) => e.id === foe).map((e) => ({ ...e, x: s.player.x + 1, y: s.player.y, hp: 900, maxHp: 900 })) };
      for (let i = 0; i < 25; i++) t = E.performMoveOrAttack({ ...t, player: { ...t.player, hp: 900 } }, 1, 0);
      return t;
    }],
  ];
  for (const [name, run] of sources) {
    const without = run(dressed(false));
    const withArt = run(dressed(true));
    check(`Rustless Hand: no rust from ${name}`, rustedCount(withArt) === 0 && (rustedCount(without) > 0 || metal(without).length === 0), `${rustedCount(without)} without the art`);
  }
}

console.log(`\nQuirks: ${passed} checks passed`);
