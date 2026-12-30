import React from 'react';
import { BASE } from '../../../data/gameData';
import { laneMiddle, QUEUE, SLAB, TABLE_TOP, tableEdge } from './tableGeometry';

export const duelArt = (name: string) => `${BASE}/assets/duel/${name}.webp`;

type Point = [number, number];
const points = (q: Point[]) => q.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const FULL: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' };

const FAR_EDGE = tableEdge(TABLE_TOP);
const NEAR_EDGE = tableEdge(740);

/** The act's slab with a bed for everything that lies on it, baked by `scripts/build-duel-props.mjs` */
const Slab: React.FC<{ act: number }> = React.memo(({ act }) => (
  <>
    <svg viewBox="0 0 1280 720" style={FULL}>
      <filter id="tbl-soft"><feGaussianBlur stdDeviation="16" /></filter>
      <polygon points={points([[FAR_EDGE[0] - 10, TABLE_TOP + 4], [FAR_EDGE[1] + 10, TABLE_TOP + 4], [NEAR_EDGE[1] + 40, 740], [NEAR_EDGE[0] - 40, 740]])} opacity=".85" filter="url(#tbl-soft)" />
    </svg>
    <img src={duelArt(`slab${act}`)} alt="" className="absolute max-w-none" style={{ left: SLAB.x, top: SLAB.y, width: SLAB.w, height: SLAB.h }} />
  </>
));

/** Who stands behind the table, on the right above the Runnel, clear of both banners; the Ossifex is only his hands */
const FIGURES: Record<string, { art: string; high: number; left: number; top: number }> = {
  Zealot: { art: 'zealot', high: 560, left: 1000, top: -34 },
  'The Weaver': { art: 'weaver', high: 560, left: 1000, top: -26 },
  'The Begotten': { art: 'begotten', high: 560, left: 1000, top: -30 },
};

/** The land, whoever stands behind the table, and the table itself. Nothing on it takes a click. */
export const TableBackdrop: React.FC<{ act: number; boss: string | null; children?: React.ReactNode }> = ({ act, boss, children }) => {
  const at = Math.max(1, Math.min(4, act));
  const figure = boss ? FIGURES[boss] : undefined;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 30%, rgba(8,6,6,.18) 0%, rgba(8,6,6,.42) 55%, rgba(5,3,3,.82) 98%)' }} />
      {children}
      {figure && (
        <img
          src={`${BASE}/assets/bosses/${figure.art}.webp`}
          alt=""
          className="absolute max-w-none"
          style={{ height: figure.high, left: figure.left, top: figure.top, transform: 'translateX(-50%)', filter: 'brightness(.86) drop-shadow(0 0 22px rgba(0,0,0,.9))' }}
        />
      )}
      <Slab act={at} />
    </div>
  );
};

/** Which finger of which hand each hanging card is tied to: two threads a card, to its upper corners */
const HANDS = [{ x: 498, flip: false }, { x: 775, flip: true }];
const FINGERS: Record<number, [Point, Point]> = {
  0: [[462, 34], [497, 43]],
  1: [[497, 43], [530, 32]],
  2: [[741, 32], [776, 43]],
  3: [[776, 43], [809, 34]],
};

/**
 * The Ossifex's hands over an ordinary duel and his own: every card still waiting hangs from them.
 * Stand-in threads: the real ones are to come from the title's rig (`title/titleRig`), not from a drawn curve.
 */
export const TableHands: React.FC<{ hangs: boolean[] }> = ({ hangs }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[12]">
    <svg viewBox="0 0 1280 720" style={FULL}>
      {hangs.map((hung, lane) => {
        const x = laneMiddle(lane, QUEUE.at);
        return (
          <g key={lane} className="tbl-threads" style={{ opacity: hung ? 1 : 0 }}>
            {FINGERS[lane].map(([fx, fy], i) => {
              const d = `M${fx} ${fy} L${x + (i ? 36 : -36)} 48`;
              return <g key={i}><path d={d} stroke="#140304" strokeWidth="3" /><path d={d} stroke="#6d1110" strokeWidth="1.6" /></g>;
            })}
          </g>
        );
      })}
    </svg>
    {HANDS.map(({ x, flip }) => (
      <img key={x} src={`${BASE}/assets/road/hand.webp`} alt="" className="absolute max-w-none" style={{ height: 350, top: -306, left: x, transform: `translateX(-50%)${flip ? ' scaleX(-1)' : ''}`, filter: 'brightness(.9) drop-shadow(0 10px 10px rgba(0,0,0,.8))' }} />
    ))}
  </div>
);
