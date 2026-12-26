/**
 * Buildcrafting: Bearing, vows and the teeth of the deep. Run: npx tsx scripts/check-tob-builds.ts
 */
import * as E from '../src/utils/tobEngine';
import { BASE_BEARING, IRON_BEARING, VOWS, VOW_MIN_ATTR, VOW_MIN_LEVEL, VOW_ORDER, type VowId, WARD_REST_TURNS, computeBearing, countWornAV, getVowRefusal, getWardMaxFor, splitWard } from '../src/utils/tob/tobVows';
import { TEETH_MAX, getTeeth } from '../src/utils/tob/tobTeeth';
import { findHazardAwarePath } from '../src/utils/tob/tobPathfinding';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

// ── The sums ───────────────────────────────────────────────────────────────────
check('Armour within the Bearing counts in full', [0, 3, 8].every((n) => countWornAV(n, 8, undefined) === n));
check('Past it one point in three counts', countWornAV(20, 8, undefined) === 12);
check('Under the light vows none does', (['wind', 'mind', 'eye'] as VowId[]).every((v) => countWornAV(20, 8, v) === 8));
check('More armour never counts for less', [undefined, ...VOW_ORDER].every((v) => Array.from({ length: 40 }, (_, n) => countWornAV(n + 1, 7, v) >= countWornAV(n, 7, v)).every(Boolean)));
check('Strength, skills and iron raise Bearing', computeBearing(8, 0, undefined, 0) === BASE_BEARING + 4 && computeBearing(8, 0, 'iron', 5) === BASE_BEARING + 9 + IRON_BEARING);
check('The Maker bears by Intelligence, not Strength', computeBearing(0, 6, 'maker', 0) === BASE_BEARING + 12 && computeBearing(8, 0, 'maker', 0) === BASE_BEARING);
check('A ward pays before flesh and never overpays', splitWard(5, 8).dmg === 3 && splitWard(9, 4).ward === 5 && splitWard(0, 4).dmg === 4);

// ── On a real pilgrim ─────────────────────────────────────────────────────────
const make = (vow?: VowId) => {
  const s = E.createInitialTobState('BUILDS', { ...E.DEFAULT_BUILD });
  s.player.mutations = [];
  s.player.skills = [];
  s.player.level = VOW_MIN_LEVEL;
  s.player.attrs = { str: 20, agi: 20, tou: 20, int: 20, wil: 20, ego: 20 };
  return vow ? E.performSwearVow(s, vow) : s;
};
const plate = (s: E.TobGameState, av: number) => {
  const body = s.player.bodyParts.find((b) => b.slot === 'body')!;
  for (const b of s.player.bodyParts) if (b.equipped?.av) b.equipped = null;
  body.equipped = { id: 'plate', name: 'Test Shell', kind: 'armor', slot: 'body', glyph: '[', color: '#fff', weight: 1, valueDrams: 1, description: '', av };
  return s;
};
const bare = E.getActorAV(plate(make(), 0).player);
const heavy = plate(make(), 26);
check('Twenty-six points of found armour do not make a tank of anyone', E.getActorAV(heavy.player) - bare === countWornAV(26, E.getBearing(heavy.player), undefined), `counts ${E.getActorAV(heavy.player) - bare}`);
check('Iron uses far more of it than anyone unsworn', E.getActorAV(plate(make('iron'), 26).player) >= E.getActorAV(heavy.player) + 4);
const foe = E.createInitialTobState('BUILDS', { ...E.DEFAULT_BUILD }).enemies[0];
const shell = { ...foe, bodyParts: heavy.player.bodyParts };
check('Bearing never binds a creature', E.getActorAV(shell) >= 26);

// ── Swearing ──────────────────────────────────────────────────────────────────
const green = make();
green.player.level = VOW_MIN_LEVEL - 1;
check('No vow before its level', !E.performSwearVow(green, 'iron').player.vow);
const weak = make();
weak.player.attrs = { ...weak.player.attrs, str: VOW_MIN_ATTR - 1 };
check('No vow without the attribute', !E.performSwearVow(weak, 'iron').player.vow && getVowRefusal('iron', weak.player) !== null);
check('One vow, for good', E.performSwearVow(make('wind'), 'iron').player.vow === 'wind');
const quiet = make();
E.performSwearVow(quiet, 'mind');
check('Swearing never touches the state it was given, nor the dice', quiet.player.vow === undefined && make('eye').rngState === make().rngState);
check('Every preset can swear something at the level', E.CHARACTER_PRESETS.every((p) => {
  const pl = { ...E.createInitialTobState('P', p.build).player, level: VOW_MIN_LEVEL };
  return VOW_ORDER.some((v) => getVowRefusal(v, pl) === null);
}));
const saved = make('mind');
const back = E.hydrateTobPayload(JSON.parse(JSON.stringify(E.serializeTobPayload(saved).payload)))!;
check('A vow and its ward survive a save', back.player.vow === 'mind' && back.player.ward === saved.player.ward);

// ── Each vow at work ──────────────────────────────────────────────────────────
const plainDv = E.getActorDV(make().player);
check('Wind doubles Agility in DV; Iron and the Maker pay for theirs', E.getActorDV(make('wind').player) === plainDv + 2 && E.getActorDV(make('iron').player) === plainDv - 2 && E.getActorDV(make('maker').player) === plainDv - 2);

const m = make('mind');
const max = E.getWardMax(m.player);
check('The ward is as deep as the rule says', max === getWardMaxFor(VOW_MIN_LEVEL, 2) && m.player.ward === max, `${max}`);
check('It takes the blow first', E.soakWard(m, m.player, 4) === 0 && m.player.ward === max - 4);
E.tickWard(m);
const held = m.player.ward;
m.turn += WARD_REST_TURNS;
E.tickWard(m);
check('It mends only when left alone', held === max - 4 && m.player.ward! > held);
check('Nobody else has one', E.soakWard(m, m.enemies[0], 4) === 4 && E.getWardMax(make().player) === 0);

const f = make('flesh');
f.player.hp = 5;
E.supOnWound(f, f.player);
check('Flesh feeds on wounds it deals', f.player.hp === 7);

const k = make('maker');
const biter = k.enemies[0];
biter.hp = biter.maxHp = 50;
E.shockAttacker(k, biter, k.player);
check('The harness bites back', biter.hp === 46);
const brain = (v?: VowId) => { const s = make(v); s.player.attrs = { ...s.player.attrs, str: 14, int: 26 }; return E.getActorWeapons(s.player)[0].uncappedPV!; };
check('The harness drives the blow by Intelligence', brain('maker') === brain() + 6);

const w = make('wind');
const swinger = w.enemies[0];
w.player.missedThisBlow = true;
E.answerMiss(w, swinger, w.player);
const first = w.player.answeredAt;
const dice = w.rngState;
w.player.missedThisBlow = true;
E.answerMiss(w, swinger, w.player);
check('Wind answers one miss a turn', first === w.turn && w.rngState === dice && !w.player.missedThisBlow);

// ── Teeth ─────────────────────────────────────────────────────────────────────
check('The surface and the first stratum are as their creatures are in Act I, and the second is not', [0, 1].every((d) => getTeeth(d, 1) === 0) && getTeeth(2, 1) > 0);
check('The surface never sours', getTeeth(0, 3) === 0);
check('Deeper and later is never softer', [1, 2, 3].every((a) => Array.from({ length: 9 }, (_, d) => getTeeth(d + 1, a as 1 | 2 | 3) >= getTeeth(d, a as 1 | 2 | 3)).every(Boolean)) && getTeeth(20, 3) === TEETH_MAX);
const deep = { ...E.createInitialTobState('BUILDS', { ...E.DEFAULT_BUILD }), depth: 5 };
const tpl = E.ENEMY_TEMPLATES.find((t) => t.name === 'Mantis Stalker')!;
const hard = E.buildTemplateEnemy(deep, tpl, 1, 1, 3);
const soft = { ...hard, teeth: undefined };
check('Teeth are in the blow, not in the weapon it drops', E.getActorWeapons(hard)[0].pv === E.getActorWeapons(soft)[0].pv + hard.teeth! && hard.teeth! > 0, `+${hard.teeth} PV at stratum -5`);

// ── The walk-to limit ─────────────────────────────────────────────────────────
// One bad tile in the only corridor used to exhaust the search on a new-size map: "no way there".
const W = 56, H = 36;
const open = Array.from({ length: W * H }, (_, i) => (i % W === 50 ? (Math.floor(i / W) === 6 ? 'lava' : 'wall') : 'floor'));
const path = findHazardAwarePath(open, W, H, 1, 30, 54, 6, (t) => t !== undefined && t !== 'wall', (t) => (t === 'lava' ? 40 : 0), new Set());
check('A walk finds the only way through, even over one bad tile', path.length > 0);
check('Every vow says what it costs', VOW_ORDER.every((v) => VOWS[v].costs.length > 5));

console.log(`\n${passed} checks passed.`);
