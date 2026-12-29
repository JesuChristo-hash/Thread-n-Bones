import { getMove } from './factoryMoves';
import type { Move, StageId } from './factoryMoves';
import {
  active, bench, calcDamage, getAccuracy, getChoices, getEffect, getSpeed, getStatusRefusal, isAimed, makeUnit, nextRand, other, pickOne, takeTurn,
} from './factoryEngine';
import type { Action, Ask, Battle, Side, SideId, Unit } from './factoryEngine';
import { DEX } from './factoryDex';
import { typeMult } from './factoryTypes';

/**
 * Battle Factory: how a trainer thinks. The same mind plays both sides in scripts/check-factory.ts.
 * -2 uses any move that comes to hand, -1 any that is not useless, 0 goes by type and guesswork, 1 works out the damage and knows when to leave, 2 plays each choice forward in its
 * head a few times and takes the one that ends best, 3 does the same more often.
 */
export type Skill = -2 | -1 | 0 | 1 | 2 | 3;
const NOISE = [44, 12];
/** How many times each choice is played out at skills 2 and 3, and for how many turns */
const LOOKS = [0, 0, 3, 14];
const LOOK_AHEAD = 10;

/** Share of the foe's remaining health an average hit takes; 1 or more is a knock-out. */
const expected = (b: Battle, s: SideId, m: Move): number => {
  const foe = active(b, other(s));
  const u = active(b, s);
  if (m.cat === 'X' || foe.hp <= 0) return 0;
  if (m.kind === 'dreameater' && foe.status !== 'SLP') return 0;
  if (m.kind === 'fakeout' && !u.vol.fresh) return 0;
  const hits = !m.hits ? 1 : m.hits[0] === m.hits[1] ? m.hits[0] : u.ability === 'skilllink' ? m.hits[1] : 3;
  const last = getSpeed(b, s) < getSpeed(b, other(s));
  return (calcDamage(b, s, m, { roll: 0.92, last }).dmg * hits) / foe.hp;
};
const hitOdds = (b: Battle, s: SideId, m: Move): number => {
  const acc = getAccuracy(b, s, m);
  return acc ? Math.min(1, acc / 100) : 1;
};

/** The worst the other side can do to it next turn, as a share of its remaining health */
const threat = (b: Battle, s: SideId): number => {
  const foe = active(b, other(s));
  if (foe.hp <= 0 || foe.vol.recharge || (foe.status === 'SLP' && foe.sleep > 0)) return 0;
  return Math.max(0, ...foe.moves.filter(m => m.pp > 0).map(m => {
    const def = getMove(m.id);
    return def.charge || def.kind === 'counter' ? 0 : expected(b, other(s), def) * hitOdds(b, other(s), def);
  }));
};

const boostsHeld = (u: Unit): number => Object.values(u.vol.boosts).reduce((a, n) => a + n, 0);

/** How well a creature would stand against what is out there, by type alone: above 0 is good */
const matchup = (u: Unit, foe: Unit): number => {
  const out = Math.max(0, ...u.moves.map(m => getMove(m.id)).filter(m => m.cat !== 'X').map(m => typeMult(m.type, foe.types) * (u.types.includes(m.type) ? 1.5 : 1) * Math.min(1.2, (m.bp || 60) / 90)));
  const back = Math.max(0, ...foe.moves.map(m => getMove(m.id)).filter(m => m.cat !== 'X').map(m => typeMult(m.type, u.types) * (foe.types.includes(m.type) ? 1.5 : 1) * Math.min(1.2, (m.bp || 60) / 90)));
  return (out - back) * (0.5 + 0.5 * (u.hp / u.stats.hp)) + (u.stats.spe > foe.stats.spe ? 0.3 : 0);
};

/** Who to send in when it has to be somebody */
export const chooseNext = (b: Battle, ask: Ask, skill: Skill): number => {
  const from = bench(b, ask.side);
  const foe = active(b, other(ask.side));
  if (skill <= 0 || foe.hp <= 0) return from[Math.floor(nextRand(b) * from.length)];
  return from.map(i => ({ i, v: matchup(b.sides[ask.side].units[i], foe) })).sort((x, y) => y.v - x.v)[0].i;
};

const rate = (b: Battle, s: SideId, m: Move, incoming: number): number => {
  const u = active(b, s);
  const foe = active(b, other(s));
  const mine = b.sides[s];
  const theirs = b.sides[other(s)];
  const hp = u.hp / u.stats.hp;
  const foeHp = foe.hp / foe.stats.hp;
  const faster = getSpeed(b, s) > getSpeed(b, other(s)) !== b.trickRoom > 0;
  const safe = incoming < 0.45;
  const odds = hitOdds(b, s, m);
  const theirBench = bench(b, other(s)).length;

  if (m.cat !== 'X') {
    const e = expected(b, s, m);
    if (e <= 0) return -60;
    if (m.kind === 'counter') return incoming > 0.3 && incoming < 1 ? 45 : -20;
    let v = Math.min(1, e) * 100;
    if (e >= 1) v += 45 + ((m.prio ?? 0) > 0 && !faster ? 45 : 0);
    else if ((m.prio ?? 0) > 0 && incoming >= 1 && !faster) v += 25;
    if (m.kind === 'sucker') v *= foe.moves.some(x => getMove(x.id).cat !== 'X') ? 0.75 : 0.1;
    if (m.kind === 'fakeout') v += 30;
    if (m.selfKO) v = e >= 1 && (hp < 0.5 || bench(b, s).length) ? 70 : hp < 0.25 ? 60 : -30;
    if (m.recoil && u.ability !== 'rockhead') v -= hp < 0.35 ? 18 : 6;
    if (m.recharge && e < 1) v -= 40;
    if (m.charge && !(m.charge === 'sun' && b.weather === 'sun') && u.item !== 'powerherb') v *= 0.45;
    if (m.rampage && theirBench) v -= 8;
    if (m.self && !m.selfCh) v -= e >= 1 ? 4 : 10;
    if (m.kind === 'knockoff' && foe.item) v += 14;
    if (m.kind === 'uturn' && bench(b, s).length) v += matchup(u, foe) < 0 ? 22 : 6;
    if (m.kind === 'rapidspin' && bench(b, s).length) v += (mine.rocks ? 25 : 0) + mine.spikes * 12 + mine.toxicSpikes * 12;
    if (m.drain) v += (1 - hp) * 20;
    if ((m.foeCh === 100 || (m.foe && !m.foeCh)) && !faster) v += 10;
    return v * odds;
  }

  if (isAimed(m, u) && foe.vol.sub && !['roar', 'taunt', 'encore', 'curse'].includes(m.kind ?? '')) return -40;
  const status = m.slp ? 'SLP' : m.tox ? 'TOX' : m.brn ? 'BRN' : m.par ? 'PAR' : null;
  if (status) {
    if (getStatusRefusal(b, other(s), status, m.type) || (status !== 'SLP' && getEffect(b, s, m).why)) return -50;
    if (foe.ability === 'guts' || foe.ability === 'quickfeet' || foe.ability === 'marvelscale' || foe.ability === 'poisonheal' || (foe.ability === 'magicguard' && status !== 'SLP')) return status === 'SLP' ? 70 * odds : -10;
    const base = {
      SLP: 88, TOX: 40 + foeHp * 30,
      BRN: foe.stats.atk > foe.stats.spa ? 72 : 34,
      PAR: faster ? 26 : 68,
    }[status];
    return base * (0.5 + 0.5 * foeHp) * odds;
  }
  if (m.heal) return hp < 0.55 && incoming < m.heal / Math.max(0.05, hp) ? 60 + (1 - hp) * 50 : hp < 0.75 ? 18 : -40;
  if (m.weather) return b.weather === m.weather ? -50 : u.moves.some(x => getMove(x.id).kind === 'weatherball' || (getMove(x.id).charge === 'sun' && m.weather === 'sun')) ? 58 : 38;
  if (m.self && !m.kind) {
    const stats = Object.keys(m.self) as StageId[];
    if (stats.every(x => u.vol.boosts[x] >= 4)) return -30;
    const greedy = stats.includes('spe') && !faster ? 14 : 0;
    return (safe ? 62 : incoming < 0.9 && !faster ? 20 : incoming < 0.9 ? 36 : -10) * (0.4 + 0.6 * hp) + greedy - Math.max(0, boostsHeld(u)) * 9;
  }
  if (m.foe && !m.kind) return (Object.keys(m.foe) as StageId[]).some(x => foe.vol.boosts[x] <= -3) ? -20 : m.foe.spe ? (faster ? 5 : 42) * odds : 38 * odds;
  switch (m.kind) {
    case 'transform': return u.vol.copy || foe.vol.copy ? -50 : 74;
    case 'protect': return u.vol.protectRun ? -40 : foe.status === 'TOX' || foe.vol.seeded || mine.wish || foe.vol.perish || foe.vol.yawn ? 46 : 8;
    case 'substitute': return u.vol.sub || hp <= 0.3 ? -50 : safe || u.item === 'salacberry' ? 44 : foe.status === 'SLP' ? 60 : 12;
    case 'rest': return hp < 0.4 && incoming < 0.9 ? 74 : u.status && hp < 0.7 ? 48 : -40;
    case 'sleeptalk': return u.status === 'SLP' && u.sleep > 0 ? 95 : -80;
    case 'wish': return mine.wish ? -50 : hp < 0.6 ? 58 : 14;
    case 'painsplit': return u.hp < foe.hp * 0.7 ? 60 : -30;
    case 'bellydrum': return hp > 0.7 && incoming < 0.5 ? 82 : -30;
    case 'curse': return u.types.includes('Ghost') ? (foe.vol.cursed ? -50 : hp < 0.5 ? 30 : 34) : safe && u.vol.boosts.atk < 3 ? 56 * hp : 4;
    case 'haze': return boostsHeld(foe) - boostsHeld(u) >= 2 ? 68 : -40;
    case 'memento': return (hp < 0.4 || (incoming >= 1 && faster)) && bench(b, s).length ? 62 : -20;
    case 'leechseed': return foe.vol.seeded || foe.types.includes('Grass') ? -50 : 56 * odds;
    case 'yawn': return foe.vol.yawn || getStatusRefusal(b, other(s), 'SLP') ? -50 : 52;
    case 'taunt': return foe.vol.taunt ? -50 : foe.moves.filter(x => getMove(x.id).cat === 'X').length * 17;
    case 'encore': return !foe.vol.lastMove || foe.vol.encore ? -50 : getMove(foe.vol.lastMove).cat === 'X' && faster ? 72 : 4;
    case 'trick': return u.item?.startsWith('choice') && !foe.item?.startsWith('choice') ? 40 : -30;
    case 'roar': return boostsHeld(foe) >= 2 && theirBench ? 64 : theirBench && (theirs.rocks || theirs.spikes) ? 30 : -20;
    case 'destinybond': return faster && incoming >= 1 ? 74 : -10;
    case 'perish': return !bench(b, other(s)).length && bench(b, s).length ? 66 : foe.vol.perish ? -50 : 14;
    case 'batonpass': return bench(b, s).length ? (boostsHeld(u) > 0 ? 40 + boostsHeld(u) * 10 : 4) : -60;
    case 'cure': return mine.units.filter(x => x.hp > 0 && x.status).length * 34 - 20;
    case 'spikes': return theirBench ? (theirs.spikes ? 20 : 48) - (b.turn > 6 ? 15 : 0) : -40;
    case 'toxicspikes': return theirBench && theirs.toxicSpikes < 2 ? (theirs.toxicSpikes ? 14 : 44) : -40;
    case 'stealthrock': return theirBench && !theirs.rocks ? 54 : -50;
    case 'reflect': return mine.reflect ? -50 : foe.stats.atk > foe.stats.spa ? 54 : 24;
    case 'lightscreen': return mine.lightScreen ? -50 : foe.stats.spa > foe.stats.atk ? 54 : 24;
    case 'trickroom': return b.trickRoom ? (faster ? -50 : 20) : faster ? -40 : 62;
    case 'tailwind': return mine.tailwind || faster ? -30 : 48;
    default: return 0;
  }
};

/** What a side does this turn, on instinct */
const instinct = (b: Battle, s: SideId, skill: -2 | -1 | 0 | 1): Action => {
  const c = getChoices(b, s);
  if (c.forced) return c.forced;
  if (skill < 0) {
    const all = c.moves.filter(m => m.ok);
    const sane = skill === -1 ? all.filter(m => rate(b, s, getMove(m.id), 0.4) > 0) : all;
    return { k: 'move', i: c.struggle ? -1 : pickOne(b, sane.length ? sane : all).i };
  }
  const u = active(b, s);
  const foe = active(b, other(s));
  const incoming = skill ? threat(b, s) : 0.4;
  const rows = c.moves.filter(m => m.ok).map(({ i, id }) => {
    const m = getMove(id);
    let v: number;
    if (skill === 0 && m.cat !== 'X') {
      const { mult } = getEffect(b, s, m);
      v = mult === 0 ? -20 : 20 + ((m.bp || 60) / 3) * mult;
    } else v = rate(b, s, m, incoming);
    return { i, v: v + (nextRand(b) - 0.5) * NOISE[skill], raw: v };
  }).sort((x, y) => y.v - x.v);
  const best = rows[0];

  if (skill && c.switches.length && !u.vol.fresh) {
    const stuck = !best || best.raw < 16;
    const doomed = incoming >= 1 && getSpeed(b, s) < getSpeed(b, other(s)) && (best?.raw ?? 0) < 60 && u.hp > u.stats.hp * 0.4;
    const dying = u.vol.perish === 1 || (u.status === 'TOX' && u.tox >= 4) || boostsHeld(u) <= -3;
    if (stuck || dying || doomed) {
      const next = c.switches.map(i => ({ i, v: matchup(b.sides[s].units[i], foe) })).sort((x, y) => y.v - x.v)[0];
      if (u.vol.perish === 1 || (next.v > matchup(u, foe) + 0.4 && nextRand(b) < 0.6)) return { k: 'switch', to: next.i };
    }
  }
  return { k: 'move', i: best ? best.i : -1 };
};

const health = (side: Side): number => side.units.reduce((n, u) => n + (u.hp > 0 ? 0.35 + (0.65 * u.hp) / u.stats.hp : 0), 0);

/** A copy to think with. It does not know which kit an unseen creature carries, so it supposes one. */
const imagine = (b: Battle, s: SideId): Battle => {
  const c = structuredClone({ ...b, events: [], quiet: true }) as Battle;
  c.rng = Math.floor(nextRand(b) * 2 ** 31);
  for (const u of c.sides[other(s)].units) {
    if (u.vol.own || u.moves.some(m => m.pp < m.max && !u.seen.moves.includes(m.id))) continue;
    const kits = DEX[u.sp].kits.map((k, i) => ({ k, i })).filter(({ k }) => u.seen.moves.every(m => k.moves.includes(m)) && (!u.seen.ability || k.ability === u.ability) && (!u.seen.item || !u.item || k.item === u.item));
    if (!kits.length) continue;
    const { i } = pickOne(c, kits);
    if (i === u.kit) continue;
    const like = makeUnit(u.sp, i, u.iv, u.uid);
    const share = u.hp / u.stats.hp;
    Object.assign(u, { kit: i, stats: like.stats, ability: like.ability, moves: like.moves, item: u.item && like.item, hp: u.hp > 0 ? Math.max(1, Math.round(like.stats.hp * share)) : 0 });
  }
  return c;
};

/** What a side does this turn */
export const chooseAction = (b: Battle, s: SideId, skill: Skill): Action => {
  if (skill < 2) return instinct(b, s, skill as -2 | -1 | 0 | 1);
  const c = getChoices(b, s);
  if (c.forced) return c.forced;
  const options: Action[] = [...c.moves.filter(m => m.ok).map(({ i }): Action => ({ k: 'move', i })), ...c.switches.map((to): Action => ({ k: 'switch', to }))];
  if (options.length < 2) return options[0] ?? { k: 'move', i: -1 };
  const total = options.map(() => 0);
  for (let look = 0; look < LOOKS[skill]; look++) {
    const world = imagine(b, s);
    options.forEach((first, i) => {
      const w = i === options.length - 1 ? world : structuredClone(world) as Battle;
      for (let t = 0; t < LOOK_AHEAD && w.winner === null; t++) {
        const mine = t ? instinct(w, s, 1) : first;
        const theirs = instinct(w, other(s), 1);
        const go = takeTurn(w, s === 0 ? [mine, theirs] : [theirs, mine]);
        for (let step = go.next(0); !step.done;) step = go.next(chooseNext(w, step.value, 1));
      }
      total[i] += w.winner === null ? health(w.sides[s]) - health(w.sides[other(s)]) : (w.winner === s ? 3 : -3) + 0.5 * (health(w.sides[s]) - health(w.sides[other(s)]));
    });
  }
  return options[total.indexOf(Math.max(...total))];
};
