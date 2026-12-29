/**
 * Battle Factory: the roster, the rules against their words, and how hard a run is.
 *   npx tsx scripts/check-factory.ts                 roster, rules and random play (about 15 seconds)
 *   npx tsx scripts/check-factory.ts runs <skill>    whole runs by a bot of skill 0 to 3, for 40 seconds; run the four side by side
 *   npx tsx scripts/check-factory.ts tiers           win rate of every kit against its own tier
 */
import { existsSync } from 'node:fs';
import boxes from '../src/data/cardArtBoxes.json';
import { chooseAction, chooseNext } from '../src/utils/factory/factoryAi';
import type { Skill } from '../src/utils/factory/factoryAi';
import { DEX, SPECIES } from '../src/utils/factory/factoryDex';
import { active, calcDamage, getAccuracy, getChoices, getSpeed, getView, makeUnit, newBattle, nextRand, openBattle, pickOne, randInt, takeTurn } from '../src/utils/factory/factoryEngine';
import type { Action, Battle, Unit } from '../src/utils/factory/factoryEngine';
import { describeMove, ENCORE_TURNS, getMove, MOVES, PERISH_TURNS, SCREEN_TURNS, SLEEP_TURNS, TAUNT_TURNS, TRICK_ROOM_TURNS, WEATHER_TURNS } from '../src/utils/factory/factoryMoves';
import * as R from '../src/utils/factory/factoryRun';
import { ABILITIES, ITEMS, TRAIT } from '../src/utils/factory/factoryTraits';
import type { AbilityId, ItemId } from '../src/utils/factory/factoryTraits';
import { TRAINERS } from '../src/utils/factory/factoryTrainers';
import { typeHit, typeMult, TYPES } from '../src/utils/factory/factoryTypes';
import type { TypeId } from '../src/utils/factory/factoryTypes';

const bad: string[] = [];
let checks = 0;
const ok = (what: string, yes: boolean, got?: unknown) => { checks++; if (!yes) bad.push(got === undefined ? what : `${what} (got ${JSON.stringify(got)})`); };
const near = (what: string, a: number, b: number, by = 1) => ok(what, Math.abs(a - b) <= by, [a, b]);

/** Runs one whole turn; `next` answers whoever must send somebody in */
const turn = (b: Battle, mine: Action, theirs: Action, next: (side: 0 | 1) => number = s => b.sides[s].units.findIndex((u, i) => u.hp > 0 && i !== b.sides[s].active)) => {
  const g = takeTurn(b, [mine, theirs]);
  let r = g.next(0);
  while (!r.done) r = g.next(next(r.value.side));
};

// ---------------------------------------------------------------------------------------------------------------
const checkRoster = () => {
  ok('105 creatures', SPECIES.length === 105, SPECIES.length);
  for (const id of ['tradepelt', 'pelt', 'tail', 'chime2']) ok(`${id} is not a creature`, !DEX[id]);
  const used = { moves: new Set<string>(), ability: new Set<string>(), item: new Set<string>() };
  const names = new Set<string>();
  for (const s of SPECIES) {
    ok(`${s.name}: picture`, existsSync(`public/assets/cardart/${s.id}.webp`) && s.id in boxes);
    ok(`${s.name}: name is its own`, !names.has(s.name));
    names.add(s.name);
    ok(`${s.name}: one or two types`, s.types.length > 0 && s.types.length < 3 && s.types.every(t => TYPES.includes(t)));
    ok(`${s.name}: at least two kits`, s.kits.length >= (s.tier === 3 ? 4 : 2));
    for (const to of s.evolves) ok(`${s.name}: grows stronger as ${DEX[to].name}`, DEX[to].bst > s.bst);
    for (const k of s.kits) {
      ok(`${s.name}: four different moves`, new Set(k.moves).size === 4);
      ok(`${s.name}: a strike of its own type`, k.moves.some(m => MOVES[m].cat !== 'X' && s.types.includes(MOVES[m].type)) || k.moves.some(m => ['level', 'counter'].includes(MOVES[m].kind ?? '')));
      ok(`${s.name}: no choice item on a kit of tricks`, !k.item.startsWith('choice') || k.moves.filter(m => MOVES[m].cat === 'X').length < 2);
      k.moves.forEach(m => used.moves.add(m)); used.ability.add(k.ability); used.item.add(k.item);
    }
  }
  for (const id of Object.keys(MOVES)) { ok(`move ${id} is carried by somebody`, used.moves.has(id)); ok(`move ${id} has clean words`, !/undefined|NaN|\bnull\b/.test(describeMove(MOVES[id]))); }
  for (const id of Object.keys(ABILITIES)) ok(`ability ${id} is carried by somebody`, used.ability.has(id));
  for (const id of Object.keys(ITEMS)) ok(`item ${id} is carried by somebody`, used.item.has(id));
  for (const t of TYPES) ok(`${t}: at least five creatures`, SPECIES.filter(s => s.types.includes(t)).length >= 5);
  ok('three-step lines', SPECIES.filter(s => s.stage >= 2).length >= 12, SPECIES.filter(s => s.stage >= 2).length);
  // Nothing from a later generation, nor from the cards
  for (const id of ['rawhide', 'eviolite', 'regenerator', 'sandrush', 'slushrush', 'moxie', 'imposter', 'manylives', 'unkillable', 'packanimal']) ok(`${id} is not here`, !(id in ABILITIES) && !(id in ITEMS));
  const old: [string, number, number, number][] = [['pinmissile', 14, 85, 0], ['fakeout', 40, 100, 1], ['protect', 0, 0, 3], ['extremespeed', 80, 100, 1], ['drainpunch', 60, 100, 0], ['suckerpunch', 80, 100, 1], ['outrage', 120, 100, 0], ['leafstorm', 140, 90, 0], ['surf', 95, 100, 0], ['hypnosis', 0, 60, 0], ['gigadrain', 60, 100, 0], ['knockoff', 20, 100, 0]];
  for (const [id, bp, acc, prio] of old) ok(`${id} has its fourth-generation numbers`, MOVES[id].bp === bp && MOVES[id].acc === acc && (MOVES[id].prio ?? 0) === prio, MOVES[id]);
  const chart: [TypeId, TypeId, number][] = [['Fire', 'Steel', 2], ['Ground', 'Flying', 0], ['Normal', 'Ghost', 0], ['Ghost', 'Steel', 0.5], ['Dark', 'Steel', 0.5], ['Dragon', 'Dragon', 2], ['Electric', 'Ground', 0], ['Poison', 'Steel', 0], ['Psychic', 'Dark', 0], ['Ice', 'Dragon', 2]];
  for (const [a, d, n] of chart) ok(`${a} against ${d}`, typeHit(a, d) === n);
};

// ---------------------------------------------------------------------------------------------------------------
/** A plain body to test on: `felis`-like stats, no ability to speak of, whatever moves are wanted */
const body = (tag: string, moves: string[], o: { sp?: string; ability?: AbilityId; item?: ItemId | null; types?: TypeId[]; spe?: number; hp?: number } = {}): Unit => {
  const u = makeUnit(o.sp ?? 'grizzly', 0, 20, tag);
  u.ability = o.ability ?? 'pressure';
  u.item = o.item ?? null;
  u.types = o.types ?? ['Normal'];
  u.moves = moves.map(id => ({ id, pp: getMove(id).pp, max: getMove(id).pp }));
  u.stats = { hp: 200, atk: 100, def: 100, spa: 100, spd: 100, spe: o.spe ?? 100 };
  u.hp = o.hp ?? 200;
  return u;
};
type Opt = NonNullable<Parameters<typeof body>[2]>;
const NAP = 'protect';
const duel = (mine: string[], a: Opt = {}, theirs: string[] = [NAP], z: Opt = {}, seed = 1): Battle => {
  const b = newBattle(seed, [body('a', mine, a), body('a2', ['return'], {}), body('a3', ['return'], {})], [body('b', theirs, z), body('b2', ['return'], {}), body('b3', ['return'], {})]);
  openBattle(b);
  return b;
};
const M = (i = 0): Action => ({ k: 'move', i });
const S = (to: number): Action => ({ k: 'switch', to });
const lost = (b: Battle, s: 0 | 1, i = b.sides[s].active) => b.sides[s].units[i].stats.hp - b.sides[s].units[i].hp;

const checkRules = () => {
  // A move that does nothing much: Haze
  const idle = ['haze'];
  let b = duel(['return'], {}, ['protect']);
  turn(b, M(), M()); ok('Protect blocks', lost(b, 1) === 0);

  b = duel(['leechseed'], { hp: 100 }, idle); b.rng = 5; turn(b, M(), M());
  if (active(b, 1).vol.seeded) { near('Leech Seed drains an eighth', lost(b, 1), 25); near('and feeds it back', active(b, 0).hp, 125); }

  b = duel(['toxic'], {}, idle); for (let i = 0; i < 8 && !active(b, 1).status; i++) turn(b, M(), M());
  const h0 = active(b, 1).hp; turn(b, M(), M()); const h1 = active(b, 1).hp; turn(b, M(), M()); const h2 = active(b, 1).hp;
  ok('bad poison grows each turn', h1 - h2 > h0 - h1, [h0, h1, h2]);

  b = duel(['return'], {}, idle); const plain = calcDamage(b, 0, getMove('return')).dmg; active(b, 0).status = 'BRN';
  near('a burn halves Attack', calcDamage(b, 0, getMove('return')).dmg, plain / 2, 2);
  active(b, 0).ability = 'guts'; near('Guts makes it half again', calcDamage(b, 0, getMove('return')).dmg, plain * 1.5, 3);

  b = duel(idle, {}, ['reflect']); turn(b, M(), M()); near('Reflect halves', calcDamage(b, 0, getMove('return')).dmg, plain / 2, 2);
  let n = 0; while (b.sides[1].reflect && n < 20) { b.sides[1].units[0].moves = [{ id: 'haze', pp: 9, max: 9 }]; turn(b, M(), M()); n++; } ok('Reflect lasts as long as it says', n + 1 === SCREEN_TURNS, n + 1);

  b = duel(['sunnyday', 'haze'], {}, idle); turn(b, M(), M()); n = 1; while (b.weather && n < 20) { turn(b, M(1), M()); n++; } ok('weather lasts as long as it says', n === WEATHER_TURNS, n);
  b = duel(['trickroom', 'return'], { spe: 50 }, ['return'], { spe: 150 }); turn(b, M(), M()); const from = b.events.length; turn(b, M(1), M()); ok('Trick Room: slower first', b.events.slice(from).find(e => e.k === 'move')?.side === 0);
  ok('Trick Room is counted down', b.trickRoom === TRICK_ROOM_TURNS - 2, b.trickRoom);

  const sleeper = MOVES.spore ? 'spore' : Object.values(MOVES).find(m => m.cat === 'X' && m.slp)!.id;
  b = duel([sleeper], { ability: 'noguard' }, idle); turn(b, M(), M()); ok(`${sleeper} puts to sleep`, active(b, 1).status === 'SLP'); turn(b, M(), S(1)); ok('and the next one too: there is no sleep clause', active(b, 1).status === 'SLP');

  b = duel(['return', 'haze'], { item: 'choiceband' }, idle); turn(b, M(), M()); ok('a choice item locks its holder in', !getChoices(b, 0).moves[1].ok && getChoices(b, 0).moves[0].ok); turn(b, S(1), M()); turn(b, S(0), M()); ok('and lets go when it leaves', getChoices(b, 0).moves[1].ok);

  b = duel(['return'], {}, idle, { item: 'focussash' }); active(b, 0).stats.atk = 9999; turn(b, M(), M()); ok('Focus Sash holds on at 1', active(b, 1).hp === 1); turn(b, M(), M()); ok('once', b.sides[1].units[0].hp === 0);
  b = duel(['earthquake'], {}, idle, { ability: 'levitate' }); turn(b, M(), M()); ok('Levitate', lost(b, 1) === 0);

  b = duel(['stealthrock', 'haze'], {}, idle); turn(b, M(), M()); turn(b, M(1), S(1)); near('Stealth Rock takes an eighth', lost(b, 1), 25);
  b.sides[1].units[2].types = ['Fire', 'Flying']; turn(b, M(1), S(2)); near('and half from Fire and Flying', lost(b, 1), 100);
  b = duel(['spikes', 'haze'], {}, idle); b.sides[1].units[1].types = ['Flying']; turn(b, M(), M()); turn(b, M(1), S(1)); ok('Spikes miss what flies', lost(b, 1) === 0); turn(b, M(1), S(2)); ok('and catch what walks', lost(b, 1) > 0);

  b = duel(['uturn'], {}, idle); let asked = -1; turn(b, M(), M(), s => { asked = s; return 2; }); ok('U-turn asks who comes in', asked === 0 && b.sides[0].active === 2);
  b = duel(['swordsdance', 'batonpass'], {}, idle.map(() => 'return')); active(b, 1).stats.atk = 5; turn(b, M(), M()); turn(b, M(1), M(), () => 1); ok('Baton Pass hands on the boosts', b.sides[0].active === 1 && active(b, 0).vol.boosts.atk === 2, active(b, 0).vol.boosts);
  b = duel(['perishsong', 'haze'], {}, idle); if (MOVES.perishsong) { turn(b, M(), M()); for (let i = 0; i < PERISH_TURNS; i++) turn(b, M(1), M()); ok('Perish Song counts what it says', b.sides[0].units[0].hp === 0 && b.sides[1].units[0].hp === 0, active(b, 0).vol.perish); }
  b = duel(['taunt', 'haze'], { spe: 150 }, ['haze', 'return']); turn(b, M(), M(1)); ok('Taunt stops tricks', !getChoices(b, 1).moves[0].ok); n = 1; while (active(b, 1).vol.taunt && n < 9) { turn(b, M(1), M(1)); n++; } ok('Taunt lasts as long as it says', n >= TAUNT_TURNS[0] && n <= TAUNT_TURNS[1], n);
  b = duel(['encore', 'haze'], { spe: 50 }, ['return', 'haze']); active(b, 1).stats.atk = 5; turn(b, M(), M()); ok('Encore holds it to its last move', !getChoices(b, 1).moves[1].ok && active(b, 1).vol.encore?.id === 'return'); n = 1; while (active(b, 1).vol.encore && n < 9) { turn(b, M(1), M()); n++; } ok('Encore lasts as long as it says', n >= ENCORE_TURNS[0] && n <= ENCORE_TURNS[1], n);

  b = duel(['suckerpunch'], {}, ['haze', 'return']); turn(b, M(), M()); ok('Sucker Punch fails on a trick', lost(b, 1) === 0); turn(b, M(), M(1)); ok('and lands on an attack', lost(b, 1) > 0);
  b = duel(['pursuit'], { spe: 10 }, idle); turn(b, M(), S(1)); ok('Pursuit catches the one leaving', lost(b, 1, 0) > 0 && lost(b, 1) === 0);
  if (MOVES.counter) { b = duel(['counter'], {}, ['return']); active(b, 1).stats.atk = 40; turn(b, M(), M()); near('Counter returns double', lost(b, 1), lost(b, 0) * 2); }
  b = duel(['substitute'], { spe: 150 }, ['return']); turn(b, M(), M()); ok('Substitute costs a quarter and takes the blow', lost(b, 0) === 50, lost(b, 0));
  b = duel(['explosion'], {}, idle); turn(b, M(), M()); ok('Explosion fells its user', b.sides[0].units[0].hp === 0 && lost(b, 1, 0) > 0);
  b = duel(['solarbeam', 'sunnyday'], {}, idle); turn(b, M(), M()); ok('Solar Beam gathers first', lost(b, 1) === 0 && getChoices(b, 0).forced !== null); turn(b, M(), M()); ok('then fires', lost(b, 1) > 0);
  b = duel(['solarbeam', 'sunnyday'], {}, idle); turn(b, M(1), M()); turn(b, M(), M()); ok('at once in the sun', lost(b, 1) > 0);
  const rester = Object.values(MOVES).find(m => m.recharge); if (rester) { b = duel([rester.id], { ability: 'noguard' }, idle, { hp: 200 }); active(b, 1).stats.def = active(b, 1).stats.spd = 900; turn(b, M(), M()); ok(`${rester.name} must rest`, active(b, 0).vol.recharge); }
  b = duel(['return'], { ability: 'trace' }, idle, { ability: 'intimidate' }); ok('Trace copies', active(b, 0).ability === 'intimidate'); turn(b, S(1), M()); ok('and gives it back on leaving', b.sides[0].units[0].ability === 'trace');
  b = duel(['wish', 'haze'], { hp: 50 }, idle); if (MOVES.wish) { turn(b, M(), M()); turn(b, M(1), M()); near('Wish heals half next turn', active(b, 0).hp, 150); }
  b = duel(['rest'], { hp: 50 }, idle); turn(b, M(), M()); ok('Rest heals and sleeps', active(b, 0).hp === 200 && active(b, 0).status === 'SLP');
  b = duel(['knockoff'], {}, idle, { item: 'leftovers' }); turn(b, M(), M()); ok('Knock Off', active(b, 1).item === null);
  b = duel(['quickattack'], { spe: 1 }, ['return'], { spe: 300, hp: 1 }); turn(b, M(), M()); ok('Quick Attack goes first', lost(b, 0) === 0);
  // ---- What the fourth generation does differently from the later ones ----
  b = duel(['transform'], { ability: 'limber' }, ['earthquake'], { types: ['Ground'] }); turn(b, M(), M()); let u = active(b, 0); ok('Transform copies moves at 5 PP', u.vol.copy !== null && u.types[0] === 'Ground' && u.moves[0].id === 'earthquake' && u.moves[0].max === 5, u.moves); turn(b, S(1), M()); ok('and is undone on leaving', b.sides[0].units[0].moves[0].id === 'transform' && b.sides[0].units[0].ability === 'limber');
  b = duel(['return', 'haze'], {}, idle, { ability: 'sandstream' }); for (let i = 0; i < 12; i++) turn(b, M(1), M()); ok('weather from an ability stays', b.weather === 'sand');
  b = duel(['return'], {}, idle, { ability: 'sturdy' }); active(b, 0).stats.atk = 9999; turn(b, M(), M()); ok('Sturdy does not save from a plain blow', b.sides[1].units[0].hp === 0);
  b = duel(['guillotine'], { ability: 'noguard' }, idle, { ability: 'sturdy' }); turn(b, M(), M()); ok('but shrugs off a one-hit knock-out', lost(b, 1) === 0);
  b = duel(['guillotine'], { ability: 'noguard' }, idle); turn(b, M(), M()); ok('which otherwise fells anything', b.sides[1].units[0].hp === 0);
  b = duel(['facade', 'return'], {}, idle); const f0 = calcDamage(b, 0, getMove('facade')).dmg; active(b, 0).status = 'BRN'; near('Facade doubles, and the burn still halves it', calcDamage(b, 0, getMove('facade')).dmg, f0, 3);
  b = duel(['doubleteam', 'sandattack'], {}, ['return']); near('accuracy starts full', getAccuracy(b, 1, getMove('return')), 100); turn(b, M(), M()); near('Double Team makes it three quarters', getAccuracy(b, 1, getMove('return')), 75); active(b, 0).vol.boosts.eva = 0; active(b, 1).vol.boosts.acc = -2; near('two stages of accuracy lost make three fifths', getAccuracy(b, 1, getMove('return')), 60);
  b = duel(['curse', 'return'], { ability: 'simple' }, idle); const s0 = calcDamage(b, 0, getMove('return')).dmg; turn(b, M(), M()); ok('Simple writes one stage', active(b, 0).vol.boosts.atk === 1); near('and it works as two', calcDamage(b, 0, getMove('return')).dmg, s0 * 2, 3);
  b = duel(['roost', 'haze'], { types: ['Flying'], hp: 50, spe: 150 }, ['earthquake']); turn(b, M(), M()); ok('Roost brings a Flying type down for the turn', active(b, 0).hp < 150); const low = active(b, 0).hp; turn(b, M(1), M()); ok('and only for the turn', active(b, 0).hp === low, [low, active(b, 0).hp]);
  b = duel(['synthesis'], { hp: 20 }, idle); b.weather = 'sun'; turn(b, M(), M()); near('Synthesis heals two thirds in the sun', active(b, 0).hp, 153, 2);
  b = duel(['wish', 'uturn'], {}, idle); b.sides[0].units[1].stats.hp = 100; b.sides[0].units[1].hp = 10; turn(b, M(), M()); turn(b, M(1), M(), () => 1); ok('a wish heals half of whoever is there', active(b, 0).hp === 60, active(b, 0).hp);
  b = duel(['screech'], { ability: 'noguard' }, ['haze'], {}); active(b, 1).vol.sub = 40; turn(b, M(), M()); ok('sound does not go through a decoy', active(b, 1).vol.boosts.def === 0);
  b = duel(['taunt'], { spe: 150 }, ['haze']); active(b, 1).vol.sub = 40; turn(b, M(), M()); ok('a taunt does', active(b, 1).vol.taunt > 0);
  b = duel(['toxic'], { ability: 'noguard' }, idle, { ability: 'synchronize' }); turn(b, M(), M()); ok('Synchronize hands back ordinary poison', active(b, 1).status === 'TOX' && active(b, 0).status === 'PSN', [active(b, 0).status, active(b, 1).status]);
  b = duel(['thunderwave'], {}, idle, { ability: 'voltabsorb', hp: 100 }); turn(b, M(), M()); ok('Volt Absorb drinks Thunder Wave', active(b, 1).status === null && active(b, 1).hp === 150, active(b, 1).hp);
  b = duel(['earthquake'], {}, idle, { item: 'shucaberry', types: ['Rock'] }); const eq = calcDamage(b, 0, getMove('earthquake')).dmg; active(b, 1).item = null; near('a Shuca Berry halves', eq, calcDamage(b, 0, getMove('earthquake')).dmg / 2, 1); active(b, 1).item = 'shucaberry'; turn(b, M(), M()); ok('once', b.sides[1].units[0].item === null);
  b = duel(['bugbite'], { hp: 100 }, idle, { item: 'sitrusberry' }); active(b, 1).stats.def = 900; turn(b, M(), M()); ok('Bug Bite eats the berry', active(b, 1).item === null && active(b, 0).hp === 150, active(b, 0).hp);
  b = duel(['return'], {}, idle, { ability: 'arenatrap' }); ok('Arena Trap holds what walks', getChoices(b, 0).switches.length === 0); active(b, 0).types = ['Flying']; ok('not what flies', getChoices(b, 0).switches.length === 2);
  b = duel(['return'], { ability: 'quickfeet' }, idle); active(b, 0).status = 'PAR'; ok('Quick Feet', getSpeed(b, 0) === 150); active(b, 0).ability = 'pressure'; ok('paralysis leaves a quarter of Speed', getSpeed(b, 0) === 25);
  const naps = new Set<number>(); for (let i = 0; i < 80; i++) { b = duel(['spore'], { ability: 'noguard', spe: 150 }, idle, {}, i); b.sides[1].units[0].ability = 'pressure'; turn(b, M(), M()); naps.add(active(b, 1).sleep + 1); } ok('sleep lasts as long as it should', Math.min(...naps) === SLEEP_TURNS[0] && Math.max(...naps) === SLEEP_TURNS[1], [...naps]);
  ok('types multiply', typeMult('Ice', ['Dragon', 'Flying']) === 4);
};

// ---------------------------------------------------------------------------------------------------------------
const rs = { rng: 20261228 };
const team = (tag: string): Unit[] => {
  const ids = new Set<string>();
  while (ids.size < 3) ids.add(pickOne(rs, SPECIES).id);
  return [...ids].map((id, i) => makeUnit(id, randInt(rs, 0, DEX[id].kits.length - 1), 20, tag + i));
};
const anyAction = (b: Battle, s: 0 | 1): Action => {
  const c = getChoices(b, s);
  if (c.forced) return c.forced;
  const all: Action[] = [...c.moves.filter(m => m.ok).map(({ i }): Action => ({ k: 'move', i })), ...c.switches.filter(() => nextRand(rs) < 0.4).map((to): Action => ({ k: 'switch', to }))];
  return all.length ? pickOne(rs, all) : { k: 'move', i: -1 };
};
/** Anything goes, for thousands of bouts: nothing may crash, stall, leave its bounds or read as nonsense */
const checkFuzz = () => {
  const seen = new Set<string>();
  let longest = 0;
  for (let g = 0; g < 2500; g++) {
    let b = newBattle(g, team('p'), team('e'));
    openBattle(b);
    let twin: Battle | null = null;
    while (b.winner === null && b.turn < 400) {
      const acts: [Action, Action] = [anyAction(b, 0), anyAction(b, 1)];
      // Now and then the bout is saved, loaded and played on beside itself
      if (b.turn === 3 && g % 5 === 0) twin = JSON.parse(JSON.stringify({ ...b, events: [] })) as Battle;
      turn(b, ...acts);
      if (twin) { turn(twin, ...acts); if (JSON.stringify(getView(twin)) !== JSON.stringify(getView(b))) { ok(`bout ${g}: a loaded save plays the same`, false); twin = null; } }
      for (const side of b.sides) {
        for (const u of side.units) {
          if (u.hp < 0 || u.hp > u.stats.hp || !Number.isInteger(u.hp)) ok(`bout ${g}: ${u.name} has ${u.hp} of ${u.stats.hp}`, false);
          if (u.moves.some(m => m.pp < 0)) ok(`bout ${g}: ${u.name} below 0 PP`, false);
          if (Object.values(u.vol.boosts).some(n => Math.abs(n) > 6)) ok(`bout ${g}: ${u.name} past 6 stages`, false);
        }
        if (b.winner === null && side.units[side.active].hp <= 0) ok(`bout ${g}: a fallen creature is still out`, false);
      }
    }
    longest = Math.max(longest, b.turn);
    if (b.winner === null) ok(`bout ${g} ends`, false);
    for (const e of b.events) { seen.add(e.k); if (e.text && /undefined|NaN|null|\[object|  /.test(e.text)) ok(`bout ${g}: "${e.text}"`, false); }
    b = null!;
    checks++;
  }
  for (const k of ['move', 'hit', 'hurt', 'heal', 'boost', 'drop', 'status', 'cure', 'faint', 'in', 'out', 'ability', 'item', 'weather', 'field', 'miss', 'immune', 'block', 'fail', 'sub', 'shape', 'end']) ok(`"${k}" happens in play`, seen.has(k));
  console.log(`  2500 random bouts, the longest ${longest} turns`);
};

// ---------------------------------------------------------------------------------------------------------------
/** The run against the tables of the real Battle Factory */
const checkRun = () => {
  const talent = [0, 4, 8, 12, 16, 20, 24, 31, 31];
  const clause = (units: Unit[]) => new Set(units.map(u => u.sp)).size === units.length && new Set(units.map(u => u.item)).size === units.length;
  for (let round = 1; round <= 9; round++) {
    const pool = R.getPool(round), tiers = new Set(pool.map(p => DEX[p.sp].tier)), kits = new Set(pool.map(p => p.kit));
    ok(`round ${round}: sovereigns only from round 8`, tiers.has(4) === round >= 8);
    if (round > 1 && round < 8) ok(`round ${round}: one set to a creature`, kits.size === 1 && kits.has(round < 4 ? round - 2 : round - 4));
  }
  for (const [n, want] of [[0, 0], [6, 0], [7, 1], [13, 1], [14, 2], [21, 3], [28, 4], [35, 5], [99, 5]]) ok(`${n} taken betters ${want}`, R.getBetterCount(n) === want);
  for (let seed = 1; seed <= 25; seed++) {
    let r = R.startRun(seed * 77);
    let swaps = 0;
    for (let bout = 1; bout <= 57; bout++) {
      const round = Math.ceil(bout / 7), last = bout % 7 === 0, tag = `seed ${seed} bout ${bout}`;
      if (bout % 7 === 1) {
        ok(`${tag}: a fresh shelf of six`, r.phase === 'draft' && r.offer.length === 6 && r.round === round && r.squad.length === 0);
        ok(`${tag}: no kind or item twice on the shelf`, clause(r.offer), r.offer.map(u => u.item));
        const better = r.offer.filter(u => u.iv === talent[round]).length;
        if (round < 8) ok(`${tag}: ${R.getBetterCount(r.taken)} better ones`, better === R.getBetterCount(r.taken) && r.offer.every(u => u.iv === talent[round - 1] || u.iv === talent[round]), [better, r.taken]);
        r = R.draft(r, r.offer.slice(0, 3).map(u => u.uid));
      }
      const head = bout === 21 || bout === 49, foe = r.foe!;
      ok(`${tag}: the Head comes when it should`, (foe.trainer === 'brain') === head);
      ok(`${tag}: three, no kind or item twice, none of yours`, foe.team.length === 3 && clause([...foe.team, ...r.squad].filter((u, i, all) => i < 3 || !all.slice(0, 3).includes(u))) , foe.team.map(u => u.item));
      const iv = foe.team[0].iv;
      ok(`${tag}: their talent`, foe.team.every(u => u.iv === iv) && (head ? iv === (bout === 21 ? 12 : 31) : last ? iv === talent[Math.min(8, round)] : iv === talent[round - 1] || iv === talent[Math.max(0, round - 2)]), iv);
      if (bout === 21) ok(`${tag}: no sovereigns, first sets`, foe.team.every(u => DEX[u.sp].tier === 3 && u.kit === 0));
      if (bout === 49) ok(`${tag}: fourth sets or sovereigns`, foe.team.every(u => DEX[u.sp].tier === 4 || u.kit === 3));
      const h = R.getHint(r);
      ok(`${tag}: the desk says less each round`, h.names.length === ([3, 2, 1][round - 1] ?? 0) && (h.move === foe.team[0].moves[0].id) === (round === 3 || round === 4) && (h.type !== null) === round >= 5);
      r = R.startBout(r);
      const b = r.battle!;
      b.winner = 0;
      const points = r.points;
      r = R.finishBout(r);
      ok(`${tag}: ${last ? 'the round ends with no swap' : 'a swap is offered'}`, r.phase === (last ? 'round' : 'spoils'));
      if (last) ok(`${tag}: its points`, r.points - points === [5, 5, 20, 5, 7, 7, 20, 9][round - 1]);
      else if (seed % 2) { const t = R.trade(r, 0, 2); ok(`${tag}: the swap goes through once`, t.squad[0].sp === foe.team[2].sp && R.trade(t, 1, 1) === t); r = t; swaps++; }
      ok(`${tag}: what betters the shelf is counted`, r.taken === round + swaps, [r.taken, swaps]);
      if (JSON.stringify(R.moveOn(JSON.parse(JSON.stringify(r)))) !== JSON.stringify(R.moveOn(r))) ok(`${tag}: a saved run goes on the same`, false);
      r = R.moveOn(r);
    }
  }
};

const worth = (u: Unit) => DEX[u.sp].bst + u.iv * 2;
const by = <T>(list: T[], f: (x: T) => number) => list.map((x, i) => ({ x, i, v: f(x) })).sort((a, z) => a.v - z.v);
const fight = (b: Battle, mine: Skill, theirs: Skill) => {
  b.quiet = true;
  while (b.winner === null && b.turn < 400) {
    const g = takeTurn(b, [chooseAction(b, 0, mine), chooseAction(b, 1, theirs)]);
    let r = g.next(0);
    while (!r.done) r = g.next(chooseNext(b, r.value, r.value.side ? theirs : mine));
  }
};
const playRuns = (skill: Skill, ms: number, most = Infinity) => {
  const start = Date.now();
  const cleared = Array.from({ length: 8 }, () => 0);
  let runs = 0, bouts = 0, trades = 0, best = 0;
  while (runs < most && Date.now() - start < ms) {
    let r = R.startRun(runs * 9973 + skill);
    runs++;
    while (r.phase !== 'over' && r.phase !== 'retired') {
      const was = r;
      if (r.phase === 'draft') r = R.draft(r, (skill ? by(r.offer, worth).reverse().map(o => o.x) : r.offer).slice(0, 3).map(u => u.uid));
      else if (r.phase === 'scout') r = R.startBout(r);
      else if (r.phase === 'bout') { fight(r.battle!, skill, r.foe!.skill); bouts++; r = R.finishBout(r); }
      else if (r.phase === 'spoils') {
        const weak = by(r.squad, worth)[0], prize = by(r.foe!.team, worth).at(-1)!;
        if (skill && prize.v > weak.v + 10) { r = R.trade(r, weak.i, prize.i); trades++; }
        r = R.moveOn(r);
      } else { cleared[r.round - 2]++; r = r.round > 8 ? R.retire(r) : R.moveOn(r); }
      if (r === was) { ok(`a run is stuck in ${r.phase}`, false); break; }
    }
    best = Math.max(best, r.streak);
  }
  return `skill ${skill}: ${runs} runs, rounds cleared ${cleared.map(n => `${Math.round((100 * n) / runs)}%`).join(' ')}, ${(bouts / runs).toFixed(1)} bouts and ${(trades / runs).toFixed(1)} trades a run, longest streak ${best}`;
};
const playTiers = () => {
  for (const tier of [1, 2, 3, 4]) {
    const pool = SPECIES.filter(s => s.tier === tier), score: Record<string, [number, number]> = {};
    for (let g = 0; g < 2500; g++) {
      const ids: string[] = [];
      while (ids.length < 6) { const { id } = pickOne(rs, pool); if (!ids.includes(id)) ids.push(id); }
      const all = ids.map((id, i) => makeUnit(id, randInt(rs, 0, DEX[id].kits.length - 1), 20, `t${i}`));
      const b = newBattle(g, all.slice(0, 3), all.slice(3), true);
      openBattle(b);
      fight(b, 1, 1);
      all.forEach((u, i) => { const row = (score[`${u.name} ${u.kit + 1}`] ??= [0, 0]); row[1]++; if ((i < 3 ? 0 : 1) === b.winner) row[0]++; });
    }
    const rows = by(Object.entries(score), ([, [w, n]]) => w / n).reverse().map(({ x: [k, [w, n]] }) => `${k}: ${Math.round((100 * w) / n)}%`);
    console.log(`tier ${tier}\n  best  ${rows.slice(0, 6).join(', ')}\n  worst ${rows.slice(-6).join(', ')}`);
  }
};

const [mode, arg] = process.argv.slice(2);
if (mode === 'runs') console.log(playRuns(Number(arg ?? 1) as Skill, 40000));
else if (mode === 'tiers') playTiers();
else {
  checkRoster();
  checkRules();
  checkFuzz();
  checkRun();
  console.log(`  ${playRuns(0, 10000, 120)}`);
  console.log(bad.length ? `FAILED ${bad.length} of ${checks}\n  ${[...new Set(bad)].slice(0, 40).join('\n  ')}` : `ok, ${checks} checks`);
  if (bad.length) process.exitCode = 1;
}
