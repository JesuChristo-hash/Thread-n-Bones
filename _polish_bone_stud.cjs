const fs = require('fs');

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

const BASE = (import.meta as any).env?.BASE_URL || './';

const SUIT_META: Record<
  Suit,
  {
    symbol: string;
    label: string;
    color: string;
    accentHex: string;
    border: string;
    glow: string;
  }
> = {
  SKULLS: {
    symbol: '💀',
    label: 'Skulls',
    color: 'text-[#e8e2d9]',
    accentHex: '#a8a29e',
    border: 'border-[#78716c]',
    glow: 'rgba(168,162,158,0.22)',
  },
  BLOOD: {
    symbol: '🩸',
    label: 'Blood',
    color: 'text-[#f87171]',
    accentHex: '#dc2626',
    border: 'border-[#991b1b]',
    glow: 'rgba(220,38,38,0.28)',
  },
  THREADS: {
    symbol: '🪡',
    label: 'Threads',
    color: 'text-[#fbbf24]',
    accentHex: '#d97706',
    border: 'border-[#b45309]',
    glow: 'rgba(217,119,6,0.26)',
  },
  BONES: {
    symbol: '🦴',
    label: 'Bones',
    color: 'text-[#f3dfb8]',
    accentHex: '#c49a5c',
    border: 'border-[#9a743c]',
    glow: 'rgba(196,154,92,0.25)',
  },
  FOOL: {
    symbol: '🃏',
    label: 'The Fool',
    color: 'text-[#fda4af]',
    accentHex: '#f43f5e',
    border: 'border-[#e11d48]',
    glow: 'rgba(244,63,94,0.36)',
  },
};

function rankLabel(rank: number): string {
  if (rank === 15) return '★';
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
  return \`\${rank} of \`;
}

function getCourtArtUrl(rank: number): string | null {
  if (rank === 15) return \`\${BASE}assets/text/jokerstamp.png\`;
  if (rank === 14) return \`\${BASE}assets/text/pentagram.png\`;
  if (rank === 13) return \`\${BASE}assets/text/bone-lord-final-boss.png\`;
  if (rank === 12) return \`\${BASE}assets/text/zealot.png\`;
  if (rank === 11) return \`\${BASE}assets/text/effigy.png\`;
  return null;
}

// Pip coordinates (x%, y%) for ranks 2..10 so numbered cards look like real playing cards
const PIP_LAYOUTS: Record<number, Array<[number, number, boolean?]>> = {
  2: [
    [50, 24],
    [50, 76, true],
  ],
  3: [
    [50, 22],
    [50, 50],
    [50, 78, true],
  ],
  4: [
    [32, 24],
    [68, 24],
    [32, 76, true],
    [68, 76, true],
  ],
  5: [
    [32, 24],
    [68, 24],
    [50, 50],
    [32, 76, true],
    [68, 76, true],
  ],
  6: [
    [32, 22],
    [68, 22],
    [32, 50],
    [68, 50],
    [32, 78, true],
    [68, 78, true],
  ],
  7: [
    [32, 22],
    [68, 22],
    [50, 36],
    [32, 50],
    [68, 50],
    [32, 78, true],
    [68, 78, true],
  ],
  8: [
    [32, 22],
    [68, 22],
    [50, 36],
    [32, 50],
    [68, 50],
    [50, 64, true],
    [32, 78, true],
    [68, 78, true],
  ],
  9: [
    [32, 20],
    [68, 20],
    [32, 40],
    [68, 40],
    [50, 50],
    [32, 60, true],
    [68, 60, true],
    [32, 80, true],
    [68, 80, true],
  ],
  10: [
    [32, 20],
    [68, 20],
    [50, 30],
    [32, 40],
    [68, 40],
    [32, 60, true],
    [68, 60, true],
    [50, 70, true],
    [32, 80, true],
    [68, 80, true],
  ],
};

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
  tier: number;
  name: string;
  tiebreakers: number[];
}

function evaluateFiveNoWild(cards: PokerCard[]): EvaluatedHand {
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
      ? 'Apeiron'
      : ranks[0] === 13
        ? 'Sovereign'
        : ranks[0] === 12
          ? 'Zealot'
          : ranks[0] === 11
            ? 'Vessel'
            : String(ranks[0]);
  return { tier: 0, name: \`High Card (\${highTitle})\`, tiebreakers: ranks };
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

// ============================================================================
// ORNATE OCCULT PLAYING CARD COMPONENT (3D FLIP + SLATE/CLOTH TEXTURES)
// ============================================================================
function OccultPokerCardView({
  card,
  faceUp,
  isSelected = false,
  isFresh = false,
  dealDelayMs = 0,
  disabled = false,
  onClick,
  size = 'lg',
}: {
  card?: PokerCard;
  faceUp: boolean;
  isSelected?: boolean;
  isFresh?: boolean;
  dealDelayMs?: number;
  disabled?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'lg';
}) {
  const meta = card ? SUIT_META[card.suit] : SUIT_META.BONES;
  const courtUrl = card ? getCourtArtUrl(card.rank) : null;
  const pips = card && card.rank >= 2 && card.rank <= 10 ? PIP_LAYOUTS[card.rank] : null;
  const dims = size === 'lg' ? 'w-[126px] h-[178px]' : 'w-[104px] h-[148px]';

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      style={{
        perspective: '900px',
        animation: \`choiceCardDeal 0.38s cubic-bezier(0.16, 1, 0.3, 1) \${dealDelayMs}ms both\`,
      }}
      className={\`group relative \${dims} bg-transparent border-0 p-0 focus:outline-none transition-transform duration-200 \${
        onClick && !disabled ? 'cursor-pointer hover:-translate-y-2' : 'cursor-default'
      } \${isSelected ? '-translate-y-5 scale-[1.03]' : ''}\`}
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)',
          transform: faceUp ? 'rotateY(0deg)' : 'rotateY(180deg)',
          boxShadow: isSelected
            ? '0 18px 34px rgba(0,0,0,0.96), 0 0 22px rgba(239,68,68,0.45)'
            : \`0 12px 26px rgba(0,0,0,0.92), 0 0 14px \${faceUp ? meta.glow : 'rgba(0,0,0,0.6)'}\`,
        }}
        className="relative w-full h-full"
      >
        {/* FRONT FACE (SLATE TABLET + CORNER FILIGREE + PIPS / COURT ART) */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            backgroundImage: \`linear-gradient(180deg, rgba(16,11,12,0.84) 0%, rgba(10,7,8,0.92) 100%), url(\${BASE}assets/text/slate.jpg)\`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          className={\`absolute inset-0 border-2 rounded-[3px] overflow-hidden flex flex-col justify-between p-2 \${
            isSelected ? 'border-red-400' : meta.border
          } \${isFresh ? 'ring-2 ring-amber-300/70' : ''}\`}
        >
          {/* Inner Engraved Hairline & Corner Brackets */}
          <div
            className="pointer-events-none absolute inset-[4px] border"
            style={{ borderColor: \`\${meta.accentHex}55\` }}
          />
          <span
            className="pointer-events-none absolute top-[3px] left-[3px] w-2 h-2 border-t-2 border-l-2"
            style={{ borderColor: meta.accentHex }}
          />
          <span
            className="pointer-events-none absolute top-[3px] right-[3px] w-2 h-2 border-t-2 border-r-2"
            style={{ borderColor: meta.accentHex }}
          />
          <span
            className="pointer-events-none absolute bottom-[3px] left-[3px] w-2 h-2 border-b-2 border-l-2"
            style={{ borderColor: meta.accentHex }}
          />
          <span
            className="pointer-events-none absolute bottom-[3px] right-[3px] w-2 h-2 border-b-2 border-r-2"
            style={{ borderColor: meta.accentHex }}
          />

          {/* Top-Left Index */}
          {card && (
            <div className="relative z-10 flex items-start justify-between leading-none">
              <div className="flex flex-col items-center">
                <span
                  style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif" }}
                  className={\`\${size === 'lg' ? 'text-[17px]' : 'text-[14px]'} font-black \${meta.color}\`}
                >
                  {rankLabel(card.rank)}
                </span>
                <span className={\`\${size === 'lg' ? 'text-[13px]' : 'text-[11px]'} mt-0.5\`}>
                  {meta.symbol}
                </span>
              </div>

              {isSelected && (
                <span className="px-1.5 py-0.5 bg-red-950/95 border border-red-400 text-[7.5px] font-black uppercase tracking-wider text-red-200">
                  TOSS
                </span>
              )}
              {isFresh && !isSelected && (
                <span className="px-1 py-0.2 bg-amber-950/90 border border-amber-400/80 text-[7px] font-bold uppercase text-amber-200">
                  NEW
                </span>
              )}
            </div>
          )}

          {/* Center Artwork: Court Portrait OR Arranged Suit Pips */}
          {card && (
            <div className="relative z-10 flex-1 my-1 flex items-center justify-center overflow-hidden">
              {courtUrl ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <div
                    className="absolute w-16 h-16 rounded-full pointer-events-none"
                    style={{
                      background: \`radial-gradient(circle, \${meta.glow} 0%, transparent 72%)\`,
                    }}
                  />
                  <img
                    src={courtUrl}
                    alt={rankTitle(card.rank)}
                    draggable={false}
                    className={\`\${
                      size === 'lg' ? 'w-[76px] h-[76px]' : 'w-[58px] h-[58px]'
                    } object-contain [image-rendering:pixelated] drop-shadow-[0_4px_10px_rgba(0,0,0,0.95)]\`}
                  />
                </div>
              ) : pips ? (
                <div className="relative w-full h-full">
                  {pips.map(([px, py, inverted], idx) => (
                    <span
                      key={idx}
                      style={{
                        left: \`\${px}%\`,
                        top: \`\${py}%\`,
                        transform: \`translate(-50%, -50%) \${inverted ? 'rotate(180deg)' : ''}\`,
                      }}
                      className={\`absolute \${
                        size === 'lg' ? 'text-[15px]' : 'text-[12px]'
                      } select-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]\`}
                    >
                      {meta.symbol}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          {/* Bottom Title Strip + Inverted Corner Index */}
          {card && (
            <div className="relative z-10 flex items-end justify-between leading-none">
              <span
                style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif" }}
                className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#cbb89d] truncate pr-1"
              >
                {card.suit === 'FOOL'
                  ? 'THE FOOL'
                  : card.rank >= 11
                    ? rankTitle(card.rank)
                    : meta.label}
              </span>
              <span
                style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif" }}
                className={\`text-[12px] font-black rotate-180 \${meta.color}\`}
              >
                {rankLabel(card.rank)}
              </span>
            </div>
          )}
        </div>

        {/* BACK FACE (CRIMSON CLOTH + ROTATING PENTAGRAM SEAL) */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            backgroundImage: \`linear-gradient(180deg, rgba(44,10,13,0.88) 0%, rgba(16,5,6,0.95) 100%), url(\${BASE}assets/text/cloth.jpg)\`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          className="absolute inset-0 border-2 border-[#7c5c3e] rounded-[3px] overflow-hidden flex items-center justify-center p-2"
        >
          <div className="w-full h-full border border-dashed border-[#c49a5c]/65 flex items-center justify-center relative">
            <img
              src={\`\${BASE}assets/text/pentagram.png\`}
              alt=""
              draggable={false}
              className="w-16 h-16 object-contain opacity-55"
              style={{ mixBlendMode: 'screen' }}
            />
          </div>
        </div>
      </div>
    </button>
  );
}

// ============================================================================
// MULTIPLAYER & TABLE TYPES
// ============================================================================
type ModeKind = 'LOBBY' | 'SOLO' | 'ONLINE';
type HandPhase = 'DEALING' | 'BET_1' | 'DRAW' | 'BET_2' | 'SHOWDOWN' | 'BUSTED';
type SeatRole = 'HOST' | 'GUEST';

interface BroadcastPayload {
  type: 'SYNC_HAND' | 'ACTION' | 'DRAW_DONE' | 'REQUEST_NEXT_HAND';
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

  // Table state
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

  // Flip & choreography states
  const [myRevealedCount, setMyRevealedCount] = useState<number>(5);
  const [oppRevealedCount, setOppRevealedCount] = useState<number>(0);
  const [myFreshIndices, setMyFreshIndices] = useState<number[]>([]);
  const [dealerThinkingText, setDealerThinkingText] = useState<string>('');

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
  const timersRef = useRef<number[]>([]);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const pushLog = useCallback((line: string) => {
    setTableLog((prev) => [line, ...prev].slice(0, 6));
  }, []);

  useEffect(() => {
    try {
      ChiptuneAudio.playCabin();
    } catch {}
    return () => {
      clearScheduledTimers();
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, [clearScheduledTimers]);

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

  // Staggered left-to-right flip sequence for the player's 5 cards
  const runStaggeredDealFlip = useCallback(
    (onComplete?: () => void) => {
      setMyRevealedCount(0);
      setOppRevealedCount(0);
      for (let i = 1; i <= 5; i++) {
        schedule(() => {
          setMyRevealedCount(i);
          try {
            playSound('draw');
          } catch {}
          if (i === 5 && onComplete) {
            schedule(onComplete, 220);
          }
        }, i * 140);
      }
    },
    [schedule]
  );

  // ============================================================================
  // DEAL NEW HAND (HOST OR SOLO)
  // ============================================================================
  const dealNewHand = useCallback(
    (hChips: number, gChips: number, broadcastToGuest: boolean) => {
      clearScheduledTimers();
      if (hChips < 5 || gChips < 5) {
        setPhase('BUSTED');
        setOppRevealedCount(5);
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
      setPhase('DEALING');
      setTurn('HOST');
      setCurrentBet(0);
      setHostCommitted(0);
      setGuestCommitted(0);
      setActedThisRound({ HOST: false, GUEST: false });
      setSelectedDiscards([]);
      setMyFreshIndices([]);
      setHostDrew(false);
      setGuestDrew(false);
      setDealerThinkingText('');
      setShowdownBanner('');
      pushLog('Both players ante 5 Bones. Dealing cards...');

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

      runStaggeredDealFlip(() => {
        setPhase('BET_1');
      });
    },
    [broadcast, clearScheduledTimers, pushLog, runStaggeredDealFlip]
  );

  // ============================================================================
  // RESOLVE SHOWDOWN WITH SEQUENTIAL OPPONENT CARD FLIP
  // ============================================================================
  const resolveShowdown = useCallback(
    (
      hCards: PokerCard[],
      gCards: PokerCard[],
      currentPot: number,
      hChips: number,
      gChips: number
    ) => {
      setPhase('SHOWDOWN');
      setDealerThinkingText('Revealing hands...');

      for (let i = 1; i <= 5; i++) {
        schedule(() => {
          setOppRevealedCount(i);
          try {
            playSound('draw');
          } catch {}
        }, i * 170);
      }

      schedule(() => {
        setDealerThinkingText('');
        const hEval = evaluateHand(hCards);
        const gEval = evaluateHand(gCards);
        const cmp = compareHands(hEval, gEval);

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
      }, 980);
    },
    [pushLog, role, schedule]
  );

  // ============================================================================
  // APPLY BETTING ACTION
  // ============================================================================
  const applyBetAction = useCallback(
    (
      actor: SeatRole,
      action: 'CHECK' | 'BET' | 'CALL' | 'FOLD',
      betAmount = 10
    ) => {
      const other: SeatRole = actor === 'HOST' ? 'GUEST' : 'HOST';
      const actorName = actor === role ? 'You' : mode === 'SOLO' ? 'The Dealer' : 'Rival';

      if (action === 'FOLD') {
        setPhase('SHOWDOWN');
        setOppRevealedCount(5);
        if (actor === 'HOST') {
          setGuestChips(guestChips + pot);
        } else {
          setHostChips(hostChips + pot);
        }
        const msg = \`\${actorName} folded. \${pot} Bones awarded.\`;
        setShowdownBanner(msg);
        pushLog(msg);
        try {
          playSound('sacrifice');
        } catch {}
        return;
      }

      if (action === 'BET') {
        const chipsAvail = actor === 'HOST' ? hostChips : guestChips;
        const wager = Math.min(chipsAvail, betAmount);
        if (wager <= 0) return;

        const nextHChips = actor === 'HOST' ? hostChips - wager : hostChips;
        const nextGChips = actor === 'GUEST' ? guestChips - wager : guestChips;
        const nextHComm = actor === 'HOST' ? hostCommitted + wager : hostCommitted;
        const nextGComm = actor === 'GUEST' ? guestCommitted + wager : guestCommitted;
        const nextPot = pot + wager;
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
        const myComm = actor === 'HOST' ? hostCommitted : guestCommitted;
        const toCall = Math.max(0, currentBet - myComm);
        const chipsAvail = actor === 'HOST' ? hostChips : guestChips;
        const paid = Math.min(chipsAvail, toCall);

        const nextHChips = actor === 'HOST' ? hostChips - paid : hostChips;
        const nextGChips = actor === 'GUEST' ? guestChips - paid : guestChips;
        const nextPot = pot + paid;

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

        if (phase === 'BET_1') {
          schedule(() => {
            setPhase('DRAW');
            setTurn('HOST');
            pushLog('Draw Phase: select up to 3 cards to discard.');
          }, 450);
        } else {
          schedule(() => {
            resolveShowdown(hostHand, guestHand, nextPot, nextHChips, nextGChips);
          }, 450);
        }
        return;
      }

      if (action === 'CHECK') {
        const nextActed = { ...actedThisRound, [actor]: true };
        pushLog(\`\${actorName} checked.\`);
        if (nextActed.HOST && nextActed.GUEST) {
          setCurrentBet(0);
          setHostCommitted(0);
          setGuestCommitted(0);
          setActedThisRound({ HOST: false, GUEST: false });
          if (phase === 'BET_1') {
            schedule(() => {
              setPhase('DRAW');
              setTurn('HOST');
              pushLog('Both checked — Draw Phase begins.');
            }, 450);
          } else {
            schedule(() => {
              resolveShowdown(hostHand, guestHand, pot, hostChips, guestChips);
            }, 450);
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
      schedule,
    ]
  );

  // ============================================================================
  // APPLY DRAW PHASE WITH CARD-FLIP ANIMATION
  // ============================================================================
  const applyDraw = useCallback(
    (actor: SeatRole, discardIndices: number[]) => {
      const curDeck = [...deck];
      const targetHand = [...(actor === 'HOST' ? hostHand : guestHand)];
      const cleanIdx = Array.from(new Set(discardIndices))
        .filter((i) => i >= 0 && i < 5)
        .slice(0, 3);

      for (const idx of cleanIdx) {
        const drawn = curDeck.shift();
        if (drawn) targetHand[idx] = drawn;
      }

      const nextHHand = actor === 'HOST' ? targetHand : hostHand;
      const nextGHand = actor === 'GUEST' ? targetHand : guestHand;
      const nextHDrew = actor === 'HOST' ? true : hostDrew;
      const nextGDrew = actor === 'GUEST' ? true : guestDrew;

      setDeck(curDeck);
      setHostHand(nextHHand);
      setGuestHand(nextGHand);
      setHostDrew(nextHDrew);
      setGuestDrew(nextGDrew);

      if (actor === role && cleanIdx.length > 0) {
        setMyFreshIndices(cleanIdx);
        schedule(() => setMyFreshIndices([]), 1200);
      }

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
        schedule(() => {
          setPhase('BET_2');
          setTurn('HOST');
          setCurrentBet(0);
          setHostCommitted(0);
          setGuestCommitted(0);
          setActedThisRound({ HOST: false, GUEST: false });
          pushLog('Final Betting Round.');
        }, 650);
      }
    },
    [deck, guestDrew, guestHand, hostDrew, hostHand, mode, pushLog, role, schedule]
  );

  // ============================================================================
  // SOLO BOT ("THE DEALER") DELIBERATE TURN PACING
  // ============================================================================
  useEffect(() => {
    if (mode !== 'SOLO') return;
    if (phase === 'DEALING' || phase === 'SHOWDOWN' || phase === 'BUSTED' || phase === 'LOBBY') {
      return;
    }

    // Wait for player to draw first so the cadence feels natural
    if (phase === 'DRAW' && hostDrew && !guestDrew) {
      setDealerThinkingText('The Dealer is inspecting their hand...');
      const timer = window.setTimeout(() => {
        setDealerThinkingText('');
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
      }, 1150);
      return () => window.clearTimeout(timer);
    }

    if ((phase === 'BET_1' || phase === 'BET_2') && turn === 'GUEST') {
      setDealerThinkingText('The Dealer is weighing the pot...');
      const timer = window.setTimeout(() => {
        setDealerThinkingText('');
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
      }, 1250);
      return () => window.clearTimeout(timer);
    }
  }, [
    mode,
    phase,
    turn,
    hostDrew,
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
        clearScheduledTimers();
        if (payload.deck) setDeck(payload.deck);
        if (payload.hostHand) setHostHand(payload.hostHand);
        if (payload.guestHand) setGuestHand(payload.guestHand);
        if (typeof payload.hostChips === 'number') setHostChips(payload.hostChips);
        if (typeof payload.guestChips === 'number') setGuestChips(payload.guestChips);
        if (typeof payload.pot === 'number') setPot(payload.pot);
        setPhase('DEALING');
        if (payload.turn) setTurn(payload.turn);
        setCurrentBet(payload.currentBet || 0);
        setHostCommitted(payload.hostCommitted || 0);
        setGuestCommitted(payload.guestCommitted || 0);
        setActedThisRound({ HOST: false, GUEST: false });
        setSelectedDiscards([]);
        setMyFreshIndices([]);
        setHostDrew(false);
        setGuestDrew(false);
        setDealerThinkingText('');
        setShowdownBanner('');
        if (payload.note) pushLog(payload.note);
        runStaggeredDealFlip(() => setPhase('BET_1'));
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

  const handlePlayerBetAction = (action: 'CHECK' | 'BET' | 'CALL' | 'FOLD', amount = 10) => {
    if (turn !== role || phase === 'DEALING') return;
    applyBetAction(role, action, amount);
    if (mode === 'ONLINE') {
      broadcast({ type: 'ACTION', actor: role, action, amount });
    }
  };

  const handlePlayerConfirmDraw = () => {
    const alreadyDrew = role === 'HOST' ? hostDrew : guestDrew;
    if (phase !== 'DRAW' || alreadyDrew) return;
    const picks = [...selectedDiscards];
    setSelectedDiscards([]);
    applyDraw(role, picks);
    if (mode === 'ONLINE') {
      broadcast({ type: 'DRAW_DONE', actor: role, discardIndices: picks });
    }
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
  const myEval = myHand.length === 5 && myRevealedCount >= 5 ? evaluateHand(myHand) : null;
  const oppEval = oppHand.length === 5 && oppRevealedCount >= 5 ? evaluateHand(oppHand) : null;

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
      <div className="relative z-20 flex items-center justify-between gap-3 px-6 py-2 bg-[#0d0708]/92 border-b border-[#4a2628]/80 shrink-0">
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
        <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-8 py-3">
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
              <div className="flex flex-col items-center gap-1.5">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-red-300">
                    {mode === 'SOLO' ? 'The Dealer' : 'Rival'}
                  </span>
                  <span className="px-2.5 py-0.5 bg-[#160b0c] border border-red-900/80 text-red-200 font-bold">
                    🦴 {oppChips} Bones
                  </span>
                  {oppEval && (
                    <span className="px-2.5 py-0.5 bg-red-950/85 border border-red-500 text-amber-200 font-bold animate-fade-up">
                      {oppEval.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-center gap-3">
                  {oppHand.map((card, i) => (
                    <OccultPokerCardView
                      key={\`opp-\${card.id}-\${i}\`}
                      card={card}
                      faceUp={i < oppRevealedCount}
                      dealDelayMs={i * 75}
                      size="sm"
                    />
                  ))}
                </div>
              </div>

              {/* CENTER: POT, TURN TELEGRAPH & PARLOR LEDGER */}
              <div className="my-1 flex items-center justify-between gap-6 max-w-5xl w-full mx-auto">
                <div className="flex-1 p-3 bg-[#100809]/92 border border-[#5c3537] shadow-[0_10px_28px_rgba(0,0,0,0.9)] text-center">
                  <div className="flex items-center justify-center gap-2 text-[9px] uppercase tracking-[0.26em] text-[#b89f82]">
                    <span>Table Pot</span>
                    <span>·</span>
                    <span className="text-amber-300">
                      {phase === 'DEALING'
                        ? 'Dealing'
                        : phase === 'BET_1'
                          ? 'Opening Wagers'
                          : phase === 'DRAW'
                            ? 'Draw Phase'
                            : phase === 'BET_2'
                              ? 'Final Wagers'
                              : 'Showdown'}
                    </span>
                  </div>
                  <div className="font-['Cinzel',_serif] text-2xl font-black text-[#f4d78b] mt-0.5">
                    🦴 {pot} Bones
                  </div>
                  <div className="text-xs text-[#f5e6c8] mt-1 font-bold">
                    {showdownBanner ? (
                      <span className="text-amber-300">{showdownBanner}</span>
                    ) : dealerThinkingText ? (
                      <span className="text-red-300 animate-pulse">{dealerThinkingText}</span>
                    ) : phase === 'DEALING' ? (
                      'Dealing cards onto the slate...'
                    ) : phase === 'DRAW' ? (
                      myDrew ? (
                        'Awaiting rival discard...'
                      ) : (
                        'Click up to 3 cards to discard & redraw'
                      )
                    ) : turn === role ? (
                      toCall > 0 ? (
                        \`Your turn — \${toCall} Bones to call\`
                      ) : (
                        'Your turn — Check or Wager'
                      )
                    ) : (
                      'Awaiting rival decision...'
                    )}
                  </div>
                </div>

                <div className="w-80 p-2.5 bg-[#0a0607]/92 border border-[#381f21] text-[10px] text-[#d8c7ae] space-y-1">
                  <div className="text-[8.5px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-red-400/85">
                    Parlor Ledger
                  </div>
                  {tableLog.map((line, i) => (
                    <div
                      key={i}
                      className={i === 0 ? 'text-[#fef0c7] font-bold truncate' : 'opacity-75 truncate'}
                    >
                      › {line}
                    </div>
                  ))}
                </div>
              </div>

              {/* BOTTOM: YOUR HAND & CONTROLS */}
              <div className="flex flex-col items-center gap-2.5">
                <div className="flex items-center justify-center gap-3.5">
                  {myHand.map((card, idx) => {
                    const isDiscarding = phase === 'DRAW' && selectedDiscards.includes(idx);
                    const canSelect = phase === 'DRAW' && !myDrew && !dealerThinkingText;
                    return (
                      <OccultPokerCardView
                        key={\`my-\${card.id}-\${idx}\`}
                        card={card}
                        faceUp={idx < myRevealedCount}
                        isSelected={isDiscarding}
                        isFresh={myFreshIndices.includes(idx)}
                        dealDelayMs={idx * 85}
                        disabled={!canSelect}
                        size="lg"
                        onClick={() => {
                          try {
                            playSound('bone');
                          } catch {}
                          setSelectedDiscards((prev) =>
                            prev.includes(idx)
                              ? prev.filter((i) => i !== idx)
                              : prev.length < 3
                                ? [...prev, idx]
                                : prev
                          );
                        }}
                      />
                    );
                  })}
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center justify-center gap-3 min-h-[34px]">
                  <span className="px-3 py-1.5 bg-[#140c0b] border border-[#7c5c3e] text-xs font-bold text-[#fef0c7]">
                    🦴 {myChips} Bones
                  </span>

                  {myEval && (
                    <span className="px-3 py-1.5 bg-[#18100d] border border-[#b08749] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-wider text-amber-300">
                      {myEval.name}
                    </span>
                  )}

                  {(phase === 'BET_1' || phase === 'BET_2') &&
                    turn === role &&
                    !dealerThinkingText && (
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

                  {phase === 'DRAW' && !myDrew && !dealerThinkingText && (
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

                  {phase === 'SHOWDOWN' && !dealerThinkingText && (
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
console.log('Overhauled BoneStudScreen.tsx with ornate slate/cloth cards, 3D staggered deal/draw/showdown flips, and deliberate turn pacing.');
