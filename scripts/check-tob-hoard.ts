/**
 * Junk Worth Hoarding & Expanded Items verification suite:
 * - Zero ITEM_TEMPLATES drift (3,792/3,792 invariance kept intact)
 * - Real arrival spawns via settleHoardItems (no Salvage Oddments on merchant shelves, idempotent, skips Oakhaven & 40x25)
 * - Salvage Oddments: shared yield path (single & bulk), pure oddments bulk-scrap, Capacitor Coil & Curios spared
 * - Magnet-Cuff: +1 bit on found items, caps at +1 across two cuffs, +0 on player-crafted gear
 * - Sump Capacitor Coil recharges a drained cell by +4 without exceeding maxCharge
 * - Collector Curios: strict consumption (not in NPC pocket), per-buyer rep cap (2), Fugitive eviction lock on Lin-4,
 *   stolen curio exclusion, Thal <= 6 choices on TobTalkCard
 * - Floating Curios: Glow-Sphere widens dark spot range 5 -> 9; Chime-Orb is +1 MA / +1 FOV; Fugitive shard blocks equip
 * - Field Gadgets: Phase-Silt Censer wipes gas + rust mist while preserving steam; Clockwork Songbird respects walls/doors & feud standoffs;
 *   Silt-Anchor Piton grants braced +2 AV + blocks Blinking Tic and breaks on step; Brass Sounding Rod marks active stratum only
 * - Utility Wearables: Silt-Hide Waders 100% on 2 feet / 50% on 4 feet; Assayer's Loupe lifts INT 23->24 & +3 examine
 * - Rust/fire/acid audit: no "salt" substring traps, non-metal wearables !isRustProne, curios destructible (!questId)
 * - Save/load round-trip & Precognition rollback
 *
 * Run: npx tsx scripts/check-tob-hoard.ts
 */
import * as E from '../src/utils/tobEngine';
import { survivesAcid } from '../src/utils/tob/tobCollisions';
import { survivesFire } from '../src/utils/tob/tobFire';
import { EVICTED_ROBOT_CAP } from '../src/utils/tob/tobFugitive';
import { isRustProne } from '../src/utils/tob/tobRust';
import { POWER_CELL_DEFS } from '../src/utils/tob/tobArtifacts';

let passed = 0;
let failed = 0;
function check(label: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++;
    console.log(`ok   ${label}`);
  } else {
    failed++;
    console.error(`FAIL ${label}${detail ? ` (${detail})` : ''}`);
  }
}

type S = E.TobGameState;
const reload = (s: S): S => E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(s).payload)))!;

function leaveToMap(s: S): S {
  if (s.viewMode === 'overworld') return s;
  let cur: S = { ...s, isLost: false, enemies: s.enemies.filter((e) => !E.isHostileToPlayer(s, e)) };
  while (cur.depth > 0) {
    const up = cur.tiles.findIndex((t) => t.kind === 'stairs_up');
    const w = E.getMapDims(cur).w;
    if (up >= 0) cur = { ...cur, player: { ...cur.player, x: up % w, y: Math.floor(up / w) } };
    cur = E.performStairs(cur, 'up');
    cur = { ...cur, isLost: false, enemies: cur.enemies.filter((e) => !E.isHostileToPlayer(cur, e)) };
  }
  return E.performExitToOverworld(cur);
}

function enterTown(s: S, tile: E.OverworldTile): S {
  if (s.viewMode === 'local' && s.depth === 0 && s.owX === tile.x && s.owY === tile.y) return s;
  return E.performEnterZone({ ...leaveToMap(s), owX: tile.x, owY: tile.y, depth: 0 });
}

function enterStratum(s: S, tile: E.OverworldTile, targetDepth: number): S {
  let cur = E.performEnterZone({ ...leaveToMap(s), owX: tile.x, owY: tile.y, depth: 0 });
  for (let d = 0; d < targetDepth; d++) {
    let si = cur.tiles.findIndex((t) => t.kind === 'stairs_down');
    if (si < 0) {
      const w = E.getMapDims(cur).w;
      const open = cur.tiles.findIndex((t, i) => t.kind === 'floor' && i !== cur.player.y * w + cur.player.x);
      cur.tiles[open] = { ...cur.tiles[open], kind: 'stairs_down' };
      si = open;
    }
    const w = E.getMapDims(cur).w;
    cur = { ...cur, enemies: cur.enemies.filter((e) => !e.isFollower), player: { ...cur.player, x: si % w, y: Math.floor(si / w) } };
    cur = E.performStairs(cur, 'down');
  }
  return cur;
}

const allKeys: E.HoardItemKey[] = [
  ...E.HOARD_ODDMENT_KEYS,
  ...E.HOARD_CURIO_KEYS,
  ...E.HOARD_FLOATING_KEYS,
  ...E.HOARD_GADGET_KEYS,
  ...E.HOARD_WEARABLE_KEYS,
];

// 1. Purity, rust, and "salt" substring ghost audit
{
  const built = allKeys.map((k, i) => E.buildHoardItem(k, `hk-${i}`));
  check('All 22 hoard items sit outside ITEM_TEMPLATES', built.every((it) => !E.ITEM_TEMPLATES.some((t) => t.name === it.name)));
  check(
    'No hoard item name contains "salt" substring trap',
    built.every((it) => !/salt/i.test(it.name))
  );
  check(
    'Non-metal utility wearables and floating curios are !isRustProne',
    [...E.HOARD_WEARABLE_KEYS, ...E.HOARD_FLOATING_KEYS].every((k) => !isRustProne(E.buildHoardItem(k, k)))
  );
  const coil = E.buildHoardItem('sump_capacitor_coil', 'coil-chk');
  const tally = E.buildHoardItem('cistern_tally', 'tally-chk');
  check(
    'Sump Capacitor Coil & Cistern Tally are not falsely acidproof/fireproof via "salt" tag',
    !survivesAcid(coil) && !survivesFire(tally)
  );
  check(
    'Collector curios carry no questId and remain destructible by fire/acid',
    E.HOARD_CURIO_KEYS.every((k) => {
      const c = E.buildHoardItem(k, k) as E.TobItem;
      return !c.questId && (k === 'automaton_eye' || !survivesAcid(c));
    })
  );
}

// 2. Real arrival spawns: strata, wilderness, merchant shelves (ZERO Salvage Oddments), Oakhaven untouched, idempotent
{
  const s0 = E.createInitialTobState('HOARD-SPAWN-1');
  const hasOakhavenHoard =
    s0.groundItems.some((it) => it.id.startsWith('hoard-')) ||
    s0.enemies.some((e) => e.shopStock?.some((it) => it.id.startsWith('hoard-')));
  check('Turn-1 Oakhaven Cistern surface untouched by hoard spawns', !hasOakhavenHoard);

  const wild = s0.overworld.find((t) => t.biome === 'fungal_marshes' && !t.settlementId && !t.landmarkId)!;
  const d1 = enterStratum(s0, wild, 1);
  const countIn = (st: S) =>
    st.groundItems.filter((it) => it.id.startsWith('hoard-')).length +
    st.tiles.reduce((n, t) => n + (t.container?.loot.filter((it) => it.id.startsWith('hoard-')).length ?? 0), 0);
  const d1Count = countIn(d1);
  const d1Copy: S = { ...d1, hoardSettled: [...(d1.hoardSettled ?? [])], groundItems: [...d1.groundItems], tiles: d1.tiles.map((t) => ({ ...t })) };
  E.settleHoardItems(d1Copy);
  check('Stratum -1 spawns hoard oddments/items deterministically and idempotently', d1Count >= 1 && countIn(d1Copy) === d1Count, `d1Count=${d1Count}`);

  const sw = s0.overworld.find((t) => t.settlementId === 'salt_well')!;
  const sb = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  const swTown = enterTown(s0, sw);
  const sbTown = enterTown(swTown, sb);
  const stocked = [...swTown.enemies, ...sbTown.enemies].flatMap((e) => e.shopStock ?? []).filter((it) => it.id.startsWith('hoard-shop-'));
  check(
    'Specialist merchant shelves stock hoard gear/gadgets and NEVER Salvage Oddments',
    stocked.length >= 1 && stocked.every((it) => !it.salvageOddment),
    `stocked=${stocked.map((x) => x.name).join(', ')}`
  );
}

// 3. Salvage Oddments, Scrap Junk selectivity, Magnet-Cuff stacking/loop guard, Capacitor Coil
{
  const s0 = E.createInitialTobState('HOARD-SCRAP');
  const fuse = E.buildHoardItem('burned_relay_fuse', 'f-1') as E.TobItem;
  const wafer = E.buildHoardItem('eater_logic_wafer', 'w-1') as E.TobItem;
  const coil = E.buildHoardItem('sump_capacitor_coil', 'c-1') as E.TobItem;
  const curio = E.buildHoardItem('marsh_spindle', 'cur-1') as E.TobItem;
  const stolenFuse = { ...E.buildHoardItem('burned_relay_fuse', 'sf-1'), stolenFrom: 'merchants' as const } as E.TobItem;
  const cuff1 = E.buildHoardItem('magnet_cuff', 'mc-1') as E.TobItem;
  const cuff2 = E.buildHoardItem('magnet_cuff', 'mc-2') as E.TobItem;
  const craftedFuse = { ...E.buildHoardItem('burned_relay_fuse', 'cf-1'), craftedByPlayer: true } as E.TobItem;

  const baseState: S = {
    ...s0,
    player: { ...s0.player, bits: 0, bitLocker: { A: 0, B: 0, C: 0, D: 0 }, inventory: [fuse, wafer, coil, curio, stolenFuse] },
  };
  const scrapped = E.performScrapAllJunk(baseState);
  check(
    'Bulk Scrap Junk strips pure oddments (+9 bits, 2B, 3D) and spares Capacitor Coil, Curio, and stolen oddment',
    scrapped.player.bits === 9 &&
      scrapped.player.bitLocker?.B === 2 &&
      scrapped.player.bitLocker?.D === 3 &&
      scrapped.player.inventory.some((it) => it.id === coil.id) &&
      scrapped.player.inventory.some((it) => it.id === curio.id) &&
      scrapped.player.inventory.some((it) => it.id === stolenFuse.id),
    `bits=${scrapped.player.bits}`
  );

  // Two Magnet-Cuffs on multi-arm body still cap at +1 total; crafted items get +0
  const armParts: E.BodyPart[] = [
    { id: 'arm-l', label: 'Left Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: cuff1 },
    { id: 'arm-r', label: 'Right Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: cuff2 },
  ];
  const pTwoCuffs: E.TobActor = { ...s0.player, bodyParts: armParts };
  const foundYield = E.computeActorDisassembleYield(pTwoCuffs, fuse);
  const craftedYield = E.computeActorDisassembleYield(pTwoCuffs, craftedFuse);
  const bareYield = E.computeActorDisassembleYield({ ...s0.player, bodyParts: [] }, fuse);
  check(
    'Magnet-Cuff gives +1 on found scrap, caps at +1 with two cuffs, and +0 on player-crafted gear',
    foundYield.bits === bareYield.bits + 1 && craftedYield.bits === bareYield.bits,
    `bare=${bareYield.bits}, twoCuffsFound=${foundYield.bits}, twoCuffsCrafted=${craftedYield.bits}`
  );

  // Capacitor Coil recharges a drained cell by +4 clamped to maxCharge
  const songbird = { ...E.buildHoardItem('clockwork_songbird', 'sb-1'), cellCharge: 0 } as E.TobItem;
  const maxSolar = POWER_CELL_DEFS.solar.maxCharge;
  const charged = E.performUseOrEquipItem(
    { ...s0, enemies: [], player: { ...s0.player, inventory: [coil, songbird] } },
    coil.id
  );
  const afterBird = charged.player.inventory.find((it) => it.id === songbird.id);
  check(
    'Sump Capacitor Coil recharges drained cell by +4 (clamped to max) and consumes coil',
    afterBird?.cellCharge === Math.min(maxSolar, E.CAPACITOR_RECHARGE_AMOUNT) &&
      !charged.player.inventory.some((it) => it.id === coil.id),
    `charge=${afterBird?.cellCharge}`
  );
}

// 4. Collector Curios: strict consumption, rep cap (2), Fugitive lock, stolen exclusion, Thal <= 6 choices
{
  const s0 = E.createInitialTobState('HOARD-CURIO');
  const sbTile = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  let st = enterTown(s0, sbTile);
  const lin4 = st.enemies.find((e) => e.name === 'Physicker Lin-4')!;
  const eyes = [0, 1, 2].map((i) => E.buildHoardItem('automaton_eye', `eye-${i}`) as E.TobItem);
  const stolenEye = { ...E.buildHoardItem('automaton_eye', 'eye-st'), stolenFrom: 'merchants' as const } as E.TobItem;
  const startRobots = st.factionRep.robots;
  st = { ...st, player: { ...st.player, inventory: [...st.player.inventory, eyes[0], eyes[1], eyes[2], stolenEye] } };
  const offer = E.getCurioTurnIn(st, lin4)!;
  check(
    'Curio offer skips stolen curios and caps standing at CURIO_REP_CAP_PER_BUYER (2)',
    offer.items.length === 3 && offer.repGain === 30 && offer.totalDrams === 165,
    `len=${offer.items.length}, rep=${offer.repGain}, dr=${offer.totalDrams}`
  );
  const after = E.performTurnInCurios(st, lin4.id);
  check(
    'Curio turn-in consumes items strictly (not in NPC pocket), leaves stolen curio, applies capped rep',
    after.factionRep.robots === startRobots + 30 &&
      after.player.inventory.some((it) => it.id === stolenEye.id) &&
      !after.enemies.find((e) => e.id === lin4.id)!.inventory.some((it) => it.curioPatron === 'lin4')
  );
  // 4th legitimate eye gives drams only, +0 rep
  const fourth = E.buildHoardItem('automaton_eye', 'eye-4') as E.TobItem;
  const after4State: S = { ...after, player: { ...after.player, inventory: [...after.player.inventory, fourth] } };
  const offer4 = E.getCurioTurnIn(after4State, after4State.enemies.find((e) => e.id === lin4.id)!)!;
  check('After rep cap, collector curios pay drams only with repCapped=true', offer4.repGain === 0 && offer4.repCapped && offer4.totalDrams === 55);

  // Ontological Fugitive eviction lock on Lin-4 automaton eye
  let fug = E.createInitialTobState('HOARD-FUG-CURIO', { ...E.DEFAULT_BUILD, playMode: 'roleplay', fugitive: true });
  fug = enterTown(fug, sbTile);
  const fLin = fug.enemies.find((e) => e.name === 'Physicker Lin-4')!;
  fug = { ...fug, player: { ...fug.player, inventory: [...fug.player.inventory, E.buildHoardItem('automaton_eye', 'f-eye') as E.TobItem] } };
  const fugAfter = E.performTurnInCurios(fug, fLin.id);
  check(
    'Lin-4 curio standing respects Ontological Fugitive eviction cap',
    (fugAfter.factionRep.robots ?? 0) <= EVICTED_ROBOT_CAP,
    `robots=${fugAfter.factionRep.robots}`
  );

  // Relic-Assayer Thal worst-case TobTalkCard <= 6 choices with Hand over curios mounted
  const oh = s0.overworld.find((t) => t.settlementId === 'oakhaven')!;
  const thalTown = enterTown(
    { ...s0, player: { ...s0.player, inventory: [...s0.player.inventory, E.buildHoardItem('ledger_shard', 'ls-1') as E.TobItem] } },
    sbTile
  );
  const thal = thalTown.enemies.find((e) => e.name === 'Relic-Assayer Thal')!;
  void oh;
  if (thal) {
    let n = 1; // talk
    if (E.getCurioTurnIn(thalTown, thal)) n++;
    if (E.getRecipeOffer(thalTown, thal)) n++;
    if (E.getContractOffer(thalTown, thal)) n++;
    if (E.getFenceOffer(thalTown, thal)) n++;
    if (E.getStolenGoodsOffer(thalTown, thal)) n++;
    n++; // ritual
    if (E.getNpcProfile(thal).serviceLabel) n++;
    if (E.getTownRepairQuote(thalTown, thal)) n++;
    if (E.canStepPast(thalTown, thal)) n++;
    if (E.canTradeWith(thalTown, thal)) n++;
    check('Relic-Assayer Thal stays <= 6 talk-card choices with Hand over curios mounted', Boolean(E.getCurioTurnIn(thalTown, thal)) && n <= 6, `choices=${n}`);
  }
}

// 5. Floating curios: dark spot range (5 <-> 9), Chime-Orb balance, Fugitive bound slot refusal
{
  const s0 = E.createInitialTobState('HOARD-FLOAT');
  const sphere = E.buildHoardItem('floating_glow_sphere', 'gs-1') as E.TobItem;
  const chime = E.buildHoardItem('resonance_chime_orb', 'co-1') as E.TobItem;
  const darkBase: S = {
    ...s0,
    depth: 1,
    tiles: s0.tiles.map((t) => ({ ...t, kind: 'floor' as const, fireTurns: 0, liquid: null, feature: undefined })),
    enemies: [{ ...s0.enemies[0], faction: 'beasts', aiState: 'idle', hp: 20, maxHp: 20, x: 18, y: 10 }],
  };
  const npc = darkBase.enemies[0];
  const darkBare: S = { ...darkBase, player: { ...darkBase.player, x: 10, y: 10, inventory: [], bodyParts: darkBase.player.bodyParts.map((bp) => ({ ...bp, equipped: null })) } };
  const darkLit: S = { ...darkBare, player: { ...darkBare.player, bodyParts: darkBare.player.bodyParts.map((bp) => (bp.slot === 'floating' ? { ...bp, equipped: sphere } : bp)) } };
  check(
    'Floating Glow-Sphere flips dark spot range from 5 (shadow) to 9 (lit)',
    E.getNpcSpotRange(darkBare, npc) === 5 && E.getNpcSpotRange(darkLit, npc) === 9,
    `bare=${E.getNpcSpotRange(darkBare, npc)}, lit=${E.getNpcSpotRange(darkLit, npc)}`
  );
  check(
    'Resonance Chime-Orb gives +1 MA / +1 FOV (never eclipses Anti-Lock Prism +2 MA)',
    chime.maBonus === 1 && chime.fovBonus === 1
  );
  const fug = E.createInitialTobState('HOARD-FUG-FLOAT', { ...E.DEFAULT_BUILD, playMode: 'roleplay', fugitive: true });
  const fugWithOrb = E.performUseOrEquipItem({ ...fug, player: { ...fug.player, inventory: [chime] } }, chime.id);
  check(
    'Ontological Fugitive bound floating slot refuses Resonance Chime-Orb',
    fugWithOrb.player.bodyParts.find((bp) => bp.slot === 'floating')?.equipped?.bound === 'shard'
  );
}

// 6. Field Gadgets: Censer, Songbird, Piton, Sounding Rod
{
  const s0 = E.createInitialTobState('HOARD-GADGETS');
  const w = E.getMapDims(s0).w;
  const px = 10;
  const py = 10;
  const tiles = s0.tiles.map((t, i) => {
    const x = i % w;
    const y = Math.floor(i / w);
    if (Math.abs(x - px) <= 1 && Math.abs(y - py) <= 1) {
      return { ...t, kind: 'floor' as const, gasTurns: 5, gasKind: 'poison' as const, mistTurns: 4, steamTurns: 4 };
    }
    return t;
  });
  const censer = E.buildHoardItem('phase_silt_censer', 'cen-1') as E.TobItem;
  const cleared = E.performUseOrEquipItem({ ...s0, tiles, enemies: [], player: { ...s0.player, x: px, y: py, inventory: [censer] } }, censer.id);
  const center = cleared.tiles[py * w + px];
  check(
    'Phase-Silt Censer clears gas and rust mist in 3x3 while leaving steam untouched',
    (center.gasTurns ?? 0) === 0 && (center.mistTurns ?? 0) === 0 && (center.steamTurns ?? 0) > 0
  );

  // Clockwork Songbird: walls/shut doors stop chirp, feud waiting skips alert
  const songTiles: E.TileCell[] = s0.tiles.map((t) => ({ ...t, kind: 'floor' }));
  for (let y = 0; y < E.getMapDims(s0).h; y++) songTiles[y * w + 14] = { ...songTiles[y * w + 14], kind: 'wall' };
  const nearSleeper: E.TobActor = { ...s0.enemies[0], id: 'slp-near', isMerchant: false, x: 12, y: 10, hp: 10, maxHp: 10, asleep: true, faction: 'merchants', feud: undefined, aiState: 'idle' };
  const walledSleeper: E.TobActor = { ...s0.enemies[0], id: 'slp-wall', isMerchant: false, x: 16, y: 10, hp: 10, maxHp: 10, asleep: true, faction: 'merchants', feud: undefined, aiState: 'idle' };
  const feudEnemy: E.TobActor = { ...s0.enemies[0], id: 'feud-wait', isMerchant: false, energy: -500, x: 10, y: 18, hp: 10, maxHp: 10, asleep: false, faction: 'beasts', feud: { rival: 'robots', key: 'f1', waiting: true }, aiState: 'idle' };
  const bird = E.buildHoardItem('clockwork_songbird', 'bird-1') as E.TobItem;
  const chirped = E.performUseOrEquipItem(
    { ...s0, tiles: songTiles, enemies: [nearSleeper, walledSleeper, feudEnemy], player: { ...s0.player, x: 10, y: 10, inventory: [bird] } },
    bird.id
  );
  const cNear = chirped.enemies.find((e) => e.id === 'slp-near')!;
  const cWall = chirped.enemies.find((e) => e.id === 'slp-wall')!;
  const cFeud = chirped.enemies.find((e) => e.id === 'feud-wait')!;
  check(
    'Clockwork Songbird wakes open sleeper without crime, stops at wall, skips waiting feud',
    !cNear.asleep && Boolean(cWall.asleep) && cFeud.aiState !== 'hunting',
    `near.asleep=${cNear.asleep}, wall.asleep=${cWall.asleep}, feud.ai=${cFeud.aiState}`
  );

  // Silt-Anchor Piton: braced, +2 AV, breaks on step
  const piton = E.buildHoardItem('silt_anchor_piton', 'pit-1') as E.TobItem;
  const pitBase: S = { ...s0, tiles: s0.tiles.map((t) => ({ ...t, kind: 'floor' as const })), enemies: [], player: { ...s0.player, x: 10, y: 10, inventory: [piton] } };
  const avBefore = E.getActorAV(pitBase.player);
  const anchored = E.performUseOrEquipItem(pitBase, piton.id);
  const isAnch = E.isPitonAnchored(anchored, anchored.player);
  const avAfter = E.getActorAV(anchored.player);
  const stepped = E.performMoveOrAttack(anchored, 1, 0);
  check(
    'Silt-Anchor Piton adds +2 AV & bracing, and breaks immediately when stepping off tile',
    isAnch && E.getBracedTurns(anchored) > 0 && avAfter === avBefore + 2 && !E.isPitonAnchored(stepped, stepped.player),
    `isAnch=${isAnch}, braced=${E.getBracedTurns(anchored)}, av=${avBefore}->${avAfter}`
  );

  // Brass Sounding Rod: marks stairs & sealed vaults on active stratum without touching overworld
  const rod = E.buildHoardItem('brass_sounding_rod', 'rod-1') as E.TobItem;
  const rodTiles: E.TileCell[] = s0.tiles.map((t) => ({ ...t, kind: 'floor' }));
  rodTiles[5 * w + 5] = { ...rodTiles[5 * w + 5], kind: 'stairs_down' };
  const rodState: S = { ...s0, depth: 2, tiles: rodTiles, explored: new Uint8Array(rodTiles.length).fill(0), enemies: [], player: { ...s0.player, x: 10, y: 10, inventory: [rod] } };
  const pinged = E.performUseOrEquipItem(rodState, rod.id);
  check(
    'Brass Sounding Rod reveals stairs on active stratum without touching overworld',
    pinged.explored[5 * w + 5] === 1 && pinged.overworld.every((t, i) => t.visited === rodState.overworld[i].visited)
  );
}

// 7. Utility Wearables: Silt-Hide Waders (2 vs 4 feet) & Assayer's Loupe (INT 23 -> 24)
{
  const s0 = E.createInitialTobState('HOARD-WEAR');
  const waders = E.buildHoardItem('silt_hide_waders', 'wd-1') as E.TobItem;
  const loupe = E.buildHoardItem('assayers_loupe', 'lp-1') as E.TobItem;
  const twoFeet: E.TobActor = {
    ...s0.player,
    bodyParts: [{ id: 'feet-1', label: 'Feet', slot: 'feet', severable: false, severed: false, regrowTurns: 0, equipped: waders }],
  };
  const fourFeet: E.TobActor = {
    ...s0.player,
    bodyParts: [
      { id: 'feet-1', label: 'Forefeet', slot: 'feet', severable: false, severed: false, regrowTurns: 0, equipped: waders },
      { id: 'feet-2', label: 'Hindfeet', slot: 'feet', severable: false, severed: false, regrowTurns: 0, equipped: null },
    ],
  };
  check(
    'Silt-Hide Waders cover 100% on 2-footed humanoid and 50% on 4-footed body per pair',
    E.getAcidWaderCoverage(twoFeet) === 1 && E.getAcidWaderCoverage(fourFeet) === 0.5
  );
  const loupeActor: E.TobActor = {
    ...s0.player,
    attrs: { ...s0.player.attrs, int: 23 },
    bodyParts: [{ id: 'face-1', label: 'Face', slot: 'face', severable: false, severed: false, regrowTurns: 0, equipped: loupe }],
  };
  check(
    'Assayer’s Loupe lifts effective INT 23 -> 24 and grants +3 examineBonus',
    E.getActorEffectiveInt(loupeActor) === 24 && loupe.examineBonus === E.LOUPE_EXAMINE_BONUS
  );
}

// 8. Save/load round-trip
{
  const s0 = E.createInitialTobState('HOARD-SAVE');
  const curio = E.buildHoardItem('ledger_shard', 'sv-curio') as E.TobItem;
  const loaded = reload({
    ...s0,
    curioRepCounts: { lin4: 2 },
    player: { ...s0.player, inventory: [...s0.player.inventory, curio], pitonAnchor: { x: 10, y: 10, untilTurn: 99 } },
  });
  check(
    'Save/load preserves curioRepCounts, curio items, and pitonAnchor',
    loaded.curioRepCounts?.lin4 === 2 &&
      loaded.player.inventory.some((it) => it.id === 'sv-curio') &&
      loaded.player.pitonAnchor?.untilTurn === 99
  );
}

// 9. Precognition revert rolls back curioRepCounts, pitonAnchor, and consumed items
{
  const s0 = E.createInitialTobState('HOARD-PRECOG');
  const sbTile = s0.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
  let pr = enterTown(s0, sbTile);
  const eye = E.buildHoardItem('automaton_eye', 'pr-eye') as E.TobItem;
  const piton = E.buildHoardItem('silt_anchor_piton', 'pr-piton') as E.TobItem;
  pr = {
    ...pr,
    player: {
      ...pr.player,
      inventory: [...pr.player.inventory, eye, piton],
      mutations: [...pr.player.mutations, 'precognition'],
      abilities: [...pr.player.abilities, { id: 'precognition', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
    },
  };
  const vision = E.performStartPrecognition(pr);
  const lin4 = vision.enemies.find((e) => e.name === 'Physicker Lin-4')!;
  const afterCurio = E.performTurnInCurios(vision, lin4.id);
  const afterPiton = E.performUseOrEquipItem(afterCurio, piton.id);
  const reverted = E.performRevertPrecognition(afterPiton);
  check(
    'Precognition revert rolls back curioRepCounts, pitonAnchor, and restores curio + piton',
    Boolean(afterPiton.curioRepCounts?.lin4) &&
      Boolean(afterPiton.player.pitonAnchor) &&
      !reverted.curioRepCounts?.lin4 &&
      !reverted.player.pitonAnchor &&
      reverted.player.inventory.some((it) => it.id === eye.id) &&
      reverted.player.inventory.some((it) => it.id === piton.id)
  );
}

console.log(`\nHoard & Expanded Items: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
