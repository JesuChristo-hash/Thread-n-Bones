/**
 * Step 4: Matter, Destructive Chemistry & Exotic Cooking checks.
 * Run: npx tsx scripts/check-tob-matter.ts
 */
import * as E from '../src/utils/tobEngine';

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

// 1. Fresh-water vessel mix guard & sparse tile mixture
{
  const pureWaterVessel = { liquidKind: 'water' as const, liquidDrams: 8 };
  const oilVessel = { liquidKind: 'oil' as const, liquidDrams: 4 };
  check(
    'checkVesselMixGuard refuses contaminating pure fresh-water vessel unless allowed',
    Boolean(E.checkVesselMixGuard(pureWaterVessel, 'oil')) &&
      E.checkVesselMixGuard(pureWaterVessel, 'oil', true) === null &&
      E.checkVesselMixGuard(pureWaterVessel, 'water') === null &&
      E.checkVesselMixGuard(oilVessel, 'acid') === null
  );

  const singleMix = E.compactTileMixture({ kind: 'water', drams: 4, mixture: { water: 4 } });
  const multiMix = E.compactTileMixture({ kind: 'water', drams: 6, mixture: { water: 4, oil: 2 } });
  check(
    'compactTileMixture strips single-liquid mixture and preserves multi-liquid mixture',
    singleMix?.mixture === undefined &&
      Boolean(multiMix?.mixture?.water === 4 && multiMix?.mixture?.oil === 2)
  );
}

// 2. Actor wetness / staining
{
  const s0 = E.createInitialTobState('MATTER-STAIN');
  const dims = E.getMapDims(s0);
  const px = s0.player.x;
  const py = s0.player.y;
  const idx = py * dims.w + px;

  // Oil stain flares on burn
  const oiled: E.TobGameState = {
    ...s0,
    enemies: [],
    player: { ...s0.player, hp: 30, maxHp: 30, burnTurns: 2, stain: { liquid: 'oil', turns: 5 } },
  };
  const flared = E.performWait(oiled);
  check(
    'Oil stain flares on burn (+burnTurns, deals extra fire damage, consumes stain)',
    flared.player.hp < 29 && !flared.player.stain
  );

  // Water stain douses fire
  const wet: E.TobGameState = {
    ...s0,
    enemies: [],
    player: { ...s0.player, hp: 30, maxHp: 30, burnTurns: 3, stain: { liquid: 'water', turns: 5 } },
  };
  const doused = E.performWait(wet);
  check('Water stain quenches burning', doused.player.burnTurns === 0);

  // Acid stain ticks damage and expires
  const acided: E.TobGameState = {
    ...s0,
    enemies: [],
    player: { ...s0.player, hp: 30, maxHp: 30, stain: { liquid: 'acid', turns: 1 } },
  };
  const burned = E.performWait(acided);
  check('Acid stain deals 1 damage and expires', burned.player.hp === 29 && !burned.player.stain);

  // Stepping in a liquid pool applies stain
  const poolTiles = s0.tiles.slice();
  poolTiles[idx] = { ...poolTiles[idx], liquid: { kind: 'oil', drams: 3 } };
  const pooled = E.performWait({ ...s0, enemies: [], tiles: poolTiles });
  check('Standing in a 2+ dram pool stains the actor', pooled.player.stain?.liquid === 'oil');
}

// 3. Typed gases + high-rank corrosive wall erosion
{
  const s0 = E.createInitialTobState('MATTER-GAS');
  const dims = E.getMapDims(s0);
  const px = s0.player.x;
  const py = s0.player.y;
  const idx = py * dims.w + px;

  // Sleep gas
  const sleepTiles = s0.tiles.slice();
  sleepTiles[idx] = { ...sleepTiles[idx], gasTurns: 3, gasKind: 'sleep', gasDmg: 0 };
  const slept = E.performWait({
    ...s0,
    enemies: [],
    tiles: sleepTiles,
    player: { ...s0.player, attrs: { ...s0.player.attrs, tou: 4 } },
  });
  // The turns are spent before the action returns (engine/held.ts).
  check('Sleep gas costs a low-Toughness pilgrim 2 turns', slept.turn === s0.turn + 3, `${slept.turn - s0.turn}`);

  // Poison gas
  const poisonTiles = s0.tiles.slice();
  poisonTiles[idx] = { ...poisonTiles[idx], gasTurns: 3, gasKind: 'poison', gasDmg: 2 };
  const poisoned = E.performWait({ ...s0, enemies: [], tiles: poisonTiles, player: { ...s0.player, hp: 30, maxHp: 30 } });
  check('Poison gas poisons and damages', poisoned.player.poisonTurns >= 1 && poisoned.player.hp < 30, `hp=${poisoned.player.hp}, poison=${poisoned.player.poisonTurns}`);

  // Flammable gas ignites near fire
  const flamTiles = s0.tiles.slice();
  flamTiles[idx] = { ...flamTiles[idx], gasTurns: 4, gasKind: 'flammable', fireTurns: 0 };
  flamTiles[idx + 1] = { ...flamTiles[idx + 1], fireTurns: 3 };
  const ignited = E.performWait({ ...s0, enemies: [], tiles: flamTiles });
  check(
    'Flammable gas ignites near fire and clears gasTurns',
    (ignited.tiles[idx].fireTurns ?? 0) > 0 && (ignited.tiles[idx].gasTurns ?? 0) === 0
  );

  // High-rank corrosive_gas erodes plain walls while sparing chrome & borders
  const wallX = Math.min(dims.w - 2, px + 1);
  const wallY = py;
  const wallIdx = wallY * dims.w + wallX;
  const chromeX = Math.max(1, px - 1);
  const chromeIdx = wallY * dims.w + chromeX;
  const erodeTiles = s0.tiles.slice();
  erodeTiles[wallIdx] = { ...erodeTiles[wallIdx], kind: 'wall', material: 'salt', wallHp: 5, maxWallHp: 14 };
  erodeTiles[chromeIdx] = { ...erodeTiles[chromeIdx], kind: 'wall', material: 'chrome', wallHp: 48, maxWallHp: 48 };
  const gasser: E.TobGameState = {
    ...s0,
    enemies: [],
    tiles: erodeTiles,
    player: {
      ...s0.player,
      mutations: ['corrosive_gas'],
      mutationRanks: { corrosive_gas: 4 },
      abilities: [{ id: 'corrosive_gas', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 }],
    },
  };
  const eroded = E.performUseAbility(gasser, 'corrosive_gas', px, py);
  check(
    'Rank 4+ corrosive_gas erodes plain salt wall while sparing chrome',
    eroded.tiles[wallIdx].kind === 'rubble' && eroded.tiles[chromeIdx].kind === 'wall'
  );
}

// 4. Burrowing
{
  const s0 = E.createInitialTobState('MATTER-BURROW');
  const dims = E.getMapDims(s0);
  const px = s0.player.x;
  const py = s0.player.y;
  const wx = Math.min(dims.w - 2, px + 1);
  const wIdx = py * dims.w + wx;
  const cx = Math.max(1, px - 1);
  const cIdx = py * dims.w + cx;

  const tiles = s0.tiles.slice();
  tiles[wIdx] = { ...tiles[wIdx], kind: 'wall', material: 'salt', wallHp: 14, maxWallHp: 14 };
  tiles[cIdx] = { ...tiles[cIdx], kind: 'wall', material: 'chrome', wallHp: 48, maxWallHp: 48 };

  const burrower: E.TobGameState = {
    ...s0,
    enemies: [],
    tiles,
    player: { ...s0.player, mutations: [...s0.player.mutations, 'burrowing_claws'] },
  };
  let tunneled = E.performBurrowStep(burrower, wx - px, 0);
  const oneBlow = tunneled.tiles[wIdx].kind;
  for (let i = 0; i < 5 && tunneled.tiles[wIdx].kind === 'wall'; i++) tunneled = E.performBurrowStep(tunneled, wx - px, 0);
  const refusedChrome = E.performBurrowStep(burrower, cx - px, 0);
  check(
    'performBurrowStep breaches plain salt wall and steps in, while refusing chrome',
    oneBlow === 'wall' && tunneled.tiles[wIdx].kind === 'rubble' &&
      tunneled.player.x === wx &&
      refusedChrome.tiles[cIdx].kind === 'wall' &&
      refusedChrome.player.x === px
  );

  // The screen sends Ctrl + direction here when a pickaxe is in hand: it must bite as hard as plain digging does.
  const hand = s0.player.bodyParts.find((b) => b.slot === 'hand')!;
  const pick = { id: 'pick', name: 'Mining Pickaxe', kind: 'weapon', slot: 'hand', isPickaxe: true, glyph: '/', color: '#fff', weight: 5, valueDrams: 20, description: '' } as E.TobItem;
  const stone = s0.tiles.slice();
  stone[wIdx] = { ...stone[wIdx], kind: 'wall', material: 'stone', wallHp: 60, maxWallHp: 60 };
  const miner: E.TobGameState = {
    ...s0,
    enemies: [],
    tiles: stone,
    player: { ...s0.player, attrs: { ...s0.player.attrs, str: 24 }, bodyParts: s0.player.bodyParts.map((b) => (b.id === hand.id ? { ...b, equipped: pick } : b)) },
  };
  const dug = E.performMoveOrAttack(miner, wx - px, 0, true).tiles[wIdx].wallHp;
  const burrowed = E.performBurrowStep(miner, wx - px, 0).tiles[wIdx].wallHp;
  check('Burrowing with a pickaxe counts Strength, as digging does', burrowed === dug && burrowed === 60 - 5, `dig ${dug}, burrow ${burrowed}`);
}

// 5. Exotic cooking bridges
{
  const s0 = E.createInitialTobState('MATTER-COOK');
  const baseEgo = E.getActorEffectiveEgo(s0.player);
  const items: E.TobItem[] = [
    { id: 'ex-love', name: 'Pheromone Resin', kind: 'consumable', exoticIngredient: 'love_resin', glyph: ',', color: '#f472b6', weight: 1, valueDrams: 10, description: '' },
    { id: 'ex-spore', name: 'Luminous Spore-Cap', kind: 'consumable', exoticIngredient: 'spore_cap', glyph: ',', color: '#4ade80', weight: 1, valueDrams: 8, description: '' },
    { id: 'ex-organ', name: 'Beast Heart', kind: 'consumable', exoticIngredient: 'beast_organ', glyph: ',', color: '#ef4444', weight: 1, valueDrams: 12, description: '' },
    { id: 'ex-nectar', name: 'Drop of Eater Nectar', kind: 'consumable', exoticIngredient: 'nectar_drop', glyph: '!', color: '#fde047', weight: 1, valueDrams: 50, description: '' },
  ];
  const withItems: E.TobGameState = {
    ...s0,
    knownRecipes: [...E.EXOTIC_KINDS],
    enemies: [],
    player: {
      ...s0.player,
      waterDrams: 10,
      hp: 10,
      maxHp: 40,
      bleedTurns: 4,
      poisonTurns: 4,
      conditions: [{ id: 'ash_lung', stage: 'active', startedTurn: 1 }],
      inventory: [...s0.player.inventory, ...items],
    },
  };
  const loved = E.performCookExoticMeal(withItems, 'ex-love');
  check(
    'Exotic cooking love_resin grants +4 Ego and tempBeguileTurns',
    E.getActorEffectiveEgo(loved.player) === baseEgo + 4 && (loved.player.tempBeguileTurns ?? 0) > 0
  );

  const spored = E.performCookExoticMeal(loved, 'ex-spore');
  check('Exotic cooking spore_cap cures ash_lung', !E.hasCondition(spored.player, 'ash_lung'));

  const organed = E.performCookExoticMeal(spored, 'ex-organ');
  check(
    'Exotic cooking beast_organ heals and clears bleed/poison',
    organed.player.bleedTurns === 0 && organed.player.poisonTurns === 0 && organed.player.hp > spored.player.hp
  );

  const nectared = E.performCookExoticMeal(organed, 'ex-nectar');
  const gainedAttr = nectared.player.attrs.str > organed.player.attrs.str;
  const gainedHp = nectared.player.maxHp > organed.player.maxHp;
  check('Exotic cooking nectar_drop grants either +1 all attrs or +4 Max HP', gainedAttr || gainedHp);
}

console.log(`\nMatter: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
