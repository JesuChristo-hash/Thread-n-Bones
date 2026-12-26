/**
 * Skill actions, attribute gates and dump stats. Run: npx tsx scripts/check-tob-skill-actions.ts
 */
import * as E from '../src/utils/tobEngine';
import {
  BLUR_DV, BRACE_AV, PARLEY_TURNS, PIN_TURNS, SKILL_GATES, SKILL_TREE_ATTRS, SLIP_DV, TURRET_BITS, UNBROKEN_REST, getSkillActions, meetsSkillNeeds,
} from '../src/utils/tob/tobSkills';
import { ACTION_LABEL_MAX } from '../src/components/TobActionBar';
import { FACTION_CURRICULA, getTeachTrees } from '../src/utils/tob/tobTeaching';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

const ids = Object.keys(E.SKILL_DEFS) as E.SkillId[];
const actions = ids.filter((i) => E.SKILL_DEFS[i].active);
type Scores = E.Attributes;
const flat = (n: number): Scores => ({ str: n, agi: n, tou: n, int: n, wil: n, ego: n });

// ---- An empty room -------------------------------------------------------------------------------------
/** The pilgrim in the middle of a bare 21x21 floor, everything seen, nobody about. */
function room(skills: E.SkillId[], attrs: Scores = flat(24), seed = 'ACTIONS'): E.TobGameState {
  const s = E.createInitialTobState(seed, { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
  E.bindStateMap(s);
  const p = s.player;
  p.x = 20;
  p.y = 20;
  for (let y = 9; y <= 31; y++) {
    for (let x = 9; x <= 31; x++) {
      const edge = x === 9 || y === 9 || x === 31 || y === 31;
      s.tiles[E.idxOf(x, y)] = { kind: edge ? 'wall' : 'floor', liquid: null } as E.TileCell;
      s.visible[E.idxOf(x, y)] = 1;
    }
  }
  s.enemies = [];
  s.groundItems = [];
  Object.assign(p, { skills: [...skills], skillPoints: 30, attrs: { ...attrs }, mutations: [], defects: [], abilities: [], maxHp: 200, hp: 200, level: 10, vow: undefined });
  return s;
}
/** A foe that hates the pilgrim, stood where told. */
function foe(s: E.TobGameState, x: number, y: number, over: Partial<E.TobActor> = {}): E.TobActor {
  const tpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Cave Rat')!;
  const e = E.buildTemplateEnemy(s, tpl, x, y, 0);
  Object.assign(e, { maxHp: 400, hp: 400, provoked: true, baseDV: 1, baseAV: 1, energy: 0, ...over });
  s.enemies.push(e);
  return e;
}
function arm(s: E.TobGameState, cls: E.WeaponClass | 'missile' | null): void {
  for (const b of s.player.bodyParts) if (b.slot === 'hand' || b.slot === 'missile') b.equipped = null;
  if (!cls) return;
  const part = s.player.bodyParts.find((b) => b.slot === (cls === 'missile' ? 'missile' : 'hand'))!;
  const name = { long_blade: 'Long Sword', axe: 'Battle Axe', short_blade: 'Dagger', cudgel: 'Mace', missile: 'Short Bow' }[cls];
  part.equipped = {
    id: 'held', name, kind: 'weapon', slot: part.slot, glyph: '/', color: '#fff', weight: 1, valueDrams: 1, description: '',
    diceCount: 1, diceSides: 6, basePV: 12, maxPV: 20, hitBonus: 30, ...(cls === 'missile' ? { isRanged: true, ammoKind: 'arrow' as const } : { weaponClass: cls }),
  } as E.TobItem;
  s.player.ammoPool = { arrow: 50, slug: 50, cell: 50 };
}
const now = (s: E.TobGameState, id: string) => s.enemies.find((e) => e.id === id);
const armFor = (s: E.TobGameState, id: E.SkillId) => arm(s, E.SKILL_DEFS[id].active?.wields ?? null);

// ---- The table -----------------------------------------------------------------------------------------
check('Fourteen trees, about fifty skills', E.SKILL_TREE_ORDER.length === 14 && ids.length >= 48, `${ids.length} skills, ${actions.length} of them actions`);
check('Every weapon tree and every new tree has something to do', E.SKILL_TREE_ORDER.filter((t) => t !== 'cooking').every((t) => actions.some((i) => E.SKILL_DEFS[i].tree === t)));
check('Every label fits its cell', actions.every((i) => E.SKILL_DEFS[i].active!.label.length <= ACTION_LABEL_MAX));
check('Deeper skills ask more', ids.every((i) => E.SKILL_DEFS[i].needs!.min === SKILL_GATES[E.SKILL_DEFS[i].cost]) && SKILL_GATES[1] < SKILL_GATES[2] && SKILL_GATES[2] < SKILL_GATES[3]);
check('All six attributes open a tree', ['str', 'agi', 'tou', 'int', 'wil', 'ego'].every((a) => Object.values(SKILL_TREE_ATTRS).some((l) => (l as readonly string[]).includes(a))));
check('Someone teaches every tree', E.SKILL_TREE_ORDER.every((tree) =>
  (Object.keys(FACTION_CURRICULA) as Array<keyof typeof FACTION_CURRICULA>).some((faction) =>
    ['tinker', 'purgation', 'provisions', 'arms', undefined].some((specialty) => getTeachTrees({ id: 't', faction, specialty }).includes(tree)))));

// ---- Gates ---------------------------------------------------------------------------------------------
{
  const plain = room([], flat(16));
  check('A plain body opens every tree', E.SKILL_TREE_ORDER.every((t) => ids.some((i) => E.SKILL_DEFS[i].tree === t && E.isSkillUnlockable(plain.player, i))));
  const dull = room([], { ...flat(24), int: 12 });
  check('A dumped score shuts what answers to it alone', !E.isSkillUnlockable(dull.player, 'tk_strip') && !E.isSkillUnlockable(dull.player, 'ph_dressing') && E.isSkillUnlockable(dull.player, 'wf_pathwise'));
  const shut = E.performUnlockSkill(dull, 'tk_strip');
  check('...and costs nothing to be told so', shut.player.skillPoints === 30 && !shut.player.skills!.includes('tk_strip'));
  check('What is known is kept', E.hasSkill({ ...dull.player, skills: ['tk_strip'] }, 'tk_strip'));
}

// ---- Every action works, and only then costs -----------------------------------------------------------
for (const id of actions) {
  const act = E.SKILL_DEFS[id].active!;
  const s = room([id]);
  armFor(s, id);
  s.player.hp = 100;
  s.player.bits = 10;
  s.player.bodyParts.find((b) => b.slot === 'feet')!.severed = id === 'ph_bonesetter';
  const mate = foe(s, 19, 20, { isFollower: true, faction: 'player', provoked: false, hp: 100 });
  const quiet = ['wf_forage', 'ph_bonesetter'].includes(id);
  const mark = quiet ? null : foe(s, 21, 20, id === 'ps_convert' ? { provoked: false, calmTurns: 50 } : id === 'tk_overload' ? { faction: 'robots' } : {});
  const before = JSON.stringify({ p: s.player, e: s.enemies, r: s.rngState, n: s.nextId });
  E.getSkillRefusal(s, id);
  E.getSkillTargets(s, id);
  check(`${id}: asking touches nothing`, JSON.stringify({ p: s.player, e: s.enemies, r: s.rngState, n: s.nextId }) === before && E.getSkillRefusal(s, id) === null, E.getSkillRefusal(s, id) ?? '');
  const out = act.target === 'tile' ? E.performUseSkill(s, id, 22, 22) : E.performUseSkill(s, id);
  check(`${id}: used, and rests`, (out.player.skillCooldowns?.[id] ?? 0) > 0, out.logs.slice(-3).map((l) => l.text).join(' | '));
  check(`${id}: leaves the state it was given alone`, JSON.stringify({ p: s.player, e: s.enemies, r: s.rngState, n: s.nextId }) === before);
  const again = E.performUseSkill(out, id);
  check(`${id}: not again at once`, again.turn === out.turn && again.player.energy === out.player.energy);
  void mate; void mark;
}
{
  const bare = room(['lb_discipline']);
  arm(bare, null);
  foe(bare, 21, 20);
  const out = E.performUseSkill(bare, 'lb_discipline');
  check('No blade, no lunge, no cost', out.turn === bare.turn && !out.player.skillCooldowns?.lb_discipline);
  check('What is not known cannot be used', !E.performUseSkill(bare, 'ac_blur').player.skillTurns?.ac_blur);
}

// ---- What each promises --------------------------------------------------------------------------------
/** Runs a roll over many seeds. */
const tries = (n: number, fn: (seed: string) => boolean) => Array.from({ length: n }, (_, i) => fn(`T${i}`)).filter(Boolean).length;
{
  const s = room(['lb_discipline']);
  arm(s, 'long_blade');
  const f = foe(s, 22, 20);
  const out = E.performUseSkill(s, 'lb_discipline', 22, 20);
  check('Lunge steps in and strikes', out.player.x === 21 && now(out, f.id)!.hp < 400);
}
{
  const s = room(['cg_bonecrusher']);
  arm(s, 'cudgel');
  const f = foe(s, 21, 20, { attrs: flat(4) });
  const g = now(E.performUseSkill(s, 'cg_bonecrusher'), f.id)!;
  check('Drive Back sends it off', g.x >= 23, `x ${g.x}`);
  const w = room(['cg_bonecrusher']);
  arm(w, 'cudgel');
  w.tiles[E.idxOf(22, 20)] = { ...w.tiles[E.idxOf(22, 20)], kind: 'wall' };
  const h = foe(w, 21, 20, { attrs: flat(4) });
  const hit = E.performUseSkill(w, 'cg_bonecrusher');
  check('...and a wall stops it hard', hit.logs.some((l) => /into something harder/.test(l.text)) && (now(hit, h.id)!.stunTurns ?? 0) > 0);
  const b = room(['cg_bonecrusher', 'tac_trip']);
  arm(b, 'cudgel');
  const boss = foe(b, 21, 20, { isBoss: true, attrs: flat(4) });
  check('A boss is neither driven nor tripped', now(E.performUseSkill(b, 'cg_bonecrusher'), boss.id)!.x === 21 && !now(E.performUseSkill(b, 'tac_trip'), boss.id)!.stunTurns);
}
{
  const s = room(['ar_deep_draw', 'ar_steady_aim']);
  arm(s, 'missile');
  const f = foe(s, 27, 20, { stunTurns: 0 });
  const aimed = E.performUseSkill(s, 'ar_steady_aim');
  check('An aim holds while you stand', E.isAimed(aimed.player));
  const walked = E.performMoveOrAttack(aimed, 0, 1);
  check('...and is spoiled by a step', !E.isAimed(walked.player));
  check('...and is spent by a shot', !E.isAimed(E.performFireMissile(aimed, now(aimed, f.id)!.x, now(aimed, f.id)!.y).player));
  let pinned = E.performUseSkill(s, 'ar_deep_draw', 27, 20);
  const at = now(pinned, f.id)!;
  check('A wound pins', (at.pinnedTurns ?? 0) > 0, `${at.pinnedTurns}t`);
  const turn = pinned.turn;
  while (pinned.turn - turn < PIN_TURNS - 2) pinned = E.performWait(pinned);
  check('...and the pinned do not step', now(pinned, f.id)!.x === at.x && now(pinned, f.id)!.y === at.y);
  for (let i = 0; i < 8; i++) pinned = E.performWait(pinned);
  check('...until it passes', now(pinned, f.id)!.x < at.x);
}
{
  const s = room(['tac_steel_skin', 'ac_blur', 'axe_berserk', 'ac_slip']);
  arm(s, 'axe');
  foe(s, 29, 29, { stunTurns: 50 });
  const av = E.getActorAV(s.player);
  const dv = E.getActorDV(s.player);
  let b = E.performUseSkill(s, 'tac_steel_skin');
  check('Brace raises AV', E.getActorAV(b.player) === av + BRACE_AV);
  for (let i = 0; i < 6; i++) b = E.performWait(b);
  check('...and passes', E.getActorAV(b.player) === av);
  const q = E.performUseSkill(s, 'ac_blur');
  check('Blur raises DV and takes no time', E.getActorDV(q.player) === dv + BLUR_DV && q.turn === s.turn);
  const r = E.performUseSkill(s, 'axe_berserk');
  check('Berserk trades DV for the axe', E.getActorDV(r.player) < dv && E.getActorWeapons(r.player)[0].dmgBonus > E.getActorWeapons(s.player)[0].dmgBonus);
  check('Slip Away follows a juke', E.getActorDV(E.performJuke(s, 0, 1).player) === dv + SLIP_DV);
}
{
  const s = room(['ac_vault']);
  for (let y = 10; y <= 30; y++) s.tiles[E.idxOf(21, y)] = { ...s.tiles[E.idxOf(21, y)], liquid: { kind: 'lava', drams: 9 } };
  const over = E.performUseSkill(s, 'ac_vault', 22, 20);
  check('Vault clears a pool', over.player.x === 22 && over.player.hp === 200);
  for (let y = 10; y <= 30; y++) s.tiles[E.idxOf(21, y)] = { kind: 'wall', liquid: null } as E.TileCell;
  const wall = E.performUseSkill(s, 'ac_vault', 22, 20);
  check('...but not a wall', wall.player.x === 20 && wall.turn === s.turn);
}
{
  const s = room(['ps_parley', 'ps_convert'], { ...flat(16), ego: 40 });
  const f = foe(s, 21, 20, { provoked: false });
  s.factionRep.beasts = -500;
  check('The rat is an enemy', E.isHostileToPlayer(s, f));
  const calm = E.performUseSkill(s, 'ps_parley');
  const c = now(calm, f.id)!;
  check('Parley stays its hand', !E.isHostileToPlayer(calm, c) && c.calmTurns! >= PARLEY_TURNS - 2);
  const won = E.performUseSkill(calm, 'ps_convert');
  check('Win Over brings it along', Boolean(now(won, f.id)!.isFollower && now(won, f.id)!.wonOver));
  const two: E.TobGameState = { ...won, player: { ...won.player, skillCooldowns: {} }, enemies: [...won.enemies] };
  const next = foe(two, won.player.x, won.player.y + 1, { provoked: false, calmTurns: 50 });
  check('...one at a time', !now(E.performUseSkill(two, 'ps_convert', next.x, next.y), next.id)!.isFollower);
  const g = room(['ps_parley'], { ...flat(16), ego: 60 });
  const guard = foe(g, 21, 20, { isGuardian: true });
  const machine = foe(g, 21, 20, { id: 'pyr', name: 'Chrome Pyramid', faction: 'robots' });
  const deaf = { ...g, enemies: [machine] };
  check('A Chrome Pyramid is not talked down', E.isHostileToPlayer(deaf, now(E.performUseSkill(deaf, 'ps_parley'), 'pyr')!));
  check('A guardian is not talked down', E.isHostileToPlayer(g, now(E.performUseSkill(g, 'ps_parley'), guard.id)!));
  const town = E.createInitialTobState('ACTIONS', { ...E.DEFAULT_BUILD });
  check('Townsfolk are not won over', town.enemies.filter((e) => e.isMerchant || e.npcService || E.isTownElder(town, e)).every((e) => E.getWinOverRefusal(town, e) !== null));
}
{
  const s = room(['rs_unbroken'], flat(24));
  s.player.hp = 1;
  s.player.bleedTurns = 5;
  const up = E.performWait(s);
  check('Unbroken refuses one death', !up.gameOver && up.player.hp >= 1 && up.player.skillCooldowns!.rs_unbroken! >= UNBROKEN_REST - 3);
  up.player.hp = 1;
  up.player.bleedTurns = 5;
  check('...and only one', E.performWait(up).gameOver === true);
}
{
  const fist = (skills: E.SkillId[], a: Scores) => {
    const s = room(skills, a);
    arm(s, null);
    return E.getActorWeapons(s.player);
  };
  const will = fist(['rs_open_hand'], { ...flat(12), wil: 26 });
  check('Open Hand strikes by will, with both hands', will.length === 2 && will[0].pv > fist([], { ...flat(12), wil: 26 })[0].pv + 3, `PV ${will[0].pv}`);
  const blade = (a: Scores, cls: E.WeaponClass) => {
    const s = room([], a);
    arm(s, cls);
    return E.getActorWeapons(s.player)[0].uncappedPV!;
  };
  check('A dagger goes in by quickness, a sword does not', blade({ ...flat(12), agi: 26 }, 'short_blade') > blade(flat(12), 'short_blade') && blade({ ...flat(12), agi: 26 }, 'long_blade') === blade(flat(12), 'long_blade'));
}
{
  const s = room(['tk_turret']);
  s.player.bits = TURRET_BITS;
  const f = foe(s, 26, 20, { hp: 4000, maxHp: 4000 });
  let t = E.performUseSkill(s, 'tk_turret', 21, 20);
  const id = t.enemies.find((e) => e.name === 'Field Turret')!.id;
  for (let i = 0; i < 10; i++) t = E.performWait(t);
  check('A turret holds its tile and shoots', now(t, id)?.x === 21 && now(t, f.id)!.hp < 4000, `${4000 - now(t, f.id)!.hp} dealt`);
  for (let i = 0; i < 30; i++) t = E.performWait(t);
  check('...and winds down, leaving nothing', !now(t, id) && t.groundItems.length === 0 && t.player.bits === 0);
}
{
  const weight = (wil: number) => {
    let sum = 0;
    tries(80, (seed) => {
      const s = room(['rs_weight'], { ...flat(16), wil }, seed);
      const f = foe(s, 24, 20, { baseAV: 60 });
      sum += 400 - now(E.performUseSkill(s, 'rs_weight'), f.id)!.hp;
      return true;
    });
    return sum / 80;
  };
  const lo = weight(16);
  const hi = weight(28);
  check('Weight of Will grows with Willpower and ignores armour', lo > 2 && hi > lo * 1.8, `${lo.toFixed(1)} at 16, ${hi.toFixed(1)} at 28`);
}
{
  const s = room(['ck_long_simmer', 'ck_shared_pot']);
  const mate = foe(s, 21, 20, { isFollower: true, faction: 'player', provoked: false, hp: 100 });
  s.player.waterDrams = 5;
  const fed = E.performCookMeal(s, 'hearth_warmed');
  check('Long Simmer and a Shared Pot', fed.player.mealBuff!.turns >= 118 && now(fed, mate.id)!.mealBuff?.id === 'hearth_warmed' && now(fed, mate.id)!.hp >= 110);
  const later = E.performWait(fed);
  check('...and a companion\'s meal runs out like yours', now(later, mate.id)!.mealBuff!.turns < now(fed, mate.id)!.mealBuff!.turns && now(fed, mate.id)!.mealBuff !== now(later, mate.id)!.mealBuff);
}
{
  const s = room(['wf_read_ground']);
  s.explored.fill(0);
  const r = E.performUseSkill(s, 'wf_read_ground');
  check('Read the Ground marks open ground', r.explored[E.idxOf(29, 29)] === 1 && s.explored[E.idxOf(29, 29)] === 0);
}

// ---- Low scores hurt -----------------------------------------------------------------------------------
{
  const cost = E.CHARGEN_ATTR_POOL;
  const base = E.getChargenAttrBase('mutant');
  check('Selling a score gives its points back', E.getChargenAttrSpent('mutant', { ...flat(base), int: E.getChargenAttrFloor('mutant') }) === -(base - E.getChargenAttrFloor('mutant')));
  check('Every preset is still within its points', E.CHARACTER_PRESETS.every((pr) => E.getChargenAttrSpent(pr.build.genotype, pr.build.attrs!) <= cost));
  const sum = (a: Scores) => Object.values(a).reduce((x, y) => x + y, 0);
  check('Presets spend all their points, and nobody starts good at everything', E.CHARACTER_PRESETS.every((pr) => {
    const s = E.createInitialTobState('ACTIONS', pr.build);
    const low = Math.min(...Object.values(s.player.attrs));
    return E.getChargenAttrSpent(pr.build.genotype, pr.build.attrs!) === cost && sum(s.player.attrs) <= 116 && low <= 17;
  }));
  const roles = [
    ...(Object.keys(E.CALLING_DEFS) as E.CallingId[]).map((calling) => ({ def: E.CALLING_DEFS[calling], build: { genotype: 'mutant' as const, calling } })),
    ...(Object.keys(E.CASTE_DEFS) as E.CasteId[]).map((caste) => ({ def: E.CASTE_DEFS[caste], build: { genotype: 'truekin' as const, caste } })),
  ];
  check('Every calling and caste starts with three skills, in an order it could learn them', roles.every(({ def, build }) => {
    const p = E.createInitialTobState('ACTIONS', { ...E.DEFAULT_BUILD, attrs: E.makeBaseAttrs(build.genotype), ...build }).player;
    return def.startingSkills.length === 3 && p.skills!.join() === def.startingSkills.join()
      && def.startingSkills.every((id, i) => { const r = E.SKILL_DEFS[id].requires; return !r || def.startingSkills.slice(0, i).includes(r); });
  }));
  check('...no two alike', new Set(roles.map((r) => r.def.startingSkills.join())).size === roles.length);
  check('A starting Hardy brings its health', E.createInitialTobState('ACTIONS', { ...E.DEFAULT_BUILD, genotype: 'truekin', caste: 'hydrarch', attrs: E.makeBaseAttrs('truekin') }).player.maxHp === 34 + 3 + E.SKILL_MAX_HP.sv_hardy!);
  const over20 = (int: number) => {
    let left = 0;
    let sum = 0;
    for (let i = 0; i < 20; i++) {
      const r = E.computeLevelUpSpGain(int, left);
      left = r.nextRemainder;
      sum += r.spGain;
    }
    return sum;
  };
  check('A dull mind learns slowly', over20(12) <= 15 && over20(16) === 25 && over20(24) === 45, `${over20(12)} / ${over20(16)} / ${over20(24)} points over 20 levels`);
  const rest = (wil: number) => E.applyWillpowerCooldown(room([], { ...flat(16), wil }).player, 40);
  check('A weak will waits longer', rest(12) > rest(16) && rest(16) === 40 && rest(24) < rest(16), `${rest(12)} / ${rest(16)} / ${rest(24)}`);
}
check('Gates read base scores', meetsSkillNeeds(flat(19), 'lb_parry') && !meetsSkillNeeds(flat(18), 'lb_parry'));
check('Slots follow the order learned', getSkillActions(['ac_vault', 'sv_hardy', 'tac_trip']).join() === 'ac_vault,tac_trip');

// ---- Saves ---------------------------------------------------------------------------------------------
{
  const s = room(['tac_steel_skin', 'ac_blur']);
  const u = E.performUseSkill(s, 'ac_blur');
  const back = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(u).payload)))!;
  check('Rests and what is lasting survive a save', back.player.skillCooldowns?.ac_blur === u.player.skillCooldowns?.ac_blur && back.player.skillTurns?.ac_blur === u.player.skillTurns?.ac_blur);
}
console.log(`\n${passed} checks passed.`);
