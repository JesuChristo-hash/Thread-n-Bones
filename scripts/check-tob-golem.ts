/**
 * Step 7: Big Set Pieces & Tob's Golem checks (assembly, component stats,
 * bodyPlan anatomy, boarding/piloting without tether decay, and exiting).
 * Run: npx tsx scripts/check-tob-golem.ts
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

const s0 = E.createInitialTobState('GOLEM-1');

// 1. Refuses below GOLEM_MIN_DRAMS
const poor = E.performAssembleGolem(
  { ...s0, enemies: [], player: { ...s0.player, waterDrams: 10 } },
  { frame: 'insect', catalyst: 'oil', trophy: 'carapace', armament: 'blade' }
);
check('performAssembleGolem refuses below GOLEM_MIN_DRAMS', !poor.golemBuilt && poor.enemies.length === 0);

// 2. Assembles with chosen frame, catalyst, trophy, armament
const rich: E.TobGameState = {
  ...s0,
  enemies: [],
  player: { ...s0.player, waterDrams: 100 },
};
const built = E.performAssembleGolem(rich, {
  frame: 'insect',
  catalyst: 'oil',
  trophy: 'carapace',
  armament: 'blade',
});
const golem = built.enemies.find((e) => E.isGolemActor(e));
check(
  'performAssembleGolem spends drams, sets golemBuilt, and spawns bespoke Golem',
  Boolean(built.golemBuilt) &&
    built.player.waterDrams === 100 - E.GOLEM_MIN_DRAMS &&
    Boolean(golem) &&
    golem!.quickness === 120 &&
    golem!.baseAV === 16 &&
    golem!.bodyParts.filter((bp) => bp.slot === 'feet').length === 3
);

// 3. Cannot assemble twice
const second = E.performAssembleGolem(built, {
  frame: 'construct',
  catalyst: 'water',
  trophy: 'servo',
  armament: 'hammer',
});
check('performAssembleGolem refuses building a second Golem', second.enemies.filter((e) => E.isGolemActor(e)).length === 1);

// 4. Boarding & piloting across turns without psychic tether expiry, then exiting
const boarded = E.performBoardGolem(built);
check(
  'performBoardGolem swaps pilgrim into Golem cockpit',
  Boolean(boarded.domination?.golemPilot) && E.isGolemActor(boarded.player)
);

const waited = E.performWait(E.performWait(E.performWait(boarded)));
check(
  'Golem cockpit does not decay psychic tether turnsLeft across turns',
  Boolean(waited.domination?.golemPilot) && waited.domination?.turnsLeft === 9999 && E.isGolemActor(waited.player)
);

const leftZone = E.performExitToOverworld(waited);
check(
  'Piloted Golem stays boarded across zone exit (does not eject)',
  Boolean(leftZone.domination?.golemPilot) && E.isGolemActor(leftZone.player)
);

const exited = E.performExitGolem(waited);
check(
  'performExitGolem returns pilgrim to original body and keeps Golem as follower',
  !exited.domination &&
    exited.player.id === s0.player.id &&
    exited.enemies.some((e) => E.isGolemActor(e) && e.isFollower)
);

console.log(`\nGolem: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
