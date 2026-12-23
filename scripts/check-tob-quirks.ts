/**
 * Phase 2 (Qud-style quirk), batch 1: companion orders and a dominated host among its kind.
 * - Companions cycle follow -> hold -> stand down; standing down they strike only the marked foe.
 * - Companions leave a runaway hunt's quarry alone unless it is marked.
 * - A dominated host's own kind treat the pilgrim as one of theirs, until wronged; bosses and guardians never.
 * Run: npx tsx scripts/check-tob-quirks.ts
 */
import * as E from '../src/utils/tobEngine';
import { areActorsHostile, isKinOfHost } from '../src/utils/tob/tobFactions';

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

console.log(`\nQuirks: ${passed} checks passed`);
