import React from 'react';
import { BASE } from '../../../data/gameData';
import { laneLine, laneMiddle, ROWS, TABLE_TOP, tableEdge } from './tableGeometry';

export const duelArt = (name: string) => `${BASE}/assets/duel/${name}.webp`;

type Point = [number, number];
const points = (q: Point[]) => q.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const FULL: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' };

/** Stand-ins for `duel_slab1..4.png` (docs/duel-redesign/DUEL_TO_MAKE.md): the act's stone, cut to a slab by code */
const SLABS: Record<number, { stone: string; filter: string; chip: number; rim: string; far: string; lamp: string }> = {
  1: { stone: 'props/fullbg1.jpeg', filter: 'brightness(1.15)', chip: 3.4, rim: '#93a49a', far: '#2d4a50', lamp: '#ffb765' },
  2: { stone: 'duel/slab2_stone.webp', filter: 'brightness(.36) sepia(.25)', chip: 5.5, rim: '#cdbb98', far: '#2b3a44', lamp: '#ffc07a' },
  3: { stone: 'props/fullbg23.jpeg', filter: 'brightness(1.1)', chip: 2.6, rim: '#a9b6d8', far: '#34375c', lamp: '#ffc88c' },
  4: { stone: 'props/fullbg4.jpeg', filter: 'brightness(.95) contrast(1.25)', chip: 6, rim: '#e07a35', far: '#5a1c0a', lamp: '#ff8a3a' },
};

const FOOT = 740;
const [L0, R0] = tableEdge(TABLE_TOP);
const [L1, R1] = tableEdge(FOOT);

/** The slab's broken outline, the same every time for an act */
const slabRim = (act: number): { rim: Point[]; lit: number } => {
  let seed = act * 97 + 3;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const side = (a: Point, b: Point, n: number, deep: number): Point[] => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = -(b[1] - a[1]) / long;
    const ny = (b[0] - a[0]) / long;
    return Array.from({ length: n }, (_, i) => {
      const t = (i + (i ? roll() * 0.8 - 0.4 : 0)) / n;
      const v = roll() * (roll() < 0.13 ? deep * 2.6 : deep);
      return [a[0] + (b[0] - a[0]) * t + nx * v, a[1] + (b[1] - a[1]) * t + ny * v];
    });
  };
  const { chip } = SLABS[act];
  const far = side([L0, TABLE_TOP], [R0, TABLE_TOP], 64, chip);
  const right = side([R0, TABLE_TOP], [R1, FOOT], 46, chip * 0.75);
  const left = side([L1, FOOT], [L0, TABLE_TOP], 46, chip * 0.75);
  return { rim: [...far, ...right, [R1, FOOT], ...left], lit: far.length + right.length };
};

/** A lane's bed narrows with the table */
const bed = (lane: number, top: number, foot: number): Point[] => [
  [laneLine(lane, top) + 4.5, top],
  [laneLine(lane + 1, top) - 4.5, top],
  [laneLine(lane + 1, foot) - 4.5, foot],
  [laneLine(lane, foot) + 4.5, foot],
];
const deckBed = (x: number): Point[] => [[x - 49.5, 576], [x + 49.5, 576], [x + 51.5, 705], [x - 51.5, 705]];

/** From the dish along the gap between the rows into the vial */
const VEIN = 'M340 389 C354 372 370 357 400 356.4 H914';

const Slab: React.FC<{ act: number }> = React.memo(({ act }) => {
  const look = SLABS[act];
  const { rim, lit } = slabRim(act);
  const line = (d: number): Point[] => [[L0 + 16 + d, TABLE_TOP + 12 + d], [R0 - 16 + d, TABLE_TOP + 12 + d], [R1 - 19 + d, FOOT + 4 + d], [L1 + 19 + d, FOOT + 4 + d]];
  return (
    <svg viewBox="0 0 1280 720" style={FULL}>
      <defs>
        <pattern id="tbl-stone" width="620" height="620" patternUnits="userSpaceOnUse" patternTransform="scale(1 .86)">
          <image href={`${BASE}/assets/${look.stone}`} width="620" height="620" preserveAspectRatio="xMidYMid slice" style={{ filter: look.filter }} />
        </pattern>
        <radialGradient id="tbl-lamp" cx=".5" cy=".7" r=".62">
          <stop offset="0" stopColor={look.lamp} stopOpacity=".30" />
          <stop offset=".5" stopColor="#c77a35" stopOpacity=".08" />
          <stop offset="1" stopColor="#000" stopOpacity=".5" />
        </radialGradient>
        <linearGradient id="tbl-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={look.far} stopOpacity=".42" />
          <stop offset=".5" stopColor="#201a18" stopOpacity=".12" />
        </linearGradient>
        <filter id="tbl-soft"><feGaussianBlur stdDeviation="16" /></filter>
      </defs>
      <polygon points={points([[L0 - 10, TABLE_TOP + 4], [R0 + 10, TABLE_TOP + 4], [R1 + 60, FOOT], [L1 - 60, FOOT]])} opacity=".8" filter="url(#tbl-soft)" />
      {['#22201f', 'url(#tbl-stone)', 'url(#tbl-far)', 'url(#tbl-lamp)'].map((fill) => <polygon key={fill} points={points(rim)} fill={fill} />)}
      <polygon points={points(rim)} fill="none" stroke="#060505" strokeWidth="4" />
      <polyline points={points(rim.slice(0, lit))} fill="none" stroke={look.rim} strokeWidth="1.8" opacity=".55" />
      <polygon points={points(line(0))} fill="none" stroke="#050404" strokeWidth="4.5" opacity=".75" />
      <polygon points={points(line(1.8))} fill="none" stroke="#c9b48a" opacity=".2" />
      {[0, 1, 2, 3].flatMap((lane) => [[207, 351], [361, 519]].map(([top, foot]) => (
        <g key={`${lane}-${top}`}>
          <polygon points={points(bed(lane, top, foot))} fill="#070606" fillOpacity=".5" stroke="#040303" strokeWidth="3.2" />
          <polygon points={points(bed(lane, top + 1.4, foot + 1.4))} fill="none" stroke="#b79c6e" strokeOpacity=".17" />
        </g>
      )))}
      {[953, 1069].map((x) => (
        <g key={x}>
          <polygon points={points(deckBed(x))} fill="#060505" fillOpacity=".8" stroke="#030202" strokeWidth="3" />
          <polygon points={points(deckBed(x).map(([a, b]) => [a, b + 1.6]))} fill="none" stroke="#c9b48a" strokeOpacity=".2" />
        </g>
      ))}
      <path d={VEIN} fill="none" stroke="#040303" strokeWidth="7.5" />
      <path d={VEIN} fill="none" stroke="#5c0b0c" strokeWidth="2.8" />
    </svg>
  );
});

/** Who stands behind the table; the Ossifex is only his hands */
const FIGURES: Record<string, { art: string; high: number; left: number; top: number }> = {
  Zealot: { art: 'zealot', high: 560, left: 300, top: -34 },
  'The Weaver': { art: 'weaver', high: 560, left: 306, top: -26 },
  'The Begotten': { art: 'begotten', high: 560, left: 300, top: -30 },
};

/** The land, whoever stands behind the table, and the table itself. Nothing on it takes a click. */
export const TableBackdrop: React.FC<{ act: number; boss: string | null; isCommitted: boolean; children?: React.ReactNode }> = ({ act, boss, isCommitted, children }) => {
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
      <svg viewBox="0 0 1280 720" style={FULL} className={`tbl-vein ${isCommitted ? 'tbl-vein-lit' : ''}`}>
        <path d={VEIN} fill="none" stroke="#c0211c" strokeWidth="2.6" />
      </svg>
    </div>
  );
};

/** Which finger of which hand each hanging card is tied to: two threads a card, to its upper corners */
const HANDS = [{ x: 498, flip: false }, { x: 775, flip: true }];
const FINGERS: Record<number, [Point, Point]> = {
  0: [[462, 49], [497, 58]],
  1: [[497, 58], [530, 47]],
  2: [[741, 47], [776, 58]],
  3: [[776, 58], [809, 49]],
};

/**
 * The Ossifex's hands over an ordinary duel and his own: every card still waiting hangs from them.
 * Stand-in threads: the real ones are to come from the title's rig (`title/titleRig`), not from a drawn curve.
 */
export const TableHands: React.FC<{ hangs: boolean[] }> = ({ hangs }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[12]">
    <svg viewBox="0 0 1280 720" style={FULL}>
      {hangs.map((hung, lane) => {
        const x = laneMiddle(lane, ROWS.queue.at);
        return (
          <g key={lane} className="tbl-threads" style={{ opacity: hung ? 1 : 0 }}>
            {FINGERS[lane].map(([fx, fy], i) => {
              const d = `M${fx} ${fy} L${x + (i ? 36 : -36)} 74`;
              return <g key={i}><path d={d} stroke="#140304" strokeWidth="3" /><path d={d} stroke="#6d1110" strokeWidth="1.6" /></g>;
            })}
          </g>
        );
      })}
    </svg>
    {HANDS.map(({ x, flip }) => (
      <img key={x} src={`${BASE}/assets/road/hand.webp`} alt="" className="absolute max-w-none" style={{ height: 350, top: -291, left: x, transform: `translateX(-50%)${flip ? ' scaleX(-1)' : ''}`, filter: 'brightness(.9) drop-shadow(0 10px 10px rgba(0,0,0,.8))' }} />
    ))}
  </div>
);
