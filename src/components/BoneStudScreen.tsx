import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { RitualReliquaryShell, RitualBrassSlider } from './BattleFlankUI';
import type { RealtimeChannel } from '@supabase/supabase-js';
import BlackjackScreen from './BlackjackScreen';
import BlackjackLobby from './BlackjackLobby';
import type { BjConfig } from './blackjackEngine';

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
    label: string;
    color: string;
    accentHex: string;
    border: string;
    glow: string;
  }
> = {
  SKULLS: {
    label: 'Skulls',
    color: 'text-[#e8e2d9]',
    accentHex: '#b8b0a4',
    border: 'border-[#78716c]',
    glow: 'rgba(184,176,164,0.22)',
  },
  BLOOD: {
    label: 'Blood',
    color: 'text-[#f87171]',
    accentHex: '#dc2626',
    border: 'border-[#991b1b]',
    glow: 'rgba(220,38,38,0.3)',
  },
  THREADS: {
    label: 'Threads',
    color: 'text-[#fbbf24]',
    accentHex: '#d97706',
    border: 'border-[#b45309]',
    glow: 'rgba(217,119,6,0.26)',
  },
  BONES: {
    label: 'Bones',
    color: 'text-[#f3dfb8]',
    accentHex: '#c49a5c',
    border: 'border-[#9a743c]',
    glow: 'rgba(196,154,92,0.25)',
  },
  FOOL: {
    label: 'The Fool',
    color: 'text-[#fda4af]',
    accentHex: '#f43f5e',
    border: 'border-[#e11d48]',
    glow: 'rgba(244,63,94,0.38)',
  },
};

function SuitGlyph({ suit, className = 'w-4 h-4' }: { suit: Suit; className?: string }) {
  switch (suit) {
    case 'BLOOD':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 2.5C12 2.5 5.5 10.2 5.5 15C5.5 18.6 8.4 21.5 12 21.5C15.6 21.5 18.5 18.6 18.5 15C18.5 10.2 12 2.5 12 2.5Z"
            fill="#991b1b"
            stroke="#f87171"
            strokeWidth="1.6"
          />
          <path
            d="M9.2 14.5C9.2 16.4 10.4 17.8 12 18.1"
            stroke="#fecaca"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'SKULLS':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 3C7.6 3 4.5 6.1 4.5 10.3C4.5 12.8 5.7 14.8 7.5 16V19.5H16.5V16C18.3 14.8 19.5 12.8 19.5 10.3C19.5 6.1 16.4 3 12 3Z"
            fill="#292524"
            stroke="#e7e5e4"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="9.2" cy="10.8" r="1.7" fill="#e7e5e4" />
          <circle cx="14.8" cy="10.8" r="1.7" fill="#e7e5e4" />
          <path d="M12 13L11 14.8H13L12 13Z" fill="#e7e5e4" />
          <line x1="10" y1="17.2" x2="10" y2="19.5" stroke="#e7e5e4" strokeWidth="1.3" />
          <line x1="12" y1="17.2" x2="12" y2="19.5" stroke="#e7e5e4" strokeWidth="1.3" />
          <line x1="14" y1="17.2" x2="14" y2="19.5" stroke="#e7e5e4" strokeWidth="1.3" />
        </svg>
      );
    case 'THREADS':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M18.5 3.5L5.5 20.5"
            stroke="#fde68a"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <ellipse
            cx="17.2"
            cy="5.2"
            rx="1.3"
            ry="2.5"
            transform="rotate(38 17.2 5.2)"
            fill="#1c1917"
            stroke="#fbbf24"
            strokeWidth="1.3"
          />
          <path
            d="M17.5 5.5C21 9 19 14 13 13.5C7 13 5.5 17 9 20.5"
            stroke="#f59e0b"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeDasharray="2.5 2"
          />
        </svg>
      );
    case 'BONES':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M6.5 4.5C5.1 4.5 4 5.6 4 7C4 7.8 4.4 8.5 5 9L15 19C14.5 19.6 14.5 20.5 15 21.1C15.9 22 17.4 22 18.3 21.1C18.8 20.6 19 19.9 18.9 19.3C19.5 19.4 20.2 19.2 20.7 18.7C21.6 17.8 21.6 16.3 20.7 15.4C20.1 14.8 19.2 14.8 18.6 15.3L8.6 5.3C9.1 4.7 9.1 3.8 8.5 3.2C7.8 2.5 6.7 2.5 6 3.2C5.6 3.6 5.5 4.1 5.6 4.6"
            fill="#292018"
            stroke="#f3dfb8"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'FOOL':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <polygon
            points="12,2 14.8,9.2 22,12 14.8,14.8 12,22 9.2,14.8 2,12 9.2,9.2"
            fill="#881337"
            stroke="#fda4af"
            strokeWidth="1.5"
          />
          <circle cx="12" cy="12" r="2.2" fill="#fde047" />
        </svg>
      );
  }
}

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
  return String(rank);
}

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
    [33, 24],
    [67, 24],
    [33, 76, true],
    [67, 76, true],
  ],
  5: [
    [33, 24],
    [67, 24],
    [50, 50],
    [33, 76, true],
    [67, 76, true],
  ],
  6: [
    [33, 22],
    [67, 22],
    [33, 50],
    [67, 50],
    [33, 78, true],
    [67, 78, true],
  ],
  7: [
    [33, 22],
    [67, 22],
    [50, 36],
    [33, 50],
    [67, 50],
    [33, 78, true],
    [67, 78, true],
  ],
  8: [
    [33, 22],
    [67, 22],
    [50, 36],
    [33, 50],
    [67, 50],
    [50, 64, true],
    [33, 78, true],
    [67, 78, true],
  ],
  9: [
    [33, 20],
    [67, 20],
    [33, 40],
    [67, 40],
    [50, 50],
    [33, 60, true],
    [67, 60, true],
    [33, 80, true],
    [67, 80, true],
  ],
  10: [
    [33, 20],
    [67, 20],
    [50, 30],
    [33, 40],
    [67, 40],
    [33, 60, true],
    [67, 60, true],
    [50, 70, true],
    [33, 80, true],
    [67, 80, true],
  ],
};

type CardSize = 'xs' | 'sm' | 'lg';

function CourtCrestArtwork({
  rank,
  suit,
  accentHex,
  size,
}: {
  rank: number;
  suit: Suit;
  accentHex: string;
  size: CardSize;
}) {
  const boxCls =
    size === 'lg'
      ? 'w-[80px] h-[90px]'
      : size === 'sm'
        ? 'w-[56px] h-[64px]'
        : 'w-[42px] h-[48px]';
  const glyphCls = size === 'lg' ? 'w-4 h-4' : size === 'sm' ? 'w-3 h-3' : 'w-2.5 h-2.5';

  if (rank === 15) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <polygon
            points="50,4 94,58 50,112 6,58"
            fill="rgba(24,10,14,0.92)"
            stroke="#f43f5e"
            strokeWidth="2.2"
          />
          <polygon
            points="50,12 86,58 50,104 14,58"
            fill="none"
            stroke="#fda4af"
            strokeWidth="1"
            strokeDasharray="3 2"
          />
          <circle cx="50" cy="12" r="2.2" fill="#fde047" />
          <circle cx="50" cy="104" r="2.2" fill="#fde047" />
        </svg>
        <img
          src={`${BASE}assets/text/jokerstamp.png`}
          alt="The Fool"
          draggable={false}
          className={`relative z-10 ${
            size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-7 h-7' : 'w-5 h-5'
          } object-contain [image-rendering:pixelated] drop-shadow-[0_3px_8px_rgba(0,0,0,0.95)]`}
        />
      </div>
    );
  }

  if (rank === 14) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <circle cx="50" cy="58" r="40" fill="rgba(14,9,10,0.9)" stroke={accentHex} strokeWidth="2" />
          <circle cx="50" cy="58" r="33" fill="none" stroke={accentHex} strokeWidth="0.9" strokeDasharray="3 3" opacity="0.8" />
          <polygon
            points="50,14 55,48 92,58 55,68 50,102 45,68 8,58 45,48"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.4"
            opacity="0.85"
          />
          <polygon
            points="50,24 72,82 22,46 78,46 28,82"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.3"
            opacity="0.7"
          />
          <circle cx="50" cy="58" r="15" fill="#120b0c" stroke={accentHex} strokeWidth="1.6" />
        </svg>
        <div className="relative z-10 flex items-center justify-center">
          <SuitGlyph suit={suit} className={size === 'lg' ? 'w-5 h-5' : 'w-3.5 h-3.5'} />
        </div>
      </div>
    );
  }

  if (rank === 13) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <rect x="10" y="8" width="80" height="100" rx="4" fill="rgba(16,10,11,0.92)" stroke={accentHex} strokeWidth="1.8" />
          <line x1="14" y1="58" x2="86" y2="58" stroke={accentHex} strokeWidth="1.2" strokeDasharray="3 2" opacity="0.75" />
          <g transform="translate(0, 2)">
            <path d="M 28 42 L 32 22 L 42 32 L 50 16 L 58 32 L 68 22 L 72 42 Z" fill="none" stroke={accentHex} strokeWidth="2.1" strokeLinejoin="round" />
            <line x1="27" y1="46" x2="73" y2="46" stroke={accentHex} strokeWidth="2.2" />
            <circle cx="50" cy="14" r="2.2" fill="#fef08a" />
          </g>
          <g transform="translate(100, 114) rotate(180)">
            <path d="M 28 42 L 32 22 L 42 32 L 50 16 L 58 32 L 68 22 L 72 42 Z" fill="none" stroke={accentHex} strokeWidth="2.1" strokeLinejoin="round" />
            <line x1="27" y1="46" x2="73" y2="46" stroke={accentHex} strokeWidth="2.2" />
            <circle cx="50" cy="14" r="2.2" fill="#fef08a" />
          </g>
          <polygon points="50,45 63,58 50,71 37,58" fill="#120a0b" stroke={accentHex} strokeWidth="1.7" />
        </svg>
        <div className="relative z-10 flex items-center justify-center">
          <SuitGlyph suit={suit} className={glyphCls} />
        </div>
      </div>
    );
  }

  if (rank === 12) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <rect x="10" y="8" width="80" height="100" rx="4" fill="rgba(16,10,11,0.92)" stroke={accentHex} strokeWidth="1.8" />
          <line x1="14" y1="58" x2="86" y2="58" stroke={accentHex} strokeWidth="1.2" strokeDasharray="3 2" opacity="0.75" />
          <g>
            <path d="M 32 48 C 32 26, 50 15, 50 15 C 50 15, 68 26, 68 48" fill="none" stroke={accentHex} strokeWidth="2.1" />
            <line x1="50" y1="28" x2="50" y2="45" stroke="#ef4444" strokeWidth="1.8" />
            <line x1="44" y1="34" x2="56" y2="34" stroke="#ef4444" strokeWidth="1.8" />
          </g>
          <g transform="translate(100, 116) rotate(180)">
            <path d="M 32 48 C 32 26, 50 15, 50 15 C 50 15, 68 26, 68 48" fill="none" stroke={accentHex} strokeWidth="2.1" />
            <line x1="50" y1="28" x2="50" y2="45" stroke="#ef4444" strokeWidth="1.8" />
            <line x1="44" y1="34" x2="56" y2="34" stroke="#ef4444" strokeWidth="1.8" />
          </g>
          <circle cx="50" cy="58" r="12" fill="#120a0b" stroke={accentHex} strokeWidth="1.7" />
        </svg>
        <div className="relative z-10 flex items-center justify-center">
          <SuitGlyph suit={suit} className={glyphCls} />
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${boxCls} flex items-center justify-center`}>
      <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
        <rect x="10" y="8" width="80" height="100" rx="4" fill="rgba(16,10,11,0.92)" stroke={accentHex} strokeWidth="1.8" />
        <line x1="14" y1="58" x2="86" y2="58" stroke={accentHex} strokeWidth="1.2" strokeDasharray="3 2" opacity="0.75" />
        <g>
          <path d="M 38 18 L 62 18 L 57 26 L 64 44 L 36 44 L 43 26 Z" fill="none" stroke={accentHex} strokeWidth="2" strokeLinejoin="round" />
        </g>
        <g transform="translate(100, 116) rotate(180)">
          <path d="M 38 18 L 62 18 L 57 26 L 64 44 L 36 44 L 43 26 Z" fill="none" stroke={accentHex} strokeWidth="2" strokeLinejoin="round" />
        </g>
        <rect x="39" y="47" width="22" height="22" rx="3" fill="#120a0b" stroke={accentHex} strokeWidth="1.7" />
      </svg>
      <div className="relative z-10 flex items-center justify-center">
        <SuitGlyph suit={suit} className={glyphCls} />
      </div>
    </div>
  );
}

function buildOccultDeck(): PokerCard[] {
  const suits: Exclude<Suit, 'FOOL'>[] = ['SKULLS', 'BLOOD', 'THREADS', 'BONES'];
  const deck: PokerCard[] = [];
  for (const suit of suits) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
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
  return { tier: 0, name: `High Card (${highTitle})`, tiebreakers: ranks };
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
// ORNATE OCCULT PLAYING CARD COMPONENT
// ============================================================================
function OccultPokerCardView({
  card,
  faceUp,
  isSelected = false,
  isFresh = false,
  isFolded = false,
  dealDelayMs = 0,
  disabled = false,
  onClick,
  size = 'lg',
}: {
  card?: PokerCard;
  faceUp: boolean;
  isSelected?: boolean;
  isFresh?: boolean;
  isFolded?: boolean;
  dealDelayMs?: number;
  disabled?: boolean;
  onClick?: () => void;
  size?: CardSize;
}) {
  const meta = card ? SUIT_META[card.suit] : SUIT_META.BONES;
  const isCourtOrSpecial = Boolean(card && card.rank >= 11);
  const pips = card && card.rank >= 2 && card.rank <= 10 ? PIP_LAYOUTS[card.rank] : null;
  const dims =
    size === 'lg'
      ? 'w-[130px] h-[184px]'
      : size === 'sm'
        ? 'w-[84px] h-[120px]'
        : 'w-[66px] h-[94px]';

  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      style={{
        perspective: '900px',
        animation: `choiceCardDeal 0.36s cubic-bezier(0.16, 1, 0.3, 1) ${dealDelayMs}ms both`,
      }}
      className={`group relative ${dims} bg-transparent border-0 p-0 focus:outline-none transition-all duration-200 ${
        isFolded ? 'opacity-35 grayscale scale-95' : ''
      } ${
        onClick && !disabled ? 'cursor-pointer hover:-translate-y-2' : 'cursor-default'
      } ${isSelected ? '-translate-y-5 scale-[1.03]' : ''}`}
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          transform: faceUp ? 'rotateY(0deg)' : 'rotateY(180deg)',
          boxShadow: isSelected
            ? '0 18px 34px rgba(0,0,0,0.96), 0 0 22px rgba(239,68,68,0.45)'
            : `0 10px 22px rgba(0,0,0,0.92), 0 0 12px ${faceUp ? meta.glow : 'rgba(0,0,0,0.6)'}`,
        }}
        className="relative w-full h-full"
      >
        {/* FRONT FACE */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            backgroundImage: `linear-gradient(180deg, rgba(16,11,12,0.84) 0%, rgba(10,7,8,0.92) 100%), url(${BASE}assets/text/slate.jpg)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          className={`absolute inset-0 border-2 rounded-[3px] overflow-hidden flex flex-col justify-between ${
            size === 'xs' ? 'p-1' : 'p-1.5'
          } ${isSelected ? 'border-red-400' : meta.border} ${
            isFresh ? 'ring-2 ring-amber-300/75' : ''
          }`}
        >
          <div
            className="pointer-events-none absolute inset-[3px] border"
            style={{ borderColor: `${meta.accentHex}55` }}
          />
          <span
            className="pointer-events-none absolute top-[2px] left-[2px] w-1.5 h-1.5 border-t-2 border-l-2"
            style={{ borderColor: meta.accentHex }}
          />
          <span
            className="pointer-events-none absolute top-[2px] right-[2px] w-1.5 h-1.5 border-t-2 border-r-2"
            style={{ borderColor: meta.accentHex }}
          />
          <span
            className="pointer-events-none absolute bottom-[2px] left-[2px] w-1.5 h-1.5 border-b-2 border-l-2"
            style={{ borderColor: meta.accentHex }}
          />
          <span
            className="pointer-events-none absolute bottom-[2px] right-[2px] w-1.5 h-1.5 border-b-2 border-r-2"
            style={{ borderColor: meta.accentHex }}
          />

          {/* Top-Left Index */}
          {card && (
            <div className="relative z-10 flex items-start justify-between leading-none">
              <div className="flex flex-col items-center gap-0.5">
                <span
                  style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif" }}
                  className={`${
                    size === 'lg' ? 'text-[25px]' : size === 'sm' ? 'text-[14px]' : 'text-[12px]'
                  } font-black ${meta.color}`}
                >
                  {rankLabel(card.rank)}
                </span>
                <SuitGlyph
                  suit={card.suit}
                  className={size === 'lg' ? 'w-5 h-5' : size === 'sm' ? 'w-3 h-3' : 'w-2.5 h-2.5'}
                />
              </div>

              {isSelected && (
                <span className="px-1 py-0.5 bg-red-950/95 border border-red-400 text-[7px] font-black uppercase tracking-wider text-red-200">
                  TOSS
                </span>
              )}
              {isFresh && !isSelected && (
                <span className="px-1 py-0.2 bg-amber-950/90 border border-amber-400/80 text-[6.5px] font-bold uppercase text-amber-200">
                  NEW
                </span>
              )}
            </div>
          )}

          {/* Center Artwork */}
          {card && (
            <div className="relative z-10 flex-1 my-0.5 flex items-center justify-center overflow-hidden">
              {isCourtOrSpecial ? (
                <CourtCrestArtwork
                  rank={card.rank}
                  suit={card.suit}
                  accentHex={meta.accentHex}
                  size={size}
                />
              ) : pips ? (
                <div className="relative w-full h-full">
                  {pips.map(([px, py, inverted], idx) => (
                    <div
                      key={idx}
                      style={{
                        left: `${px}%`,
                        top: `${py}%`,
                        transform: `translate(-50%, -50%) ${inverted ? 'rotate(180deg)' : ''}`,
                      }}
                      className="absolute select-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]"
                    >
                      <SuitGlyph
                        suit={card.suit}
                        className={
                          size === 'lg'
                            ? 'w-[15px] h-[15px]'
                            : size === 'sm'
                              ? 'w-[11px] h-[11px]'
                              : 'w-[8px] h-[8px]'
                        }
                      />
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          {/* Bottom Strip */}
          {card && (
            <div className="relative z-10 flex items-end justify-between leading-none">
              <span
                style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif" }}
                className={`${
                  size === 'xs' ? 'text-[6.5px]' : 'text-[8px]'
                } font-bold uppercase tracking-[0.12em] text-[#cbb89d] truncate pr-0.5`}
              >
                {card.suit === 'FOOL'
                  ? 'THE FOOL'
                  : card.rank >= 11
                    ? rankTitle(card.rank)
                    : meta.label}
              </span>
              <span
                style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif" }}
                className={`${
                  size === 'xs' ? 'text-[9px]' : 'text-[11px]'
                } font-black rotate-180 ${meta.color}`}
              >
                {rankLabel(card.rank)}
              </span>
            </div>
          )}
        </div>

        {/* BACK FACE */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            backgroundImage: `linear-gradient(180deg, rgba(44,10,13,0.88) 0%, rgba(16,5,6,0.95) 100%), url(${BASE}assets/text/cloth.jpg)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          className="absolute inset-0 border-2 border-[#7c5c3e] rounded-[3px] overflow-hidden flex items-center justify-center p-1.5"
        >
          <div className="w-full h-full border border-dashed border-[#c49a5c]/65 flex items-center justify-center relative">
            <img
              src={`${BASE}assets/text/pentagram.png`}
              alt=""
              draggable={false}
              className={`${
                size === 'xs' ? 'w-9 h-9' : 'w-14 h-14'
              } object-contain opacity-55`}
              style={{ mixBlendMode: 'screen' }}
            />
          </div>
        </div>
      </div>
    </button>
  );
}

// ============================================================================
// 4-SEAT MULTIPLAYER & SIDE-POT ENGINE
// ============================================================================
type ModeKind = 'LOBBY' | 'SOLO' | 'ONLINE';
type HandPhase = 'DEALING' | 'BET_1' | 'DRAW' | 'BET_2' | 'SHOWDOWN' | 'BUSTED';
type SeatIndex = 0 | 1 | 2 | 3;

interface SeatState {
  seat: SeatIndex;
  seated: boolean;
  active: boolean;
  name: string;
  isBot: boolean;
  chips: number;
  hand: PokerCard[];
  drawPile: PokerCard[];
  roundCommitted: number;
  handCommitted: number;
  folded: boolean;
  allIn: boolean;
  actedThisRound: boolean;
  drewThisHand: boolean;
  discardIndices?: number[];
  revealedCardIndices?: number[];
  lastDrawCount?: number;
}

interface TableSnapshot {
  seats: SeatState[];
  pot: number;
  phase: HandPhase;
  turnSeat: SeatIndex;
  currentBet: number;
  showdownBanner: string;
  handNumber?: number;
  dealerSeat?: SeatIndex;
  anteAmount?: number;
  winnerSeats?: SeatIndex[];
}

interface BroadcastPayload {
  type: 'SYNC_TABLE' | 'ACTION' | 'DRAW_DONE' | 'REQUEST_NEXT_HAND' | 'REQUEST_REMATCH' | 'REQUEST_SYNC';
  table?: TableSnapshot;
  actorSeat?: SeatIndex;
  action?: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD';
  amount?: number;
  discardIndices?: number[];
  revealedCardIndices?: number[];
  note?: string;
}

const BOT_NAMES = ['The Dealer', 'The Zealot', 'The Hoarder'];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BONE-${code}`;
}

function createEmptySeats(): SeatState[] {
  return [0, 1, 2, 3].map((s) => ({
    seat: s as SeatIndex,
    seated: false,
    active: false,
    name: s === 0 ? 'Host' : `Seat ${s + 1}`,
    isBot: false,
    chips: 100,
    hand: [],
    drawPile: [],
    roundCommitted: 0,
    handCommitted: 0,
    folded: false,
    allIn: false,
    actedThisRound: false,
    drewThisHand: false,
  }));
}

function nextEligibleTurnSeat(seats: SeatState[], fromSeat: SeatIndex): SeatIndex | null {
  for (let offset = 1; offset <= 4; offset++) {
    const idx = ((fromSeat + offset) % 4) as SeatIndex;
    const st = seats[idx];
    if (st && st.active && !st.folded && !st.allIn) {
      return idx;
    }
  }
  return null;
}

function isBettingRoundComplete(seats: SeatState[], currentBet: number): boolean {
  const contenders = seats.filter((s) => s.active && !s.folded);
  if (contenders.length <= 1) return true;
  const canAct = contenders.filter((s) => !s.allIn);
  if (canAct.length === 0) return true;
  return canAct.every((s) => s.actedThisRound && s.roundCommitted === currentBet);
}

// Compute side-pot payouts across up to 4 seats
function computeShowdownPayouts(seats: SeatState[]): {
  winnings: number[];
  summary: string;
} {
  const winnings = [0, 0, 0, 0];
  const activeContenders = seats.filter((s) => s.active && !s.folded && s.hand.length === 5);

  if (activeContenders.length === 0) {
    return { winnings, summary: 'Hand concluded.' };
  }
  if (activeContenders.length === 1) {
    const sole = activeContenders[0];
    const totalPot = seats.reduce((acc, s) => acc + s.handCommitted, 0);
    winnings[sole.seat] = totalPot;
    return {
      winnings,
      summary: `${sole.name} claims ${totalPot} Bones uncontested!`,
    };
  }

  const evals = new Map<SeatIndex, EvaluatedHand>();
  for (const c of activeContenders) {
    evals.set(c.seat, evaluateHand(c.hand));
  }

  // Distinct positive contribution thresholds build main pot + side pots
  const levels = Array.from(
    new Set(seats.filter((s) => s.handCommitted > 0).map((s) => s.handCommitted))
  ).sort((a, b) => a - b);

  let prevLevel = 0;
  let mainWinnerText = '';

  for (let lIdx = 0; lIdx < levels.length; lIdx++) {
    const lvl = levels[lIdx];
    const slice = lvl - prevLevel;
    prevLevel = lvl;
    if (slice <= 0) continue;

    let slicePot = 0;
    for (const s of seats) {
      if (s.handCommitted >= lvl) slicePot += slice;
      else if (s.handCommitted > lvl - slice) slicePot += s.handCommitted - (lvl - slice);
    }
    if (slicePot <= 0) continue;

    const eligible = activeContenders.filter((c) => c.handCommitted >= lvl);
    if (eligible.length === 0) continue;

    let bestEval = evals.get(eligible[0].seat)!;
    let winners: SeatState[] = [eligible[0]];
    for (let i = 1; i < eligible.length; i++) {
      const cand = eligible[i];
      const candEval = evals.get(cand.seat)!;
      const cmp = compareHands(candEval, bestEval);
      if (cmp > 0) {
        bestEval = candEval;
        winners = [cand];
      } else if (cmp === 0) {
        winners.push(cand);
      }
    }

    const share = Math.floor(slicePot / winners.length);
    const rem = slicePot - share * winners.length;
    winners.forEach((w, idx) => {
      winnings[w.seat] += share + (idx === 0 ? rem : 0);
    });

    if (lIdx === 0) {
      if (winners.length === 1) {
        mainWinnerText = `${winners[0].name} ${winners[0].name === 'You' ? 'win' : 'wins'} ${slicePot} Bones with ${bestEval.name}!`;
      } else {
        mainWinnerText = `Split pot (${bestEval.name}) between ${winners
          .map((w) => w.name)
          .join(' & ')}!`;
      }
    }
  }

  return {
    winnings,
    summary: mainWinnerText || 'Showdown complete.',
  };
}

export default function BoneStudScreen({ onExit }: BoneStudScreenProps) {
  const [musicVol, setMusicVol] = useState<number>(() => (typeof ChiptuneAudio.musicVolume === 'number' ? ChiptuneAudio.musicVolume : 0.3));
  const [sfxVol, setSfxVol] = useState<number>(() => (typeof ChiptuneAudio.sfxVolume === 'number' ? ChiptuneAudio.sfxVolume : 0.5));
  const [mode, setMode] = useState<ModeKind>('LOBBY');
  const [mySeat, setMySeat] = useState<SeatIndex>(0);
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem('bone_stud_alias') || '';
    } catch {
      return '';
    }
  });
  const [soloSeatCount, setSoloSeatCount] = useState<2 | 4>(4);
  const [pokerGame, setPokerGame] = useState<'STUD' | 'BLACKJACK'>('STUD');
  const [bjOpen, setBjOpen] = useState<boolean>(false);
  const [bjConfig, setBjConfig] = useState<BjConfig | null>(null);
  const [onlineBotCount, setOnlineBotCount] = useState<0 | 1 | 2>(0);
  const [roomCode, setRoomCode] = useState<string>(() => generateRoomCode());
  const [joinInput, setJoinInput] = useState<string>('');
  const [onlineOccupants, setOnlineOccupants] = useState<
    Array<{ clientId: string; name: string; joinedAt: number }>
  >([]);
  const [connStatus, setConnStatus] = useState<string>('');
  const [confirmExit, setConfirmExit] = useState<boolean>(false);

  // Canonical 4-seat table state
  const [seats, setSeats] = useState<SeatState[]>(() => createEmptySeats());
  const [pot, setPot] = useState<number>(0);
  const [phase, setPhase] = useState<HandPhase>('BET_1');
  const [turnSeat, setTurnSeat] = useState<SeatIndex>(0);
  const [currentBet, setCurrentBet] = useState<number>(0);
  const [showdownBanner, setShowdownBanner] = useState<string>('');
  const [matchOutcome, setMatchOutcome] = useState<'VICTORY' | 'DEFEAT' | null>(null);
  const [handNumber, setHandNumber] = useState<number>(0);
  const [dealerSeat, setDealerSeat] = useState<SeatIndex>(0);
  const [anteAmount, setAnteAmount] = useState<number>(5);
  const [winnerSeats, setWinnerSeats] = useState<SeatIndex[]>([]);
  const [stealthMode, setStealthMode] = useState<boolean>(false);

  // Flip & choreography states
  const [myRevealedCount, setMyRevealedCount] = useState<number>(5);
  const [oppRevealedCount, setOppRevealedCount] = useState<number>(0);
  const [flippingDownIndices, setFlippingDownIndices] = useState<number[]>([]);
  const [myFreshIndices, setMyFreshIndices] = useState<number[]>([]);
  const [actingStatusText, setActingStatusText] = useState<string>('');
  const [thinkingSeat, setThinkingSeat] = useState<SeatIndex | null>(null);
  const [seatActions, setSeatActions] = useState<
    Partial<
      Record<
        SeatIndex,
        {
          kind: 'CHECK' | 'CALL' | 'BET' | 'RAISE' | 'ALL_IN' | 'FOLD' | 'DRAW' | 'STAND_PAT';
          label: string;
        }
      >
    >
  >({});
  const [selectedDiscards, setSelectedDiscards] = useState<number[]>([]);
  const [revealAceForDraw, setRevealAceForDraw] = useState<boolean>(false);
  const [tableLog, setTableLog] = useState<string[]>([
    'Four bone piles rest upon the crimson felt.',
  ]);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const clientIdRef = useRef<string>(Math.random().toString(36).slice(2, 10));
  const timersRef = useRef<number[]>([]);
  const latestRef = useRef({
    seats,
    pot,
    phase,
    turnSeat,
    currentBet,
    showdownBanner,
    mySeat,
    handNumber,
    dealerSeat,
    anteAmount,
    winnerSeats,
  });
  latestRef.current = {
    seats,
    pot,
    phase,
    turnSeat,
    currentBet,
    showdownBanner,
    mySeat,
    handNumber,
    dealerSeat,
    anteAmount,
    winnerSeats,
  };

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
    setActingStatusText('');
    setThinkingSeat(null);
    if (phase === 'DEALING' || phase === 'DRAW' || phase === 'BET_2') {
      setSeatActions({});
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, [clearScheduledTimers]);

  useEffect(() => {
    try {
      if (stealthMode) {
        ChiptuneAudio.stop(0.15);
      } else {
        ChiptuneAudio.playParlor(1.1);
      }
    } catch {}
  }, [stealthMode]);

  useEffect(() => {
    const prevTitle = document.title;
    if (stealthMode) {
      document.title = 'Jobs4Blue - Agent Dashboard';
    }
    return () => {
      document.title = prevTitle;
    };
  }, [stealthMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '`' || e.key === '~') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        e.stopPropagation();
        if ((window as any).__bjOnline) {
          return;
        }
        setStealthMode((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (stealthMode) {
          setStealthMode(false);
          return;
        }
        if ((window as any).__bjOpen) {
          return;
        }
        if (mode === 'LOBBY') {
          onExit();
        } else {
          setMusicVol(ChiptuneAudio.musicVolume ?? 0.3); setSfxVol(ChiptuneAudio.sfxVolume ?? 0.5); setConfirmExit((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [mode, onExit, stealthMode]);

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

  const runStaggeredDealFlip = useCallback(
    (onComplete?: () => void) => {
      setMyRevealedCount(0);
      setOppRevealedCount(0);
      setFlippingDownIndices([]);
      for (let i = 1; i <= 5; i++) {
        schedule(() => {
          setMyRevealedCount(i);
          try {
            playSound('draw');
          } catch {}
          if (i === 5 && onComplete) {
            schedule(onComplete, 200);
          }
        }, i * 125);
      }
    },
    [schedule]
  );

  // ============================================================================
  // DEAL NEW HAND ACROSS ALL ACTIVE SEATS (2..4)
  // ============================================================================
  const dealNewHand = useCallback(
    (baseSeats: SeatState[], broadcastToPeers: boolean, resetMatch = false) => {
      clearScheduledTimers();
      const nextHandNum = resetMatch ? 1 : latestRef.current.handNumber + 1;
      const anteSchedule = [5, 10, 15, 25];
      const nextAnte = anteSchedule[Math.min(anteSchedule.length - 1, Math.floor((nextHandNum - 1) / 4))];

      const fundedSeats = baseSeats.filter((s) => s.active && s.chips >= 1);
      if (fundedSeats.length < 2) {
        setPhase('BUSTED');
        setOppRevealedCount(5);
        const champion = fundedSeats[0];
        setMatchOutcome(
          champion && champion.seat === latestRef.current.mySeat ? 'VICTORY' : 'DEFEAT'
        );
        setShowdownBanner(
          champion
            ? `${champion.name} ${champion.name === 'You' ? 'stand' : 'stands'} alone with ${champion.chips} Bones!`
            : 'Table chips exhausted.'
        );
        return;
      }

      const prevDealer = resetMatch ? (3 as SeatIndex) : latestRef.current.dealerSeat;
      let nextDealer = prevDealer;
      for (let offset = 1; offset <= 4; offset++) {
        const cand = ((prevDealer + offset) % 4) as SeatIndex;
        if (baseSeats[cand]?.active && baseSeats[cand].chips >= 1) {
          nextDealer = cand;
          break;
        }
      }

      const freshDeck = buildOccultDeck();
      let cursor = 0;
      let nextPot = 0;

      const dealtSeats = baseSeats.map((s) => {
        if (!s.active || s.chips < 1) {
          return {
            ...s,
            active: false,
            hand: [],
            drawPile: [],
            roundCommitted: 0,
            handCommitted: 0,
            folded: true,
            allIn: false,
            actedThisRound: true,
            drewThisHand: true,
            discardIndices: undefined,
            revealedCardIndices: undefined,
            lastDrawCount: undefined,
          };
        }
        const hand = freshDeck.slice(cursor, cursor + 5);
        const drawPile = freshDeck.slice(cursor + 5, cursor + 10);
        cursor += 10;
        const ante = Math.min(s.chips, nextAnte);
        const remChips = s.chips - ante;
        nextPot += ante;
        return {
          ...s,
          chips: remChips,
          hand,
          drawPile,
          discardIndices: undefined,
          revealedCardIndices: undefined,
          lastDrawCount: undefined,
          roundCommitted: 0,
          handCommitted: ante,
          folded: false,
          allIn: remChips === 0,
          actedThisRound: false,
          drewThisHand: false,
        };
      });

      const firstSeat =
        nextEligibleTurnSeat(dealtSeats, nextDealer) ??
        ((dealtSeats.find((s) => s.active && !s.allIn)?.seat ?? 0) as SeatIndex);

      setHandNumber(nextHandNum);
      setDealerSeat(nextDealer);
      setAnteAmount(nextAnte);
      setWinnerSeats([]);
      setSeatActions({});
      setThinkingSeat(null);
      setSeats(dealtSeats);
      setPot(nextPot);
      setPhase('DEALING');
      setTurnSeat(firstSeat);
      setCurrentBet(0);
      setSelectedDiscards([]);
      setRevealAceForDraw(false);
      setFlippingDownIndices([]);
      setMyFreshIndices([]);
      setActingStatusText('');
      setShowdownBanner('');
      setMatchOutcome(null);
      const handNote = `Hand #${nextHandNum} · Dealer: ${dealtSeats[nextDealer]?.name || 'Seat 1'} · ${nextAnte} Bone ante.`;
      pushLog(handNote);

      if (broadcastToPeers) {
        broadcast({
          type: 'SYNC_TABLE',
          table: {
            seats: dealtSeats,
            pot: nextPot,
            phase: 'BET_1',
            turnSeat: firstSeat,
            currentBet: 0,
            showdownBanner: '',
            handNumber: nextHandNum,
            dealerSeat: nextDealer,
            anteAmount: nextAnte,
            winnerSeats: [],
          },
          note: handNote,
        });
      }

      runStaggeredDealFlip(() => {
        setPhase('BET_1');
      });
    },
    [broadcast, clearScheduledTimers, pushLog, runStaggeredDealFlip]
  );

  // ============================================================================
  // RESOLVE SHOWDOWN WITH SIDE-POTS & SEQUENTIAL CARD REVEAL
  // ============================================================================
  const resolveShowdown = useCallback(
    (finalSeats: SeatState[]) => {
      setPhase('SHOWDOWN');
      setActingStatusText('Revealing hands...');

      for (let i = 1; i <= 5; i++) {
        schedule(() => {
          setOppRevealedCount(i);
          try {
            playSound('draw');
          } catch {}
        }, i * 160);
      }

      schedule(() => {
        setActingStatusText('');
        const { winnings, summary } = computeShowdownPayouts(finalSeats);
        const winList = ([0, 1, 2, 3] as SeatIndex[]).filter((idx) => winnings[idx] > 0);
        setWinnerSeats(winList);
        const awardedSeats = finalSeats.map((s) => ({
          ...s,
          chips: s.chips + winnings[s.seat],
        }));
        setSeats(awardedSeats);

        const localSeatIdx = latestRef.current.mySeat;
        const localSeat = awardedSeats[localSeatIdx];
        const survivors = awardedSeats.filter((s) => s.active && s.chips >= 1);

        if (mode === 'SOLO') {
          if (localSeat && localSeat.chips < 1) {
            setPhase('BUSTED');
            setMatchOutcome('DEFEAT');
            const defeatMsg = 'Your bone pile is exhausted. The house claims your wager.';
            setShowdownBanner(defeatMsg);
            pushLog(defeatMsg);
            try { playSound('defeat'); } catch {}
            return;
          }
          if (survivors.length <= 1 && survivors[0]?.seat === localSeatIdx) {
            setPhase('BUSTED');
            setMatchOutcome('VICTORY');
            const winMsg = `Parlor Cleared! ${localSeat.name} ${localSeat.name === 'You' ? 'sweep' : 'sweeps'} the table with ${localSeat.chips} Bones!`;
            setShowdownBanner(winMsg);
            pushLog(winMsg);
            try { playSound('victory'); } catch {}
            return;
          }
        } else if (mode === 'ONLINE') {
          const humanSurvivors = survivors.filter((s) => !s.isBot);
          if (survivors.length <= 1 || humanSurvivors.length === 0) {
            const champ = survivors[0];
            const didIWin = Boolean(champ && champ.seat === localSeatIdx);
            setPhase('BUSTED');
            setMatchOutcome(didIWin ? 'VICTORY' : 'DEFEAT');
            const endMsg = champ
              ? didIWin
                ? `Victory! You swept the parlor with ${champ.chips} Bones!`
                : `Defeat — ${champ.name} claimed the table with ${champ.chips} Bones.`
              : 'All bone piles exhausted.';
            setShowdownBanner(endMsg);
            pushLog(endMsg);
            try { playSound(didIWin ? 'victory' : 'defeat'); } catch {}
            return;
          }
          if (localSeat && localSeat.chips < 1) {
            setMatchOutcome('DEFEAT');
          }
        }

        setShowdownBanner(summary);
        pushLog(summary);
        try {
          playSound(winnings[localSeatIdx] > 0 ? 'victory' : 'defeat');
        } catch {}
      }, 940);
    },
    [pushLog, schedule]
  );

  // ============================================================================
  // APPLY BETTING ACTION (CHECK / BET / CALL / ALL_IN / FOLD)
  // ============================================================================
  const applyBetAction = useCallback(
    (
      actorSeat: SeatIndex,
      action: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD',
      betAmount = 10
    ) => {
      const curSeats = latestRef.current.seats;
      const curPot = latestRef.current.pot;
      const curBet = latestRef.current.currentBet;
      const curPhase = latestRef.current.phase;
      const actor = curSeats[actorSeat];
      if (!actor || !actor.active || actor.folded) return;

      const nextSeats = curSeats.map((s) => ({ ...s }));
      const me = nextSeats[actorSeat];
      let nextPot = curPot;
      let nextBet = curBet;

      if (action === 'FOLD') {
        me.folded = true;
        me.actedThisRound = true;
        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]: { kind: 'FOLD', label: '✕ Folded' },
        }));
        pushLog(`${me.name} folded.`);
        try {
          playSound('sacrifice');
        } catch {}
      } else if (action === 'CHECK') {
        me.actedThisRound = true;
        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]: { kind: 'CHECK', label: '✓ Check' },
        }));
        pushLog(`${me.name} checked.`);
      } else if (action === 'CALL') {
        const toCall = Math.max(0, curBet - me.roundCommitted);
        const paid = Math.min(me.chips, toCall);
        me.chips -= paid;
        me.roundCommitted += paid;
        me.handCommitted += paid;
        me.actedThisRound = true;
        if (me.chips === 0) me.allIn = true;
        nextPot += paid;
        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]:
            me.allIn && paid < toCall
              ? { kind: 'ALL_IN', label: `🔥 Call All-In (${paid})` }
              : { kind: 'CALL', label: `🪙 Call ${paid}` },
        }));
        pushLog(
          me.allIn && paid < toCall
            ? `${me.name} called ALL-IN for ${paid} Bones!`
            : `${me.name} called ${paid} Bones.`
        );
        try {
          playSound('bone');
        } catch {}
      } else if (action === 'BET' || action === 'ALL_IN') {
        const desiredTotal =
          action === 'ALL_IN'
            ? me.roundCommitted + me.chips
            : Math.max(curBet + betAmount, me.roundCommitted + betAmount);
        const maxPossibleTotal = me.roundCommitted + me.chips;
        const targetTotal = Math.min(desiredTotal, maxPossibleTotal);
        const added = Math.max(0, targetTotal - me.roundCommitted);
        if (added <= 0) return;

        me.chips -= added;
        me.roundCommitted += added;
        me.handCommitted += added;
        me.actedThisRound = true;
        if (me.chips === 0) me.allIn = true;
        nextPot += added;

        if (me.roundCommitted > nextBet) {
          nextBet = me.roundCommitted;
          // Re-open action for other non-folded, non-all-in seats
          nextSeats.forEach((s) => {
            if (s.seat !== actorSeat && s.active && !s.folded && !s.allIn) {
              s.actedThisRound = false;
            }
          });
        }

        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]:
            action === 'ALL_IN' || me.allIn
              ? { kind: 'ALL_IN', label: `🔥 All-In (+${added})` }
              : curBet > 0
                ? { kind: 'RAISE', label: `⬆ Raise to ${me.roundCommitted}` }
                : { kind: 'BET', label: `⬆ Bet ${added}` },
        }));
        pushLog(
          action === 'ALL_IN' || me.allIn
            ? `${me.name} shoved ALL-IN (+${added} Bones)!`
            : curBet > 0
              ? `${me.name} raised to ${me.roundCommitted} Bones.`
              : `${me.name} wagered ${added} Bones.`
        );
        try {
          playSound('bone');
        } catch {}
      }

      setSeats(nextSeats);
      setPot(nextPot);
      setCurrentBet(nextBet);
      setActingStatusText('');

      // Check if everyone folded to a single survivor
      const remaining = nextSeats.filter((s) => s.active && !s.folded);
      if (remaining.length <= 1) {
        schedule(() => resolveShowdown(nextSeats), 380);
        return;
      }

      if (isBettingRoundComplete(nextSeats, nextBet)) {
        const resetSeats = nextSeats.map((s) => ({
          ...s,
          roundCommitted: 0,
          actedThisRound: false,
        }));
        setSeats(resetSeats);
        setCurrentBet(0);

        if (curPhase === 'BET_1') {
          schedule(() => {
            setPhase('DRAW');
            pushLog('Draw Phase: each player may discard up to 3 cards.');
          }, 420);
        } else {
          schedule(() => {
            resolveShowdown(resetSeats);
          }, 420);
        }
      } else {
        const nextSeat = nextEligibleTurnSeat(nextSeats, actorSeat);
        if (nextSeat !== null) {
          setTurnSeat(nextSeat);
        }
      }
    },
    [pushLog, resolveShowdown, schedule]
  );

  // ============================================================================
  // APPLY DRAW PHASE (DETERMINISTIC PER-SEAT DRAW PILE)
  // ============================================================================
  const applyDraw = useCallback(
    (actorSeat: SeatIndex, discardIndices: number[], explicitRevealed?: number[]) => {
      const curActor = latestRef.current.seats[actorSeat];
      const isAce = (rank: number) => rank === 14 || rank === 1;
      const hasAce = Boolean(curActor?.hand?.some((c) => c && isAce(c.rank)));
      const maxDiscard = hasAce ? 4 : 3;

      const cleanIdx = Array.from(new Set(discardIndices))
        .filter((i) => i >= 0 && i < 5)
        .slice(0, maxDiscard);

      const finishSwap = () => {
        const curSeats = latestRef.current.seats;
        const nextSeats = curSeats.map((s) => ({ ...s }));
        const actor = nextSeats[actorSeat];
        if (!actor || !actor.active || actor.folded || actor.drewThisHand) return;

        const discardSet = new Set(cleanIdx);
        const pile = [...actor.drawPile];
        const hand = [...actor.hand];
        for (const idx of cleanIdx) {
          const drawn = pile.shift();
          if (drawn) hand[idx] = drawn;
        }

        const keptAceIndices = hand
          .map((c, idx) => (!discardSet.has(idx) && c && isAce(c.rank) ? idx : -1))
          .filter((idx) => idx >= 0);

        const nextRevealed = Array.from(
          new Set([
            ...(actor.revealedCardIndices || []).filter((idx) => !discardSet.has(idx)),
            ...(explicitRevealed || []).filter((idx) => !discardSet.has(idx)),
            ...(cleanIdx.length === 4 ? keptAceIndices : []),
          ])
        );

        actor.drawPile = pile;
        actor.hand = hand;
        actor.drewThisHand = true;
        actor.discardIndices = cleanIdx;
        actor.lastDrawCount = cleanIdx.length;
        actor.revealedCardIndices = nextRevealed;

        setSeats(nextSeats);

        if (actorSeat === latestRef.current.mySeat && cleanIdx.length > 0) {
          setFlippingDownIndices([]);
          setMyFreshIndices(cleanIdx);
          schedule(() => setMyFreshIndices([]), 1200);
        }

        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]:
            cleanIdx.length === 0
              ? { kind: 'STAND_PAT', label: '✋ Stood Pat' }
              : {
                  kind: 'DRAW',
                  label: `↻ Drew ${cleanIdx.length} Card${cleanIdx.length === 1 ? '' : 's'}`,
                },
        }));
        pushLog(
          cleanIdx.length === 0
            ? `${actor.name} stood pat.`
            : `${actor.name} discarded ${cleanIdx.length} card${cleanIdx.length === 1 ? '' : 's'}.`
        );
        try {
          playSound('draw');
        } catch {}

        const contenders = nextSeats.filter((s) => s.active && !s.folded);
        const allDrew = contenders.every((s) => s.drewThisHand);
        if (allDrew) {
          schedule(() => {
            const canStillBet = contenders.filter((s) => !s.allIn);
            if (canStillBet.length <= 1) {
              resolveShowdown(nextSeats);
            } else {
              const firstBetSeat = canStillBet[0].seat;
              setPhase('BET_2');
              setTurnSeat(firstBetSeat);
              setCurrentBet(0);
              pushLog('Final Betting Round.');
            }
          }, 520);
        }
      };

      if (actorSeat === latestRef.current.mySeat && cleanIdx.length > 0) {
        setFlippingDownIndices(cleanIdx);
        try {
          playSound('bone');
        } catch {}
        schedule(finishSwap, 250);
      } else {
        finishSwap();
      }
    },
    [pushLog, resolveShowdown, schedule]
  );

  // ============================================================================
  // AI BOTS (SOLO OR HOST-AUTHORITATIVE IN ONLINE ROOMS)
  // ============================================================================
  useEffect(() => {
    const canDriveBots = mode === 'SOLO' || (mode === 'ONLINE' && mySeat === 0);
    if (!canDriveBots) return;
    if (phase === 'DEALING' || phase === 'SHOWDOWN' || phase === 'BUSTED') return;

    const BOT_THINK_FLAVOR: Record<string, string[]> = {
      'The Dealer': [
        'The Dealer studies the baize in silence...',
        'The Dealer calculates the pot odds...',
        'The Dealer taps a single bone against the rail...',
      ],
      'The Zealot': [
        'The Zealot grins over the rim of their cards...',
        'The Zealot eyes your stack hungrily...',
        'The Zealot drums impatient fingers on the felt...',
      ],
      'The Hoarder': [
        'The Hoarder counts their bone pile twice...',
        'The Hoarder clutches their cards close...',
        'The Hoarder squints at the wager...',
      ],
    };

    // During DRAW, let all active human seats draw first, then bots draw one by one
    if (phase === 'DRAW') {
      const humansPending = seats.some(
        (s) => s.active && !s.isBot && !s.folded && !s.drewThisHand
      );
      if (humansPending) return;

      const nextBotToDraw = seats.find(
        (s) => s.active && s.isBot && !s.folded && !s.drewThisHand
      );
      if (!nextBotToDraw) return;

      setThinkingSeat(nextBotToDraw.seat);
      setActingStatusText(`${nextBotToDraw.name} is inspecting their hand...`);
      const drawDelay = 1150 + Math.floor(Math.random() * 550);
      const timer = window.setTimeout(() => {
        setThinkingSeat(null);
        setActingStatusText('');
        const isAce = (rank: number) => rank === 14 || rank === 1;
        const freq = new Map<number, number>();
        for (const c of nextBotToDraw.hand) freq.set(c.rank, (freq.get(c.rank) || 0) + 1);

        const botHasAce = nextBotToDraw.hand.some((c) => c && isAce(c.rank));
        const maxBotDiscard = botHasAce ? 4 : 3;
        const discards: number[] = [];

        nextBotToDraw.hand.forEach((c, idx) => {
          const count = freq.get(c.rank) || 1;
          if (isAce(c.rank) && maxBotDiscard < 4) return;
          if (count === 1 && c.rank < 12 && discards.length < maxBotDiscard) {
            discards.push(idx);
          }
        });
        if (botHasAce && discards.length < 4 && evaluateHand(nextBotToDraw.hand).tier === 0) {
          nextBotToDraw.hand.forEach((c, idx) => {
            if (!isAce(c.rank) && !discards.includes(idx) && discards.length < 4) {
              discards.push(idx);
            }
          });
        }

        const keptAceIndices =
          discards.length === 4
            ? nextBotToDraw.hand
                .map((c, idx) => (!discards.includes(idx) && c && isAce(c.rank) ? idx : -1))
                .filter((idx) => idx >= 0)
            : [];

        applyDraw(nextBotToDraw.seat, discards, keptAceIndices);
        if (mode === 'ONLINE') {
          broadcast({
            type: 'DRAW_DONE',
            actorSeat: nextBotToDraw.seat,
            discardIndices: discards,
            revealedCardIndices: keptAceIndices,
          });
        }
      }, drawDelay);
      return () => window.clearTimeout(timer);
    }

    // During BET_1 / BET_2, act when turnSeat is a bot with bluff detection & public table knowledge
    if (phase === 'BET_1' || phase === 'BET_2') {
      const actor = seats[turnSeat];
      if (!actor || !actor.active || !actor.isBot || actor.folded || actor.allIn) return;

      const isAce = (rank: number) => rank === 14 || rank === 1;
      const ev = evaluateHand(actor.hand);
      const toCall = Math.max(0, currentBet - actor.roundCommitted);
      const liveOpponents = seats.filter(
        (s) => s.active && !s.folded && s.seat !== actor.seat
      );

      const oppRevealedAce = liveOpponents.some((s) =>
        (s.revealedCardIndices || []).some((rIdx) => {
          const card = s.hand[rIdx];
          return card && isAce(card.rank);
        })
      );
      const bigDrawOpponents = liveOpponents.filter((s) => (s.lastDrawCount ?? 0) >= 3).length;
      const standPatOpponents = liveOpponents.filter((s) => s.drewThisHand && (s.lastDrawCount ?? 0) === 0).length;

      const aggressor = [...liveOpponents].sort(
        (a, b) => b.roundCommitted - a.roundCommitted
      )[0];
      const aggDraw = aggressor?.lastDrawCount ?? 0;
      const aggRevealedAce = Boolean(
        aggressor?.revealedCardIndices?.some((rIdx) => {
          const card = aggressor.hand[rIdx];
          return card && isAce(card.rank);
        })
      );

      let bluffScore = 0.25;
      if (toCall >= 20) bluffScore += 0.22;
      if (toCall >= actor.chips * 0.65) bluffScore += 0.14;
      if (aggDraw >= 3) bluffScore += 0.2;
      if (phase === 'BET_2' && aggDraw === 0 && !aggRevealedAce) bluffScore -= 0.12;
      if (aggRevealedAce) bluffScore -= 0.28;
      bluffScore = Math.max(0, Math.min(1, bluffScore));

      const lines = BOT_THINK_FLAVOR[actor.name] || [`${actor.name} is weighing the pot...`];
      const tellLine = lines[Math.floor(Math.random() * lines.length)];

      setThinkingSeat(actor.seat);
      setActingStatusText(tellLine);

      const thinkMs =
        toCall > 0 || ev.tier >= 2 || oppRevealedAce
          ? 1500 + Math.floor(Math.random() * 750)
          : 1150 + Math.floor(Math.random() * 500);

      const timer = window.setTimeout(() => {
        setThinkingSeat(null);
        setActingStatusText('');
        let chosenAction: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD' = 'CHECK';
        let chosenAmount = 10;

        if (toCall > 0) {
          const potOddsPressure = toCall / Math.max(10, pot + toCall);
          if (ev.tier >= 2) {
            chosenAction = toCall >= actor.chips && ev.tier >= 3 ? 'ALL_IN' : 'CALL';
          } else if (ev.tier === 1) {
            if (aggRevealedAce && toCall >= 25 && ev.tier === 1) {
              chosenAction = Math.random() < 0.65 ? 'FOLD' : 'CALL';
            } else if (bluffScore >= 0.52 && toCall <= actor.chips * 0.85) {
              chosenAction = 'CALL';
            } else if (potOddsPressure > 0.45 && toCall >= 25 && Math.random() < 0.5) {
              chosenAction = 'FOLD';
            } else {
              chosenAction = toCall >= actor.chips ? 'ALL_IN' : 'CALL';
            }
          } else {
            if (bluffScore >= 0.64 && toCall <= 15 && Math.random() < 0.42) {
              chosenAction = 'CALL';
            } else if (toCall >= 15 || potOddsPressure > 0.25) {
              chosenAction = 'FOLD';
            } else {
              chosenAction = Math.random() < 0.65 ? 'FOLD' : 'CALL';
            }
          }
        } else {
          const faceDanger = oppRevealedAce || standPatOpponents > 0;
          if (ev.tier >= 3 && actor.chips <= 25 && Math.random() < 0.55) {
            chosenAction = 'ALL_IN';
          } else if (ev.tier >= 2 && actor.chips >= 10) {
            chosenAction = 'BET';
            chosenAmount = actor.chips >= 25 && Math.random() < 0.45 ? 20 : 10;
          } else if (ev.tier === 1 && actor.chips >= 10) {
            const betChance = faceDanger ? 0.35 : bigDrawOpponents > 0 ? 0.68 : 0.55;
            if (Math.random() < betChance) {
              chosenAction = 'BET';
              chosenAmount = !faceDanger && bigDrawOpponents > 0 && actor.chips >= 25 && Math.random() < 0.35 ? 20 : 10;
            } else {
              chosenAction = 'CHECK';
            }
          } else if (
            ev.tier === 0 &&
            actor.chips >= 20 &&
            !oppRevealedAce &&
            bigDrawOpponents >= 1 &&
            Math.random() < 0.24
          ) {
            chosenAction = 'BET';
            chosenAmount = 10;
          } else {
            chosenAction = 'CHECK';
          }
        }

        applyBetAction(actor.seat, chosenAction, chosenAmount);
        if (mode === 'ONLINE') {
          broadcast({
            type: 'ACTION',
            actorSeat: actor.seat,
            action: chosenAction,
            amount: chosenAmount,
          });
        }
      }, thinkMs);
      return () => window.clearTimeout(timer);
    }
  }, [mode, mySeat, phase, seats, turnSeat, currentBet, applyBetAction, applyDraw, broadcast]);

  // ============================================================================
  // SUPABASE REALTIME 4-SEAT ROOM PAIRING
  // ============================================================================
  const connectToRoom = (code: string, isHost: boolean) => {
    if (!supabase) {
      setConnStatus('Supabase keys missing in .env.local — use Solo Table.');
      return;
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const cleanCode = code.trim().toUpperCase();
    const cleanName = playerName.trim() || (isHost ? 'Host' : 'Traveler');
    try {
      localStorage.setItem('bone_stud_alias', cleanName);
    } catch {}
    setRoomCode(cleanCode);
    setMode('ONLINE');
    setConnStatus(`Tuning ritual channel ${cleanCode}...`);

    const ch = supabase.channel(`bone-stud:${cleanCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: clientIdRef.current },
      },
    });

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState();
      const list: Array<{ clientId: string; name: string; joinedAt: number }> = [];
      for (const [key, metas] of Object.entries(state)) {
        const m = (metas as any[])[0];
        list.push({
          clientId: key,
          name: m?.name || 'Traveler',
          joinedAt: m?.joinedAt || 0,
        });
      }
      list.sort((a, b) => a.joinedAt - b.joinedAt);
      const capped = list.slice(0, 4);
      setOnlineOccupants(capped);

      const idx = capped.findIndex((o) => o.clientId === clientIdRef.current);
      if (idx >= 0 && idx <= 3) {
        setMySeat(idx as SeatIndex);
      }

      if (capped.length < 2) {
        setConnStatus(`Share code ${cleanCode} — awaiting players (${capped.length}/4 seated)...`);
      } else {
        setConnStatus(`${capped.length}/4 players seated at the parlor.`);
        if (!isHost && latestRef.current.seats[0].hand.length === 0) {
          ch.send({ type: 'broadcast', event: 'poker', payload: { type: 'REQUEST_SYNC' } });
        }
      }
    });

    ch.on('broadcast', { event: 'poker' }, ({ payload }: { payload: BroadcastPayload }) => {
      if (!payload) return;
      if (payload.type === 'REQUEST_SYNC' && latestRef.current.mySeat === 0) {
        const cur = latestRef.current;
        if (cur.seats[0].hand.length > 0) {
          broadcast({
            type: 'SYNC_TABLE',
            table: {
              seats: cur.seats,
              pot: cur.pot,
              phase: cur.phase,
              turnSeat: cur.turnSeat,
              currentBet: cur.currentBet,
              showdownBanner: cur.showdownBanner,
            },
          });
        }
      } else if (payload.type === 'SYNC_TABLE' && payload.table) {
        clearScheduledTimers();
        const t = payload.table;
        setSeats(t.seats);
        setPot(t.pot);
        setPhase('DEALING');
        setTurnSeat(t.turnSeat);
        setCurrentBet(t.currentBet);
        if (typeof t.handNumber === 'number') setHandNumber(t.handNumber);
        if (typeof t.dealerSeat === 'number') setDealerSeat(t.dealerSeat);
        if (typeof t.anteAmount === 'number') setAnteAmount(t.anteAmount);
        setWinnerSeats(t.winnerSeats || []);
        setSelectedDiscards([]);
        setFlippingDownIndices([]);
        setMyFreshIndices([]);
        setActingStatusText('');
        setShowdownBanner(t.showdownBanner || '');
        if (t.phase !== 'BUSTED') setMatchOutcome(null);
        if (payload.note) pushLog(payload.note);
        runStaggeredDealFlip(() => setPhase(t.phase === 'DEALING' ? 'BET_1' : t.phase));
      } else if (
        payload.type === 'ACTION' &&
        typeof payload.actorSeat === 'number' &&
        payload.action
      ) {
        applyBetAction(payload.actorSeat, payload.action, payload.amount || 10);
      } else if (payload.type === 'DRAW_DONE' && typeof payload.actorSeat === 'number') {
        applyDraw(
          payload.actorSeat,
          payload.discardIndices || [],
          payload.revealedCardIndices
        );
      } else if (payload.type === 'REQUEST_NEXT_HAND' && latestRef.current.mySeat === 0) {
        dealNewHand(latestRef.current.seats, true);
      } else if (payload.type === 'REQUEST_REMATCH' && latestRef.current.mySeat === 0) {
        const restacked = latestRef.current.seats.map((s) =>
          s.seated ? { ...s, active: true, chips: 100 } : s
        );
        dealNewHand(restacked, true, true);
      }
    });

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({ name: cleanName, joinedAt: Date.now() });
      }
    });

    channelRef.current = ch;
  };

  const startOnlineMatchFromLobby = () => {
    const next = createEmptySeats();
    const humans = onlineOccupants.slice(0, 4);
    humans.forEach((occ, i) => {
      next[i] = {
        ...next[i],
        seated: true,
        active: true,
        name: occ.name,
        isBot: false,
        chips: 100,
      };
    });
    const botsToAdd = Math.min(onlineBotCount, 4 - humans.length);
    for (let b = 0; b < botsToAdd; b++) {
      const slot = humans.length + b;
      next[slot] = {
        ...next[slot],
        seated: true,
        active: true,
        name: BOT_NAMES[b],
        isBot: true,
        chips: 100,
      };
    }
    dealNewHand(next, true, true);
  };

  const startSoloTable = (seatCount: 2 | 4) => {
    setMode('SOLO');
    setMySeat(0);
    const next = createEmptySeats();
    next[0] = {
      ...next[0],
      seated: true,
      active: true,
      name: playerName.trim() || 'You',
      isBot: false,
      chips: 100,
    };
    for (let i = 1; i < seatCount; i++) {
      next[i] = {
        ...next[i],
        seated: true,
        active: true,
        name: BOT_NAMES[i - 1],
        isBot: true,
        chips: 100,
      };
    }
    dealNewHand(next, false, true);
  };

  const handlePlayerBetAction = (
    action: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD',
    amount = 10
  ) => {
    if (turnSeat !== mySeat || phase === 'DEALING') return;
    applyBetAction(mySeat, action, amount);
    if (mode === 'ONLINE') {
      broadcast({ type: 'ACTION', actorSeat: mySeat, action, amount });
    }
  };

  const handlePlayerConfirmDraw = () => {
    const me = seats[mySeat];
    if (phase !== 'DRAW' || !me || me.folded || me.drewThisHand) return;
    const isAceRank = (r: number) => r === 14 || r === 1;
    const myAceIndices = me.hand
      .map((c, i) => (c && isAceRank(c.rank) ? i : -1))
      .filter((i) => i >= 0);
    const picks = [...selectedDiscards];
    const revealedPicks =
      revealAceForDraw || picks.length === 4
        ? myAceIndices.filter((i) => !picks.includes(i))
        : [];
    setSelectedDiscards([]);
    setRevealAceForDraw(false);
    applyDraw(mySeat, picks, revealedPicks);
    if (mode === 'ONLINE') {
      broadcast({
        type: 'DRAW_DONE',
        actorSeat: mySeat,
        discardIndices: picks,
        revealedCardIndices: revealedPicks,
      });
    }
  };

  const handleNextHand = () => {
    if (mode === 'SOLO' || mySeat === 0) {
      dealNewHand(seats, mode === 'ONLINE');
    } else {
      broadcast({ type: 'REQUEST_NEXT_HAND' });
    }
  };

  const handleRematch = () => {
    const restacked = seats.map((s) =>
      s.seated ? { ...s, active: true, chips: 100 } : s
    );
    if (mode === 'SOLO' || mySeat === 0) {
      dealNewHand(restacked, mode === 'ONLINE', true);
    } else {
      broadcast({ type: 'REQUEST_REMATCH' });
      pushLog('Rematch requested from Host...');
    }
  };

  const returnToParlorLobby = () => {
    clearScheduledTimers();
    if (channelRef.current && supabase) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    setSeats(createEmptySeats());
    setOnlineOccupants([]);
    setOnlineBotCount(0);
    setPot(0);
    setCurrentBet(0);
    setShowdownBanner('');
    setMatchOutcome(null);
    setConnStatus('');
    setMode('LOBBY');
  };

  // Relative seat mapping: local player is always bottom; others sit Top, Left, Right
  const myState = seats[mySeat];
  const leftSeat = seats[((mySeat + 1) % 4) as SeatIndex];
  const topSeat = seats[((mySeat + 2) % 4) as SeatIndex];
  const rightSeat = seats[((mySeat + 3) % 4) as SeatIndex];

  const toCall = myState ? Math.max(0, currentBet - myState.roundCommitted) : 0;
  const myEval =
    myState && myState.hand.length === 5 && myRevealedCount >= 5
      ? evaluateHand(myState.hand)
      : null;
  const activeHandStarted = seats.some((s) => s.active && s.hand.length === 5);

  const BOT_TITLES: Record<string, string> = {
    'The Dealer': 'Tactician',
    'The Zealot': 'Maniac',
    'The Hoarder': 'Miser',
  };

  const ACTION_BADGE_STYLES: Record<
    'CHECK' | 'CALL' | 'BET' | 'RAISE' | 'ALL_IN' | 'FOLD' | 'DRAW' | 'STAND_PAT',
    string
  > = {
    CHECK: 'bg-stone-900/95 border-stone-400 text-stone-100',
    CALL: 'bg-amber-950/95 border-amber-400 text-amber-200',
    BET: 'bg-[#361316]/95 border-amber-300 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.3)]',
    RAISE: 'bg-[#451317]/95 border-amber-300 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.4)]',
    ALL_IN: 'bg-red-950/95 border-red-400 text-red-100 shadow-[0_0_16px_rgba(239,68,68,0.5)]',
    FOLD: 'bg-stone-950/95 border-stone-600 text-stone-400',
    DRAW: 'bg-[#1b1224]/95 border-purple-400/80 text-purple-200',
    STAND_PAT: 'bg-[#121c18]/95 border-emerald-400/80 text-emerald-200',
  };

  const renderOpponentSeat = (seatObj: SeatState, position: 'TOP' | 'LEFT' | 'RIGHT') => {
    if (!seatObj || !seatObj.active) return null;
    const isTurn =
      ((phase === 'BET_1' || phase === 'BET_2') && turnSeat === seatObj.seat) ||
      (phase === 'DRAW' && !seatObj.folded && !seatObj.drewThisHand && thinkingSeat === seatObj.seat);
    const isThinking = thinkingSeat === seatObj.seat;
    const isOnlineWaiting =
      mode === 'ONLINE' &&
      !seatObj.isBot &&
      ((phase === 'BET_1' || phase === 'BET_2') && turnSeat === seatObj.seat);
    const isReveal = (phase === 'SHOWDOWN' || phase === 'BUSTED') && !seatObj.folded;
    const isDealer = dealerSeat === seatObj.seat;
    const isWinner = winnerSeats.includes(seatObj.seat) && (phase === 'SHOWDOWN' || phase === 'BUSTED');
    const lastAction = seatActions[seatObj.seat];
    const seatEval =
      isReveal && oppRevealedCount >= 5 && seatObj.hand.length === 5
        ? evaluateHand(seatObj.hand)
        : null;

    return (
      <div
        className={`relative flex flex-col items-center gap-1.5 transition-all ${
          seatObj.folded ? 'opacity-50' : ''
        }`}
      >
        <div
          className={`px-3 py-1.5 bg-[#12090a]/95 border-2 flex flex-wrap items-center justify-center gap-2 text-xs shadow-[0_6px_18px_rgba(0,0,0,0.9)] ${
            isWinner
              ? 'border-amber-300 ring-2 ring-amber-400/60 bg-[#26160e] text-amber-100'
              : isTurn
                ? 'border-amber-400 ring-2 ring-amber-400/40 text-amber-100'
                : 'border-[#634330]/85 text-[#e8d8be]'
          }`}
        >
          {isDealer && (
            <span
              title="Dealer Button (Acts Last)"
              className="w-5 h-5 rounded-full bg-amber-300 text-[#140905] font-['Cinzel',_serif] text-[11px] font-black flex items-center justify-center border border-amber-100 shrink-0"
            >
              D
            </span>
          )}
          <span className="font-['Cinzel',_serif] font-black uppercase tracking-wider">
            {seatObj.name}
          </span>
          {seatObj.isBot && BOT_TITLES[seatObj.name] && (
            <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-[#1c1012] border border-[#5e3c2c] text-[#cbb69d]">
              {BOT_TITLES[seatObj.name]}
            </span>
          )}
          <span className="text-[#f4d78b] font-black text-sm">🦴 {seatObj.chips}</span>
          {seatObj.roundCommitted > 0 && (phase === 'BET_1' || phase === 'BET_2') && (
            <span className="px-1.5 py-0.5 bg-amber-950/90 border border-amber-600/80 text-[10px] font-bold text-amber-200">
              In: {seatObj.roundCommitted}
            </span>
          )}
          {seatObj.allIn && (
            <span className="px-1.5 py-0.5 bg-red-950 border border-red-400 text-[10px] font-black text-red-200">
              ALL-IN
            </span>
          )}
          {seatObj.folded && (
            <span className="px-1.5 py-0.5 bg-stone-900 border border-stone-600 text-[10px] font-bold text-stone-400">
              FOLD
            </span>
          )}
          {seatEval && (
            <span className="px-2 py-0.5 bg-red-950/95 border border-amber-400 text-[11px] text-amber-200 font-black">
              {seatEval.name}
            </span>
          )}
        </div>

        <div className="relative flex flex-col items-center">
          {(isThinking || isOnlineWaiting || lastAction) && !isReveal && (
            <div className="mb-1 z-20 flex items-center justify-center">
              {isThinking || isOnlineWaiting ? (
                <span className="px-2.5 py-0.5 bg-[#1a0d0e]/95 border border-amber-400 text-[11px] font-['Cinzel',_serif] font-black uppercase tracking-wider text-amber-200 shadow-[0_4px_14px_rgba(0,0,0,0.9)] flex items-center gap-1.5 animate-pulse">
                  <span>⏳</span>
                  <span>{isThinking ? 'Thinking…' : 'Acting…'}</span>
                </span>
              ) : lastAction ? (
                <span
                  className={`px-2.5 py-0.5 border text-[11px] font-['Cinzel',_serif] font-black uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.9)] ${ACTION_BADGE_STYLES[lastAction.kind]}`}
                >
                  {lastAction.label}
                </span>
              ) : null}
            </div>
          )}

          <div className={`flex items-center justify-center ${position === 'TOP' ? 'gap-2' : '-space-x-2.5'}`}>
          {seatObj.hand.map((card, i) => (
            <OccultPokerCardView
              key={`seat-${seatObj.seat}-${card.id}-${i}`}
              card={card}
              faceUp={isReveal && i < oppRevealedCount}
              isFresh={isWinner}
              isFolded={seatObj.folded}
              dealDelayMs={i * 65}
              size={position === 'TOP' ? 'sm' : 'xs'}
            />
          ))}
          </div>
        </div>
      </div>
    );
  };

  if (stealthMode) {
    const todayStr = new Date().toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    });
    const mainRows = [
      {
        client: 'Raritan Twp, Hunterdon County, NJ',
        customer: 'Valiant Energy Service',
        job: '28283',
        date: todayStr,
        times: '800-1700',
        address: '412 Old York Rd',
        desc: 'Traffic Control - Replacing Poles & Electrical Equipment',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 12:52:35 PM`,
        selected: true,
      },
      {
        client: 'Rahway, NJ',
        customer: 'Verizon',
        job: '6283',
        date: todayStr,
        times: '700-1500',
        address: '1180 St Georges Ave',
        desc: 'Traffic Control - Manhole Work',
        signups: 5,
        needed: 2,
        immed: 'No',
        awarded: `${todayStr} 12:59:28 PM`,
      },
      {
        client: 'Bradley Beach, NJ',
        customer: 'JCP&L- Long Branch',
        job: '4867',
        date: todayStr,
        times: '800-1400',
        address: '604 Main St',
        desc: 'Traffic Control - Replace pole and OH transformer',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Bradley Beach, NJ',
        customer: 'Fernandes Construction Inc.',
        job: '4868',
        date: todayStr,
        times: '730-1700',
        address: '215 Ocean Park Ave',
        desc: 'Traffic Control',
        signups: 0,
        needed: 3,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Roselle Park, Union County, NJ',
        customer: 'Lantier Construction',
        job: '10017',
        date: todayStr,
        times: '700-1700',
        address: '309 Westfield Ave E',
        desc: 'Traffic Control',
        signups: 3,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Roselle Park, Union County, NJ',
        customer: 'Crossroads Paving Company',
        job: '10018',
        date: todayStr,
        times: '700-1700',
        address: '142 Chestnut St',
        desc: 'Traffic Control - TOWN JOB ** UPDATED LOCATION: Chestnut St / Colfax Ave *** as of 11/18 @ 3PM',
        signups: 2,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Plainville, CT',
        customer: 'Kovacs Construction',
        job: '11777',
        date: todayStr,
        times: '700-1500',
        address: '88 New Britain Ave',
        desc: 'Traffic Control - Unloading Concrete Pump Station',
        signups: 1,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:04:49 PM`,
      },
      {
        client: 'Cranford, NJ',
        customer: 'Frank Galbraith & Son',
        job: '25475',
        date: todayStr,
        times: '1500-1900',
        address: '510 South Ave E',
        desc: 'EMERGENCY Traffic Control - Curb Box Replacement',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:06:08 PM`,
      },
      {
        client: 'Byram, NJ',
        customer: 'Gray Supply',
        job: '439',
        date: todayStr,
        times: '1900-500',
        address: '19 Route 206 N',
        desc: 'Traffic Control OVERNIGHT - GAS INSTALLATION',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:07:40 PM`,
      },
    ];

    const transferRows = [
      {
        client: 'Carneys Point, NJ',
        customer: 'Atlantic City Electric',
        job: '424',
        date: todayStr,
        times: '800-1700',
        address: 'North Stumpy Rd/NJ-48',
        desc: 'Traffic Control',
        agency: 'Pennsville',
        needed: 1,
        awarded: `${todayStr} 1:01:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'NPK',
        job: '1516',
        date: todayStr,
        times: '800-1400',
        address: '105 County Rd 639, Bloomsbury',
        desc: 'Traffic Control - 1 Lane Closure to load Matting in JCPL Right of way',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1517',
        date: todayStr,
        times: '1100-1500',
        address: '1401 Chestnut St',
        desc: 'Traffic control - water main project - 1 OFFICER NEEDED 1 FULL SHIFT AND 1 OFFICER 1100-1500',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1521',
        date: todayStr,
        times: '700-1500',
        address: '1401 Chestnut St',
        desc: 'Traffic control - water main project OFFICER NEEDED 1 FULL SHIFT AND 1 OFFICER 1100-1500',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1509',
        date: todayStr,
        times: '700-1500',
        address: '1401 Chestnut St Phillipsburg',
        desc: 'Traffic control - water main project',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
    ];

    const mainCols = [
      'Client',
      'Customer',
      'Job #',
      'Date',
      'Times',
      'Address',
      'Description',
      'Signups',
      'Needed',
      'Immed Award',
      'Award Date/Time',
    ];

    const transferCols = [
      'Client',
      'Customer',
      'Job #',
      'Date',
      'Times',
      'Address',
      'Description',
      'Transfer Agency',
      'Needed',
      'Award Date/Time',
    ];

    return (
      <div
        style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        className="relative w-full h-full bg-white text-[#222222] overflow-auto select-text flex flex-col"
      >
        <div className="px-3 py-2 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-baseline gap-1.5">
            <div className="flex items-center font-black tracking-tighter text-[22px] leading-none">
              <span className="text-[#004b8d]">JOBS</span>
              <span className="mx-0.5 px-1 py-0.5 bg-[#f59e0b] text-white text-[19px] leading-none rounded-[1px]">
                4
              </span>
              <span className="text-[#004b8d]">BLUE</span>
            </div>
            <span className="text-[7.5px] font-bold tracking-[0.08em] text-[#4b5563] uppercase">
              MANAGED SERVICES FOR EXTRA DUTY
            </span>
          </div>
        </div>

        <div className="px-4 py-2 bg-[#1c2126] text-white text-[11px] flex items-center justify-between shrink-0">
          <span className="font-normal">Agent Dashboard</span>
          <button
            type="button"
            onClick={() => setStealthMode(false)}
            className="text-white hover:underline cursor-pointer bg-transparent border-0 p-0 text-[11px]"
          >
            Logout
          </button>
        </div>

        <div className="px-3 pt-2.5 pb-2 bg-white flex flex-wrap items-center gap-4 shrink-0">
          <div className="flex flex-col gap-1">
            <div className="text-[11px] text-[#333333] text-center">Select Dates</div>
            <div className="flex items-center gap-1">
              <input
                type="text"
                readOnly
                value={todayStr}
                className="w-[74px] px-1.5 py-0.5 border border-[#b8b8b8] text-[10.5px] text-[#222222] bg-white"
              />
              <span className="px-1 py-0.5 border border-[#b8b8b8] bg-[#f3f3f3] text-[9px] text-[#555555]">
                📅
              </span>
              <input
                type="text"
                readOnly
                value={todayStr}
                className="w-[74px] px-1.5 py-0.5 border border-[#b8b8b8] text-[10.5px] text-[#222222] bg-white"
              />
              <span className="px-1 py-0.5 border border-[#b8b8b8] bg-[#f3f3f3] text-[9px] text-[#555555]">
                📅
              </span>
            </div>
            <select
              aria-label="Filter Preset"
              className="w-full px-1 py-0.5 border border-[#93c5fd] text-[10.5px] bg-white text-[#222222]"
            >
              <option value=""></option>
              <option value="all">All Active Shifts</option>
            </select>
          </div>

          <button
            type="button"
            className="px-7 py-2 bg-[#f8f8f8] hover:bg-[#eeeeee] border border-[#cccccc] text-[11px] font-bold text-[#111111] shadow-[0_1px_1px_rgba(0,0,0,0.06)]"
          >
            Clients (All)
          </button>

          <button
            type="button"
            className="px-7 py-2 bg-gradient-to-b from-[#f9f9f9] to-[#e9e9e9] hover:from-[#f0f0f0] hover:to-[#e0e0e0] border border-[#bdbdbd] text-[11px] text-[#222222] shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
          >
            Search
          </button>

          <button
            type="button"
            onClick={() => setStealthMode(false)}
            title="Return to Table (~ or ESC)"
            className="px-6 py-2 bg-[#f8f8f8] hover:bg-[#eeeeee] border border-[#cccccc] text-[11px] font-bold text-[#111111] shadow-[0_1px_1px_rgba(0,0,0,0.06)] cursor-pointer"
          >
            Exit Award Mode
          </button>
        </div>

        <div className="px-2">
          <div className="border border-[#c5c9ce] overflow-x-auto">
            <table className="w-full border-collapse text-[10.5px] leading-tight">
              <thead>
                <tr className="bg-[#004b8d] text-white text-left">
                  {mainCols.map((col) => (
                    <th
                      key={col}
                      className="px-2 py-1.5 font-bold border-r border-[#0a5ca3] last:border-r-0 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
                <tr className="bg-[#dcdfe3] border-b border-[#b8bdc4]">
                  {mainCols.map((col) => (
                    <th key={`filter-${col}`} className="px-1.5 py-1 border-r border-[#c5c9ce] last:border-r-0">
                      <input
                        type="text"
                        aria-label={`Filter ${col}`}
                        className="w-full max-w-[78px] h-[18px] px-1 bg-white border border-[#b4b9c0] text-[10px] text-[#222222]"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mainRows.map((row) => (
                  <tr
                    key={row.job}
                    className={
                      row.selected
                        ? 'bg-[#73808c] text-[#11161b] border-b border-[#b8bdc4]'
                        : 'bg-white hover:bg-[#f1f5f9] text-[#222222] border-b border-[#e5e7eb]'
                    }
                  >
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.client}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.customer}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.job}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.date}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.times}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.address}</td>
                    <td className="px-2 py-1.5 max-w-[230px]">{row.desc}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.signups}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.needed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.immed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.awarded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-2 mt-6 pb-4">
          <div className="text-center font-bold text-[12.5px] text-[#111111] mb-1">
            Open Transfers
          </div>
          <div className="border border-[#c5c9ce] overflow-x-auto">
            <table className="w-full border-collapse text-[10.5px] leading-tight">
              <thead>
                <tr className="bg-[#004b8d] text-white text-left">
                  {transferCols.map((col) => (
                    <th
                      key={col}
                      className="px-2 py-1.5 font-bold border-r border-[#0a5ca3] last:border-r-0 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
                <tr className="bg-[#dcdfe3] border-b border-[#b8bdc4]">
                  {transferCols.map((col) => (
                    <th key={`tr-filter-${col}`} className="px-1.5 py-1 border-r border-[#c5c9ce] last:border-r-0">
                      <input
                        type="text"
                        aria-label={`Filter Transfer ${col}`}
                        className="w-full max-w-[78px] h-[18px] px-1 bg-white border border-[#b4b9c0] text-[10px] text-[#222222]"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transferRows.map((row) => (
                  <tr
                    key={row.job}
                    className="bg-white hover:bg-[#f1f5f9] text-[#222222] border-b border-[#e5e7eb]"
                  >
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.client}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.customer}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.job}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.date}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.times}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      <span className="underline text-[#111111]">{row.address}</span>
                    </td>
                    <td className="px-2 py-1.5 max-w-[260px]">{row.desc}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.agency}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.needed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.awarded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#070405] text-[#f2e8d5] font-mono select-none overflow-hidden flex flex-col">
      {/* Warm Overhead Lantern & Vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(135,28,24,0.34) 0%, rgba(28,8,9,0.88) 58%, #040203 100%)',
        }}
      />

      {/* Top Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-[#0d0708]/95 border-b border-[#593326]/85 shrink-0">
        <div className="flex items-center gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.24em] text-[#c49a5c]">
              Secret Parlor · 5-Card Draw
            </div>
            <h2 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.2em] text-[#f5e6c8]">
              Bone Stud
            </h2>
          </div>
          {mode !== 'LOBBY' && handNumber > 0 && (
            <div className="px-3 py-1 bg-[#170c0d] border border-[#7c5c3e] text-xs font-bold text-[#f4d78b]">
              Hand #{handNumber} · Ante {anteAmount}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {mode === 'ONLINE' && (
            <div className="px-3 py-1.5 bg-[#160c0e] border border-[#7c5c3e] text-xs text-[#f4d78b]">
              Room: <span className="font-bold tracking-widest">{roomCode}</span> ·{' '}
              {onlineOccupants.length}/4 Seated
            </div>
          )}
          <button
            type="button"
            onClick={() => setStealthMode(true)}
            title="Switch to Agent Dashboard (~ key)"
            className="px-3 py-1.5 bg-[#120d0e] hover:bg-[#1f1618] border border-stone-600 hover:border-amber-400 text-xs font-bold uppercase tracking-wider text-stone-200 cursor-pointer"
          >
            Agent View [~]
          </button>
          <button
            type="button"
            onClick={() => { if (mode === 'LOBBY') { onExit(); } else { setMusicVol(ChiptuneAudio.musicVolume ?? 0.3); setSfxVol(ChiptuneAudio.sfxVolume ?? 0.5); setConfirmExit(true); } }}
            className="px-3.5 py-1.5 bg-[#110c0e] hover:bg-[#1e1518] border border-stone-600 hover:border-stone-300 text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-stone-200 hover:text-white cursor-pointer"
          >
            Altar [ESC]
          </button>
        </div>
      </div>

      {/* =====================================================================
          LOBBY: SOLO (1v1 OR 4-SEAT) & 4-PLAYER ONLINE ROOM PAIRING
         ===================================================================== */}
      {bjOpen && (
        <div className="fixed inset-0 z-[60]">
          <BlackjackScreen
            onExit={() => setBjOpen(false)}
            onAgentView={() => setStealthMode(true)}
            config={bjConfig}
            CardView={OccultPokerCardView}
            buildDeck={buildOccultDeck}
          />
        </div>
      )}

      {mode === 'LOBBY' && (
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-6">
          <RitualReliquaryShell variant="crimson" className="w-full max-w-3xl p-6">
            <div className="relative z-10 text-center">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.3em] text-[#e2be7d]">
                ◆ Hidden Back-Room Parlor ◆
              </div>
              <h3 className="font-['Cinzel',_serif] text-2xl font-black uppercase tracking-[0.2em] text-[#f5e6c8] mt-1">
                Wager Your Bones
              </h3>

              <div className="mt-4 flex justify-center gap-2">
                {([['STUD', 'Bone Stud'], ['BLACKJACK', 'Blackjack']] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPokerGame(id)}
                    className={
                      "px-5 py-1.5 border font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.18em] cursor-pointer " +
                      (pokerGame === id
                        ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                        : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992]')
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              {pokerGame === 'BLACKJACK' && (
                <BlackjackLobby
                  onStart={(c: BjConfig) => {
                    setBjConfig(c);
                    setBjOpen(true);
                  }}
                />
              )}

              <div className={'mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left ' + (pokerGame === 'BLACKJACK' ? 'hidden' : '')}>
                {/* Solo Table */}
                <div className="p-4 bg-[#120a0b]/92 border border-[#6e5238]/85 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-amber-300">
                      Solo Table
                    </div>
                    <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
                      Face The Parlor House
                    </div>
                    <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
                      Play heads-up against The Dealer or sit at a full 4-seat table with AI rivals.
                    </p>

                    <div className="mt-3 flex gap-2">
                      {([2, 4] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setSoloSeatCount(cnt)}
                          className={`flex-1 py-1.5 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer ${
                            soloSeatCount === cnt
                              ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                              : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992]'
                          }`}
                        >
                          {cnt === 2 ? '1v1 Heads-Up' : '4-Seat Table'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSoloTable(soloSeatCount)}
                    className="mt-4 w-full py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                  >
                    Sit at {soloSeatCount}-Seat Table
                  </button>
                </div>

                {/* Online 2-4 Player Room */}
                <div className="p-4 bg-[#12090a]/92 border border-red-900/80 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-red-400">
                        2–4 Player Link
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 border ${
                          isSupabaseConfigured
                            ? 'border-emerald-600/80 text-emerald-300 bg-emerald-950/50'
                            : 'border-amber-700/80 text-amber-300 bg-amber-950/40'
                        }`}
                      >
                        {isSupabaseConfigured ? 'Relay Ready' : 'Needs .env Keys'}
                      </span>
                    </div>
                    <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
                      Private Bone Room
                    </div>
                    <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
                      Host a room code for up to 4 players or enter a friend&apos;s code to join.
                    </p>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div>
                      <label className="block text-[9px] uppercase tracking-[0.2em] text-[#cbb89d] mb-1">
                        Your Table Name
                      </label>
                      <input
                        type="text"
                        maxLength={14}
                        placeholder="Enter your name..."
                        value={playerName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPlayerName(val);
                          try {
                            localStorage.setItem('bone_stud_alias', val);
                          } catch {}
                        }}
                        className="w-full bg-[#090506] border border-[#6e5238] px-2.5 py-1.5 text-xs text-[#fef0c7] placeholder-[#6f5d5f] focus:outline-none focus:border-[#f4d78b]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => connectToRoom(generateRoomCode(), true)}
                      className="w-full py-2 bg-[#230e10] hover:bg-[#331417] border border-red-700/85 font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.16em] text-red-100 cursor-pointer"
                    >
                      Host New Room (Up to 4)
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
                        onClick={() => connectToRoom(joinInput, false)}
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
          ONLINE WAITING STAGING ROOM (2-4 PLAYERS)
         ===================================================================== */}
      {mode === 'ONLINE' && !activeHandStarted && (
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-6">
          <RitualReliquaryShell variant="obsidian" className="w-full max-w-lg p-6 text-center">
            <div className="relative z-10">
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#c49a5c]">
                ◆ Parlor Staging Table ({onlineOccupants.length} / 4 Seated) ◆
              </div>
              <div className="mt-2 inline-block font-['Cinzel',_serif] text-3xl font-black tracking-[0.25em] text-[#fef0c7] px-6 py-2.5 bg-[#140a0c] border border-[#c49a5c]">
                {roomCode}
              </div>

              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#bfa992]">
                  Name:
                </span>
                <input
                  type="text"
                  maxLength={14}
                  placeholder="Enter your name..."
                  value={playerName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPlayerName(val);
                    try {
                      localStorage.setItem('bone_stud_alias', val);
                    } catch {}
                    if (channelRef.current) {
                      channelRef.current.track({
                        name: val.trim() || (mySeat === 0 ? 'Host' : 'Traveler'),
                        joinedAt:
                          onlineOccupants.find((o) => o.clientId === clientIdRef.current)
                            ?.joinedAt || Date.now(),
                      });
                    }
                  }}
                  className="w-44 bg-[#090506] border border-[#6e5238] px-2.5 py-1 text-xs text-[#fef0c7] text-center focus:outline-none focus:border-[#f4d78b]"
                />
              </div>

              {(() => {
                const maxAllowedBots = Math.max(0, Math.min(2, 4 - onlineOccupants.length));
                const effectiveBots = Math.min(onlineBotCount, maxAllowedBots);
                const totalSeated = onlineOccupants.length + effectiveBots;

                return (
                  <>
                    {mySeat === 0 && (
                      <div className="mt-3 flex items-center justify-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-[#bfa992]">
                          Fill Empty Seats:
                        </span>
                        {([0, 1, 2] as const).map((cnt) => {
                          const disabled = cnt > maxAllowedBots;
                          const active = effectiveBots === cnt;
                          return (
                            <button
                              key={cnt}
                              type="button"
                              disabled={disabled}
                              onClick={() => setOnlineBotCount(cnt)}
                              className={`px-2.5 py-1 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                active
                                  ? 'bg-amber-950/85 border-amber-400 text-amber-200'
                                  : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992] hover:border-[#8c6438]'
                              }`}
                            >
                              {cnt === 0 ? 'No Bots' : `+${cnt} Bot${cnt > 1 ? 's' : ''}`}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                      {[0, 1, 2, 3].map((slot) => {
                        const occ = onlineOccupants[slot];
                        const botIndex = slot - onlineOccupants.length;
                        const isBotSlot = !occ && botIndex >= 0 && botIndex < effectiveBots;
                        return (
                          <div
                            key={slot}
                            className={`p-2.5 border text-xs flex items-center justify-between ${
                              occ
                                ? 'bg-[#170d0e] border-[#b08749] text-[#fef0c7]'
                                : isBotSlot
                                  ? 'bg-[#140c10] border-red-800/80 text-red-200'
                                  : 'bg-[#0b0607] border-[#332022] text-[#6e5a5c]'
                            }`}
                          >
                            <span>
                              Seat {slot + 1}:{' '}
                              <strong>
                                {occ ? occ.name : isBotSlot ? BOT_NAMES[botIndex] : 'Open'}
                              </strong>
                            </span>
                            {slot === 0 && occ && (
                              <span className="text-[9px] text-amber-300 uppercase">Host</span>
                            )}
                            {isBotSlot && (
                              <span className="text-[9px] text-red-400 uppercase font-bold">
                                AI Bot
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5">
                      {mySeat === 0 ? (
                        <button
                          type="button"
                          disabled={totalSeated < 2}
                          onClick={startOnlineMatchFromLobby}
                          className="px-6 py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] disabled:opacity-40 border border-[#f4d78b] font-['Cinzel',_serif] text-xs font-black uppercase tracking-[0.2em] text-[#fef0c7] cursor-pointer"
                        >
                          {totalSeated < 2
                            ? 'Add a Bot or Wait for 1 Rival...'
                            : `Deal Hand (${onlineOccupants.length} Player${
                                onlineOccupants.length === 1 ? '' : 's'
                              }${
                                effectiveBots > 0
                                  ? ` + ${effectiveBots} Bot${effectiveBots > 1 ? 's' : ''}`
                                  : ''
                              })`}
                        </button>
                      ) : (
                        <div className="text-xs text-amber-300 animate-pulse">
                          Waiting for Host ({onlineOccupants[0]?.name || 'Seat 1'}) to deal the first
                          hand...
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* =====================================================================
          4-SEAT OVAL CABIN POKER TABLE
         ===================================================================== */}
      {mode !== 'LOBBY' && activeHandStarted && (
        <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-6 py-2.5">
          {/* Recessed Mahogany & High-Density Crimson Baize Oval Table */}
          <div
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(28,15,10,0.74) 0%, rgba(14,7,5,0.88) 100%), url(${BASE}assets/text/wood.jpg)`,
              backgroundRepeat: 'repeat',
              backgroundSize: '240px 240px',
            }}
            className="pointer-events-none absolute inset-x-10 inset-y-4 rounded-[140px] border-[6px] border-[#523522] shadow-[inset_0_0_55px_rgba(0,0,0,0.96),0_20px_50px_rgba(0,0,0,0.95)]"
          >
            {/* Outer Brass Rail Inlay */}
            <div className="absolute inset-[3px] rounded-[134px] border border-[#d4aa6a]/35" />

            {/* Crisp Tiled Crimson Baize Felt */}
            <div
              style={{
                backgroundImage: `
                  radial-gradient(ellipse at 50% 48%, rgba(114,18,22,0.58) 0%, rgba(46,8,10,0.86) 64%, rgba(14,3,4,0.97) 100%),
                  repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 4px),
                  repeating-linear-gradient(-45deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, transparent 1px, transparent 4px),
                  url(${BASE}assets/text/cloth.jpg)
                `,
                backgroundRepeat: 'no-repeat, repeat, repeat, repeat',
                backgroundSize: '100% 100%, 8px 8px, 8px 8px, 160px 160px',
              }}
              className="absolute inset-4 rounded-[124px] border-2 border-[#c49a5c]/75 shadow-[inset_0_0_50px_rgba(0,0,0,0.94)] overflow-hidden flex items-center justify-center"
            >
              {/* Inner Double Gold-Leaf Betting Line */}
              <div className="absolute inset-3 rounded-[112px] border border-[#e2be7d]/30" />
              <div className="absolute inset-[18px] rounded-[106px] border border-dashed border-[#c49a5c]/25" />

              {/* Subtle Centerpiece Pentagram Watermark */}
              <img
                src={`${BASE}assets/text/pentagram.png`}
                alt=""
                draggable={false}
                className="w-72 h-72 object-contain opacity-[0.08]"
                style={{ mixBlendMode: 'screen' }}
              />
            </div>
          </div>

          {/* TOP OPPONENT SEAT */}
          <div className="relative z-10 flex justify-center min-h-[146px]">
            {renderOpponentSeat(topSeat, 'TOP')}
          </div>

          {/* MIDDLE ROW: FLUID LEFT SEAT + CENTER POT & LEDGER + FLUID RIGHT SEAT */}
          <div className="relative z-10 flex items-center justify-between gap-2 lg:gap-4 px-2 lg:px-4 my-auto">
            <div className="min-w-0 flex-1 basis-0 flex justify-start">
              {renderOpponentSeat(leftSeat, 'LEFT')}
            </div>

            {/* Center Pot & Telemetry */}
            <div className="flex-[1.6] max-w-2xl flex flex-col xl:flex-row items-stretch gap-2.5">
              <div className="flex-1 p-3.5 bg-[#0e0708]/95 border-2 border-[#8c6438] shadow-[0_12px_30px_rgba(0,0,0,0.95)] text-center rounded-[4px] flex flex-col justify-center">
                <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.22em] text-[#c49a5c] font-bold">
                  <span>Pot</span>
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

                <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5 font-['Cinzel',_serif] text-2xl lg:text-3xl font-black text-[#f4d78b]">
                  <span>🦴 {pot} Bones</span>
                  {currentBet > 0 && (
                    <span className="text-sm px-2.5 py-0.5 bg-amber-950/90 border border-amber-500/80 text-amber-200">
                      To Match: {currentBet}
                    </span>
                  )}
                </div>

                <div className="text-sm text-[#f5e6c8] mt-1.5 font-bold leading-snug">
                  {showdownBanner ? (
                    <span className="text-amber-300">{showdownBanner}</span>
                  ) : actingStatusText ? (
                    <span className="text-red-300 animate-pulse">{actingStatusText}</span>
                  ) : phase === 'DEALING' ? (
                    'Dealing cards onto the baize...'
                  ) : phase === 'DRAW' ? (
                    myState?.folded ? (
                      'You folded this hand.'
                    ) : myState?.drewThisHand ? (
                      'Awaiting other seats to draw...'
                    ) : (
                      'Click up to 4 cards (Ace reveals face-up) to discard & redraw'
                    )
                  ) : turnSeat === mySeat ? (
                    toCall > 0 ? (
                      `Your Turn — ${toCall} Bones to Call`
                    ) : (
                      'Your Turn — Check, Wager, or Shove All-In'
                    )
                  ) : (
                    `Awaiting ${seats[turnSeat]?.name || 'rival'}...`
                  )}
                </div>
              </div>

              <div className="xl:w-80 p-2.5 bg-[#0a0506]/95 border border-[#4a282a] text-[11.5px] leading-snug text-[#d8c7ae] space-y-1 rounded-[4px] flex flex-col justify-center">
                <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-red-400 font-bold">
                  Parlor Ledger
                </div>
                {tableLog.slice(0, 3).map((line, i) => (
                  <div
                    key={i}
                    className={
                      i === 0 ? 'text-[#fef0c7] font-bold break-words' : 'opacity-80 break-words'
                    }
                  >
                    › {line}
                  </div>
                ))}
              </div>
            </div>

            <div className="min-w-0 flex-1 basis-0 flex justify-end">
              {renderOpponentSeat(rightSeat, 'RIGHT')}
            </div>
          </div>

          {/* BOTTOM: LEFT TELEMETRY FLANK + LARGE 5-CARD HAND + RIGHT ACTION FLANK */}
          {myState && (
            <div className="relative z-10 w-full flex flex-row items-center justify-between gap-3 px-5 pb-1.5">
              {/* LEFT FLANK: PLAYER STACK, DEALER BUTTON & LIVE HAND RANK */}
              <div className="w-[215px] shrink-0 flex flex-col items-stretch justify-center gap-2">
                <div
                  className={`flex-1 px-3.5 py-2.5 bg-[#140c0b]/95 border-2 text-sm xl:text-base font-bold text-[#fef0c7] flex items-center justify-between gap-2 shadow-[0_8px_20px_rgba(0,0,0,0.85)] ${
                    winnerSeats.includes(mySeat) && (phase === 'SHOWDOWN' || phase === 'BUSTED')
                      ? 'border-amber-300 ring-2 ring-amber-400/50'
                      : turnSeat === mySeat && (phase === 'BET_1' || phase === 'BET_2')
                        ? 'border-amber-400 ring-2 ring-amber-400/35'
                        : 'border-[#7c5c3e]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {dealerSeat === mySeat && (
                      <span
                        title="Dealer Button (Acts Last)"
                        className="w-6 h-6 rounded-full bg-amber-300 text-[#140905] font-['Cinzel',_serif] text-xs font-black flex items-center justify-center border border-amber-100 shrink-0"
                      >
                        D
                      </span>
                    )}
                    <span className="truncate font-['Cinzel',_serif] font-black tracking-wide">
                      {myState.name}
                    </span>
                  </div>
                  <span className="text-[#f4d78b] font-black whitespace-nowrap">
                    🦴 {myState.chips}
                    {myState.allIn ? ' (ALL-IN)' : ''}
                  </span>
                </div>

                {myEval && !myState.folded && (
                  <div className="flex-1 px-3.5 py-2.5 bg-[#18100d]/95 border-2 border-[#b08749] flex items-center justify-between lg:justify-center gap-2 shadow-[0_8px_20px_rgba(0,0,0,0.85)]">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#bfa992] lg:hidden">
                      Hand
                    </span>
                    <span className="font-['Cinzel',_serif] text-xs xl:text-base font-black uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-amber-300 text-center">
                      {myEval.name}
                    </span>
                  </div>
                )}

                {phase === 'DRAW' && !myState.folded && !myState.drewThisHand && !actingStatusText && (() => {
                  const hasAceInHand = myState.hand.some(
                    (c) => c && (c.rank === 14 || c.rank === 1)
                  );
                  const maxAllowed = hasAceInHand || revealAceForDraw ? 4 : 3;
                  return (
                    <div className="hidden lg:block px-3 py-1.5 bg-[#0f0809]/90 border border-[#593326] text-xs text-[#d8c7ae] text-center">
                      {selectedDiscards.length === 0
                        ? hasAceInHand
                          ? 'Ace held: click up to 4 cards (Ace reveals face-up)'
                          : 'Click cards to discard (0–3; 0–4 if holding an Ace)'
                        : `Marked ${selectedDiscards.length} of ${maxAllowed} to toss`}
                    </div>
                  );
                })()}
              </div>

              {/* CENTER: LOCAL 5-CARD HAND */}
              <div className="flex items-center justify-center gap-2 shrink-0">
                {myState.hand.map((card, idx) => {
                  const isDiscarding = phase === 'DRAW' && selectedDiscards.includes(idx);
                  const isFlippingDown = flippingDownIndices.includes(idx);
                  const isMyWin =
                    winnerSeats.includes(mySeat) && (phase === 'SHOWDOWN' || phase === 'BUSTED');
                  const canSelect =
                    phase === 'DRAW' &&
                    !myState.folded &&
                    !myState.drewThisHand &&
                    !actingStatusText;
                  const isAceCard = Boolean(card && (card.rank === 14 || card.rank === 1));
                  const isExposedAce =
                    phase !== 'SHOWDOWN' &&
                    phase !== 'BUSTED' &&
                    ((phase === 'DRAW' && isAceCard && (revealAceForDraw || selectedDiscards.length === 4) && !isDiscarding) ||
                      Boolean(myState.revealedCardIndices?.includes(idx)));
                  const hasAceInHand = myState.hand.some(
                    (c) => c && (c.rank === 14 || c.rank === 1)
                  );
                  const maxAllowed = hasAceInHand || revealAceForDraw ? 4 : 3;
                  return (
                    <div key={`my-${card.id}-${idx}`} className="relative">
                      {isExposedAce && (
                        <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 bg-amber-950 border border-amber-400 text-[9px] font-black uppercase tracking-wider text-amber-200 whitespace-nowrap shadow">
                          ACE REVEALED
                        </div>
                      )}
                      <OccultPokerCardView
                        card={card}
                        faceUp={idx < myRevealedCount && !isFlippingDown}
                        isSelected={isDiscarding}
                        isFresh={myFreshIndices.includes(idx) || isMyWin}
                        isFolded={myState.folded}
                        dealDelayMs={idx * 75}
                        disabled={!canSelect}
                        size="lg"
                        onClick={() => {
                          try {
                            playSound('bone');
                          } catch {}
                          setSelectedDiscards((prev) => {
                            if (prev.includes(idx)) {
                              const next = prev.filter((i) => i !== idx);
                              if (next.length < 4 && !isAceCard) setRevealAceForDraw(false);
                              return next;
                            }
                            if (prev.length >= maxAllowed) return prev;
                            const next = [...prev, idx];
                            if (next.length === 4 && hasAceInHand) setRevealAceForDraw(true);
                            return next;
                          });
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* RIGHT FLANK: ERGONOMIC 2-COLUMN ACTION DECK */}
              <div className="w-[275px] shrink-0 flex flex-col justify-center min-h-[48px]">
                {(phase === 'BET_1' || phase === 'BET_2') &&
                  turnSeat === mySeat &&
                  !myState.folded &&
                  !myState.allIn &&
                  !actingStatusText &&
                  (() => {
                    const halfPotAmt = Math.max(10, Math.round(pot / 2 / 5) * 5);
                    const fullPotAmt = Math.max(20, Math.round(pot / 5) * 5);
                    return (
                      <div className="grid grid-cols-2 gap-2">
                        {toCall === 0 ? (
                          <button
                            type="button"
                            onClick={() => handlePlayerBetAction('CHECK')}
                            className="px-2 xl:px-3 py-2 xl:py-2.5 bg-[#191214] hover:bg-[#281d20] border-2 border-stone-400 font-['Cinzel',_serif] text-xs xl:text-base font-black uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-stone-100 cursor-pointer"
                          >
                            Check
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePlayerBetAction('CALL')}
                            className="px-2 xl:px-3 py-2 xl:py-2.5 bg-[#261611] hover:bg-[#382018] border-2 border-amber-400 font-['Cinzel',_serif] text-xs xl:text-base font-black uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-amber-200 cursor-pointer"
                          >
                            Call {Math.min(myState.chips, toCall)}
                          </button>
                        )}

                        {myState.chips > toCall + 10 && (
                          <button
                            type="button"
                            onClick={() => handlePlayerBetAction('BET', 10)}
                            className="px-2 xl:px-3 py-2 xl:py-2.5 bg-[#2e1113] hover:bg-[#44181b] border-2 border-[#c49a5c] font-['Cinzel',_serif] text-xs xl:text-base font-bold uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-[#fef0c7] cursor-pointer"
                          >
                            {toCall > 0 ? 'Raise +10' : 'Bet +10'}
                          </button>
                        )}

                        {halfPotAmt > 10 && myState.chips > toCall + halfPotAmt && (
                          <button
                            type="button"
                            onClick={() => handlePlayerBetAction('BET', halfPotAmt)}
                            className="px-2 xl:px-3 py-2 xl:py-2.5 bg-[#2e1113] hover:bg-[#44181b] border-2 border-[#c49a5c] font-['Cinzel',_serif] text-xs xl:text-base font-bold uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-[#fef0c7] cursor-pointer"
                          >
                            ½ Pot (+{halfPotAmt})
                          </button>
                        )}

                        {fullPotAmt > halfPotAmt && myState.chips > toCall + fullPotAmt && (
                          <button
                            type="button"
                            onClick={() => handlePlayerBetAction('BET', fullPotAmt)}
                            className="px-2 xl:px-3 py-2 xl:py-2.5 bg-[#361316] hover:bg-[#4d1b1f] border-2 border-amber-300 font-['Cinzel',_serif] text-xs xl:text-base font-bold uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-amber-100 cursor-pointer"
                          >
                            Pot (+{fullPotAmt})
                          </button>
                        )}

                        {myState.chips > 0 && (
                          <button
                            type="button"
                            onClick={() => handlePlayerBetAction('ALL_IN')}
                            className="px-3 py-2.5 bg-gradient-to-b from-[#591519] to-[#2b090b] hover:from-[#731c21] hover:to-[#3b0d10] border-2 border-red-400 font-['Cinzel',_serif] text-xs xl:text-base font-black uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-red-100 shadow-[0_0_14px_rgba(239,68,68,0.4)] cursor-pointer"
                          >
                            All-In ({myState.chips})
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handlePlayerBetAction('FOLD')}
                          className="px-2 xl:px-3 py-2 xl:py-2.5 bg-[#16090a] hover:bg-[#260e10] border-2 border-red-700 font-['Cinzel',_serif] text-xs xl:text-base font-bold uppercase tracking-wide xl:tracking-wider whitespace-nowrap text-red-300 cursor-pointer"
                        >
                          Fold
                        </button>
                      </div>
                    );
                  })()}

                {phase === 'DRAW' &&
                  !myState.folded &&
                  !myState.drewThisHand &&
                  !actingStatusText && (() => {
                    const hasAceInHand = myState.hand.some(
                      (c) => c && (c.rank === 14 || c.rank === 1)
                    );
                    return (
                      <div className="flex flex-col gap-1.5">
                        {hasAceInHand && (
                          <button
                            type="button"
                            onClick={() => setRevealAceForDraw((v) => !v)}
                            className={`w-full px-3 py-1.5 border font-['Cinzel',_serif] text-[11px] font-black uppercase tracking-[0.14em] cursor-pointer transition-colors ${
                              revealAceForDraw || selectedDiscards.length === 4
                                ? 'bg-amber-950/90 border-amber-300 text-amber-200'
                                : 'bg-[#160d0f] hover:bg-[#241418] border-[#8c6438] text-[#d8c7ae]'
                            }`}
                          >
                            {revealAceForDraw || selectedDiscards.length === 4
                              ? '✦ Ace Revealed (Draw Up to 4)'
                              : 'Reveal Ace to Unlock 4-Card Draw'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handlePlayerConfirmDraw}
                          className="w-full px-5 py-3 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border-2 border-[#f4d78b] font-['Cinzel',_serif] text-sm xl:text-base font-black uppercase tracking-[0.16em] text-[#fef0c7] shadow-[0_8px_22px_rgba(0,0,0,0.85)] cursor-pointer"
                        >
                          {selectedDiscards.length === 0
                            ? 'Stand Pat (Keep 5)'
                            : `Discard & Draw ${selectedDiscards.length}`}
                        </button>
                      </div>
                    );
                  })()}

                {phase === 'SHOWDOWN' &&
                  !actingStatusText &&
                  !(mode === 'ONLINE' && myState.chips < 1) && (
                    <button
                      type="button"
                      onClick={handleNextHand}
                      className="w-full px-5 py-3.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border-2 border-[#f4d78b] font-['Cinzel',_serif] text-sm xl:text-base font-black uppercase tracking-[0.16em] text-[#fef0c7] shadow-[0_8px_22px_rgba(0,0,0,0.85)] cursor-pointer"
                    >
                      Deal Next Hand (Ante{' '}
                      {[5, 10, 15, 25][Math.min(3, Math.floor(handNumber / 4))]})
                    </button>
                  )}

                {phase === 'SHOWDOWN' &&
                  mode === 'ONLINE' &&
                  myState.chips < 1 &&
                  !actingStatusText && (
                    <div className="flex flex-col gap-2">
                      <span className="px-3.5 py-2 bg-red-950/90 border-2 border-red-500 text-sm font-bold text-red-200 text-center">
                        Eliminated (0 Bones)
                      </span>
                      <button
                        type="button"
                        onClick={returnToParlorLobby}
                        className="w-full px-4 py-2.5 bg-[#1b1112] hover:bg-[#2a191b] border-2 border-[#c49a5c] font-['Cinzel',_serif] text-sm font-bold uppercase tracking-[0.16em] text-[#fef0c7] cursor-pointer"
                      >
                        Parlor Lobby
                      </button>
                    </div>
                  )}

                {phase === 'BUSTED' && (
                  <div className="flex flex-col gap-2">
                    <span
                      className={`px-3.5 py-2 border-2 font-['Cinzel',_serif] text-xs xl:text-sm font-black uppercase tracking-[0.16em] text-center ${
                        matchOutcome === 'VICTORY'
                          ? 'bg-amber-950/90 border-amber-400 text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.35)]'
                          : 'bg-red-950/90 border-red-500 text-red-200 shadow-[0_0_18px_rgba(239,68,68,0.35)]'
                      }`}
                    >
                      {matchOutcome === 'VICTORY'
                        ? '◆ Parlor Victory ◆'
                        : '☠ Defeat — Out of Bones'}
                    </span>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleRematch}
                        className="px-3 py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border-2 border-[#f4d78b] font-['Cinzel',_serif] text-xs xl:text-sm font-black uppercase tracking-wider text-[#fef0c7] cursor-pointer"
                      >
                        {mode === 'ONLINE' && mySeat !== 0 ? 'Rematch' : 'Replay (100)'}
                      </button>

                      <button
                        type="button"
                        onClick={returnToParlorLobby}
                        className="px-2 xl:px-3 py-2 xl:py-2.5 bg-[#140d0e] hover:bg-[#221618] border-2 border-stone-500 font-['Cinzel',_serif] text-xs xl:text-sm font-bold uppercase tracking-wider text-stone-200 cursor-pointer"
                      >
                        Lobby
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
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

              {/* Recessed Carved-Slate Audio Chamber */}
              <div className="relative w-full mt-4 py-3 px-4 flex flex-col gap-3 text-left bg-[#090505]/80 border border-[#4a3524]/75 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92)]">
                <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-[#b08749]/55" />
                <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r border-[#b08749]/55" />
                <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l border-[#b08749]/55" />
                <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-[#b08749]/55" />

                <RitualBrassSlider
                  label="Music Volume"
                  value={musicVol}
                  onChange={(val) => {
                    setMusicVol(val);
                    ChiptuneAudio.setMusicVolume(val);
                  }}
                />

                <RitualBrassSlider
                  label="Sound FX Volume"
                  value={sfxVol}
                  onChange={(val) => {
                    setSfxVol(val);
                    ChiptuneAudio.setSfxVolume(val);
                  }}
                  onPointerUp={() => ChiptuneAudio.playSfxPreview()}
                />
              </div>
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
