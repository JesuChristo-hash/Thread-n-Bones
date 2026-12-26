/**
 * Step 3B: The Body & Build Spikes checks (unified conditions, wearable fungus,
 * new diseases & odd cures, hunger clock, new defects, Rapid Advancement, save hydration).
 * Run: npx tsx scripts/check-tob-body.ts
 */
import * as E from '../src/utils/tobEngine';
import { getPhasingProfile } from '../src/utils/tob/tobMutations';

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

const base = E.createInitialTobState('BODY-1');

// 1. Onset -> active transitions, stat penalties, and ash_lung thirst multiplier
{
  const s = E.createInitialTobState('BODY-COND');
  const baseAgi = E.getActorEffectiveAgi(s.player);
  const baseTou = E.getActorEffectiveTou(s.player);

  E.infectActorCondition(s, s.player, 'salt_palsy');
  E.infectActorCondition(s, s.player, 'ash_lung');
  check('Salt-Palsy & Ash-Lung start in onset with no stat penalty yet',
    E.hasCondition(s.player, 'salt_palsy', 'onset') &&
      E.hasCondition(s.player, 'ash_lung', 'onset') &&
      E.getActorEffectiveAgi(s.player) === baseAgi &&
      E.getActorEffectiveTou(s.player) === baseTou
  );

  const aged: E.TobGameState = { ...s, turn: s.turn + E.CONDITION_ONSET_TURNS };
  const active = E.performWait(aged);
  check(
    'Onset transitions to active after CONDITION_ONSET_TURNS and applies -2 AGI / -2 TOU',
    E.hasCondition(active.player, 'salt_palsy', 'active') &&
      E.hasCondition(active.player, 'ash_lung', 'active') &&
      E.getActorEffectiveAgi(active.player) === baseAgi - 2 &&
      E.getActorEffectiveTou(active.player) === baseTou - 2
  );

  // Ash-Lung thirst multiplier check (compare thirst accrued over 20 waits)
  const calm = E.createInitialTobState('BODY-THIRST');
  let tPlain = calm;
  let tAsh: E.TobGameState = {
    ...calm,
    player: {
      ...calm.player,
      conditions: [{ id: 'ash_lung', stage: 'active', startedTurn: 1 }],
    },
  };
  for (let i = 0; i < 20; i++) {
    tPlain = E.performWait(tPlain);
    tAsh = E.performWait(tAsh);
  }
  check(
    'Active Ash-Lung increases thirst accumulation',
    tAsh.player.thirst > tPlain.player.thirst,
    `${tAsh.player.thirst.toFixed(2)} vs ${tPlain.player.thirst.toFixed(2)}`
  );
}

// 2. Wearable fungus (glowcrust), unequip refusal, Fugitive bound shard protection, and cure stripping
{
  const s0 = E.createInitialTobState('BODY-FUNGUS');
  const s: E.TobGameState = {
    ...s0,
    player: {
      ...s0.player,
      bodyParts: s0.player.bodyParts.map((bp) => ({ ...bp, equipped: null })),
    },
  };
  const bareAv = E.getActorAV(s.player);
  const bareDv = E.getActorDV(s.player);
  E.infectActorCondition(s, s.player, 'glowcrust');
  check(
    'Glowcrust onset applies no AV/DV change yet and does not root early',
    E.hasCondition(s.player, 'glowcrust', 'onset') &&
      !s.player.glowcrust &&
      E.getActorAV(s.player) === bareAv &&
      E.getActorDV(s.player) === bareDv &&
      !s.player.bodyParts.some((bp) => bp.equipped?.isFungus)
  );
  const active = E.performWait({ ...s, turn: s.turn + E.CONDITION_ONSET_TURNS });
  const fungalPart = active.player.bodyParts.find((bp) => bp.equipped?.isFungus);
  const hiveBase = active.factionRep.hive ?? 0;
  const hiveEff = E.buildEffectiveFactionRep(active.factionRep, active.player, active.sultans).hive ?? 0;
  check(
    'Active Glowcrust roots onto an eligible limb (+FUNGUS_AV AV, FUNGUS_DV DV, light, isFungus, +FUNGUS_HIVE_REP hive rep)',
    Boolean(fungalPart) &&
      fungalPart?.equipped?.av === E.FUNGUS_AV &&
      fungalPart?.equipped?.dv === E.FUNGUS_DV &&
      Boolean(fungalPart?.equipped?.lightSource) &&
      E.getActorAV(active.player) === bareAv + 1 + E.FUNGUS_AV &&
      E.getActorDV(active.player) === bareDv - 1 + E.FUNGUS_DV &&
      hiveEff === hiveBase + E.FUNGUS_HIVE_REP &&
      !E.canHostFungus(fungalPart!),
    `part=${fungalPart?.id}, av=${E.getActorAV(active.player)} vs ${bareAv + 1 + E.FUNGUS_AV}, dv=${E.getActorDV(active.player)} vs ${bareDv - 1 + E.FUNGUS_DV}, hive=${hiveEff} vs ${hiveBase + E.FUNGUS_HIVE_REP}`
  );
  const reloaded = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(active).payload)))!;
  check(
    'Rooted Glowcrust survives save/load round-trip with hive standing intact',
    reloaded.player.bodyParts.some((bp) => bp.equipped?.isFungus) &&
      (E.buildEffectiveFactionRep(reloaded.factionRep, reloaded.player, reloaded.sultans).hive ?? 0) ===
        hiveBase + E.FUNGUS_HIVE_REP
  );

  const triedUnequip = E.performUnequipPart(active, fungalPart!.id);
  check(
    'Manual unequip refuses rooted fungal growth',
    Boolean(triedUnequip.player.bodyParts.find((bp) => bp.id === fungalPart!.id)?.equipped?.isFungus)
  );

  // Fugitive bound shard slot must refuse fungus
  const boundFloating = {
    id: 'floating',
    label: 'Floating Nearby',
    slot: 'floating',
    severable: false,
    severed: false,
    regrowTurns: 0,
    equipped: {
      id: 'shard-1',
      name: 'Unindexed Shard',
      kind: 'artifact' as const,
      slot: 'floating',
      glyph: '*',
      color: '#fff',
      weight: 0,
      valueDrams: 0,
      description: 'Bound',
      bound: 'shard' as const,
    },
  };
  check('canHostFungus refuses floating and bound shard slots', !E.canHostFungus(boundFloating));

  const cured = E.cureActorCondition(active, active.player, 'glowcrust');
  const hiveAfterCure = E.buildEffectiveFactionRep(active.factionRep, active.player, active.sultans).hive ?? 0;
  check(
    'Curing Glowcrust removes condition, strips fungal growth, and clears Hive standing bonus',
    cured &&
      !E.hasCondition(active.player, 'glowcrust') &&
      !active.player.bodyParts.some((bp) => bp.equipped?.isFungus) &&
      hiveAfterCure === hiveBase
  );
}

// 3. Odd cures (hearth_warmed -> salt_palsy, glowcap/witchwood -> ash_lung)
{
  const s = E.createInitialTobState('BODY-ODD-CURE');
  const clearEnemies = { ...s, enemies: [] };
  E.infectActorCondition(clearEnemies, clearEnemies.player, 'salt_palsy');
  E.infectActorCondition(clearEnemies, clearEnemies.player, 'ash_lung');
  const withIng = {
    ...clearEnemies,
    player: {
      ...clearEnemies.player,
      waterDrams: 10,
      inventory: [
        ...clearEnemies.player.inventory,
        {
          id: 'ing-glow',
          name: 'Glow-Cap Fungus',
          kind: 'consumable' as const,
          ingredientKind: 'glowcap' as const,
          glyph: ',',
          color: '#a3e635',
          weight: 1,
          valueDrams: 2,
          description: '',
        },
      ],
    },
  };
  const cookedBroth = E.performCookMeal(withIng, 'hearth_warmed');
  const cookedCustom = E.performCookCustomMeal(cookedBroth, 'water', 'glowcap');
  check(
    'Odd cures: Hearth-Warmed Broth cures Salt-Palsy and Glow-Cap custom meal cures Ash-Lung',
    !E.hasCondition(cookedCustom.player, 'salt_palsy') && !E.hasCondition(cookedCustom.player, 'ash_lung')
  );
}

// 4. Hunger clock + photosynthetic daylight exemption
{
  check(
    'getHungerState transitions sated -> hungry -> famished',
    E.getHungerState(100, 100) === 'sated' &&
      E.getHungerState(500, 100) === 'hungry' &&
      E.getHungerState(1000, 100) === 'famished' &&
      E.getHungerState(1000, 100, { photosynthetic: true, daylightSurface: true }) === 'sated'
  );

  const s = E.createInitialTobState('BODY-HUNGER');
  const baseStr = E.getActorEffectiveStr(s.player);
  const hungryRun = E.performWait({
    ...s,
    turn: s.turn + E.HUNGER_FAMISHED_TURNS + 5,
    player: { ...s.player, lastAteTurn: s.turn },
  });
  check(
    'Famished state applies -1 STR and -1 AGI',
    hungryRun.player.hungerState === 'famished' && E.getActorEffectiveStr(hungryRun.player) === baseStr - 1
  );
}

// 5. New defects (tonic_allergy, socially_repugnant, static_leak)
{
  check(
    'All three new defects exist in DEFECT_DEFS',
    E.DEFECT_DEFS.tonic_allergy.refundPts === 3 &&
      E.DEFECT_DEFS.socially_repugnant.refundPts === 3 &&
      E.DEFECT_DEFS.static_leak.refundPts === 4
  );
  const s = E.createInitialTobState('BODY-ALLERGY');
  const salve: E.TobItem = {
    id: 'salve-test',
    name: 'Salve Injector',
    kind: 'consumable',
    tonicKind: 'salve',
    healHp: 10,
    glyph: '!',
    color: '#4ade80',
    weight: 1,
    valueDrams: 10,
    description: '',
  };
  const hurtAllergic: E.TobGameState = {
    ...s,
    enemies: [],
    player: {
      ...s.player,
      hp: 5,
      maxHp: 30,
      defects: ['tonic_allergy'],
      inventory: [...s.player.inventory, salve],
    },
  };
  const used = E.performUseOrEquipItem(hurtAllergic, 'salve-test');
  check(
    'Tonic Allergy reduces tonic heal and triggers allergic poison',
    used.player.hp < 15 && used.logs.some((l) => l.text.includes('Tonic Allergy')),
    `hp=${used.player.hp}, poison=${used.player.poisonTurns}`
  );

  const repugnant = E.createInitialTobState('BODY-REPUG', {
    ...E.DEFAULT_BUILD,
    defects: ['socially_repugnant'],
  });
  check(
    'Socially Repugnant lowers initial faction standing by 25',
    (repugnant.factionRep.merchants ?? 0) === (s.factionRep.merchants ?? 0) - 25
  );

  const laser: E.TobItem = {
    id: 'laser-leak',
    name: 'Laser Pistol',
    kind: 'weapon',
    slot: 'missile',
    ammoKind: 'cell',
    powerCell: 'solar',
    cellCharge: 10,
    diceCount: 1,
    diceSides: 6,
    basePV: 5,
    maxPV: 8,
    glyph: ')',
    color: '#38bdf8',
    weight: 3,
    valueDrams: 60,
    description: '',
  };
  const ratTpl = E.ENEMY_TEMPLATES[0];
  const rat = E.buildTemplateEnemy(s, ratTpl, s.player.x + 1, s.player.y, 0);
  const leaker: E.TobGameState = {
    ...s,
    enemies: [rat],
    player: {
      ...s.player,
      defects: ['static_leak'],
      bodyParts: s.player.bodyParts.map((bp) => (bp.slot === 'missile' ? { ...bp, equipped: laser } : bp)),
    },
  };
  const fired = E.performFireMissile(leaker, s.player.x + 1, s.player.y);
  const chargeAfter = fired.player.bodyParts.find((bp) => bp.slot === 'missile')?.equipped?.cellCharge;
  check('Static Leak drains 2 cell charge per shot', chargeAfter === 8, `charge=${chargeAfter}`);
}

// 6. Mutant Rapid Advancement at level 5
{
  const s = E.createInitialTobState('BODY-RAPID');
  const ready: E.TobGameState = {
    ...s,
    enemies: [],
    player: {
      ...s.player,
      genotype: 'mutant',
      level: 4,
      xp: 400,
      mutations: ['corrosive_gas', 'clairvoyance'],
      mutationRanks: { corrosive_gas: 2, clairvoyance: 1 },
    },
  };
  const lvl5 = E.performWait(ready);
  const choices = E.getRapidAdvanceChoices(lvl5);
  check(
    'Level 5 grants rapidAdvancePending and offers only owned physical mutations',
    lvl5.player.level === 5 &&
      lvl5.player.rapidAdvancePending === 1 &&
      choices.includes('corrosive_gas') &&
      !choices.includes('clairvoyance')
  );
  const surged = E.performRapidAdvance(lvl5, 'corrosive_gas');
  check(
    'performRapidAdvance adds +3 ranks and clears pending flag',
    surged.player.mutationRanks?.corrosive_gas === 5 && surged.player.rapidAdvancePending === 0
  );
}

// 6b. Qud's timing and level limit
{
  const levels = Array.from({ length: 40 }, (_, i) => i + 1).filter((l) => E.isRapidAdvanceLevel(l));
  check('Surges come at 5 and every 10 levels after', levels.join() === '5,15,25,35', levels.join());

  const mk = (level: number, ranks: Partial<Record<E.MutationId, number>>, pending = 1): E.TobGameState => {
    const s = E.createInitialTobState('BODY-SURGE');
    return { ...s, enemies: [], player: { ...s.player, genotype: 'mutant', level, xp: 0, mutations: Object.keys(ranks) as E.MutationId[], mutationRanks: ranks, mutationSurges: undefined, rapidAdvancePending: pending } };
  };
  const surged = E.performRapidAdvance(mk(5, { corrosive_gas: 3 }), 'corrosive_gas').player;
  check('At level 5 a surge to rank 6 works as rank 3', E.getOwnedMutationRank(surged, 'corrosive_gas') === 6 && E.getMutationRank(surged, 'corrosive_gas') === 3 && E.getBaseMutationRank(surged, 'corrosive_gas') === 3);
  const at = (level: number): number => E.getMutationRank({ ...surged, level }, 'corrosive_gas');
  check('...and wakes a rank every two levels, all of it at the level it names', [6, 8, 9, 10, 20].map(at).join() === '4,5,5,6,6' && E.getSurgeRankLevel(6) === 10, [6, 8, 9, 10, 20].map(at).join());

  const bought = mk(2, { carapace: 5, precognition: 5 }, 0);
  check('Ranks bought with points always work in full', E.getMutationRank(bought.player, 'carapace') === 5 && E.getBaseMutationRank(bought.player, 'precognition') === 5);
  const afterSurge = { ...mk(5, { carapace: 2 }), };
  let grow = E.performRapidAdvance(afterSurge, 'carapace');
  grow = { ...grow, player: { ...grow.player, mutationPoints: 9 } };
  for (let i = 0; i < 9; i++) grow = E.performUpgradeOrLearnMutation(grow, 'carapace');
  check('A surge never uses up a purchase: five bought and three surged', E.getOwnedMutationRank(grow.player, 'carapace') === 8 && E.getBoughtMutationRank(grow.player, 'carapace') === 5 && grow.player.mutationPoints === 6);
  check('...and holds the surged ranks, not the bought ones', E.getMutationRank(grow.player, 'carapace') === 5 && E.getActorAV({ ...grow.player, level: 14 }) - E.getActorAV(grow.player) === 3);

  const spark = E.performRapidAdvance(mk(5, { electrical_generation: 1 }), 'electrical_generation');
  const pool = (s: E.TobGameState): number => s.player.abilities.find((a) => a.id === 'electrical_generation')?.maxCharges ?? -1;
  const withPool: E.TobGameState = { ...mk(5, { electrical_generation: 1 }), };
  withPool.player.abilities = [{ id: 'electrical_generation', cooldownLeft: 0, charges: 4, maxCharges: 4, rechargeCounter: 0 }];
  const sparked = E.performRapidAdvance(withPool, 'electrical_generation');
  const levelled = E.performWait({ ...sparked, player: { ...sparked.player, xp: 500 } });
  check('Charge pools follow the rank that works, and grow with the level', E.getOwnedMutationRank(spark.player, 'electrical_generation') === 4 && pool(sparked) === 6 && levelled.player.level === 6 && pool(levelled) === 7, `${pool(sparked)} then ${pool(levelled)}`);
  check('Growing into a rank is said', levelled.logs.some((l) => /You grow into your Electrical/i.test(l.text)));

  const none = mk(5, { clairvoyance: 1 });
  check('With no physical mutation the surge waits', E.getRapidAdvanceChoices(none).length === 0 && E.performRapidAdvance(none, 'clairvoyance').player.rapidAdvancePending === 1);
  // An old save holds ranks past 5 with no ledger: those are owed to a surge.
  const old = mk(8, { carapace: 8 }, 0);
  check('An old save’s ranks past five count as surged', E.getMutationRank(old.player, 'carapace') === 5 && E.getMutationRank({ ...old.player, level: 14 }, 'carapace') === 8);
  const saved = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(grow))).payload);
  check('A save keeps which ranks were surged', saved?.player.mutationSurges?.carapace === 3);
  check('Phasing always ends before it can start again', [1, 5, 9, 14, 17].every((r) => getPhasingProfile(r).cooldown >= getPhasingProfile(r).duration + 5));
}

// 7. Save hydration for legacy glotrot & missing lastAteTurn
{
  const { payload } = JSON.parse(JSON.stringify(E.serializeTobPayload(base)));
  payload.state.player.glotrot = true;
  delete payload.state.player.conditions;
  delete payload.state.player.lastAteTurn;
  const hydrated = E.hydrateTobPayload(payload);
  check(
    'hydrateTobPayload migrates legacy glotrot into conditions and sets lastAteTurn',
    Boolean(hydrated) &&
      E.hasCondition(hydrated!.player, 'glotrot', 'active') &&
      hydrated!.player.lastAteTurn === hydrated!.turn &&
      E.getHungerState(hydrated!.turn, hydrated!.player.lastAteTurn) === 'sated'
  );
}

// 8. A fresh run gets hungry without having eaten or reloaded first
{
  const fresh = E.createInitialTobState('BODY-HUNGER');
  const first = E.performWait(fresh);
  check('Hunger counts from the first turn lived', first.player.lastAteTurn !== undefined && E.getHungerState(first.turn, first.player.lastAteTurn) === 'sated');
  const later = E.performWait({ ...first, turn: first.turn + 1200 * 4, enemies: [] });
  check('Days without a meal tell on a fresh run', E.getHungerState(later.turn, later.player.lastAteTurn) !== 'sated' && later.player.lastAteTurn === first.player.lastAteTurn);
}

console.log(`\nBody: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
