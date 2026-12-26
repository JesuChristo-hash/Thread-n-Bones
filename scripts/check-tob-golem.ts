/**
 * Tob's Golem: raised at the Pylon from four things out of the pack, what each part does, followers that step off
 * marked ground, and piloting it (boarding, no tether decay, climbing out).
 * Run: npx tsx scripts/check-tob-golem.ts
 */
import * as E from '../src/utils/tobEngine';
import type { LiquidKind } from '../src/utils/tob/tobLiquids';
import { ACT2_QUEST_ID, ACT2_STEP } from '../src/utils/tob/tobQuests';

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

const base = E.createInitialTobState('GOLEM-1');

/** The Pylon with everything it asks for: Act II at its last step, both parts, the Fourth Name, and its question up. */
function atPylon(from: E.TobGameState, pack: E.TobItem[] = []): E.TobGameState {
  const part = (id: string): E.TobItem => ({ id, name: id, kind: 'relic', glyph: '*', color: '#fff', weight: 1, valueDrams: 0, description: '' });
  return {
    ...from,
    enemies: [],
    pylonPromptOpen: true,
    fourthNameKnown: true,
    player: { ...from.player, waterDrams: 100, inventory: [...from.player.inventory, part('act2-regulator'), part('act2-filter-heart'), ...pack] },
    quests: [...from.quests, { id: ACT2_QUEST_ID, title: '', giver: '', description: '', kind: 'act2', targetCount: 3, progress: ACT2_STEP.PYLON, rewardDrams: 0, rewardXp: 0, completed: false }],
  };
}
const phial = (liquid: LiquidKind, drams: number = E.GOLEM_CATALYST_DRAMS): E.TobItem => ({ id: `phial-${liquid}`, name: 'Glass Phial', kind: 'waterskin', vesselKind: 'glass_phial', liquidKind: liquid, liquidDrams: drams, glyph: '!', color: '#fff', weight: 1, valueDrams: 1, description: '' });
const body = (id: string, level: number, maxHp: number): E.TobItem => ({ id, name: `${id} corpse`, kind: 'corpse', glyph: '%', color: '#fff', weight: 40, valueDrams: 0, description: '', corpse: { creature: 'Cave Scorpion', level, maxHp, diedTurn: 1 } } as unknown as E.TobItem);
const blade = E.createItemFromTemplate({ ...base }, E.ITEM_TEMPLATES.find((t) => t.kind === 'weapon' && t.slot === 'hand')!);
const gun = E.createItemFromTemplate({ ...base, nextId: base.nextId + 9 }, E.ITEM_TEMPLATES.find((t) => t.kind === 'weapon' && t.slot === 'missile')!);
const pack = [phial('oil'), phial('acid'), phial('lava'), phial('blood', 2), blade, gun, body('small', 2, 12), body('great', 14, 120)];
const s0 = atPylon(base, pack);
const recipe: E.GolemRecipe = { frame: 'quadruped', vesselId: 'phial-oil', weaponId: blade.id, coreId: 'great' };
const golemOf = (s: E.TobGameState) => [s.player, ...s.enemies].find((e) => E.isGolemActor(e));

// 1. Not a turn-one toy
{
  const early = { ...base, enemies: [], player: s0.player };
  check('Water buys nothing on turn one: no Pylon, no Golem', E.performAssembleGolem(early, recipe) === early);
  const deaf = E.performAssembleGolem({ ...s0, fourthNameKnown: false }, recipe);
  check('Nor at a Pylon that cannot hear the pilgrim', !deaf.golemBuilt && !golemOf(deaf) && E.getGolemBar({ ...s0, fourthNameKnown: false }) !== null);
  check('Its question answered already, it still raises one', E.getGolemBar({ ...s0, fourthNameKnown: false, pylonEnding: 'weir' }) === null);
}

// 2. Four things from the pack, all of them spent
const built = E.performAssembleGolem(s0, recipe);
const golem = built.enemies.find((e) => E.isGolemActor(e))!;
{
  const has = (s: E.TobGameState, id: string) => s.player.inventory.some((it) => it.id === id);
  check('It takes the weapon and the heart, empties the phial and charges no water', !has(built, blade.id) && !has(built, 'great') && !built.player.inventory.find((it) => it.id === 'phial-oil')?.liquidDrams && built.player.waterDrams === 100 && has(built, 'small'));
  check('It stands up in the frame named, armed with the weapon given', golem.golem?.frame === 'quadruped' && golem.bodyParts.filter((bp) => /leg|feet/i.test(bp.label + bp.slot)).length >= 2 && golem.bodyParts.some((bp) => bp.equipped?.id === blade.id));
  const swing = E.getActorWeapons(golem)[0];
  check('A die heavier and a stronger arm than the pilgrim gave it', swing.diceCount === (blade.diceCount ?? 1) + 1 && swing.pv > (blade.basePV ?? 4), `${blade.name} ${blade.diceCount}d${blade.diceSides} PV ${blade.basePV} -> ${swing.diceCount}d${swing.diceSides} PV ${swing.pv}`);
  for (const [what, r] of [['a frame', { ...recipe, frame: 'nonsense' as E.GolemFrameId }], ['a full phial', { ...recipe, vesselId: 'phial-blood' }], ['a weapon', { ...recipe, weaponId: 'none' }], ['a heart', { ...recipe, coreId: blade.id }]] as const)
    check(`Without ${what} nothing is raised or spent`, (({ golemBuilt, player }) => !golemBuilt && player.inventory.length === s0.player.inventory.length)(E.performAssembleGolem(s0, r)));
  const stores = E.getGolemStores({ ...s0, player: { ...s0.player, inventory: [...s0.player.inventory, { ...blade, id: 'promised', questId: 'q' }, { ...blade, id: 'shard', bound: 'shard' as const }] } });
  check('Promised and bound things are not offered', !stores.armaments.some((it) => it.id === 'promised' || it.id === 'shard'));
}

// 3. Every body it can come to is built for the Sump
{
  const all = (Object.keys(E.GOLEM_FRAMES) as E.GolemFrameId[]).flatMap((frame) => (Object.keys(E.GOLEM_CATALYSTS) as LiquidKind[]).flatMap((catalyst) => ([1, 2, 3] as const).map((tier) => E.getGolemStats({ frame, catalyst, tier }))));
  check('280-340 HP and AV 18-22, whatever goes in', all.every((g) => g.hp >= 280 && g.hp <= 340 && g.av >= 18 && g.av <= 22), `${all.length} recipes: ${Math.min(...all.map((g) => g.hp))}-${Math.max(...all.map((g) => g.hp))} HP, AV ${Math.min(...all.map((g) => g.av))}-${Math.max(...all.map((g) => g.av))}`);
  const small = E.previewGolem(s0, { ...recipe, coreId: 'small' })!.stats;
  const great = E.previewGolem(s0, recipe)!.stats;
  check('A greater heart makes a greater Golem', great.hp > small.hp && great.av > small.av);
  check('A Sultan’s relic is a middling heart: a great body beats it', E.getGolemCoreTier({ name: 'Relic', kind: 'relic', sultanIdx: 1 }) === 2 && E.getGolemCoreTier(body('b', 14, 120)) === 3);
  check('It has the AV its making says once it stands', E.getActorAV(golem) >= great.av, `${E.getActorAV(golem)}`);
}

// 3b. What the liquid does
{
  const { w } = E.getMapDims(built);
  const p = built.player;
  const flat = built.tiles.map((t, i) => (Math.abs((i % w) - p.x) <= 5 && Math.abs(Math.floor(i / w) - p.y) <= 5 ? { ...t, kind: 'floor' as const, feature: undefined, liquid: null, fireTurns: 0 } : t)) as E.TileCell[];
  const yard: E.TobGameState = { ...s0, tiles: flat };
  const raise = (vesselId: string, frame: E.GolemFrameId = 'construct') => E.performAssembleGolem(yard, { ...recipe, frame, vesselId });
  const onGround = (s: E.TobGameState, ground: Partial<E.TileCell>) => {
    const g = golemOf(s)!;
    let t: E.TobGameState = { ...s, enemies: s.enemies.map((e) => (E.isGolemActor(e) ? { ...e, holdZone: s.zoneName } : e)), tiles: s.tiles.map((c, i) => (i === g.y * w + g.x ? { ...c, ...ground } : c)) };
    for (let i = 0; i < 5; i++) t = E.performWait({ ...t, player: { ...t.player, hp: t.player.maxHp } });
    return g.hp - (golemOf(t)?.hp ?? 0);
  };
  const acid = { liquid: { kind: 'acid' as const, drams: 200 } };
  const acidIn = [onGround(raise('phial-oil'), acid), onGround(raise('phial-acid'), acid)];
  check('Acid ground eats a Golem of oil and not one of acid', acidIn[0] > 0 && acidIn[1] <= 0, acidIn.join(' vs '));
  const heatIn = [onGround(raise('phial-oil'), { fireTurns: 9 }), onGround(raise('phial-lava'), { fireTurns: 9 })];
  check('Fire burns a Golem of oil and not one of lava', heatIn[0] > 0 && heatIn[1] <= 0, heatIn.join(' vs '));
  const gantry = raise('phial-oil', 'gantry');
  check('The gantry swings with two arms', E.getActorWeapons(golemOf(gantry)!).length >= 2);
  const shooter = E.performAssembleGolem(yard, { ...recipe, weaponId: gun.id });
  check('A gun is mounted as a gun', golemOf(shooter)!.bodyParts.some((bp) => bp.slot === 'missile' && bp.equipped?.id === gun.id));
  const twice = E.performAssembleGolem({ ...yard, player: { ...yard.player, inventory: [...yard.player.inventory, phial('cloning_draught')] } }, { ...recipe, vesselId: 'phial-cloning_draught' });
  let falls: E.TobGameState = twice;
  let stood = 0;
  for (let i = 0; i < 40 && golemOf(falls); i++) {
    if (golemOf(falls)!.golem!.recast) stood++;
    falls = E.performWait({ ...falls, enemies: falls.enemies.map((e) => (E.isGolemActor(e) ? { ...e, hp: 1, holdZone: falls.zoneName } : e)), tiles: falls.tiles.map((c, k) => (golemOf(falls) && k === golemOf(falls)!.y * w + golemOf(falls)!.x ? { ...c, liquid: { kind: 'acid' as const, drams: 200 } } : c)) });
  }
  check('A Golem of Cloning Draught is cast twice, and only twice', stood > 0 && !golemOf(falls));

  // Followers leave marked ground; the order to hold does not keep them on it.
  const g = golemOf(raise('phial-oil'))!;
  const boss: E.TobActor = { ...E.buildTemplateEnemy(yard, E.ENEMY_TEMPLATES[0], p.x + 5, p.y + 5, 0), id: 'striker', bossId: 'cistern_mind', hp: 900, maxHp: 900, provoked: true, windup: { kind: 'sluice_surge', firesAt: yard.turn + 2, tiles: [g.y * w + g.x] } as never };
  const marked: E.TobGameState = { ...raise('phial-oil'), enemies: [{ ...g, holdZone: yard.zoneName }, boss] };
  check('The blow is marked where the Golem stands', E.getTelegraphedTiles(marked).has(g.y * w + g.x) && E.getPerilTiles(marked).has(g.y * w + g.x));
  const moved = golemOf(E.performWait(marked))!;
  check('A Golem steps off marked ground before the blow lands', moved.x !== g.x || moved.y !== g.y);
}

check('performAssembleGolem refuses building a second Golem', E.performAssembleGolem({ ...built, pylonPromptOpen: true }, { ...recipe, vesselId: 'phial-acid', weaponId: gun.id, coreId: 'small' }).enemies.filter((e) => E.isGolemActor(e)).length === 1);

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
  check('A run saved at the controls loads at the controls, and the pilgrim climbs out whole', Boolean(loaded.domination?.golemPilot) && out.player.id === s0.player.id && out.player.inventory.length === built.player.inventory.length);
}

{
  const onRoad = E.performExitGolem(leftZone);
  check('Climbing out on the road leaves the Golem in the retinue', onRoad.player.id === s0.player.id && (onRoad.retinue ?? []).filter((e) => E.isGolemActor(e)).length === 1);
}

{
  // It does not bleed: acid under it is what ends it.
  const { w } = E.getMapDims(boarded);
  const under = boarded.player.y * w + boarded.player.x;
  let s: E.TobGameState = { ...boarded, enemies: [], tiles: boarded.tiles.map((t, i) => (i === under ? { ...t, liquid: { kind: 'acid' as const, drams: 200 } } : t)), player: { ...boarded.player, hp: 1 } };
  for (let i = 0; i < 30 && s.domination; i++) s = E.performWait(s);
  check(
    'A Golem lost under its pilot throws them clear, alive, where it fell',
    !s.gameOver && !s.domination && s.player.id === s0.player.id && s.player.hp > 0 && s.player.x === boarded.player.x && s.player.y === boarded.player.y && !s.enemies.some((e) => E.isGolemActor(e))
  );
}

console.log(`\nGolem: ${passed} checks passed${failed > 0 ? `, ${failed} FAILED` : ''}.`);
if (failed > 0) process.exit(1);
