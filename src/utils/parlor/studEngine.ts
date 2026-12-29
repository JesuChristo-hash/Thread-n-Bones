/**
 * Bone Stud: five-card draw for two to four, one draw between two rounds of wagers.
 *
 * Pure rules on a plain table object. One copy of the table is the real one (the host's, or the solo
 * player's); every change goes through `studGame`, and what the house does by itself comes from `next`.
 */
import { buildOccultDeck, isAce } from './parlorDeck';
import type { PokerCard } from './parlorDeck';
import { compareHands, decideStudBet, decideStudDraw, evaluateHand } from './studPokerAI';
import type { EvaluatedHand } from './studPokerAI';
import { isHousePlayed, isPresent, joinTable, leaveTable, presentHumans, say, spoken } from './parlorTable';
import type { HouseStep, ParlorGame, ParlorSeat, ParlorTable, Who } from './parlorTable';

export const STUD_SEATS = 4;
export const STUD_CHIPS = 100;
export const ANTES = [5, 10, 15, 25, 40];
export const HANDS_PER_ANTE = 4;
export const MIN_RAISE = 10;
export const BOT_MAX_RAISES = 3;
/** Online, the next hand is dealt this long after the last one even if somebody is not ready. */
export const NEXT_HAND_MS = 20000;
export const REVEAL_MS = 1150;

export const STUD_BOTS = ['The Dealer', 'The Zealot', 'The Hoarder'];
/** The house plays an absent person's chair with the steadiest of its players. */
export const STAND_IN = 'The Dealer';

export type StudPhase = 'STAGING' | 'BET_1' | 'DRAW' | 'BET_2' | 'REVEAL' | 'SHOWDOWN' | 'OVER';
export type LastMove = 'CHECK' | 'CALL' | 'BET' | 'RAISE' | 'ALL_IN' | 'FOLD' | 'DRAW' | 'PAT';

export interface StudSeat extends ParlorSeat {
  hand: PokerCard[];
  inHand: boolean;
  folded: boolean;
  allIn: boolean;
  acted: boolean;
  /** Wagered in this round, and in the whole hand (the ante too). */
  roundBet: number;
  handBet: number;
  /** Cards drawn this hand; null until they have drawn. */
  drew: number | null;
  /** Places in the hand of cards just drawn, and of Aces turned up. */
  fresh: number[];
  shown: number[];
  last: { move: LastMove; amount: number } | null;
  /** Bones won in the hand now settled (a returned wager is not winning). */
  won: number;
  ready: boolean;
}

export interface StudTable extends ParlorTable {
  phase: StudPhase;
  seats: StudSeat[];
  deck: PokerCard[];
  button: number;
  turn: number;
  toMatch: number;
  raises: number;
  hand: number;
  ante: number;
  /** Counts everything done, so the house never acts twice on one state. */
  acts: number;
  banner: string;
  /** The last hand ended with one player left: nobody has to show. */
  uncontested: boolean;
  payout: number[];
  champion: number | null;
  /** Solo, after the player is out: the bots play on for show. */
  watching: boolean;
  /** Rivals who went broke while the solo player still sat. */
  felled: number;
  rivalChips: number;
  stakeStep: number;
}

export type StudAction =
  | { type: 'FILL'; n: number }
  | { type: 'START' }
  | { type: 'CHECK' }
  | { type: 'CALL' }
  | { type: 'RAISE'; by: number }
  | { type: 'ALL_IN' }
  | { type: 'FOLD' }
  | { type: 'DRAW'; discard: number[]; reveal: boolean }
  | { type: 'NEXT' }
  | { type: 'REMATCH' }
  | { type: 'WATCH' };

export const anteFor = (hand: number, step = 0): number =>
  ANTES[Math.min(ANTES.length - 1, Math.floor((Math.max(1, hand) - 1) / HANDS_PER_ANTE) + step)];

export const potOf = (t: StudTable): number => t.seats.reduce((n, s) => n + s.handBet, 0);
const contenders = (t: StudTable): StudSeat[] => t.seats.filter((s) => s.inHand && !s.folded);
const toCall = (t: StudTable, s: StudSeat): number => Math.max(0, t.toMatch - s.roundBet);

function emptySeat(seat: number): StudSeat {
  return {
    seat, kind: 'EMPTY', name: '', away: false, gone: false, moves: 0, chips: 0, out: true,
    hand: [], inHand: false, folded: false, allIn: false, acted: false, roundBet: 0, handBet: 0,
    drew: null, fresh: [], shown: [], last: null, won: 0, ready: false,
  };
}

function sitDown(t: StudTable, seat: number, who: Who) {
  const waiting = t.phase !== 'STAGING';
  t.seats[seat] = {
    ...emptySeat(seat), kind: 'HUMAN', name: who.name, playerId: who.playerId, rank: who.rank,
    chips: waiting ? 0 : STUD_CHIPS, out: waiting,
  };
  say(t, waiting ? `${who.name} pulls up a chair for the next match.` : `${who.name} takes a seat.`);
}

export function createStudTable(host: Who, solo?: { rivals: number; rivalChips: number; stakeStep: number }): StudTable {
  const t: StudTable = {
    hostId: host.playerId, solo: Boolean(solo), phase: 'STAGING', fill: solo?.rivals ?? 0,
    seats: Array.from({ length: STUD_SEATS }, (_, i) => emptySeat(i)),
    log: [], deck: [], button: STUD_SEATS - 1, turn: -1, toMatch: 0, raises: 0, hand: 0, ante: ANTES[0], acts: 0,
    banner: '', uncontested: false, payout: [], champion: null, watching: false, felled: 0,
    rivalChips: solo?.rivalChips ?? STUD_CHIPS, stakeStep: solo?.stakeStep ?? 0,
  };
  sitDown(t, 0, host);
  if (solo) startMatch(t);
  return t;
}

const openSeats = (t: StudTable) => t.seats.filter((s) => s.kind === 'EMPTY').length;
/** Bots that will really sit: never more than there are chairs. */
export const fillingBots = (t: StudTable): number =>
  Math.max(0, Math.min(t.fill - t.seats.filter((s) => s.kind === 'BOT').length, openSeats(t)));

function startMatch(t: StudTable): boolean {
  if (t.seats.filter((s) => s.kind !== 'EMPTY').length + fillingBots(t) < 2) return false;
  let bots = fillingBots(t);
  for (const s of t.seats) {
    if (s.kind !== 'EMPTY' || bots <= 0) continue;
    const name = STUD_BOTS.find((n) => !t.seats.some((q) => q.name === n)) as string;
    t.seats[s.seat] = { ...emptySeat(s.seat), kind: 'BOT', name };
    bots--;
  }
  for (const s of t.seats) {
    if (s.kind === 'EMPTY') continue;
    s.out = false;
    s.chips = s.kind === 'BOT' ? t.rivalChips : STUD_CHIPS;
  }
  t.hand = 0;
  t.button = STUD_SEATS - 1;
  t.champion = null;
  t.watching = false;
  t.felled = 0;
  dealHand(t);
  return true;
}

function dealHand(t: StudTable) {
  t.hand += 1;
  t.ante = anteFor(t.hand, t.stakeStep);
  for (let i = 1; i <= STUD_SEATS; i++) {
    const s = t.seats[(t.button + i) % STUD_SEATS];
    if (s.kind !== 'EMPTY' && !s.out) {
      t.button = s.seat;
      break;
    }
  }
  t.deck = buildOccultDeck();
  for (const s of t.seats) {
    const playing = s.kind !== 'EMPTY' && !s.out;
    const paid = playing ? Math.min(s.chips, t.ante) : 0;
    s.chips -= paid;
    Object.assign(s, {
      hand: playing ? t.deck.splice(0, 5) : [], inHand: playing, folded: false, allIn: playing && s.chips === 0,
      acted: false, roundBet: 0, handBet: paid, drew: null, fresh: [], shown: [], last: null, won: 0, ready: false,
    } satisfies Partial<StudSeat>);
  }
  t.toMatch = 0;
  t.raises = 0;
  t.acts = 0;
  t.banner = '';
  t.payout = [];
  t.uncontested = false;
  say(t, `Hand ${t.hand}. The ante is ${t.ante}.`);
  const able = contenders(t).filter((s) => !s.allIn);
  if (able.length <= 1) {
    t.phase = 'DRAW';
    t.turn = -1;
    say(t, 'The ante leaves nobody to wager against. Straight to the draw.');
  } else {
    t.phase = 'BET_1';
    t.turn = nextToAct(t, t.button);
  }
}

function nextToAct(t: StudTable, from: number): number {
  for (let i = 1; i <= STUD_SEATS; i++) {
    const s = t.seats[(from + i) % STUD_SEATS];
    if (s.inHand && !s.folded && !s.allIn) return s.seat;
  }
  return -1;
}

function afterWager(t: StudTable, seat: number) {
  const live = contenders(t);
  if (live.length <= 1) return settle(t);
  const able = live.filter((s) => !s.allIn);
  if (!able.every((s) => s.acted && s.roundBet === t.toMatch)) {
    t.turn = nextToAct(t, seat);
    return;
  }
  for (const s of t.seats) {
    s.roundBet = 0;
    s.acted = false;
  }
  t.toMatch = 0;
  t.raises = 0;
  t.turn = -1;
  if (t.phase === 'BET_1') {
    t.phase = 'DRAW';
    say(t, 'Discard and draw.');
  } else {
    settle(t);
  }
}

function wager(t: StudTable, seat: number, a: StudAction): boolean {
  const s = t.seats[seat];
  if ((t.phase !== 'BET_1' && t.phase !== 'BET_2') || t.turn !== seat || !s.inHand || s.folded || s.allIn) return false;
  const owed = toCall(t, s);
  const pay = (n: number) => {
    s.chips -= n;
    s.roundBet += n;
    s.handBet += n;
    s.allIn = s.chips === 0;
  };

  if (a.type === 'FOLD') {
    s.folded = true;
    s.last = { move: 'FOLD', amount: 0 };
    say(t, `${s.name} folds.`);
  } else if (a.type === 'CHECK') {
    if (owed > 0) return false;
    s.last = { move: 'CHECK', amount: 0 };
    say(t, `${s.name} checks.`);
  } else if (a.type === 'CALL') {
    if (owed <= 0) return false;
    const paid = Math.min(s.chips, owed);
    pay(paid);
    s.last = { move: s.allIn ? 'ALL_IN' : 'CALL', amount: paid };
    say(t, `${s.name} calls ${paid}${s.allIn ? ', all in' : ''}.`);
  } else if (a.type === 'RAISE' || a.type === 'ALL_IN') {
    const by = a.type === 'RAISE' ? Math.floor(Number(a.by)) : 0;
    if (a.type === 'RAISE' && !(by >= MIN_RAISE)) return false;
    const paid = a.type === 'ALL_IN' ? s.chips : Math.min(s.chips, owed + by);
    if (paid <= 0) return false;
    const opened = t.toMatch > 0;
    pay(paid);
    if (s.roundBet > t.toMatch) {
      if (opened) t.raises += 1;
      t.toMatch = s.roundBet;
      for (const q of t.seats) if (q.seat !== seat) q.acted = false;
    }
    s.last = { move: s.allIn ? 'ALL_IN' : opened ? 'RAISE' : 'BET', amount: opened && !s.allIn ? s.roundBet : paid };
    say(t, s.allIn ? `${s.name} goes all in for ${paid}.` : opened ? `${s.name} raises to ${s.roundBet}.` : `${s.name} bets ${paid}.`);
  } else {
    return false;
  }
  s.acted = true;
  t.acts += 1;
  afterWager(t, seat);
  return true;
}

export const mayDraw = (hand: PokerCard[]): number => (hand.some(isAce) ? 4 : 3);

function draw(t: StudTable, seat: number, discard: number[], reveal: boolean): boolean {
  const s = t.seats[seat];
  if (t.phase !== 'DRAW' || !s.inHand || s.folded || s.drew !== null || !Array.isArray(discard)) return false;
  const toss = Array.from(new Set(discard)).filter((i) => Number.isInteger(i) && i >= 0 && i < 5);
  // Four may go only when the card kept is an Ace, turned up for all to see.
  if (toss.length > 4 || (toss.length === 4 && !s.hand.some((c, i) => !toss.includes(i) && isAce(c)))) return false;
  for (const i of toss) s.hand[i] = t.deck.shift() as PokerCard;
  s.drew = toss.length;
  s.fresh = toss;
  s.shown = reveal || toss.length === 4 ? s.hand.flatMap((c, i) => (!toss.includes(i) && isAce(c) ? [i] : [])) : [];
  s.last = { move: toss.length ? 'DRAW' : 'PAT', amount: toss.length };
  t.acts += 1;
  say(t, toss.length ? `${s.name} draws ${toss.length}${s.shown.length ? ', showing an Ace' : ''}.` : `${s.name} stands pat.`);

  const live = contenders(t);
  if (!live.every((q) => q.drew !== null)) return true;
  if (live.filter((q) => !q.allIn).length <= 1) {
    settle(t);
    return true;
  }
  t.phase = 'BET_2';
  t.turn = nextToAct(t, t.button);
  return true;
}

export interface Payout {
  /** Bones handed back to each chair, its own unmatched wager included. */
  paid: number[];
  /** Bones each chair took from a contested pot. */
  won: number[];
  best: EvaluatedHand | null;
  winners: number[];
}

/**
 * Split the pot. Every distinct stake makes a layer, fought over by those still in who paid that deep.
 * A layer nobody left can claim (its payers all folded) joins the one under it, so no Bones ever vanish.
 */
export function splitPot(seats: Pick<StudSeat, 'seat' | 'inHand' | 'folded' | 'handBet' | 'hand'>[]): Payout {
  const paid = seats.map(() => 0);
  const won = seats.map(() => 0);
  const live = seats.filter((s) => s.inHand && !s.folded);
  const total = seats.reduce((n, s) => n + s.handBet, 0);
  if (live.length === 1) {
    paid[live[0].seat] = total;
    // What nobody matched was never at stake.
    const matched = Math.max(0, ...seats.filter((s) => s !== live[0]).map((s) => s.handBet));
    won[live[0].seat] = total - Math.max(0, live[0].handBet - matched);
    return { paid, won, best: null, winners: [live[0].seat] };
  }
  const scored = live.map((s) => ({ seat: s.seat, bet: s.handBet, score: evaluateHand(s.hand) }));
  const layers: { size: number; seats: typeof scored }[] = [];
  let below = 0;
  for (const level of Array.from(new Set(seats.map((s) => s.handBet).filter((n) => n > 0))).sort((a, b) => a - b)) {
    const size = seats.reduce((n, s) => n + Math.max(0, Math.min(s.handBet, level) - below), 0);
    below = level;
    const inIt = scored.filter((s) => s.bet >= level);
    if (!inIt.length && layers.length) layers[layers.length - 1].size += size;
    else layers.push({ size, seats: inIt });
  }
  let best: EvaluatedHand | null = null;
  let winners: number[] = [];
  for (const layer of layers) {
    const top = layer.seats.reduce((a, b) => (compareHands(b.score, a.score) > 0 ? b : a));
    const share = layer.seats.filter((s) => compareHands(s.score, top.score) === 0);
    const each = Math.floor(layer.size / share.length);
    share.forEach((s, i) => {
      const n = each + (i < layer.size - each * share.length ? 1 : 0);
      paid[s.seat] += n;
      if (layer.seats.length > 1) won[s.seat] += n;
    });
    if (!best && layer.seats.length > 1) {
      best = top.score;
      winners = share.map((s) => s.seat);
    }
  }
  return { paid, won, best, winners };
}

function settle(t: StudTable) {
  const { paid, won, best, winners } = splitPot(t.seats);
  t.turn = -1;
  t.toMatch = 0;
  t.payout = paid;
  t.uncontested = !best;
  for (const s of t.seats) {
    s.roundBet = 0;
    s.won = won[s.seat];
  }
  const names = winners.map((i) => t.seats[i].name);
  const sum = winners.reduce((n, i) => n + won[i], 0);
  t.banner = spoken(!best
    ? `${names[0]} takes ${sum} uncontested.`
    : names.length === 1
      ? `${names[0]} takes ${sum} with ${best.name}.`
      : `${names.join(' and ')} split ${sum} with ${best.name}.`);
  if (t.uncontested) payUp(t);
  else t.phase = 'REVEAL';
}

function payUp(t: StudTable) {
  const playerIn = t.solo && !t.seats[0].out;
  for (const s of t.seats) {
    s.chips += t.payout[s.seat] ?? 0;
    s.handBet = 0;
    s.ready = false;
  }
  t.payout = [];
  t.phase = 'SHOWDOWN';
  say(t, t.banner);
  for (const s of t.seats) {
    if (!s.inHand || s.chips > 0) continue;
    s.out = true;
    say(t, `${s.name} is out of Bones.`);
    if (playerIn && s.kind === 'BOT') t.felled += 1;
  }
  const left = t.seats.filter((s) => s.kind !== 'EMPTY' && !s.out);
  if (left.length <= 1) {
    t.phase = 'OVER';
    t.champion = left[0]?.seat ?? null;
    t.watching = false;
    if (left[0]) say(t, `${left[0].name} clears the table with ${left[0].chips} Bones.`);
  } else if (!t.watching && !left.some(isPresent)) {
    t.phase = 'OVER';
    t.champion = null;
  }
}

const HAND_OPEN_MS = 1300;
const spread = (from: number, by: number) => from + Math.floor(Math.random() * by);

function next(t: StudTable): HouseStep<StudTable> | null {
  const fast = t.watching;
  const opening = t.acts === 0 ? HAND_OPEN_MS : 0;
  const at = `${t.hand}:${t.phase}:${t.acts}`;

  if (t.phase === 'BET_1' || t.phase === 'BET_2') {
    const s = t.seats[t.turn];
    if (!s || !isHousePlayed(s)) return null;
    const owed = toCall(t, s);
    return {
      key: `bet:${at}:${s.seat}`,
      ms: opening + (fast ? spread(420, 200) : owed > 0 ? spread(1100, 500) : spread(850, 400)),
      run: (x) => {
        const move = houseWager(x, x.seats[x.turn]);
        if (wager(x, x.turn, move)) return;
        wager(x, x.turn, { type: 'CHECK' }) || wager(x, x.turn, { type: 'CALL' }) || wager(x, x.turn, { type: 'FOLD' });
      },
    };
  }
  if (t.phase === 'DRAW') {
    const waiting = contenders(t).filter((s) => s.drew === null);
    if (waiting.some(isPresent)) return null;
    const s = waiting[0];
    if (!s) return null;
    return {
      key: `draw:${at}:${s.seat}`,
      ms: opening + (fast ? 420 : spread(850, 350)),
      run: (x) => {
        const q = x.seats[s.seat];
        const d = decideStudDraw(q.hand, q.kind === 'BOT' ? q.name : STAND_IN);
        if (!draw(x, q.seat, d.discardIndices, d.revealedCardIndices.length > 0)) draw(x, q.seat, [], false);
      },
    };
  }
  if (t.phase === 'REVEAL') return { key: `reveal:${t.hand}`, ms: fast ? 800 : REVEAL_MS, run: payUp };
  if (t.phase === 'SHOWDOWN') {
    if (t.watching) return { key: `deal:${t.hand}`, ms: 1900, run: dealHand };
    if (t.seats.filter((s) => isPresent(s) && !s.out).every((s) => s.ready)) return { key: `deal:${t.hand}`, ms: 250, run: dealHand };
    return t.solo ? null : { key: `wait:${t.hand}`, ms: NEXT_HAND_MS, run: dealHand };
  }
  return null;
}

/** What the house does with a chair, seeing only what anybody at the table could see. */
function houseWager(t: StudTable, s: StudSeat): StudAction {
  const rivals = contenders(t).filter((q) => q.seat !== s.seat);
  const aggressor = [...rivals].sort((a, b) => b.roundBet - a.roundBet)[0];
  const d = decideStudBet({
    actorName: s.kind === 'BOT' ? s.name : STAND_IN,
    chips: s.chips,
    roundCommitted: s.roundBet,
    currentBet: t.toMatch,
    pot: potOf(t),
    hand: s.hand,
    evalHand: evaluateHand(s.hand),
    phase: t.phase as 'BET_1' | 'BET_2',
    standPatOpponents: rivals.filter((q) => q.drew === 0).length,
    bigDrawOpponents: rivals.filter((q) => (q.drew ?? 0) >= 3).length,
    oppRevealedAce: rivals.some((q) => q.shown.length > 0),
    aggRevealedAce: Boolean(aggressor?.shown.length),
    aggDraw: aggressor?.drew ?? 0,
    raisesThisRound: t.raises,
    maxRaisesPerRound: BOT_MAX_RAISES,
  });
  if (d.action === 'BET') return { type: 'RAISE', by: Math.max(MIN_RAISE, d.amount) };
  // A forced call for the last Bones is a call, not a raise.
  if (d.action === 'ALL_IN' && toCall(t, s) >= s.chips) return { type: 'CALL' };
  return { type: d.action };
}

function act(t: StudTable, seat: number, a: StudAction): boolean {
  const s = t.seats[seat];
  if (!s || s.kind !== 'HUMAN') return false;
  const isHost = s.playerId === t.hostId;
  switch (a.type) {
    case 'FILL':
      if (t.phase !== 'STAGING' || !isHost) return false;
      t.fill = Math.max(0, Math.min(STUD_BOTS.length, Math.floor(Number(a.n)) || 0));
      return true;
    case 'START':
      return t.phase === 'STAGING' && isHost && startMatch(t);
    case 'DRAW':
      return draw(t, seat, a.discard, Boolean(a.reveal));
    case 'NEXT':
      if (t.phase !== 'SHOWDOWN' || s.out) return false;
      s.ready = true;
      return true;
    case 'WATCH':
      if (!t.solo || t.phase !== 'OVER' || t.champion !== null) return false;
      t.watching = true;
      dealHand(t);
      return true;
    case 'REMATCH':
      if (t.phase !== 'OVER') return false;
      for (const q of t.seats) if (q.gone) t.seats[q.seat] = emptySeat(q.seat);
      if (!startMatch(t)) backToStaging(t);
      return true;
    default:
      return wager(t, seat, a);
  }
}

/** Everybody else left for good: open the doors again. */
function backToStaging(t: StudTable) {
  t.phase = 'STAGING';
  for (const s of t.seats) {
    if (s.kind !== 'HUMAN' || s.away) t.seats[s.seat] = emptySeat(s.seat);
    else t.seats[s.seat] = { ...emptySeat(s.seat), kind: 'HUMAN', name: s.name, playerId: s.playerId, rank: s.rank, moves: s.moves, chips: STUD_CHIPS, out: false };
  }
  say(t, 'The table waits for players.');
}

export const studGame: ParlorGame<StudTable, StudAction> = {
  id: 'stud',
  join: (t, who) => joinTable(t, who, sitDown),
  leave: (t, playerId, onPurpose) => {
    leaveTable(t, playerId, onPurpose, (s) => (t.seats[s.seat] = emptySeat(s.seat)));
  },
  act,
  next,
  pack: (t) => t,
};

export { presentHumans, toCall as owedBy };
