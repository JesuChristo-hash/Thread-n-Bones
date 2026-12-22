import React from 'react';
import type { CardDef } from '../data/gameData';
import type { RenderCardOptions } from './CardView';

/** A Fragile card giving out: held here because the board has already let go of it. */
export interface ShatterEvent {
  id: number;
  isPlayer: boolean;
  lane: number;
  card: CardDef;
}

type Pt = [number, number];

// One break pattern, in percent of the card: every crack runs from the blow to the rim through a kink
const BLOW: Pt = [52, 46];
const CRACKS: Array<{ kink: Pt; rim: Pt }> = [
  { kink: [41, 25], rim: [20, 0] },
  { kink: [55, 21], rim: [66, 0] },
  { kink: [79, 39], rim: [100, 24] },
  { kink: [74, 54], rim: [100, 68] },
  { kink: [59, 74], rim: [74, 100] },
  { kink: [43, 71], rim: [31, 100] },
  { kink: [28, 56], rim: [0, 77] },
  { kink: [24, 40], rim: [0, 31] },
];
// Card corners that fall between one crack and the next
const CORNERS: Record<number, Pt> = { 1: [100, 0], 3: [100, 100], 5: [0, 100], 7: [0, 0] };

const SHARDS = CRACKS.map((a, i) => {
  const b = CRACKS[(i + 1) % CRACKS.length];
  const pts: Pt[] = [BLOW, a.kink, a.rim, ...(CORNERS[i] ? [CORNERS[i]] : []), b.rim, b.kink];
  const cx = pts.reduce((n, p) => n + p[0], 0) / pts.length;
  const cy = pts.reduce((n, p) => n + p[1], 0) / pts.length;
  return {
    clip: `polygon(${pts.map((p) => `${p[0]}% ${p[1]}%`).join(', ')})`,
    vars: {
      transformOrigin: `${cx}% ${cy}%`,
      '--sx': `${Math.round((cx - BLOW[0]) * 1.1)}px`,
      '--sy': `${Math.round((cy - BLOW[1]) * 0.7)}px`,
      '--sr': `${(i % 2 ? -1 : 1) * (16 + ((i * 11) % 26))}deg`,
    } as React.CSSProperties,
  };
});

const SPLINTERS = [
  { x: -46, y: -34, r: -160, d: 0 },
  { x: 38, y: -48, r: 210, d: 20 },
  { x: 58, y: -8, r: 140, d: 40 },
  { x: -60, y: 6, r: -220, d: 30 },
  { x: 8, y: -62, r: 90, d: 10 },
  { x: -20, y: -56, r: -120, d: 45 },
];

export const BrittleShatter: React.FC<{
  card: CardDef;
  isPlayer: boolean;
  renderCard: (card: CardDef | null, options?: RenderCardOptions) => React.ReactNode;
}> = ({ card, isPlayer, renderCard }) => (
  <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-[66] w-[112px] h-[160px] -ml-[56px] -mt-[80px]">
    <div className="brittle-husk absolute inset-0">
      {SHARDS.map((s, i) => (
        <div key={i} className="brittle-shard absolute inset-0" style={s.vars}>
          <div className="absolute inset-0" style={{ clipPath: s.clip }}>
            {renderCard(card, { isOpponent: !isPlayer, disableHoverScale: true })}
          </div>
        </div>
      ))}
    </div>
    <svg viewBox="0 0 112 160" className="brittle-cracks absolute inset-0 w-full h-full overflow-visible">
      {CRACKS.map(({ kink, rim }, i) => {
        const at = ([x, y]: Pt) => `${x * 1.12} ${y * 1.6}`;
        const d = `M ${at(BLOW)} L ${at(kink)} L ${at(rim)}`;
        return (
          <g key={i} fill="none" strokeLinejoin="bevel">
            <path d={d} stroke="#fff3d6" strokeWidth="3" opacity="0.75" />
            <path d={d} stroke="#170e09" strokeWidth="1.7" />
          </g>
        );
      })}
    </svg>
    {SPLINTERS.map((p, i) => (
      <span
        key={i}
        className="brittle-splinter absolute left-1/2 top-[46%] block w-[3px] h-[9px] rounded-full bg-[#efe3c9] shadow-[0_0_2px_#1c1510]"
        style={{ '--sx': `${p.x}px`, '--sy': `${p.y}px`, '--sr': `${p.r}deg`, animationDelay: `${170 + p.d}ms` } as React.CSSProperties}
      />
    ))}
  </div>
);

export default BrittleShatter;
