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

// The pilgrim's body rides in the cockpit: in no roster, so nothing outside can find it, and it goes where the Golem goes.
check(
  'The pilgrim aboard is in the cockpit and in no roster',
  boarded.domination?.cockpit?.id === s0.player.id && !boarded.enemies.some((e) => e.id === s0.player.id) && E.getPilotBody(boarded).id === s0.player.id
);

const far = E.performBoardGolem({ ...built, enemies: built.enemies.map((e) => ({ ...e, x: e.x + 3 })) });
check('A Golem is boarded at its hatch, not from across the room', !far.domination);

{
  // A brute beside the pilgrim's old tile: it used to claw the empty body through the shut hatch and drag them out.
  const { w } = E.getMapDims(boarded);
  const spots = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => ({ x: s0.player.x + dx, y: s0.player.y + dy })));
  const open = spots.filter((c) => E.isWalkableTile(boarded.tiles[c.y * w + c.x].kind) && Math.max(Math.abs(c.x - boarded.player.x), Math.abs(c.y - boarded.player.y)) === 2);
  const brute = { ...E.buildTemplateEnemy(boarded, E.ENEMY_TEMPLATES[0], open[0].x, open[0].y, 0), id: 'brute', hp: 900, maxHp: 900, aiState: 'hunting' as const, faction: 'apes' as const, provoked: true };
  let s: E.TobGameState = { ...boarded, enemies: [brute] };
  // Kept on the spot, so that the pilgrim's old tile stays the nearer of the two.
  for (let i = 0; i < 30; i++) s = E.performWait({ ...s, enemies: s.enemies.map((e) => ({ ...e, x: brute.x, y: brute.y })), player: { ...s.player, hp: s.player.maxHp } });
  check('Nothing reaches the pilgrim through a shut hatch', E.isHostileToPlayer(boarded, brute) && Boolean(s.domination?.golemPilot) && s.domination!.cockpit!.hp >= boarded.domination!.cockpit!.hp);
}

{
  const thirsty: E.TobGameState = { ...built, player: { ...built.player, waterDrams: 37, thirst: 11, lastAteTurn: 1 } };
  const inside = E.performBoardGolem(thirsty);
  const out = E.performExitGolem(inside);
  check(
    'Water and hunger cross the hatch both ways',
    inside.player.waterDrams === 37 && inside.player.lastAteTurn === 1 && out.player.waterDrams === 37 && out.player.thirst === 11 && out.player.lastAteTurn === 1
  );
}

{
  const payload = JSON.parse(JSON.stringify(E.serializeTobPayload(boarded).payload));
  const loaded = E.hydrateTobPayload(payload)!;
  const out = E.performExitGolem(E.performWait(loaded));
  check('A run saved at the controls loads at the controls, and the pilgrim climbs out whole', Boolean(loaded.domination?.golemPilot) && out.player.id === s0.player.id && out.player.inventory.length === s0.player.inventory.length);
}

{
  const onRoad = E.performExitGolem(leftZone);
  check('Climbing out on the road leaves the Golem in the retinue', onRoad.player.id === s0.player.id && (onRoad.retinue ?? []).filter((e) => E.isGolemActor(e)).length === 1);
}

{
  let s: E.TobGameState = { ...boarded, enemies: [], player: { ...boarded.player, hp: 1, bleedTurns: 5 } };
  for (let i = 0; i < 8 && s.domination; i++) s = E.performWait(s);
  check(
    'A Golem lost under its pilot throws them clear, alive, where it fell',
    !s.gameOver && !s.domination && s.player.id === s0.player.id && s.player.hp > 0 && s.player.x === boarded.player.x && s.player.y === boarded.player.y && !s.enemies.some((e) => E.isGolemActor(e))
  );
}

console.log(`\nGolem: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
