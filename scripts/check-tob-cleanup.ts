/**
 * Post-Phase 23 cleanup checks for Caverns of Tob: the six retuned items are no longer beaten in every way by
 * something cheaper (and no other item became so), old saves pick up the retune, and a forced blow never chews
 * through a wall that getWallDig turns away. Run with `npx tsx scripts/check-tob-cleanup.ts`.
 */
import * as E from '../src/utils/tobEngine';
import { isRustProne } from '../src/utils/tob/tobRust';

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
const tpl = (name: string) => {
  const t = E.ITEM_TEMPLATES.find((x) => x.name === name);
  if (!t) throw new Error(`no template ${name}`);
  return t as any;
};

// ── 1. Dominance ────────────────────────────────────────────────────────────────
// B beats A in every way: same kind, slot and weapon class, no dearer, and at least as good on every stat
// (weapons: PV, PV cap, average damage, to-hit; armour: AV, DV; both: every bonus and flag, and lighter or equal).
const GEAR = (E.ITEM_TEMPLATES as any[]).filter((t) => t.kind === 'weapon' || t.kind === 'armor');
const BONUSES = ['maBonus', 'wilBonus', 'intBonus', 'fovBonus', 'egoBonus', 'touBonus', 'strBonus', 'agiBonus', 'moveSpeedBonus', 'quicknessBonus', 'aimBonus', 'wayfinding', 'volley'];
const FLAGS = ['canDismember', 'isVibro', 'offhand', 'respirator', 'thermalResist', 'isPickaxe', 'grantsExtraHands', 'powerCell', 'isRanged'];
const cls = (t: any) => (t.kind === 'weapon' ? E.inferWeaponClass(t) : '');
const avgDmg = (t: any) => ((t.diceCount ?? 1) * ((t.diceSides ?? 4) + 1)) / 2 + (t.dmgBonus ?? 0);
function statVector(t: any, rustAware: boolean): number[] {
  const v: number[] =
    t.kind === 'weapon' ? [t.basePV ?? 4, t.maxPV ?? (t.basePV ?? 4) + 2, avgDmg(t), t.hitBonus ?? 0] : [t.av ?? 0, t.dv ?? 0];
  for (const b of BONUSES) v.push(t[b] ?? 0);
  for (const f of FLAGS) v.push(t[f] ? 1 : 0);
  v.push(-E.getItemWeight({ ...t, id: 'probe' }));
  if (rustAware) v.push(isRustProne(t) ? 0 : 1);
  return v;
}
function dominators(a: any, rustAware = false): any[] {
  const va = statVector(a, rustAware);
  return GEAR.filter((b) => {
    if (b === a || b.kind !== a.kind || b.slot !== a.slot || cls(b) !== cls(a) || b.valueDrams > a.valueDrams) return false;
    if (b.disguiseFaction || b.isOntologicalAnchor) return false;
    const vb = statVector(b, rustAware);
    return vb.every((x, i) => x >= va[i]) && (vb.some((x, i) => x > va[i]) || b.valueDrams < a.valueDrams);
  });
}
const SIX = ['Brine-Salt Sabre', 'Coral Flensing Axe', 'Marrow Jaw-Axe', 'Obsidian Sun-Axe', 'Carbide Plate', 'Flawless Crysteel Shardmail'];
for (const n of SIX) {
  const beaten = dominators(tpl(n));
  check(`${n} is not beaten in every way by a cheaper item`, beaten.length === 0, beaten.map((b) => b.name).join(', '));
}
// Older items still dominated before this pass. The list may shrink but must never grow.
const KNOWN_DOMINATED = new Set([
  'Carbide Longsword', 'Electrobow', 'Freezing Ray', 'Snapjaw Visage', 'Ape-Fur Mantle', 'Templar Tabard',
  'Automaton Chassis Shell', 'Ontological Anchor', 'Crysteel Visored Helm', 'Crysteel Brigandine',
  'Crysteel Lamellar Cape', 'Dune Carbine',
]);
const nowDominated = GEAR.filter((t) => dominators(t).length > 0).map((t) => t.name as string);
const fresh = nowDominated.filter((n) => !KNOWN_DOMINATED.has(n));
check('no item newly beaten in every way', fresh.length === 0, fresh.join(', '));
const names = (E.ITEM_TEMPLATES as any[]).map((t) => t.name);
check('item names stay unique', new Set(names).size === names.length, `${names.length} items`);

// ── 2. Templates match the retune table, and old saves catch up ────────────────
for (const row of E.ITEM_RETUNES) {
  const t = tpl(row.name);
  check(`${row.name} template carries its new values`, row.kind === t.kind && row.fields.every(([f, , nv]) => t[f] === nv));
}
{
  const s = E.createInitialTobState('CLEANUP-RETUNE');
  // Copies as an older build made them: the old base values.
  const oldCopy = (name: string, id: string): any => {
    const row = E.ITEM_RETUNES.find((r) => r.name === name)!;
    const it: any = { ...tpl(name), id };
    for (const [f, ov] of row.fields) it[f] = ov;
    return it;
  };
  const sabre = oldCopy('Brine-Salt Sabre', 'old-sabre');
  const moddedCoral = { ...oldCopy('Coral Flensing Axe', 'old-coral'), name: 'Counterweighted Coral Flensing Axe', hitBonus: 1 };
  const plate = oldCopy('Carbide Plate', 'old-plate');
  const shard = { ...oldCopy('Flawless Crysteel Shardmail', 'old-shard'), rusted: true };
  const sun = oldCopy('Obsidian Sun-Axe', 'old-sun');
  const legacy: S = { ...s, player: { ...s.player, inventory: [...s.player.inventory, sabre, moddedCoral, plate, shard, sun] } };
  const back = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(legacy).payload)))!;
  const find = (id: string) => back.player.inventory.find((i) => i.id === id) as any;
  check('an old Brine-Salt Sabre gains its +3 to hit', find('old-sabre').hitBonus === 3);
  check('an old Obsidian Sun-Axe becomes 1d12 with PV cap 13', find('old-sun').diceSides === 12 && find('old-sun').maxPV === 13 && find('old-sun').valueDrams === 110);
  check('an old Carbide Plate weighs 10', find('old-plate').weight === 10 && E.getItemWeight(find('old-plate')) === 10);
  check('an old Shardmail reaches AV 7 and keeps its rust', find('old-shard').av === 7 && find('old-shard').rusted === true);
  const coral = find('old-coral');
  check('a modded copy keeps the mod-set field and takes the rest', coral.hitBonus === 1 && coral.weight === 5.5 && coral.valueDrams === 52, `hit ${coral.hitBonus}`);
  const again = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(back).payload)))!;
  check('retuning twice changes nothing', JSON.stringify(again.player.inventory) === JSON.stringify(back.player.inventory));
  const fresher = E.retuneSavedItem({ ...tpl('Brine-Salt Sabre'), id: 'new' });
  check('a fresh copy is left as is', fresher.hitBonus === 3);
  check('a similar name is not retuned', E.retuneSavedItem({ ...tpl('Brine-Salt Sabre'), name: 'Brine-Salt Sabreline', hitBonus: 1, id: 'x' } as any).hitBonus === 1);
}

// ── 3. Forced blows: only getWallDig walls give, and only through damageWallTile ─────
const base = E.createInitialTobState('CLEANUP-WALLS');
const X = 10;
const Y = 10;
const IDX = Y * E.MAP_W + X + 1;
function withEast(s: S, cell: Partial<E.TileCell>, str?: number): S {
  const t = s.tiles.slice();
  t[IDX] = { kind: 'wall', liquid: null, glyphVariant: 0, ...cell } as E.TileCell;
  const attrs = str === undefined ? s.player.attrs : { ...s.player.attrs, str };
  return {
    ...s,
    tiles: t,
    player: { ...s.player, x: X, y: Y, attrs },
    enemies: s.enemies.filter((e) => !(e.x === X + 1 && e.y === Y)),
  };
}
function hammer(s: S, times: number): S {
  let cur = s;
  for (let i = 0; i < times && ['wall', 'pillar', 'vault_door', 'door'].includes(cur.tiles[IDX].kind); i++) {
    cur = E.performMoveOrAttack(cur, 1, 0, true);
  }
  return cur;
}
const withPickaxe = (s: S): S => {
  const parts = s.player.bodyParts.map((bp) => ({ ...bp }));
  const hand = parts.find((bp) => bp.id === 'r_hand')!;
  hand.equipped = { ...tpl('Mining Pickaxe'), id: 'pick' };
  return { ...s, player: { ...s.player, bodyParts: parts } };
};
{
  const chrome = withEast(base, { material: 'chrome', wallHp: 48, maxWallHp: 48 });
  check('a chrome bulkhead is not workable by hand', E.getWallDig(chrome, chrome.tiles[IDX], X + 1, Y) === null);
  const after = hammer(chrome, 80);
  check('eighty forced blows leave a chrome bulkhead whole', after.tiles[IDX].kind === 'wall' && after.tiles[IDX].wallHp === 48);
  check('a refused blow costs no time', after.turn === chrome.turn && after.player.energy === chrome.player.energy);
  check('the refusal says why', after.logs.some((l) => /chrome bulkhead does not so much as scratch/.test(l.text)));

  const brute = withEast(base, { material: 'chrome', wallHp: 48, maxWallHp: 48 }, 30);
  check('even a huge arm cannot chew chrome', hammer(brute, 80).tiles[IDX].wallHp === 48);

  const stone = withEast(base, { material: 'stone', wallHp: 24, maxWallHp: 24 });
  check('a whole stone wall does not give to bare blows', hammer(stone, 80).tiles[IDX].wallHp === 24);
  const unset = withEast(base, {});
  const unsetAfter = hammer(unset, 80);
  check('a wall with no HP set is not smashed on the old 34-HP scale', unsetAfter.tiles[IDX].kind === 'wall' && unsetAfter.tiles[IDX].wallHp === undefined);

  const pillar = withEast(base, { kind: 'pillar' });
  check('a pillar never gives', hammer(pillar, 80).tiles[IDX].kind === 'pillar');
  check('getWallSmashRefusal ignores open ground', E.getWallSmashRefusal({ kind: 'floor', liquid: null, glyphVariant: 0 } as E.TileCell) === null);

  // The digging that was allowed still works, on damageWallTile's scale.
  const pickChrome = withPickaxe(chrome);
  const once = E.performMoveOrAttack(pickChrome, 1, 0, true);
  check('a pickaxe chips chrome on the 48-HP scale', once.tiles[IDX].kind === 'wall' && (once.tiles[IDX].wallHp ?? 48) < 48 && once.tiles[IDX].maxWallHp === 48);
  check('a pickaxe breaks chrome through to rubble', hammer(pickChrome, 40).tiles[IDX].kind === 'rubble');
  const salt = withEast(base, { material: 'salt', wallHp: 6, maxWallHp: 14 });
  const saltDug = hammer(salt, 12);
  check('a cracked salt wall still digs to rubble', saltDug.tiles[IDX].kind === 'rubble');
  const vault = withEast(base, { kind: 'vault_door', material: 'chrome', wallHp: 28, maxWallHp: 28 });
  const vaultOnce = E.performMoveOrAttack(vault, 1, 0, true);
  check('a vault door still takes slow blows', (vaultOnce.tiles[IDX].wallHp ?? 28) < 28 && vaultOnce.turn >= vault.turn);
  const door = withEast(base, { kind: 'door' });
  const doorDone = hammer(door, 20);
  check('a shut door still smashes to floor', doorDone.tiles[IDX].kind === 'floor');
}

console.log(`\n${passed} checks passed.`);
