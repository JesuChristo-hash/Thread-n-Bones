/**
 * Phase 23 checks for Caverns of Tob: body regions, container windows, dialogue and trade gating,
 * and targeted rust. Run with `npx tsx scripts/check-tob-phase23.ts`; exits non-zero on the first failed check.
 */
import { readFileSync } from 'node:fs';
import { isCommittedLf } from './tobSourceEol';
import * as E from '../src/utils/tobEngine';
import { getBodyRegions, getPackSection, PACK_SECTIONS, BODY_REGIONS } from '../src/utils/tob/tobEquipment';
import {
  RUST_REPAIR_COST,
  canScourRust,
  getRustPenalty,
  getRustTouchChance,
  isRustProne,
  pickRustTarget,
} from '../src/utils/tob/tobRust';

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
  return t;
};
/** A fresh item without touching the state's RNG or id counter used by the checks. */
let fakeId = 0;
const make = (name: string): E.TobItem => ({ ...(tpl(name) as unknown as E.TobItem), id: `p23-${++fakeId}` });

// ── 1. Pure helpers ─────────────────────────────────────────────────────────────
for (const f of ['tobRust.ts', 'tobEquipment.ts']) {
  const src = readFileSync(new URL(`../src/utils/tob/${f}`, import.meta.url), 'utf8');
  check(`${f} is LF only`, isCommittedLf(`src/utils/tob/${f}`));
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check(`${f} never calls Math.random`, !/Math\.random\s*\(/.test(code));
  check(`${f} has no runtime tobEngine import`, !/^import (?!type)[^;]*from '\.\.\/tobEngine'/m.test(src));
}

// ── 2. Body regions grow with the body ──────────────────────────────────────────
{
  const plain = getBodyRegions(E.buildBodyParts([]));
  check('diagram has the ten regions in order', plain.map((r) => r.label).join(',') === BODY_REGIONS.map((r) => r.label).join(',') && plain.length === 10);
  const count = (rs: ReturnType<typeof getBodyRegions>, id: string) => rs.find((r) => r.id === id)!.parts.length;
  check('a plain body has two hands and one pair of feet', count(plain, 'hands') === 2 && count(plain, 'feet') === 1 && count(plain, 'missile') === 1);
  const arms = getBodyRegions(E.buildBodyParts(['multiple_arms'] as E.MutationId[]));
  check('Multiple Arms adds two arms and two hands', count(arms, 'arms') === 4 && count(arms, 'hands') === 4);
  const legs = getBodyRegions(E.buildBodyParts(['multiple_legs'] as E.MutationId[]));
  check('Multiple Legs adds hind feet', count(legs, 'feet') === 2);
  const every = E.buildBodyParts(['multiple_arms', 'multiple_legs'] as E.MutationId[]);
  check('every limb lands in exactly one region', getBodyRegions(every).reduce((n, r) => n + r.parts.length, 0) === every.length);
  check('quest goods file under Quest Items', getPackSection({ ...make('Iron Short Sword'), questId: 'q1' }) === 'quest');
  check('pack sections cover the brief', PACK_SECTIONS.map((s) => s.label).join(',') === 'Melee,Missile,Armor,Meds,Tools,Liquids,Trade Goods,Quest Items,Misc');
  check('a rifle is Missile, a sword Melee', getPackSection(make('Issachar Rifle')) === 'missile' && getPackSection(make('Iron Short Sword')) === 'melee');
}

// ── 3. Containers keep their contents in a window ───────────────────────────────
const base = E.createInitialTobState('PHASE23-BOXES');
check('starts in a local zone', base.viewMode === 'local');
function withChestEast(s: S, loot: E.TobItem[]): S {
  const t = s.tiles.slice();
  const i = s.player.y * E.MAP_W + s.player.x + 1;
  t[i] = { ...t[i], kind: 'furniture', feature: 'chest', liquid: null, container: { loot, opened: false } } as E.TileCell;
  return { ...s, tiles: t, enemies: s.enemies.filter((e) => Math.max(Math.abs(e.x - s.player.x), Math.abs(e.y - s.player.y)) > 6) };
}
{
  const p0 = { ...base, player: { ...base.player, x: 12, y: 12 } };
  const loot = [make('Iron Short Sword'), make('Carbide Greaves'), make('Bone Visor')];
  const s0 = withChestEast(p0, loot);
  const ci = 12 * E.MAP_W + 13;
  const ground0 = s0.groundItems.length;
  const opened = E.performMoveOrAttack(s0, 1, 0);
  check('bumping a chest opens its window', Boolean(E.getOpenContainer(opened)) && opened.openContainer?.x === 13);
  check('nothing spills on the floor', opened.groundItems.length === ground0);
  check('contents stay inside, marked searched', opened.tiles[ci].container?.loot.length === 3 && Boolean(opened.tiles[ci].container?.opened));
  check('opening takes a turn', opened.turn > s0.turn);
  check('the original chest tile is untouched', s0.tiles[ci].container?.opened === false && s0.tiles[ci].container?.loot.length === 3);

  const one = E.performTakeFromContainer(opened, loot[1].id);
  check('Get moves one item to the pack', one.player.inventory.some((it) => it.id === loot[1].id) && one.tiles[ci].container!.loot.length === 2);
  check('Get leaves the previous state alone', opened.tiles[ci].container!.loot.length === 3);
  const stowId = one.player.inventory.find((it) => !it.questId && it.id !== loot[1].id)!.id;
  const stored = E.performStoreInContainer(one, stowId);
  check('Store moves a pack item into the chest', !stored.player.inventory.some((it) => it.id === stowId) && stored.tiles[ci].container!.loot.some((it) => it.id === stowId));

  const reloaded = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(stored).payload)))!;
  const keep = (s: S) => [...s.tiles[ci].container!.loot.map((it) => it.id)].sort().join(',');
  check('container contents survive save/load', keep(reloaded) === keep(stored));
  check('the window itself is not saved', !reloaded.openContainer);
  const reopened = E.performMoveOrAttack(reloaded, 1, 0);
  check('a searched chest reopens for free', Boolean(E.getOpenContainer(reopened)) && reopened.turn === reloaded.turn);

  const all = E.performTakeFromContainer(reopened, 'all');
  const ids = [...all.player.inventory.map((it) => it.id), ...all.groundItems.map((it) => it.id), ...all.tiles[ci].container!.loot.map((it) => it.id)];
  check('Take All empties the chest', all.tiles[ci].container!.loot.length === 0);
  check('nothing is duplicated', new Set(ids).size === ids.length);
  const before = new Set([...reopened.player.inventory, ...reopened.tiles[ci].container!.loot].map((it) => it.id));
  check('nothing is lost', [...before].every((id) => all.player.inventory.some((it) => it.id === id)));
  check('Take All is one action', all.turn - reopened.turn <= 1);

  const away = { ...all, player: { ...all.player, x: 5, y: 5 } };
  check('the window closes out of reach', E.getOpenContainer(away) === null);
  const quest = { ...reopened, player: { ...reopened.player, inventory: [...reopened.player.inventory, { ...make('Bone Visor'), questId: 'errand-x' }] } };
  const qid = quest.player.inventory[quest.player.inventory.length - 1].id;
  check('quest goods cannot be stored', E.performStoreInContainer(quest, qid).player.inventory.some((it) => it.id === qid));

  // Leave the zone and come back: the chest remembers through the zone cache.
  const out = E.performExitToOverworld(stored);
  const back = E.performEnterZone(out);
  check('contents survive leaving and re-entering', back.tiles[ci]?.container !== undefined && keep(back) === keep(stored));
}

// ── 4. Dialogue: talk to anyone, trade only with traders ───────────────────────
{
  const folk = base.enemies.filter((e) => !E.isHostileToPlayer(base, e));
  const merchant = folk.find((e) => e.isMerchant);
  const villager = folk.find((e) => !e.isMerchant);
  check('the town has a merchant and a non-merchant', Boolean(merchant && villager), `${folk.length} friendly`);
  check('merchants trade', E.canTradeWith(base, merchant!));
  check('non-merchants do not', !E.canTradeWith(base, villager!));
  const placeBeside = (s: S, npc: E.TobActor): S => ({
    ...s,
    enemies: s.enemies.map((e) => (e.id === npc.id ? { ...e, x: s.player.x + 1, y: s.player.y } : e)).filter((e) => e.id === npc.id || !(e.x === s.player.x + 1 && e.y === s.player.y)),
  });
  const p0 = { ...base, player: { ...base.player, x: 12, y: 12 } };
  const tv = E.performMoveOrAttack(placeBeside(p0, villager!), 1, 0);
  check('bumping a villager opens the dialogue card', tv.activeTalkNpcId === villager!.id && !tv.activeTradeNpcId);
  const noTrade = E.performOpenTrade(tv, villager!.id);
  check('a villager refuses to trade', !noTrade.activeTradeNpcId && noTrade.logs.some((l) => l.text.includes('nothing to sell')));
  const tm = E.performMoveOrAttack(placeBeside(p0, merchant!), 1, 0);
  check('bumping a merchant opens the card, not the barter table', tm.activeTalkNpcId === merchant!.id && !tm.activeTradeNpcId);
  const trading = E.performOpenTrade(tm, merchant!.id);
  check('Trade opens the barter table for a merchant', trading.activeTradeNpcId === merchant!.id && !trading.activeTalkNpcId);
  const leave = E.performLeaveTrade(trading);
  check('leaving the barter table returns to the card', leave.activeTalkNpcId === merchant!.id && !leave.activeTradeNpcId);
  check('the card closes', !E.performEndTalk(leave).activeTalkNpcId);

  const snap = (s: S) => JSON.stringify({ r: s.rngState, n: s.nextId, q: s.quests, l: s.logs.length });
  const s1 = snap(tm);
  for (const npc of tm.enemies) {
    E.getContractOffer(tm, npc);
    E.getQuestInterest(tm, npc);
    E.getTownAdvice(tm, npc);
    E.getTownRepairQuote(tm, npc);
    E.canTradeWith(tm, npc);
  }
  check('inspecting offers never moves the RNG, ids or quests', snap(tm) === s1);
  const saved = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(tm).payload)))!;
  check('an open card is not saved', !saved.activeTalkNpcId);
}

// ── 5. Rust: only metal, only when something corrodes it ───────────────────────
{
  const metal = ['Iron Short Sword', 'Carbide Greaves', 'Fullerite Mail', 'Issachar Rifle', 'Kiln-Iron Flail', 'Lead-Lined Skullcap'];
  const immune = ['Bone Cleaver', 'Salt-Cured Leather', 'Zetachrome Longsword', 'Zetachrome Pumps', 'Crysteel Dagger', 'Vitrified Glass Shiv', 'Short Bow', 'Hide Boots', 'Crysteel Long Rifle'];
  check('metal gear can rust', metal.every((n) => isRustProne(make(n))));
  check('bone, leather, glass, wood, chrome and crysteel cannot', immune.every((n) => !isRustProne(make(n))));
  check('liquids and relics never rust', !isRustProne({ name: 'Iron Canteen', kind: 'waterskin' }) && !isRustProne({ name: 'Iron Relic', kind: 'relic' }));
  check('rusting creatures are known', getRustTouchChance('Caustic Ooze') > 0 && getRustTouchChance('Clone of Caustic Ooze') > 0 && getRustTouchChance('Cave Rat') === 0);

  const wear = (s: S, part: string, it: E.TobItem): S => ({
    ...s,
    player: { ...s.player, bodyParts: s.player.bodyParts.map((bp) => (bp.id === part ? { ...bp, equipped: it } : bp)) },
  });
  const clearAround = (s: S): S => ({ ...s, enemies: s.enemies.filter((e) => Math.max(Math.abs(e.x - s.player.x), Math.abs(e.y - s.player.y)) > 8) });
  let s = clearAround({ ...base, player: { ...base.player, x: 12, y: 12, mutations: base.player.mutations.filter((m) => m !== 'wings') } });
  s = wear(s, 'r_hand', make('Iron Short Sword'));
  s = wear(s, 'feet', make('Carbide Greaves'));
  s = wear(s, 'body', make('Salt-Cured Leather'));

  // No passive decay: two hundred quiet turns on dry ground.
  let quiet = s;
  for (let i = 0; i < 200; i++) quiet = E.performWait({ ...quiet, player: { ...quiet.player, hp: quiet.player.maxHp, thirst: 0 } });
  check('nothing rusts with time alone', quiet.player.bodyParts.every((bp) => !bp.equipped?.rusted));

  // Acid underfoot: the greaves rust, the leather never does.
  const pi = 12 * E.MAP_W + 12;
  let acid = s;
  let rustedAt = -1;
  for (let i = 0; i < 80 && rustedAt < 0; i++) {
    const t = acid.tiles.slice();
    t[pi] = { ...t[pi], liquid: { kind: 'acid', drams: 4 }, iceTurns: 0 };
    acid = E.performWait({ ...acid, tiles: t, player: { ...acid.player, hp: acid.player.maxHp } });
    if (acid.player.bodyParts.find((bp) => bp.id === 'feet')?.equipped?.rusted) rustedAt = i;
  }
  check('acid underfoot rusts metal boots', rustedAt >= 0, `after ${rustedAt + 1} turns`);
  check('it warns in the log', acid.logs.some((l) => l.text.includes('rusts')));
  check('leather in the same acid is untouched', !acid.player.bodyParts.find((bp) => bp.id === 'body')?.equipped?.rusted);

  // Chrome and bone in acid stay bright however long they stand there.
  let bright = wear(wear(s, 'feet', make('Zetachrome Pumps')), 'r_hand', make('Bone Cleaver'));
  for (let i = 0; i < 120; i++) {
    const t = bright.tiles.slice();
    t[pi] = { ...t[pi], liquid: { kind: 'acid', drams: 4 }, iceTurns: 0 };
    bright = E.performWait({ ...bright, tiles: t, player: { ...bright.player, hp: bright.player.maxHp } });
  }
  check('chrome and bone never rust', bright.player.bodyParts.every((bp) => !bp.equipped?.rusted));

  // A rusting touch: an ooze that keeps landing blows on metal plate.
  {
    const host = base.enemies.find((e) => e.isMerchant)!;
    const ooze: E.TobActor = {
      ...host,
      id: 'p23-ooze',
      name: 'Caustic Ooze',
      faction: 'oozes',
      isMerchant: false,
      npcService: undefined,
      provoked: true,
      aiState: 'hunting',
      x: 13,
      y: 12,
      hp: 999,
      maxHp: 999,
      bodyParts: [],
      naturalWeapon: { name: 'acidic pseudopod', diceCount: 1, diceSides: 2, basePV: 30, maxPV: 30 },
    };
    let fight = wear({ ...s, enemies: [...s.enemies, ooze] }, 'body', make('Fullerite Mail'));
    let hits = 0;
    for (let i = 0; i < 80 && !fight.player.bodyParts.some((bp) => bp.id === 'body' && bp.equipped?.rusted); i++) {
      const hp = fight.player.hp;
      fight = E.performWait({ ...fight, player: { ...fight.player, hp: fight.player.maxHp, dv: 0, baseDV: -20 } as E.TobActor });
      if (fight.player.hp < fight.player.maxHp || fight.player.hp < hp) hits++;
    }
    check('the touch of a Caustic Ooze rusts the armour it strikes', fight.player.bodyParts.some((bp) => bp.equipped?.rusted), `${hits} blows landed`);
  }

  // Penalties: read-time, on top of mod stats, never twice.
  const sword = make('Iron Short Sword');
  const fresh = wear(s, 'r_hand', sword);
  const rusty = wear(s, 'r_hand', { ...sword, rusted: true });
  const w0 = E.getActorWeapons(fresh.player)[0];
  const w1 = E.getActorWeapons(rusty.player)[0];
  check('rusted weapon loses 1 PV cap and 1 damage', w1.maxPV === (w0.maxPV ?? 0) - 1 && w1.dmgBonus === w0.dmgBonus - 1, `PV ${w0.pv}->${w1.pv}, cap ${w0.maxPV}->${w1.maxPV}`);
  check('rust is not baked into the item', rusty.player.bodyParts.find((bp) => bp.id === 'r_hand')!.equipped!.basePV === sword.basePV);
  const greaves = make('Carbide Greaves');
  const av0 = E.getActorAV(wear(s, 'feet', greaves).player);
  const av1 = E.getActorAV(wear(s, 'feet', { ...greaves, rusted: true }).player);
  check('rusted armour loses 1 AV', av1 === av0 - 1, `${av0} -> ${av1}`);
  check('rust penalty table', getRustPenalty({ ...greaves, rusted: true }).av === 1 && getRustPenalty(greaves).av === 0);

  // A modded weapon: the mod's stats are in the item already; rust takes one point off that, once.
  const rich = {
    ...fresh,
    player: {
      ...fresh.player,
      skills: [...(fresh.player.skills ?? []), 'tk_tinker_1' as E.SkillId],
      attrs: { ...fresh.player.attrs, int: Math.max(18, fresh.player.attrs.int) },
      bits: 99,
      bitLocker: { A: 9, B: 9, C: 9, D: 9 },
    },
  };
  const modded = E.performModItem(rich, sword.id, 'sharp' as never);
  const mItem = modded.player.bodyParts.find((bp) => bp.id === 'r_hand')!.equipped!;
  if (mItem.mods?.length || mItem.mod) {
    const mw0 = E.getActorWeapons(modded.player)[0];
    const rustedMod = wear(modded, 'r_hand', { ...mItem, rusted: true });
    const mw1 = E.getActorWeapons(rustedMod.player)[0];
    check('a modded weapon rusts by exactly one point', (mw0.maxPV ?? 0) - (mw1.maxPV ?? 0) === 1 && mw0.dmgBonus - mw1.dmgBonus === 1);
    const fixedMod = E.performRepairRust(rustedMod, mItem.id);
    const mw2 = E.getActorWeapons(fixedMod.player)[0];
    check('repairing a modded weapon restores it exactly', mw2.maxPV === mw0.maxPV && mw2.dmgBonus === mw0.dmgBonus && mw2.pv === mw0.pv);
  } else {
    check('a mod fitted for the double-count test', false, 'performModItem fitted nothing');
  }

  // Repair at the bench and in town.
  const broke = { ...rusty, player: { ...rusty.player, bits: 0, bitLocker: { A: 0, B: 0, C: 0, D: 0 } } };
  check('repair needs bits and salvage', Boolean(E.getRustRepairBar(broke.player, { ...sword, rusted: true })));
  const flush = { ...rusty, player: { ...rusty.player, bits: 10, bitLocker: { A: 2, B: 0, C: 0, D: 0 } } };
  const fixed = E.performRepairRust(flush, sword.id);
  check('repair clears rusted', !fixed.player.bodyParts.find((bp) => bp.id === 'r_hand')!.equipped!.rusted);
  check('repair costs what it says', fixed.player.bits === 10 - RUST_REPAIR_COST.bitsCost && fixed.player.bitLocker!.A === 2 - RUST_REPAIR_COST.count);
  const smith = base.enemies.find((e) => canScourRust(e) && !E.isHostileToPlayer(base, e));
  check('the town has someone who scours rust', Boolean(smith));
  const quote = E.getTownRepairQuote(rusty, smith!);
  check('the town quote counts the rust', quote?.count === 1 && (quote?.cost ?? 0) > 0);
  const paid = E.performTownRepair({ ...rusty, player: { ...rusty.player, waterDrams: 50 } }, smith!.id);
  check('the town service clears it for drams', !E.getRustedGear(paid.player).length && paid.player.waterDrams === 50 - quote!.cost);

  // Pick-a-target is deterministic and skips what cannot rust.
  const parts = [
    { id: 'a', slot: 'feet', severed: false, equipped: make('Zetachrome Pumps') },
    { id: 'b', slot: 'body', severed: false, equipped: make('Fullerite Mail') },
    { id: 'c', slot: 'feet', severed: true, equipped: make('Carbide Greaves') },
  ];
  check('the target ignores chrome and severed limbs', pickRustTarget(parts, ['feet'], 0.5) === 'b');

  // Legacy saves: items without the field read as clean.
  const legacy = JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload));
  const hydrated = E.hydrateTobPayload(legacy)!;
  check('legacy items load unrusted', hydrated.player.bodyParts.every((bp) => !bp.equipped?.rusted));
}

console.log(`\nPhase 23: ${passed} checks passed.`);
