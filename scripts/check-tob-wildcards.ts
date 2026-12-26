/**
 * Step 6: Factions, Asymmetric Creatures & Wildcards checks (bounded Polygel,
 * stripped-stock clones, persistent friction-curable Stat Drain, Blank Rep Writ,
 * and Reprogrammable Recoiler).
 * Run: npx tsx scripts/check-tob-wildcards.ts
 */
import * as E from '../src/utils/tobEngine';
import { type ChronoItemLike, buildCloningDraughtActor, pickPolygelTarget } from '../src/utils/tob/tobChrono';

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

// 1. Bounded Polygel target selection
{
  const polygel = { id: 'poly-1', name: 'Metamorphic Polygel', kind: 'consumable', valueDrams: 240, isMetamorphicPolygel: true };
  const draught = { id: 'cd-1', name: 'Cloning Draught', kind: 'consumable', valueDrams: 500, isCloningDraught: true };
  const quest = { id: 'q-1', name: 'Regulator', kind: 'relic', valueDrams: 900, questId: 'act2' };
  const relic = { id: 'r-1', name: 'Sultan Crown', kind: 'armor', valueDrams: 800, sultanIdx: 0 };
  const blade = { id: 'w-1', name: 'Masterwork Blade', kind: 'weapon', valueDrams: 120, mods: ['masterwork'] };
  const boundShard: ChronoItemLike = { id: 'b-1', name: 'Unindexed Shard', kind: 'relic', valueDrams: 999, bound: 'shard' };
  const fungus: ChronoItemLike = { id: 'f-1', name: 'Luminous Glowcrust', kind: 'armor', valueDrams: 999, isFungus: true };

  const picked = pickPolygelTarget(
    {
      inventory: [polygel, draught, quest, relic, blade] as ChronoItemLike[],
      bodyParts: [
        { id: 'floating', severed: false, equipped: boundShard },
        { id: 'head', severed: false, equipped: fungus },
      ],
    },
    'poly-1'
  );
  check(
    'pickPolygelTarget copies modded weapon and hard-blocks Polygel, Cloning Draught, quest, relic, bound, and fungus',
    picked?.id === 'w-1'
  );
}

// 2. Stripped-stock Cloning Draught clones (both tobChrono helper and liquid impact)
{
  const s0 = E.createInitialTobState('WILDCARD-CLONE');
  const merch = s0.enemies.find((e) => e.isMerchant);
  if (!merch) throw new Error('Expected merchant in start town');
  const merchWithStock: E.TobActor = {
    ...merch,
    isMerchant: true,
    shopStock: [
      { id: 'st-1', name: 'Steel Sword', kind: 'weapon', glyph: '/', color: '#fff', weight: 4, valueDrams: 50, description: '' },
    ],
  };

  let idSeq = 9000;
  const chronoClone = buildCloningDraughtActor(merchWithStock as any, merch.x + 1, merch.y, () => idSeq++);
  check(
    'buildCloningDraughtActor strips isMerchant and shopStock',
    chronoClone.isMerchant === false && chronoClone.shopStock === undefined
  );

  // Liquid impact cloning_draught on adjacent merchant
  const phial: E.TobItem = {
    id: 'cd-phial',
    name: 'Cloning Draught Phial',
    kind: 'consumable',
    glyph: '!',
    color: '#f472b6',
    weight: 1,
    valueDrams: 195,
    description: '',
  };
  void phial;
  const stateWithMerch: E.TobGameState = {
    ...s0,
    enemies: s0.enemies.map((e) =>
      e.id === merch.id ? { ...merchWithStock, x: s0.player.x + 1, y: s0.player.y } : e
    ),
    player: {
      ...s0.player,
      inventory: [
        ...s0.player.inventory,
        {
          id: 'cd-vessel',
          name: 'Glass Phial',
          kind: 'waterskin' as const,
          vesselKind: 'glass_phial' as const,
          liquidKind: 'cloning_draught' as any,
          liquidDrams: 1,
          glyph: '!',
          color: '#f472b6',
          weight: 1,
          valueDrams: 195,
          description: '',
        },
      ],
    },
  };
  const splashed = E.performSplashLiquid(stateWithMerch, 'cd-vessel', s0.player.x + 1, s0.player.y);
  const liquidClone = splashed.enemies.find((e) => e.name.startsWith('Clone of '));
  check(
    'cloning_draught liquid impact strips isMerchant and shopStock from cloned merchant',
    Boolean(liquidClone) && !liquidClone!.isMerchant && liquidClone!.shopStock === undefined
  );
}

// 3. Persistent, friction-curable Stat Drain
{
  const s0 = E.createInitialTobState('WILDCARD-DRAIN');
  const baseStr = E.getActorEffectiveStr(s0.player);
  const baseInt = E.getActorEffectiveInt(s0.player);
  const baseEgo = E.getActorEffectiveEgo(s0.player);

  const drained: E.TobGameState = { ...s0, enemies: [], player: { ...s0.player } };
  E.applyStatDrain(drained.player, 'str', 3);
  E.applyStatDrain(drained.player, 'int', 2);
  E.applyStatDrain(drained.player, 'ego', 2);
  check(
    'applyStatDrain lowers effective stats without mutating base attrs',
    drained.player.attrs.str === s0.player.attrs.str &&
      E.getActorEffectiveStr(drained.player) === baseStr - 3 &&
      E.getActorEffectiveInt(drained.player) === baseInt - 2 &&
      E.getActorEffectiveEgo(drained.player) === baseEgo - 2
  );

  // Persists across waiting and normal salve tonic
  let waited = E.performWait(E.performWait(drained));
  const salve: E.TobItem = {
    id: 'salve-d',
    name: 'Salve Injector',
    kind: 'consumable',
    tonicKind: 'salve',
    healHp: 8,
    glyph: '!',
    color: '#4ade80',
    weight: 1,
    valueDrams: 10,
    description: '',
  };
  waited = E.performUseOrEquipItem(
    { ...waited, player: { ...waited.player, inventory: [...waited.player.inventory, salve] } },
    'salve-d'
  );
  check(
    'Stat Drain persists across wait and normal salve tonic',
    E.getTotalStatDrain(waited.player) === 7 && E.getActorEffectiveStr(waited.player) === baseStr - 3
  );

  // Refused by physicker when too poor, cured when holding 60+ drams
  const doc = s0.enemies.find((e) => e.npcService === 'purgation' || e.merchantSpecialty === 'apothecary');
  if (!doc) throw new Error('Expected physicker/apothecary in start town');
  const poorAttempt = E.performTownCureDrain(
    { ...drained, enemies: s0.enemies, player: { ...drained.player, waterDrams: 10 } },
    doc.id
  );
  check('performTownCureDrain refuses when below DRAIN_CURE_DRAMS', E.getTotalStatDrain(poorAttempt.player) === 7);

  const curedTown = E.performTownCureDrain(
    { ...drained, enemies: s0.enemies, player: { ...drained.player, waterDrams: 100 } },
    doc.id
  );
  check(
    'performTownCureDrain cures all Stat Drain and charges DRAIN_CURE_DRAMS',
    E.getTotalStatDrain(curedTown.player) === 0 &&
      curedTown.player.waterDrams === 100 - E.DRAIN_CURE_DRAMS &&
      E.getActorEffectiveStr(curedTown.player) === baseStr
  );

  // Exotic beast_organ cooking also cures Stat Drain
  const organ: E.TobItem = {
    id: 'organ-d',
    name: 'Beast Heart',
    kind: 'consumable',
    exoticIngredient: 'beast_organ',
    glyph: ',',
    color: '#ef4444',
    weight: 1,
    valueDrams: 12,
    description: '',
  };
  const cookedCure = E.performCookExoticMeal(
    { ...drained, knownRecipes: ['beast_organ'], player: { ...drained.player, waterDrams: 10, inventory: [...drained.player.inventory, organ] } },
    'organ-d'
  );
  check('Exotic beast_organ meal cures Stat Drain', E.getTotalStatDrain(cookedCure.player) === 0);
}

// 4. Blank Faction-Rep Writ & Reprogrammable Recoiler
{
  const s0 = E.createInitialTobState('WILDCARD-ITEMS');
  const writ: E.TobItem = {
    id: 'writ-1',
    name: 'Blank Sultanic Writ',
    kind: 'consumable',
    isRepWrit: true,
    glyph: '?',
    color: '#fde047',
    weight: 1,
    valueDrams: 80,
    description: '',
  };
  const repBefore = s0.factionRep.robots ?? 0;
  const signed = E.performUseRepWrit(
    { ...s0, player: { ...s0.player, inventory: [...s0.player.inventory, writ] } },
    'writ-1',
    'robots'
  );
  check(
    'A writ is worth a modest bump to the faction signed for, and is spent',
    (signed.factionRep.robots ?? 0) === repBefore + E.REP_WRIT_BONUS &&
      E.REP_WRIT_BONUS >= 50 &&
      E.REP_WRIT_BONUS <= 75 &&
      !signed.player.inventory.some((i) => i.id === 'writ-1')
  );
  const again = E.performUseRepWrit({ ...signed, player: { ...signed.player, inventory: [...signed.player.inventory, { ...writ, id: 'writ-2' }] } }, 'writ-2', 'robots');
  check(
    'No faction honours a second, and a refused one is kept',
    again.factionRep.robots === signed.factionRep.robots && again.player.inventory.some((i) => i.id === 'writ-2') && E.getWritRefusal(signed, 'zealots') === null
  );
  const evicted = E.createInitialTobState('WILDCARD-EVICTED', { ...E.DEFAULT_BUILD, playMode: 'roleplay', fugitive: true });
  check('The machines honour none for a Fugitive; others do', E.getWritRefusal(evicted, 'robots') !== null && E.getWritRefusal(evicted, 'zealots') === null);
  check('No loot table holds one', !E.ITEM_TEMPLATES.some((t) => /writ/i.test(t.name) || (t as { isRepWrit?: boolean }).isRepWrit));

  // Every town of two dozen runs walked into: how many are for sale, and that none is ever put back.
  let forSale = 0;
  let mostInARun = 0;
  const writsIn = (s: E.TobGameState) => s.enemies.reduce((n, e) => n + (e.shopStock ?? []).filter((i) => i.isRepWrit).length, 0);
  let relisted = 0;
  for (let k = 0; k < 24; k++) {
    let run = E.performExitToOverworld({ ...E.createInitialTobState(`WRIT-${k}`), enemies: [] });
    let here = 0;
    for (const t of run.overworld.filter((o) => o.settlementId)) {
      const s = E.performEnterZone({ ...run, owX: t.x, owY: t.y });
      const n = writsIn(s);
      here += n;
      if (n > 0) {
        const back = E.performEnterZone({ ...E.performExitToOverworld({ ...s, enemies: s.enemies.map((e) => ({ ...e, shopStock: e.shopStock?.filter((i) => !i.isRepWrit) })) }), turn: s.turn + 1200 * 20 });
        relisted += writsIn(back);
      }
      run = E.performExitToOverworld({ ...s, enemies: [] });
    }
    if (here > 0) forSale++;
    mostInARun = Math.max(mostInARun, here);
  }
  check('At most one is for sale in a whole run, and once bought it is not restocked', mostInARun === 1 && forSale >= 18 && relisted === 0, `${forSale}/24 runs, most ${mostInARun}, relisted ${relisted}`);

  // Every shrine in a great many strata: two to a run, however many are read.
  const under = { ...s0, depth: 1, enemies: [] };
  let deep: E.TobGameState = { ...under, player: { ...under.player, inventory: [] } };
  let firstAt = 0;
  for (let i = 0; i < 60; i++) {
    const at = { ...deep, owX: i % 40, owY: i % 17, player: { ...deep.player } };
    E.findShrineWrit(at);
    if (!firstAt && at.player.inventory.length > 0) firstAt = i + 1;
    deep = at;
  }
  check('Shrines under the ground hold two in a run, and not every one of them', deep.player.inventory.filter((i) => i.isRepWrit).length === 2 && firstAt > 0, `first at shrine ${firstAt}`);
  const surface = { ...under, depth: 0, player: { ...under.player, inventory: [] } };
  for (let i = 0; i < 30; i++) E.findShrineWrit(Object.assign(surface, { owX: i }));
  check('A town shrine holds none', surface.player.inventory.length === 0);

  const recoiler: E.TobItem = {
    id: 'rec-1',
    name: 'Reprogrammable Recoiler',
    kind: 'relic',
    reprogrammable: true,
    glyph: '*',
    color: '#22d3ee',
    weight: 1,
    valueDrams: 120,
    description: '',
    powerCell: 'antimatter',
    cellCharge: 99,
  };
  const home = { owX: s0.owX, owY: s0.owY, zoneName: s0.zoneName };
  const imprinted = E.performImprintRecoiler(
    { ...s0, enemies: [], player: { ...s0.player, inventory: [...s0.player.inventory, recoiler] } },
    'rec-1'
  );
  const movedAway: E.TobGameState = {
    ...imprinted,
    owX: (home.owX + 2) % E.OW_W,
    owY: home.owY,
    viewMode: 'overworld',
    zoneName: 'Distant Salt',
  };
  const recoiled = E.performTriggerImprintedRecoiler(movedAway, 'rec-1');
  check(
    'Reprogrammable Recoiler imprints current zone and returns pilgrim there',
    recoiled.viewMode === 'local' && recoiled.owX === home.owX && recoiled.owY === home.owY
  );

  // Follower travels with pilgrim across surface and cached deep-stratum recoils without duplication
  const companion: E.TobActor = {
    ...s0.player,
    id: 'ally-rec-1',
    name: 'Tame Hound',
    isPlayer: false,
    isFollower: true,
    x: s0.player.x + 1,
    y: s0.player.y,
  };
  const distantLocal = E.performEnterZone({
    ...imprinted,
    owX: (home.owX + 2) % E.OW_W,
    owY: home.owY,
    viewMode: 'overworld',
    enemies: [],
  });
  const withAlly: E.TobGameState = {
    ...distantLocal,
    enemies: [companion],
  };
  const surfaceRecoil = E.performTriggerImprintedRecoiler(withAlly, 'rec-1');
  const depKey = `${distantLocal.owX}:${distantLocal.owY}:${distantLocal.subX ?? 1},${distantLocal.subY ?? 1}:${distantLocal.depth}`;
  const depCached = surfaceRecoil.zoneCache[depKey];
  check(
    'Surface imprinted recoil brings follower along and does not leave a duplicate in departure cache',
    surfaceRecoil.enemies.some((e) => e.id === 'ally-rec-1' && e.isFollower) &&
      (!depCached || !depCached.enemies.some((e) => e.id === 'ally-rec-1'))
  );

  // No re-entry keeps a follower found in a zone's cache, so one left holding there would be lost for good.
  const heldRecoil = E.performTriggerImprintedRecoiler(
    { ...withAlly, enemies: [{ ...companion, holdZone: distantLocal.zoneName }] },
    'rec-1'
  );
  check(
    'A companion told to hold comes along on a recoil, never left in the departure cache',
    heldRecoil.enemies.filter((e) => e.id === 'ally-rec-1').length === 1 &&
      !Object.values(heldRecoil.zoneCache).some((z) => z.enemies.some((e) => e.id === 'ally-rec-1'))
  );

  // Deep-stratum imprinted recoil installs cached map dims via installZoneMap and carries follower
  const site = s0.overworld.find((t) => t.name.includes('Rust Wells'));
  if (!site) throw new Error('Expected an overworld site with stairs down');
  const atSite = E.performEnterZone({ ...s0, owX: site.x, owY: site.y, viewMode: 'overworld', enemies: [] });
  const stairIdx = atSite.tiles.findIndex((t) => t.kind === 'stairs_down');
  const siteDims = E.getMapDims(atSite);
  const sx = stairIdx % siteDims.w;
  const sy = Math.floor(stairIdx / siteDims.w);
  const deepZone = E.performStairs(
    {
      ...atSite,
      enemies: [{ ...companion, x: sx, y: Math.max(1, sy - 1) }],
      player: {
        ...atSite.player,
        x: sx,
        y: sy,
        inventory: [...atSite.player.inventory, recoiler],
      },
    },
    'down'
  );
  const deepDims = E.getMapDims(deepZone);
  const deepImprinted = E.performImprintRecoiler(
    { ...deepZone, enemies: deepZone.enemies.filter((e) => e.isFollower) },
    'rec-1'
  );
  const backUp = E.performStairs(deepImprinted, 'up');
  const backSafe: E.TobGameState = { ...backUp, enemies: backUp.enemies.filter((e) => e.isFollower) };
  const away = E.performEnterZone({
    ...E.performExitToOverworld(backSafe),
    owX: (site.x + 1) % E.OW_W,
    owY: site.y,
  });
  const deepRecoil = E.performTriggerImprintedRecoiler(
    { ...away, enemies: away.enemies.filter((e) => e.isFollower) },
    'rec-1'
  );
  const recoilDims = E.getMapDims(deepRecoil);
  check(
    'Deep-stratum imprinted recoil installs cached map dims and brings follower without duplicating in cache',
    deepZone.depth === 1 &&
      deepRecoil.depth === 1 &&
      recoilDims.w === deepDims.w &&
      recoilDims.h === deepDims.h &&
      deepRecoil.enemies.filter((e) => e.id === 'ally-rec-1' && e.isFollower).length === 1 &&
      !Object.values(deepRecoil.zoneCache).some((z) => z.enemies.some((e) => e.id === 'ally-rec-1'))
  );
}

// A twin of the pilgrim: their kit, but nothing the quest or a Sultan made only once
{
  const s0 = E.createInitialTobState('WILDCARD-TWIN');
  const made = (id: string, part: Partial<E.TobItem>): E.TobItem => ({ id, name: id, kind: 'relic', glyph: '*', color: '#fff', weight: 1, valueDrams: 50, description: '', ...part });
  const plain = made('plain', { kind: 'weapon', slot: 'hand' });
  const inventory = [plain, made('part', { questId: 'act2' }), made('crown', { sultanIdx: 1 })];
  const phial = made('twin-phial', { kind: 'waterskin', vesselKind: 'glass_phial', liquidKind: 'cloning_draught', liquidDrams: 1 });
  const s: E.TobGameState = { ...s0, enemies: [], player: { ...s0.player, inventory: [...inventory, phial] } };
  const poured = E.performPourLiquid(s, 'cloning_draught', s.player.x, s.player.y, phial.id);
  const twin = poured.enemies.find((e) => e.name.startsWith('Clone of '));
  check('A twin carries copies of plain kit only', Boolean(twin) && twin!.inventory.some((i) => i.name === 'plain') && !twin!.inventory.some((i) => i.questId || i.sultanIdx !== undefined));
  const crowned = { ...s.player, bodyParts: s.player.bodyParts.map((bp, i) => (i === 0 ? { ...bp, equipped: inventory[2] } : bp)) };
  const drawn = buildCloningDraughtActor(crowned as any, 1, 1, () => 1);
  check('Nor does it wear a Sultan’s relic', !drawn.bodyParts.some((bp: any) => bp.equipped?.sultanIdx !== undefined));
}

console.log(`\nWildcards: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
