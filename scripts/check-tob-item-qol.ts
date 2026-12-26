/**
 * Pass A checks: item QoL metadata (locked, important, note) and shared inline pixel sprites.
 * Uses real createInitialTobState runs (including salt_taur and Fugitive), real overworld exit/re-entry
 * (settleOnArrival), real engine actions, real save/load, and real Precognition rollback.
 * Run: npx tsx scripts/check-tob-item-qol.ts
 */
import { readFileSync } from 'node:fs';
import { isCommittedLf } from './tobSourceEol';
import * as E from '../src/utils/tobEngine';
import {
  ITEM_NOTE_MAX_LEN,
  comparePackItems,
  getLockedItemRefusal,
  isItemProtectedFromBulk,
  sanitizeItemNote,
  stripItemQoLFlags,
} from '../src/utils/tob/tobItemMeta';
import {
  ALL_ITEM_SPRITE_KEYS,
  ITEM_SPRITE_GRIDS,
  buildItemSpriteRects,
  resolveItemSpriteKey,
} from '../src/utils/tob/tobItemSprites';
import { cloneItemDeep } from '../src/utils/tob/tobChrono';
import { getGolemCoreTier, isGolemArmament } from '../src/utils/tob/tobGolem';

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

const findTpl = (pred: (t: (typeof E.ITEM_TEMPLATES)[number]) => boolean, label: string) => {
  const t = E.ITEM_TEMPLATES.find(pred);
  if (!t) throw new Error(`no template matching ${label}`);
  return t;
};

// ── 1. Pure module hygiene ──────────────────────────────────────────────────────
for (const f of ['tobItemMeta.ts', 'tobItemSprites.ts']) {
  const src = readFileSync(new URL(`../src/utils/tob/${f}`, import.meta.url), 'utf8');
  check(`${f} is committed LF`, isCommittedLf(`src/utils/tob/${f}`));
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  check(`${f} never calls Math.random`, !/Math\.random\s*\(/.test(code));
  check(`${f} has no runtime tobEngine import`, !/^import (?!type)[^;]*from '\.\.\/tobEngine'/m.test(src));
}

// ── 2. Shared sprite registry exhaustiveness & grid validity ────────────────────
{
  const badGrids = ALL_ITEM_SPRITE_KEYS.filter((k) => {
    const g = ITEM_SPRITE_GRIDS[k];
    if (!g || g.length === 0) return true;
    const w = g[0].length;
    return w === 0 || g.some((row) => row.length !== w || /[^.0234]/.test(row));
  });
  check('every sprite grid has uniform width and valid tokens', badGrids.length === 0, badGrids.join(','));

  const unmapped = E.ITEM_TEMPLATES.filter((t) => {
    const built = buildItemSpriteRects(t);
    return !built || built.rects.length === 0;
  }).map((t) => t.name);
  check(`all ${E.ITEM_TEMPLATES.length} ITEM_TEMPLATES build non-empty pixel sprites`, unmapped.length === 0, unmapped.join(','));

  const unknown = { kind: 'nonexistent_kind', color: '#ffffff' };
  check('unknown item kind returns null (no silent relic fallback)', resolveItemSpriteKey(unknown) === null && buildItemSpriteRects(unknown) === null);
}

// ── 3. Pure note sanitization & sorting helpers ─────────────────────────────────
{
  check('sanitizeItemNote collapses whitespace/control chars', sanitizeItemNote('  keep\nfor\t\tdeep \r\n strata ') === 'keep for deep strata');
  check('sanitizeItemNote clamps to ITEM_NOTE_MAX_LEN', (sanitizeItemNote('x'.repeat(200))?.length ?? 0) === ITEM_NOTE_MAX_LEN);
  check('sanitizeItemNote turns blank into undefined', sanitizeItemNote('   \n\t ') === undefined);

  const a = { name: 'Alpha Blade', important: false };
  const b = { name: 'Zeta Blade', important: true };
  check('comparePackItems pins important items first', [a, b].sort(comparePackItems)[0].name === 'Zeta Blade');
  check('isItemProtectedFromBulk covers both locked and important', isItemProtectedFromBulk({ locked: true }) && isItemProtectedFromBulk({ important: true }) && !isItemProtectedFromBulk({}));
  const stripped = stripItemQoLFlags({ name: 'Blade', locked: true, important: true, note: 'mine' });
  check('stripItemQoLFlags clears locked/important/note', stripped.locked === undefined && stripped.important === undefined && stripped.note === undefined);
}

// ── 4. Real run: salt_taur (non-humanoid), settleOnArrival, full consumer matrix ─
const saltTaurPreset = E.CHARACTER_PRESETS.find((pr) => pr.id === 'salt_taur')!;
let st: S = E.createInitialTobState('PASSA-QOL-1', saltTaurPreset.build);
// Real zone exit & re-entry to exercise settleOnArrival on real terrain.
st = E.performEnterZone(E.performExitToOverworld(st));
check('salt_taur enters real zone after overworld round-trip', st.viewMode === 'local' && st.player.bodyParts.length > 0);

// Pick real items spawned from templates into the run (giving each a unique id via real state.nextId).
function grantTemplate(s: S, t: (typeof E.ITEM_TEMPLATES)[number], extra?: Partial<E.TobItem>): { s: S; item: E.TobItem } {
  const id = `qol-${s.nextId}`;
  const item = {
    ...(t as unknown as E.TobItem),
    id,
    valueDrams: t.valueDrams ?? 10,
    description: t.description ?? '',
    ...extra,
  };
  return {
    s: { ...s, nextId: s.nextId + 1, player: { ...s.player, inventory: [...s.player.inventory, item] } },
    item,
  };
}

const swordTpl = findTpl((t) => t.name === 'Iron Short Sword', 'Iron Short Sword');
const grenadeTpl = findTpl((t) => Boolean(t.grenadeKind), 'grenade');
const relicTpl = findTpl((t) => t.kind === 'relic' && !t.isTradeGood, 'relic');
const vesselTpl = findTpl((t) => t.kind === 'waterskin', 'waterskin');
const polygelTpl = findTpl((t) => Boolean(t.isMetamorphicPolygel), 'polygel');

let sword: E.TobItem;
let junkSword: E.TobItem;
let grenade: E.TobItem;
let relic: E.TobItem;
let vessel: E.TobItem;
let polygel: E.TobItem;
let stolenSword: E.TobItem;
let parcelItem: E.TobItem;

({ s: st, item: sword } = grantTemplate(st, swordTpl));
({ s: st, item: junkSword } = grantTemplate(st, swordTpl, { name: 'Iron Short Sword' }));
({ s: st, item: grenade } = grantTemplate(st, grenadeTpl));
({ s: st, item: relic } = grantTemplate(st, relicTpl, { sultanIdx: 0 }));
({ s: st, item: vessel } = grantTemplate(st, vesselTpl, { liquidKind: 'water', liquidDrams: 8, liquidCapacity: 16 }));
({ s: st, item: polygel } = grantTemplate(st, polygelTpl));
({ s: st, item: stolenSword } = grantTemplate(st, swordTpl, { name: 'Stolen Iron Short Sword', stolenFrom: 'merchants' }));
({ s: st, item: parcelItem } = grantTemplate(st, relicTpl, { name: 'Sealed Courier Parcel', questId: 'contract-parcel-test' }));

// Toggle lock on pack item: zero turn cost, zero RNG drift.
const t0 = st.turn;
const rng0 = st.rngState;
st = E.performToggleItemLock(st, sword.id);
check('performToggleItemLock sets locked with 0 turn cost and 0 RNG change', st.player.inventory.find((i) => i.id === sword.id)?.locked === true && st.turn === t0 && st.rngState === rng0);

// Toggle lock on an equipped item too.
const equippedId = st.player.bodyParts.find((bp) => bp.equipped)?.equipped?.id;
if (equippedId) {
  const lockedEq = E.performToggleItemLock(st, equippedId);
  check('performToggleItemLock works on equipped item', lockedEq.player.bodyParts.some((bp) => bp.equipped?.id === equippedId && bp.equipped.locked === true));
}

// Note & Important toggles (0 turn cost, 0 RNG drift).
st = E.performToggleItemImportant(st, sword.id);
st = E.performSetItemNote(st, sword.id, '  keep\nfor deep  ');
check('performToggleItemImportant + performSetItemNote set fields cleanly', (() => {
  const it = st.player.inventory.find((i) => i.id === sword.id)!;
  return it.important === true && it.note === 'keep for deep' && st.turn === t0 && st.rngState === rng0;
})());

// Lock other items for destructive consumer checks.
st = E.performToggleItemLock(st, grenade.id);
st = E.performToggleItemLock(st, relic.id);
st = E.performToggleItemLock(st, vessel.id);
st = E.performToggleItemLock(st, stolenSword.id);
st = E.performToggleItemLock(st, parcelItem.id);

// Drop refusal.
const afterDrop = E.performDropItem(st, sword.id);
check('locked item refuses performDropItem with log', afterDrop.player.inventory.some((i) => i.id === sword.id) && afterDrop.logs.some((l) => l.text.includes('locked')) && afterDrop.turn === st.turn);

// Scrap + Reverse Engineer refusals.
const afterScrap = E.performDisassembleItem(st, sword.id);
check('locked item refuses performDisassembleItem', afterScrap.player.inventory.some((i) => i.id === sword.id) && afterScrap.logs.some((l) => l.text.includes('locked')));
const revBar = E.getReverseEngineerBar(st.player, st.player.inventory.find((i) => i.id === sword.id)!);
const afterRev = E.performReverseEngineerItem(st, sword.id);
check('locked item refuses performReverseEngineerItem', revBar === 'Locked — unlock it first' && afterRev.player.inventory.some((i) => i.id === sword.id));

// Bulk Scrap spares locked AND important, while still scrapping plain junkSword.
const impOnly = E.performToggleItemImportant(E.performToggleItemLock(st, sword.id), junkSword.id);
const afterBulk = E.performScrapAllJunk(impOnly);
check('Scrap Junk spares important item', afterBulk.player.inventory.some((i) => i.id === junkSword.id));
const afterBulkLocked = E.performScrapAllJunk(st);
check('Scrap Junk spares locked item and scraps unlocked junk', afterBulkLocked.player.inventory.some((i) => i.id === sword.id) && !afterBulkLocked.player.inventory.some((i) => i.id === junkSword.id));

// Throw refusals (both performThrowItem and performThrowGrenade).
const afterThrow = E.performThrowItem(st, grenade.id, st.player.x + 1, st.player.y);
check('locked grenade refuses performThrowItem', afterThrow.player.inventory.some((i) => i.id === grenade.id) && afterThrow.logs.some((l) => l.text.includes('locked')));
const afterGren = E.performThrowGrenade(st, grenade.id, st.player.x + 1, st.player.y);
check('locked grenade refuses performThrowGrenade', afterGren.player.inventory.some((i) => i.id === grenade.id) && afterGren.logs.some((l) => l.text.includes('locked')));

// Golem stores & sacrifice refusal.
const lockedSwordItem = st.player.inventory.find((i) => i.id === sword.id)!;
const lockedRelicItem = st.player.inventory.find((i) => i.id === relic.id)!;
const gStores = E.getGolemStores(st);
check(
  'locked weapon/core/vessel excluded from Golem stores',
  !isGolemArmament(lockedSwordItem) &&
    getGolemCoreTier(lockedRelicItem) === null &&
    !gStores.armaments.some((i) => i.id === sword.id) &&
    !gStores.cores.some((c) => c.item.id === relic.id) &&
    !gStores.catalysts.some((c) => c.id === vessel.id)
);
const atPylon: S = { ...st, pylonPromptOpen: true, pylonEnding: 'weir' };
const afterGolem = E.performAssembleGolem(atPylon, {
  frame: 'construct',
  vesselId: vessel.id,
  weaponId: sword.id,
  coreId: relic.id,
});
check('locked part refuses performAssembleGolem', !afterGolem.golemBuilt && afterGolem.logs.some((l) => l.text.includes('locked')));

// Real town merchant: barter quote hides locked item, direct sell refuses, unlocking restores sell & strips flags.
const merchant = st.enemies.find((e) => e.isMerchant && !E.isHostileToPlayer(st, e));
check('starting town has a real peaceful merchant', Boolean(merchant));
if (merchant) {
  const quote = E.quoteBarterTrade(st, merchant, [], [sword.id]);
  check('quoteBarterTrade omits locked item from sellable satchel', quote.sells.length === 0);
  const blockedSell = E.performBarterTrade(st, merchant.id, [], [sword.id]);
  check('performBarterTrade refuses locked sell with log', blockedSell.player.inventory.some((i) => i.id === sword.id) && blockedSell.logs.some((l) => l.text.includes('locked')));

  // Unlock sword, sell it to merchant, confirm flags stripped on merchant shopStock.
  const unlocked = E.performToggleItemLock(st, sword.id);
  const sold = E.performBarterTrade(unlocked, merchant.id, [], [sword.id]);
  const inStock = sold.enemies.find((e) => e.id === merchant.id)?.shopStock?.find((i) => i.id === sword.id);
  check('barter sell strips locked/important/note on merchant shopStock', Boolean(inStock) && !inStock?.locked && !inStock?.important && inStock?.note === undefined);
}

// Fence: skips locked stolen goods and refuses locked-only fence attempt.
const fence = E.getTownFence(st);
if (fence) {
  const offer = E.getStolenGoodsOffer(st, fence);
  check('getStolenGoodsOffer skips locked stolen goods', offer === null || !offer.items.some((i) => i.id === stolenSword.id));
  const fenced = E.performFenceStolenGoods(st, fence.id);
  check('performFenceStolenGoods keeps locked stolen item', fenced.player.inventory.some((i) => i.id === stolenSword.id) && fenced.logs.some((l) => l.text.includes('locked')));
  const unlockedStolen = E.performToggleItemLock(st, stolenSword.id);
  const fencedAfter = E.performFenceStolenGoods(unlockedStolen, fence.id);
  check('unlocking restores fencing', !fencedAfter.player.inventory.some((i) => i.id === stolenSword.id));
}

// Duplication strips locked/important/note explicitly.
const cloned = cloneItemDeep(lockedSwordItem, () => 9999);
check('cloneItemDeep strips locked/important/note', !cloned.locked && !cloned.important && cloned.note === undefined);
const withPolygelOnly = E.performToggleItemImportant(st, sword.id); // keep important off? no, polygel copies highest value unlocked/locked item
const polyTarget = withPolygelOnly.player.inventory.find((i) => i.id === sword.id)!;
const afterPoly = E.performUseOrEquipItem(
  { ...withPolygelOnly, player: { ...withPolygelOnly.player, inventory: [polygel, { ...polyTarget, valueDrams: 9999 }] } },
  polygel.id
);
const polyDup = afterPoly.player.inventory.find((i) => i.id.startsWith('clone-item-'));
check('Metamorphic Polygel duplicate strips locked/important/note', Boolean(polyDup) && !polyDup?.locked && !polyDup?.important && polyDup?.note === undefined);

// Ground item note appears in describeTile when unlocked and dropped.
const unlockedForDrop = E.performToggleItemLock(st, sword.id);
const dropped = E.performDropItem(unlockedForDrop, sword.id);
const lookText = E.describeTile(dropped, dropped.player.x, dropped.player.y);
check('describeTile shows note on dropped ground item', lookText.includes('[keep for deep]'), lookText);

// Save/Load round-trip preserves locked/important/note and normalizes messy saved notes.
const rawSave = JSON.parse(JSON.stringify(E.serializeTobPayload(st).payload));
const rawSword = rawSave.state.player.inventory.find((i: E.TobItem) => i.id === sword.id);
rawSword.note = '  messy\n\tnote  ';
// Also simulate a legacy item with none of the three fields.
delete rawSave.state.player.inventory.find((i: E.TobItem) => i.id === junkSword.id).locked;
const loaded = E.hydrateTobPayload(rawSave)!;
const loadedSword = loaded.player.inventory.find((i) => i.id === sword.id)!;
const loadedJunk = loaded.player.inventory.find((i) => i.id === junkSword.id)!;
check(
  'save/load round-trips locked/important/note and normalizes old saves',
  loadedSword.locked === true && loadedSword.important === true && loadedSword.note === 'messy note' && loadedJunk.locked === undefined && loadedJunk.important === undefined && loadedJunk.note === undefined
);

// Precognition rollback reverts locked/important/note and exact rngState.
const preRng = st.rngState;
const withPrecog = E.performStartPrecognition({ ...st, player: { ...st.player, mutations: [...st.player.mutations, 'precognition'] } });
const mutated = E.performSetItemNote(
  E.performToggleItemImportant(E.performToggleItemLock(withPrecog, sword.id), sword.id),
  sword.id,
  'vision note'
);
const reverted = E.performRevertPrecognition(mutated);
const revSword = reverted.player.inventory.find((i) => i.id === sword.id)!;
check(
  'Precognition revert restores locked/important/note and exact rngState',
  revSword.locked === true && revSword.important === true && revSword.note === 'keep for deep' && reverted.rngState === preRng
);

// Clear note works.
const cleared = E.performSetItemNote(st, sword.id, '   ');
check('clearing note sets note to undefined', cleared.player.inventory.find((i) => i.id === sword.id)?.note === undefined);

// Fugitive run sanity check: bound Floating Nearby shard stays unmodifiable by lock-bypass & has a crisp sprite.
const fugitive = E.createInitialTobState('PASSA-FUGITIVE-1', { ...E.DEFAULT_BUILD, fugitive: true });
const shard = fugitive.player.bodyParts.find((bp) => bp.slot === 'floating' && bp.equipped?.bound)?.equipped;
check('Fugitive bound Floating shard has a mapped sprite', Boolean(shard) && resolveItemSpriteKey(shard!) === 'floating');
if (shard) {
  const lockedShard = E.performToggleItemLock(fugitive, shard.id);
  const tryUnequip = E.performUnequipPart(lockedShard, lockedShard.player.bodyParts.find((bp) => bp.equipped?.id === shard.id)!.id);
  check('Fugitive bound shard stays equipped even when locked', tryUnequip.player.bodyParts.some((bp) => bp.equipped?.id === shard.id && bp.equipped.bound === 'shard'));
}

console.log(`\nPass A item QoL & sprites: ${passed} checks passed.`);
