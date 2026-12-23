/**
 * Act III groundwork: the Sultans' later deeds and the water-lease (own stream, never the run's), an explicit
 * boss id (only the Cherub reaps, names and breaks Act I), telegraphs that know when they land, and the
 * Deep Sump landmark, charted only on ground that has never been cached.
 * Run: npx tsx scripts/check-tob-act3-groundwork.ts
 */
import * as E from '../src/utils/tobEngine';
import { getKnownLeaseFragments, getLaterDeeds } from '../src/utils/tob/tobDeeds';
import { getOverworldArtKey } from '../src/utils/tob/tobOverworldArt';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

const reload = (s: E.TobGameState): E.TobGameState =>
  E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;
const descend = (s: E.TobGameState): E.TobGameState => {
  const w = E.getMapDims(s).w;
  const at = s.tiles.findIndex((c) => c.kind === 'stairs_down');
  return E.performStairs({ ...s, player: { ...s.player, x: at % w, y: Math.floor(at / w) } }, 'down');
};
const enterAt = (s: E.TobGameState, x: number, y: number): E.TobGameState =>
  E.performEnterZone({ ...(s.viewMode === 'local' ? E.performExitToOverworld(s) : s), owX: x, owY: y });

// ── 1. Later deeds and the lease ─────────────────────────────────────────────
{
  const seeds = Array.from({ length: 40 }, (_, i) => `DEEDS-${i}`);
  let shapeOk = true;
  let repeats = 0;
  let nameLeaks = 0;
  let fragmentsOk = true;
  let titleSpread = new Set<number>();
  for (const seed of seeds) {
    const s = E.createInitialTobState(seed);
    const lease = s.lease!;
    const signer = s.sultans.find((x) => x.index === lease.signerIdx)!;
    const signerLease = getLaterDeeds(signer).filter((d) => d.kind === 'lease');
    if (lease.signerIdx !== 3 || signerLease.length !== 1 || signerLease[0].leaseFragment !== undefined) shapeOk = false;
    const holders = new Set(lease.fragmentHolders);
    if (holders.size !== 3 || holders.has(lease.signerIdx)) shapeOk = false;
    titleSpread.add(lease.fragmentHolders[0]);
    const favours: string[] = [];
    for (const x of s.sultans) {
      const later = getLaterDeeds(x);
      if (later.filter((d) => d.kind === 'favour').length !== 2) shapeOk = false;
      for (const d of later) {
        if (d.kind === 'favour') favours.push(d.text.slice(`${x.name} ${x.epithet}`.length));
        if (d.text.includes(lease.name)) nameLeaks += 1;
        if (d.leaseFragment !== undefined) {
          const want = [lease.title, `"${lease.head}"`, `"${lease.tail}"`][d.leaseFragment];
          if (!d.text.includes(want) || lease.fragmentHolders[d.leaseFragment] !== x.index) fragmentsOk = false;
        }
      }
      if (new Set(later.map((d) => d.key)).size !== later.length) shapeOk = false;
    }
    repeats += favours.length - new Set(favours).size;
  }
  check('Every Sultan has two later favours; the Fourth signs the lease, the other three keep one fragment each', shapeOk);
  check('No favour is told twice in a run', repeats === 0, `${repeats} repeats over ${seeds.length} runs`);
  check("No single deed names the Counter-Signatory whole", nameLeaks === 0);
  check('Each fragment carries its own part (title, head, tail) and sits with the Sultan the lease says', fragmentsOk);
  check('Who holds the title fragment varies between runs', titleSpread.size === 3, [...titleSpread].join(','));

  const a = E.createInitialTobState('DEEDS-SAME');
  const b = E.createInitialTobState('DEEDS-SAME');
  check('The same seed lays the same deeds and lease', JSON.stringify([a.sultans, a.lease]) === JSON.stringify([b.sultans, b.lease]));

  // Layering draws from its own stream: nothing the run rolls moves.
  const bare: E.TobGameState = { ...a, sultans: a.sultans.map(({ laterDeeds: _ld, ...rest }) => rest), lease: undefined };
  const before = JSON.stringify([bare.rngState, bare.nextId, bare.enemies, bare.groundItems, bare.tiles, bare.overworld]);
  const layered = { ...bare };
  E.layerLaterDeeds(layered);
  check(
    'Laying the deeds moves no roll, id, creature, item or tile',
    JSON.stringify([layered.rngState, layered.nextId, layered.enemies, layered.groundItems, layered.tiles, layered.overworld]) === before,
  );
  check(
    '...and leaves the shrine deeds and every older field as they were',
    JSON.stringify(layered.sultans.map(({ laterDeeds: _ld, ...r }) => r)) === JSON.stringify(bare.sultans),
  );
  check('...and lays exactly what a fresh run of the seed has', JSON.stringify([layered.sultans, layered.lease]) === JSON.stringify([a.sultans, a.lease]));

  // An old save without them gains them on load; a save that has them keeps them.
  const old = reload(bare);
  check('An old save gains the deeds and lease on load, the same as a fresh run', JSON.stringify([old.sultans, old.lease]) === JSON.stringify([a.sultans, a.lease]));
  check('...and a reload keeps them unchanged', JSON.stringify([reload(old).sultans, reload(old).lease]) === JSON.stringify([a.sultans, a.lease]));

  const fragKeys = a.sultans.flatMap((x) => getLaterDeeds(x)).filter((d) => d.leaseFragment !== undefined);
  check(
    'Known fragments are read from lore keys',
    getKnownLeaseFragments(a.sultans, []).length === 0 &&
      getKnownLeaseFragments(a.sultans, fragKeys.slice(0, 2).map((d) => d.key)).length === 2 &&
      getKnownLeaseFragments(a.sultans, fragKeys.map((d) => d.key)).join() === '0,1,2',
  );
}

// ── 2. Boss identity ─────────────────────────────────────────────────────────
{
  check(
    'A boss with no id is the Cherub (old saves); a Cistern-Mind is not',
    E.isCherub({ isBoss: true }) && E.isCherub({ isBoss: true, bossId: 'cherub' }) && !E.isCherub({ isBoss: true, bossId: 'cistern_mind' }) && !E.isCherub({}),
  );
  const s0 = E.createInitialTobState('ACT3-BOSS');
  const spire = s0.overworld.find((t) => t.landmarkId === 'spindle_spire')!;
  let z = enterAt(s0, spire.x, spire.y);
  for (let d = 1; d <= 5; d++) z = descend(z);
  const cherub = z.enemies.find((e) => e.isBoss)!;
  check('The Sanctum spawns its Cherub with its id', cherub?.bossId === 'cherub');
  const stripped = { ...z, enemies: z.enemies.map((e) => (e.isBoss ? { ...e, bossId: undefined } : e)) };
  check('An old save\'s Cherub is given its id on load', reload(stripped).enemies.find((e) => e.isBoss)?.bossId === 'cherub');

  // Another boss beside the pilgrim: hostile, but it never raises the Reaping.
  const { w } = E.getMapDims(z);
  const p = z.player;
  const tiles = z.tiles.slice();
  for (let y = p.y - 3; y <= p.y + 3; y++) for (let x = p.x - 3; x <= p.x + 4; x++) tiles[y * w + x] = { kind: 'floor', glyphVariant: 0 } as E.TileCell;
  const arena = (id: E.BossId): E.TobGameState => ({
    ...z,
    tiles,
    enemies: [{ ...cherub, id: 'boss', bossId: id, x: p.x + 1, y: p.y, specialCooldown: 99, reapCooldown: 0, hp: 999, maxHp: 999 }],
    player: { ...p, hp: 900, maxHp: 900 },
  });
  let mind = arena('cistern_mind');
  let ch = arena('cherub');
  let mindRaised = false;
  let cherubRaised = false;
  for (let i = 0; i < 12; i++) {
    mind = E.performWait(mind);
    ch = E.performWait(ch);
    if (mind.enemies[0]?.windup) mindRaised = true;
    if (ch.enemies[0]?.windup) cherubRaised = true;
  }
  check('Only the Cherub raises the Gilded Reaping', cherubRaised && !mindRaised);
  check('Any boss is still hostile to the pilgrim', E.isHostileToPlayer(mind, mind.enemies[0]));
  const fresh = arena('cistern_mind');
  let killed: E.TobGameState = { ...fresh, enemies: [{ ...fresh.enemies[0], hp: 1, baseAV: 0, baseDV: -50 }] };
  for (let i = 0; i < 6 && killed.enemies.some((e) => e.id === 'boss'); i++) killed = E.performMoveOrAttack(killed, 1, 0);
  const won = killed.enemies.every((e) => e.id !== 'boss');
  check(
    'Felling another boss does not break the Cherub, end Act I or drop the Chrome Halberd',
    won && !killed.cherubBroken && !killed.victory && !killed.groundItems.some((it) => /Chrome Halberd/.test(it.name)),
    `${won}`,
  );
}

// ── 3. Telegraphs know when they land ────────────────────────────────────────
{
  check('A wind-up without a strike time lands the turn after (old saves)', E.getStrikeTurn({ turn: 10 }) === 11 && E.getStrikeTurn({ turn: 10, firesAt: 13 }) === 13);
  const s0 = E.createInitialTobState('QUIRKS-1', { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  const { x: px, y: py } = s0.player;
  const w = E.getMapDims(s0).w;
  const tiles = s0.tiles.map((t, i) =>
    Math.abs((i % w) - px) <= 4 && Math.abs(Math.floor(i / w) - py) <= 4 ? { ...t, kind: 'floor', liquid: null, feature: undefined, container: undefined } : t,
  ) as E.TileCell[];
  const pyr = {
    ...s0.enemies[0], id: 'pyr', name: 'Chrome Pyramid', faction: 'robots' as E.FactionId, x: px + 3, y: py, hp: 220, maxHp: 220,
    specialCooldown: 0, forceBubbleTurns: 0, stunTurns: 0, provoked: true, aiState: 'hunting' as const, lastSeenPlayer: { x: px, y: py },
    energy: 100, quickness: 100, aiRole: 'melee' as const, windup: null, isMerchant: false, isFollower: false,
  };
  let s: E.TobGameState = { ...s0, depth: 5, tiles, enemies: [pyr] };
  s = E.performWait(s);
  const lock = s.enemies[0].windup!;
  const seen1 = E.getTelegraphs(s)[0];
  check('The Swarm Rack lock records when it fires', Boolean(lock) && lock.firesAt === lock.turn + E.PYRAMID_LOCK_TURNS, JSON.stringify(lock && { turn: lock.turn, firesAt: lock.firesAt }));
  check('...and the pilgrim is told two moves', seen1?.movesLeft === 2 && seen1.tiles.length === 9);
  s = E.performWait(s);
  check('...then one', E.getTelegraphs(s)[0]?.movesLeft === 1);
  s = E.performWait(s);
  check('...then it lands and the marks clear', E.getTelegraphs(s).length === 0 && s.logs.some((l) => /unleashes a Swarm Rack/.test(l.text)));
  // An old lock without a strike time still fires, a turn after it was raised.
  let legacy: E.TobGameState = { ...s0, depth: 5, tiles, turn: 50, enemies: [{ ...pyr, windup: { turn: 49, tiles: [py * w + px] } }] };
  legacy = E.performWait(legacy);
  check('An old save\'s lock fires on its next turn', legacy.logs.some((l) => /unleashes a Swarm Rack/.test(l.text)));
}

// ── 4. The Deep Sump ─────────────────────────────────────────────────────────
{
  let clean = true;
  let wet = 0;
  const runs = 20;
  for (let i = 0; i < runs; i++) {
    const s = E.createInitialTobState(`SUMP-${i}`);
    const at = E.pickDeepSumpTile(s)!;
    const t = s.overworld.find((o) => o.x === at.x && o.y === at.y)!;
    if (!at || t.settlementId || t.landmarkId || t.historicSiteSultanIdx !== undefined || t.biome === 'settlement') clean = false;
    if (Math.max(Math.abs(at.x - s.owX), Math.abs(at.y - s.owY)) <= 1) clean = false;
    if (['fungal_marshes', 'brine_reef', 'salt_canyons', 'river'].includes(t.originBiome ?? t.biome)) wet += 1;
    if (Object.keys(s.zoneCache).some((k) => k.startsWith(`${at.x}:${at.y}:`))) clean = false;
  }
  check('No run places the Deep Sump at worldgen', Array.from({ length: 5 }, (_, i) => E.createInitialTobState(`SUMP-${i}`)).every((s) => !s.overworld.some((t) => t.landmarkId === 'deep_sump')));
  check('Its site is never a town, landmark, Sultan site, the pilgrim\'s ground or anywhere cached', clean);
  check('...and is low wet ground', wet === runs, `${wet}/${runs}`);

  // Walk onto the chosen tile and cache it: the Sump moves elsewhere and never into seen ground.
  const s0 = E.createInitialTobState('SUMP-SEEN');
  const first = E.pickDeepSumpTile(s0)!;
  check('The pick is the same every time it is asked', JSON.stringify(E.pickDeepSumpTile(s0)) === JSON.stringify(first));
  const visited = E.performExitToOverworld(enterAt(s0, first.x, first.y));
  const second = E.pickDeepSumpTile(visited)!;
  check('Ground the pilgrim has seen is never chosen', second && (second.x !== first.x || second.y !== first.y), `${first.x},${first.y} -> ${second?.x},${second?.y}`);

  const view = (s: E.TobGameState) => ({ tiles: s.overworld, width: 100, height: 100, cols: E.OW_W, rows: E.OW_H, seed: s.seed }) as never;
  const charted = { ...visited };
  const prevOw = visited.overworld;
  const ok = E.chartDeepSump(charted);
  const sumpTile = charted.overworld.find((t) => t.landmarkId === 'deep_sump');
  check('Charting puts it on the map, named, copy-on-write', ok && sumpTile?.name === 'The Deep Sump' && !prevOw.some((t) => t.landmarkId === 'deep_sump'));
  check('...once only', E.chartDeepSump(charted) && charted.overworld.filter((t) => t.landmarkId === 'deep_sump').length === 1);
  check('...and the terrain layer redraws for it', getOverworldArtKey(view(visited)) !== getOverworldArtKey(view(charted)));
  check('...and it survives a reload', reload(charted).overworld.some((t) => t.landmarkId === 'deep_sump' && t.x === second.x && t.y === second.y));
}

console.log(`\n${passed} checks passed`);
