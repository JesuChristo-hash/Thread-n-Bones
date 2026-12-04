export interface BjCard {
  id: string;
  suit: string;
  rank: number;
}

export interface BjHand {
  cards: BjCard[];
  wager: number;
  done: boolean;
  split: boolean;
  doubled: boolean;
  aceSplit: boolean;
  result?: string;
  net?: number;
}

export type SeatKind = 'EMPTY' | 'HUMAN' | 'BOT';

export interface BjSeat {
  seat: number;
  kind: SeatKind;
  name: string;
  clientId?: string;
  chips: number;
  bet: number;
  locked: boolean;
  hands: BjHand[];
  active: number;
  ready: boolean;
  lastNet: number;
}

export type BjPhase = 'BETTING' | 'PLAYER' | 'DEALER' | 'RESULT';

export interface BjTable {
  phase: BjPhase;
  seats: BjSeat[];
  dealer: (BjCard | null)[];
  turn: number;
  round: number;
  log: string[];
}

export type BjAction =
  | { type: 'BET'; amount: number }
  | { type: 'HIT' }
  | { type: 'STAND' }
  | { type: 'DOUBLE' }
  | { type: 'SPLIT' }
  | { type: 'READY' }
  | { type: 'REBUY' };

export type BjConfig =
  | { kind: 'SOLO'; bots: 0 | 1 | 2 }
  | { kind: 'ONLINE'; role: 'HOST' | 'JOIN'; room: string; name: string; bots?: 0 | 1 | 2 };

export interface Shoe {
  cards: BjCard[];
  make: () => BjCard[];
}

export const START_CHIPS = 100;
export const MAX_HANDS = 4;
export const SEAT_COUNT = 3;

export const BOT_ROSTER = [
  { name: 'The Hoarder', title: 'Miser', style: 'cautious' },
  { name: 'The Zealot', title: 'Maniac', style: 'reckless' },
  { name: 'The Warden', title: 'Tactician', style: 'basic' },
];

export function botTitle(name: string): string | undefined {
  return BOT_ROSTER.find((b) => b.name === name)?.title;
}

function botStyle(name: string): string {
  return BOT_ROSTER.find((b) => b.name === name)?.style || 'basic';
}

export function cardValue(rank: number): number {
  if (rank === 14) return 11;
  if (rank >= 11) return 10;
  return rank;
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

function reshuffle(shoe: Shoe) {
  const cards = [...shoe.make(), ...shoe.make()].filter((c) => c.rank <= 14);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  shoe.cards = cards;
}

export function makeShoe(make: () => BjCard[]): Shoe {
  const shoe: Shoe = { cards: [], make };
  reshuffle(shoe);
  return shoe;
}

export function drawCard(shoe: Shoe): BjCard {
  if (shoe.cards.length < 8) reshuffle(shoe);
  return shoe.cards.pop() as BjCard;
}

function pushLog(t: BjTable, line: string) {
  t.log = [line, ...t.log].slice(0, 30);
}

export function dealerCards(t: BjTable): BjCard[] {
  return t.dealer.filter((c): c is BjCard => !!c);
}

export function createTable(): BjTable {
  const seats: BjSeat[] = [];
  for (let i = 0; i < SEAT_COUNT; i++) {
    seats.push({ seat: i, kind: 'EMPTY', name: '', chips: 0, bet: 0, locked: false, hands: [], active: 0, ready: true, lastNet: 0 });
  }
  return { phase: 'BETTING', seats, dealer: [], turn: -1, round: 0, log: ['The Dealer shuffles two decks.'] };
}

export function seatHuman(t: BjTable, seat: number, name: string, clientId: string, chips = START_CHIPS) {
  Object.assign(t.seats[seat], {
    kind: 'HUMAN',
    name,
    clientId,
    chips,
    bet: 0,
    locked: false,
    hands: [],
    active: 0,
    ready: true,
    lastNet: 0,
  });
  pushLog(t, name + ' takes a seat.');
}

export function seatBot(t: BjTable, seat: number, botIdx: number) {
  const b = BOT_ROSTER[botIdx % BOT_ROSTER.length];
  Object.assign(t.seats[seat], {
    kind: 'BOT',
    name: b.name,
    clientId: undefined,
    chips: START_CHIPS,
    bet: 0,
    locked: false,
    hands: [],
    active: 0,
    ready: true,
    lastNet: 0,
  });
}

export function seatLeft(t: BjTable, seat: number) {
  const s = t.seats[seat];
  if (!s || s.kind === 'EMPTY') return;
  pushLog(t, s.name + ' leaves the table.');
  s.kind = 'EMPTY';
  s.clientId = undefined;
  s.ready = true;
  if (t.phase === 'BETTING') {
    s.locked = false;
    s.bet = 0;
  }
  for (const h of s.hands) h.done = true;
  if (t.phase === 'PLAYER' && t.turn === seat) finishTurn(t);
}

export function openBetting(t: BjTable) {
  t.phase = 'BETTING';
  t.dealer = [];
  t.turn = -1;
  for (const s of t.seats) {
    s.hands = [];
    s.active = 0;
    s.bet = 0;
    s.locked = false;
    s.lastNet = 0;
    s.ready = s.kind === 'EMPTY';
    if (s.kind === 'BOT' && s.chips < 1) {
      s.chips = START_CHIPS;
      pushLog(t, s.name + ' buys back in.');
    }
    if (s.kind === 'EMPTY') {
      s.chips = 0;
      s.name = '';
    }
  }
  pushLog(t, 'Place your wagers.');
}

export function awaitingBets(t: BjTable): BjSeat[] {
  return t.seats.filter((s) => s.kind !== 'EMPTY' && !s.locked && s.chips >= 1);
}

export function allLocked(t: BjTable): boolean {
  return awaitingBets(t).length === 0 && t.seats.some((s) => s.kind !== 'EMPTY' && s.locked);
}

export function lockBet(t: BjTable, seat: number, amount: number): boolean {
  const s = t.seats[seat];
  const a = Math.floor(amount);
  if (!s || t.phase !== 'BETTING' || s.kind === 'EMPTY' || s.locked || a < 1 || a > s.chips) return false;
  s.chips -= a;
  s.bet = a;
  s.locked = true;
  pushLog(t, s.name + ' wagers ' + a + '.');
  return true;
}

function newHand(cards: BjCard[], wager: number, split = false, aceSplit = false): BjHand {
  return { cards, wager, done: aceSplit, split, doubled: false, aceSplit };
}

function nextOpen(t: BjTable): boolean {
  for (let si = Math.max(0, t.turn); si < t.seats.length; si++) {
    const s = t.seats[si];
    const start = si === t.turn ? s.active : 0;
    for (let hi = start; hi < s.hands.length; hi++) {
      const h = s.hands[hi];
      if (s.kind === 'EMPTY') h.done = true;
      if (!h.done && handTotal(h.cards).total >= 21) h.done = true;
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

function endPlayers(t: BjTable) {
  const hands = t.seats.flatMap((s) => s.hands);
  if (hands.length > 0 && hands.every((h) => handTotal(h.cards).total > 21)) {
    settleAll(t);
    return;
  }
  t.phase = 'DEALER';
  t.turn = -1;
  pushLog(t, 'The Dealer turns over the hole card.');
}

function settleAll(t: BjTable) {
  const dc = dealerCards(t);
  const d = handTotal(dc).total;
  const dBJ = dc.length === 2 && d === 21;
  for (const s of t.seats) {
    if (!s.hands.length) continue;
    let payoutTotal = 0;
    let wagerTotal = 0;
    for (const h of s.hands) {
      const p = handTotal(h.cards).total;
      const pBJ = !h.split && h.cards.length === 2 && p === 21;
      let payout = 0;
      let result = '';
      if (p > 21) result = 'Bust';
      else if (pBJ && !dBJ) {
        payout = h.wager + Math.floor(h.wager * 1.5);
        result = 'Blackjack';
      } else if (dBJ && !pBJ) result = 'Lose';
      else if (pBJ && dBJ) {
        payout = h.wager;
        result = 'Push';
      } else if (d > 21 || p > d) {
        payout = h.wager * 2;
        result = 'Win';
      } else if (p === d) {
        payout = h.wager;
        result = 'Push';
      } else result = 'Lose';
      h.result = result;
      h.net = payout - h.wager;
      h.done = true;
      payoutTotal += payout;
      wagerTotal += h.wager;
    }
    s.chips += payoutTotal;
    s.lastNet = payoutTotal - wagerTotal;
    pushLog(t, s.name + ': ' + s.hands.map((h) => h.result).join(' / ') + ' (' + fmtNet(s.lastNet) + ').');
  }
  t.phase = 'RESULT';
  t.turn = -1;
  for (const s of t.seats) s.ready = s.kind === 'EMPTY';
}

export function dealRound(t: BjTable, shoe: Shoe): boolean {
  if (t.phase !== 'BETTING') return false;
  const playing = t.seats.filter((s) => s.kind !== 'EMPTY' && s.locked);
  if (playing.length === 0) return false;
  if (shoe.cards.length < 30) reshuffle(shoe);
  const cards: BjCard[][] = playing.map(() => []);
  playing.forEach((_, i) => cards[i].push(drawCard(shoe)));
  const d1 = drawCard(shoe);
  playing.forEach((_, i) => cards[i].push(drawCard(shoe)));
  const d2 = drawCard(shoe);
  for (const s of t.seats) {
    s.hands = [];
    s.active = 0;
  }
  playing.forEach((s, i) => {
    s.hands = [newHand(cards[i], s.bet)];
  });
  t.dealer = [d1, d2];
  t.round += 1;
  t.phase = 'PLAYER';
  t.turn = 0;
  pushLog(t, 'The Dealer shows ' + cardName(d1) + '.');
  if (handTotal([d1, d2]).total === 21) {
    settleAll(t);
    return true;
  }
  finishTurn(t);
  return true;
}

export function dealerStep(t: BjTable, shoe: Shoe) {
  if (t.phase !== 'DEALER') return;
  if (handTotal(dealerCards(t)).total < 17) {
    const c = drawCard(shoe);
    t.dealer.push(c);
    pushLog(t, 'The Dealer draws ' + cardName(c) + '.');
  } else {
    settleAll(t);
  }
}

export function applyAction(t: BjTable, shoe: Shoe, seat: number, a: BjAction): boolean {
  const s = t.seats[seat];
  if (!s || s.kind === 'EMPTY') return false;
  if (a.type === 'BET') return lockBet(t, seat, a.amount);
  if (a.type === 'READY') {
    if (t.phase !== 'RESULT') return false;
    s.ready = true;
    return true;
  }
  if (a.type === 'REBUY') {
    if (s.chips >= 1 || (t.phase !== 'BETTING' && t.phase !== 'RESULT')) return false;
    s.chips = START_CHIPS;
    pushLog(t, s.name + ' buys back in.');
    return true;
  }
  if (t.phase !== 'PLAYER' || t.turn !== seat) return false;
  const h = s.hands[s.active];
  if (!h || h.done) return false;

  if (a.type === 'HIT') {
    const c = drawCard(shoe);
    h.cards.push(c);
    pushLog(t, s.name + ' draws ' + cardName(c) + '.');
    if (handTotal(h.cards).total >= 21) {
      h.done = true;
      finishTurn(t);
    }
    return true;
  }
  if (a.type === 'STAND') {
    h.done = true;
    pushLog(t, s.name + ' stands on ' + handTotal(h.cards).total + '.');
    finishTurn(t);
    return true;
  }
  if (a.type === 'DOUBLE') {
    if (h.cards.length !== 2 || s.chips < h.wager) return false;
    s.chips -= h.wager;
    h.wager *= 2;
    h.doubled = true;
    const c = drawCard(shoe);
    h.cards.push(c);
    h.done = true;
    pushLog(t, s.name + ' doubles down and draws ' + cardName(c) + '.');
    finishTurn(t);
    return true;
  }
  if (a.type === 'SPLIT') {
    if (h.cards.length !== 2 || h.cards[0].rank !== h.cards[1].rank || s.hands.length >= MAX_HANDS || s.chips < h.wager) return false;
    const [c1, c2] = h.cards;
    const isAce = c1.rank === 14;
    const x = newHand([c1, drawCard(shoe)], h.wager, true, isAce);
    const y = newHand([c2, drawCard(shoe)], h.wager, true, isAce);
    s.chips -= h.wager;
    s.hands.splice(s.active, 1, x, y);
    pushLog(t, s.name + ' splits ' + cardName(c1) + ' and ' + cardName(c2) + '.');
    finishTurn(t);
    return true;
  }
  return false;
}

export function botBet(s: BjSeat): number {
  const style = botStyle(s.name);
  const pct = style === 'reckless' ? 0.2 : style === 'cautious' ? 0.05 : 0.1;
  const raw = Math.round((s.chips * pct) / 5) * 5;
  return Math.max(1, Math.min(s.chips, Math.max(5, raw)));
}

export function botDecide(t: BjTable, seat: number): BjAction {
  const s = t.seats[seat];
  const h = s.hands[s.active];
  const style = botStyle(s.name);
  const tot = handTotal(h.cards);
  const first = t.dealer[0];
  const up = first ? cardValue(first.rank) : 10;
  const pair = h.cards.length === 2 && h.cards[0].rank === h.cards[1].rank;
  const canDbl = h.cards.length === 2 && s.chips >= h.wager;
  const canSpl = pair && s.hands.length < MAX_HANDS && s.chips >= h.wager;

  if (canSpl && (h.cards[0].rank === 14 || h.cards[0].rank === 8)) return { type: 'SPLIT' };

  if (style === 'reckless') {
    if (canDbl && !tot.soft && tot.total >= 9 && tot.total <= 11) return { type: 'DOUBLE' };
    if (tot.total < 17 || (tot.soft && tot.total < 18)) return { type: 'HIT' };
    return { type: 'STAND' };
  }
  if (style === 'cautious') {
    if (tot.total >= 17) return { type: 'STAND' };
    if (tot.total >= 12 && up <= 6 && !tot.soft) return { type: 'STAND' };
    return { type: 'HIT' };
  }
  if (canDbl && !tot.soft && (tot.total === 11 || (tot.total === 10 && up <= 9) || (tot.total === 9 && up >= 3 && up <= 6))) {
    return { type: 'DOUBLE' };
  }
  if (tot.soft) {
    if (tot.total <= 17) return { type: 'HIT' };
    if (tot.total === 18 && up >= 9) return { type: 'HIT' };
    return { type: 'STAND' };
  }
  if (tot.total >= 17) return { type: 'STAND' };
  if (tot.total >= 13 && up <= 6) return { type: 'STAND' };
  if (tot.total === 12 && up >= 4 && up <= 6) return { type: 'STAND' };
  return { type: 'HIT' };
}

export function maskTable(t: BjTable): BjTable {
  const c: BjTable = JSON.parse(JSON.stringify(t));
  if (c.phase === 'PLAYER' && c.dealer.length > 1) c.dealer[1] = null;
  return c;
}
