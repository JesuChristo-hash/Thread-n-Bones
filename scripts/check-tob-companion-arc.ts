/**
 * Step 2: The Companion & the One Good Ending checks (Tally-00, retreat vs loyalty death,
 * ward-unbinding cadence, and the unmarked quiet ending).
 * Run: npx tsx scripts/check-tob-companion-arc.ts
 */
import * as E from '../src/utils/tobEngine';
import { TALLY_REPAIR_TURNS } from '../src/utils/tob/tobCompanionArc';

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

// 1. Hard to befriend via Eater Machines standing
{
  const s0 = E.createInitialTobState('COMP-RECRUIT');
  const lowRep: E.TobGameState = {
    ...s0,
    enemies: [],
    factionRep: { ...s0.factionRep, robots: 10 },
  };
  const refused = E.performBefriendTally(lowRep);
  check(
    'performBefriendTally refuses below 50 Eater Machine standing',
    !refused.companionArc?.recruited && !refused.enemies.some((e) => E.isTallyActor(e))
  );

  const highRep: E.TobGameState = {
    ...lowRep,
    factionRep: { ...lowRep.factionRep, robots: E.TALLY_MIN_ROBOT_REP },
  };
  const joined = E.performBefriendTally(highRep);
  const tally = joined.enemies.find((e) => E.isTallyActor(e));
  check(
    'performBefriendTally succeeds at 50+ standing and spawns Tally-00',
    Boolean(tally) && joined.companionArc?.stage === 'errand_1' && joined.companionArc.recruited
  );

  // 2. Immune to beguiling, domination, and Cloning Draught
  const px = joined.player.x;
  const py = joined.player.y;
  const tPos = { ...tally!, x: px + 1, y: py };
  const psychic: E.TobGameState = {
    ...joined,
    enemies: [tPos],
    player: {
      ...joined.player,
      attrs: { ...joined.player.attrs, ego: 30 },
      mutations: ['beguiling', 'domination'],
      mutationRanks: { beguiling: 10, domination: 10 },
      abilities: [
        { id: 'beguiling', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
        { id: 'domination', cooldownLeft: 0, charges: 0, maxCharges: 0, rechargeCounter: 0 },
      ],
      inventory: [
        ...joined.player.inventory,
        {
          id: 'cd-tally',
          name: 'Glass Phial',
          kind: 'waterskin',
          vesselKind: 'glass_phial',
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
  const begTried = E.performUseAbility(psychic, 'beguiling', px + 1, py);
  const domTried = E.performUseAbility(psychic, 'domination', px + 1, py);
  const cloneTried = E.performSplashLiquid(psychic, 'cd-tally', px + 1, py);
  check(
    'Tally-00 cannot be beguiled, dominated, or cloned',
    !domTried.domination &&
      begTried.enemies.every((e) => !e.beguiled) &&
      !cloneTried.enemies.some((e) => e.name.startsWith('Clone of '))
  );

  // 3. Retreat outside loyalty quest
  const retreatedState: E.TobGameState = { ...joined, enemies: [tPos] };
  const retreated = E.handleTallyDefeat(retreatedState, tPos);
  check(
    'Outside loyalty climax, Tally-00 retreats instead of dying permanently',
    retreated && retreatedState.companionArc?.retreated === true && retreatedState.companionArc.stage !== 'died'
  );
}

// 4. Loyalty outcomes: died, reconciled, grown -> ward unbind + quiet ending
{
  const s0 = E.createInitialTobState('COMP-LOYALTY');
  const start = E.performBefriendTally({
    ...s0,
    enemies: [],
    factionRep: { ...s0.factionRep, robots: 60 },
  });
  const e2 = E.performAdvanceTallyArc(start);
  const loy = E.performAdvanceTallyArc(e2);
  check('Arc advances errand_1 -> errand_2 -> loyalty', loy.companionArc?.stage === 'loyalty');

  const died = E.performAdvanceTallyArc(loy, 'died');
  check('Loyalty outcome died removes Tally-00 permanently', died.companionArc?.stage === 'died' && !died.companionArc.recruited);

  const rec = E.performAdvanceTallyArc(loy, 'reconciled');
  check('Loyalty outcome reconciled raises robots rep', (rec.factionRep.robots ?? 0) === (loy.factionRep.robots ?? 0) + 100);

  const grown = E.performAdvanceTallyArc(loy, 'grown');
  check(
    'Loyalty outcome grown teaches permanent Cistern-Mind ward unbinding',
    grown.companionArc?.outcome === 'grown' && Boolean(grown.player.taughtWardUnbind)
  );

  // 5. Cistern-Mind ward never closes when taughtWardUnbind is true
  const mind: E.TobActor = {
    ...grown.enemies[0],
    id: 'boss-cistern',
    name: 'The Cistern-Mind',
    isBoss: true,
    bossId: 'cistern_mind',
    forceBubbleTurns: 3,
    x: grown.player.x + 2,
    y: grown.player.y,
    hp: 400,
    maxHp: 400,
    attrs: { str: 20, agi: 12, tou: 20, int: 20, wil: 20, ego: 18 },
    baseAV: 14,
    baseDV: 4,
    quickness: 100,
    level: 16,
    xp: 0,
    xpReward: 500,
    glyph: 'M',
    color: '#22d3ee',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: [],
    inventory: [],
    waterDrams: 0,
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    aiState: 'hunting',
    lastSeenPlayer: null,
    isPlayer: false,
    isFollower: false,
    faction: 'robots',
    naturalWeapon: { name: 'arc', diceCount: 1, diceSides: 8, basePV: 6, maxPV: 10 },
  };
  const wardCheckState: E.TobGameState = {
    ...grown,
    turn: 14, // MIND_WARD_PERIOD
    enemies: [mind],
    sump: {
      chimeAt: 1,
      seals: { cordon: true, plug: true, name: true, gate: true },
      mindSilenced: undefined,
    } as any,
  };
  const afterMindTurn = E.performWait(wardCheckState);
  const mindAfter = afterMindTurn.enemies.find((e) => e.id === 'boss-cistern')!;
  check('taughtWardUnbind strips and blocks Cistern-Mind ward', (mindAfter.forceBubbleTurns ?? 0) === 0);

  // 6. Quiet ending ('amend'): refused if broken, allowed if override + grown, unmarked prose
  const brokenSump: E.TobGameState = {
    ...grown,
    sump: { chimeAt: 1, seals: { cordon: true, plug: true, name: true, gate: true }, mindSilenced: 'broken' } as any,
  };
  check('Quiet ending refused when Cistern-Mind was killed (broken)', E.getVerdictRefusal(brokenSump, 'amend') !== null);

  const overrideSump: E.TobGameState = {
    ...grown,
    sump: { chimeAt: 1, seals: { cordon: true, plug: true, name: true, gate: true }, mindSilenced: 'override' } as any,
  };
  check('Quiet ending allowed when Tally-00 is grown and Mind was overridden', E.getVerdictRefusal(overrideSump, 'amend') === null);

  const amended = E.performResolveVerdict(overrideSump, 'amend');
  check(
    'Quiet ending resolves to amend with unmarked prose (never says "good ending")',
    amended.sump?.verdict === 'amend' &&
      !E.QUIET_ENDING_SUMMARY.toLowerCase().includes('good ending') &&
      E.QUIET_ENDING_CONSEQUENCES.every((c) => !c.toLowerCase().includes('good ending'))
  );
}

// 7. A defeat outside the reckoning: gear left behind, repairs, and back at the first arrival after them
{
  const s0 = E.createInitialTobState('COMP-RETURN');
  const joined = E.performBefriendTally({ ...s0, enemies: [], factionRep: { ...s0.factionRep, robots: 60 } });
  const gift = { ...s0.player.inventory[0], id: 'tally-gift' };
  const fall = (from: E.TobGameState): E.TobGameState => {
    let s: E.TobGameState = { ...from, enemies: from.enemies.map((e) => (E.isTallyActor(e) ? { ...e, hp: 1, bleedTurns: 5, inventory: [gift] } : e)) };
    for (let i = 0; i < 8 && s.enemies.some((e) => E.isTallyActor(e)); i++) s = E.performWait(s);
    return s;
  };
  const beaten = fall(joined);
  check('A beaten Tally-00 leaves for repairs and drops what it carried', Boolean(beaten.companionArc?.retreated) && beaten.groundItems.some((i) => i.id === gift.id));

  const arrive = (s: E.TobGameState) => E.performEnterHere(E.performExitToOverworld(s));
  const early = arrive(beaten);
  check('It does not come back before its repairs are done', !early.enemies.some((e) => E.isTallyActor(e)) && Boolean(early.companionArc?.retreated));
  const late = arrive({ ...beaten, turn: beaten.turn + TALLY_REPAIR_TURNS });
  check('It is back at the first arrival after them, once', late.enemies.filter((e) => E.isTallyActor(e)).length === 1 && !late.companionArc?.retreated);

  const loyalty = E.performAdvanceTallyArc(E.performAdvanceTallyArc(joined));
  const lost = fall(loyalty);
  check('Beaten during the reckoning it is gone for good', lost.companionArc?.outcome === 'died' && !lost.companionArc.recruited && !lost.companionArc.retreated);
  const taught = E.performAdvanceTallyArc(lost, 'grown');
  check('The dead teach nothing', !taught.player.taughtWardUnbind && taught.companionArc?.outcome === 'died');

  const away = E.performAdvanceTallyArc(beaten);
  check('The arc waits while Tally-00 is away', away.companionArc?.stage === beaten.companionArc?.stage);
}

console.log(`\nCompanionArc: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
