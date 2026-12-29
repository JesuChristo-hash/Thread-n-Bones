/**
 * The Parlor Room (Bone Stud and Blackjack), without a browser.
 *
 *   npx tsx scripts/check-parlor.ts [rules|standing|net|bots|all] [runs] [first run]
 *
 * rules: whole matches of random legal and illegal moves; no Bones made or lost, nobody stuck.
 * net:   real sessions over a bad fake relay (lag, lost messages, dead lines, reloads, hosts leaving);
 *        everybody must end on one table with one host, in their own chair, with the match still going.
 * bots:  how the house's players fare against each other, and how often a solo table is cleared.
 */
import { ParlorSession, seal, unseal } from '../src/utils/parlor/parlorSession';
import type { Clock, Relay, RelayEvents, SavedTable, Wire } from '../src/utils/parlor/parlorSession';
import { isHousePlayed, seatOf } from '../src/utils/parlor/parlorTable';
import type { ParlorGame, ParlorTable, Who } from '../src/utils/parlor/parlorTable';
import { STAND_IN, anteFor, createStudTable, owedBy, potOf, splitPot, studGame } from '../src/utils/parlor/studEngine';
import type { StudAction, StudTable } from '../src/utils/parlor/studEngine';
import { blackjackGame, botBet, botDecide, createBlackjackTable, leastBet } from '../src/utils/parlor/blackjackEngine';
import type { BjAction, BjTable } from '../src/utils/parlor/blackjackEngine';
import { decideStudBet, decideStudDraw, evaluateHand } from '../src/utils/parlor/studPokerAI';
import type { PokerCard, Suit } from '../src/utils/parlor/parlorDeck';
import { readRoomCode } from '../src/utils/parlor/parlorSeats';
import {
  MARKS_PER_RIVAL, RANKS, TABLES, backsOf, clearTable, feltsOf, fellRivals, freshProgress, loadProgress, loseTable, nextRank, rankIndex, saveProgress,
} from '../src/utils/parlor/parlorProgress';

// Every run is the same run: the rules roll with Math.random.
let seed = 1;
Math.random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
const chance = (p: number) => Math.random() < p;
const int = (n: number) => Math.floor(Math.random() * n);
const pick = <V>(a: V[]): V => a[int(a.length)];

let failures = 0;
function ok(cond: unknown, what: string) {
  if (cond) return;
  failures += 1;
  if (failures <= 20) console.log('  FAIL', what);
}
const who = (i: number): Who => ({ playerId: `p${i}`, name: ['Ada', 'Bram', 'Cleo', 'Dov', 'Esme'][i], rank: i });
const clone = <V>(v: V): V => JSON.parse(JSON.stringify(v));

// ------------------------------------------------------------------ how a person plays

function studMove(t: StudTable, seat: number): StudAction | null {
  const s = t.seats[seat];
  if (t.phase === 'STAGING') return s.playerId === t.hostId ? { type: 'START' } : null;
  if (t.phase === 'SHOWDOWN') return s.out || s.ready ? null : { type: 'NEXT' };
  if (t.phase === 'OVER') return { type: 'REMATCH' };
  if (t.phase === 'DRAW' && s.inHand && !s.folded && s.drew === null) {
    const d = decideStudDraw(s.hand, STAND_IN);
    return { type: 'DRAW', discard: d.discardIndices, reveal: d.revealedCardIndices.length > 0 };
  }
  if ((t.phase !== 'BET_1' && t.phase !== 'BET_2') || t.turn !== seat) return null;
  const owed = owedBy(t, s);
  const r = Math.random();
  const strong = evaluateHand(s.hand).tier;
  if (r < 0.06) return { type: 'ALL_IN' };
  if (r < 0.25 + strong * 0.1) return { type: 'RAISE', by: 10 * (1 + int(3)) };
  if (owed > 0) return strong > 0 || chance(0.5) ? { type: 'CALL' } : { type: 'FOLD' };
  return { type: 'CHECK' };
}

function bjMove(t: BjTable, seat: number): BjAction | null {
  const s = t.seats[seat];
  if (t.phase === 'STAGING') return s.playerId === t.hostId ? { type: 'START' } : null;
  if ((t.phase === 'BETTING' || t.phase === 'RESULT') && s.chips < 1 && !s.locked) return t.knockout ? null : { type: 'REBUY' };
  if (t.phase === 'BETTING') return s.locked ? null : { type: 'BET', amount: Math.max(leastBet(t, s), botBet(s)) };
  if (t.phase === 'RESULT') return s.ready ? null : { type: 'READY' };
  return t.phase === 'PLAYER' && t.turn === seat ? botDecide(t, seat) : null;
}

// ------------------------------------------------------------------ rules

const studBones = (t: StudTable) => t.seats.reduce((n, s) => n + s.chips, 0) + (t.payout.length ? t.payout.reduce((a, b) => a + b, 0) : potOf(t));

function junkStud(t: StudTable): StudAction {
  return pick<StudAction>([
    { type: 'CHECK' }, { type: 'CALL' }, { type: 'FOLD' }, { type: 'NEXT' }, { type: 'WATCH' }, { type: 'START' }, { type: 'FILL', n: 9 },
    { type: 'RAISE', by: pick([-50, 0, NaN, 3, 10, 1e9]) }, { type: 'DRAW', discard: pick([[0, 1, 2, 3], [0, 1, 2, 3, 4], [9, -1, 0.5], [0, 0, 0]]), reveal: chance(0.5) },
  ]);
}

function rules(runs: number) {
  const c = (suit: Suit, rank: number): PokerCard => ({ id: `${suit}-${rank}`, suit, rank });
  const junk = (hi: number) => [c('BONES', hi), c('BLOOD', 3), c('SKULLS', 5), c('THREADS', 7), c('BONES', 9)];
  const seat = (i: number, handBet: number, folded: boolean, hand: PokerCard[]) => ({ seat: i, inHand: true, folded, handBet, hand });

  // Two short stacks are left after both big wagers fold: the layer nobody can claim goes to the best of them.
  const orphan = splitPot([seat(0, 50, true, junk(11)), seat(1, 20, false, junk(14)), seat(2, 30, false, junk(12)), seat(3, 50, true, junk(13))]);
  ok(orphan.paid.reduce((a, b) => a + b, 0) === 150, 'orphaned side pot is still paid');
  const back = splitPot([seat(0, 80, false, junk(11)), seat(1, 20, false, junk(14))]);
  ok(back.paid[0] === 60 && back.won[0] === 0 && back.winners.join() === '1', 'an unmatched wager comes back without counting as a win');
  const alone = splitPot([seat(0, 100, false, junk(11)), seat(1, 5, true, junk(14))]);
  ok(alone.paid[0] === 105 && alone.won[0] === 10, 'a pot nobody contests counts only what was matched');
  const tie = splitPot([seat(0, 15, false, junk(14)), seat(1, 15, false, junk(14)), seat(2, 5, true, junk(11))]);
  ok(tie.paid[0] === 18 && tie.paid[1] === 17, 'odd Bone of a split goes to the first chair');
  ok(anteFor(1) === 5 && anteFor(5) === 10 && anteFor(999, 3) === 40, 'antes climb and stop');
  ok(readRoomCode(' ab7k ', 'stud')?.room === 'BONE-AB7K' && readRoomCode('jack ab7k', 'stud')?.game === 'blackjack' && !readRoomCode('ab', 'stud') && !readRoomCode('SALTAB7K', 'stud'), 'room codes');
  ok(unseal<{ a: string }>(seal({ a: 'Zoë 🦴' }, 'K'), 'K')?.a === 'Zoë 🦴' && unseal('%%%', 'K') === null, 'seal');

  let hands = 0;
  for (let run = 0; run < runs; run++) {
    const people = 1 + int(4);
    const t = createStudTable(who(0));
    for (let i = 1; i < people; i++) ok(studGame.join(t, who(i)), 'stud seat');
    studGame.act(t, 0, { type: 'FILL', n: people === 1 ? 1 + int(3) : int(4) });
    ok(studGame.act(t, 0, { type: 'START' }), 'stud starts');
    const total = studBones(t);
    let steps = 0;
    while (t.phase !== 'OVER' && steps++ < 20000) {
      if (chance(0.01)) studGame.leave(t, `p${int(4)}`, chance(0.3));
      if (chance(0.02)) studGame.join(t, who(int(5)));
      if (chance(0.2)) {
        const before = clone(t);
        const at = int(4);
        if (!studGame.act(t, at, junkStud(t))) ok(JSON.stringify(before) === JSON.stringify(t), 'a refused stud move changes nothing');
      }
      let moved = (t.phase as string) === 'OVER';
      for (const s of t.seats) {
        if (s.kind !== 'HUMAN' || s.away) continue;
        const m = studMove(t, s.seat);
        if (!m || m.type === 'REMATCH') continue;
        moved = studGame.act(t, s.seat, m);
        ok(moved, `stud move ${JSON.stringify(m)} at ${t.phase}`);
      }
      if (!moved) {
        const step = studGame.next(t);
        ok(step, `stud is never stuck (${t.phase}, turn ${t.turn})`);
        if (!step) break;
        step.run(t);
      }
      ok(studBones(t) === total, `stud Bones ${studBones(t)} of ${total} at ${t.phase}`);
      ok(new Set(t.seats.flatMap((s) => s.hand.map((x) => x.id))).size === t.seats.reduce((n, s) => n + s.hand.length, 0), 'no card twice');
    }
    ok(t.phase === 'OVER', `stud match ends (hand ${t.hand})`);
    hands += t.hand;
  }
  console.log(`rules: ${runs} stud matches, ${(hands / runs).toFixed(1)} hands each`);

  hands = 0;
  for (let run = 0; run < runs; run++) {
    const solo = run % 2 === 0;
    const rivals = int(3);
    const t = createBlackjackTable(who(0), solo ? { picks: [2, 1].slice(0, rivals), rivalChips: 100, stakeStep: 0 } : undefined);
    if (!solo) {
      for (let i = 1; i <= int(3); i++) blackjackGame.join(t, who(i));
      blackjackGame.act(t, 0, { type: 'FILL', n: rivals });
      ok(blackjackGame.act(t, 0, { type: 'START' }), 'blackjack opens');
    }
    let steps = 0;
    while (t.phase !== 'OVER' && t.round < (solo ? 100 : 60) && steps++ < 20000) {
      if (!solo && chance(0.01)) blackjackGame.leave(t, `p${int(3)}`, chance(0.3));
      if (!solo && chance(0.03)) blackjackGame.join(t, who(int(4)));
      if (chance(0.2)) {
        const before = clone(t);
        const junk = pick<BjAction>([{ type: 'BET', amount: pick([-5, NaN, 0, 1e9]) }, { type: 'SPLIT' }, { type: 'DOUBLE' }, { type: 'HIT' }, { type: 'READY' }, { type: 'REBUY' }, { type: 'START' }]);
        if (!blackjackGame.act(t, int(3), junk)) ok(JSON.stringify(before) === JSON.stringify(t), 'a refused blackjack move changes nothing');
      }
      let moved = (t.phase as string) === 'OVER';
      for (const s of t.seats) {
        if (s.kind !== 'HUMAN' || s.away) continue;
        const m = bjMove(t, s.seat);
        if (m) moved = blackjackGame.act(t, s.seat, m) || moved;
      }
      if (!moved) {
        const step = blackjackGame.next(t);
        ok(step || !t.seats.some((s) => s.kind === 'HUMAN' && !s.away), `blackjack is never stuck (${t.phase})`);
        if (!step) break;
        step.run(t);
      }
      ok(t.seats.every((s) => s.chips >= 0 && Number.isInteger(s.chips)), 'no debts');
      if (t.purse) ok(t.purse + t.seats[0].chips + (t.phase === 'BETTING' ? t.seats[0].bet : t.phase === 'RESULT' || (t.phase as string) === 'OVER' ? 0 : t.seats[0].hands.reduce((n, h) => n + h.wager, 0)) === 200, 'the purse and the player hold 200 between them');
    }
    if (solo) ok(t.phase === 'OVER', `solo blackjack ends (round ${t.round})`);
    hands += t.round;
  }
  console.log(`rules: ${runs} blackjack tables, ${(hands / runs).toFixed(1)} hands each`);
}

// ------------------------------------------------------------------ a bad relay and a fast clock

class FakeClock implements Clock {
  t = 1_000_000;
  private id = 0;
  private queue: { at: number; id: number; fn: () => void }[] = [];
  now = () => this.t;
  set = (fn: () => void, ms: number) => {
    const e = { at: this.t + Math.max(0, ms), id: ++this.id, fn };
    let i = this.queue.length;
    while (i > 0 && this.queue[i - 1].at > e.at) i--;
    this.queue.splice(i, 0, e);
    return e.id;
  };
  clear = (id: unknown) => {
    const i = this.queue.findIndex((e) => e.id === id);
    if (i >= 0) this.queue.splice(i, 1);
  };
  async run(ms: number) {
    const end = this.t + ms;
    while (this.queue.length && this.queue[0].at <= end) {
      const e = this.queue.shift()!;
      this.t = Math.max(this.t, e.at);
      e.fn();
      for (let i = 0; i < 6; i++) await null;
    }
    this.t = end;
  }
}

class Line implements Relay {
  up = false;
  /** Looks open, carries nothing. */
  dead = false;
  shut = false;
  private lastIn = 0;
  constructor(private hub: Hub, readonly p: string, readonly on: RelayEvents) {
    hub.lines.push(this);
    hub.clock.set(() => this.raise(), 100 + int(300));
  }
  raise() {
    if (this.shut) return;
    this.dead = false;
    this.up = true;
    this.on.status(true);
  }
  /** The line closes; the relay tells the others (or, for a dead line, only much later). */
  cut(told: boolean) {
    this.up = false;
    if (!this.shut) this.on.status(false);
    if (told) this.hub.drop(this.p);
  }
  arrive(m: Wire) {
    const at = Math.max(this.lastIn, this.hub.clock.now() + 20 + int(this.hub.lag));
    this.lastIn = at;
    this.hub.clock.set(() => this.up && !this.dead && !this.shut && this.on.message(clone(m)), at - this.hub.clock.now());
  }
  send(m: Wire): Promise<boolean> {
    if (!this.up || this.shut) return Promise.resolve(false);
    if (this.dead) return new Promise((r) => this.hub.clock.set(() => r(false), 6000));
    this.hub.sent++;
    if (!chance(this.hub.loss)) for (const l of this.hub.lines) if (l !== this && l.up && !l.shut) l.arrive(m);
    return new Promise((r) => this.hub.clock.set(() => r(true), 40 + int(this.hub.lag)));
  }
  close() {
    this.shut = true;
    this.hub.lines.splice(this.hub.lines.indexOf(this), 1);
    if (this.up) this.hub.drop(this.p);
    this.up = false;
  }
}

class Hub {
  lines: Line[] = [];
  sent = 0;
  constructor(readonly clock: FakeClock, readonly lag: number, readonly loss: number) {}
  drop(p: string) {
    for (const l of [...this.lines]) if (l.p !== p && l.up) this.clock.set(() => !l.shut && l.up && l.on.dropped(p), 200 + int(800));
  }
}

class Person<T extends ParlorTable, A extends { type: string }> {
  session!: ParlorSession<T, A>;
  line!: Line;
  saved: SavedTable | null = null;
  here = false;
  constructor(readonly hub: Hub, readonly me: Who, readonly game: ParlorGame<T, A>, readonly move: (t: T, seat: number) => A | null) {}
  sit(table?: T) {
    this.here = true;
    this.session = new ParlorSession<T, A>({
      game: this.game, me: this.me, table, room: 'BONE-TEST', clock: this.hub.clock, resume: table ? null : this.saved,
      onSave: (s) => (this.saved = s),
      openRelay: (on) => (this.line = new Line(this.hub, this.me.playerId, on)),
    });
    this.think();
  }
  think() {
    const mine = this.session;
    this.hub.clock.set(() => {
      if (this.session !== mine || !this.here) return;
      const t = mine.table;
      if (t && mine.mySeat >= 0 && !t.seats[mine.mySeat].away) {
        const m = this.move(t, mine.mySeat);
        if (m) {
          mine.act(m);
          if (chance(0.2)) mine.act(m); // a double click
        }
      }
      this.think();
    }, 300 + int(1500));
  }
  /** The tab dies without a word. */
  crash() {
    this.here = false;
    const s = this.session as unknown as { closed: boolean };
    s.closed = true;
    this.line.close();
  }
  walk() {
    this.here = false;
    this.session.leave();
  }
}

/** How many times the table has changed, whoever ran it. */
const changes = (s: unknown): number => (s as { count: number }).count;

async function match<T extends ParlorTable, A extends { type: string }>(
  label: string, game: ParlorGame<T, A>, make: () => T, move: (t: T, seat: number) => A | null, count: number, bones: (t: T) => number | null,
) {
  const clock = new FakeClock();
  const hub = new Hub(clock, pick([60, 250, 900]), pick([0, 0, 0.03]));
  const people = Array.from({ length: count }, (_, i) => new Person<T, A>(hub, who(i), game, move));
  people[0].sit(make());
  for (const p of people.slice(1)) {
    await clock.run(int(1500));
    p.sit();
  }
  await clock.run(2500);
  const story: string[] = [];
  const settled = async (what: string) => {
    await clock.run(60000);
    const here = people.filter((p) => p.here);
    const where = `${label} after ${what} [${story.slice(-6).join(', ')}]`;
    if (!here.length) return;
    const hosts = here.filter((p) => p.session.isHost);
    ok(hosts.length === 1, `one host, not ${hosts.length}: ${where}`);
    if (hosts.length !== 1) return;
    const t = hosts[0].session.table as T;
    for (const p of here) {
      const mine = p.session.table;
      ok(mine && mine.hostId === t.hostId, `${p.me.name} sees the same host: ${where}`);
      const s = t.seats[seatOf(t, p.me.playerId)];
      ok(s && !s.away && p.session.status === 'live', `${p.me.name} is in their chair (${p.session.status}): ${where}`);
    }
    for (const s of t.seats) if (s.kind === 'HUMAN' && !here.some((p) => p.me.playerId === s.playerId)) ok(isHousePlayed(s), `the house plays for ${s.name}: ${where}`);
    const n = bones(t);
    ok(n === null || n === 100 * t.seats.filter((s) => s.kind !== 'EMPTY').length || t.seats.some((s) => s.out), `the table holds every Bone (${n}): ${where}`);
    // Alone at a table with no bots: it waits for players, as it should.
    if (t.phase === 'STAGING' && here.length === 1) return;
    const from = changes(hosts[0].session);
    await clock.run(60000);
    const again = people.find((p) => p.here && p.session.isHost);
    ok(again && (changes(again.session) > from + 5 || again.session.table?.phase === 'STAGING'), `the match goes on: ${where}`);
  };
  await settled('the start');
  for (let i = 0; i < 5; i++) {
    for (let burst = 1 + int(2); burst > 0; burst--) {
      const p = pick(people);
      const host = p.session.isHost ? 'host ' : '';
      if (!p.here) {
        story.push(`${p.me.name} returns`);
        p.sit();
      } else {
        const what = pick(['blink', 'dead', 'reload', 'crash', 'walk', 'slowline']);
        if ((what === 'crash' || what === 'walk') && people.filter((q) => q.here).length === 1) continue;
        story.push(`${host}${p.me.name} ${what}`);
        if (what === 'blink' || what === 'slowline') {
          const l = p.line;
          l.cut(chance(0.7));
          clock.set(() => l.raise(), what === 'blink' ? 500 + int(4000) : 15000 + int(20000));
        } else if (what === 'dead') {
          const l = p.line;
          l.dead = true;
          clock.set(() => { hub.drop(p.me.playerId); l.cut(false); }, 12000);
          clock.set(() => l.raise(), 14000 + int(9000));
        } else if (what === 'reload') {
          p.crash();
          await clock.run(int(3000));
          p.sit();
        } else if (what === 'crash') p.crash();
        else p.walk();
      }
      await clock.run(int(6000));
    }
    await settled('trouble');
  }
  // Everybody comes home.
  for (const p of people) if (!p.here) p.sit();
  await settled('the return');
  return { sent: hub.sent, minutes: (clock.now() - 1_000_000) / 60000 };
}

async function net(runs: number, from: number) {
  let sent = 0;
  let minutes = 0;
  for (let run = 0; run < runs; run++) {
    seed = 7000 + from + run;
    const n = 2 + int(3);
    const a = await match(`stud#${from + run}`, studGame, () => createStudTable(who(0)), studMove, n, studBones);
    const b = await match(`bj#${from + run}`, blackjackGame, () => createBlackjackTable(who(0)), bjMove, Math.min(3, n), () => null);
    sent += a.sent + b.sent;
    minutes += a.minutes + b.minutes;
  }
  console.log(`net: ${runs * 2} matches of trouble, ${(sent / minutes / 60).toFixed(1)} messages a second at a table`);
}

/** The promises, one at a time. */
async function promises() {
  type Stud = Person<StudTable, StudAction>;
  type Bj = Person<BjTable, BjAction>;
  const room = async <T extends ParlorTable, A extends { type: string }>(game: ParlorGame<T, A>, table: T, n: number, move: (t: T, s: number) => A | null, s = 1) => {
    seed = s;
    const clock = new FakeClock();
    const hub = new Hub(clock, 120, 0);
    const people = Array.from({ length: n }, (_, i) => new Person<T, A>(hub, who(i), game, move));
    people[0].sit(table);
    await clock.run(1500);
    for (const p of people.slice(1)) p.sit();
    await clock.run(3000);
    return { clock, hub, people };
  };
  const idle = () => null;
  /** Everybody plays but the one we are watching. */
  const startStud = async (n: number) => {
    const r = await room(studGame, createStudTable(who(0)), n, idle as (t: StudTable, s: number) => StudAction | null);
    r.people[0].session.act({ type: 'START' });
    await r.clock.run(2000);
    return r;
  };

  // A guest drops in the middle of a hand: the house plays the chair, and gives it back.
  {
    const { clock, people } = await startStud(3);
    const [ada, bram, cleo] = people as Stud[];
    ok(ada.session.table!.phase === 'BET_1' && cleo.session.table!.turn === 1, 'a three-handed match opens on the second chair');
    const cards = JSON.stringify(ada.session.table!.seats[1].hand);
    bram.line.cut(true);
    await clock.run(9000);
    const t = ada.session.table!;
    ok(t.seats[1].away && t.acts > 0 && t.turn !== 1, 'the house plays a dropped chair within nine seconds');
    ok(bram.session.status === 'offline', 'the one who dropped is told so');
    bram.line.raise();
    await clock.run(2000);
    const back = ada.session.table!.seats[1];
    ok(!back.away && back.playerId === 'p1' && back.name === 'Bram' && JSON.stringify(back.hand) === cards, 'they come back to the same chair and the same cards');
    ok(bram.session.status === 'live' && bram.session.mySeat === 1 && JSON.stringify(bram.session.table) === JSON.stringify(ada.session.table), 'and see the table as it stands');
  }
  // A closed tab, opened again on another device under the same name; then a chair somebody gave up.
  {
    const { clock, hub, people } = await startStud(3);
    const [ada, bram, cleo] = people as Stud[];
    bram.crash();
    await clock.run(20000);
    const phone: Stud = new Person(hub, { playerId: 'phone', name: 'bram', rank: 0 }, studGame, () => null);
    phone.sit();
    await clock.run(2000);
    ok(phone.session.mySeat === 1 && !ada.session.table!.seats[1].away, 'the same name finds its chair from another device');
    cleo.walk();
    await clock.run(1500);
    ok(ada.session.table!.seats[2].gone, 'leaving on purpose is noticed at once');
    const bones = ada.session.table!.seats[2].chips;
    const esme: Stud = new Person(hub, who(4), studGame, () => null);
    esme.sit();
    await clock.run(1500);
    const s = ada.session.table!.seats[2];
    ok(esme.session.mySeat === 2 && s.name === 'Esme' && s.chips === bones, 'a newcomer takes over a chair given up, Bones and all');
  }
  // The host walks out: no pause. The host vanishes: a short one. Either way they may come back.
  for (const how of ['walk', 'crash'] as const) {
    const { clock, people } = await startStud(3);
    const [ada, bram, cleo] = people as Stud[];
    const hand = JSON.stringify(ada.session.table!.seats.map((s) => s.hand));
    ada[how]();
    await clock.run(how === 'walk' ? 1500 : 11000);
    ok(bram.session.isHost && !cleo.session.isHost, `the next chair keeps the table after the host's ${how}`);
    ok(JSON.stringify(bram.session.table!.seats.map((s) => s.hand)) === hand, 'the hand goes on with the same cards');
    ada.sit();
    await clock.run(3000);
    ok(ada.session.mySeat === 0 && !ada.session.isHost && !bram.session.table!.seats[0].away, 'the old host sits down again as a guest');
  }
  // Alone with bots, the host reloads: the table is opened again as it was.
  {
    const table = createStudTable(who(0));
    const { clock, people } = await room(studGame, table, 1, () => null);
    const ada = people[0] as Stud;
    ada.session.act({ type: 'FILL', n: 2 });
    ada.session.act({ type: 'START' });
    await clock.run(3000);
    const hand = JSON.stringify(ada.session.table!.seats[0].hand);
    ada.crash();
    ada.sit();
    await clock.run(11000);
    ok(ada.session.isHost && ada.session.status === 'live' && JSON.stringify(ada.session.table!.seats[0].hand) === hand, 'a lone host gets the table back after a reload');
  }
  // The heir's own line is dead though it looks open: they must not crown themselves.
  {
    const { clock, people } = await startStud(3);
    const [ada, bram] = people as Stud[];
    bram.line.dead = true;
    let crowned = false;
    for (let i = 0; i < 60; i++) {
      await clock.run(1000);
      crowned ||= bram.session.isHost;
    }
    ok(!crowned, 'nobody takes the table over a dead line');
    bram.line.dead = false;
    await clock.run(12000);
    ok(ada.session.isHost && bram.session.mySeat === 1 && !ada.session.table!.seats[1].away, 'and they are let back in when it wakes');
  }
  // A double click, and the same message twice, draw one card.
  for (let s = 1; s <= 12; s++) {
    const { clock, people } = await room(blackjackGame, createBlackjackTable(who(0)), 2, idle as (t: BjTable, s: number) => BjAction | null, s);
    const [ada, bram] = people as Bj[];
    ada.session.act({ type: 'START' });
    await clock.run(800);
    ada.session.act({ type: 'BET', amount: 10 });
    bram.session.act({ type: 'BET', amount: 10 });
    await clock.run(2500);
    if (ada.session.table!.phase === 'PLAYER' && ada.session.table!.turn === 0) ada.session.act({ type: 'STAND' });
    await clock.run(800);
    const t = ada.session.table!;
    if (t.phase !== 'PLAYER' || t.turn !== 1) continue;
    const m = t.seats[1].moves;
    bram.session.act({ type: 'HIT' });
    bram.session.act({ type: 'HIT' });
    void bram.line.send({ k: 'act', p: 'p1', m, a: { type: 'HIT' } });
    await clock.run(1500);
    ok(ada.session.table!.seats[1].hands[0].cards.length === 3, 'a repeated move counts once');
  }
  // A guest may not run the table.
  {
    const { clock, people } = await room(studGame, createStudTable(who(0)), 2, () => null);
    (people[1] as Stud).session.act({ type: 'START' });
    await clock.run(1500);
    ok(people[0].session.table!.phase === 'STAGING' && !people[1].session.pending, 'only the host opens the table, and a refused guest is not left waiting');
  }
  console.log('net: the promises are kept');
}

// ------------------------------------------------------------------ bots

function studTable(rivalChips: number, rivals: number, step: number, seat0: (t: StudTable) => StudAction | null): boolean {
  const t = createStudTable(who(0), { rivals, rivalChips, stakeStep: step });
  for (let i = 0; i < 50000 && t.phase !== 'OVER'; i++) {
    const m = seat0(t);
    if (m) studGame.act(t, 0, m) || studGame.act(t, 0, { type: 'CALL' }) || studGame.act(t, 0, { type: 'CHECK' });
    else studGame.next(t)!.run(t);
  }
  return t.champion === 0;
}

function shark(name: string) {
  return (t: StudTable): StudAction | null => {
    const s = t.seats[0];
    if ((t.phase === 'BET_1' || t.phase === 'BET_2') && t.turn === 0) {
      const rivals = t.seats.filter((q) => q.inHand && !q.folded && q.seat !== 0);
      const top = [...rivals].sort((a, b) => b.roundBet - a.roundBet)[0];
      const d = decideStudBet({
        actorName: name, chips: s.chips, roundCommitted: s.roundBet, currentBet: t.toMatch, pot: potOf(t), hand: s.hand, evalHand: evaluateHand(s.hand),
        phase: t.phase, standPatOpponents: rivals.filter((q) => q.drew === 0).length, bigDrawOpponents: rivals.filter((q) => (q.drew ?? 0) >= 3).length,
        oppRevealedAce: rivals.some((q) => q.shown.length > 0), aggRevealedAce: Boolean(top?.shown.length), aggDraw: top?.drew ?? 0, raisesThisRound: t.raises, maxRaisesPerRound: 3,
      });
      return d.action === 'BET' ? { type: 'RAISE', by: d.amount } : { type: d.action };
    }
    if (t.phase === 'DRAW' && s.inHand && !s.folded && s.drew === null) {
      const d = decideStudDraw(s.hand, name);
      return { type: 'DRAW', discard: d.discardIndices, reveal: d.revealedCardIndices.length > 0 };
    }
    return t.phase === 'SHOWDOWN' && !s.ready ? { type: 'NEXT' } : null;
  };
}

function bots(runs: number) {
  const pct = (n: number) => `${Math.round((100 * n) / runs)}%`;
  const wins = (f: () => boolean) => { let n = 0; for (let i = 0; i < runs; i++) if (f()) n++; return n; };
  for (const name of ['The Dealer', 'The Zealot', 'The Hoarder']) {
    console.log(`bots: ${name} in the first chair clears four-handed stud ${pct(wins(() => studTable(100, 3, 0, shark(name))))}, heads-up ${pct(wins(() => studTable(100, 1, 0, shark(name))))}`);
  }
  const caller = (t: StudTable): StudAction | null => ((t.phase === 'BET_1' || t.phase === 'BET_2') && t.turn === 0 ? { type: 'CALL' } : shark(STAND_IN)(t));
  const standIn = wins(() => studTable(100, 1, 0, caller));
  console.log(`bots: somebody who only ever calls beats the stand-in heads-up ${pct(standIn)}`);
  ok(standIn < runs * 0.5, 'the stand-in beats somebody who only ever calls');
  for (const [i, table] of TABLES.entries()) {
    const stud = wins(() => studTable(table.rivalChips, 3, table.stakeStep, shark(STAND_IN)));
    const bj = [0, 1, 2].map((n) => {
      let rounds = 0;
      const won = wins(() => {
        const t = createBlackjackTable(who(0), { picks: [2, 1].slice(0, n), rivalChips: table.rivalChips, stakeStep: table.stakeStep });
        for (let k = 0; k < 9999 && t.phase !== 'OVER'; k++) {
          const m = bjMove(t, 0);
          if (m) blackjackGame.act(t, 0, m);
          else blackjackGame.next(t)!.run(t);
        }
        rounds += t.round;
        return t.champion === 0;
      });
      return `${pct(won)} (${(rounds / runs).toFixed(0)} hands)`;
    });
    console.log(`table ${i + 1} ${table.name}: stud v3 ${pct(stud)}; blackjack v0 ${bj[0]}, v1 ${bj[1]}, v2 ${bj[2]}`);
  }
}

/** The climb: what is earned, what is lost, and what an old or broken save turns into. */
function standing() {
  let p = freshProgress();
  ok(feltsOf(0).length === 1 && backsOf(0).length === 1, 'a stray has one felt and one back');
  for (let i = 0; i < TABLES.length; i++) {
    ok(p.rung.stud === i, `table ${i + 1} comes after ${i} cleared`);
    p = clearTable(fellRivals(p, 3), 'stud', p.rung.stud);
  }
  const all = TABLES.reduce((n, t) => n + t.prize + 3 * MARKS_PER_RIVAL, 0);
  ok(p.marks === all && p.best.stud === TABLES.length && p.felled === 3 * TABLES.length, `one clean climb pays ${all}`);
  ok(p.rung.stud === TABLES.length - 1, 'the last table stays open');
  ok(p.rung.blackjack === 0 && p.cleared.blackjack === 0, 'the two games climb apart');
  const lost = loseTable(p, 'stud');
  ok(lost.rung.stud === 0 && lost.streak.stud === 0 && lost.marks === p.marks && lost.best.stud === p.best.stud, 'losing keeps marks and the best run');
  RANKS.forEach((r, i) => {
    ok(rankIndex(r.marks) === i && (i === 0 || rankIndex(r.marks - 1) === i - 1), `${r.name} begins at ${r.marks}`);
    ok(i === 0 || r.felt || r.back, `${r.name} brings something`);
  });
  ok(nextRank(1e6) === null, 'nothing above the last rank');
  const store: Record<string, string> = {};
  (globalThis as any).localStorage = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
  ok(loadProgress().marks === 0, 'no save is a fresh start');
  saveProgress(p);
  ok(JSON.stringify(loadProgress()) === JSON.stringify(p), 'a save comes back whole');
  for (const bad of ['{', '7', '[]', '{"marks":"x","rung":null,"felt":"gilt","back":"nope"}', '{"marks":-5}']) {
    store.parlor_progress_v1 = bad;
    const q = loadProgress();
    ok(q.marks === 0 && q.rung.stud === 0 && q.felt === 'crimson' && q.back === 'blood', `a broken save is a fresh start: ${bad}`);
  }
  console.log(`standing: a clean climb pays ${all} marks, the last rank asks ${RANKS[RANKS.length - 1].marks}`);
}

const what = process.argv[2] ?? 'all';
const runs = Number(process.argv[3]) || 0;
if (what === 'rules' || what === 'all') rules(runs || 300);
if (what === 'standing' || what === 'all') standing();
if (what === 'net' || what === 'all') await promises();
if (what === 'net' || what === 'all') await net(runs || 60, Number(process.argv[4]) || 0);
if (what === 'bots' || what === 'all') bots(runs || 300);
console.log(failures ? `check-parlor: ${failures} FAILED` : 'check-parlor: all good');
process.exit(failures ? 1 : 0);
