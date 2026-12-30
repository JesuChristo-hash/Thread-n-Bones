/**
 * The way on, once the foe is beaten: the seals in the foe's slots, which pointed at us all duel, turn over in the stone and point
 * down the road, and a light runs along the carvings of every lane from our side to the far edge. (The old look turns the arrows
 * of its waiting row.) A turning seal is the slab's own picture, so it is the same stone.
 */
import React from 'react';
import { duelArt } from './TableBackdrop';
import { sealIn, SLAB, SQUASH } from './tableGeometry';

/** Round the outer ring of the carving, in the table's units */
const RIM = 37;
const LANES = [0, 1, 2, 3];
type Mark = { d: string; step: number };

const line = (lane: number) => (row: 'foe' | 'own', points: [number, number][], closed = false) => {
  const seal = sealIn(row, lane);
  return `M${points.map(([x, y]) => { const p = seal.at(x, y); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join('L')}${closed ? 'Z' : ''}`;
};
/** One lane's carvings, from us to the far edge; `step` is when the light reaches each */
const MARKS: Mark[][] = LANES.map((lane) => {
  const draw = line(lane);
  const ring = Array.from({ length: 28 }, (_, i): [number, number] => [31 * Math.cos((i / 14) * Math.PI), 31 * Math.sin((i / 14) * Math.PI)]);
  return (['own', 'foe'] as const).flatMap((row, i) => [
    { d: draw(row, [[0, -76], [0, -35]]), step: i * 3 },
    { d: draw(row, [[0, 27], [23, -13], [-23, -13]], true) + draw(row, ring, true), step: i * 3 + 1 },
    { d: draw(row, [[0, 35], [0, 76]]), step: i * 3 + 2 },
  ]);
});

export const TableSeals: React.FC<{ slab: number; isBoss: boolean }> = ({ slab, isBoss }) => {
  const [glow, core] = isBoss ? ['#d9971f', '#ffe9ae'] : ['#c4170d', '#ff8a5c'];
  return (
    <div aria-hidden="true" className="absolute inset-0 z-[7] pointer-events-none">
      {LANES.map((lane) => {
        const { x, y, k } = sealIn('foe', lane);
        const w = RIM * 2 * k;
        const h = w * SQUASH;
        const box = { left: x - w / 2, top: y - h / 2, width: w, height: h };
        return (
          <React.Fragment key={lane}>
            <span className="absolute rounded-[50%] bg-[#030202]" style={box} />
            <span
              className="tbl-seal absolute rounded-[50%]"
              style={{
                ...box,
                animationDelay: `${0.25 + lane * 0.11}s`,
                backgroundImage: `url(${duelArt(`slab${slab}`)})`,
                backgroundSize: `${SLAB.w}px ${SLAB.h}px`,
                backgroundPosition: `${SLAB.x - box.left}px ${SLAB.y - box.top}px`,
              }}
            />
          </React.Fragment>
        );
      })}
      <svg viewBox="0 0 1280 720" className="absolute inset-0 w-full h-full" fill="none" strokeLinejoin="round" strokeLinecap="round">
        {MARKS.map((marks, lane) => marks.map(({ d, step }) => (
          <g key={`${lane}-${step}`} className="tbl-way" style={{ animationDelay: `${0.95 + step * 0.13 + lane * 0.05}s, ${1.5 + step * 0.13 + lane * 0.05}s` }}>
            <path d={d} stroke={glow} strokeWidth="9" opacity=".16" />
            <path d={d} stroke={glow} strokeWidth="5" opacity=".4" />
            <path d={d} stroke={core} strokeWidth="1.5" />
          </g>
        )))}
      </svg>
    </div>
  );
};
