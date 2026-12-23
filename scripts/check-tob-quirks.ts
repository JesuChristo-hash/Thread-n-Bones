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

console.log(`\nQuirks: ${passed} checks passed`);
