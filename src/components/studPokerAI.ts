import type { PokerCard, Suit } from './CardTableUI';

export interface EvaluatedHand {
  tier: number;
  name: string;
  tiebreakers: number[];
}

export const BOT_TITLES: Record<string, string> = {
  'The Dealer': 'Tactician',
  'The Zealot': 'Maniac',
  'The Hoarder': 'Miser',
};

export const BOT_BLURBS: Record<string, string> = {
  'The Dealer': 'Balanced shark · reads draw counts, attacks weakness & raises strong value.',
  'The Zealot': 'Loose maniac · fearless bluffs, sticky calls & relentless re-raises.',
  'The Hoarder': 'Tight miser · folds junk early, traps silently & fires only with monsters.',
};

const isAceRank = (rank: number) => rank === 14 || rank === 1;

export function evaluateFiveNoWild(cards: PokerCard[]): EvaluatedHand {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const suits = cards.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  const uniqueRanks = Array.from(new Set(ranks));
  let isStraight = false;
  let straightHigh = ranks[0];
  if (uniqueRanks.length === 5) {
    if (ranks[0] - ranks[4] === 4) {
      isStraight = true;
      straightHigh = ranks[0];
    } else if (
      ranks[0] === 14 &&
      ranks[1] === 5 &&
      ranks[2] === 4 &&
      ranks[3] === 3 &&
      ranks[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  const freqMap = new Map<number, number>();
  for (const r of ranks) freqMap.set(r, (freqMap.get(r) || 0) + 1);
  const groups = Array.from(freqMap.entries()).sort((a, b) =>
    b[1] !== a[1] ? b[1] - a[1] : b[0] - a[0]
  );

  if (groups[0][1] === 5) {
    return { tier: 9, name: 'Five of a Kind', tiebreakers: [groups[0][0]] };
  }
  if (isStraight && isFlush) {
    return {
      tier: 8,
      name: straightHigh === 14 ? 'Sovereign Flush' : 'Straight Flush',
      tiebreakers: [straightHigh],
    };
  }
  if (groups[0][1] === 4) {
    return {
      tier: 7,
      name: 'Four of a Kind',
      tiebreakers: [groups[0][0], groups[1][0]],
    };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return {
      tier: 6,
      name: 'Full House',
      tiebreakers: [groups[0][0], groups[1][0]],
    };
  }
  if (isFlush) {
    return { tier: 5, name: 'Flush', tiebreakers: ranks };
  }
  if (isStraight) {
    return { tier: 4, name: 'Straight', tiebreakers: [straightHigh] };
  }
  if (groups[0][1] === 3) {
    return {
      tier: 3,
      name: 'Three of a Kind',
      tiebreakers: [groups[0][0], ...groups.slice(1).map((g) => g[0])],
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      tier: 2,
      name: 'Two Pair',
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
    };
  }
  if (groups[0][1] === 2) {
    return {
      tier: 1,
      name: 'One Pair',
      tiebreakers: [groups[0][0], ...groups.slice(1).map((g) => g[0])],
    };
  }
  const highTitle =
    ranks[0] === 14
      ? 'Ace'
      : ranks[0] === 13
        ? 'King'
        : ranks[0] === 12
          ? 'Queen'
          : ranks[0] === 11
            ? 'Jack'
            : String(ranks[0]);
  return { tier: 0, name: `High Card (${highTitle})`, tiebreakers: ranks };
}

export function compareHands(a: EvaluatedHand, b: EvaluatedHand): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const diff = (a.tiebreakers[i] || 0) - (b.tiebreakers[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function evaluateHand(cards: PokerCard[]): EvaluatedHand {
  if (cards.length < 5) {
    return { tier: 0, name: 'High Card', tiebreakers: cards.map((c) => c.rank).sort((a, b) => b - a) };
  }
  const foolIdx = cards.findIndex((c) => c.suit === 'FOOL');
  if (foolIdx === -1) return evaluateFiveNoWild(cards);

  const nonWild = cards.filter((_, i) => i !== foolIdx);
  const suits: Exclude<Suit, 'FOOL'>[] = ['SKULLS', 'BLOOD', 'THREADS', 'BONES'];
  let best: EvaluatedHand | null = null;
  for (const suit of suits) {
    for (let rank = 2; rank <= 14; rank++) {
      const candidate = [...nonWild, { id: 'sub', suit, rank }];
      const res = evaluateFiveNoWild(candidate);
      if (!best || compareHands(res, best) > 0) {
        best = res;
      }
    }
  }
  return best!;
}

function find4FlushDiscard(hand: PokerCard[]): number | null {
  const foolIndices = hand.map((c, i) => (c.suit === 'FOOL' ? i : -1)).filter((i) => i >= 0);
  const suits: Exclude<Suit, 'FOOL'>[] = ['SKULLS', 'BLOOD', 'THREADS', 'BONES'];
  for (const s of suits) {
    const matching = hand
      .map((c, i) => (c.suit === s || c.suit === 'FOOL' ? i : -1))
      .filter((i) => i >= 0);
    if (matching.length === 4) {
      const offIdx = hand.findIndex((_, i) => !matching.includes(i));
      if (offIdx >= 0 && !foolIndices.includes(offIdx)) return offIdx;
    }
  }
  return null;
}

function find4OpenStraightDiscard(hand: PokerCard[]): number | null {
  // Identify 4 consecutive non-wild ranks in 2..13 (open-ended straight draw, 8 outs)
  const nonWild = hand
    .map((c, idx) => ({ idx, rank: c.rank, wild: c.suit === 'FOOL' }))
    .filter((x) => !x.wild);
  if (hand.some((c) => c.suit === 'FOOL')) {
    // 3 cards covering a 4-span with 1 wild -> discard the 1 odd card
    for (let start = 2; start <= 10; start++) {
      const span = new Set([start, start + 1, start + 2, start + 3]);
      const inSpan = nonWild.filter((x) => span.has(x.rank));
      const unique = new Set(inSpan.map((x) => x.rank));
      if (unique.size === 3 && nonWild.length === 4) {
        const drop = nonWild.find((x) => !span.has(x.rank));
        if (drop) return drop.idx;
      }
    }
    return null;
  }
  for (let start = 2; start <= 10; start++) {
    const span = new Set([start, start + 1, start + 2, start + 3]);
    const matched = new Map<number, number>();
    for (const x of nonWild) {
      if (span.has(x.rank) && !matched.has(x.rank)) {
        matched.set(x.rank, x.idx);
      }
    }
    if (matched.size === 4) {
      const keepIdx = new Set(matched.values());
      const drop = hand.findIndex((_, idx) => !keepIdx.has(idx));
      if (drop >= 0) return drop;
    }
  }
  return null;
}

export function decideStudDraw(
  hand: PokerCard[],
  botName: string,
  rng: () => number = Math.random
): { discardIndices: number[]; revealedCardIndices: number[] } {
  const ev = evaluateHand(hand);

  // 1. NEVER break a made Straight, Flush, Full House, Quads, Straight Flush, or 5-of-a-kind
  if (ev.tier >= 4) {
    return { discardIndices: [], revealedCardIndices: [] };
  }

  const foolIdx = hand.findIndex((c) => c.suit === 'FOOL');
  const freq = new Map<number, number>();
  for (const c of hand) {
    if (c.suit !== 'FOOL') freq.set(c.rank, (freq.get(c.rank) || 0) + 1);
  }

  // 2. Three of a kind or Two Pair: keep trips / two pair (and Fool if present), toss kickers
  if (ev.tier === 3 || ev.tier === 2) {
    const keep = new Set<number>();
    if (foolIdx >= 0) keep.add(foolIdx);
    const keepRanks = new Set(ev.tier === 2 ? ev.tiebreakers.slice(0, 2) : [ev.tiebreakers[0]]);
    hand.forEach((c, idx) => {
      if (keepRanks.has(c.rank)) keep.add(idx);
    });
    const discardIndices = hand.map((_, i) => i).filter((i) => !keep.has(i));
    return { discardIndices: discardIndices.slice(0, 3), revealedCardIndices: [] };
  }

  const flushDrop = find4FlushDiscard(hand);
  const oeStraightDrop = find4OpenStraightDiscard(hand);

  // 3. One Pair (tier === 1): chase 4-flush if pair is low (<= 6) and bot is Dealer/Zealot; otherwise draw 3 keeping pair (+ Wild)
  if (ev.tier === 1) {
    const pairRank = ev.tiebreakers[0] || 0;
    if (flushDrop !== null && pairRank <= 6 && botName !== 'The Hoarder') {
      return { discardIndices: [flushDrop], revealedCardIndices: [] };
    }
    const keep = new Set<number>();
    if (foolIdx >= 0) keep.add(foolIdx);
    hand.forEach((c, idx) => {
      if (c.rank === pairRank || (freq.get(c.rank) || 0) >= 2) keep.add(idx);
    });
    // Edge case: Fool created pair with highest non-wild card
    if (foolIdx >= 0 && keep.size < 2) {
      let bestNonWild = -1;
      let bestRank = -1;
      hand.forEach((c, idx) => {
        if (idx !== foolIdx && c.rank > bestRank) {
          bestRank = c.rank;
          bestNonWild = idx;
        }
      });
      if (bestNonWild >= 0) keep.add(bestNonWild);
    }
    const discardIndices = hand.map((_, i) => i).filter((i) => !keep.has(i)).slice(0, 3);
    return { discardIndices, revealedCardIndices: [] };
  }

  // 4. High Card (tier === 0): occasional Zealot "snow" pat bluff, otherwise chase 4-flush -> 4-OE straight -> keep Ace/King -> toss 3 or 4
  if (botName === 'The Zealot' && rng() < 0.08) {
    return { discardIndices: [], revealedCardIndices: [] };
  }
  if (flushDrop !== null) {
    return { discardIndices: [flushDrop], revealedCardIndices: [] };
  }
  if (oeStraightDrop !== null) {
    return { discardIndices: [oeStraightDrop], revealedCardIndices: [] };
  }

  const aceIdx = hand.findIndex((c) => isAceRank(c.rank));
  if (aceIdx >= 0) {
    if (botName !== 'The Hoarder') {
      // Dealer & Zealot exploit the House 4-card Ace draw rule on junk hands
      const discardIndices = hand.map((_, i) => i).filter((i) => i !== aceIdx);
      return { discardIndices, revealedCardIndices: [aceIdx] };
    }
    // Hoarder keeps Ace + highest secondary card quietly without revealing
    let secondIdx = -1;
    let secondRank = -1;
    hand.forEach((c, i) => {
      if (i !== aceIdx && c.rank > secondRank) {
        secondRank = c.rank;
        secondIdx = i;
      }
    });
    const discardIndices = hand
      .map((_, i) => i)
      .filter((i) => i !== aceIdx && i !== secondIdx)
      .slice(0, 3);
    return { discardIndices, revealedCardIndices: [] };
  }

  // No Ace, no pair, no 4-card draw: keep highest two if Q+, else highest single and draw 3
  const sorted = hand
    .map((c, idx) => ({ rank: c.rank, idx }))
    .sort((a, b) => b.rank - a.rank);
  const keepCount = sorted[0].rank >= 13 && sorted[1].rank >= 11 ? 2 : 2;
  const keepSet = new Set(sorted.slice(0, keepCount).map((x) => x.idx));
  const discardIndices = hand.map((_, i) => i).filter((i) => !keepSet.has(i)).slice(0, 3);
  return { discardIndices, revealedCardIndices: [] };
}

export interface StudBetContext {
  actorName: string;
  chips: number;
  roundCommitted: number;
  currentBet: number;
  pot: number;
  hand: PokerCard[];
  evalHand: EvaluatedHand;
  phase: 'BET_1' | 'BET_2';
  standPatOpponents: number;
  bigDrawOpponents: number;
  oppRevealedAce: boolean;
  aggRevealedAce: boolean;
  aggDraw: number;
  raisesThisRound: number;
  maxRaisesPerRound: number;
  rng?: () => number;
}

export function decideStudBet(ctx: StudBetContext): {
  action: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD';
  amount: number;
} {
  const rng = ctx.rng || Math.random;
  const toCall = Math.max(0, ctx.currentBet - ctx.roundCommitted);
  const potOdds = toCall > 0 ? toCall / Math.max(1, ctx.pot + toCall) : 0;
  const canRaise = ctx.raisesThisRound < ctx.maxRaisesPerRound && ctx.chips > toCall + 10;
  const tier = ctx.evalHand.tier;
  const primaryRank = ctx.evalHand.tiebreakers[0] || 0;
  const has4Flush = tier < 4 && find4FlushDiscard(ctx.hand) !== null;
  const has4Straight = tier < 4 && find4OpenStraightDiscard(ctx.hand) !== null;
  const hasDraw = ctx.phase === 'BET_1' && (has4Flush || has4Straight);

  // Compute hand score 0..100
  let strength = tier * 18;
  if (tier === 0) strength += primaryRank >= 14 ? 12 : primaryRank >= 12 ? 6 : 0;
  if (tier === 1) strength += primaryRank >= 12 ? 12 : primaryRank >= 8 ? 7 : 3;
  if (hasDraw) strength = Math.max(strength, 24);

  const halfPot = Math.max(10, Math.round(ctx.pot / 2 / 5) * 5);

  if (ctx.actorName === 'The Hoarder') {
    // Miser: Tight calling/opening range, rare bluffs, raises on BET_2 with Two Pair+
    if (toCall > 0) {
      if (tier >= 3) {
        if (canRaise && ctx.raisesThisRound === 0 && (ctx.phase === 'BET_2' || tier >= 4)) {
          return { action: 'BET', amount: 10 };
        }
        return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
      }
      if (tier === 2) {
        if (ctx.phase === 'BET_2' && canRaise && ctx.raisesThisRound === 0 && !ctx.aggRevealedAce && rng() < 0.45) {
          return { action: 'BET', amount: 10 };
        }
        if (potOdds <= 0.42 || toCall <= 15) return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
        return { action: 'FOLD', amount: 0 };
      }
      if (tier === 1) {
        if (ctx.aggRevealedAce && primaryRank < 12 && toCall >= 15) return { action: 'FOLD', amount: 0 };
        if (ctx.phase === 'BET_2' && ctx.standPatOpponents > 0 && primaryRank < 12) return { action: 'FOLD', amount: 0 };
        if (potOdds <= 0.28 && toCall <= 20 && (primaryRank >= 9 || ctx.phase === 'BET_1')) {
          return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
        }
        return { action: 'FOLD', amount: 0 };
      }
      if (hasDraw && potOdds <= 0.2 && toCall <= 10) {
        return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
      }
      return { action: 'FOLD', amount: 0 };
    }

    // Hoarder first to open / checked to
    if (tier >= 3 && ctx.chips >= 10) {
      return { action: 'BET', amount: ctx.phase === 'BET_2' ? Math.min(20, halfPot) : 10 };
    }
    if (tier === 2 && ctx.chips >= 10) {
      if (ctx.phase === 'BET_2' || rng() < 0.7) return { action: 'BET', amount: 10 };
      return { action: 'CHECK', amount: 0 };
    }
    if (tier === 1 && primaryRank >= 12 && !ctx.oppRevealedAce && ctx.chips >= 10 && rng() < 0.48) {
      return { action: 'BET', amount: 10 };
    }
    if (tier === 0 && rng() < 0.04 && ctx.chips >= 25) {
      return { action: 'BET', amount: 10 };
    }
    return { action: 'CHECK', amount: 0 };
  }

  if (ctx.actorName === 'The Zealot') {
    // Maniac: Loose-aggressive, frequent raises & re-raises, ~30% bluffs, sticky with any pair/Ace
    if (toCall > 0) {
      if (tier >= 2) {
        if (canRaise && rng() < 0.68) {
          return { action: 'BET', amount: ctx.chips > toCall + 20 ? 20 : 10 };
        }
        if (toCall >= ctx.chips || (ctx.chips <= 30 && tier >= 3)) {
          return { action: 'ALL_IN', amount: 0 };
        }
        return { action: 'CALL', amount: 0 };
      }
      if (tier === 1) {
        if (canRaise && primaryRank >= 10 && ctx.raisesThisRound === 0 && rng() < 0.35) {
          return { action: 'BET', amount: 10 };
        }
        if (potOdds <= 0.48 || toCall <= 25 || rng() < 0.4) {
          return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
        }
        return { action: 'FOLD', amount: 0 };
      }
      // Zealot semi-bluff re-raise or loose peel with draws/high cards
      if (canRaise && ctx.raisesThisRound === 0 && (hasDraw || (primaryRank >= 13 && rng() < 0.24))) {
        return { action: 'BET', amount: 10 };
      }
      if ((hasDraw || primaryRank >= 13) && toCall <= 20 && potOdds <= 0.36) {
        return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
      }
      if (toCall <= 10 && rng() < 0.38) {
        return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
      }
      return { action: 'FOLD', amount: 0 };
    }

    // Zealot checked to
    if (tier >= 2) {
      if (ctx.chips <= 25 && tier >= 3 && rng() < 0.5) return { action: 'ALL_IN', amount: 0 };
      return { action: 'BET', amount: ctx.chips >= 25 && rng() < 0.6 ? 20 : 10 };
    }
    if (tier === 1 && ctx.chips >= 10) {
      return rng() < 0.8 ? { action: 'BET', amount: ctx.chips >= 25 && rng() < 0.35 ? 20 : 10 } : { action: 'CHECK', amount: 0 };
    }
    if ((hasDraw || rng() < 0.32) && ctx.chips >= 15) {
      return { action: 'BET', amount: 10 };
    }
    return { action: 'CHECK', amount: 0 };
  }

  // The Dealer (Tactician): Exploits draw tells, true pot odds, calibrated value raises & semi-bluffs
  const patDanger = ctx.phase === 'BET_2' && ctx.standPatOpponents > 0;
  const bluffBonus = (ctx.aggDraw >= 3 ? 0.14 : 0) - (ctx.aggRevealedAce ? 0.2 : 0) - (patDanger ? 0.16 : 0);

  if (toCall > 0) {
    if (tier >= 3) {
      if (canRaise && ctx.raisesThisRound < 2) {
        return { action: 'BET', amount: ctx.chips > toCall + halfPot && halfPot >= 15 ? halfPot : 10 };
      }
      return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
    }
    if (tier === 2) {
      if (canRaise && ctx.raisesThisRound === 0 && !patDanger && !ctx.aggRevealedAce && rng() < 0.55) {
        return { action: 'BET', amount: 10 };
      }
      return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
    }
    if (tier === 1) {
      if (canRaise && primaryRank >= 13 && ctx.phase === 'BET_1' && ctx.raisesThisRound === 0 && !ctx.aggRevealedAce && rng() < 0.32) {
        return { action: 'BET', amount: 10 };
      }
      if (patDanger && primaryRank < 12 && toCall >= 20) return { action: 'FOLD', amount: 0 };
      if (ctx.aggRevealedAce && primaryRank < 11 && toCall >= 20) return { action: 'FOLD', amount: 0 };
      if (potOdds <= Math.max(0.28, 0.36 + bluffBonus) || toCall <= 15) {
        return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
      }
      return { action: 'FOLD', amount: 0 };
    }
    if (hasDraw && potOdds <= 0.28 && toCall <= 15) {
      return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
    }
    if (ctx.aggDraw >= 3 && canRaise && ctx.raisesThisRound === 0 && ctx.phase === 'BET_2' && rng() < 0.18) {
      // Attack weak multi-card drawers on final street
      return { action: 'BET', amount: 10 };
    }
    if (toCall <= 10 && potOdds <= 0.2 + bluffBonus && primaryRank >= 13) {
      return { action: toCall >= ctx.chips ? 'ALL_IN' : 'CALL', amount: 0 };
    }
    return { action: 'FOLD', amount: 0 };
  }

  // Dealer checked to
  if (tier >= 3 && ctx.chips >= 10) {
    return { action: 'BET', amount: Math.min(ctx.chips, Math.max(10, Math.min(20, halfPot))) };
  }
  if (tier === 2 && ctx.chips >= 10) {
    return { action: 'BET', amount: ctx.chips >= 25 && !patDanger && rng() < 0.5 ? 20 : 10 };
  }
  if (tier === 1 && ctx.chips >= 10) {
    const betProb = patDanger ? 0.25 : ctx.bigDrawOpponents > 0 ? 0.72 : primaryRank >= 10 ? 0.65 : 0.42;
    if (rng() < betProb) {
      return { action: 'BET', amount: ctx.chips >= 25 && primaryRank >= 12 && rng() < 0.35 ? 20 : 10 };
    }
    return { action: 'CHECK', amount: 0 };
  }
  if ((hasDraw || (ctx.bigDrawOpponents > 0 && !patDanger && !ctx.oppRevealedAce)) && ctx.chips >= 20 && rng() < 0.18) {
    return { action: 'BET', amount: 10 };
  }
  return { action: 'CHECK', amount: 0 };
}
