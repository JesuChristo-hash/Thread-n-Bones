/** Stuns and freezing cost the pilgrim the turns they name, once, with a guard after. Run: npx tsx scripts/check-tob-held.ts */
import * as E from '../src/utils/tobEngine';

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? ` (${detail})` : ''}`);
}

const base = E.createInitialTobState('HELD');
base.enemies = [];
const { w } = E.getMapDims(base);
const at = base.player.y * w + base.player.x;
const withP = (patch: Partial<E.TobActor>, s = base): E.TobGameState => ({ ...s, player: { ...s.player, ...patch } });
const said = (s: E.TobGameState, re: RegExp): number => s.logs.filter((l) => re.test(l.text)).length;
/** Turns one wait costs beyond the wait itself. */
const lost = (before: E.TobGameState, after: E.TobGameState): number => after.turn - before.turn - 1;

// 1. The turns named are the turns lost.
for (const n of [1, 2, 3]) {
  const s = withP({ stunTurns: n });
  const r = E.performWait(s);
  check(`A ${n}-turn stun costs ${n}`, lost(s, r) === n, `${lost(s, r)}`);
  check('...and leaves nothing behind', (r.player.stunTurns ?? 0) === 0 && r.player.freezeTurns === 0 && r.player.energy >= 100);
}
const icy = withP({ freezeTurns: 3 });
const thawed = E.performWait(icy);
check('A 3-turn freeze costs 3', lost(icy, thawed) === 3, `${lost(icy, thawed)}`);
check('The log says so, and says when it ends', said(thawed, /frozen stiff, and lose 3 turns/) === 1 && said(thawed, /You can move again/) === 1);
const both = withP({ freezeTurns: 2, stunTurns: 3 });
check('A stun and a freeze together cost the longer, not the sum', lost(both, E.performWait(both)) === 3);
check('A free pilgrim loses nothing', lost(base, E.performWait(base)) === 0);

// 2. The guard: exactly HOLD_GUARD_TURNS actions, whatever is thrown.
{
  let s = E.performWait(withP({ stunTurns: 2 }));
  let free = 0;
  for (let i = 0; i < 20; i++) {
    const hit = withP({ stunTurns: 2 }, s);
    const r = E.performWait(hit);
    if (lost(hit, r) > 0) break;
    s = r;
    free++;
  }
  check(`Nothing holds again for ${E.HOLD_GUARD_TURNS} turns, and then it can`, free === E.HOLD_GUARD_TURNS, `${free}`);
}
{
  const gas = { ...base.tiles[at], gasTurns: 60, gasKind: 'sleep' as const, gasDmg: 0 };
  let s = withP({ attrs: { ...base.player.attrs, tou: 1 } }, { ...base, tiles: base.tiles.map((t, i) => (i === at ? gas : t)) });
  const start = s.turn;
  let acted = 0;
  while (s.turn - start < 40) {
    s = E.performWait(s);
    acted++;
  }
  check('Standing in sleep gas cannot lock a feeble pilgrim down', acted >= 25 && acted < s.turn - start, `${acted} actions in ${s.turn - start} turns`);
}
{
  let s = withP({ temp: -120 });
  const start = s.turn;
  let holds = 0;
  for (let i = 0; i < 20; i++) {
    const r = E.performWait(s);
    if (lost(s, r) > 0) holds++;
    s = r;
  }
  check('A body chilled to the floor freezes, and not over and over', holds >= 1 && holds <= 2, `${holds} holds in ${s.turn - start} turns`);
}

// 3. Creatures get those turns, and can kill with them.
{
  const spot = [-1, 1].find((dx) => base.tiles[at + dx].kind === 'floor') ?? 1;
  const tiles = base.tiles.map((t, i) => (i === at + spot ? { ...t, kind: 'floor' as const, liquid: null } : t));
  const foe = {
    ...structuredClone(E.createInitialTobState('HELD').enemies[0]), id: 'brute', name: 'Brute', x: base.player.x + spot, y: base.player.y, hp: 900, maxHp: 900,
    faction: 'predators', isMerchant: false, isFollower: false, provoked: true, asleep: false, npcService: undefined, energy: 0, quickness: 100,
    aiState: 'hunting', lastSeenPlayer: { x: base.player.x, y: base.player.y },
    naturalWeapon: { name: 'Fist', diceCount: 3, diceSides: 6, basePV: 30, maxPV: 40, hitBonus: 60 },
  } as unknown as E.TobActor;
  const arena = { ...base, tiles, enemies: [foe] };
  const hurt = (patch: Partial<E.TobActor>): number => 5000 - E.performWait(withP({ hp: 5000, maxHp: 5000, ...patch }, structuredClone(arena))).player.hp;
  const plain = hurt({});
  const held = hurt({ stunTurns: 3 });
  check('Foes strike while the pilgrim is held', plain > 0 && held > plain * 2, `${plain} against ${held}`);
  const dead = E.performWait(withP({ hp: 1, stunTurns: 3 }, structuredClone(arena)));
  check('Dying while held ends the run and the hold', dead.gameOver && said(dead, /You can move again/) === 0);
}

// 4. Creatures keep their own count, and the rules never touch the dice of a free pilgrim.
{
  const npc = { ...structuredClone(E.createInitialTobState('HELD').enemies[0]), stunTurns: 3, freezeTurns: 2 };
  const r = E.performWait({ ...base, enemies: [npc] });
  check('A creature still counts its own stun down', r.enemies[0].stunTurns === 2 && r.enemies[0].freezeTurns === 1, `${r.enemies[0].stunTurns}, ${r.enemies[0].freezeTurns}`);
}

// 5. The tonics that settle the nerves.
for (const eff of ['cortex_grounding', 'normality_phial']) {
  const tpl = E.ITEM_TEMPLATES.find((t) => t.consumableEffect === eff);
  if (!tpl) {
    check(`${eff} is in the catalogue`, false);
    continue;
  }
  const s = withP({ inventory: [{ ...tpl, id: 'x', x: 0, y: 0 } as unknown as E.TobItem] });
  const r = E.performUseOrEquipItem(s, 'x');
  check(`${tpl.name} braces for the ${E.HOLD_GUARD_TURNS} turns it says`, E.getBracedTurns(r) === E.HOLD_GUARD_TURNS && lost(r, E.performWait(withP({ stunTurns: 2 }, r))) === 0, `${E.getBracedTurns(r)}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
