/**
 * What wounds leave behind, foul air, digging claws, and the recoiler for sale: each reached the way a pilgrim
 * reaches it (a blow taken, a wall broken, a stall visited), never set by hand. The vents' countdown is checked in
 * check-tob-act3-sump.ts, which walks the Sump.
 * Run: npx tsx scripts/check-tob-foul-air.ts
 */
import * as E from '../src/utils/tobEngine';
import { getClawsProfile } from '../src/utils/tob/tobMutations';

let passed = 0;
let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (ok) passed++;
  else failed++;
  (ok ? console.log : console.error)(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
}
type S = E.TobGameState;
const reload = (s: S): S => E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;
const said = (s: S, re: RegExp): boolean => s.logs.some((l) => re.test(l.text));
const base = E.createInitialTobState('FOUL-AIR');
const W = E.getMapDims(base).w;
const X = 20;
const Y = 20;

/** A stone-walled room, x 14-26 by y 14-26, on stratum -`depth` of nowhere in particular, with nobody in it. */
function room(depth: number, seed = 'FOUL-AIR', owX = base.owX): S {
  const tiles = base.tiles.map((t, i) => {
    const x = i % W;
    const y = Math.floor(i / W);
    const open = x >= 14 && x <= 26 && y >= 14 && y <= 26;
    return { ...t, kind: open ? 'floor' : 'wall', material: open ? undefined : 'stone', liquid: null, container: undefined, feature: undefined, civicWater: false } as E.TileCell;
  });
  const p = base.player;
  return { ...base, seed, owX, depth, tiles, explored: new Uint8Array(base.explored).fill(1), visible: new Uint8Array(base.visible).fill(1), enemies: [], groundItems: [], player: { ...p, x: X, y: Y, hp: 9999, maxHp: 9999, waterDrams: 50, attrs: { ...p.attrs, tou: 8 } } };
}
const tpl = (name: string) => E.ENEMY_TEMPLATES.find((t) => t.name === name)!;
function foe(s: S, name: string, x: number, y: number, patch: Partial<E.TobActor> = {}): S {
  const made = E.buildTemplateEnemy({ ...s }, tpl(name), x, y, 1);
  return { ...s, enemies: [...s.enemies, { ...made, provoked: true, ...patch }] };
}
const wearing = (s: S, name: string): S => {
  const it = { ...E.ITEM_TEMPLATES.find((t) => t.name === name)!, id: `w-${name}` } as E.TobItem;
  let done = false;
  return { ...s, player: { ...s.player, bodyParts: s.player.bodyParts.map((bp) => (!done && bp.slot === it.slot ? ((done = true), { ...bp, equipped: it }) : bp)) } };
};
const waitN = (s: S, n: number): S => {
  for (let i = 0; i < n; i++) s = E.performWait({ ...s, player: { ...s.player, hp: 9999 } });
  return s;
};

// ── 1. Wounds ────────────────────────────────────────────────────────────────
for (const [name, taint] of Object.entries(E.WOUND_TAINT)) {
  check(`${name} is a creature of the world`, Boolean(tpl(name)));
  let s = foe(room(1), name, X + 1, Y, { hp: 9999, maxHp: 9999 });
  let at = 0;
  for (let i = 1; i <= 400 && !at; i++) {
    s = waitN(s, 1);
    if (taint.condition ? E.hasCondition(s.player, taint.condition) : E.getStatDrain(s.player, taint.drain!) > 0) at = i;
  }
  check(`...and its blows leave ${taint.condition ?? `${taint.drain} drain`}`, at > 0, `after ${at} turns`);
  if (taint.drain) {
    s = waitN(s, 900);
    check('...no deeper than the limit', E.getStatDrain(s.player, taint.drain) === E.WOUND_DRAIN_MAX, `${E.getStatDrain(s.player, taint.drain)}`);
  }
  check('...and the Look card says so', new RegExp(taint.drain ? taint.drain.toUpperCase() : 'Salt-Palsy|Ash-Lung|Glowcrust').test(E.getWoundNote(name)), E.getWoundNote(name));
}
{
  const masked = waitN(foe(wearing(room(1), 'Filter Respirator Mask'), 'Kiln Penitent', X + 1, Y, { hp: 9999, maxHp: 9999 }), 400);
  check('A respirator keeps kiln-ash out', !E.hasCondition(masked.player, 'ash_lung'));
  const pufferMasked = waitN(foe(wearing(room(1), 'Filter Respirator Mask'), 'Spore Puffer', X + 1, Y, { hp: 9999, maxHp: 9999 }), 120);
  check('A respirator keeps Spore Puffer spores out', !E.hasCondition(pufferMasked.player, 'glowcrust'));
  let puff = foe(room(1), 'Spore Puffer', X + 1, Y, { hp: 9999, maxHp: 9999 });
  for (let i = 0; i < 200 && !E.hasCondition(puff.player, 'glowcrust'); i++) puff = waitN(puff, 1);
  check('A Spore Puffer cloud infects with Glowcrust onset', E.hasCondition(puff.player, 'glowcrust', 'onset'));
  const puffRooted = waitN(puff, E.CONDITION_ONSET_TURNS + 2);
  const calmPuffer = { ...E.buildTemplateEnemy({ ...puffRooted }, tpl('Spore Puffer'), X + 2, Y, 1), provoked: false };
  check(
    'Rooted Glowcrust calms the Spore Hive (unprovoked)',
    puffRooted.player.bodyParts.some((bp) => bp.equipped?.isFungus) &&
      E.isHostileToPlayer(puff, calmPuffer) &&
      !E.isHostileToPlayer(puffRooted, calmPuffer)
  );
  check('A legendary or named one counts as its base', E.getWoundNote('Old Nipper (Brine Crab)') !== '' && E.getWoundNote('Chrome Templar Squire') === '');
}

// ── 2. Brine and smoke ───────────────────────────────────────────────────────
{
  let sick = 0;
  const n = 400;
  const skin = { ...base.player.inventory.find((i) => E.isVesselItem(i))!, liquidKind: 'brackish_water' as const, liquidDrams: 9 };
  for (let k = 0; k < n; k++) {
    const r = room(1);
    let s: S = { ...r, rngState: 1000 + k * 7919, player: { ...r.player, inventory: [skin], attrs: { ...r.player.attrs, tou: 16 } } };
    s = E.performDrinkVessel(s, skin.id);
    if (k === 0) check('The drink prompt names the risk', said(s, /Salt-Palsy/));
    s = E.performDrinkVessel(s, skin.id, true);
    if (E.hasCondition(s.player, 'salt_palsy')) sick++;
  }
  check('A dram of brine now and then leaves Salt-Palsy', sick > 0 && sick / n < E.BRINE_PALSY_CHANCE * 2, `${sick} in ${n}`);

  let coughs = 0;
  let masked = 0;
  for (let k = 0; k < 150; k++) {
    const r = room(1);
    const lit = (s: S): S => {
      const tiles = s.tiles.slice();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1]]) tiles[(Y + dy) * W + X + dx] = { ...tiles[(Y + dy) * W + X + dx], feature: 'witchwood_tree', fireTurns: 2 } as E.TileCell;
      return { ...s, rngState: 77 + k * 104729, tiles };
    };
    if (E.hasCondition(waitN(lit(r), 4).player, 'ash_lung')) coughs++;
    if (E.hasCondition(waitN(lit(wearing(r, 'Filter Respirator Mask')), 4).player, 'ash_lung')) masked++;
  }
  check('Standing beside what burns out can leave Ash-Lung, and a respirator stops it', coughs > 0 && coughs < 75 && masked === 0, `${coughs} in 150, ${masked} masked`);
}

// ── 3. What is behind the wall ───────────────────────────────────────────────
/** Breaks the wall east of the room with a pickaxe, as a wall one blow from falling. */
function breach(depth: number, owX: number, door: boolean): S {
  const r = wearing(room(depth, 'FOUL-AIR', owX), 'Mining Pickaxe');
  const i = Y * W + 27;
  const tiles = r.tiles.slice();
  tiles[i] = { ...tiles[i], kind: door ? 'vault_door' : 'wall', material: door ? 'chrome' : 'stone', wallHp: 1, maxWallHp: 24 } as E.TileCell;
  return E.performMoveOrAttack({ ...r, tiles, player: { ...r.player, x: 26 } }, 1, 0, true);
}
const kindsIn = (s: S): Set<string> => new Set(s.tiles.map((t) => E.getGasKind(t)).filter(Boolean) as string[]);
const N = 45;
const vaults = Array.from({ length: N }, (_, k) => breach(1, k, true));
const asleep = vaults.filter((s) => kindsIn(s).has('sleep'));
check('Some sealed vaults breathe out sleep gas, most do not', asleep.length >= N * 0.15 && asleep.length <= N * 0.55, `${asleep.length} of ${N}`);
check('...and it is said when it happens', asleep.every((s) => said(s, /vault breathes out/)));
check('...the same vault every time', kindsIn(breach(1, asleep[0].owX, true)).has('sleep'));
check('...and the cloud stays inside walls', asleep.every((s) => s.tiles.every((t) => !E.getGasKind(t) || E.isWalkableTile(t.kind))));
const deep = Array.from({ length: N }, (_, k) => breach(E.FIREDAMP_MIN_DEPTH, k, false));
const damp = deep.filter((s) => kindsIn(s).has('flammable'));
check('Now and then a broken stone wall lets out firedamp', damp.length > 0 && damp.length <= N * 0.3, `${damp.length} of ${N}`);
check('...but never on the first stratum or the surface', ![0, 1].some((d) => Array.from({ length: N }, (_, k) => breach(d, k, false)).some((s) => kindsIn(s).size > 0)));
{
  const s = damp[0];
  const cloud = s.tiles.map((t, i) => (E.getGasKind(t) === 'flammable' ? i : -1)).filter((i) => i >= 0);
  check('Firedamp hurts nobody by itself', waitN(s, 1).player.hp === 9999 && !E.isFoulAirFor(s.player, s.tiles[cloud[0]]));
  const lit = E.performWait({ ...s, player: { ...s.player, burnTurns: 2 } });
  let all = lit;
  let burnt = new Set(cloud.filter((i) => (lit.tiles[i].fireTurns ?? 0) > 0));
  for (let k = 0; k < 5; k++) {
    all = waitN(all, 1);
    for (const i of cloud) if ((all.tiles[i].fireTurns ?? 0) > 0) burnt = burnt.add(i);
  }
  check('...until someone alight stands in it: then all of it goes up', burnt.size === cloud.length, `${burnt.size} of ${cloud.length} tiles`);
  let gone = s;
  for (let k = 0; k < E.CLOUDS.firedamp.turns + 1; k++) gone = waitN(gone, 1);
  check('...and unlit it thins out', kindsIn(gone).size === 0);
}
{
  const s = asleep[0];
  // The blow that opens the vault is one turn; the breath that follows it costs the rest.
  const lost = asleep.map((q) => q.turn - base.turn - 1);
  check('Sleep gas costs a feeble pilgrim turns', lost.some((n) => n >= 2) && lost.every((n) => n <= 2), `${lost.join(',')}`);
  const mask = wearing(s, 'Filter Respirator Mask');
  const m2 = waitN(mask, 3);
  check('...and a respirator none', m2.turn - mask.turn === 3);
  // The only fog left lies past the broken door.
  const past = { ...s, player: { ...s.player, x: 15, y: 15 }, explored: new Uint8Array(s.explored).map((v, i) => (i === Y * W + 28 ? 0 : v)) };
  const reason = E.getAutoExploreStopReason(past);
  check('Auto-explore will not walk into it, and says why', E.getAutoExploreStep(past) === null && /stops at sleep gas.*thins out within \d+ turn/.test(reason), reason);
}

// ── 4. The puffer's sac ──────────────────────────────────────────────────────
{
  const s0 = foe(room(1), 'Spore Puffer', X + 1, Y, { hp: 1, provoked: true });
  let s = s0;
  for (let k = 0; k < 20 && s.enemies.length > 0; k++) s = E.performMoveOrAttack(s, 1, 0, true);
  check('Killing a Spore Puffer bursts it', kindsIn(s).has('poison') && said(s, /sac bursts/));
  const here = s.tiles[Y * W + X + 1];
  check('...into air that hurts the pilgrim', E.isFoulAirFor(s.player, here));
  const body = (faction: string) => ({ ...s.player, isPlayer: false, faction }) as E.TobActor;
  check('...but not machines, slime, the dead or its own kind', !['robots', 'oozes', 'undead', 'hive'].some((f) => E.isFoulAirFor(body(f), here)) && E.isFoulAirFor(body('beasts'), here));
  const pal = { ...body('player'), id: 'pal', name: 'Pal', isFollower: true, x: X + 1, y: Y, hp: 90, maxHp: 90, energy: 0 } as E.TobActor;
  let out = -1;
  let c: S = { ...s, enemies: [pal] };
  for (let k = 0; k < 4 && out < 0; k++) {
    c = waitN(c, 1);
    const q = c.enemies.find((e) => e.id === 'pal')!;
    if (!E.isFoulAirFor(q, c.tiles[q.y * W + q.x])) out = k;
  }
  check('A companion walks out of it', out >= 0, `${out + 1} turns`);
  const hurt = waitN({ ...s, player: { ...s.player, x: X + 1 } }, 1);
  check('...the pilgrim who stays is poisoned', hurt.player.poisonTurns > 0 && hurt.player.hp < 9999);
}

// ── 5. Claws ─────────────────────────────────────────────────────────────────
{
  const def = E.MUTATION_DEFS.burrowing_claws;
  const born = E.createInitialTobState('CLAWS', { ...E.DEFAULT_BUILD, genotype: 'mutant', mutations: ['burrowing_claws'] });
  check('A pilgrim can be born with Burrowing Claws', born.player.mutations.includes('burrowing_claws') && E.hasDiggingClaws(born.player));
  const bare = { ...born.player, bodyParts: born.player.bodyParts.map((bp) => (bp.slot === 'hand' ? { ...bp, equipped: null } : bp)) };
  const claw = E.getActorWeapons(bare)[0];
  const one = getClawsProfile(1);
  check('...and strikes with them empty-handed', claw.name === 'digging claws', claw.name);
  check('The words match the rule', def.summary.includes(`: ${one.dig} a blow`) && def.summary.includes(`1d${one.diceSides}, PV ${one.basePV}`) && getClawsProfile(2).dig === one.dig + 1);
  const armless = { ...bare, bodyParts: bare.bodyParts.map((bp) => (bp.slot === 'hand' ? { ...bp, severed: true } : bp)) };
  check('No hands, no digging', !E.hasDiggingClaws(armless));
}

// ── 6. The recoiler ──────────────────────────────────────────────────────────
{
  const on = (s: S) => s.enemies.flatMap((e) => (e.shopStock ?? []).filter((i) => i.reprogrammable).map((i) => ({ npc: e, item: i })));
  let sold = 0;
  let most = 0;
  let kept = true;
  let found: { s: S; npc: E.TobActor; item: E.TobItem } | undefined;
  for (let k = 0; k < 10; k++) {
    let run = E.performExitToOverworld({ ...E.createInitialTobState(`RECOIL-${k}`), enemies: [] });
    let here = 0;
    for (const t of run.overworld.filter((o) => o.settlementId)) {
      const s = E.performEnterZone({ ...run, owX: t.x, owY: t.y });
      const hit = on(s);
      here += hit.length;
      if (hit[0]) found = { s, ...hit[0] };
      run = E.performExitToOverworld({ ...s, enemies: [] });
    }
    if (here > 0) sold++;
    most = Math.max(most, here);
  }
  check('One stall in a run sells the Reprogrammable Recoiler, and only one', most === 1 && sold === 10, `${sold} of 10 runs, most ${most}`);
  const { s, item } = found!;
  kept = on(reload(s)).length === 1 && reload(s).recoilerStocked === true;
  check('...and it is still there after a reload', kept);
  check('No loot table holds one', !E.ITEM_TEMPLATES.some((t) => t.name === E.RECOILER_NAME));
  check('The words match the price of a jump', item.description.includes(`${E.RECOILER_CELLS} Energy Cells`));
  const cells = (q: S): number => q.player.ammoPool?.cell ?? 0;
  const have = (n: number): S => ({ ...s, enemies: [], player: { ...s.player, inventory: [item], ammoPool: { arrow: 0, slug: 0, cell: n } } });
  const imprinted = E.performImprintRecoiler(have(5), item.id);
  const same = E.performTriggerImprintedRecoiler(imprinted, item.id);
  check('Recoiling to where you stand does nothing and costs nothing', cells(same) === 5 && said(same, /already standing/));
  const away = reload(E.performExitToOverworld(imprinted));
  const there = E.performTriggerImprintedRecoiler({ ...away, owX: away.owX + (away.owX > 5 ? -3 : 3) }, item.id);
  check('A jump brings you back and burns its cells', there.viewMode === 'local' && there.owX === s.owX && there.owY === s.owY && cells(there) === 5 - E.RECOILER_CELLS, `${cells(there)} left`);
  const poor = E.performTriggerImprintedRecoiler({ ...away, player: { ...away.player, ammoPool: { arrow: 0, slug: 0, cell: 1 } } }, item.id);
  check('Without the cells it stays put and says what it needs', poor.viewMode === 'overworld' && said(poor, /needs 2 Energy Cells/));
}

console.log(`\nFoul air: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
