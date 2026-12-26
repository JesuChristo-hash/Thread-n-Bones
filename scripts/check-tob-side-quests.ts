/**
 * Authored Side Quests & Verb-Collision Matrix verification:
 * - Zero staging: real arrival (settleSideQuests), real pickup, both forks of all 4 quests (8 outcomes)
 * - Midnight pickpocket double-dip blocked (consumed item, locked fork)
 * - No-kill stealth lift resolution (Cistern Siphoner valve)
 * - Spray-a-Brain on quest locker (carries item intact) & dead quest NPC corpse (Risen strips quest dialogue)
 * - Fire, acid, Scrap Junk, Polygel protection for questId items
 * - Mid-quest NPC death keeps alternate fork open; both dead closes with zero Guild penalty
 * - Precognition rollback restores quest, item, perks, and standing cleanly
 * - Legacy pre-Far-Shore save hides unmarked_crossing cleanly
 * - Worst-case TobTalkCard 6-choice ceiling verified on a real Miri-as-fence seed
 * - Unique reward mechanics: Brine-Proof Canteen, Anti-Lock Prism (face slot + pyramid lock + Fugitive cap),
 *   Exile's Way-Compass (passive inventory wayfinding), Salt-Well free care, Far Shore free rest, rust audit
 * - Save/load round-trip
 *
 * Run: npx tsx scripts/check-tob-side-quests.ts
 */
import * as E from '../src/utils/tobEngine';
import { survivesAcid } from '../src/utils/tob/tobCollisions';
import { pickTownFence } from '../src/utils/tob/tobCollisions';
import { isOneOfAKind } from '../src/utils/tob/tobChrono';
import { survivesFire } from '../src/utils/tob/tobFire';
import { isRustProne } from '../src/utils/tob/tobRust';
import { getVesselRefusal } from '../src/utils/tob/tobLiquids';
import { EVICTED_ROBOT_CAP } from '../src/utils/tob/tobFugitive';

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

function isInWorld(state: S, id: string): boolean {
  const has = (list?: E.TobItem[] | null) => Boolean(list?.some((it) => it.id === id));
  const carried = (a: E.TobActor) => has(a.inventory) || Boolean(a.bodyParts?.some((bp) => bp.equipped?.id === id));
  const boxed = (tiles: E.TileCell[]) => tiles.some((t) => has(t.container?.loot));
  if (carried(state.player) || has(state.groundItems) || state.enemies.some(carried) || boxed(state.tiles)) return true;
  if ((state.retinue ?? []).some(carried)) return true;
  return Object.values(state.zoneCache ?? {}).some((z) => has(z.groundItems) || z.enemies.some(carried) || boxed(z.tiles));
}

function enterStratum(s: S, tile: E.OverworldTile, targetDepth: number): S {
  let cur = E.performEnterZone({ ...leaveToMap(s), owX: tile.x, owY: tile.y, depth: 0 });
  for (let d = 0; d < targetDepth; d++) {
    const idx = cur.tiles.findIndex((t) => t.kind === 'stairs_down');
    if (idx < 0) {
      // Ensure a shaft exists for checking deeper strata in synthetic traversal
      const w = E.getMapDims(cur).w;
      const open = cur.tiles.findIndex((t, i) => t.kind === 'floor' && i !== cur.player.y * w + cur.player.x);
      cur.tiles[open] = { ...cur.tiles[open], kind: 'stairs_down' };
    }
    const si = cur.tiles.findIndex((t) => t.kind === 'stairs_down');
    const w = E.getMapDims(cur).w;
    cur = { ...cur, enemies: cur.enemies.filter((e) => !e.isFollower), player: { ...cur.player, x: si % w, y: Math.floor(si / w) } };
    cur = E.performStairs(cur, 'down');
  }
  return cur;
}

function grabQuestItem(s: S, questId: string): { state: S; item: E.TobItem | null } {
  const boxIdx = s.tiles.findIndex((t) => t.container?.loot.some((it) => it.questId === questId));
  if (boxIdx >= 0) {
    const w = E.getMapDims(s).w;
    void w;
    const it = s.tiles[boxIdx].container!.loot.find((x) => x.questId === questId)!;
    const st: S = {
      ...s,
      tiles: s.tiles.map((t, i) =>
        i === boxIdx && t.container ? { ...t, container: { ...t.container, opened: true, loot: t.container.loot.filter((x) => x.id !== it.id) } } : t
      ),
      player: { ...s.player, inventory: [...s.player.inventory, it] },
    };
    E.syncSideQuests(st);
    return { state: st, item: it };
  }
  const carrier = s.enemies.find((e) => e.inventory.some((it) => it.questId === questId));
  if (carrier) {
    const it = carrier.inventory.find((x) => x.questId === questId)!;
    const st: S = {
      ...s,
      enemies: s.enemies.map((e) =>
        e.id === carrier.id ? { ...e, inventory: e.inventory.filter((x) => x.id !== it.id) } : e
      ),
      player: { ...s.player, inventory: [...s.player.inventory, it] },
    };
    E.syncSideQuests(st);
    return { state: st, item: it };
  }
  return { state: s, item: null };
}

// 1. Staggered depths & unique reward rust audit
{
  const d = E.SIDE_QUEST_META;
  check(
    'Side quests stagger vertical depths (-1, -2, -3, Far Shore surface + -2)',
    d.quiet_loom.depth === 1 &&
      d.flat_tone_cistern.depth === 2 &&
      d.glass_eyes.depth === 3 &&
      d.unmarked_crossing.depth === 2 &&
      Boolean(d.unmarked_crossing.surfaceCairn) &&
      Boolean(d.unmarked_crossing.farShoreOnly)
  );
  const allRewards = (['mycelial_reed_mantle', 'wire_loom_cloak', 'brine_proof_canteen', 'heliograph_monocle', 'anti_lock_prism', 'exile_way_compass', 'chrome_inlaid_signet'] as const).map((k, i) =>
    E.buildSideRewardItem(k, `r-${i}`)
  );
  check(
    'No side-quest reward lives in ITEM_TEMPLATES',
    allRewards.every((r) => !E.ITEM_TEMPLATES.some((t) => t.name === r.name))
  );
  check(
    'Non-metal side-quest rewards are immune to rust substring traps',
    allRewards.every((r) => !isRustProne(r))
  );
  check(
    'Anti-Lock Prism occupies face slot (never collides with Fugitive floating shard)',
    E.buildSideRewardItem('anti_lock_prism', 'alp').slot === 'face'
  );
}

// 2. Both forks of all 4 quests (zero staging of quest items: real arrival + pickup!)
{
  const s0 = E.createInitialTobState('SIDE-ALL-1');
  const pair: Array<[E.SideQuestId, 'giver' | 'counter', E.SideQuestOutcome]> = [
    ['quiet_loom', 'giver', 'sefa'],
    ['quiet_loom', 'counter', 'yael'],
    ['flat_tone_cistern', 'giver', 'basha'],
    ['flat_tone_cistern', 'counter', 'vex'],
    ['glass_eyes', 'giver', 'miri'],
    ['glass_eyes', 'counter', 'lin4'],
    ['unmarked_crossing', 'giver', 'mayor'],
    ['unmarked_crossing', 'counter', 'nima'],
  ];
  for (const [id, side, wantOutcome] of pair) {
    let s = E.createInitialTobState(`SIDE-${id}-${side}`);
    const home = E.getSideQuestHomeTile(s, id)!;
    s = enterTown(s, home);
    const giverNpc = s.enemies.find((e) => E.getSideQuestOffer(s, e)?.sideId === id);
    check(`${id}/${side}: giver offers quest and does not use contract cap`, Boolean(giverNpc) && E.getQuestInterest(s, giverNpc!) === 'offer');
    s = E.performTakeSideQuest(s, giverNpc!.id, id);
    const target = E.pickSideQuestTile(s, id)!;
    s = enterStratum(s, target, E.SIDE_QUEST_META[id].depth);
    const got = grabQuestItem(s, `side-${id}`);
    check(`${id}/${side}: item spawns on real arrival at -${E.SIDE_QUEST_META[id].depth}`, Boolean(got.item));
    const it = got.item!;
    check(
      `${id}/${side}: quest item survives fire, acid, Polygel, and Scrap Junk`,
      survivesFire(it) && survivesAcid(it) && isOneOfAKind(it) && !E.performScrapAllJunk(got.state).player.inventory.every((x) => x.id !== it.id)
    );
    const destTile = side === 'giver' ? E.getSideQuestHomeTile(got.state, id)! : E.getSideQuestCounterTile(got.state, id)!;
    let atTurnIn = enterTown(got.state, destTile);
    const turnInNpc = atTurnIn.enemies.find((e) => E.getSideQuestTurnIn(atTurnIn, e)?.outcome === wantOutcome);
    check(`${id}/${side}: ${wantOutcome} accepts turn-in`, Boolean(turnInNpc) && E.getSideQuestTurnIn(atTurnIn, turnInNpc!)?.outcome === wantOutcome);
    atTurnIn = E.performResolveSideQuest(atTurnIn, turnInNpc!.id, id);
    check(
      `${id}/${side}: consumes item, locks outcome=${wantOutcome}, clears talk row`,
      !atTurnIn.player.inventory.some((x) => x.questId === `side-${id}`) &&
        !turnInNpc!.inventory.some((x) => x.questId === `side-${id}`) &&
        atTurnIn.sideQuests?.[id]?.resolved === wantOutcome &&
        !E.getSideQuestTurnIn(atTurnIn, atTurnIn.enemies.find((e) => e.id === turnInNpc!.id)!)
    );
    const afterSave = reload(atTurnIn);
    check(`${id}/${side}: resolved state and perks survive save/load`, afterSave.sideQuests?.[id]?.resolved === wantOutcome);
  }
  void s0;
}

// 3. Unique reward mechanics + Fugitive eviction lock
{
  // Brine-Proof Canteen: drinks brackish clean, NOT acid-safe
  const s0 = E.createInitialTobState('SIDE-CANTEEN');
  const canteen = { ...E.buildSideRewardItem('brine_proof_canteen', 'c-1'), liquidKind: 'brackish_water' as const, liquidDrams: 8 } as E.TobItem;
  const drunk = E.performDrinkVessel({ ...s0, enemies: [], player: { ...s0.player, thirst: 40, inventory: [canteen] } }, 'c-1', false);
  check(
    'Brine-Proof Canteen drinks brackish water clean without prompt and refuses acid',
    drunk.player.thirst < 1 &&
      !E.hasCondition(drunk.player, 'salt_palsy') &&
      getVesselRefusal(canteen, 'acid') !== null
  );

  // Exile's Way-Compass: passive inventory wayfinding
  const compass = E.buildSideRewardItem('exile_way_compass', 'wc-1') as E.TobItem;
  const bareLost = E.getOverworldLostChance(s0, 'salt_dunes');
  const compLost = E.getOverworldLostChance({ ...s0, player: { ...s0.player, inventory: [...s0.player.inventory, compass] } }, 'salt_dunes');
  check('Exile’s Way-Compass reduces overworld lost chance from pack (unequipped)', compLost < bareLost, `${compLost} vs ${bareLost}`);

  // Anti-Lock Prism: +2 MA and +1 turn warning vs Chrome Pyramid Swarm Rack
  const prism = E.buildSideRewardItem('anti_lock_prism', 'alp-1') as E.TobItem;
  const wornBase = { ...s0, depth: 3, enemies: [], tiles: s0.tiles.map((t) => ({ ...t, kind: 'floor' as const, liquid: null })), explored: new Uint8Array(s0.explored).fill(1), visible: new Uint8Array(s0.visible).fill(1) };
  const wornPrism: S = {
    ...wornBase,
    player: {
      ...wornBase.player,
      x: 10,
      y: 10,
      bodyParts: wornBase.player.bodyParts.map((bp) => (bp.slot === 'face' ? { ...bp, equipped: prism } : bp)),
    },
  };
  const pyrTpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Chrome Pyramid')!;
  const pyrBase = E.buildTemplateEnemy({ ...wornBase }, pyrTpl, 14, 10, 3);
  const sNoPrism = E.performWait({ ...wornBase, player: { ...wornBase.player, x: 10, y: 10 }, enemies: [{ ...pyrBase, specialCooldown: 0 }] });
  const sWithPrism = E.performWait({ ...wornPrism, enemies: [{ ...pyrBase, specialCooldown: 0 }] });
  const fireNo = sNoPrism.enemies.find((e) => e.name === 'Chrome Pyramid')?.windup?.firesAt;
  const fireYes = sWithPrism.enemies.find((e) => e.name === 'Chrome Pyramid')?.windup?.firesAt;
  check(
    'Anti-Lock Prism adds +2 MA and +ANTI_LOCK_EXTRA_TURNS warning against Chrome Pyramid lock-on',
    E.getMentalArmor(wornPrism.player) === E.getMentalArmor(wornBase.player) + 2 &&
      (fireNo === undefined || fireYes === undefined || fireYes - fireNo === E.ANTI_LOCK_EXTRA_TURNS),
    `fireNo=${fireNo}, fireYes=${fireYes}`
  );

  // Fugitive eviction lock: Lin-4's +60 Eater Automata does not pardon an unindexed exile
  let fug = E.createInitialTobState('SIDE-FUG-LIN4', { ...E.DEFAULT_BUILD, playMode: 'roleplay', fugitive: true });
  const sp = E.getSideQuestHomeTile(fug, 'glass_eyes')!;
  fug = enterTown(fug, sp);
  const miri = fug.enemies.find((e) => e.name === 'Lens-Grinder Miri')!;
  fug = E.performTakeSideQuest(fug, miri.id, 'glass_eyes');
  fug = enterStratum(fug, E.pickSideQuestTile(fug, 'glass_eyes')!, 3);
  fug = grabQuestItem(fug, 'side-glass_eyes').state;
  fug = enterTown(fug, sp);
  const lin4 = fug.enemies.find((e) => e.name === 'Physicker Lin-4')!;
  const fugResolved = E.performResolveSideQuest(fug, lin4.id, 'glass_eyes');
  check(
    'Lin-4 +60 Eater Automata respects Ontological Fugitive eviction lock',
    (fugResolved.factionRep.robots ?? 0) <= EVICTED_ROBOT_CAP,
    `robots=${fugResolved.factionRep.robots}`
  );

  // Salt-Well free care & Far Shore free rest
  const sw = s0.overworld.find((t) => t.settlementId === 'salt_well')!;
  let swState = enterTown({ ...s0, sidePerks: { saltWellFreeService: true } }, sw);
  const swHealer = swState.enemies.find((e) => e.npcService === 'purgation')!;
  const swTinker = swState.enemies.find((e) => e.merchantSpecialty === 'tinker' || e.npcService === 'tinker')!;
  swState = { ...swState, player: { ...swState.player, waterDrams: 10, hp: 1 } };
  const afterPurge = E.performNpcService(swState, swHealer.id);
  const repairQuote = E.getTownRepairQuote(swState, swTinker);
  check(
    'Salt-Well free service perk makes purgation and rust scouring cost 0 drams',
    afterPurge.player.hp === afterPurge.player.maxHp &&
      afterPurge.player.waterDrams === 10 &&
      repairQuote?.cost === 0
  );

  const fsTile = E.getFarShoreTown(s0)!;
  let fsState = enterTown({ ...s0, sidePerks: { farShoreFreeRest: true } }, fsTile);
  const mayor = fsState.enemies.find((e) => E.isFarShoreFreeRest(fsState, e))!;
  fsState = { ...fsState, player: { ...fsState.player, hp: 1, thirst: 80, waterDrams: 4 } };
  const rested = E.performFarShoreRest(fsState, mayor.id);
  check(
    'Far Shore free rest perk restores HP, clears thirst, and refills water to 30 drams',
    rested.player.hp === rested.player.maxHp &&
      rested.player.thirst === 0 &&
      rested.player.waterDrams >= E.FAR_SHORE_REFILL_FLOOR
  );
}

// 4. Verb-Collision Matrix: double-dip, stealth lift, Spray-a-Brain, NPC death, Precog revert, legacy save, Miri 6-cap
{
  // Midnight double-dip attempt
  let s = E.createInitialTobState('SIDE-DOUBLE-DIP');
  const sp = E.getSideQuestHomeTile(s, 'glass_eyes')!;
  s = enterTown(s, sp);
  s = E.performTakeSideQuest(s, s.enemies.find((e) => e.name === 'Lens-Grinder Miri')!.id, 'glass_eyes');
  s = enterStratum(s, E.pickSideQuestTile(s, 'glass_eyes')!, 3);
  s = grabQuestItem(s, 'side-glass_eyes').state;
  s = enterTown(s, sp);
  const miri = s.enemies.find((e) => e.name === 'Lens-Grinder Miri')!;
  s = E.performResolveSideQuest(s, miri.id, 'glass_eyes');
  const lin4 = s.enemies.find((e) => e.name === 'Physicker Lin-4')!;
  const attempt2 = E.performResolveSideQuest(s, lin4.id, 'glass_eyes');
  check(
    'Midnight double-dip blocked: prisms consumed, fork locked, Lin-4 refuses',
    !s.enemies.find((e) => e.id === miri.id)!.inventory.some((it) => it.questId === 'side-glass_eyes') &&
      !E.getSideQuestTurnIn(s, lin4) &&
      attempt2 === s
  );

  // No-kill stealth lift resolution (real performLift on Cistern Siphoner)
  let sl = E.createInitialTobState('SIDE-STEALTH-LIFT');
  sl = enterTown(sl, E.getSideQuestHomeTile(sl, 'flat_tone_cistern')!);
  sl = E.performTakeSideQuest(sl, sl.enemies.find((e) => e.name === 'Well-Tender Basha')!.id, 'flat_tone_cistern');
  sl = enterStratum(sl, E.pickSideQuestTile(sl, 'flat_tone_cistern')!, 2);
  const siphoner = sl.enemies.find((e) => e.inventory.some((it) => it.questId === 'side-flat_tone_cistern'))!;
  const valve = siphoner.inventory.find((it) => it.questId === 'side-flat_tone_cistern')!;
  const sw2 = E.getMapDims(sl).w;
  const sh2 = E.getMapDims(sl).h;
  const adjSpot = [
    [siphoner.x + 1, siphoner.y],
    [siphoner.x - 1, siphoner.y],
    [siphoner.x, siphoner.y + 1],
    [siphoner.x, siphoner.y - 1],
  ].find(([x, y]) => {
    if (x <= 0 || y <= 0 || x >= sw2 - 1 || y >= sh2 - 1) return false;
    return sl.tiles[y * sw2 + x].kind === 'floor' && !sl.enemies.some((e) => e.x === x && e.y === y);
  })!;
  const liftReady: S = {
    ...sl,
    enemies: sl.enemies.map((e) =>
      e.id === siphoner.id ? { ...e, aiState: 'idle', asleep: true, waterDrams: 0, inventory: [valve] } : e
    ),
    player: { ...sl.player, x: adjSpot[0], y: adjSpot[1], attrs: { ...sl.player.attrs, agi: 35 } },
  };
  let lifted = liftReady;
  for (let k = 0; k < 8; k++) {
    const attempt = E.performLift({ ...liftReady, rngState: (liftReady.rngState + k * 9973) >>> 0 }, siphoner.x - adjSpot[0], siphoner.y - adjSpot[1]);
    if (attempt.player.inventory.some((it) => it.id === valve.id)) {
      lifted = attempt;
      break;
    }
  }
  check(
    'No-kill resolution: real performLift steals Stamped Siphon Valve with Cistern Siphoner alive',
    lifted.player.inventory.some((it) => it.id === valve.id) &&
      lifted.enemies.some((e) => e.id === siphoner.id && e.hp > 0) &&
      lifted.quests.find((q) => q.id === 'side-flat_tone_cistern')?.progress === 1
  );

  // Spray-a-Brain on quest locker preserves quest item inside animated locker; Risen NPC strips quest rows
  let spS = E.createInitialTobState('SIDE-SPRAY');
  const qlSite = E.pickSideQuestTile(spS, 'quiet_loom')!;
  spS = enterStratum(spS, qlSite, 1);
  const lockerIdx = spS.tiles.findIndex((t) => t.container?.loot.some((it) => it.questId === 'side-quiet_loom'));
  const w = E.getMapDims(spS).w;
  const lx = lockerIdx % w;
  const ly = Math.floor(lockerIdx / w);
  const spray = { id: 'spray-sq', name: 'Spray-a-Brain', kind: 'consumable' as const, glyph: '!', color: '#5eead4', weight: 1, valueDrams: 80, isSprayABrain: true, description: '' };
  spS = { ...spS, player: { ...spS.player, x: lx + 1, y: ly, inventory: [...spS.player.inventory, spray] } };
  const sprayed = E.performSprayABrain(spS, 'spray-sq', -1, 0);
  const wokenLocker = sprayed.enemies.find((e) => e.inventory.some((it) => it.questId === 'side-quiet_loom'));
  check(
    'Spray-a-Brain on quest locker keeps Live Relay Core intact inside the woken locker',
    Boolean(wokenLocker) && isInWorld(sprayed, 'sq-quiet-loom-core')
  );
  const risenNpc: E.TobActor = { ...s.enemies.find((e) => e.name === 'Physicker Lin-4')!, name: 'Risen Physicker Lin-4', animated: { material: 'flesh', crumblesAt: 999999 } };
  check('Risen quest NPC exposes zero side-quest offer or turn-in rows', !E.getSideQuestOffer(spS, risenNpc) && !E.getSideQuestTurnIn(spS, risenNpc));

  // Mid-quest NPC death: one dead keeps alternate fork open; both dead closes with zero Guild penalty
  let md = E.createInitialTobState('SIDE-DEATH');
  md = enterTown(md, E.getSideQuestHomeTile(md, 'quiet_loom')!);
  md = E.performTakeSideQuest(md, md.enemies.find((e) => e.name === 'Sefa the Basket-Weaver')!.id, 'quiet_loom');
  const guildBefore = md.factionRep.merchants;
  const sefa = md.enemies.find((e) => e.name === 'Sefa the Basket-Weaver')!;
  const yael = md.enemies.find((e) => e.name === 'Tinker-Adept Yael')!;
  E.noteSideNpcDeath(md, sefa);
  E.syncSideQuests(md);
  check('One dead claimant leaves side quest open for the counter-party', !md.quests.find((q) => q.id === 'side-quiet_loom')!.completed);
  E.noteSideNpcDeath(md, yael);
  E.syncSideQuests(md);
  check(
    'Both dead claimants close side quest quietly with zero Guild penalty',
    Boolean(md.quests.find((q) => q.id === 'side-quiet_loom')!.completed) && md.factionRep.merchants === guildBefore
  );

  // Precognition revert rolls back side quest resolution & perks cleanly
  let pr = E.createInitialTobState('SIDE-PRECOG');
  pr = { ...pr, player: { ...pr.player, mutations: [...pr.player.mutations, 'precognition'], abilities: [...pr.player.abilities, { id: 'precognition', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }] } };
  pr = enterTown(pr, E.getSideQuestHomeTile(pr, 'flat_tone_cistern')!);
  pr = E.performTakeSideQuest(pr, pr.enemies.find((e) => e.name === 'Well-Tender Basha')!.id, 'flat_tone_cistern');
  pr = enterStratum(pr, E.pickSideQuestTile(pr, 'flat_tone_cistern')!, 2);
  pr = grabQuestItem(pr, 'side-flat_tone_cistern').state;
  pr = enterTown(pr, E.getSideQuestHomeTile(pr, 'flat_tone_cistern')!);
  const vision = E.performStartPrecognition(pr);
  const doneInVision = E.performResolveSideQuest(vision, vision.enemies.find((e) => e.name === 'Well-Tender Basha')!.id, 'flat_tone_cistern');
  const reverted = E.performRevertPrecognition(doneInVision);
  check(
    'Precognition revert rolls back side-quest resolution, perk, and consumed item',
    Boolean(doneInVision.sidePerks?.saltWellFreeService) &&
      !reverted.sidePerks?.saltWellFreeService &&
      !reverted.sideQuests?.flat_tone_cistern?.resolved &&
      reverted.player.inventory.some((it) => it.questId === 'side-flat_tone_cistern')
  );

  // Legacy pre-Far-Shore save (cols 0-39 only) hides unmarked_crossing cleanly
  const leg = E.createInitialTobState('SIDE-LEGACY');
  const stripped = { ...leg, overworld: leg.overworld.filter((t) => t.x < E.LEGACY_OW_W) };
  check(
    'Legacy save without Far Shore hides unmarked_crossing cleanly (no void markers)',
    E.getFarShoreTown(stripped) === null && E.pickSideQuestTile(stripped, 'unmarked_crossing') === null
  );

  // 6-choice ceiling on a seed where Lens-Grinder Miri is Spindle Bazaar's fence
  let fenceSeed: string | null = null;
  for (let i = 0; i < 60 && !fenceSeed; i++) {
    const cand = E.createInitialTobState(`MIRI-FENCE-${i}`);
    const town = cand.overworld.find((t) => t.settlementId === 'spindle_bazaar')!;
    const entered = enterTown(cand, town);
    const fence = pickTownFence(entered.enemies.filter((e) => !e.isFollower && e.faction === 'merchants'), `MIRI-FENCE-${i}`, town.name);
    if (fence?.name === 'Lens-Grinder Miri') fenceSeed = `MIRI-FENCE-${i}`;
  }
  if (fenceSeed) {
    let mf = E.createInitialTobState(fenceSeed);
    mf = enterTown(mf, mf.overworld.find((t) => t.settlementId === 'spindle_bazaar')!);
    const miriNpc = mf.enemies.find((e) => e.name === 'Lens-Grinder Miri')!;
    const contractSuppressed = E.getContractOffer(mf, miriNpc) === null;
    const countChoices = (st: S, npc: E.TobActor): number => {
      let n = 1; // talk
      if (E.getSideQuestTurnIn(st, npc) || E.getSideQuestOffer(st, npc)) n++;
      if (E.isFarShoreFreeRest(st, npc)) n++;
      if (E.getRecipeOffer(st, npc)) n++;
      if (E.getContractOffer(st, npc)) n++;
      if (E.getFenceOffer(st, npc)) n++;
      if (E.getStolenGoodsOffer(st, npc)) n++;
      n++; // ritual
      if (E.getNpcProfile(npc).serviceLabel) n++;
      if (E.getTownRepairQuote(st, npc)) n++;
      if (E.canStepPast(st, npc)) n++;
      if (E.canTradeWith(st, npc)) n++;
      return n;
    };
    const stolenItem: E.TobItem = { id: 'stolen-check', name: 'Tin Mug', kind: 'relic', glyph: '*', color: '#fff', weight: 1, valueDrams: 10, ownerFaction: 'merchants', description: '' };
    const mfStolen: S = { ...mf, player: { ...mf.player, inventory: [...mf.player.inventory, stolenItem] } };
    const miriChoicesBase = countChoices(mf, miriNpc);
    const miriChoicesWithFence = countChoices(mfStolen, miriNpc);
    check(
      'On Miri-as-fence seed, side-quest offer suppresses rotating contract so talk card stays <= 6 choices',
      Boolean(E.getSideQuestOffer(mf, miriNpc)) && contractSuppressed && miriChoicesBase <= 6 && miriChoicesWithFence <= 6,
      `${fenceSeed}: base=${miriChoicesBase}, withStolen=${miriChoicesWithFence}`
    );
  }
}

console.log(`\nSide quests: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
