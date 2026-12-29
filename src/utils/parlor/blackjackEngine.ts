/**
 * Blackjack for one to three against the Dealer.
 *
 * Pure rules on a plain table object, the same shape as Bone Stud's: one real copy (the host's, or the
 * solo player's), changed only through `blackjackGame`. A solo table is a knockout: nobody buys back in,
 * the lowest wager climbs, and the last one holding Bones clears it. An online table is open play.
 */
import { buildOccultDeck, shuffle } from './parlorDeck';
import type { PokerCard } from './parlorDeck';
import { isHousePlayed, isPresent, joinTable, leaveTable, say } from './parlorTable';
import type { HouseStep, ParlorGame, ParlorSeat, ParlorTable, Who } from './parlorTable';

export type BjCard = PokerCard;

export interface BjHand {
  cards: BjCard[];
  wager: number;
  done: boolean;
  split: boolean;
  doubled: boolean;
  aceSplit: boolean;
  surrendered?: boolean;
  result?: string;
  net?: number;
}

export interface BjSeat extends ParlorSeat {
  bet: number;
  locked: boolean;
  hands: BjHand[];
  active: number;
  ready: boolean;
  lastNet: number;
}

export type BjPhase = 'STAGING' | 'BETTING' | 'PLAYER' | 'DEALER' | 'RESULT' | 'OVER';

export interface BjTable extends ParlorTable {
  phase: BjPhase;
  seats: BjSeat[];
  dealer: BjCard[];
  shoe: BjCard[];
  turn: number;
  round: number;
  /** Everybody here plays until they are broke. */
  knockout: boolean;
  /** Which of BOT_ROSTER sit down, in order. */
  picks: number[];
  /** What the Dealer has left to lose, at a knockout with no rivals; null otherwise. */
  purse: number | null;
  minBet: number;
  stakeStep: number;
  rivalChips: number;
  champion: number | null;
  /** Rivals who went broke while the solo player still sat. */
  felled: number;
}

export type BjAction =
  | { type: 'FILL'; n: number }
  | { type: 'START' }
  | { type: 'DEAL_NOW' }
  | { type: 'BET'; amount: number }
  | { type: 'HIT' }
  | { type: 'STAND' }
  | { type: 'DOUBLE' }
  | { type: 'SPLIT' }
  | { type: 'SURRENDER' }
  | { type: 'READY' }
  | { type: 'REBUY' };

export const START_CHIPS = 100;
export const MAX_HANDS = 4;
export const SEAT_COUNT = 3;
export const MAX_BOTS = 2;
/** The lowest wager at a knockout table, one step up every few hands. */
export const MIN_BETS = [5, 10, 15, 25, 40, 60, 100];
export const HANDS_PER_STAKE = 4;
/** Online, the next hand opens this long after the last one even if somebody is not ready. */
export const NEXT_HAND_MS = 20000;

export const BOT_ROSTER = [
  {
    name: 'The Hoarder',
    title: 'Miser',
    style: 'cautious',
    blurb: 'Small bets, tight stands, and gives up early when pressed.',
  },
  {
    name: 'The Zealot',
    title: 'Maniac',
    style: 'reckless',
    blurb: 'Heavy bets, fearless doubles, wild splits and stubborn hits.',
  },
  {
    name: 'The Warden',
    title: 'Tactician',
    style: 'basic',
    blurb: 'Measured stakes, and plays every hand by the book.',
  },
] as const;

/** Past the end of the list the stakes go on doubling, so every match ends. */
export const minBetFor = (round: number, step = 0): number => {
  const i = Math.floor((Math.max(1, round) - 1) / HANDS_PER_STAKE) + step;
  const last = MIN_BETS.length - 1;
  return i <= last ? MIN_BETS[i] : MIN_BETS[last] * 2 ** (i - last);
};

/** The least this chair may wager now. Somebody with less than the table's lowest may always go all in. */
export const leastBet = (t: BjTable, s: BjSeat): number => Math.min(s.chips, t.minBet);

export function botTitle(name: string): string | undefined {
  return BOT_ROSTER.find((b) => b.name === name)?.title;
}

/** An absent person's chair is played by the book: 'basic'. */
function botStyle(name: string): string {
  return BOT_ROSTER.find((b) => b.name === name)?.style || 'basic';
}

export function cardValue(rank: number): number {
  if (rank === 14) return 11;
  if (rank >= 11) return 10;
  return rank;
}

export function canSplitHand(s?: BjSeat, h?: BjHand): boolean {
  if (!s || !h || h.done || h.cards.length !== 2) return false;
  if (s.hands.length >= MAX_HANDS || s.chips < h.wager) return false;
  return cardValue(h.cards[0].rank) === cardValue(h.cards[1].rank);
}

export function canDoubleHand(s?: BjSeat, h?: BjHand): boolean {
  return Boolean(s && h && !h.done && h.cards.length === 2 && s.chips >= h.wager);
}

export function canSurrenderHand(s?: BjSeat, h?: BjHand): boolean {
  if (!s || !h || h.done || h.split || h.cards.length !== 2) return false;
  return s.hands.length === 1;
}

export function handTotal(cards: BjCard[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += cardValue(c.rank);
    if (c.rank === 14) aces++;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { total, soft: aces > 0 };
}

export function cardName(c: BjCard): string {
  const r = c.rank === 11 ? 'J' : c.rank === 12 ? 'Q' : c.rank === 13 ? 'K' : c.rank === 14 ? 'A' : String(c.rank);
  const s = c.suit.charAt(0) + c.suit.slice(1).toLowerCase();
  return r + ' of ' + s;
}

export function fmtNet(n: number): string {
  return n > 0 ? '+' + n : n < 0 ? String(n) : 'even';
}

const tableCards = (t: BjTable): BjCard[] => [...t.dealer, ...t.seats.flatMap((s) => s.hands.flatMap((h) => h.cards))];

/** Two decks without the Fool, less whatever lies on the table. */
function reshuffle(t: BjTable) {
  const cards = [...buildOccultDeck(), ...buildOccultDeck()].filter((c) => c.suit !== 'FOOL');
  for (const used of tableCards(t)) {
    const i = cards.findIndex((c) => c.id === used.id);
    if (i >= 0) cards.splice(i, 1);
  }
  t.shoe = shuffle(cards);
}

function drawCard(t: BjTable): BjCard {
  if (t.shoe.length < 1) reshuffle(t);
  return t.shoe.pop() as BjCard;
}

function emptySeat(seat: number): BjSeat {
  return {
    seat, kind: 'EMPTY', name: '', away: false, gone: false, moves: 0, chips: 0, out: false,
    bet: 0, locked: false, hands: [], active: 0, ready: false, lastNet: 0,
  };
}

function sitDown(t: BjTable, seat: number, who: Who) {
  t.seats[seat] = { ...emptySeat(seat), kind: 'HUMAN', name: who.name, playerId: who.playerId, rank: who.rank, chips: START_CHIPS };
  say(t, who.name + ' takes a seat.');
}

export function createBlackjackTable(host: Who, solo?: { picks: number[]; rivalChips: number; stakeStep: number }): BjTable {
  const t: BjTable = {
    hostId: host.playerId, solo: Boolean(solo), phase: 'STAGING', fill: solo?.picks.length ?? 0,
    seats: Array.from({ length: SEAT_COUNT }, (_, i) => emptySeat(i)),
    log: [], dealer: [], shoe: [], turn: -1, round: 0, knockout: Boolean(solo), picks: solo?.picks ?? [2, 1],
    purse: solo && !solo.picks.length ? solo.rivalChips : null,
    minBet: 1, stakeStep: solo?.stakeStep ?? 0, rivalChips: solo?.rivalChips ?? START_CHIPS, champion: null, felled: 0,
  };
  sitDown(t, 0, host);
  if (solo) openTable(t);
  return t;
}

/** Bots that will really sit: never more than there are chairs. */
export const fillingBots = (t: BjTable): number =>
  Math.min(t.fill, MAX_BOTS, t.seats.filter((s) => s.kind === 'EMPTY').length);

function openTable(t: BjTable) {
  const chairs = t.seats.filter((s) => s.kind === 'EMPTY').slice(0, fillingBots(t));
  chairs.forEach((s, i) => {
    const b = BOT_ROSTER[(t.picks[i] ?? i) % BOT_ROSTER.length];
    t.seats[s.seat] = { ...emptySeat(s.seat), kind: 'BOT', name: b.name, chips: t.rivalChips };
  });
  openBetting(t);
}

function openBetting(t: BjTable) {
  t.phase = 'BETTING';
  t.dealer = [];
  t.turn = -1;
  const was = t.minBet;
  t.minBet = t.knockout ? minBetFor(t.round + 1, t.stakeStep) : 1;
  for (const s of t.seats) {
    Object.assign(s, { hands: [], active: 0, bet: 0, locked: false, lastNet: 0, ready: false } satisfies Partial<BjSeat>);
    if (!t.knockout && isHousePlayed(s) && s.chips < 1) {
      s.chips = START_CHIPS;
      say(t, s.name + ' buys back in.');
    }
  }
  say(t, t.knockout && t.minBet !== was ? (t.round ? 'The lowest wager is now ' : 'The lowest wager is ') + t.minBet + '.' : 'Place your wagers.');
}

export function awaitingBets(t: BjTable): BjSeat[] {
  return t.seats.filter((s) => s.kind !== 'EMPTY' && !s.locked && s.chips >= 1);
}

export function allLocked(t: BjTable): boolean {
  return awaitingBets(t).length === 0 && t.seats.some((s) => s.locked);
}

function lockBet(t: BjTable, seat: number, amount: number): boolean {
  const s = t.seats[seat];
  const a = Math.floor(Number(amount));
  if (t.phase !== 'BETTING' || s.kind === 'EMPTY' || s.locked || s.chips < 1 || !(a >= leastBet(t, s)) || a > s.chips) return false;
  s.chips -= a;
  s.bet = a;
  s.locked = true;
  say(t, s.name + ' wagers ' + a + '.');
  return true;
}

function newHand(cards: BjCard[], wager: number, split = false, aceSplit = false): BjHand {
  return { cards, wager, done: aceSplit, split, doubled: false, aceSplit };
}

function nextOpen(t: BjTable): boolean {
  for (let si = Math.max(0, t.turn); si < t.seats.length; si++) {
    const s = t.seats[si];
    for (let hi = si === t.turn ? s.active : 0; hi < s.hands.length; hi++) {
      const h = s.hands[hi];
      if (!h.done && (h.surrendered || handTotal(h.cards).total >= 21)) h.done = true;
      if (!h.done) {
        t.turn = si;
        s.active = hi;
        return true;
      }
    }
  }
  return false;
}

function finishTurn(t: BjTable) {
  if (!nextOpen(t)) endPlayers(t);
}

const isNatural = (h: BjHand): boolean => !h.split && h.cards.length === 2 && handTotal(h.cards).total === 21;

function endPlayers(t: BjTable) {
  const live = t.seats.flatMap((s) => s.hands).filter((h) => !h.surrendered && handTotal(h.cards).total <= 21);
  // Nothing the Dealer draws can matter once all are bust, gone or holding a natural (the Dealer's own was checked on the deal).
  if (live.every(isNatural)) return settleAll(t);
  t.phase = 'DEALER';
  t.turn = -1;
  say(t, 'The Dealer turns over the hole card.');
}

function settleAll(t: BjTable) {
  const d = handTotal(t.dealer).total;
  const dealerNatural = t.dealer.length === 2 && d === 21;
  for (const s of t.seats) {
    if (!s.hands.length) continue;
    let payouts = 0;
    let wagers = 0;
    for (const h of s.hands) {
      const p = handTotal(h.cards).total;
      const natural = isNatural(h);
      let payout = 0;
      if (h.surrendered) {
        payout = Math.ceil(h.wager / 2);
        h.result = 'Surrender';
      } else if (p > 21) {
        h.result = 'Bust';
      } else if (natural && !dealerNatural) {
        payout = h.wager + Math.ceil(h.wager * 1.5);
        h.result = 'Blackjack';
      } else if (dealerNatural && !natural) {
        h.result = 'Lose';
      } else if (d > 21 || p > d) {
        payout = h.wager * 2;
        h.result = 'Win';
      } else if (p === d) {
        payout = h.wager;
        h.result = 'Push';
      } else {
        h.result = 'Lose';
      }
      h.net = payout - h.wager;
      h.done = true;
      payouts += payout;
      wagers += h.wager;
    }
    s.chips += payouts;
    s.lastNet = payouts - wagers;
    say(t, s.name + ': ' + s.hands.map((h) => h.result).join(' / ') + ' (' + fmtNet(s.lastNet) + ').');
  }
  t.phase = 'RESULT';
  t.turn = -1;
  for (const s of t.seats) s.ready = false;
  if (t.knockout) checkKnockout(t);
}

function checkKnockout(t: BjTable) {
  const you = t.seats[0];
  const playerIn = !you.out;
  if (t.purse !== null) t.purse = Math.max(0, t.purse - you.lastNet);
  for (const s of t.seats) {
    if (s.kind === 'EMPTY' || s.out || s.chips > 0) continue;
    s.out = true;
    say(t, s.name + ' is out of Bones.');
    if (playerIn && s.kind === 'BOT') t.felled += 1;
  }
  const rivalsLeft = t.seats.some((s) => s.kind === 'BOT' && !s.out);
  if (you.out) {
    t.phase = 'OVER';
    t.champion = null;
  } else if (t.purse !== null ? t.purse <= 0 : !rivalsLeft) {
    t.phase = 'OVER';
    t.champion = 0;
    say(t, t.purse !== null ? 'The Dealer has nothing left to pay with.' : you.name + ' clears the table with ' + you.chips + ' Bones.');
  }
}

function dealRound(t: BjTable): boolean {
  const playing = t.seats.filter((s) => s.locked);
  if (t.phase !== 'BETTING' || !playing.length) return false;
  for (const s of t.seats) {
    s.hands = [];
    s.active = 0;
  }
  t.dealer = [];
  if (t.shoe.length < 30) reshuffle(t);
  for (const s of playing) s.hands = [newHand([drawCard(t)], s.bet)];
  t.dealer.push(drawCard(t));
  for (const s of playing) s.hands[0].cards.push(drawCard(t));
  t.dealer.push(drawCard(t));
  t.round += 1;
  t.phase = 'PLAYER';
  t.turn = 0;
  say(t, 'The Dealer shows ' + cardName(t.dealer[0]) + '.');
  if (handTotal(t.dealer).total === 21) settleAll(t);
  else finishTurn(t);
  return true;
}

function dealerStep(t: BjTable) {
  if (handTotal(t.dealer).total >= 17) return settleAll(t);
  const c = drawCard(t);
  t.dealer.push(c);
  say(t, 'The Dealer draws ' + cardName(c) + '.');
}

function play(t: BjTable, seat: number, a: BjAction): boolean {
  const s = t.seats[seat];
  const h = s?.hands[s.active];
  if (t.phase !== 'PLAYER' || t.turn !== seat || !h || h.done) return false;
  switch (a.type) {
    case 'HIT': {
      const c = drawCard(t);
      h.cards.push(c);
      say(t, s.name + ' draws ' + cardName(c) + '.');
      h.done = handTotal(h.cards).total >= 21;
      if (h.done) finishTurn(t);
      return true;
    }
    case 'STAND':
      h.done = true;
      say(t, s.name + ' stands on ' + handTotal(h.cards).total + '.');
      finishTurn(t);
      return true;
    case 'DOUBLE': {
      if (!canDoubleHand(s, h)) return false;
      s.chips -= h.wager;
      h.wager *= 2;
      h.doubled = true;
      const c = drawCard(t);
      h.cards.push(c);
      h.done = true;
      say(t, s.name + ' doubles down and draws ' + cardName(c) + '.');
      finishTurn(t);
      return true;
    }
    case 'SPLIT': {
      if (!canSplitHand(s, h)) return false;
      const [c1, c2] = h.cards;
      const aces = c1.rank === 14;
      s.chips -= h.wager;
      s.hands.splice(s.active, 1, newHand([c1, drawCard(t)], h.wager, true, aces), newHand([c2, drawCard(t)], h.wager, true, aces));
      say(t, s.name + ' splits ' + cardName(c1) + ' and ' + cardName(c2) + '.');
      finishTurn(t);
      return true;
    }
    case 'SURRENDER':
      if (!canSurrenderHand(s, h)) return false;
      h.surrendered = true;
      h.done = true;
      say(t, s.name + ' surrenders (' + Math.ceil(h.wager / 2) + ' returned).');
      finishTurn(t);
      return true;
    default:
      return false;
  }
}

export function botBet(s: BjSeat): number {
  const style = botStyle(s.name);
  if (style === 'cautious') {
    if (s.chips < 60) return Math.min(s.chips, 5);
    const raw = Math.round((s.chips * 0.06) / 5) * 5;
    return Math.max(1, Math.min(s.chips, Math.min(10, Math.max(5, raw))));
  }
  if (style === 'reckless') {
    const pct = s.chips >= 120 ? 0.3 : 0.24;
    const raw = Math.round((s.chips * pct) / 5) * 5;
    return Math.max(1, Math.min(s.chips, Math.min(45, Math.max(15, raw))));
  }
  const raw = Math.round((s.chips * 0.12) / 5) * 5;
  return Math.max(1, Math.min(s.chips, Math.min(25, Math.max(10, raw))));
}

export function botDecide(t: BjTable, seat: number, rng: () => number = Math.random): BjAction {
  const s = t.seats[seat];
  const h = s.hands[s.active];
  const style = botStyle(s.name);
  const tot = handTotal(h.cards);
  const first = t.dealer[0];
  const up = first ? cardValue(first.rank) : 10; // 2..11 (11 = Ace)
  const canDbl = h.cards.length === 2 && s.chips >= h.wager;
  const canSpl = canSplitHand(s, h);
  const canSurr = canSurrenderHand(s, h);
  const pairVal = canSpl ? cardValue(h.cards[0].rank) : 0;

  if (style === 'cautious') {
    if (canSpl && pairVal === 11) return { type: 'SPLIT' };
    if (canSurr && !tot.soft && ((tot.total === 16 && up >= 9) || (tot.total === 15 && up >= 10))) {
      return { type: 'SURRENDER' };
    }
    if (canDbl && !tot.soft && tot.total === 11 && up >= 4 && up <= 6) return { type: 'DOUBLE' };
    if (tot.soft) {
      if (tot.total >= 18) return { type: 'STAND' };
      return { type: 'HIT' };
    }
    if (tot.total >= 17) return { type: 'STAND' };
    if (tot.total >= 12 && up <= 6) return { type: 'STAND' };
    if (tot.total >= 15 && s.chips < 65 && up <= 8) return { type: 'STAND' };
    return { type: 'HIT' };
  }

  if (style === 'reckless') {
    if (canSpl) {
      if ([11, 9, 8, 7, 6].includes(pairVal)) return { type: 'SPLIT' };
      if (pairVal === 10 && up >= 5 && up <= 6) return { type: 'SPLIT' };
    }
    if (canDbl) {
      if (!tot.soft && tot.total >= 9 && tot.total <= 11) return { type: 'DOUBLE' };
      if (tot.soft && tot.total >= 16 && tot.total <= 18 && up <= 7) return { type: 'DOUBLE' };
    }
    if (tot.soft) {
      if (tot.total <= 17) return { type: 'HIT' };
      if (tot.total === 18 && up >= 7) return { type: 'HIT' };
      return { type: 'STAND' };
    }
    if (tot.total >= 17) return { type: 'STAND' };
    if (tot.total >= 12 && up <= 6) {
      return rng() < 0.45 ? { type: 'HIT' } : { type: 'STAND' };
    }
    return { type: 'HIT' };
  }

  // 'basic' -> The Warden: full S17 Basic Strategy
  if (canSpl) {
    if (pairVal === 11 || pairVal === 8) return { type: 'SPLIT' };
    if (pairVal === 9 && up !== 7 && up <= 9) return { type: 'SPLIT' };
    if (pairVal === 7 && up <= 7) return { type: 'SPLIT' };
    if (pairVal === 6 && up <= 6) return { type: 'SPLIT' };
    if (pairVal === 4 && (up === 5 || up === 6)) return { type: 'SPLIT' };
    if ((pairVal === 2 || pairVal === 3) && up <= 7) return { type: 'SPLIT' };
  }
  if (canSurr && !tot.soft) {
    if (tot.total === 16 && up >= 9) return { type: 'SURRENDER' };
    if (tot.total === 15 && up === 10) return { type: 'SURRENDER' };
  }
  if (tot.soft) {
    if (tot.total >= 19) return { type: 'STAND' };
    if (tot.total === 18) {
      if (canDbl && up >= 3 && up <= 6) return { type: 'DOUBLE' };
      if (up <= 8) return { type: 'STAND' };
      return { type: 'HIT' };
    }
    if (canDbl && ((tot.total === 17 && up >= 3 && up <= 6) || ((tot.total === 15 || tot.total === 16) && up >= 4 && up <= 6) || ((tot.total === 13 || tot.total === 14) && (up === 5 || up === 6)))) {
      return { type: 'DOUBLE' };
    }
    return { type: 'HIT' };
  }
  if (tot.total >= 17) return { type: 'STAND' };
  if (tot.total >= 13 && up <= 6) return { type: 'STAND' };
  if (tot.total === 12 && up >= 4 && up <= 6) return { type: 'STAND' };
  if (canDbl && (tot.total === 11 || (tot.total === 10 && up <= 9) || (tot.total === 9 && up >= 3 && up <= 6))) {
    return { type: 'DOUBLE' };
  }
  return { type: 'HIT' };
}

function act(t: BjTable, seat: number, a: BjAction): boolean {
  const s = t.seats[seat];
  if (!s || s.kind !== 'HUMAN') return false;
  const isHost = s.playerId === t.hostId;
  switch (a.type) {
    case 'FILL':
      if (t.phase !== 'STAGING' || !isHost) return false;
      t.fill = Math.max(0, Math.min(MAX_BOTS, Math.floor(Number(a.n)) || 0));
      return true;
    case 'START':
      if (t.phase !== 'STAGING' || !isHost) return false;
      openTable(t);
      return true;
    case 'DEAL_NOW':
      return isHost && dealRound(t);
    case 'BET':
      return lockBet(t, seat, a.amount);
    case 'READY':
      if (t.phase !== 'RESULT') return false;
      s.ready = true;
      return true;
    case 'REBUY':
      if (t.knockout || s.chips >= 1 || s.locked || (t.phase !== 'BETTING' && t.phase !== 'RESULT')) return false;
      s.chips = START_CHIPS;
      s.ready = true;
      say(t, s.name + ' buys back in.');
      return true;
    default:
      return play(t, seat, a);
  }
}

function next(t: BjTable): HouseStep<BjTable> | null {
  if (t.phase === 'BETTING') {
    const s = t.seats.find((q) => isHousePlayed(q) && !q.locked && q.chips >= 1);
    if (s) {
      return {
        key: `bet:${t.round}:${s.seat}`,
        ms: 550,
        run: (x) => {
          const q = x.seats[s.seat];
          lockBet(x, q.seat, Math.min(q.chips, Math.max(leastBet(x, q), botBet(q))));
        },
      };
    }
    return allLocked(t) ? { key: `deal:${t.round}`, ms: 650, run: (x) => allLocked(x) && dealRound(x) } : null;
  }
  if (t.phase === 'PLAYER') {
    const s = t.seats[t.turn];
    if (!s || !isHousePlayed(s)) return null;
    const cards = s.hands.reduce((n, h) => n + h.cards.length, 0);
    return {
      key: `play:${t.round}:${s.seat}:${s.active}:${cards}`,
      ms: 900,
      run: (x) => {
        if (!play(x, x.turn, botDecide(x, x.turn))) play(x, x.turn, { type: 'STAND' });
      },
    };
  }
  if (t.phase === 'DEALER') return { key: `dealer:${t.round}:${t.dealer.length}`, ms: 750, run: dealerStep };
  if (t.phase === 'RESULT') {
    const waiting = t.seats.some((s) => isPresent(s) && !s.ready && s.chips >= 1);
    if (!waiting) return { key: `open:${t.round}`, ms: t.solo ? 200 : 900, run: openBetting };
    return t.solo ? null : { key: `wait:${t.round}`, ms: NEXT_HAND_MS, run: openBetting };
  }
  return null;
}

/** What a player may see: the Dealer's second card stays hidden until it is turned. */
export const holeHidden = (t: BjTable): boolean => t.phase === 'PLAYER';

export const blackjackGame: ParlorGame<BjTable, BjAction> = {
  id: 'blackjack',
  join: (t, who) => joinTable(t, who, sitDown),
  leave: (t, playerId, onPurpose) => {
    leaveTable(t, playerId, onPurpose, (s) => (t.seats[s.seat] = emptySeat(s.seat)));
  },
  act,
  next,
  // The next host shuffles a fresh shoe without the cards already out.
  pack: (t) => ({ ...t, shoe: [] }),
};
