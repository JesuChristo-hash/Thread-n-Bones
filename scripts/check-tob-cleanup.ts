/**
 * Item and wall checks for Caverns of Tob (Post-Phase 23 cleanup, pre-Phase 24 retune): no weapon or armour is
 * beaten in every way by a cheaper one, old saves pick up every retune, the Ontological Anchor lives in the
 * Floating slot, and a forced blow never chews through a wall that getWallDig turns away.
 * Run with `npx tsx scripts/check-tob-cleanup.ts`.
 */
import * as E from '../src/utils/tobEngine';
import { isRustProne } from '../src/utils/tob/tobRust';
import { isActorNormalityAnchored } from '../src/utils/tob/tobChrono';
import { getBodyRegions } from '../src/utils/tob/tobEquipment';
import { seatFloatingGear } from '../src/utils/tob/tobBuilds';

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
// Every retuned item by name first, so a failure names it; then the whole catalogue, which must be clean.
for (const row of E.ITEM_RETUNES) {
  const beaten = dominators(tpl(row.name));
  check(`${row.name} is not beaten in every way by a cheaper item`, beaten.length === 0, beaten.map((b) => b.name).join(', '));
}
const nowDominated = GEAR.filter((t) => dominators(t).length > 0).map((t) => `${t.name} <= ${dominators(t).map((b) => b.name).join('/')}`);
check('no weapon or armour is beaten in every way by a cheaper one', nowDominated.length === 0, `${GEAR.length} checked${nowDominated.length ? `; ${nowDominated.join(', ')}` : ''}`);
const rustAware = GEAR.filter((t) => dominators(t, true).length > 0).map((t) => t.name);
check('nor when rust immunity counts as a merit', rustAware.length === 0, rustAware.join(', '));
check('eighteen items carry a retune row', E.ITEM_RETUNES.length === 18 && new Set(E.ITEM_RETUNES.map((r) => r.name)).size === 18);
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

  // Every row, through a real save: an old copy of each item in the pack, on the ground and in a chest.
  const olds = E.ITEM_RETUNES.filter((r) => r.name !== 'Ontological Anchor').map((r) => oldCopy(r.name, `all-${r.name}`));
  const tiles = s.tiles.slice();
  const chestAt = tiles.findIndex((t) => t.kind === 'floor');
  tiles[chestAt] = { ...tiles[chestAt], container: { loot: olds.map((o) => ({ ...o, id: `chest-${o.id}` })), opened: true } };
  const every: S = {
    ...s,
    tiles,
    groundItems: olds.map((o) => ({ ...o, id: `ground-${o.id}`, x: 3, y: 3 })),
    player: { ...s.player, inventory: [...s.player.inventory, ...olds] },
  };
  const loaded = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(every).payload)))!;
  const caught = (it: any) => {
    const row = E.ITEM_RETUNES.find((r) => r.name === it.name)!;
    return row.fields.every(([f, , nv]) => it[f] === nv);
  };
  const packed = loaded.player.inventory.filter((i) => i.id.startsWith('all-'));
  check('every retuned item catches up in the pack', packed.length === olds.length && packed.every(caught), `${packed.length} items`);
  check('and on the ground', loaded.groundItems.filter((i) => i.id.startsWith('ground-')).every(caught));
  const chest = loaded.tiles[chestAt].container!.loot;
  check('and inside a chest', chest.length === olds.length && chest.every(caught));
  const twice = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(loaded).payload)))!;
  check('every retune applies once and only once', JSON.stringify(twice.player.inventory) === JSON.stringify(loaded.player.inventory) && JSON.stringify(twice.tiles[chestAt]) === JSON.stringify(loaded.tiles[chestAt]));
  const sharpened = { ...oldCopy('Freezing Ray', 'mod-ray'), name: 'Sharpened Freezing Ray', maxPV: 11 };
  const keptMod = E.retuneSavedItem(sharpened);
  check('a modded Freezing Ray keeps its own PV cap and takes the new text', keptMod.maxPV === 11 && /PV cap 12/.test(keptMod.description ?? ''));
}

// ── 3. The Ontological Anchor floats ───────────────────────────────────────────
{
  const anchorTpl = tpl('Ontological Anchor');
  check('the Anchor is worn in the Floating slot', anchorTpl.slot === 'floating');
  check('the Anchor never rusts', !isRustProne(anchorTpl));
  const s0 = E.createInitialTobState('CLEANUP-ANCHOR');
  const floatPart = s0.player.bodyParts.find((bp) => bp.slot === 'floating');
  check('a new body has a Floating Nearby slot that cannot be struck off', Boolean(floatPart) && floatPart!.severable === false && floatPart!.label === 'Floating Nearby');
  const regions = getBodyRegions(s0.player.bodyParts);
  check('the diagram files it under Floating', regions.find((r) => r.id === 'floating')!.parts.length === 1);

  const anchor = E.createItemFromTemplate({ nextId: 9000 }, anchorTpl);
  const armsBefore = s0.player.bodyParts.filter((bp) => bp.slot === 'arm').map((bp) => bp.equipped?.id ?? null);
  const avBefore = E.getActorAV(s0.player);
  const held: S = { ...s0, player: { ...s0.player, inventory: [...s0.player.inventory, anchor] } };
  const worn = E.performUseOrEquipItem(held, anchor.id);
  const seat = worn.player.bodyParts.find((bp) => bp.slot === 'floating')!;
  check('equipping puts it in the Floating slot', seat.equipped?.id === anchor.id && !worn.player.inventory.some((i) => i.id === anchor.id));
  check('it leaves the arms as they were', JSON.stringify(worn.player.bodyParts.filter((bp) => bp.slot === 'arm').map((bp) => bp.equipped?.id ?? null)) === JSON.stringify(armsBefore));
  check('it anchors the wearer and adds no AV', isActorNormalityAnchored(worn.player) && E.getActorAV(worn.player) === avBefore);
  const reloaded = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(worn).payload)))!;
  const reSeat = reloaded.player.bodyParts.filter((bp) => bp.slot === 'floating');
  check('a save keeps it floating, once', reSeat.length === 1 && reSeat[0].equipped?.id === anchor.id && isActorNormalityAnchored(reloaded.player));
  const off = E.performUnequipPart(reloaded, 'floating');
  check('unequipping returns it to the pack', !off.player.bodyParts.some((bp) => bp.equipped?.id === anchor.id) && off.player.inventory.some((i) => i.id === anchor.id) && !isActorNormalityAnchored(off.player));

  // A save from before: no Floating part, an Anchor (old stats) worn on each arm.
  const oldAnchor = (id: string) => ({ ...anchor, id, slot: 'arm', av: 1, description: E.ITEM_RETUNES.find((r) => r.name === 'Ontological Anchor')!.fields.find(([f]) => f === 'description')![1] });
  const oldParts = s0.player.bodyParts
    .filter((bp) => bp.slot !== 'floating')
    .map((bp) => (bp.id === 'r_arm' ? { ...bp, equipped: oldAnchor('anchor-r') } : bp.id === 'l_arm' ? { ...bp, equipped: oldAnchor('anchor-l') } : bp));
  const legacy: S = { ...s0, player: { ...s0.player, bodyParts: oldParts as any } };
  const up = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(legacy).payload)))!;
  const ups = up.player.bodyParts;
  const anchorsWorn = ups.filter((bp) => bp.equipped?.isOntologicalAnchor);
  const anchorsPacked = up.player.inventory.filter((i) => i.isOntologicalAnchor);
  check('an old save gains a Floating slot', ups.filter((bp) => bp.slot === 'floating').length === 1);
  check('an Anchor worn on an arm moves into it', anchorsWorn.length === 1 && anchorsWorn[0].slot === 'floating' && anchorsWorn[0].equipped!.slot === 'floating');
  check('a second Anchor goes to the pack, not lost or doubled', anchorsPacked.length === 1 && anchorsWorn.length + anchorsPacked.length === 2 && anchorsWorn[0].equipped!.id !== anchorsPacked[0].id);
  check('both arms are free again', ups.filter((bp) => bp.slot === 'arm').every((bp) => !bp.equipped));
  check('the moved Anchor takes the new stats', anchorsWorn[0].equipped!.av === 0 && /Floating slot/.test(anchorsWorn[0].equipped!.description ?? ''));
  const upTwice = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(up).payload)))!;
  check('loading again changes nothing', JSON.stringify(upTwice.player.bodyParts) === JSON.stringify(up.player.bodyParts) && upTwice.player.inventory.length === up.player.inventory.length);
  const beast = seatFloatingGear([{ id: 'maw', label: 'Maw', slot: 'face', severable: false, severed: false, regrowTurns: 0, equipped: null }], []);
  check('a body with no torso gets no Floating slot', beast.parts.length === 1);
}

// ── 4. Forced blows: only getWallDig walls give, and only through damageWallTile ─────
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
  // Whole chrome turns a plain pick unless a strong arm (Strength 20) is behind it.
  const weakPick = withPickaxe(withEast(base, { material: 'chrome', wallHp: 48, maxWallHp: 48 }, 14));
  const weakBlow = E.performMoveOrAttack(weakPick, 1, 0, true);
  check('a pickaxe in a weak arm leaves chrome whole, costs no time and says why', weakBlow.tiles[IDX].wallHp === 48 && weakBlow.turn === weakPick.turn && weakBlow.logs.some((l) => /Strength 20/.test(l.text)));
  const weakCracked = withPickaxe(withEast(base, { material: 'chrome', wallHp: 40, maxWallHp: 48 }, 14));
  check('...but works chrome that acid or a charge has cracked', hammer(weakCracked, 40).tiles[IDX].kind === 'rubble');
  const pickChrome = withPickaxe(withEast(base, { material: 'chrome', wallHp: 48, maxWallHp: 48 }, 20));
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
