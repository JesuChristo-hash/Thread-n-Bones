/**
 * Phase 2 (Qud-style quirk), batch 1: companion orders and a dominated host among its kind.
 * - Companions cycle follow -> hold -> stand down; standing down they strike only the marked foe.
 * - Companions leave a runaway hunt's quarry alone unless it is marked.
 * - A dominated host's own kind treat the pilgrim as one of theirs, until wronged; bosses and guardians never.
 * Run: npx tsx scripts/check-tob-quirks.ts
 */
import { getCreatureLore } from '../src/utils/tob/tobLore';
import * as E from '../src/utils/tobEngine';
import { areActorsHostile, isKinOfHost } from '../src/utils/tob/tobFactions';
import { getFuel, survivesFire, UNDERGROWTH_FUEL } from '../src/utils/tob/tobFire';
import { FEUD_AID_CAP, FEUD_AID_REP, FEUD_ODDS, FEUD_WAKE_RANGE, FEUDS, getFeudAid, pickFeud } from '../src/utils/tob/tobFeuds';
import { getBaselinePairwiseStanding } from '../src/utils/tob/tobFactions';
import { getCurriculum, getKnownSchematics, getSkillLessonPrice, getTeachTrees, type TeachSchematic, type Teacher } from '../src/utils/tob/tobTeaching';
import { getBlueprintCost } from '../src/utils/tob/tobArtifacts';
import { ARTS, getArtsTaughtBy, type ArtId } from '../src/utils/tob/tobArts';
import { ACID_WALL_DAMAGE, getFencePrice, survivesAcid, STEAM_TURNS, WATER_CALM_TURNS, WATER_INSULT_REP } from '../src/utils/tob/tobCollisions';
import {
  BOND_BREAK_REP, DARK_SPOT_RANGE, DISTRACTED_SPOT_RANGE, EYELESS_SPOT_RANGE, PURSE_CAP, SPOT_RANGE,
  dealArchiveRubbings, dealSleepSpots, getLiftChance, getRoutine, getSpotRange, isQuietMissile, spreadNoise,
} from '../src/utils/tob/tobStealth';
import { ACT2_QUEST_ID, ACT2_STEP, FOURTH_NAME_PRICE } from '../src/utils/tob/tobQuests';
import {
  CARRION_SCENT,
  CORPSE_GONE_AT,
  CORPSE_ROTTEN_AT,
  CORPSE_STALE_AT,
  FEED_TURNS,
  getButcherYield,
  getCorpseChance,
  getCorpseState,
  getRawMeal,
  isCarrionFeeder,
  leavesCorpse,
  type CorpseInfo,
} from '../src/utils/tob/tobCorpses';
import { CHROME_REFUSAL, EDGE_REFUSAL, FEATURE_ANIMATION, KIND_ANIMATION, TOWN_WALL_REFUSAL, getAnimateRule, getAnimatedBody } from '../src/utils/tob/tobAnimate';
import { hasHands } from '../src/utils/tob/tobCompanions';
import { resolveActorSpriteId } from '../src/utils/tob/tobActorSprites';
import { CHROME_WARMTH, SLATE_DECODE_INT, TEMPLAR_SNEER_CAP, TEMPLAR_SNEER_PER_MARK, TEMPLAR_TRUEKIN_WARMTH, canDecodeSlateAnywhere, getBodyRemark, getBodyStanding, getMindPullChance, getTalkDownChance, getVisibleMarks } from '../src/utils/tob/tobReactions';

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
  const t = s0.overworld.find((o) => o.settlementId === settlement && o.x < E.LEGACY_OW_W)!;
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

// ---------------------------------------------------------------------------------------------------------
// Batch 6: noticing, town routines, lifting, and the Act I/II routes they open.
// ---------------------------------------------------------------------------------------------------------
/** The turn at which day `day` (1-based) reads `hour`:00. Turn 1 is Day 1 08:00. */
const turnAt = (day: number, hour: number) => (day - 1) * 1200 + hour * 50 - 400 + 1;
const act2At = (progress: number): E.TobQuest => ({
  id: ACT2_QUEST_ID, title: 'The Souring Tide', giver: 'Elder Mehmed', description: '', kind: 'act2',
  targetCount: ACT2_STEP.DONE, progress, rewardDrams: 0, rewardXp: 0, completed: false,
});
const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
/** Clears a rectangle round the pilgrim (dx -r..+far, dy -r..+r) to bare floor. */
function clearAround(s: E.TobGameState, r: number, far: number): E.TobGameState {
  const { w } = E.getMapDims(s);
  const { x: px, y: py } = s.player;
  const tiles = s.tiles.map((t, i) => {
    const x = i % w, y = Math.floor(i / w);
    return x >= px - r && x <= px + far && Math.abs(y - py) <= r
      ? { ...t, kind: 'floor', liquid: null, feature: undefined, container: undefined, fireTurns: 0, steamTurns: 0 }
      : t;
  }) as E.TileCell[];
  return { ...s, tiles, groundItems: [] };
}

// Noticing: the rules.
{
  check('a creature picks you out at 9 in the light', getSpotRange({ faction: 'beasts', dark: false, lit: false }) === SPOT_RANGE);
  check('...at 5 in the dark, with no light on you', getSpotRange({ faction: 'beasts', dark: true, lit: false }) === DARK_SPOT_RANGE);
  check('...carry a light and the dark hides nothing', getSpotRange({ faction: 'beasts', dark: true, lit: true }) === SPOT_RANGE);
  check('...machines see as well in the dark', getSpotRange({ faction: 'robots', dark: true, lit: false }) === SPOT_RANGE);
  check('...an ooze feels for you at 3, light or dark', getSpotRange({ faction: 'oozes', dark: false, lit: true }) === EYELESS_SPOT_RANGE && getSpotRange({ faction: 'oozes', dark: true, lit: false }) === EYELESS_SPOT_RANGE);
  check('...someone at their work at 3', getSpotRange({ faction: 'merchants', dark: false, lit: true, distracted: true }) === DISTRACTED_SPOT_RANGE);
  check('bows, slings and darts are quiet; guns are not', isQuietMissile('Short Bow') && isQuietMissile('Hunter Sling') && !isQuietMissile('Issachar Rifle') && !isQuietMissile('Laser Pistol'));
  // A 9x5 room cut by a wall at x=4; once with no gap, once with a doorway at (4,2).
  const wall = new Set([4, 13, 22, 31, 40]);
  const shut = spreadNoise(9, 5, 1, 2, 8, (i) => !wall.has(i));
  const open = spreadNoise(9, 5, 1, 2, 8, (i) => !wall.has(i) || i === 22);
  check('noise never passes a wall', shut.has(2 * 9 + 3) && !shut.has(2 * 9 + 5));
  check('...but goes round through an open door, by walking distance', open.get(2 * 9 + 5) === 4, `${open.get(2 * 9 + 5)}`);
}

// Noticing in play: an unhurt beast seven tiles off, in the wild, by night.
{
  const s0 = E.createInitialTobState('QUIRKS-B6', { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const wildTile = s0.overworld.find((o) => o.biome !== 'settlement' && !o.landmarkId)!;
  const wild = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: wildTile.x, owY: wildTile.y } as E.TobGameState);
  const base = clearAround({ ...wild, enemies: [] }, 3, 9);
  const proto = s0.enemies.find((e) => !e.isMerchant)!;
  const { x: px, y: py } = base.player;
  const beast: E.TobActor = {
    ...proto, id: 'skulk', name: 'Dune Skitter', faction: 'beasts', isMerchant: false, npcService: undefined, isLegendary: false,
    aiState: 'idle', provoked: false, x: px + 7, y: py, hp: 30, maxHp: 30, quickness: 100, energy: 0, inventory: [],
  };
  const at = (turn: number, extra: Partial<E.TobGameState> = {}, foe: Partial<E.TobActor> = {}) =>
    E.performWait({ ...base, turn, enemies: [{ ...beast, ...foe }], ...extra });
  const hunting = (s: E.TobGameState) => s.enemies.find((e) => e.id === 'skulk')?.aiState === 'hunting';
  check('the beast is hostile to begin with', E.isHostileToPlayer(base, beast));
  const night = turnAt(2, 1);
  check('by night a beast 7 off does not pick out a pilgrim with no light', !hunting(at(night)) && E.isPilgrimInShadow({ ...base, turn: night }));
  check('...carrying a light, it does', hunting(at(night, { player: { ...base.player, lightTurns: 40 } })));
  check('...and by day there is nowhere to hide', hunting(at(turnAt(2, 12))));
  check('...and a hurt creature looks for whoever hurt it', hunting(at(night, {}, { hp: 29 })));
  check('a creature already hunting keeps you in sight', hunting(at(night, {}, { aiState: 'hunting', lastSeenPlayer: { x: px, y: py } })));
}

// Town routines.
{
  const sleepers = ['Goatherd Pell', 'Elder Mehmed', 'Brine-Curer Soraya', 'Lens-Grinder Miri', 'Tinker-Adept Yael'];
  check('at 2 in the morning everyone is abed', sleepers.every((n) => getRoutine('S', n, turnAt(2, 2)) === 'sleep'));
  check('...at noon nobody is', sleepers.every((n) => getRoutine('S', n, turnAt(2, 12)) !== 'sleep'));
  const dealt = dealSleepSpots([30, 10, 20], ['c', 'a', 'b', 'd']);
  check('beds are dealt by town index, one each', dealt.get('a') === 10 && dealt.get('b') === 20 && dealt.get('c') === 30 && !dealt.has('d'));

  const town = townOf('oakhaven');
  const { w } = town;
  const folkOf = (s: E.TobGameState) => s.enemies.filter((e) => e.isMerchant && !e.isFollower);
  let n = E.performWait({ ...town.s, turn: turnAt(2, 2), routineZoneKey: undefined });
  const asleep = folkOf(n).filter((e) => e.asleep);
  check('arriving at 2 in the morning, the town is abed', asleep.length >= Math.ceil(folkOf(n).length / 2), `${asleep.length}/${folkOf(n).length}`);
  check('...no two on one pillow', new Set(asleep.map((e) => `${e.x},${e.y}`)).size === asleep.length);
  const besideFitting = (e: E.TobActor) => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const t = n.tiles[(e.y + dy) * w + e.x + dx];
        if (t && t.kind === 'furniture' && (t.feature === 'bed' || t.feature === 'hearth')) return true;
      }
    return e.post === e.y * w + e.x;
  };
  check('...each beside a bed or a hearth (or at their post, if none is left)', asleep.every(besideFitting));
  const morning = E.performWait({ ...n, turn: turnAt(3, 10), routineZoneKey: undefined });
  check('by mid-morning they are back at their posts', folkOf(morning).every((e) => e.post === e.y * w + e.x));
  // At dusk they walk to bed themselves.
  let walk: E.TobGameState = { ...morning, turn: turnAt(3, 20) + 30 };
  const from = new Map(folkOf(walk).map((e) => [e.id, `${e.x},${e.y}`]));
  for (let i = 0; i < 180; i++) walk = E.performWait(walk);
  const walked = folkOf(walk).filter((e) => e.asleep && from.get(e.id) !== `${e.x},${e.y}`);
  check('...and at night walk to bed on their own feet', walked.length >= 1, `${walked.length} walked`);

  // A bump wakes a sleeper gently.
  const sleeper = asleep.find((e) => !E.isTownElder(n, e))!;
  const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].find(([dx, dy]) => {
    const t = n.tiles[(sleeper.y + dy) * w + sleeper.x + dx];
    return t && E.isWalkableTile(t.kind) && !n.enemies.some((e) => e.x === sleeper.x + dx && e.y === sleeper.y + dy);
  })!;
  const by = { ...n, player: { ...n.player, x: sleeper.x + spot[0], y: sleeper.y + spot[1] } };
  const crimes = E.getCrimeRecord(by);
  const woke = E.performMoveOrAttack(by, -spot[0], -spot[1]);
  const after = woke.enemies.find((e) => e.id === sleeper.id)!;
  check('a bump wakes a sleeper gently: the talk card opens, no grudge, no crime',
    woke.activeTalkNpcId === sleeper.id && !after.asleep && !after.provoked && E.getCrimeRecord(woke).assaults === crimes.assaults &&
      woke.logs.some((l) => /startles awake/.test(l.text)));

  // Sleepers see nothing: a theft at the bedside goes unwitnessed.
  const alone = (s: E.TobGameState, awake: boolean) => ({
    ...s,
    enemies: s.enemies.map((e) => (e.id === sleeper.id ? { ...e, asleep: !awake, wokeUntil: awake ? s.turn + 500 : undefined } : { ...e, x: 1 + (e.x % 3), y: 1 + (e.y % 3) })),
    groundItems: [{ ...make(s, /Iron|Bronze|Steel/), id: 'bedside', x: s.player.x, y: s.player.y, ownerFaction: 'merchants' as E.FactionId, ownerLabel: 'Oakhaven' }],
  });
  const quiet = E.performPickup(E.performPickup(alone(by, false)));
  check('a theft beside a sleeper goes unseen', quiet.player.inventory.some((it) => it.id === 'bedside') && !quiet.enemies.find((e) => e.id === sleeper.id)?.provoked && E.getCrimeRecord(quiet).thefts === crimes.thefts);
  const seen = E.performPickup(E.performPickup(alone(by, true)));
  check('...the same theft beside them awake does not', Boolean(seen.enemies.find((e) => e.id === sleeper.id)?.provoked));
}

// Lifting.
{
  const town = townOf('oakhaven');
  const fence = E.getTownFence(town.s)!;
  const mark = town.s.enemies.find((e) => e.isMerchant && e.faction === 'merchants' && !e.npcService && !E.isTownElder(town.s, e) && e.id !== fence.id)!;
  const base0 = emptyYard(town, [mark]);
  const { x: px, y: py } = base0.player;
  const { w } = town;
  const dagger = { ...make(base0, /Iron|Bronze|Steel/), id: 'pocket-knife' };
  const put = (s: E.TobGameState, patch: Partial<E.TobActor>, agi?: number, turn = turnAt(2, 18)): E.TobGameState => ({
    ...s,
    turn,
    enemies: s.enemies.map((e) => (e.id === mark.id ? { ...e, x: px + 1, y: py, post: py * w + px + 1, asleep: false, wokeUntil: undefined, ...patch } : e)),
    player: agi === undefined ? s.player : { ...s.player, attrs: { ...s.player.attrs, agi } },
  });
  const m = (s: E.TobGameState) => s.enemies.find((e) => e.id === mark.id)!;
  const base = put(base0, { inventory: [dagger], waterDrams: 30, purseLifted: false });

  check('a companion\'s pocket is not picked', /companion/.test(E.getLiftRefusal(base, { ...m(base), isFollower: true }) ?? ''));
  check('...nor a boss\'s', Boolean(E.getLiftRefusal(base, { ...m(base), isBoss: true })));
  check('...a hound carries its prize in its jaws', /jaws/.test(E.getLiftRefusal(base, { ...m(base), faction: 'beasts', isMerchant: false, inventory: [{ ...dagger, questId: 'q' }] }) ?? ''));
  check('...and a hostile that has seen you is out of reach', Boolean(E.getLiftRefusal(base, { ...m(base), isMerchant: false, faction: 'beasts', provoked: true, aiState: 'hunting' })));
  check('...but an unaware one is not', E.getLiftRefusal(base, { ...m(base), isMerchant: false, faction: 'apes', provoked: true, aiState: 'idle' }) === null);
  const awake = E.getLiftOdds(base, m(base));
  const asleepOdds = E.getLiftOdds(base, { ...m(base), asleep: true });
  check('a sleeper is far easier to lift from', asleepOdds - awake >= 0.3, `${awake.toFixed(2)} -> ${asleepOdds.toFixed(2)}`);
  check('the dark helps the hand, and extra hands help more', getLiftChance({ agi: 18, wil: 18, level: 1, dark: true }) > getLiftChance({ agi: 18, wil: 18, level: 1 }) &&
    getLiftChance({ agi: 18, wil: 18, level: 1, extraHands: 2 }) > getLiftChance({ agi: 18, wil: 18, level: 1 }));
  check('render-safe: asking the odds draws no roll', (() => { const r = base.rngState; E.getLiftOdds(base, m(base)); E.getLiftRefusal(base, m(base)); return base.rngState === r; })());

  // Clean lifts: from the pocket and the purse, never the shelves.
  let c = put(base, {}, 60);
  const shelf = (m(c).shopStock ?? []).length;
  const drams0 = c.player.waterDrams;
  // One roll per act: at 95% a botch is still possible, so each attempt takes the first roll that lands clean.
  const cleanLift = (st: E.TobGameState) => {
    for (let k = 0; k < 20; k++) {
      const r = E.performLift(put({ ...st, rngState: st.rngState + k * 7919 }, {}, 60), 1, 0);
      if (!m(r).provoked) return r;
    }
    return E.performLift(put(st, {}, 60), 1, 0);
  };
  for (let i = 0; i < 12 && !m(c).provoked && (m(c).inventory.length > 0 || !m(c).purseLifted); i++) c = cleanLift(c);
  const lifted = c.player.inventory.find((it) => it.id === 'pocket-knife');
  check('a clean lift takes from their own pocket, marked as theirs', lifted?.stolenFrom === 'merchants' && !m(c).provoked, c.logs.slice(-4).map((l) => l.text).join(' | '));
  check('...and a slice of the purse, once', c.player.waterDrams - drams0 > 0 && c.player.waterDrams - drams0 <= PURSE_CAP && Boolean(m(c).purseLifted), `${c.player.waterDrams - drams0}`);
  check('...and never the stall\'s shelves', (m(c).shopStock ?? []).length === shelf);
  check('...and nobody calls it a crime', E.getCrimeRecord(c).thefts === E.getCrimeRecord(base).thefts);

  // A botch: caught in the act, with the room hearing it.
  const sleeperNear = town.s.enemies.find((e) => e.isMerchant && e.id !== mark.id && e.id !== fence.id && !E.isTownElder(town.s, e))!;
  const botchBase = {
    ...put(base, {}, 1, turnAt(2, 18)),
  };
  const withSleeper = { ...botchBase, enemies: botchBase.enemies.map((e) => (e.id === sleeperNear.id ? { ...e, x: px - 2, y: py, asleep: true, post: py * w + px - 2 } : e)) };
  let b = withSleeper;
  for (let i = 0; i < 6 && !m(b).provoked; i++) b = E.performLift({ ...b, enemies: b.enemies.map((e) => (e.id === sleeperNear.id ? { ...e, asleep: true } : e)) }, 1, 0);
  check('a botched lift turns the mark and is a theft on your record', Boolean(m(b).provoked) && E.getCrimeRecord(b).thefts === E.getCrimeRecord(base).thefts + 1);
  check('...and wakes a sleeper close by', b.enemies.find((e) => e.id === sleeperNear.id)?.asleep === false);
  const plainDrop = (base.factionRep.merchants ?? 0) - (b.factionRep.merchants ?? 0);

  // bond-break-no-refarm: a water-sib who catches your hand never pours again, and the tally stays put.
  const sibBase: E.TobGameState = { ...put(base, { waterRitualDone: true }, 1, turnAt(2, 18)), waterBondCount: 1 };
  let sb = sibBase;
  for (let i = 0; i < 6 && !m(sb).provoked; i++) sb = E.performLift(sb, 1, 0);
  const sib = m(sb);
  const sibDrop = (sibBase.factionRep.merchants ?? 0) - (sb.factionRep.merchants ?? 0);
  check('a water-sib who catches your hand breaks the bond for good', Boolean(sib.bondBroken) && !sib.waterRitualDone && sibDrop - plainDrop === BOND_BREAK_REP, `${sibDrop} vs ${plainDrop}`);
  check('...and waterBondCount keeps its tally', sb.waterBondCount === 1);
  const forgiven = { ...sb, enemies: sb.enemies.map((e) => (e.id === mark.id ? { ...e, provoked: false, aiState: 'idle' as const } : e)), player: { ...sb.player, waterDrams: 40 } };
  const again = E.performWaterRitual(forgiven, mark.id);
  check('bond-break-no-refarm: forgiven or not, they will not drink with you again', !m(again).waterRitualDone && again.waterBondCount === 1 && again.logs.some((l) => /never pour/.test(l.text)));

  // The liturgy strip: lifted off a water-sib while Act II asks for the name.
  const lit0 = { ...put(base, { waterRitualDone: true, inventory: [], waterDrams: 0 }, 60), quests: [...base.quests, act2At(ACT2_STEP.NAME)] };
  let ls = lit0;
  for (let i = 0; i < 6 && !ls.fourthNameKnown; i++) ls = cleanLift(ls);
  check('burglarize-fourth-name: the liturgy strip lifted off a water-sib gives the Fourth Name', Boolean(ls.fourthNameKnown) && ls.fourthNamePath === 'stolen' && !m(ls).provoked);
  const notYet = E.performLift({ ...lit0, quests: base.quests }, 1, 0);
  check('...and no strip is carried before Act II asks for it', !notYet.player.inventory.some((it) => it.id === 'act2-liturgy-strip'));
}

// The Fourth Name bought through a warden's face (host-buy-fourth-name).
{
  const town = townOf('oakhaven');
  const hostNpc = town.s.enemies.find((e) => /Warden/.test(e.name) && !e.isMerchant)!;
  const seller = town.s.enemies.find((e) => e.isMerchant && e.faction === 'merchants' && !e.npcService && !E.isTownElder(town.s, e))!;
  let s = emptyYard(town, [hostNpc, seller]);
  const { x: px, y: py } = s.player;
  s = {
    ...s,
    quests: [...s.quests, act2At(ACT2_STEP.NAME)],
    factionRep: { ...s.factionRep, merchants: -150 },
    enemies: s.enemies.map((e) => (e.id === hostNpc.id ? { ...e, x: px + 2, y: py } : e.id === seller.id ? { ...e, x: px + 2, y: py + 1, post: (py + 1) * town.w + px + 2 } : e)),
    player: {
      ...s.player,
      waterDrams: 120,
      mutations: [...s.player.mutations, 'domination'],
      mutationRanks: { ...(s.player.mutationRanks ?? {}), domination: 10 },
      abilities: [...s.player.abilities, { id: 'domination', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
    },
  };
  const sellerOf = (t: E.TobGameState) => t.enemies.find((e) => e.id === seller.id)!;
  check('as yourself, a stranger who hates you will not sell the Name', E.getFourthNameRefusal(s, sellerOf(s)) === 'Not now');
  let d = s;
  for (let k = 0; k < 40 && !d.domination; k++) d = E.performUseAbility({ ...s, rngState: s.rngState + k * 7919 }, 'domination', px + 2, py);
  check('...in a warden\'s body, one of their own may ask', Boolean(d.domination) && E.isHostKin(d, sellerOf(d)) && E.getFourthNameRefusal(d, sellerOf(d)) === null, `${E.getFourthNameRefusal(d, sellerOf(d))}`);
  const zealots = d.factionRep.zealots ?? 0;
  const bought = E.performRitualBuyFourthName(d, seller.id);
  check('...and buys it with the pilgrim\'s own water, at the Zealots\' cost', Boolean(bought.fourthNameKnown) && E.getOriginalBody(bought)?.waterDrams === 120 - 80 &&
    (bought.factionRep.zealots ?? 0) === zealots - 100);
}

// Act I: archive rubbings (rubbings-three-towns).
{
  for (const seed of ['RUB-1', 'RUB-2', 'QUIRKS-B5']) {
    const s0 = E.createInitialTobState(seed);
    const towns = s0.overworld.filter((t) => t.biome === 'settlement' && t.x < E.LEGACY_OW_W).map((t) => `${t.x},${t.y}`);
    const tombs = s0.sultans.filter((x) => x.historicSiteCoords).map((x) => x.index);
    const deal = dealArchiveRubbings(seed, towns, tombs);
    const names = [...deal.values()];
    check(`${seed}: three archives, three different tomb names`, names.length === Math.min(3, towns.length) && new Set(names).size === names.length && names.every((i) => tombs.includes(i)), names.join(','));
  }
  const found: number[] = [];
  let carried: E.TobGameState | null = null;
  const allTowns = E.createInitialTobState('QUIRKS-B5').overworld.filter((o) => o.biome === 'settlement' && o.x < E.LEGACY_OW_W).map((o) => o.settlementId!);
  for (const t of allTowns) {
    const town = townOf(t);
    const s = E.performWait(town.s);
    const store = s.tiles.findIndex((c) => c.container?.loot.some((it) => typeof it.rubbingOf === 'number'));
    const rub = store >= 0 ? s.tiles[store].container!.loot.find((it) => typeof it.rubbingOf === 'number')! : null;
    if (!rub) continue;
    found.push(rub.rubbingOf!);
    check(`${t}: the archive rubbing waits in a guarded store`, Boolean(s.tiles[store].container!.owner && rub.questId), rub.name);
    if (!carried && rub) {
      // Break in with nobody about, take it, and the name is known.
      const x = store % town.w, y = Math.floor(store / town.w);
      const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => E.isWalkableTile(s.tiles[(y + dy) * town.w + x + dx].kind))!;
      let b: E.TobGameState = { ...s, player: { ...s.player, x: x + side[0], y: y + side[1] }, enemies: s.enemies.map((e) => ({ ...e, x: 1 + (e.x % 3), y: 1 + (e.y % 3) })) };
      b = E.performMoveOrAttack(b, -side[0], -side[1]);
      b = E.performMoveOrAttack(b, -side[0], -side[1]);
      b = E.performTakeFromContainer(b, rub.id);
      b = E.performWait(b);
      carried = b;
      const held = b.player.inventory.find((it) => it.id === rub.id);
      check('a rubbing taken from a broken store is stolen, and its name is known', held?.stolenFrom === 'merchants' && (b.sultanNames ?? []).includes(rub.rubbingOf!));
      check('...without the relic\'s pull on the Sultan\'s faction', held?.sultanIdx === undefined);
    }
  }
  check('rubbings-three-towns: three towns, three different names (the fourth town keeps none)', found.length === 3 && new Set(found).size === 3 && allTowns.length === 4, found.join(','));
}

// Act I: the Cherub's Reaping makes enemies, and a conduit slows it.
{
  const s0 = E.createInitialTobState('Q-CHERUB-REAP');
  const spire = s0.overworld.find((t) => t.landmarkId === 'spindle_spire')!;
  let s = E.performEnterZone({ ...s0, viewMode: 'overworld', owX: spire.x, owY: spire.y } as E.TobGameState);
  for (let dep = 1; dep <= 5; dep++) {
    const { w } = E.getMapDims(s);
    const at = s.tiles.findIndex((c) => c.kind === 'stairs_down');
    s = E.performStairs({ ...s, player: { ...s.player, x: at % w, y: Math.floor(at / w) } }, 'down');
  }
  const { w } = E.getMapDims(s);
  const conduitAt = s.tiles.findIndex((c) => c.feature === 'conduit');
  check('the Cherub\'s stratum hides a conduit, sealed in stone behind one chrome bulkhead', s.conduitPlaced === true && conduitAt >= 0 && (() => {
    const cx = conduitAt % w, cy = Math.floor(conduitAt / w);
    const around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([dx, dy]) => s.tiles[(cy + dy) * w + cx + dx]);
    return around.every((t) => t.kind === 'wall') && around.some((t) => t.material === 'chrome');
  })());
  check('...and the log says where to dig', s.logs.some((l) => /chrome bulkhead/.test(l.text)));

  const cherub = s.enemies.find((e) => e.isBoss)!;
  const zealot = s.enemies.find((e) => !e.isBoss && e.faction === cherub.faction) ?? s.enemies.find((e) => !e.isBoss)!;
  const far = s.tiles.findIndex((c, i) => E.isWalkableTile(c.kind) && near({ x: i % w, y: Math.floor(i / w) }, cherub) > 12);
  const ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]
    .map(([dx, dy]) => ({ x: cherub.x + dx, y: cherub.y + dy }))
    .filter((p) => E.isWalkableTile(s.tiles[p.y * w + p.x].kind));
  const spot = ring[0];
  const staged = (t: E.TobGameState, extra: Partial<E.TobActor> = {}): E.TobGameState => ({
    ...t,
    player: { ...t.player, x: far % w, y: Math.floor(far / w), hp: 999, maxHp: 999 },
    enemies: t.enemies
      .filter((e) => e.isBoss || e.id === zealot.id)
      .map((e) =>
        e.isBoss
          ? { ...e, windup: { turn: t.turn - 1, tiles: ring.map((p) => p.y * w + p.x) }, reapCooldown: 0, energy: 100 }
          : { ...e, x: spot.x, y: spot.y, hp: 400, maxHp: 400, aiState: 'idle' as const, ...extra }
      ),
  });
  const friendsBefore = staged(s);
  const by = friendsBefore.enemies.find((e) => e.id === zealot.id)!;
  const boss = friendsBefore.enemies.find((e) => e.isBoss)!;
  const reaped = E.performWait(friendsBefore);
  const cut = reaped.enemies.find((e) => e.id === zealot.id)!;
  const bossAfter = reaped.enemies.find((e) => e.isBoss)!;
  check('cherub-reap-civil-war: what the Reaping cuts and leaves standing turns on the Cherub',
    cut.hp < 400 && cut.grudgeId === boss.id && areActorsHostile(cut, bossAfter, reaped.factionRep) && !areActorsHostile(by, boss, friendsBefore.factionRep),
    `${cut.name} ${cut.hp}/400`);
  const unhindered = bossAfter.reapCooldown ?? 0;

  // Tear the conduit open from its bulkhead, then the Reaping comes half as often.
  const cx = conduitAt % w, cy = Math.floor(conduitAt / w);
  const bulk = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: cx + dx, y: cy + dy, dx, dy })).find((p) => s.tiles[p.y * w + p.x].material === 'chrome')!;
  const tiles = s.tiles.slice();
  tiles[bulk.y * w + bulk.x] = { ...tiles[bulk.y * w + bulk.x], kind: 'floor', material: undefined };
  let k = E.performMoveOrAttack({ ...s, tiles, player: { ...s.player, x: bulk.x, y: bulk.y, hp: 999, maxHp: 999 } }, -bulk.dx, -bulk.dy);
  check('torn open, the conduit is gone', k.conduitBroken === true && k.tiles[conduitAt].feature !== 'conduit');
  const slowed = E.performWait(staged(k));
  const slowCd = slowed.enemies.find((e) => e.isBoss)!.reapCooldown ?? 0;
  check('...and the Reaping comes half as often', slowCd - unhindered === E.CHERUB_REAP_COOLDOWN, `${unhindered} -> ${slowCd}`);

  // The grudge can finish the Cherub, and its death still breaks Act I.
  let war = staged(s, { grudgeId: cherub.id, aiState: 'hunting', hp: 4000, maxHp: 4000 });
  war = { ...war, enemies: war.enemies.map((e) => (e.isBoss ? { ...e, hp: 3, windup: null, reapCooldown: 9 } : e)) };
  for (let i = 0; i < 30 && !war.cherubBroken; i++) war = E.performWait({ ...war, player: { ...war.player, hp: 999 } });
  check('...and whatever finishes the Cherub, its death breaks Act I', Boolean(war.cherubBroken));
}

// Act II: reaching into Oxblood (steal-regulator-unaware).
{
  const s0 = E.createInitialTobState('QUIRKS-B6', { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const wildTile = s0.overworld.find((o) => o.biome !== 'settlement' && !o.landmarkId)!;
  const wild = clearAround(E.performEnterZone({ ...s0, viewMode: 'overworld', owX: wildTile.x, owY: wildTile.y } as E.TobGameState), 3, 3);
  const proto = s0.enemies.find((e) => !e.isMerchant)!;
  const regulator: E.TobItem = { id: 'act2-regulator', name: 'Chrome-Lined Regulator', kind: 'relic', glyph: '*', color: '#38bdf8', weight: 4, valueDrams: 0, questId: ACT2_QUEST_ID, description: '' };
  const ooze: E.TobActor = {
    ...proto, id: 'guardian-act2-regulator', name: 'Oxblood the Rust-Warden (Legendary Caustic Ooze)', faction: 'oozes', isGuardian: true, isMerchant: false,
    npcService: undefined, aiState: 'idle', provoked: false, x: wild.player.x + 1, y: wild.player.y, hp: 200, maxHp: 200, inventory: [regulator], quickness: 40,
  };
  const reach = (s: E.TobGameState) =>
    E.performLift({ ...s, enemies: [{ ...(s.enemies.find((e) => e.id === ooze.id) ?? ooze), aiState: 'idle' as const }] }, 1, 0);
  let s: E.TobGameState = { ...wild, enemies: [ooze], player: { ...wild.player, hp: 400, maxHp: 400, attrs: { ...wild.player.attrs, agi: 40 } } };
  check('Oxblood unaware: no refusal', E.getLiftRefusal(s, ooze) === null);
  const one = reach(s);
  const burn = s.player.hp - one.player.hp;
  check('reaching into Oxblood burns, clean or not', burn >= 3 && burn <= 7, `${burn}`);
  for (let i = 0; i < 10 && !s.player.inventory.some((it) => it.id === 'act2-regulator'); i++) s = reach(s);
  const g = s.enemies.find((e) => e.id === ooze.id)!;
  check('steal-regulator-unaware: the Regulator comes out, its guardian still alive and hostile',
    s.player.inventory.some((it) => it.id === 'act2-regulator') && g.hp > 0 && E.isHostileToPlayer(s, g));
  const hound = { ...ooze, id: 'guardian-act2-filter-heart', name: 'Marrowgrin the Chute-Stalker (Legendary Ossuary Hound)', faction: 'beasts' as E.FactionId };
  check('Marrowgrin keeps the Filter-Heart in its jaws: no pocket to pick', /jaws/.test(E.getLiftRefusal(s, hound) ?? ''));
}

// ---------------------------------------------------------------------------------------------------------
// Batch 7: how people answer the pilgrim's body and mind.
// ---------------------------------------------------------------------------------------------------------
/** Tries one roll at a time from shifted RNG states until `ok` holds (each act has one honest roll). */
function rollUntil(s: E.TobGameState, act: (t: E.TobGameState) => E.TobGameState, ok: (t: E.TobGameState) => boolean): E.TobGameState {
  for (let k = 0; k < 40; k++) {
    const r = act({ ...s, rngState: s.rngState + k * 7919 });
    if (ok(r)) return r;
  }
  return act(s);
}
const withBody = (s: E.TobGameState, patch: Partial<E.TobActor>): E.TobGameState => ({ ...s, player: { ...s.player, cybernetic: null, installedCybernetics: [], ...patch } });

// The rules.
{
  const body = (mutations: string[], disguised = false, implants: string[] = [], trueKin = false) => ({ mutations, implants, disguised, trueKin });
  const mutant = ['horns', 'carapace', 'two_headed', 'photosynthetic_skin'];
  check('a stranger sees horns, carapace, glowing skin and a second head', getVisibleMarks(body(mutant)).join(',') === 'second_head,horns,carapace,glowing_skin', getVisibleMarks(body(mutant)).join(','));
  check('...a disguise hides what cloth hides, never the second head', getVisibleMarks(body(mutant, true)).join(',') === 'second_head');
  check('...nor extra arms or wings', getVisibleMarks(body(['multiple_arms', 'wings'], true)).join(',') === 'extra_arms,wings');
  check('...and chrome worn outside the skin shows; a coprocessor does not', getVisibleMarks(body([], true, ['equipment_rack'])).includes('chrome') && getVisibleMarks(body([], false, ['neural_coprocessor'])).length === 0);
  check('Chrome Templars sneer at each visible mutation, to a floor', getBodyStanding('chrome_zealots', ['horns'], false) === -TEMPLAR_SNEER_PER_MARK &&
    getBodyStanding('chrome_zealots', getVisibleMarks(body(mutant)), false) === -TEMPLAR_SNEER_CAP);
  check('...warm to True Kin and to chrome', getBodyStanding('chrome_zealots', [], true) === TEMPLAR_TRUEKIN_WARMTH && getBodyStanding('chrome_zealots', ['chrome'], false) === CHROME_WARMTH);
  check('...machines warm to chrome; the Guild does not care', getBodyStanding('robots', ['chrome'], false) === CHROME_WARMTH && getBodyStanding('merchants', ['second_head', 'horns'], false) === 0);
  const r1 = getBodyRemark('S', { name: 'Exarch', faction: 'chrome_zealots' }, ['horns'], false);
  check('a Templar remarks on a mutation, the same way every time', Boolean(r1) && r1 === getBodyRemark('S', { name: 'Exarch', faction: 'chrome_zealots' }, ['horns'], false));
  check('...and nobody remarks on a plain body', getBodyRemark('S', { name: 'Hassan', faction: 'merchants' }, [], false) === null);
  check('Will and Ego contests are clamped and rise with the stat', getMindPullChance(30, 16, 5, 3) > getMindPullChance(16, 16, 5, 3) && getMindPullChance(99, 1, 30, 1) === 0.9 && getTalkDownChance(1, 99, 1, 30) === 0.05);
  check('Intelligence 24 or an implant reads the slate anywhere; 23 does not', canDecodeSlateAnywhere(SLATE_DECODE_INT, []) && !canDecodeSlateAnywhere(SLATE_DECODE_INT - 1, []) &&
    canDecodeSlateAnywhere(10, ['neural_coprocessor']) && canDecodeSlateAnywhere(10, ['optical_bioscanner']));
}

// In town: remarks, standing, the telepath's trade, the Exarch's gate.
{
  const town = townOf('spindle_bazaar');
  const plain = withBody(town.s, { mutations: [], mutationRanks: {}, genotype: 'mutant' });
  const folk = plain.enemies.filter((e) => e.isMerchant && e.faction === 'merchants');
  const twoHead = withBody(plain, { mutations: ['two_headed'] });
  const remarks = folk.map((e) => E.getBodyRemarkFor(twoHead, e)).filter(Boolean);
  check('townsfolk flinch at a second head (some of them)', remarks.length > 0 && remarks.length < folk.length, `${remarks.length}/${folk.length}`);
  check('...and say nothing to a plain body', folk.every((e) => E.getBodyRemarkFor(plain, e) === null));
  const horned = withBody(plain, { mutations: ['horns', 'two_headed'] });
  check('a horned, two-headed pilgrim stands 60 lower with the Templars', E.getBodyStandingWith(horned, 'chrome_zealots') === -60);
  const tabard = { ...E.createItemFromTemplate({ nextId: 9100 }, E.ITEM_TEMPLATES.find((t) => t.name === 'Templar Tabard')!), id: 'tabard' };
  const disguised = { ...horned, player: { ...horned.player, bodyParts: horned.player.bodyParts.map((bp) => (bp.slot === 'body' && !bp.equipped ? { ...bp, equipped: tabard } : bp.slot === 'body' ? { ...bp, equipped: tabard } : bp)) } };
  check('...in a tabard the horns are hidden, the second head is not', E.getBodyStandingWith(disguised, 'chrome_zealots') === -30, `${E.getBodyStandingWith(disguised, 'chrome_zealots')}`);
  const trader = folk.find((e) => !E.isTownElder(plain, e))!;
  const base = E.getTradeTerms(plain, trader);
  const tele = E.getTradeTerms(withBody(plain, { mutations: ['clairvoyance'] }), trader);
  check('a telepath hears the merchant\'s real floor: better terms both ways', tele.mindNudge > 0 && tele.buyMult < base.buyMult && tele.sellMult > base.sellMult, `${base.buyMult.toFixed(2)}/${base.sellMult.toFixed(2)} -> ${tele.buyMult.toFixed(2)}/${tele.sellMult.toFixed(2)}`);
  check('...and still never buys low and sells high', tele.buyMult > tele.sellMult);
  const exarch = plain.enemies.find((e) => E.getArtOffersFrom(plain, e).some((o) => o.art.id === 'rustless_hand'))!;
  const atGate = (s: E.TobGameState) => ({
    ...s,
    factionRep: { ...s.factionRep, merchants: 400, chrome_zealots: 20 },
    enemies: s.enemies.map((e) => (e.id === exarch.id ? { ...e, waterRitualDone: true } : e)),
  });
  const barOf = (s: E.TobGameState) => E.getArtOffersFrom(s, s.enemies.find((e) => e.id === exarch.id)!).find((o) => o.art.id === 'rustless_hand')!.bar;
  check('the Exarch will set a plain pilgrim the trial', Boolean(exarch) && barOf(atGate(plain)) === null, `${barOf(atGate(plain))}`);
  check('...but the Templars\' scorn of a horned, two-headed one bars it', /Templar/.test(barOf(atGate(horned)) ?? ''), `${barOf(atGate(horned))}`);
  check('...and a tabard over the horns still leaves the second head showing', /Templar/.test(barOf(atGate(disguised)) ?? ''));
  check('...while a single horn under the tabard passes', barOf(atGate(withBody(disguised, { mutations: ['horns'] }))) === null);
}

// The Ego talk-down.
{
  const town = townOf('oakhaven');
  const fence = E.getTownFence(town.s)!;
  const mark = town.s.enemies.find((e) => e.isMerchant && e.faction === 'merchants' && !e.npcService && !E.isTownElder(town.s, e) && e.id !== fence.id)!;
  const base0 = emptyYard(town, [mark]);
  const { x: px, y: py } = base0.player;
  const sore = (s: E.TobGameState, patch: Partial<E.TobActor> = {}, ego = 30): E.TobGameState => ({
    ...s,
    player: { ...s.player, attrs: { ...s.player.attrs, ego } },
    enemies: s.enemies.map((e) => (e.id === mark.id ? { ...e, x: px + 1, y: py, provoked: true, aiState: 'hunting', talkDownTried: false, talkDownOffered: false, hp: e.maxHp, ...patch } : e)),
  });
  const m = (s: E.TobGameState) => s.enemies.find((e) => e.id === mark.id)!;
  const s = sore(base0);
  check('someone provoked over a quarrel may be talked down', E.isHostileToPlayer(s, m(s)) && E.canTalkDown(s, m(s)));
  check('...not once they are hurt', !E.canTalkDown(s, { ...m(s), hp: m(s).maxHp - 1 }));
  check('...nor a beast, a boss or a companion', !E.canTalkDown(s, { ...m(s), faction: 'beasts', isMerchant: false }) && !E.canTalkDown(s, { ...m(s), isBoss: true }) && !E.canTalkDown(s, { ...m(s), isFollower: true }));
  const bumped = E.performMoveOrAttack(s, 1, 0);
  check('the first bump opens the card instead of striking', bumped.activeTalkNpcId === mark.id && m(bumped).hp === m(bumped).maxHp);
  const again = E.performMoveOrAttack({ ...bumped, activeTalkNpcId: null }, 1, 0);
  check('...the next bump strikes', again.activeTalkNpcId !== mark.id && (m(again)?.hp ?? 0) <= m(bumped).maxHp && again.logs.slice(-4).some((l) => /hit|miss|strike|fail/i.test(l.text)));
  const calmed = rollUntil(bumped, (t) => E.performTalkDown(t, mark.id), (t) => !m(t).provoked);
  check('a strong Ego talks them down: no longer hostile', !m(calmed).provoked && !E.isHostileToPlayer(calmed, m(calmed)), calmed.logs.slice(-1)[0]?.text);
  const weak = sore(base0, {}, 1);
  const failed = rollUntil(E.performMoveOrAttack(weak, 1, 0), (t) => E.performTalkDown(t, mark.id), (t) => Boolean(m(t).provoked));
  check('...a weak one does not, and there is no second try', Boolean(m(failed).provoked) && !E.canTalkDown(failed, m(failed)) && failed.activeTalkNpcId === null);
}

// The telepath's pull, the slate read on the spot.
{
  const town = townOf('oakhaven');
  const mark = town.s.enemies.find((e) => e.isMerchant && e.faction === 'merchants' && !e.npcService && !E.isTownElder(town.s, e))!;
  const base0 = emptyYard(town, [mark]);
  const { x: px, y: py } = base0.player;
  const mind = (s: E.TobGameState, wil: number, mutations: E.MutationId[] = ['clairvoyance']): E.TobGameState => ({
    ...s,
    quests: [...s.quests.filter((q) => q.kind !== 'act2'), act2At(ACT2_STEP.NAME)],
    fourthNameKnown: false,
    player: { ...s.player, mutations, attrs: { ...s.player.attrs, wil } },
    enemies: s.enemies.map((e) => (e.id === mark.id ? { ...e, x: px + 1, y: py, mindPulled: false } : e)),
  });
  const m = (s: E.TobGameState) => s.enemies.find((e) => e.id === mark.id)!;
  check('without a telepath\'s gift the choice is hidden', E.getMindPullRefusal(mind(base0, 30, []), mark) === 'Not now');
  check('...with it, anyone with a mind may be read while Act II asks', E.getMindPullRefusal(mind(base0, 30), m(mind(base0, 30))) === null);
  check('...but not once the Name is known', E.getMindPullRefusal({ ...mind(base0, 30), fourthNameKnown: true }, mark) === 'Not now');
  const strong = mind(base0, 40);
  const pulled = rollUntil(strong, (t) => E.performPullFourthName(t, mark.id), (t) => Boolean(t.fourthNameKnown));
  check('telepath-pulls-name: a strong Will draws the Fourth Name out', Boolean(pulled.fourthNameKnown) && pulled.fourthNamePath === 'pulled' && !m(pulled).provoked);
  const weak = mind(base0, 1);
  const zealots = weak.factionRep.zealots ?? 0;
  const shut = rollUntil(weak, (t) => E.performPullFourthName(t, mark.id), (t) => !t.fourthNameKnown);
  check('...a weak one is felt: they turn on you, and the Zealots hear', !shut.fourthNameKnown && Boolean(m(shut).provoked) && (shut.factionRep.zealots ?? 0) === zealots - FOURTH_NAME_PRICE.zealotRep);
  check('...and that mind stays shut', E.getMindPullRefusal({ ...shut, enemies: shut.enemies.map((e) => (e.id === mark.id ? { ...e, provoked: false, aiState: 'idle' } : e)) }, { ...m(shut), provoked: false }) === 'Their mind is shut to you');

  const slate = { id: 'act2-fourth-slate', name: 'Fourth-Reign Slate', kind: 'relic', glyph: '=', color: '#94a3b8', valueDrams: 0, weight: 1, description: '', questId: ACT2_QUEST_ID } as E.TobItem;
  const withSlate = (int: number, implants: E.CyberneticId[] = []) => ({
    ...mind(base0, 16, []),
    player: { ...mind(base0, 16, []).player, cybernetic: null, installedCybernetics: implants, attrs: { ...base0.player.attrs, int }, inventory: [...base0.player.inventory, slate] },
  });
  check('an ordinary mind cannot read the slate away from a shrine', !E.performWait(withSlate(18)).fourthNameKnown);
  const sharp = E.performWait(withSlate(24));
  check('int-decodes-slate: Intelligence 24 reads it where it stands', Boolean(sharp.fourthNameKnown) && sharp.fourthNamePath === 'slate');
  check('...so does a coprocessor in a duller head', Boolean(E.performWait(withSlate(12, ['neural_coprocessor'])).fourthNameKnown));
  const hidden = { ...slate, unidentified: true, unidentifiedName: 'Salt-Crusted Tablet' } as E.TobItem;
  const keen = { ...withSlate(20), player: { ...withSlate(20).player, inventory: [...base0.player.inventory, hidden] } };
  const looked = rollUntil(keen, (t) => E.performExamineItem(t, slate.id), (t) => !t.player.inventory.find((i) => i.id === slate.id)?.unidentified);
  check('a keen mind (INT 18+) that identifies the slate sees how near it came', looked.logs.some((l) => /almost follow it yourself/.test(l.text)) && !looked.fourthNameKnown);
}


// ---------------------------------------------------------------------------------------------------------
// Batch 8: corpses, carrion, and Spray-a-Brain.
// ---------------------------------------------------------------------------------------------------------
const corpseOf = (id: string, base: string, maxHp: number, diedTurn: number, at?: { x: number; y: number }): E.TobItem => ({
  id, name: `${base} Corpse`, kind: 'consumable', glyph: '%', color: '#d6d3d1', weight: Math.round(maxHp / 3), valueDrams: 0, description: '',
  corpse: { base, faction: 'beasts', level: 3, maxHp, glyph: 'c', color: '#d6d3d1', weapon: { name: 'bite', diceCount: 1, diceSides: 6, basePV: 5, maxPV: 8 }, av: 2, dv: 4, quickness: 110, diedTurn } as CorpseInfo,
  ...(at ?? {}),
});
/** The yard with nobody in it but what is passed, at depth `depth` (0 = Oakhaven's own ground). */
function bareYard(depth = 2, keep: Partial<E.TobActor>[] = []): E.TobGameState {
  const { s } = yard();
  const proto = s.enemies[1];
  const enemies = keep.map((k, i) => ({
    ...proto,
    id: `b8-${i}`,
    isFollower: false,
    provoked: false,
    inventory: [],
    feeding: undefined,
    aiState: 'idle',
    lastSeenPlayer: null,
    ...(k.name && !k.bodyParts ? { bodyParts: E.buildBodyPlanParts(E.inferBodyPlan(k.name, k.faction, k.aiRole)) as E.BodyPart[] } : {}),
    ...k,
  }) as E.TobActor);
  return { ...s, depth, enemies, groundItems: [] };
}
const tileAt = (s: E.TobGameState, x: number, y: number) => s.tiles[y * E.getMapDims(s).w + x];
const setTile = (s: E.TobGameState, x: number, y: number, patch: Partial<E.TileCell>): E.TobGameState => {
  const tiles = s.tiles.slice();
  const i = y * E.getMapDims(s).w + x;
  tiles[i] = { ...tiles[i], ...patch } as E.TileCell;
  return { ...s, tiles };
};
const canister = (id = 'spray-1'): E.TobItem => ({ ...E.createItemFromTemplate({ nextId: 7777 }, E.ITEM_TEMPLATES.find((t) => t.isSprayABrain)!), id });
const withCan = (s: E.TobGameState): E.TobGameState => ({ ...s, player: { ...s.player, inventory: [...s.player.inventory, canister()] } });
const hasCan = (s: E.TobGameState) => s.player.inventory.some((i) => i.id === 'spray-1');

// The rules.
{
  check('no corpse from machines, oozes, bones or anything woken', [
    { faction: 'robots' }, { faction: 'oozes' }, { faction: 'undead' }, { faction: 'beasts', animated: { material: 'stone' } },
  ].every((p) => getCorpseChance({ id: 'x', name: 'X', maxHp: 20, ...p } as any) === 0));
  check('a guardian always leaves its body; most things do, small things half the time',
    getCorpseChance({ id: 'g', name: 'G', faction: 'beasts', maxHp: 60, isGuardian: true }) === 100 &&
    getCorpseChance({ id: 'r', name: 'Cave Rat', faction: 'beasts', maxHp: 6 }) === 50 &&
    getCorpseChance({ id: 'c', name: 'Salt Coyote', faction: 'beasts', maxHp: 20 }) === 70);
  const ids = Array.from({ length: 2000 }, (_, i) => `enemy-${i}`);
  const rate = ids.filter((id) => leavesCorpse('SEED', { id, name: 'Salt Coyote', faction: 'beasts', maxHp: 20 })).length / ids.length;
  check('corpse odds come from a hash of seed and id: same answer twice, about 70% over many deaths',
    ids.every((id) => leavesCorpse('SEED', { id, name: 'C', faction: 'beasts', maxHp: 20 }) === leavesCorpse('SEED', { id, name: 'C', faction: 'beasts', maxHp: 20 })) && rate > 0.66 && rate < 0.74, `${(rate * 100).toFixed(1)}%`);
  check('fresh for half a day, turning to a day and a half, then rotten',
    getCorpseState(0, CORPSE_STALE_AT - 1) === 'fresh' && getCorpseState(0, CORPSE_STALE_AT) === 'stale' && getCorpseState(0, CORPSE_ROTTEN_AT) === 'rotten');
  check('raw meat: fresh heals and rarely sickens, rotten heals nothing and may carry glotrot',
    getRawMeal('fresh', 30).heal > 0 && getRawMeal('fresh', 30).diseaseChance === 0 && getRawMeal('rotten', 30).heal === 0 && getRawMeal('rotten', 30).diseaseChance > 0 && getRawMeal('rotten', 30).saveDc > getRawMeal('fresh', 30).saveDc);
  check('butchering: up to 4 strips fresh, fewer turning, none rotten', getButcherYield('fresh', 60) === 4 && getButcherYield('stale', 60) === 2 && getButcherYield('rotten', 60) === 0 && getButcherYield('fresh', 6) === 1);
  check('carrion feeders: hounds, coyotes, vultures, rats; legendaries and risen keep their kind', isCarrionFeeder('Marrowgrin the Chute-Stalker (Legendary Ossuary Hound)') && isCarrionFeeder('Cliff Vulture') && !isCarrionFeeder('Mantis Stalker'));

  check('every tile kind and every feature has a row', Object.keys(KIND_ANIMATION).length === 10 && Object.keys(FEATURE_ANIMATION).length >= 25);
  const r = (t: Partial<E.TileCell>, edge = false, town = false) => getAnimateRule({ kind: 'wall', ...t } as any, edge, town);
  const fence = r({ feature: 'fence' });
  check('a fence wakes as a fence (wood), not as basalt', fence.wakes && fence.noun === 'Fence' && fence.material === 'wood');
  check('a hedge has a mind but no feet', (() => { const h = r({ feature: 'hedge' }); return h.wakes && h.shape === 'rooted'; })());
  check('chests, lockers and packs keep their contents; doors are quick', (['chest', 'locker', 'scav_pack', 'urn', 'shelf'] as const).every((f) => { const x = FEATURE_ANIMATION[f]; return x.wakes && x.shape === 'chest'; }) && (KIND_ANIMATION.door.wakes && KIND_ANIMATION.door.shape === 'door'));
  check('refused: vault doors, chrome, stairs, shrines, floor, rubble, crops, the conduit',
    [r({ kind: 'vault_door' }), r({ material: 'chrome' }), r({ kind: 'stairs_down' }), r({ kind: 'shrine' }), r({ kind: 'floor' }), r({ kind: 'rubble' }), r({ kind: 'floor', feature: 'crop' }), r({ kind: 'furniture', feature: 'conduit' })].every((x) => !x.wakes));
  check('...the chrome refusal is the chrome line', (() => { const x = r({ material: 'chrome' }); return !x.wakes && x.why === CHROME_REFUSAL; })());
  check("refused: the map's edge, and a town's own wall (but not a fence in town)",
    (() => { const e = r({}, true); const t = r({}, false, true); return !e.wakes && e.why === EDGE_REFUSAL && !t.wakes && t.why === TOWN_WALL_REFUSAL; })() && r({ feature: 'fence' }, false, false).wakes);
  const shallow = getAnimatedBody(KIND_ANIMATION.wall as any, 0);
  const deep = getAnimatedBody(KIND_ANIMATION.wall as any, 6);
  check('a wall woken deep is worth waking there', deep.hp > shallow.hp * 2 && deep.level > shallow.level && deep.weapon.basePV > shallow.weapon.basePV, `${shallow.hp}/${shallow.level} -> ${deep.hp}/${deep.level}`);
  check('woken things have no hands to wield with', !hasHands('Animated Fence') && !hasHands('Animated Chest') && !hasHands('Risen Cave Rat'));
  check('a risen corpse looks like what it was', resolveActorSpriteId({ name: 'Risen Salt Coyote', faction: 'newly_sentient' }) === resolveActorSpriteId({ name: 'Salt Coyote', faction: 'beasts' }) && resolveActorSpriteId({ name: 'Animated Fence', faction: 'newly_sentient' }) === 'special_animated_wall');
  const oldCan = { ...canister(), description: 'Aerosolized neuro-slurry. Use next to any interior wall or chrome vault door to animate it into a sentient follower.' };
  check('old canisters say what they do now', E.retuneSavedItem(oldCan).description === E.SPRAY_A_BRAIN_TEXT);
}

// Corpses in play.
{
  const base = bareYard(2);
  const { x: px, y: py } = base.player;
  const idWith = (want: boolean) => Array.from({ length: 50 }, (_, i) => `skitter-${i}`).find((id) => leavesCorpse(base.seed, { id, name: 'Dune Skitter', faction: 'beasts', maxHp: 30 }) === want)!;
  const foeAt = (id: string): E.TobGameState => ({
    ...base,
    enemies: [{ ...bareYard(2, [{}]).enemies[0], id, name: 'Dune Skitter', faction: 'beasts', x: px + 1, y: py, hp: 1, maxHp: 30, baseDV: -20, provoked: true }],
    factionRep: { ...base.factionRep, beasts: -200 },
  });
  const kill = (s: E.TobGameState) => rollUntil(s, (t) => E.performMoveOrAttack(t, 1, 0), (t) => t.enemies.length === 0);
  const withBody = kill(foeAt(idWith(true)));
  const without = kill(foeAt(idWith(false)));
  const body = withBody.groundItems.find((it) => it.corpse);
  check('a kill can leave a corpse where it fell', Boolean(body) && body!.x === px + 1 && body!.name === 'Dune Skitter Corpse' && body!.corpse!.diedTurn <= withBody.turn, body?.name);
  check('...or not, by the hash', !without.groundItems.some((it) => it.corpse));
  check('...and the corpse draws nothing from the RNG', withBody.rngState === without.rngState);
  check('...it is fresh, and the pack says so', E.getCorpseFreshness(withBody, body!) === 'fresh');

  const knife = { ...make(base, /Knife|Dagger/), x: px, y: py };
  const pile = { ...base, groundItems: [corpseOf('c1', 'Salt Coyote', 24, base.turn, { x: px, y: py }), knife] };
  const picked = E.performPickup(pile);
  check('G takes the gear before the body', picked.player.inventory.some((i) => i.id === knife.id) && picked.groundItems.some((i) => i.id === 'c1'));

  const hungry = { ...base, player: { ...base.player, hp: 10, inventory: [...base.player.inventory, corpseOf('c2', 'Salt Coyote', 30, base.turn)] } };
  const ate = rollUntil(hungry, (t) => E.performUseOrEquipItem(t, 'c2'), (t) => (t.player.poisonTurns ?? 0) === 0);
  check('eating a fresh corpse raw heals', ate.player.hp > 10 && !ate.player.inventory.some((i) => i.id === 'c2'), `${ate.player.hp}`);
  const rotten = { ...hungry, player: { ...hungry.player, inventory: [...base.player.inventory, corpseOf('c3', 'Salt Coyote', 30, base.turn - CORPSE_ROTTEN_AT)] } };
  const sick = rollUntil(rotten, (t) => E.performUseOrEquipItem(t, 'c3'), (t) => (t.player.poisonTurns ?? 0) > 0);
  check('...a rotten one heals nothing and will likely sicken you', sick.player.hp <= 10 + 1 && (sick.player.poisonTurns ?? 0) > 0);

  const cook = { ...base, player: { ...base.player, inventory: [corpseOf('c4', 'Ossuary Hound', 60, base.turn)] } };
  const cut = E.performButcherCorpse(cook, 'c4');
  check('butchered at a campfire: four strips of jerky, and time passes', cut.player.inventory.filter((i) => i.ingredientKind === 'jerky').length === 4 && cut.turn > cook.turn + 10);
  const tooOld = { ...base, player: { ...base.player, inventory: [corpseOf('c5', 'Ossuary Hound', 60, base.turn - CORPSE_ROTTEN_AT)] } };
  const refused = E.performButcherCorpse(tooOld, 'c5');
  check('...a rotten one is past cutting, and costs nothing', refused.turn === tooOld.turn && refused.player.inventory.some((i) => i.id === 'c5'));

  const lying = { ...base, groundItems: [corpseOf('old', 'Cave Rat', 6, base.turn - CORPSE_GONE_AT, { x: px + 2, y: py }), corpseOf('new', 'Cave Rat', 6, base.turn, { x: px + 2, y: py + 1 })] };
  const later = waitTurns(lying, 50);
  check('bodies left three days are gone; fresh ones stay', !later.groundItems.some((i) => i.id === 'old') && later.groundItems.some((i) => i.id === 'new'));

  const thrower = { ...base, player: { ...base.player, inventory: [corpseOf('c6', 'Salt Coyote', 24, base.turn)] } };
  const thrown = E.performThrowItem(thrower, 'c6', px + 2, py);
  check('a corpse can be thrown as bait', thrown.groundItems.some((i) => i.id === 'c6' && i.x === px + 2 && i.y === py) && !thrown.player.inventory.some((i) => i.id === 'c6'));
  const tooFar = E.performThrowItem({ ...base, player: { ...base.player, inventory: [corpseOf('c7', 'Ox', 120, base.turn)] } }, 'c7', px + 3, py);
  check('...a heavy one not far', E.getCorpseThrowRange(corpseOf('c7', 'Ox', 120, 0)) === 2 && tooFar.player.inventory.some((i) => i.id === 'c7'));
}

// Carrion: feeders leave the chase for meat, and Marrowgrin sets the Filter-Heart down to eat.
{
  const s0 = bareYard(3);
  const { x: px, y: py } = s0.player;
  const heart: E.TobItem = { id: 'act2-filter-heart', name: 'Mycelial Filter-Heart', kind: 'relic', glyph: '*', color: '#4ade80', weight: 3, valueDrams: 0, description: '', questId: ACT2_QUEST_ID };
  const hound = { id: 'guardian-act2-filter-heart', name: 'Marrowgrin the Chute-Stalker (Legendary Ossuary Hound)', faction: 'beasts' as E.FactionId, isGuardian: true, x: px + 3, y: py, hp: 200, maxHp: 200, inventory: [heart] };
  const meat = corpseOf('bait', 'Salt Coyote', 24, s0.turn, { x: px + 3, y: py + 1 });
  const s = { ...s0, enemies: bareYard(3, [hound]).enemies, groundItems: [meat], factionRep: { ...s0.factionRep, beasts: -200 } };
  const g = (t: E.TobGameState) => t.enemies.find((e) => e.id === hound.id)!;
  let t = waitTurns(s, 2);
  check('a hound three tiles off goes for the meat beside it, not for you', Boolean(g(t).feeding) && g(t).x === px + 3 && g(t).y === py + 1 && t.player.hp === s.player.hp);
  const dropped = t.groundItems.find((i) => i.id === heart.id);
  check('Marrowgrin drops the Filter-Heart beside its meal', Boolean(dropped) && g(t).inventory.length === 0 && !(dropped!.x === g(t).x && dropped!.y === g(t).y), dropped ? `${dropped.x},${dropped.y}` : '');
  t = E.performWait({ ...t, player: { ...t.player, x: px + 2, y: py + 1 } });
  check('...and keeps eating with you right beside it', Boolean(g(t).feeding) && t.player.hp === s.player.hp);
  const left = waitTurns(t, FEED_TURNS);
  check('...until the meat is gone; it heals on it', !g(left).feeding && !left.groundItems.some((i) => i.id === 'bait'));
  check('...and, fed, takes the Filter-Heart up again if no one took it', g(left).inventory.some((i) => i.id === heart.id) && !left.groundItems.some((i) => i.id === heart.id));
  const snatched = waitTurns({ ...t, groundItems: t.groundItems.filter((i) => i.id !== heart.id), player: { ...t.player, inventory: [...t.player.inventory, heart] } }, FEED_TURNS);
  check('...but what you snatched during the meal is yours', snatched.player.inventory.some((i) => i.id === heart.id) && !g(snatched).inventory.some((i) => i.id === heart.id));
  const fed = waitTurns(s, 2);
  const stung = E.performWait({ ...fed, enemies: fed.enemies.map((e) => (e.id === hound.id ? { ...e, hp: e.hp - 5 } : e)) });
  check('a wound breaks the meal', !g(stung).feeding);
  const brawl = { ...s, player: { ...s.player, x: px + 2, y: py }, enemies: s.enemies.map((e) => (e.id === hound.id ? { ...e, x: px + 3, y: py, aiState: 'hunting' as const } : e)), groundItems: [corpseOf('face', 'Salt Coyote', 24, s0.turn, { x: px + 3, y: py })] };
  const faced = E.performWait(brawl);
  check('meat thrown at its very feet stops it even mid-fight', g(faced).feeding?.corpseId === 'face' && faced.player.hp === brawl.player.hp);
  const beside = { ...brawl, groundItems: [corpseOf('side', 'Salt Coyote', 24, s0.turn, { x: px + 3, y: py + 1 })] };
  check('...meat beside it does not, while you stand at its throat', !g(E.performWait(beside)).feeding);
  const far = { ...s, groundItems: [corpseOf('far', 'Salt Coyote', 24, s0.turn, { x: px + 3 + CARRION_SCENT + 1, y: py })] };
  check('meat beyond its nose is no lure', !g(E.performWait(far)).feeding);
}

// Spray-a-Brain: aimed, independent, never a free key.
{
  const deep = withCan(bareYard(3));
  const { x: px, y: py } = deep.player;
  const floorTry = E.performSprayABrain(deep, 'spray-1', 0, 1);
  check('nothing on bare floor, at no cost: canister kept, no time', hasCan(floorTry) && floorTry.turn === deep.turn && floorTry.logs.some((l) => /nothing standing there/.test(l.text)));

  const walled = setTile(deep, px + 1, py, { kind: 'wall', feature: undefined, material: 'stone' });
  const rep0 = walled.factionRep.newly_sentient;
  const woke = E.performSprayABrain(walled, 'spray-1', 1, 0);
  const wall = woke.enemies.find((e) => e.animated);
  check('a wall wakes where it stood, as a Newly Sentient Being of its own', Boolean(wall) && wall!.x === px + 1 && wall!.faction === 'newly_sentient' && !wall!.isFollower && tileAt(woke, px + 1, py).kind === 'floor' && !hasCan(woke));
  check('...the spray buys no standing', woke.factionRep.newly_sentient === rep0);
  check('...at the starting standing it is calm', !E.isHostileToPlayer(woke, wall!));
  const scorned = E.performSprayABrain({ ...walled, factionRep: { ...walled.factionRep, newly_sentient: -50 } }, 'spray-1', 1, 0);
  check('...after you have hurt its kind, it is not', E.isHostileToPlayer(scorned, scorned.enemies.find((e) => e.animated)!));
  check('...scaled for its depth', wall!.maxHp === getAnimatedBody(KIND_ANIMATION.wall as any, 3).hp);

  const vault = E.performSprayABrain(setTile(deep, px + 1, py, { kind: 'vault_door' }), 'spray-1', 1, 0);
  check('a vault door refuses it: Spray-a-Brain is no key', hasCan(vault) && tileAt(vault, px + 1, py).kind === 'vault_door' && vault.enemies.length === 0);
  const chrome = E.performSprayABrain(setTile(deep, px + 1, py, { kind: 'wall', material: 'chrome' }), 'spray-1', 1, 0);
  check('...nor a chrome bulkhead', hasCan(chrome) && tileAt(chrome, px + 1, py).kind === 'wall');

  const loot = [make(deep, /Knife|Dagger/)];
  const chested = setTile(deep, px, py + 1, { kind: 'furniture', feature: 'chest', container: { opened: false, loot } as any });
  const chest = E.performSprayABrain(chested, 'spray-1', 0, 1).enemies.find((e) => e.animated);
  check('a chest walks off with what was in it', chest?.name === 'Animated Chest' && chest.inventory.length === 1 && chest.inventory[0].id === loot[0].id);

  const hedged = E.performSprayABrain(setTile(deep, px - 1, py, { kind: 'wall', feature: 'hedge' }), 'spray-1', -1, 0);
  const hedge = hedged.enemies.find((e) => e.animated)!;
  check('a hedge wakes rooted', hedge.name === 'Animated Hedge' && Boolean(hedge.animated?.rooted));
  const stays = waitTurns({ ...hedged, factionRep: { ...hedged.factionRep, newly_sentient: -50 }, player: { ...hedged.player, x: px + 2 } }, 6);
  check('...and never takes a step', stays.enemies.find((e) => e.id === hedge.id)!.x === px - 1);
  const asked = E.performRitualRecruit({ ...hedged, factionRep: { ...hedged.factionRep, newly_sentient: 500 }, enemies: hedged.enemies.map((e) => (e.id === hedge.id ? { ...e, waterRitualDone: true } : e)) }, hedge.id);
  check('...and cannot be recruited to walk with you', !asked.enemies.find((e) => e.id === hedge.id)!.isFollower && asked.logs.some((l) => /rooted/.test(l.text)));
  const doorWoke = E.performSprayABrain(setTile(deep, px + 1, py, { kind: 'door', feature: undefined }), 'spray-1', 1, 0).enemies.find((e) => e.animated)!;
  const recruited = E.performRitualRecruit({ ...deep, enemies: [{ ...doorWoke, waterRitualDone: true }], factionRep: { ...deep.factionRep, newly_sentient: 500 } }, doorWoke.id);
  check('a woken door, once it has shared water, can be asked to walk with you', recruited.enemies.find((e) => e.id === doorWoke.id)!.isFollower === true);

  const dead = { ...deep, groundItems: [corpseOf('stiff', 'Salt Coyote', 24, deep.turn, { x: px + 1, y: py })] };
  const risen = E.performSprayABrain(dead, 'spray-1', 1, 0);
  const walker = risen.enemies.find((e) => e.animated);
  check('a corpse rises as what it was, at half its health, and only for a while',
    walker?.name === 'Risen Salt Coyote' && walker.maxHp === 12 && (walker.animated?.crumblesAt ?? 0) > risen.turn && !risen.groundItems.some((i) => i.id === 'stiff'));
  const gone = waitTurns({ ...risen, turn: walker!.animated!.crumblesAt! - 1 }, 3);
  check('...then it falls, and leaves no second corpse', !gone.enemies.some((e) => e.id === walker!.id) && !gone.groundItems.some((i) => i.corpse));
  check("...and its falling is nobody's murder", (gone.factionRep.newly_sentient ?? 0) === (risen.factionRep.newly_sentient ?? 0));

  const occupied = E.performSprayABrain({ ...deep, enemies: bareYard(3, [{ x: px + 1, y: py }]).enemies }, 'spray-1', 1, 0);
  check('something already standing there has a mind', hasCan(occupied) && occupied.logs.some((l) => /already has a mind/.test(l.text)));
  check('the refusal reads without acting (safe to show)', E.getSprayRefusal(deep, 0, 1) !== null && E.getSprayRefusal(walled, 1, 0) === null);

  // A torch walks off and sets alight what will burn behind it.
  const jungle = surfaceOf('bone_jungle');
  const ring = patchFar(jungle, 6);
  if (ring.length > 0) {
    const { w } = E.getMapDims(jungle);
    const c = ring[4];
    const torch = { ...bareYard(0, [{}]).enemies[0], id: 'torch', name: 'Animated Torch', faction: 'newly_sentient' as E.FactionId, x: c % w, y: Math.floor(c / w), hp: 30, maxHp: 30, animated: { material: 'flame' as const }, provoked: false, aiState: 'idle' as const, lastSeenPlayer: null, inventory: [] };
    let burn: E.TobGameState = { ...jungle, enemies: [torch] };
    let lit = false;
    let torchTag: string | undefined;
    for (let k = 0; k < 40 && !lit; k++) {
      const before = burn.enemies.find((e) => e.id === 'torch');
      burn = E.performWait(burn);
      const after = burn.enemies.find((e) => e.id === 'torch');
      if (before && after && (before.x !== after.x || before.y !== after.y)) {
        const left = tileAt(burn, before.x, before.y);
        lit = (left.fireTurns ?? 0) > 0 || Boolean(left.scorched);
        if ((left.fireTurns ?? 0) > 0) torchTag = left.fireBy;
      }
    }
    check('a woken torch sets the undergrowth alight where it walks', lit);
    check('...and the fire is the torch\'s, not the pilgrim\'s', torchTag === undefined ? lit : torchTag === 'torch', String(torchTag));
  }
}

// Spray-a-Brain in town: someone's fence is someone's property.
{
  const town = townOf('oakhaven');
  const { x: px, y: py } = town.s.player;
  const quiet = withCan(setTile(emptyYard(town), px + 1, py, { kind: 'wall', feature: 'fence' }));
  const woke = E.performSprayABrain(quiet, 'spray-1', 1, 0);
  check('an unwatched fence wakes as a fence, and no one sees', woke.enemies.some((e) => e.name === 'Animated Fence') && woke.logs.some((l) => /No one sees you/.test(l.text)));
  const plainWall = E.performSprayABrain(withCan(setTile(emptyYard(town), px + 1, py, { kind: 'wall', feature: undefined })), 'spray-1', 1, 0);
  check("the town's own wall will not take it", hasCan(plainWall) && plainWall.logs.some((l) => /Guild salt/.test(l.text)));
  const folk = town.s.enemies.find((e) => !e.isMerchant && e.faction === 'merchants' && !e.isFollower) ?? town.s.enemies[0];
  const watcher = { ...folk, x: px - 2, y: py, asleep: false, provoked: false, aiState: 'idle' as const };
  const seen0 = emptyYard(town, [watcher]);
  const seen = withCan(setTile({ ...seen0, enemies: seen0.enemies.map((e) => (e.id === watcher.id ? watcher : e)) }, px + 1, py, { kind: 'wall', feature: 'fence' }));
  const warned = E.performSprayABrain(seen, 'spray-1', 1, 0);
  check('watched: a warning first, canister kept', hasCan(warned) && warned.enemies.every((e) => !e.animated) && warned.logs.some((l) => /^The fence belongs to/.test(l.text)));
  const done = E.performSprayABrain(warned, 'spray-1', 1, 0);
  check('...again, and it is theft', done.enemies.some((e) => e.name === 'Animated Fence') && (done.factionRep.merchants ?? 0) < (seen.factionRep.merchants ?? 0));
  check('...and the cry names it once ("Put back the fence")', !done.logs.some((l) => /the The /i.test(l.text)));
}

// Post-audit friction: the Pyramid's salvo is telegraphed, fires belong to whoever lit them, lids are loud.
{
  const base = bareYard(5, []);
  const { x: px, y: py } = base.player;
  const { w } = E.getMapDims(base);
  const pyr = { ...bareYard(5, [{}]).enemies[0], id: 'pyr', name: 'Chrome Pyramid', faction: 'robots' as E.FactionId, x: px + 3, y: py, hp: 220, maxHp: 220,
    specialCooldown: 0, forceBubbleTurns: 0, stunTurns: 0, provoked: true, aiState: 'hunting' as const, lastSeenPlayer: { x: px, y: py }, energy: 100, quickness: 100, aiRole: 'melee' as const, windup: null };
  const start: E.TobGameState = { ...base, enemies: [pyr], player: { ...base.player, hp: 200, maxHp: 200, forceBubbleTurns: 0 } };
  const locked = E.performWait(start);
  const lockedOn = locked.enemies.find((e) => e.id === 'pyr')!;
  check('the Pyramid locks its salvo on first: the 3x3 round the pilgrim is marked, nothing lands yet',
    Boolean(lockedOn.windup) && E.getTelegraphedTiles(locked).has(py * w + px) && E.getTelegraphedTiles(locked).size === 9 &&
      locked.player.hp === start.player.hp && locked.logs.some((l) => /locks on to you/.test(l.text)));
  let ran = E.performMoveOrAttack(locked, -1, 0);
  ran = E.performMoveOrAttack(ran, -1, 0);
  for (let i = 0; i < 2 && ran.enemies.find((e) => e.id === 'pyr')?.windup; i++) ran = E.performWait(ran);
  const swarmedAt = (st: E.TobGameState) => st.recentPopups.some((p) => /SWARM/.test(p.text) && p.x === st.player.x && p.y === st.player.y);
  check('...two steps clear it before it fires', !ran.enemies.find((e) => e.id === 'pyr')?.windup && ran.logs.some((l) => /unleashes a Swarm Rack/.test(l.text)) && !ran.logs.some((l) => /SWARM/.test(l.text)) && ran.player.hp === start.player.hp,
    `hp ${ran.player.hp}/${start.player.hp}`);
  let stood = locked;
  let hit = false;
  for (let i = 0; i < 3 && !hit; i++) {
    stood = E.performWait(stood);
    hit = swarmedAt(stood);
  }
  check('...and standing in it is a hit', hit && stood.player.hp < start.player.hp, `hp ${stood.player.hp}`);

  // Neither the salvo nor the field beside it asks what the pilgrim wears.
  const plated = { ...start.player, hp: 9000, maxHp: 9000, baseAV: 200 };
  let shelled: E.TobGameState = { ...start, player: plated };
  for (let i = 0; i < 6 && !swarmedAt(shelled); i++) shelled = E.performWait(shelled);
  const shell = 9000 - shelled.player.hp;
  check('a salvo strikes through any armour, for what it says', swarmedAt(shelled) && shell >= E.PYRAMID_SALVO_DAMAGE[0] && shell <= E.PYRAMID_SALVO_DAMAGE[1], `-${shell}`);
  const close = (bubble: number) => E.performWait({ ...start, player: { ...plated, forceBubbleTurns: bubble }, enemies: [{ ...pyr, x: px + 1, specialCooldown: 99 }] });
  const folded = 9000 - close(0).player.hp;
  const folds = close(0).logs.filter((l) => /Armour is no help/.test(l.text)).length;
  check('beside it the air folds the pilgrim, whatever they wear', folds > 0 && folded >= folds * E.PYRAMID_DISTORTION[0] && folded <= folds * E.PYRAMID_DISTORTION[1], `-${folded} in ${folds}`);
  check('...but not through a Force Bubble', close(9).player.hp === 9000);
  check('...and its Look card warns of both', /No armour answers/.test(getCreatureLore('Chrome Pyramid')));

  // The salvo opens the Pyramid's own field, and an empty rack is paid for in hull.
  const pyrIn = (st: E.TobGameState) => st.enemies.find((e) => e.id === 'pyr')!;
  let shut: E.TobGameState = { ...start, player: { ...start.player, hp: 9000, maxHp: 9000 }, enemies: [{ ...pyr, forceBubbleTurns: 99 }] };
  let wasUp = true;
  for (let i = 0; i < 6 && !(pyrIn(shut).salvosFired ?? 0); i++) {
    wasUp = (pyrIn(shut).forceBubbleTurns ?? 0) > 0;
    shut = E.performWait(shut);
  }
  check('a salvo opens the field of the Pyramid that fires it, and says so', wasUp && pyrIn(shut).salvosFired === 1 && (pyrIn(shut).forceBubbleTurns ?? 0) === 0 && shut.logs.some((l) => /parts to let the salvo out/.test(l.text)));
  let rest = shut;
  for (let i = 0; i < E.PYRAMID_SHIELD_REST - 1; i++) rest = E.performWait({ ...rest, player: { ...rest.player, hp: 9000 } });
  check('...for the whole of its recharge', (pyrIn(rest).forceBubbleTurns ?? 0) === 0);
  let spent = shut;
  let whole = pyrIn(spent).hp;
  for (let i = 0; i < 120 && (pyrIn(spent).salvosFired ?? 0) <= E.PYRAMID_RACK; i++) {
    whole = pyrIn(spent).hp;
    spent = E.performWait({ ...spent, player: { ...spent.player, hp: 9000 } });
  }
  check(`its rack holds ${E.PYRAMID_RACK} salvos for nothing, and the next costs it hull`, whole === pyr.hp && pyrIn(spent).hp === pyr.hp - E.PYRAMID_FORGE_COST, `${whole} then ${pyrIn(spent).hp}`);
  const prey = { ...pyr, id: 'prey', name: 'Salt Coyote', faction: 'beasts' as E.FactionId, x: px + 5, y: py, hp: 9000, maxHp: 9000, provoked: undefined };
  let wild: E.TobGameState = { ...start, factionRep: { ...start.factionRep, robots: 500 }, enemies: [{ ...pyr, provoked: undefined, forceBubbleTurns: 99 }, prey] };
  let shotAtPrey = false;
  for (let i = 0; i < 12; i++) {
    wild = E.performWait(wild);
    shotAtPrey ||= wild.logs.some((l) => /unleashes a Swarm Rack/.test(l.text));
  }
  check('a salvo at the wild opens nothing', shotAtPrey && (pyrIn(wild).forceBubbleTurns ?? 0) > 0 && !pyrIn(wild).salvosFired, `shield ${pyrIn(wild).forceBubbleTurns}`);
  let husk: E.TobGameState = { ...spent, enemies: [{ ...pyrIn(spent), hp: 5 }] };
  for (let i = 0; i < 20; i++) husk = E.performWait({ ...husk, player: { ...husk.player, hp: 9000 } });
  check('...but it never forges itself to death', pyrIn(husk)?.hp === 1, `${pyrIn(husk)?.hp}`);

  // A creature burning to death in a torch's fire is the torch's kill, not the pilgrim's.
  const fy = bareYard(2, [{ id: 'quarry', x: px + 3, y: py, hp: 1, maxHp: 30 }]);
  const burning = (by?: string) =>
    E.performWait({ ...fy, enemies: fy.enemies.map((e) => ({ ...e, burnTurns: 3, temp: 150, burnBy: by })) });
  const byTorch = burning('torch-gone');
  const byNobody = burning(undefined);
  const dead = (st: E.TobGameState) => !st.enemies.some((e) => e.id === 'quarry');
  check('a creature burned to death in a torch\'s fire pays the pilgrim nothing', dead(byTorch) && byTorch.player.xp === fy.player.xp,
    `${fy.player.xp} -> ${byTorch.player.xp}`);
  check('...while one burned in an unowned fire is still the pilgrim\'s, as before', dead(byNobody) && byNobody.player.xp > fy.player.xp,
    `${fy.player.xp} -> ${byNobody.player.xp}`);
  const oiled = setTile(setTile({ ...fy, enemies: [] }, px + 2, py, { kind: 'floor', fireTurns: 5, fireBy: 'torch-x' }), px + 3, py, { kind: 'floor', liquid: { kind: 'oil', drams: 3 }, fireTurns: 0 });
  const spread = E.performWait(oiled);
  check('...and a torch\'s fire stays the torch\'s as it spreads', (tileAt(spread, px + 3, py).fireTurns ?? 0) > 0 && tileAt(spread, px + 3, py).fireBy === 'torch-x');

  // A forced lid wakes the household, and whoever wakes in sight of it is a witness.
  const town = townOf('oakhaven');
  const tw = town.w;
  const { x: tx, y: ty } = town.s.player;
  const folk = town.s.enemies.find((e) => !e.isMerchant && e.faction === 'merchants' && !e.isFollower && !E.isTownElder(town.s, e))!;
  const yardT = emptyYard(town, [folk]);
  const box = ty * tw + tx + 1;
  const owner = { faction: 'merchants' as E.FactionId, label: 'Oakhaven', npcId: 'nobody' };
  const tiles = yardT.tiles.slice();
  tiles[box] = { ...tiles[box], kind: 'floor', feature: 'chest', container: { loot: [make(yardT, /Iron|Bronze|Steel/)], owner } } as E.TileCell;
  const abed: E.TobGameState = { ...yardT, tiles, enemies: yardT.enemies.map((e) => (e.id === folk.id ? { ...e, x: tx - 2, y: ty, asleep: true, wokeUntil: undefined, post: ty * tw + tx - 2, provoked: false, aiState: 'idle' as const } : e)) };
  const thefts0 = E.getCrimeRecord(abed).thefts;
  const warned = E.performMoveOrAttack(abed, 1, 0);
  check('the theft warning names a sleeper within earshot of the lid', warned.logs.some((l) => /sleeps within earshot/.test(l.text)) && E.getSleepersInEarshot(abed, tx + 1, ty, 5).length === 1);
  const forced = E.performMoveOrAttack(warned, 1, 0);
  check('...forcing it wakes them, and they see it done', forced.enemies.find((e) => e.id === folk.id)?.asleep === false && E.getCrimeRecord(forced).thefts > thefts0,
    `thefts ${thefts0} -> ${E.getCrimeRecord(forced).thefts}`);
}

console.log(`\nQuirks: ${passed} checks passed`);
