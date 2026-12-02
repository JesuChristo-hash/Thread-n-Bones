const fs = require('fs');

// 1. Add 'BONE_STUD' to ScreenState in src/data/gameData.tsx
let gd = fs.readFileSync('src/data/gameData.tsx', 'utf8');
if (!gd.includes("'BONE_STUD'")) {
  const nextGd = gd.replace(
    /(export type ScreenState\s*=[\s\S]*?)(;)/,
    "$1\n  | 'BONE_STUD'$2"
  );
  if (nextGd === gd) throw new Error('Could not anchor ScreenState in src/data/gameData.tsx');
  fs.writeFileSync('src/data/gameData.tsx', nextGd, 'utf8');
  console.log('Added BONE_STUD to ScreenState.');
}

// 2. Create src/components/BoneStudScreen.tsx
const boneStudSrc = `import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { RitualReliquaryShell } from './BattleFlankUI';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface BoneStudScreenProps {
  onExit: () => void;
}

type Suit = 'SKULLS' | 'BLOOD' | 'THREADS' | 'BONES' | 'FOOL';

interface PokerCard {
  id: string;
  suit: Suit;
  rank: number; // 2..14 (14 = Apeiron/Ace), 15 = The Fool (Wild)
}

const SUIT_META: Record<
  Suit,
  { symbol: string; label: string; color: string; border: string }
> = {
  SKULLS: {
    symbol: '💀',
    label: 'Skulls',
    color: 'text-stone-200',
    border: 'border-stone-500/80',
  },
  BLOOD: {
    symbol: '🩸',
    label: 'Blood',
    color: 'text-red-400',
    border: 'border-red-600/80',
  },
  THREADS: {
    symbol: '🪡',
    label: 'Threads',
    color: 'text-amber-300',
    border: 'border-amber-500/80',
  },
  BONES: {
    symbol: '🦴',
    label: 'Bones',
    color: 'text-[#f3dfb8]',
    border: 'border-[#c49a5c]/80',
  },
  FOOL: {
    symbol: '🃏',
    label: 'The Fool',
    color: 'text-rose-300',
    border: 'border-rose-400',
  },
};

function rankLabel(rank: number): string {
  if (rank === 15) return 'WILD';
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

function rankTitle(rank: number): string {
  if (rank === 15) return 'The Fool';
  if (rank === 14) return 'Apeiron';
  if (rank === 13) return 'Sovereign';
  if (rank === 12) return 'Zealot';
  if (rank === 11) return 'Vessel';
  return String(rank);
}

function buildOccultDeck(): PokerCard[] {
  const suits: Exclude<Suit, 'FOOL'>[] = ['SKULLS', 'BLOOD', 'THREADS', 'BONES'];
  const deck: PokerCard[] = [];
  for (const suit of suits) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ id: \`\${suit}-\${rank}\`, suit, rank });
    }
  }
  deck.push({ id: 'FOOL-15', suit: 'FOOL', rank: 15 });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// ============================================================================
// 5-CARD POKER HAND EVALUATOR (WITH WILD FOOL SUPPORT)
// ============================================================================
interface EvaluatedHand {
  tier: number; // 9 = Five of a Kind .. 0 = High Card
  name: string;
  tiebreakers: number[];
}

function evaluateFiveNoWild(cards: PokerCard[]): EvaluatedHand {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const suits = cards.map((c) => c.suit);
  const isFlush = suits.every((s) => s === suits[0]);

  // Straight check (including A-2-3-4-5 wheel)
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
  return { tier: 0, name: \`High Card (\${rankTitle(ranks[0])})\`, tiebreakers: ranks };
}

function compareHands(a: EvaluatedHand, b: EvaluatedHand): number {
  if (a.tier !== b.tier) return a.tier - b.tier;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const diff = (a.tiebreakers[i] || 0) - (b.tiebreakers[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function evaluateHand(cards: PokerCard[]): EvaluatedHand {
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

type ModeKind = 'LOBBY' | 'SOLO' | 'ONLINE';
type HandPhase = 'BET_1' | 'DRAW' | 'BET_2' | 'SHOWDOWN' | 'BUSTED';
type SeatRole = 'HOST' | 'GUEST';

interface BroadcastPayload {
  type:
    | 'SYNC_HAND'
    | 'ACTION'
    | 'DRAW_DONE'
    | 'REQUEST_NEXT_HAND';
  deck?: PokerCard[];
  hostHand?: PokerCard[];
  guestHand?: PokerCard[];
  hostChips?: number;
  guestChips?: number;
  pot?: number;
  phase?: HandPhase;
  turn?: SeatRole;
  currentBet?: number;
  hostCommitted?: number;
  guestCommitted?: number;
  actor?: SeatRole;
  action?: 'CHECK' | 'BET' | 'CALL' | 'FOLD';
  amount?: number;
  discardIndices?: number[];
  note?: string;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return \`BONE-\${code}\`;
}

export default function BoneStudScreen({ onExit }: BoneStudScreenProps) {
  const [mode, setMode] = useState<ModeKind>('LOBBY');
  const [role, setRole] = useState<SeatRole>('HOST');
  const [roomCode, setRoomCode] = useState<string>(() => generateRoomCode());
  const [joinInput, setJoinInput] = useState<string>('');
  const [peerConnected, setPeerConnected] = useState<boolean>(false);
  const [connStatus, setConnStatus] = useState<string>('');
  const [confirmExit, setConfirmExit] = useState<boolean>(false);

  // Table state (canonical host/guest perspective; mapped to my/opp in UI)
  const [deck, setDeck] = useState<PokerCard[]>([]);
  const [hostHand, setHostHand] = useState<PokerCard[]>([]);
  const [guestHand, setGuestHand] = useState<PokerCard[]>([]);
  const [hostChips, setHostChips] = useState<number>(100);
  const [guestChips, setGuestChips] = useState<number>(100);
  const [pot, setPot] = useState<number>(0);
  const [phase, setPhase] = useState<HandPhase>('BET_1');
  const [turn, setTurn] = useState<SeatRole>('HOST');
  const [currentBet, setCurrentBet] = useState<number>(0);
  const [hostCommitted, setHostCommitted] = useState<number>(0);
  const [guestCommitted, setGuestCommitted] = useState<number>(0);
  const [actedThisRound, setActedThisRound] = useState<{ HOST: boolean; GUEST: boolean }>({
    HOST: false,
    GUEST: false,
  });

  // Draw phase tracking
  const [selectedDiscards, setSelectedDiscards] = useState<number[]>([]);
  const [hostDrew, setHostDrew] = useState<boolean>(false);
  const [guestDrew, setGuestDrew] = useState<boolean>(false);
  const [showdownBanner, setShowdownBanner] = useState<string>('');
  const [tableLog, setTableLog] = useState<string[]>([
    'Two bone piles rest upon the obsidian felt.',
  ]);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const clientIdRef = useRef<string>(Math.random().toString(36).slice(2, 10));

  const pushLog = useCallback((line: string) => {
    setTableLog((prev) => [line, ...prev].slice(0, 6));
  }, []);

  useEffect(() => {
    try {
      ChiptuneAudio.playCabin();
    } catch {}
    return () => {
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (mode === 'LOBBY') {
          onExit();
        } else {
          setConfirmExit((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [mode, onExit]);

  // Cleanup Supabase channel on unmount
  useEffect(() => {
    return () => {
      if (channelRef.current && supabase) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, []);

  const broadcast = useCallback((payload: BroadcastPayload) => {
    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'poker',
        payload,
      });
    }
  }, []);

  // ============================================================================
  // DEAL NEW HAND (HOST OR SOLO)
  // ============================================================================
  const dealNewHand = useCallback(
    (hChips: number, gChips: number, broadcastToGuest: boolean) => {
      if (hChips < 5 || gChips < 5) {
        setPhase('BUSTED');
        setShowdownBanner(
          hChips < 5 ? 'Your bone pile is exhausted.' : 'Your rival has no bones left to wager.'
        );
        return;
      }
      const freshDeck = buildOccultDeck();
      const hCards = freshDeck.slice(0, 5);
      const gCards = freshDeck.slice(5, 10);
      const remDeck = freshDeck.slice(10);
      const nextH = hChips - 5;
      const nextG = gChips - 5;

      setDeck(remDeck);
      setHostHand(hCards);
      setGuestHand(gCards);
      setHostChips(nextH);
      setGuestChips(nextG);
      setPot(10);
      setPhase('BET_1');
      setTurn('HOST');
      setCurrentBet(0);
      setHostCommitted(0);
      setGuestCommitted(0);
      setActedThisRound({ HOST: false, GUEST: false });
      setSelectedDiscards([]);
      setHostDrew(false);
      setGuestDrew(false);
      setShowdownBanner('');
      pushLog('Both players ante 5 Bones. 5 cards dealt.');
      try {
        playSound('draw');
      } catch {}

      if (broadcastToGuest) {
        broadcast({
          type: 'SYNC_HAND',
          deck: remDeck,
          hostHand: hCards,
          guestHand: gCards,
          hostChips: nextH,
          guestChips: nextG,
          pot: 10,
          phase: 'BET_1',
          turn: 'HOST',
          currentBet: 0,
          hostCommitted: 0,
          guestCommitted: 0,
          note: 'New hand dealt — 5 Bone ante posted.',
        });
      }
    },
    [broadcast, pushLog]
  );

  // ============================================================================
  // RESOLVE SHOWDOWN
  // ============================================================================
  const resolveShowdown = useCallback(
    (hCards: PokerCard[], gCards: PokerCard[], currentPot: number, hChips: number, gChips: number) => {
      const hEval = evaluateHand(hCards);
      const gEval = evaluateHand(gCards);
      const cmp = compareHands(hEval, gEval);
      setPhase('SHOWDOWN');

      if (cmp > 0) {
        setHostChips(hChips + currentPot);
        const msg = \`Host wins \${currentPot} Bones with \${hEval.name} over \${gEval.name}!\`;
        setShowdownBanner(msg);
        pushLog(msg);
        try {
          playSound('victory');
        } catch {}
      } else if (cmp < 0) {
        setGuestChips(gChips + currentPot);
        const msg = \`Rival wins \${currentPot} Bones with \${gEval.name} over \${hEval.name}!\`;
        setShowdownBanner(msg);
        pushLog(msg);
        try {
          playSound(role === 'GUEST' ? 'victory' : 'defeat');
        } catch {}
      } else {
        const half = Math.floor(currentPot / 2);
        setHostChips(hChips + half);
        setGuestChips(gChips + (currentPot - half));
        const msg = \`Split pot (\${hEval.name}) — \${half} Bones each.\`;
        setShowdownBanner(msg);
        pushLog(msg);
      }
    },
    [pushLog, role]
  );

  // ============================================================================
  // APPLY BETTING ACTION (SHARED BY LOCAL & REMOTE)
  // ============================================================================
  const applyBetAction = useCallback(
    (
      actor: SeatRole,
      action: 'CHECK' | 'BET' | 'CALL' | 'FOLD',
      betAmount = 10,
      snapshot?: {
        phase: HandPhase;
        pot: number;
        hostChips: number;
        guestChips: number;
        currentBet: number;
        hostCommitted: number;
        guestCommitted: number;
        acted: { HOST: boolean; GUEST: boolean };
        hostHand: PokerCard[];
        guestHand: PokerCard[];
      }
    ) => {
      const st = snapshot || {
        phase,
        pot,
        hostChips,
        guestChips,
        currentBet,
        hostCommitted,
        guestCommitted,
        acted: actedThisRound,
        hostHand,
        guestHand,
      };
      const other: SeatRole = actor === 'HOST' ? 'GUEST' : 'HOST';
      const actorName = actor === role ? 'You' : mode === 'SOLO' ? 'The Dealer' : 'Rival';

      if (action === 'FOLD') {
        setPhase('SHOWDOWN');
        if (actor === 'HOST') {
          setGuestChips(st.guestChips + st.pot);
        } else {
          setHostChips(st.hostChips + st.pot);
        }
        const msg = \`\${actorName} folded. \${st.pot} Bones awarded.\`;
        setShowdownBanner(msg);
        pushLog(msg);
        try {
          playSound('sacrifice');
        } catch {}
        return;
      }

      if (action === 'BET') {
        const chipsAvail = actor === 'HOST' ? st.hostChips : st.guestChips;
        const wager = Math.min(chipsAvail, betAmount);
        if (wager <= 0) return;

        const nextHChips = actor === 'HOST' ? st.hostChips - wager : st.hostChips;
        const nextGChips = actor === 'GUEST' ? st.guestChips - wager : st.guestChips;
        const nextHComm = actor === 'HOST' ? st.hostCommitted + wager : st.hostCommitted;
        const nextGComm = actor === 'GUEST' ? st.guestCommitted + wager : st.guestCommitted;
        const nextPot = st.pot + wager;
        const nextBet = Math.max(nextHComm, nextGComm);

        setHostChips(nextHChips);
        setGuestChips(nextGChips);
        setHostCommitted(nextHComm);
        setGuestCommitted(nextGComm);
        setPot(nextPot);
        setCurrentBet(nextBet);
        setActedThisRound({ HOST: actor === 'HOST', GUEST: actor === 'GUEST' });
        setTurn(other);
        pushLog(\`\${actorName} wagered \${wager} Bones.\`);
        try {
          playSound('bone');
        } catch {}
        return;
      }

      if (action === 'CALL') {
        const myComm = actor === 'HOST' ? st.hostCommitted : st.guestCommitted;
        const toCall = Math.max(0, st.currentBet - myComm);
        const chipsAvail = actor === 'HOST' ? st.hostChips : st.guestChips;
        const paid = Math.min(chipsAvail, toCall);

        const nextHChips = actor === 'HOST' ? st.hostChips - paid : st.hostChips;
        const nextGChips = actor === 'GUEST' ? st.guestChips - paid : st.guestChips;
        const nextPot = st.pot + paid;

        setHostChips(nextHChips);
        setGuestChips(nextGChips);
        setPot(nextPot);
        setCurrentBet(0);
        setHostCommitted(0);
        setGuestCommitted(0);
        setActedThisRound({ HOST: false, GUEST: false });
        pushLog(\`\${actorName} called \${paid} Bones.\`);
        try {
          playSound('bone');
        } catch {}

        if (st.phase === 'BET_1') {
          setPhase('DRAW');
          setTurn('HOST');
          pushLog('Draw Phase: select up to 3 cards to discard.');
        } else {
          resolveShowdown(st.hostHand, st.guestHand, nextPot, nextHChips, nextGChips);
        }
        return;
      }

      if (action === 'CHECK') {
        const nextActed = { ...st.acted, [actor]: true };
        pushLog(\`\${actorName} checked.\`);
        if (nextActed.HOST && nextActed.GUEST) {
          setCurrentBet(0);
          setHostCommitted(0);
          setGuestCommitted(0);
          setActedThisRound({ HOST: false, GUEST: false });
          if (st.phase === 'BET_1') {
            setPhase('DRAW');
            setTurn('HOST');
            pushLog('Both checked — Draw Phase begins.');
          } else {
            resolveShowdown(st.hostHand, st.guestHand, st.pot, st.hostChips, st.guestChips);
          }
        } else {
          setActedThisRound(nextActed);
          setTurn(other);
        }
      }
    },
    [
      actedThisRound,
      currentBet,
      guestChips,
      guestCommitted,
      guestHand,
      hostChips,
      hostCommitted,
      hostHand,
      mode,
      phase,
      pot,
      pushLog,
      resolveShowdown,
      role,
    ]
  );

  // ============================================================================
  // APPLY DRAW PHASE (DISCARD & REPLACE UP TO 3 CARDS)
  // ============================================================================
  const applyDraw = useCallback(
    (
      actor: SeatRole,
      discardIndices: number[],
      snapshot?: {
        deck: PokerCard[];
        hostHand: PokerCard[];
        guestHand: PokerCard[];
        hostDrew: boolean;
        guestDrew: boolean;
      }
    ) => {
      const st = snapshot || { deck, hostHand, guestHand, hostDrew, guestDrew };
      const curDeck = [...st.deck];
      const targetHand = [...(actor === 'HOST' ? st.hostHand : st.guestHand)];
      const cleanIdx = Array.from(new Set(discardIndices))
        .filter((i) => i >= 0 && i < 5)
        .slice(0, 3);

      for (const idx of cleanIdx) {
        const drawn = curDeck.shift();
        if (drawn) targetHand[idx] = drawn;
      }

      const nextHHand = actor === 'HOST' ? targetHand : st.hostHand;
      const nextGHand = actor === 'GUEST' ? targetHand : st.guestHand;
      const nextHDrew = actor === 'HOST' ? true : st.hostDrew;
      const nextGDrew = actor === 'GUEST' ? true : st.guestDrew;

      setDeck(curDeck);
      setHostHand(nextHHand);
      setGuestHand(nextGHand);
      setHostDrew(nextHDrew);
      setGuestDrew(nextGDrew);

      const actorName = actor === role ? 'You' : mode === 'SOLO' ? 'The Dealer' : 'Rival';
      pushLog(
        cleanIdx.length === 0
          ? \`\${actorName} stood pat.\`
          : \`\${actorName} discarded \${cleanIdx.length} card\${cleanIdx.length === 1 ? '' : 's'}.\`
      );
      try {
        playSound('draw');
      } catch {}

      if (nextHDrew && nextGDrew) {
        setPhase('BET_2');
        setTurn('HOST');
        setCurrentBet(0);
        setHostCommitted(0);
        setGuestCommitted(0);
        setActedThisRound({ HOST: false, GUEST: false });
        pushLog('Final Betting Round.');
      }
    },
    [deck, guestDrew, guestHand, hostDrew, hostHand, mode, pushLog, role]
  );

  // ============================================================================
  // SOLO BOT ("THE DEALER") AUTOMATION
  // ============================================================================
  useEffect(() => {
    if (mode !== 'SOLO') return;
    if (phase === 'SHOWDOWN' || phase === 'BUSTED' || phase === 'LOBBY') return;

    if (phase === 'DRAW' && !guestDrew) {
      const timer = setTimeout(() => {
        // Dealer keeps pairs/trips/high cards & discards the rest (up to 3)
        const freq = new Map<number, number>();
        for (const c of guestHand) freq.set(c.rank, (freq.get(c.rank) || 0) + 1);
        const discards: number[] = [];
        guestHand.forEach((c, idx) => {
          const count = freq.get(c.rank) || 1;
          if (count === 1 && c.rank < 12 && discards.length < 3) {
            discards.push(idx);
          }
        });
        applyDraw('GUEST', discards);
      }, 650);
      return () => clearTimeout(timer);
    }

    if ((phase === 'BET_1' || phase === 'BET_2') && turn === 'GUEST') {
      const timer = setTimeout(() => {
        const evalHand = evaluateHand(guestHand);
        const toCall = Math.max(0, currentBet - guestCommitted);
        if (toCall > 0) {
          if (evalHand.tier === 0 && toCall >= 15 && Math.random() < 0.35) {
            applyBetAction('GUEST', 'FOLD');
          } else {
            applyBetAction('GUEST', 'CALL');
          }
        } else if (evalHand.tier >= 1 && guestChips >= 10 && Math.random() < 0.65) {
          applyBetAction('GUEST', 'BET', 10);
        } else {
          applyBetAction('GUEST', 'CHECK');
        }
      }, 750);
      return () => clearTimeout(timer);
    }
  }, [
    mode,
    phase,
    turn,
    guestDrew,
    guestHand,
    currentBet,
    guestCommitted,
    guestChips,
    applyBetAction,
    applyDraw,
  ]);

  // ============================================================================
  // SUPABASE REALTIME ROOM PAIRING (HOST / JOIN)
  // ============================================================================
  const connectToRoom = (code: string, seat: SeatRole) => {
    if (!supabase) {
      setConnStatus('Supabase keys missing in .env — use Solo vs. Dealer.');
      return;
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const cleanCode = code.trim().toUpperCase();
    setRoomCode(cleanCode);
    setRole(seat);
    setMode('ONLINE');
    setPeerConnected(false);
    setConnStatus(\`Tuning ritual channel \${cleanCode}...\`);

    const ch = supabase.channel(\`bone-stud:\${cleanCode}\`, {
      config: {
        broadcast: { self: false },
        presence: { key: \`\${seat}-\${clientIdRef.current}\` },
      },
    });

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState();
      const keys = Object.keys(state);
      const hasHost = keys.some((k) => k.startsWith('HOST-'));
      const hasGuest = keys.some((k) => k.startsWith('GUEST-'));
      const bothReady = hasHost && hasGuest;
      setPeerConnected(bothReady);
      if (bothReady) {
        setConnStatus('Rival seated at the table.');
        if (seat === 'HOST') {
          dealNewHand(100, 100, true);
        }
      } else {
        setConnStatus(
          seat === 'HOST'
            ? \`Share code \${cleanCode} — awaiting rival...\`
            : \`Joining \${cleanCode} — awaiting host...\`
        );
      }
    });

    ch.on('broadcast', { event: 'poker' }, ({ payload }: { payload: BroadcastPayload }) => {
      if (!payload) return;
      if (payload.type === 'SYNC_HAND') {
        if (payload.deck) setDeck(payload.deck);
        if (payload.hostHand) setHostHand(payload.hostHand);
        if (payload.guestHand) setGuestHand(payload.guestHand);
        if (typeof payload.hostChips === 'number') setHostChips(payload.hostChips);
        if (typeof payload.guestChips === 'number') setGuestChips(payload.guestChips);
        if (typeof payload.pot === 'number') setPot(payload.pot);
        if (payload.phase) setPhase(payload.phase);
        if (payload.turn) setTurn(payload.turn);
        setCurrentBet(payload.currentBet || 0);
        setHostCommitted(payload.hostCommitted || 0);
        setGuestCommitted(payload.guestCommitted || 0);
        setActedThisRound({ HOST: false, GUEST: false });
        setSelectedDiscards([]);
        setHostDrew(false);
        setGuestDrew(false);
        setShowdownBanner('');
        if (payload.note) pushLog(payload.note);
      } else if (payload.type === 'ACTION' && payload.actor && payload.action) {
        applyBetAction(payload.actor, payload.action, payload.amount || 10);
      } else if (payload.type === 'DRAW_DONE' && payload.actor) {
        applyDraw(payload.actor, payload.discardIndices || []);
      } else if (payload.type === 'REQUEST_NEXT_HAND' && seat === 'HOST') {
        dealNewHand(
          typeof payload.hostChips === 'number' ? payload.hostChips : hostChips,
          typeof payload.guestChips === 'number' ? payload.guestChips : guestChips,
          true
        );
      }
    });

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({ seat, joinedAt: Date.now() });
      }
    });

    channelRef.current = ch;
  };

  const startSoloTable = () => {
    setMode('SOLO');
    setRole('HOST');
    setPeerConnected(true);
    setHostChips(100);
    setGuestChips(100);
    dealNewHand(100, 100, false);
  };

  // Player actions
  const handlePlayerBetAction = (action: 'CHECK' | 'BET' | 'CALL' | 'FOLD', amount = 10) => {
    if (turn !== role) return;
    applyBetAction(role, action, amount);
    if (mode === 'ONLINE') {
      broadcast({ type: 'ACTION', actor: role, action, amount });
    }
  };

  const handlePlayerConfirmDraw = () => {
    const alreadyDrew = role === 'HOST' ? hostDrew : guestDrew;
    if (phase !== 'DRAW' || alreadyDrew) return;
    applyDraw(role, selectedDiscards);
    if (mode === 'ONLINE') {
      broadcast({ type: 'DRAW_DONE', actor: role, discardIndices: selectedDiscards });
    }
    setSelectedDiscards([]);
  };

  const handleNextHand = () => {
    if (mode === 'SOLO' || role === 'HOST') {
      dealNewHand(hostChips, guestChips, mode === 'ONLINE');
    } else {
      broadcast({ type: 'REQUEST_NEXT_HAND', hostChips, guestChips });
    }
  };

  const myHand = role === 'HOST' ? hostHand : guestHand;
  const oppHand = role === 'HOST' ? guestHand : hostHand;
  const myChips = role === 'HOST' ? hostChips : guestChips;
  const oppChips = role === 'HOST' ? guestChips : hostChips;
  const myCommitted = role === 'HOST' ? hostCommitted : guestCommitted;
  const myDrew = role === 'HOST' ? hostDrew : guestDrew;
  const toCall = Math.max(0, currentBet - myCommitted);
  const myEval = myHand.length === 5 ? evaluateHand(myHand) : null;
  const oppEval = oppHand.length === 5 ? evaluateHand(oppHand) : null;
  const revealOpp = phase === 'SHOWDOWN' || phase === 'BUSTED';

  return (
    <div className="relative w-full h-full bg-[#080506] text-[#f2e8d5] font-mono select-none overflow-hidden flex flex-col">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(107,15,18,0.34) 0%, rgba(20,5,6,0.88) 58%, #050304 100%)',
        }}
      />

      {/* Top Bar */}
      <div className="relative z-20 flex items-center justify-between gap-3 px-6 py-2.5 bg-[#0d0708]/92 border-b border-[#4a2628]/80 shrink-0">
        <div>
          <div className="text-[8.5px] uppercase tracking-[0.28em] text-[#c49a5c]">
            Secret Parlor · 5-Card Draw · Wild Fool
          </div>
          <h2 className="font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.22em] text-[#f5e6c8]">
            Bone Stud
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {mode === 'ONLINE' && (
            <div className="px-3 py-1 bg-[#160c0e] border border-[#7c5c3e] text-[10px] text-[#f4d78b]">
              Room: <span className="font-bold tracking-widest">{roomCode}</span> ·{' '}
              {peerConnected ? 'Connected' : 'Waiting...'}
            </div>
          )}
          <button
            type="button"
            onClick={() => (mode === 'LOBBY' ? onExit() : setConfirmExit(true))}
            className="px-3 py-1.5 bg-[#110c0e] hover:bg-[#1e1518] border border-stone-700 hover:border-stone-400 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-300 hover:text-white cursor-pointer"
          >
            Altar [ESC]
          </button>
        </div>
      </div>

      {/* =====================================================================
          LOBBY: SOLO DEALER OR SUPABASE REALTIME ROOM PAIRING
         ===================================================================== */}
      {mode === 'LOBBY' && (
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-6">
          <RitualReliquaryShell variant="crimson" className="w-full max-w-2xl p-7">
            <div className="relative z-10 text-center">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.3em] text-[#e2be7d]">
                ◆ Hidden Back-Room Table ◆
              </div>
              <h3 className="font-['Cinzel',_serif] text-2xl font-black uppercase tracking-[0.2em] text-[#f5e6c8] mt-1">
                Wager Your Bones
              </h3>
              <p className="text-xs text-[#bfa992] max-w-lg mx-auto mt-2 leading-relaxed">
                Five-card draw dealt from a 53-card occult deck: Skulls, Blood, Threads, Bones, and{' '}
                <span className="text-rose-300 font-bold">The Fool</span> (wild). Ante 5 Bones, bet,
                discard up to 3, and claim the pot.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                {/* Solo vs Dealer */}
                <div className="p-4 bg-[#120a0b]/92 border border-[#6e5238]/85 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-amber-300">
                      Solo Table
                    </div>
                    <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
                      Face The Dealer
                    </div>
                    <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
                      Immediate offline table against the house AI. No network keys required.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startSoloTable}
                    className="mt-4 w-full py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                  >
                    Sit at Solo Table
                  </button>
                </div>

                {/* 2-Player Online Room */}
                <div className="p-4 bg-[#12090a]/92 border border-red-900/80 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-red-400">
                        2-Player Link
                      </span>
                      <span
                        className={\`text-[9px] px-1.5 py-0.5 border \${
                          isSupabaseConfigured
                            ? 'border-emerald-600/80 text-emerald-300 bg-emerald-950/50'
                            : 'border-amber-700/80 text-amber-300 bg-amber-950/40'
                        }\`}
                      >
                        {isSupabaseConfigured ? 'Relay Ready' : 'Needs .env Keys'}
                      </span>
                    </div>
                    <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
                      Private Bone Room
                    </div>
                    <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
                      Host a 4-character room code or enter a rival&apos;s code to play live.
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    <button
                      type="button"
                      onClick={() => connectToRoom(generateRoomCode(), 'HOST')}
                      className="w-full py-2 bg-[#230e10] hover:bg-[#331417] border border-red-700/85 font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.16em] text-red-100 cursor-pointer"
                    >
                      Host New Room
                    </button>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        maxLength={9}
                        placeholder="BONE-XXXX"
                        value={joinInput}
                        onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                        className="flex-1 bg-[#090506] border border-[#4a2b2e] px-2.5 py-1.5 text-xs text-[#f5e6c8] placeholder-[#6f5d5f] uppercase tracking-widest focus:outline-none focus:border-[#c49a5c]"
                      />
                      <button
                        type="button"
                        disabled={joinInput.trim().length < 4}
                        onClick={() => connectToRoom(joinInput, 'GUEST')}
                        className="px-3.5 py-1.5 bg-[#1b1112] hover:bg-[#2a191b] disabled:opacity-40 border border-[#b08749] font-['Cinzel',_serif] text-[10.5px] font-bold uppercase tracking-wider text-[#f3dfb8] cursor-pointer"
                      >
                        Join
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {connStatus && (
                <div className="mt-4 text-xs text-amber-300 font-bold">{connStatus}</div>
              )}
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* =====================================================================
          ACTIVE POKER TABLE (SOLO OR ONLINE)
         ===================================================================== */}
      {mode !== 'LOBBY' && (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-8 py-4">
          {/* Waiting for Guest Banner */}
          {mode === 'ONLINE' && !peerConnected ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#c49a5c]">
                ◆ Ritual Channel Open ◆
              </div>
              <div className="font-['Cinzel',_serif] text-3xl font-black tracking-[0.25em] text-[#fef0c7] px-6 py-3 bg-[#140a0c] border border-[#c49a5c]">
                {roomCode}
              </div>
              <p className="text-xs text-[#bfa992]">
                {connStatus || 'Share this room code with your opponent to deal the first hand.'}
              </p>
            </div>
          ) : (
            <>
              {/* TOP: RIVAL HAND & STACK */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-4 text-xs">
                  <span className="font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-red-300">
                    {mode === 'SOLO' ? 'The Dealer' : 'Rival'}
                  </span>
                  <span className="px-2.5 py-0.5 bg-[#160b0c] border border-red-900/80 text-red-200 font-bold">
                    🦴 {oppChips} Bones
                  </span>
                  {revealOpp && oppEval && (
                    <span className="px-2.5 py-0.5 bg-red-950/80 border border-red-500 text-amber-200 font-bold">
                      {oppEval.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center gap-3">
                  {oppHand.map((card, i) => {
                    const meta = SUIT_META[card.suit];
                    return revealOpp ? (
                      <div
                        key={\`opp-\${card.id}-\${i}\`}
                        className={\`w-24 h-34 bg-gradient-to-b from-[#1a1112] to-[#0d0809] border-2 \${meta.border} p-2.5 flex flex-col justify-between shadow-[0_10px_24px_rgba(0,0,0,0.9)]\`}
                      >
                        <div className={\`text-left font-black text-sm \${meta.color}\`}>
                          {rankLabel(card.rank)} {meta.symbol}
                        </div>
                        <div className="text-center text-3xl">{meta.symbol}</div>
                        <div className="text-[9px] text-center uppercase tracking-wider text-[#bfa992]">
                          {rankTitle(card.rank)}
                        </div>
                      </div>
                    ) : (
                      <div
                        key={\`opp-back-\${i}\`}
                        className="w-24 h-34 bg-gradient-to-b from-[#1d0a0c] to-[#0d0506] border-2 border-[#5c2b2f] p-2 flex items-center justify-center shadow-[0_10px_24px_rgba(0,0,0,0.9)]"
                      >
                        <div className="w-full h-full border border-dashed border-[#8a3f45]/50 flex items-center justify-center text-red-500/45 font-['Cinzel',_serif] text-lg font-black">
                          ✦
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* CENTER: POT, SHOWDOWN BANNER & CHRONICLE */}
              <div className="my-2 flex items-center justify-between gap-6 max-w-5xl w-full mx-auto">
                <div className="flex-1 p-3 bg-[#100809]/90 border border-[#4a282a] text-center">
                  <div className="text-[9px] uppercase tracking-[0.26em] text-[#b89f82]">
                    Table Pot
                  </div>
                  <div className="font-['Cinzel',_serif] text-2xl font-black text-[#f4d78b] mt-0.5">
                    🦴 {pot} Bones
                  </div>
                  <div className="text-[10px] text-[#d6c2a5] mt-0.5">
                    {showdownBanner
                      ? showdownBanner
                      : phase === 'DRAW'
                        ? myDrew
                          ? 'Waiting for rival draw...'
                          : 'Select up to 3 cards to discard & redraw'
                        : turn === role
                          ? toCall > 0
                            ? \`Your turn — \${toCall} Bones to call\`
                            : 'Your turn — Check or Wager'
                          : 'Awaiting rival wager...'}
                  </div>
                </div>

                <div className="w-80 p-2.5 bg-[#0a0607]/92 border border-[#381f21] text-[10px] text-[#d8c7ae] space-y-1">
                  <div className="text-[8.5px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-red-400/85">
                    Parlor Ledger
                  </div>
                  {tableLog.map((line, i) => (
                    <div key={i} className={i === 0 ? 'text-[#fef0c7] font-bold truncate' : 'opacity-75 truncate'}>
                      › {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* BOTTOM: YOUR HAND & CONTROLS */}
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center justify-center gap-3">
                  {myHand.map((card, idx) => {
                    const meta = SUIT_META[card.suit];
                    const isDiscarding = phase === 'DRAW' && selectedDiscards.includes(idx);
                    return (
                      <button
                        key={\`my-\${card.id}-\${idx}\`}
                        type="button"
                        disabled={phase !== 'DRAW' || myDrew}
                        onClick={() => {
                          setSelectedDiscards((prev) =>
                            prev.includes(idx)
                              ? prev.filter((i) => i !== idx)
                              : prev.length < 3
                                ? [...prev, idx]
                                : prev
                          );
                        }}
                        className={\`w-28 h-38 bg-gradient-to-b from-[#1e1413] to-[#0f0909] border-2 p-3 flex flex-col justify-between transition-all cursor-pointer disabled:cursor-default shadow-[0_12px_26px_rgba(0,0,0,0.92)] \${
                          isDiscarding
                            ? '-translate-y-4 border-red-400 ring-2 ring-red-500/50'
                            : \`\${meta.border} hover:-translate-y-1.5\`
                        }\`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className={\`font-black text-base \${meta.color}\`}>
                            {rankLabel(card.rank)}
                          </span>
                          <span className="text-base">{meta.symbol}</span>
                        </div>

                        <div className="text-center text-4xl my-auto">{meta.symbol}</div>

                        <div className="w-full text-center">
                          <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#f5e6c8]">
                            {rankTitle(card.rank)}
                          </div>
                          {isDiscarding && (
                            <div className="mt-0.5 text-[8.5px] font-black uppercase text-red-400">
                              DISCARD
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <span className="px-3 py-1.5 bg-[#140c0b] border border-[#7c5c3e] text-xs font-bold text-[#fef0c7]">
                    🦴 {myChips} Bones
                  </span>

                  {myEval && (
                    <span className="px-3 py-1.5 bg-[#18100d] border border-[#b08749] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-wider text-amber-300">
                      {myEval.name}
                    </span>
                  )}

                  {(phase === 'BET_1' || phase === 'BET_2') && turn === role && (
                    <>
                      {toCall === 0 ? (
                        <button
                          type="button"
                          onClick={() => handlePlayerBetAction('CHECK')}
                          className="px-4 py-1.5 bg-[#191214] hover:bg-[#281d20] border border-stone-500 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-wider text-stone-100 cursor-pointer"
                        >
                          Check
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePlayerBetAction('CALL')}
                          className="px-4 py-1.5 bg-[#261611] hover:bg-[#382018] border border-amber-400 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-wider text-amber-200 cursor-pointer"
                        >
                          Call {Math.min(myChips, toCall)}
                        </button>
                      )}

                      {myChips >= 10 && (
                        <button
                          type="button"
                          onClick={() => handlePlayerBetAction('BET', 10)}
                          className="px-4 py-1.5 bg-[#2e1113] hover:bg-[#44181b] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-wider text-[#fef0c7] cursor-pointer"
                        >
                          Bet +10 Bones
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handlePlayerBetAction('FOLD')}
                        className="px-4 py-1.5 bg-[#16090a] hover:bg-[#260e10] border border-red-800 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-wider text-red-300 cursor-pointer"
                      >
                        Fold
                      </button>
                    </>
                  )}

                  {phase === 'DRAW' && !myDrew && (
                    <button
                      type="button"
                      onClick={handlePlayerConfirmDraw}
                      className="px-5 py-1.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                    >
                      {selectedDiscards.length === 0
                        ? 'Stand Pat (Keep 5)'
                        : \`Discard & Draw \${selectedDiscards.length}\`}
                    </button>
                  )}

                  {phase === 'SHOWDOWN' && (
                    <button
                      type="button"
                      onClick={handleNextHand}
                      className="px-5 py-1.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#f4d78b] font-['Cinzel',_serif] text-xs font-black uppercase tracking-[0.2em] text-[#fef0c7] cursor-pointer"
                    >
                      Deal Next Hand (Ante 5)
                    </button>
                  )}

                  {phase === 'BUSTED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setHostChips(100);
                        setGuestChips(100);
                        dealNewHand(100, 100, mode === 'ONLINE');
                      }}
                      className="px-5 py-1.5 bg-[#2b1113] hover:bg-[#3d171a] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                    >
                      Restack 100 Bones
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {confirmExit && (
        <div
          onClick={() => setConfirmExit(false)}
          className="absolute inset-0 z-50 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 text-center"
          >
            <div className="relative z-10">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.28em] text-[#e2be7d]">
                ◆ Leave the Parlor? ◆
              </div>
              <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.18em] text-[#f5e6c8] mt-1">
                Cash Out &amp; Return?
              </h3>
              <p className="text-xs text-[#bfa992] mt-2">
                Your current table session will close and return you to the title altar.
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmExit(false);
                    onExit();
                  }}
                  className="px-5 py-2 bg-[#2d1012] hover:bg-[#421619] border border-red-500 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-red-100 cursor-pointer"
                >
                  Leave Table
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="px-5 py-2 bg-[#161012] hover:bg-[#241a1d] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                >
                  Stay [ESC]
                </button>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}
    </div>
  );
}
`;

fs.writeFileSync('src/components/BoneStudScreen.tsx', boneStudSrc, 'utf8');
console.log('Created src/components/BoneStudScreen.tsx');

// 3. Add secret entry trigger to src/components/SplashScreen.tsx
//    (3 rapid clicks on the '&' glyph in THREAD & BONES, or Ctrl+Shift+P)
let splash = fs.readFileSync('src/components/SplashScreen.tsx', 'utf8');
if (!splash.includes("'BONE_STUD'")) {
  const stateHookAnchor = "const [pentagramReady, setPentagramReady] = React.useState(false);";
  if (!splash.includes(stateHookAnchor)) {
    throw new Error('Could not anchor pentagramReady state in SplashScreen.tsx');
  }
  splash = splash.replace(
    stateHookAnchor,
    `${stateHookAnchor}
  const secretClicksRef = React.useRef<number[]>([]);
  const triggerSecretBoneStud = React.useCallback(() => {
    try { playSound('bone'); } catch {}
    setAudioEnabled(true);
    setScreen('BONE_STUD');
  }, [setAudioEnabled, setScreen]);

  React.useEffect(() => {
    const onSecretShortcut = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        triggerSecretBoneStud();
      }
    };
    window.addEventListener('keydown', onSecretShortcut);
    return () => window.removeEventListener('keydown', onSecretShortcut);
  }, [triggerSecretBoneStud]);`
  );

  const ampersandAnchor = "{/* & (Centered) */}\n  <pre ";
  if (!splash.includes(ampersandAnchor)) {
    throw new Error('Could not anchor & glyph in SplashScreen.tsx');
  }
  splash = splash.replace(
    ampersandAnchor,
    `{/* & (Centered — Secret 3-Click Bone Stud Entry) */}
  <pre 
    onClick={(e) => {
      e.stopPropagation();
      const now = Date.now();
      const recent = secretClicksRef.current.filter((t) => now - t < 1800);
      recent.push(now);
      secretClicksRef.current = recent;
      if (recent.length >= 3) {
        secretClicksRef.current = [];
        triggerSecretBoneStud();
      } else if (introPhase === 'title' && !showDiscordPrompt && !showContinueModal) {
        setIntroPhase('menu');
      }
    }}
    `
  );

  fs.writeFileSync('src/components/SplashScreen.tsx', splash, 'utf8');
  console.log('Added hidden Bone Stud entry to SplashScreen.tsx');
}

// 4. Wire BoneStudScreen route & hotkey exclusions into src/App.tsx
let app = fs.readFileSync('src/App.tsx', 'utf8');
if (!app.includes('BoneStudScreen')) {
  const arenaImpAnchor = "const CreatureArenaScreen = React.lazy(() => import('./components/CreatureArenaScreen'));";
  if (!app.includes(arenaImpAnchor)) {
    throw new Error('Could not anchor CreatureArenaScreen import in src/App.tsx');
  }
  app = app.replace(
    arenaImpAnchor,
    `${arenaImpAnchor}\nconst BoneStudScreen = React.lazy(() => import('./components/BoneStudScreen'));`
  );

  const arenaRenderAnchor = /(\{screen === 'CREATURE_ARENA' && \([\s\S]*?<\/React\.Suspense>\s*\)\})/;
  if (!arenaRenderAnchor.test(app)) {
    throw new Error('Could not anchor CREATURE_ARENA render block in src/App.tsx');
  }
  app = app.replace(
    arenaRenderAnchor,
    `$1

      {screen === 'BONE_STUD' && (
        <React.Suspense fallback={null}>
          <BoneStudScreen onExit={() => setScreen('SPLASH')} />
        </React.Suspense>
      )}`
  );

  app = app
    .replace(
      "s.screen !== 'FIRST_PERSON_TEST') {",
      "s.screen !== 'FIRST_PERSON_TEST' && s.screen !== 'BONE_STUD') {"
    )
    .replace(
      "s.screen !== 'FIRST_PERSON_TEST' &&",
      "s.screen !== 'FIRST_PERSON_TEST' &&\n          s.screen !== 'BONE_STUD' &&"
    );

  fs.writeFileSync('src/App.tsx', app, 'utf8');
  console.log('Wired BoneStudScreen route and hotkey exclusions into src/App.tsx');
}
