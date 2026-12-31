/**
 * Personal grudges cool, marked blows go through most of the plate, the Daily world is one world, and an axe is an axe.
 * Run: npx tsx scripts/check-tob-grudges.ts
 */
import * as E from '../src/utils/tobEngine';
import { resolveItemSpriteKey } from '../src/utils/tob/tobItemSprites';
import { TURNS_PER_DAY } from '../src/utils/tob/tobTime';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

type S = E.TobGameState;
const DAYS = E.PERSONAL_GRUDGE_DAYS;

// ── 1. A trader struck, then left alone ──────────────────────────────────────
{
  let s: S = E.createInitialTobState('GRUDGE-1');
  const mark = s.enemies.find((e) => e.isMerchant && E.canTradeWith(s, e))!;
  const at = (st: S) => st.enemies.find((e) => e.id === mark.id)!;
  // A real blow from beside them, with standing enough that their people still bear the pilgrim no grudge.
  const wrong = (st: S): S => {
    const { w } = E.getMapDims(st);
    const m = at(st);
    const [dx, dy] = [[-1, 0], [1, 0], [0, -1], [0, 1]].find(([x, y]) => E.isWalkableTile(st.tiles[(m.y + y) * w + m.x + x].kind) && !st.enemies.some((e) => e.x === m.x + x && e.y === m.y + y))!;
    return E.performMoveOrAttack({
      ...st, factionRep: { ...st.factionRep, merchants: 400 },
      enemies: st.enemies.map((e) => (e.id === mark.id ? { ...e, hp: 9000, maxHp: 9000 } : e)),
      player: { ...st.player, x: m.x + dx, y: m.y + dy, hp: 9000, maxHp: 9000 },
    }, -dx, -dy, true);
  };
  // Away over the world map and back in, `days` later, by the game's own way out and in.
  const awayFor = (st: S, days: number): S => {
    // Staged: out of everyone's sight, which the way out asks for.
    const out = E.performExitToOverworld({ ...st, visible: new Uint8Array(st.visible.length) });
    check('...the way out is open', out.viewMode === 'overworld');
    return E.performEnterZone({ ...out, turn: out.turn + Math.round(days * TURNS_PER_DAY) });
  };
  s = wrong(s);
  check('Wronged, they are hostile and will not trade', E.isHostileToPlayer(s, at(s)) && !E.canTradeWith(s, at(s)));
  check('The Look card says how long', E.getPersonalGrudgeDays(s, at(s)) === DAYS && E.describePersonalGrudge(DAYS).includes(`${DAYS} days`), E.describePersonalGrudge(DAYS));
  const early = awayFor(s, DAYS - 1);
  check('Back too soon, they have not forgotten', Boolean(at(early).provoked));
  const later = awayFor(s, DAYS);
  check(`After ${DAYS} days they let it go, and trade`, !at(later).provoked && E.canTradeWith(later, at(later)) && later.logs.some((l) => /has let it go/.test(l.text)));
  const again = wrong(later);
  check('A new wrong starts the days over', E.getPersonalGrudgeDays(again, at(again)) === DAYS);

  const saved = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;
  check('A save keeps the day it began', at(saved).provokedAt === at(s).provokedAt && !at(awayFor(saved, DAYS)).provoked);
  const undated = { ...s, enemies: s.enemies.map((e) => ({ ...e, provokedAt: undefined })) };
  const old = awayFor(undated, 9);
  check('An older save’s grudge is dated on arrival, and cools from there', Boolean(at(old).provoked) && !at(awayFor(old, DAYS)).provoked);

  const refused = awayFor({ ...s, enemies: s.enemies.map((e) => (e.id === mark.id ? { ...e, tradeRefused: true } : e)) }, DAYS);
  check('Whoever swore off your trade is calm, and still will not trade', !at(refused).provoked && !E.canTradeWith(refused, at(refused)));
  const hated = { ...s, factionRep: { ...s.factionRep, [mark.faction]: -400 } };
  check('While their people hate you, nothing cools', Boolean(at(awayFor(hated, DAYS)).provoked) && E.getPersonalGrudgeDays(hated, at(hated)) === null);
  const oath = { ...s, player: { ...s.player, oathbreaker: true } };
  check('Nor for an Oathbreaker', Boolean(at(awayFor(oath, DAYS)).provoked));
  const bounty = { ...at(s), id: 'bounty-1' };
  check('Nor in a warden riding a bounty', !E.canGrudgeCool(s, bounty));
}

// ── 2. One Daily world ───────────────────────────────────────────────────────
{
  const zone = process.env.TZ;
  const seeds = ['Pacific/Kiritimati', 'UTC', 'America/Los_Angeles'].map((tz) => ((process.env.TZ = tz), E.getDailyTobSeed()));
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
  check('The Daily seed is the same in every time zone', new Set(seeds).size === 1, seeds[0]);
}

// ── 3. The oldest weapons carry no class: everything must read it off the name ─
for (const [name, cls, weight, sprite] of [
  ['Folded Carbide Battleaxe', 'axe', 7, 'axe'], ['Fullerite Battleaxe', 'axe', 7, 'axe'], ['Bone Cleaver', 'axe', 7, 'axe'],
  ['Bronze Dagger', 'short_blade', 2, 'dagger'], ['Iron Short Sword', 'short_blade', 2, 'dagger'], ['Crysteel Dagger', 'short_blade', 2, 'dagger'],
] as const) {
  const it = E.createItemFromTemplate({ nextId: 1 } as S, E.ITEM_TEMPLATES.find((t) => t.name === name)!);
  check(`${name} fights, weighs and looks like what it is`, E.inferWeaponClass(it) === cls && E.getItemWeight(it) === weight && resolveItemSpriteKey(it) === sprite, `${cls}, ${E.getItemWeight(it)}, ${resolveItemSpriteKey(it)}`);
}

// ── 4. What the Look card says of a marked blow ──────────────────────────────
check('"Only a third" is the rule', E.MARKED_BLOW_AV === 3 && /only a third/.test(E.MARKED_BLOW_NOTE));

console.log(`\nGrudges: ${passed} checks passed.`);
