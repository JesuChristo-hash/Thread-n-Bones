/**
 * Step 3A: Creature Symmetry checks (bodyPlan anatomy, species genotype/stats,
 * real-slot actorHasHands, and Bearing on actor.isPlayer).
 * Run: npx tsx scripts/check-tob-anatomy.ts
 */
import * as E from '../src/utils/tobEngine';
import { resolveActorSpriteId } from '../src/utils/tob/tobActorSprites';
import { hasHands } from '../src/utils/tob/tobCompanions';
import { countWornAV } from '../src/utils/tob/tobVows';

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

// 1. BodyPlan slot layouts
const insectParts = E.buildBodyPlanParts('insect');
check(
  'Insect bodyPlan has 3 feet pairs, head/body/back/floating, and 0 hands',
  insectParts.filter((p) => p.slot === 'feet').length === 3 &&
    insectParts.every((p) => p.slot !== 'hand' && p.slot !== 'arm' && p.slot !== 'face')
);

const oozeParts = E.buildBodyPlanParts('ooze');
check(
  'Ooze bodyPlan has only body and floating',
  oozeParts.length === 2 && oozeParts.some((p) => p.slot === 'body') && oozeParts.some((p) => p.slot === 'floating')
);

const quadParts = E.buildBodyPlanParts('quadruped');
check(
  'Quadruped bodyPlan has 2 feet pairs and 0 hands',
  quadParts.filter((p) => p.slot === 'feet').length === 2 && quadParts.every((p) => p.slot !== 'hand')
);

// 2. Template creature inference + stats + genotype
const s = E.createInitialTobState('ANATOMY-1');
const mantisTpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Mantis Stalker')!;
const oozeTpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Caustic Ooze')!;
const ratTpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Cave Rat')!;
const snapjawTpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Snapjaw Scavenger')!;

const mantis = E.buildTemplateEnemy(s, mantisTpl, 5, 5, 0);
const ooze = E.buildTemplateEnemy(s, oozeTpl, 6, 6, 0);
const rat = E.buildTemplateEnemy(s, ratTpl, 7, 7, 0);
const snapjaw = E.buildTemplateEnemy(s, snapjawTpl, 8, 8, 0);

check('Mantis Stalker spawns handless with 3 feet', !E.actorHasHands(mantis) && mantis.bodyParts.filter((p) => p.slot === 'feet').length === 3);
check('Caustic Ooze spawns with body + floating only', !E.actorHasHands(ooze) && ooze.bodyParts.length === 2);
check('Cave Rat spawns as quadruped with 2 feet and 0 hands', !E.actorHasHands(rat) && rat.bodyParts.filter((p) => p.slot === 'feet').length === 2);
check('Snapjaw Scavenger spawns with hands', E.actorHasHands(snapjaw));
check(
  'Species profiles give mutant genotype and low mental stats to insects/oozes',
  mantis.genotype === 'mutant' && mantis.attrs.int < 10 && mantis.attrs.ego < 10 && ooze.genotype === 'mutant' && ooze.attrs.int < 10
);

// 3. Permanently trapped Mantis Stalker: mutates, grows hands, obeys Bearing
const host = E.buildTemplateEnemy(s, mantisTpl, s.player.x + 1, s.player.y, 0);
const trapped: E.TobGameState = {
  ...s,
  player: { ...host, isPlayer: true, xp: 100 },
  domination: null,
};
const leveled = E.performWait(trapped);
check(
  'Trapped Mantis Stalker earns Mutation Points on level up',
  leveled.player.level === 2 && (leveled.player.mutationPoints ?? 0) >= 1 && leveled.player.genotype === 'mutant'
);

const withMp: E.TobGameState = {
  ...leveled,
  player: { ...leveled.player, mutationPoints: 2 },
};
const mutated = E.performUpgradeOrLearnMutation(withMp, 'multiple_arms');
check(
  'Trapped Mantis Stalker can manifest Multiple Arms and gain hands',
  mutated.player.mutations.includes('multiple_arms') && E.actorHasHands(mutated.player)
);

const plate: E.TobItem = {
  id: 'test-plate',
  name: 'Test Chrome Plate',
  kind: 'armor',
  slot: 'body',
  glyph: '[',
  color: '#fff',
  av: 26,
  dv: 0,
  weight: 10,
  valueDrams: 100,
  description: 'Heavy armor',
};
const heavyPilot: E.TobActor = {
  ...mutated.player,
  isPlayer: true,
  bodyParts: mutated.player.bodyParts.map((bp) => (bp.slot === 'body' ? { ...bp, equipped: plate } : bp)),
};
const heavyNpc: E.TobActor = {
  ...heavyPilot,
  isPlayer: false,
};
const barePilotAv = E.getActorAV({
  ...mutated.player,
  isPlayer: true,
  bodyParts: mutated.player.bodyParts.map((bp) => ({ ...bp, equipped: null })),
});
check(
  'Bearing binds a swapped player body (id !== "player") while NPCs remain unbound',
  E.getActorAV(heavyPilot) - barePilotAv === countWornAV(26, E.getBearing(heavyPilot), undefined) &&
    E.getActorAV(heavyNpc) >= 26
);

// 4. Backwards-compatibility of hasHands(name)
check(
  'hasHands(name) backwards-compat holds for animated/risen/humanoid names',
  !hasHands('Animated Fence') && !hasHands('Animated Chest') && !hasHands('Risen Cave Rat') && hasHands('Snapjaw Scavenger')
);

// 7. Built as the game builds them, creatures look like themselves. Step 3A gave each a genotype, and for a while
// that alone drew every one of them as the pilgrim.
{
  const s = E.createInitialTobState('ANATOMY-LOOKS');
  const drawn = E.ENEMY_TEMPLATES.map((t) => [t.name, resolveActorSpriteId(E.buildTemplateEnemy(s, t, 5, 5, 1) as Parameters<typeof resolveActorSpriteId>[0])]);
  const wrong = drawn.filter(([, id]) => id.startsWith('player_')).map(([n]) => n);
  check('No creature is drawn as a pilgrim', wrong.length === 0, `${wrong.length} of ${drawn.length}: ${wrong.slice(0, 5).join(', ')}`);
  check('...and the pilgrim still is', resolveActorSpriteId(s.player as Parameters<typeof resolveActorSpriteId>[0]).startsWith('player_') && resolveActorSpriteId({ ...s.player, id: 'clone-1', name: `Clone of ${s.player.name}` } as Parameters<typeof resolveActorSpriteId>[0]).startsWith('player_'));
}

console.log(`\nAnatomy: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
