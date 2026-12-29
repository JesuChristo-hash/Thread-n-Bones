import React from 'react';
import { buildOccultDeck } from '../utils/parlor/parlorDeck';
import type { PokerCard, Suit } from '../utils/parlor/parlorDeck';
import { BACKS, FELTS, LookContext } from './parlor/parlorLook';

export { buildOccultDeck };
export type { PokerCard, Suit };

const BASE: string = (import.meta as any).env?.BASE_URL || './';

export type CardSize = 'xs' | 'sm' | 'lg';

export const SUIT_META: Record<
  Suit,
  {
    label: string;
    classicEquiv: string;
    color: string;
    inkHex: string;
    accentHex: string;
    cardBg: string;
    border: string;
    pillClass: string;
    glow: string;
  }
> = {
  BLOOD: {
    label: 'Blood',
    classicEquiv: 'Hearts (♥)',
    color: 'text-[#b91c1c]',
    inkHex: '#b91c1c',
    accentHex: '#dc2626',
    cardBg: 'linear-gradient(180deg, #faf4ea 0%, #efe4d2 100%)',
    border: 'border-[#991b1b]',
    pillClass: 'bg-red-950/90 border-red-500/80 text-red-200',
    glow: 'rgba(220,38,38,0.34)',
  },
  SKULLS: {
    label: 'Skulls',
    classicEquiv: 'Spades (♠)',
    color: 'text-[#1e3a8a]',
    inkHex: '#1e40af',
    accentHex: '#2563eb',
    cardBg: 'linear-gradient(180deg, #f3f6fb 0%, #e1e8f3 100%)',
    border: 'border-[#1d4ed8]',
    pillClass: 'bg-blue-950/90 border-blue-400/80 text-blue-200',
    glow: 'rgba(59,130,246,0.32)',
  },
  THREADS: {
    label: 'Threads',
    classicEquiv: 'Diamonds (♦)',
    color: 'text-[#b45309]',
    inkHex: '#b45309',
    accentHex: '#d97706',
    cardBg: 'linear-gradient(180deg, #fcf8ec 0%, #f1e5c8 100%)',
    border: 'border-[#b45309]',
    pillClass: 'bg-amber-950/90 border-amber-400/80 text-amber-200',
    glow: 'rgba(245,158,11,0.32)',
  },
  BONES: {
    label: 'Bones',
    classicEquiv: 'Clubs (♣)',
    color: 'text-[#065f46]',
    inkHex: '#047857',
    accentHex: '#059669',
    cardBg: 'linear-gradient(180deg, #f1f8f4 0%, #dcece3 100%)',
    border: 'border-[#047857]',
    pillClass: 'bg-emerald-950/90 border-emerald-400/80 text-emerald-200',
    glow: 'rgba(16,185,129,0.32)',
  },
  FOOL: {
    label: 'The Fool',
    classicEquiv: 'Wild Joker (★)',
    color: 'text-[#be123c]',
    inkHex: '#be123c',
    accentHex: '#e11d48',
    cardBg: 'linear-gradient(180deg, #fdf2f6 0%, #f5dce5 100%)',
    border: 'border-[#e11d48]',
    pillClass: 'bg-rose-950/90 border-rose-400 text-rose-200',
    glow: 'rgba(244,63,94,0.42)',
  },
};

export function SuitGlyph({ suit, className = 'w-4 h-4' }: { suit: Suit; className?: string }) {
  switch (suit) {
    case 'BLOOD':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 2.4C12 2.4 5.2 10.2 5.2 15.1C5.2 18.9 8.2 21.8 12 21.8C15.8 21.8 18.8 18.9 18.8 15.1C18.8 10.2 12 2.4 12 2.4Z"
            fill="#dc2626"
            stroke="#7f1d1d"
            strokeWidth="1.5"
          />
          <path
            d="M9.1 14.4C9.1 16.5 10.3 18 12 18.4"
            stroke="#fee2e2"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'SKULLS':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 2.6C7.4 2.6 4.2 5.9 4.2 10.3C4.2 12.9 5.5 15 7.4 16.3V20H16.6V16.3C18.5 15 19.8 12.9 19.8 10.3C19.8 5.9 16.6 2.6 12 2.6Z"
            fill="#1e3a8a"
            stroke="#0f172a"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="9.1" cy="10.7" r="1.85" fill="#e0f2fe" />
          <circle cx="14.9" cy="10.7" r="1.85" fill="#e0f2fe" />
          <path d="M12 13L10.8 15.1H13.2L12 13Z" fill="#bfdbfe" />
          <line x1="9.8" y1="17.2" x2="9.8" y2="20" stroke="#e0f2fe" strokeWidth="1.35" />
          <line x1="12" y1="17.2" x2="12" y2="20" stroke="#e0f2fe" strokeWidth="1.35" />
          <line x1="14.2" y1="17.2" x2="14.2" y2="20" stroke="#e0f2fe" strokeWidth="1.35" />
        </svg>
      );
    case 'THREADS':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <polygon
            points="12,2.5 20.5,12 12,21.5 3.5,12"
            fill="#f59e0b"
            stroke="#78350f"
            strokeWidth="1.5"
          />
          <path
            d="M17.2 5.2L6.8 18.8"
            stroke="#451a03"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse
            cx="15.8"
            cy="7"
            rx="1.2"
            ry="2.2"
            transform="rotate(38 15.8 7)"
            fill="#fef3c7"
            stroke="#451a03"
            strokeWidth="1.1"
          />
        </svg>
      );
    case 'BONES':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M6.2 4.8C5.2 4.8 4.4 5.6 4.4 6.6C4.4 7.3 4.8 7.9 5.4 8.2L9.8 12.6L5.4 17C4.8 17.3 4.4 17.9 4.4 18.6C4.4 19.6 5.2 20.4 6.2 20.4C6.9 20.4 7.5 20 7.8 19.4L12.2 15L16.6 19.4C16.9 20 17.5 20.4 18.2 20.4C19.2 20.4 20 19.6 20 18.6C20 17.9 19.6 17.3 19 17L14.6 12.6L19 8.2C19.6 7.9 20 7.3 20 6.6C20 5.6 19.2 4.8 18.2 4.8C17.5 4.8 16.9 5.2 16.6 5.8L12.2 10.2L7.8 5.8C7.5 5.2 6.9 4.8 6.2 4.8Z"
            fill="#059669"
            stroke="#064e3b"
            strokeWidth="1.4"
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
            fill="#be123c"
            stroke="#881337"
            strokeWidth="1.4"
          />
          <circle cx="12" cy="12" r="2.4" fill="#fde047" />
        </svg>
      );
  }
}

export function rankLabel(rank: number): string {
  if (rank === 15) return '★';
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

export function rankTitle(rank: number): string {
  if (rank === 15) return 'Wild Fool';
  if (rank === 14) return 'Ace';
  if (rank === 13) return 'King';
  if (rank === 12) return 'Queen';
  if (rank === 11) return 'Jack';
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

function CourtCrestArtwork({
  rank,
  suit,
  accentHex,
  inkHex,
  size,
}: {
  rank: number;
  suit: Suit;
  accentHex: string;
  inkHex: string;
  size: CardSize;
}) {
  const boxCls =
    size === 'lg'
      ? 'w-[80px] h-[86px]'
      : size === 'sm'
        ? 'w-[54px] h-[60px]'
        : 'w-[38px] h-[44px]';
  const glyphCls = size === 'lg' ? 'w-5 h-5' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-2.5 h-2.5';

  if (rank === 15) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <polygon
            points="50,4 94,58 50,112 6,58"
            fill="rgba(24,10,14,0.9)"
            stroke="#e11d48"
            strokeWidth="2.4"
          />
          <polygon
            points="50,12 86,58 50,104 14,58"
            fill="none"
            stroke="#fda4af"
            strokeWidth="1.1"
            strokeDasharray="3 2"
          />
        </svg>
        <img
          src={`${BASE}assets/text/jokerstamp.png`}
          alt="The Fool"
          draggable={false}
          className={`relative z-10 ${
            size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-7 h-7' : 'w-5 h-5'
          } object-contain [image-rendering:pixelated] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]`}
        />
      </div>
    );
  }

  if (rank === 14) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <circle cx="50" cy="58" r="39" fill="rgba(255,252,245,0.85)" stroke={inkHex} strokeWidth="2.4" />
          <circle cx="50" cy="58" r="31" fill="none" stroke={accentHex} strokeWidth="1.1" strokeDasharray="3 3" />
          <polygon
            points="50,16 56,48 90,58 56,68 50,100 44,68 10,58 44,48"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
          />
        </svg>
        <div className="relative z-10 flex items-center justify-center">
          <SuitGlyph suit={suit} className={size === 'lg' ? 'w-8 h-8' : size === 'sm' ? 'w-5 h-5' : 'w-3.5 h-3.5'} />
        </div>
      </div>
    );
  }

  if (rank === 13) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <rect x="10" y="8" width="80" height="100" rx="5" fill="rgba(255,252,245,0.75)" stroke={inkHex} strokeWidth="2.1" />
          <line x1="14" y1="58" x2="86" y2="58" stroke={accentHex} strokeWidth="1.2" strokeDasharray="3 2" />
          <path d="M 28 40 L 32 20 L 42 30 L 50 15 L 58 30 L 68 20 L 72 40 Z" fill={accentHex} fillOpacity="0.2" stroke={inkHex} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M 28 76 L 32 96 L 42 86 L 50 101 L 58 86 L 68 96 L 72 76 Z" fill={accentHex} fillOpacity="0.2" stroke={inkHex} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
        <div className="relative z-10 flex flex-col items-center">
          <SuitGlyph suit={suit} className={glyphCls} />
        </div>
      </div>
    );
  }

  if (rank === 12) {
    return (
      <div className={`relative ${boxCls} flex items-center justify-center`}>
        <svg viewBox="0 0 100 116" className="absolute inset-0 w-full h-full">
          <rect x="10" y="8" width="80" height="100" rx="5" fill="rgba(255,252,245,0.75)" stroke={inkHex} strokeWidth="2.1" />
          <path d="M 28 44 C 32 24, 50 16, 50 16 C 50 16, 68 24, 72 44 Z" fill={accentHex} fillOpacity="0.18" stroke={inkHex} strokeWidth="2.1" />
          <path d="M 28 72 C 32 92, 50 100, 50 100 C 50 100, 68 92, 72 72 Z" fill={accentHex} fillOpacity="0.18" stroke={inkHex} strokeWidth="2.1" />
          <circle cx="50" cy="58" r="16" fill="#fffdf7" stroke={inkHex} strokeWidth="1.8" />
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
        <rect x="10" y="8" width="80" height="100" rx="5" fill="rgba(255,252,245,0.75)" stroke={inkHex} strokeWidth="2.1" />
        <polygon points="50,15 66,35 50,46 34,35" fill={accentHex} fillOpacity="0.2" stroke={inkHex} strokeWidth="1.8" />
        <polygon points="50,101 66,81 50,70 34,81" fill={accentHex} fillOpacity="0.2" stroke={inkHex} strokeWidth="1.8" />
        <rect x="36" y="45" width="28" height="26" rx="4" fill="#fffdf7" stroke={inkHex} strokeWidth="1.8" />
      </svg>
      <div className="relative z-10 flex items-center justify-center">
        <SuitGlyph suit={suit} className={glyphCls} />
      </div>
    </div>
  );
}

/** A Bone, the parlor's coin. Drawn, so it looks the same on every machine. */
export function BoneIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M6.4 14.1L14.1 6.4C13.6 4.5 14.6 2.8 16.4 2.6C17.8 2.5 18.8 3.4 18.9 4.6C20.3 4.7 21.4 5.7 21.4 7.2C21.3 9 19.6 10.2 17.6 9.9L9.9 17.6C10.4 19.5 9.4 21.2 7.6 21.4C6.2 21.5 5.2 20.6 5.1 19.4C3.7 19.3 2.6 18.3 2.6 16.8C2.7 15 4.4 13.8 6.4 14.1Z"
        fill="#f3e6c8"
        stroke="#4a3018"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function OccultPokerCardView({
  card,
  faceUp,
  isSelected = false,
  isFresh = false,
  isWinner = false,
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
  isWinner?: boolean;
  isFolded?: boolean;
  dealDelayMs?: number;
  disabled?: boolean;
  onClick?: () => void;
  size?: CardSize;
}) {
  const back = BACKS[React.useContext(LookContext).back];
  const meta = card ? SUIT_META[card.suit] : SUIT_META.BONES;
  const isCourtOrSpecial = Boolean(card && card.rank >= 11);
  const pips = card && card.rank >= 2 && card.rank <= 10 ? PIP_LAYOUTS[card.rank] : null;
  const dims =
    size === 'lg'
      ? 'w-[126px] h-[178px]'
      : size === 'sm'
        ? 'w-[84px] h-[118px]'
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
      } ${isSelected ? '-translate-y-4 scale-[1.03]' : ''}`}
    >
      <div
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          transform: faceUp ? 'rotateY(0deg)' : 'rotateY(180deg)',
          boxShadow: isSelected
            ? '0 18px 34px rgba(0,0,0,0.96), 0 0 22px rgba(239,68,68,0.55)'
            : `0 10px 22px rgba(0,0,0,0.92), 0 0 10px ${faceUp ? meta.glow : 'rgba(0,0,0,0.6)'}`,
        }}
        className="relative w-full h-full"
      >
        {/* FRONT FACE: HIGH-CONTRAST WARM PARCHMENT + 4-COLOR SUIT INK */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            background: meta.cardBg,
          }}
          className={`absolute inset-0 border-2 rounded-[5px] overflow-hidden flex flex-col justify-between ${
            size === 'xs' ? 'p-1' : 'p-1.5'
          } ${isSelected ? 'border-red-500 ring-2 ring-red-400' : meta.border} ${
            isFresh || isWinner ? 'ring-2 ring-amber-400' : ''
          }`}
        >
          <div
            className="pointer-events-none absolute inset-[3px] rounded-[3px] border"
            style={{ borderColor: `${meta.accentHex}55` }}
          />

          {/* Top-Left Corner Index + Optional Toss/New Pill */}
          {card && (
            <div className="relative z-10 flex items-start justify-between leading-none">
              <div className="flex flex-col items-center">
                <span
                  style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif", color: meta.inkHex }}
                  className={`${
                    size === 'lg' ? 'text-[22px]' : size === 'sm' ? 'text-[14px]' : 'text-[12px]'
                  } font-black tracking-tighter`}
                >
                  {rankLabel(card.rank)}
                </span>
                <SuitGlyph
                  suit={card.suit}
                  className={size === 'lg' ? 'w-4 h-4 -mt-0.5' : size === 'sm' ? 'w-3 h-3' : 'w-2.5 h-2.5'}
                />
              </div>

              {isSelected ? (
                <span className="px-1 py-0.5 bg-red-800 border border-red-300 text-[7px] font-black uppercase tracking-wider text-white rounded-[2px]">
                  TOSS
                </span>
              ) : isFresh ? (
                <span className="px-1 py-0.2 bg-amber-800 border border-amber-300 text-[6.5px] font-bold uppercase text-amber-50 rounded-[2px]">
                  NEW
                </span>
              ) : size === 'lg' ? (
                <span
                  style={{ color: meta.inkHex }}
                  className="text-[7.5px] font-black uppercase tracking-[0.14em] opacity-80 pt-0.5"
                >
                  {card.suit === 'FOOL' ? 'WILD' : meta.label}
                </span>
              ) : null}
            </div>
          )}

          {/* Center Emblem / Pip Field */}
          {card && (
            <div className="relative z-10 flex-1 my-0.5 flex items-center justify-center overflow-hidden">
              {isCourtOrSpecial ? (
                <CourtCrestArtwork
                  rank={card.rank}
                  suit={card.suit}
                  accentHex={meta.accentHex}
                  inkHex={meta.inkHex}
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
                      className="absolute select-none"
                    >
                      <SuitGlyph
                        suit={card.suit}
                        className={
                          size === 'lg'
                            ? 'w-[16px] h-[16px]'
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

          {/* Bottom Strip: Left Suit/Title Tag + Rotated Bottom-Right Rank & Suit */}
          {card && (
            <div className="relative z-10 flex items-end justify-between leading-none">
              <span
                style={{ color: meta.inkHex }}
                className={`${
                  size === 'xs' ? 'text-[6px]' : 'text-[7.5px]'
                } font-black uppercase tracking-[0.08em] opacity-85 truncate pr-1`}
              >
                {card.suit === 'FOOL'
                  ? 'WILD FOOL'
                  : size === 'lg'
                    ? `${rankTitle(card.rank)} · ${meta.label}`
                    : meta.label}
              </span>
              <div className="flex flex-col items-center rotate-180 shrink-0">
                <span
                  style={{ fontFamily: "'CinzelCardTitle', 'Cinzel', serif", color: meta.inkHex }}
                  className={`${
                    size === 'lg' ? 'text-[14px]' : size === 'sm' ? 'text-[10px]' : 'text-[9px]'
                  } font-black leading-none`}
                >
                  {rankLabel(card.rank)}
                </span>
                <SuitGlyph
                  suit={card.suit}
                  className={size === 'lg' ? 'w-3 h-3' : 'w-2.5 h-2.5'}
                />
              </div>
            </div>
          )}
        </div>

        {/* BACK FACE */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            backgroundImage: `linear-gradient(180deg, ${back.top} 0%, ${back.bottom} 100%), url(${BASE}assets/text/cloth.jpg)`,
            borderColor: back.edge,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          className="absolute inset-0 border-2 rounded-[5px] overflow-hidden flex items-center justify-center p-1.5"
        >
          <div className="w-full h-full border border-dashed flex items-center justify-center relative" style={{ borderColor: `${back.edge}a6` }}>
            <img
              src={`${BASE}assets/text/pentagram.png`}
              alt=""
              draggable={false}
              className={`${
                size === 'xs' ? 'w-9 h-9' : 'w-14 h-14'
              } object-contain opacity-65`}
              style={{ filter: back.emblem }}
            />
          </div>
        </div>
      </div>
    </button>
  );
}

export function SuitLegendModal({
  open,
  onClose,
  game,
}: {
  open: boolean;
  onClose: () => void;
  game: 'POKER' | 'BLACKJACK';
}) {
  if (!open) return null;
  const suits: Suit[] = game === 'POKER' ? ['BLOOD', 'SKULLS', 'THREADS', 'BONES', 'FOOL'] : ['BLOOD', 'SKULLS', 'THREADS', 'BONES'];

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#11090a] border-2 border-[#c49a5c] shadow-[0_24px_60px_rgba(0,0,0,0.95)] p-5 text-[#f5e6c8]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#593326] pb-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.26em] text-[#c49a5c]">Parlor Deck Codex</div>
            <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.16em] text-[#fef0c7]">
              Suits, Card Values &amp; {game === 'POKER' ? 'Bone Stud Rules' : 'Blackjack Rules'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 bg-[#1e1113] hover:bg-[#31191c] border border-[#c49a5c] text-xs font-bold uppercase cursor-pointer"
          >
            Close [ESC]
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {suits.map((s) => {
            const m = SUIT_META[s];
            return (
              <div key={s} className="flex items-center gap-3 p-2.5 bg-[#190e0f] border border-[#5a3b2a]">
                <div className="w-10 h-10 rounded-[4px] bg-[#f7efe1] border border-[#8c6438] flex items-center justify-center shrink-0">
                  <SuitGlyph suit={s} className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="font-['Cinzel',_serif] text-sm font-black uppercase tracking-wider text-[#fef0c7]">
                    {m.label}
                  </div>
                  <div className="text-[11px] text-[#cbb69d]">
                    Maps to: <span className="font-bold text-amber-200">{m.classicEquiv}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-[#0b0607] border border-[#4a2b2e] space-y-1.5">
            <div className="font-['Cinzel',_serif] text-xs font-black uppercase tracking-widest text-amber-300">
              Card Rank Values
            </div>
            {game === 'BLACKJACK' ? (
              <ul className="space-y-1 text-[#d8c7ae]">
                <li>• <strong className="text-[#fef0c7]">2 – 10</strong>: Face value (2 to 10 points)</li>
                <li>• <strong className="text-[#fef0c7]">J / Q / K</strong> (Court): Worth <strong className="text-amber-300">10 points</strong> each</li>
                <li>• <strong className="text-[#fef0c7]">A (Ace)</strong>: Counts as <strong className="text-amber-300">11 or 1</strong> (soft total)</li>
                <li>• <strong className="text-[#fef0c7]">The Fool</strong>: Excluded from the Blackjack shoe</li>
              </ul>
            ) : (
              <ul className="space-y-1 text-[#d8c7ae]">
                <li>• <strong className="text-[#fef0c7]">2 – 10</strong>: Standard pip rank</li>
                <li>• <strong className="text-[#fef0c7]">J (11) · Q (12) · K (13)</strong>: Court ranks</li>
                <li>• <strong className="text-[#fef0c7]">A (14 / 1)</strong>: Highest rank, or low in A-2-3-4-5</li>
                <li>• <strong className="text-rose-300">★ The Fool (Wild)</strong>: Substitutes for any suit &amp; rank</li>
              </ul>
            )}
          </div>

          <div className="p-3 bg-[#0b0607] border border-[#4a2b2e] space-y-1.5">
            <div className="font-['Cinzel',_serif] text-xs font-black uppercase tracking-widest text-amber-300">
              {game === 'POKER' ? 'House Stud Rules & Hand Order' : 'House Blackjack Rules'}
            </div>
            {game === 'BLACKJACK' ? (
              <ul className="space-y-1 text-[#d8c7ae]">
                <li>• Natural 21 pays <strong className="text-emerald-300">3:2</strong> (rounded up on odd bets)</li>
                <li>• The Dealer <strong className="text-amber-200">stands on all 17s</strong> (including soft 17)</li>
                <li>• <strong className="text-[#fef0c7]">Split</strong> any two cards of equal value (e.g. K + Q)</li>
                <li>• <strong className="text-[#fef0c7]">Double Down</strong> on any two cards, or <strong className="text-[#fef0c7]">Surrender</strong> your first two for half back</li>
                <li>• Alone, a table is a <strong className="text-amber-200">knockout</strong>: the lowest wager climbs and nobody buys back in</li>
              </ul>
            ) : (
              <ul className="space-y-1 text-[#d8c7ae] text-[11px]">
                <li>• Draw up to 3 cards, or 4 if you turn up the <strong className="text-amber-200">Ace</strong> you keep</li>
                <li>• Rank Order: <strong className="text-amber-200">Five of a Kind &gt; Royal/Straight Flush &gt; Quads &gt; Full House &gt; Flush &gt; Straight &gt; Trips &gt; Two Pair &gt; Pair</strong></li>
                <li>• The ante climbs every few hands. All in for less? You play for what you matched; the rest is a side pot</li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TableRoot({ children }: { children: React.ReactNode }) {
  const felt = FELTS[React.useContext(LookContext).felt];
  return (
    <div className="relative w-full h-full bg-[#070405] text-[#f2e8d5] font-mono select-none overflow-hidden flex flex-col">
      <style>{`
        @keyframes tblBetPulse {
          0% { transform: scale(1.12); color: #fef0c7; }
          100% { transform: scale(1); }
        }
        @keyframes tblPop {
          0% { opacity: 0; transform: translateY(8px); }
          20% { opacity: 1; }
          100% { opacity: 0; transform: translateY(-28px); }
        }
        @keyframes tblFade {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes tblDisc {
          0% { opacity: 0; transform: translateY(-12px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes choiceCardDeal {
          0% { opacity: 0; transform: translateY(-14px) scale(0.92); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at 50% 44%, ${felt.room} 0%, rgba(20,8,9,0.88) 58%, #040203 100%)`,
        }}
      />
      {children}
    </div>
  );
}

export function TableHeader({
  kicker,
  title,
  pill,
  extraControls,
  onOpenLegend,
  onAgentView,
  onExit,
  exitLabel = 'Altar [ESC]',
}: {
  kicker: string;
  title: string;
  pill?: string;
  extraControls?: React.ReactNode;
  onOpenLegend?: () => void;
  onAgentView?: () => void;
  onExit: () => void;
  exitLabel?: string;
}) {
  return (
    <div className="relative z-20 flex items-center justify-between gap-3 px-5 py-2 whitespace-nowrap bg-[#0d0708]/96 border-b border-[#7a5032]/85 shadow-[0_6px_18px_rgba(0,0,0,0.85)] shrink-0">
      <div className="flex items-center gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.24em] text-[#c49a5c]">{kicker}</div>
          <h2 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.2em] text-[#f5e6c8]">
            {title}
          </h2>
        </div>
        {pill && (
          <div className="px-3 py-1 bg-[#170c0d] border border-[#7c5c3e] text-xs font-bold text-[#f4d78b]">
            {pill}
          </div>
        )}
      </div>
      <div className="flex items-center gap-2">
        {extraControls}
        {onOpenLegend && (
          <button
            type="button"
            onClick={onOpenLegend}
            className="px-3 py-1.5 bg-[#191011] hover:bg-[#2a1a1c] border border-[#b08749]/85 hover:border-amber-300 text-xs font-['Cinzel',_serif] font-bold uppercase tracking-wider text-amber-200 cursor-pointer"
          >
            Suits &amp; Rules [?]
          </button>
        )}
        {onAgentView && (
          <button
            type="button"
            onClick={onAgentView}
            title="Switch to Agent Dashboard (~ key)"
            className="px-3 py-1.5 bg-[#120d0e] hover:bg-[#1f1618] border border-stone-600 hover:border-amber-400 text-xs font-bold uppercase tracking-wider text-stone-200 cursor-pointer"
          >
            Agent View [~]
          </button>
        )}
        <button
          type="button"
          onClick={onExit}
          className="px-3.5 py-1.5 bg-[#110c0e] hover:bg-[#1e1518] border border-stone-600 hover:border-stone-300 text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-stone-200 hover:text-white cursor-pointer"
        >
          {exitLabel}
        </button>
      </div>
    </div>
  );
}

export function FeltOval({ watermark }: { watermark?: string }) {
  const [inner, middle, outer] = FELTS[React.useContext(LookContext).felt].cloth;
  return (
    <div
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(28,15,10,0.74) 0%, rgba(14,7,5,0.88) 100%), url(${BASE}assets/text/wood.jpg)`,
        backgroundRepeat: 'repeat',
        backgroundSize: '240px 240px',
      }}
      className="pointer-events-none absolute inset-x-10 inset-y-3 rounded-[140px] border-[6px] border-[#523522] shadow-[inset_0_0_55px_rgba(0,0,0,0.96),0_20px_50px_rgba(0,0,0,0.95)]"
    >
      <div className="absolute inset-[3px] rounded-[134px] border border-[#d4aa6a]/40" />
      <div
        style={{
          backgroundImage: `
            radial-gradient(ellipse at 50% 48%, ${inner} 0%, ${middle} 64%, ${outer} 100%),
            repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 4px),
            repeating-linear-gradient(-45deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 1px, transparent 1px, transparent 4px),
            url(${BASE}assets/text/cloth.jpg)
          `,
          backgroundRepeat: 'no-repeat, repeat, repeat, repeat',
          backgroundSize: '100% 100%, 8px 8px, 8px 8px, 160px 160px',
        }}
        className="absolute inset-4 rounded-[124px] border-2 border-[#c49a5c]/75 shadow-[inset_0_0_50px_rgba(0,0,0,0.94)] overflow-hidden flex flex-col items-center justify-center"
      >
        <div className="absolute inset-3 rounded-[112px] border border-[#e2be7d]/30" />
        <div className="absolute inset-[18px] rounded-[106px] border border-dashed border-[#c49a5c]/25" />
        <img
          src={`${BASE}assets/text/pentagram.png`}
          alt=""
          draggable={false}
          className="w-72 h-72 object-contain opacity-[0.08]"
          style={{ mixBlendMode: 'screen' }}
        />
        {watermark && (
          <div className="absolute bottom-6 font-['Cinzel',_serif] text-[11px] font-black uppercase tracking-[0.34em] text-[#e2be7d]/28 whitespace-nowrap">
            {watermark}
          </div>
        )}
      </div>
    </div>
  );
}

export interface SeatTag {
  label: string;
  tone?: 'gold' | 'red' | 'stone' | 'green';
}

const TAG_TONES: Record<string, string> = {
  red: 'bg-red-950 border-red-400 text-red-200',
  green: 'bg-emerald-950 border-emerald-400 text-emerald-200',
  stone: 'bg-stone-900 border-stone-600 text-stone-300',
  gold: 'bg-amber-950/90 border-amber-600/80 text-amber-200',
};

/** Two lines of fixed height, so nothing at the table jumps when somebody bets. */
export function SeatPlate({
  name,
  title,
  chips,
  tags = [],
  active = false,
  winner = false,
  dim = false,
  isDealer = false,
}: {
  name: string;
  title?: string;
  chips?: number | null;
  tags?: SeatTag[];
  active?: boolean;
  winner?: boolean;
  dim?: boolean;
  isDealer?: boolean;
}) {
  return (
    <div
      className={
        'w-[250px] h-[54px] px-2.5 bg-[#12090a]/95 border-2 flex flex-col justify-center gap-1 shadow-[0_6px_18px_rgba(0,0,0,0.9)] whitespace-nowrap transition-colors duration-200 ' +
        (winner
          ? 'border-amber-300 ring-2 ring-amber-400/60 bg-[#26160e] text-amber-100'
          : active
            ? 'border-amber-400 ring-2 ring-amber-400/40 text-[#f5e6c8]'
            : 'border-[#6e5238] text-[#f5e6c8]') +
        (dim ? ' opacity-60' : '')
      }
    >
      <div className="flex items-center justify-between gap-2 leading-none">
        <div className="flex items-center gap-1.5 min-w-0">
          {isDealer && <DealerButton small />}
          <span className="font-['Cinzel',_serif] text-[13px] font-black uppercase tracking-[0.08em] truncate">{name}</span>
        </div>
        {title && <span className="text-[9.5px] uppercase tracking-wider text-[#bfa788] shrink-0">{title}</span>}
      </div>
      <div className="flex items-center justify-between gap-2 leading-none h-[18px]">
        <span className="flex items-center gap-1 text-[#f4d78b] font-black text-sm tabular-nums">
          {typeof chips === 'number' && (
            <>
              <BoneIcon /> {chips}
            </>
          )}
        </span>
        <span className="flex items-center gap-1 min-w-0 overflow-hidden">
          {tags.map((t, i) => (
            <span key={i} className={'px-1.5 py-[3px] border text-[10px] font-bold truncate ' + TAG_TONES[t.tone ?? 'gold']}>
              {t.label}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

function DealerButton({ small = false }: { small?: boolean }) {
  return (
    <span
      title="The button: this seat acts last"
      className={
        (small ? 'w-4 h-4 text-[9px]' : 'w-5 h-5 text-[11px]') +
        " rounded-full bg-amber-300 text-[#140905] font-['Cinzel',_serif] font-black flex items-center justify-center border border-amber-100 shrink-0"
      }
    >
      D
    </span>
  );
}

export function PotPanel({
  label,
  status,
  amount,
  pill,
  line,
  discs = 0,
  pulseKey,
  pop,
}: {
  label: string;
  status: string;
  amount: number;
  pill?: string;
  line?: React.ReactNode;
  discs?: number;
  pulseKey?: number | string;
  pop?: { id: number; text: string; up: boolean } | null;
}) {
  return (
    <div className="flex-1 relative p-3 bg-[#0e0708]/95 border-2 border-[#8c6438] shadow-[0_12px_30px_rgba(0,0,0,0.95)] text-center rounded-[4px] flex flex-col justify-center">
      <div className="flex items-center justify-center gap-2 text-xs uppercase tracking-[0.22em] text-[#c49a5c] font-bold">
        <span>{label}</span>
        <span>·</span>
        <span className="text-amber-300">{status}</span>
      </div>
      <div className="mt-1 flex items-center justify-center gap-2.5 font-['Cinzel',_serif] text-[28px] leading-9 font-black text-[#f4d78b] tabular-nums whitespace-nowrap">
        {discs > 0 && (
          <div className="flex flex-col-reverse items-center w-9 h-10 justify-start">
            {Array.from({ length: discs }).map((_, i) => (
              <div
                key={i}
                className="w-8 h-1.5 -mt-px rounded-full border border-amber-300/90 bg-gradient-to-b from-[#7a5320] to-[#3b2410]"
                style={{ animation: 'tblDisc 0.25s ease-out' }}
              />
            ))}
          </div>
        )}
        <span key={pulseKey} style={{ animation: 'tblBetPulse 0.35s ease-out' }}>
          {amount} <span className="text-lg">{amount === 1 ? 'Bone' : 'Bones'}</span>
        </span>
        {pill && (
          <span className="text-xs px-2.5 py-0.5 bg-amber-950/90 border border-amber-500/80 text-amber-200">{pill}</span>
        )}
      </div>
      {pop && (
        <div
          key={pop.id}
          className={'absolute top-2.5 right-5 text-base font-black ' + (pop.up ? 'text-emerald-300' : 'text-red-300')}
          style={{ animation: 'tblPop 0.9s ease-out forwards' }}
        >
          {pop.text}
        </div>
      )}
      {line && <div className="text-[13px] text-[#f5e6c8] mt-1 font-bold leading-snug min-h-[36px] flex items-center justify-center">
        <span>{line}</span>
      </div>}
    </div>
  );
}

export function LedgerPanel({ lines }: { lines: string[] }) {
  return (
    <div className="w-[290px] shrink-0 p-2.5 bg-[#0a0506]/95 border border-[#4a282a] text-[11px] leading-snug text-[#d8c7ae] space-y-1 rounded-[4px] flex flex-col justify-start overflow-hidden">
      <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-red-400 font-bold">
        Parlor Ledger
      </div>
      {lines.slice(0, 6).map((line, i) => (
        <div key={i} className={i === 0 ? 'text-[#fef0c7] font-bold break-words' : 'opacity-75 truncate'}>
          › {line}
        </div>
      ))}
    </div>
  );
}

export function ActionButton({
  label,
  onClick,
  disabled = false,
  tone = 'bet',
  wide = false,
  compact = false,
  hotkey,
}: {
  label: string;
  /** Shown on the button; the screen itself listens for the key. */
  hotkey?: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'call' | 'bet' | 'pot' | 'allin' | 'fold' | 'neutral';
  wide?: boolean;
  compact?: boolean;
}) {
  const tones: Record<string, string> = {
    call: 'bg-[#261611] hover:bg-[#382018] border-amber-400 text-amber-200',
    bet: 'bg-[#2e1113] hover:bg-[#44181b] border-[#c49a5c] text-[#fef0c7]',
    pot: 'bg-[#361316] hover:bg-[#4d1b1f] border-amber-300 text-amber-100',
    allin:
      'bg-gradient-to-b from-[#591519] to-[#2b090b] hover:from-[#731c21] hover:to-[#3b0d10] border-red-400 text-red-100 shadow-[0_0_14px_rgba(239,68,68,0.4)]',
    fold: 'bg-[#1d090b] hover:bg-[#2c0e11] border-red-800 text-red-200',
    neutral: 'bg-[#191214] hover:bg-[#281d20] border-stone-400 text-stone-100',
  };
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={
        `relative px-2.5 ${compact ? 'py-1.5 text-[12.5px]' : 'py-2.5 text-[13px]'} border-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-200 font-['Cinzel',_serif] font-black uppercase tracking-wide whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-default transition-colors ` +
        tones[tone] +
        (wide ? ' col-span-2' : '')
      }
    >
      {label}
      {hotkey && !disabled && (
        <span className="absolute top-0.5 right-1 font-mono text-[9px] font-normal tracking-normal opacity-60">{hotkey}</span>
      )}
    </button>
  );
}

export function TableLayout({
  top,
  left,
  right,
  center,
  ledger,
  bottomLeft,
  bottomCenter,
  bottomRight,
  watermark,
  bottomRightLayout = 'grid2',
}: {
  top?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
  center?: React.ReactNode;
  ledger?: React.ReactNode;
  bottomLeft?: React.ReactNode;
  bottomCenter?: React.ReactNode;
  bottomRight?: React.ReactNode;
  watermark?: string;
  bottomRightLayout?: 'grid2' | 'stack';
}) {
  return (
    <div className="relative z-10 flex-1 min-h-0 grid grid-rows-[186px_minmax(0,1fr)_196px] px-5 py-2 overflow-hidden">
      <FeltOval watermark={watermark} />
      <div className="relative z-10 flex items-start justify-center overflow-visible">{top}</div>
      <div className="relative z-10 min-h-0 flex items-center justify-between gap-3 px-3">
        <div className="w-[262px] shrink-0 flex justify-start items-center">{left}</div>
        <div className="flex-1 max-w-[660px] h-[164px] flex flex-row items-stretch justify-center gap-2.5 overflow-hidden">
          {center}
          {ledger}
        </div>
        <div className="w-[262px] shrink-0 flex justify-end items-center">{right}</div>
      </div>
      <div className="relative z-10 w-full flex flex-row items-center justify-between gap-3 px-2 pb-1">
        <div className="w-[200px] shrink-0 flex flex-col items-stretch justify-center gap-1.5">{bottomLeft}</div>
        <div className="flex-1 min-w-0 flex items-center justify-center gap-2.5 overflow-visible">{bottomCenter}</div>
        <div
          className={
            bottomRightLayout === 'stack'
              ? 'w-[320px] shrink-0 flex flex-col justify-center gap-1.5'
              : 'w-[320px] shrink-0 grid grid-cols-2 content-center gap-2'
          }
        >
          {bottomRight}
        </div>
      </div>
    </div>
  );
}

export function StackPlate({
  name,
  chips,
  active = false,
  isDealer = false,
}: {
  name: string;
  chips: number;
  active?: boolean;
  isDealer?: boolean;
}) {
  return (
    <div
      className={
        'px-3 py-2 bg-[#140c0b]/95 border-2 text-sm font-bold text-[#fef0c7] flex items-center justify-between gap-2 shadow-[0_8px_20px_rgba(0,0,0,0.85)] ' +
        (active ? 'border-amber-400 ring-2 ring-amber-400/35' : 'border-[#6e5238]')
      }
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {isDealer && <DealerButton />}
        <span className="font-['Cinzel',_serif] font-black truncate">{name}</span>
      </div>
      <span className="flex items-center gap-1 text-[#f4d78b] tabular-nums shrink-0">
        <BoneIcon /> {chips}
      </span>
    </div>
  );
}

export function InfoPlate({ text }: { text: string }) {
  return (
    <div className="px-3 py-2 bg-[#0e0708]/95 border-2 border-[#8c6438] text-center font-['Cinzel',_serif] text-[13px] font-black uppercase tracking-wider text-amber-300">
      {text}
    </div>
  );
}
