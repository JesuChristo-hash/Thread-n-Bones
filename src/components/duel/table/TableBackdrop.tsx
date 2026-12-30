import React from 'react';
import { BASE } from '../../../data/gameData';
import { QUEUE_TOP, queueSpot, SLAB, TABLE_TOP, tableEdge } from './tableGeometry';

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

/** Who sits across the table, `face` being where the face is in the picture's width; the Ossifex is only his hands */
const FIGURES: Record<string, { art: string; high: number; top: number; face: number }> = {
  Zealot: { art: 'zealot', high: 670, top: -30, face: 0.535 },
  'The Weaver': { art: 'weaver', high: 770, top: -98, face: 0.42 },
  'The Begotten': { art: 'begotten', high: 690, top: -46, face: 0.62 },
};
/** Where a face can be, in lanes from the left, best first, and the lanes whose waiting card would hide it there */
const SEATS: [number, number[]][] = [[2, [1, 2]], [1.5, [1]], [2.5, [2]], [0.5, [0]], [3.5, [3]]];
/** They sit in the middle, and lean to where no waiting card hangs before their face */
const seatOf = (waiting: boolean[]) => {
  const [seat] = SEATS.find(([, lanes]) => !lanes.some((lane) => waiting[lane])) ?? SEATS[0];
  return 640 + (seat - 2) * (queueSpot(1).x - queueSpot(0).x);
};

/** The land, whoever stands behind the table, and the table itself. Nothing on it takes a click. */
export const TableBackdrop: React.FC<{ act: number; boss: string | null; waiting: boolean[]; children?: React.ReactNode }> = ({ act, boss, waiting, children }) => {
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
          className="tbl-boss absolute max-w-none"
          style={{ height: figure.high, left: 0, top: figure.top, transform: `translateX(${seatOf(waiting).toFixed(1)}px) translateX(${-figure.face * 100}%)`, filter: 'brightness(.95) drop-shadow(0 0 22px rgba(0,0,0,.9))' }}
        />
      )}
      <Slab act={at} />
    </div>
  );
};

/** Each hand is over the middle of its two lanes; a card's two threads run up from its corners, past the fingers and out of sight */
const HANDS = [{ x: 523, flip: false }, { x: 757, flip: true }];

/**
 * The Ossifex's hands over an ordinary duel and his own: every card still waiting hangs from them.
 * Stand-in threads: the real ones are to come from the title's rig (`title/titleRig`), not from a drawn curve.
 */
export const TableHands: React.FC<{ hangs: boolean[] }> = ({ hangs }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15]">
    <svg viewBox="0 0 1280 720" style={FULL}>
      {hangs.map((hung, lane) => {
        const { x } = queueSpot(lane);
        return (
          <g key={lane} className="tbl-threads" style={{ opacity: hung ? 1 : 0 }}>
            {[-1, 1].map((side) => {
              const d = `M${x + side * 33} -6 L${x + side * 41} ${QUEUE_TOP + 9}`;
              return <g key={side}><path d={d} stroke="#140304" strokeWidth="3" /><path d={d} stroke="#7d1512" strokeWidth="1.7" /></g>;
            })}
          </g>
        );
      })}
    </svg>
    {HANDS.map(({ x, flip }) => (
      <img key={x} src={`${BASE}/assets/road/hand.webp`} alt="" className="absolute max-w-none" style={{ height: 350, top: -320, left: x, transform: `translateX(-50%)${flip ? ' scaleX(-1)' : ''}`, filter: 'brightness(.9) drop-shadow(0 10px 10px rgba(0,0,0,.8))' }} />
    ))}
  </div>
);
