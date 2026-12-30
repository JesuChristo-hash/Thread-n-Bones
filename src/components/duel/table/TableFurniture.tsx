import React from 'react';
import { BASE } from '../../../data/gameData';
import type { BloodRunnelGaugeProps } from '../../BloodRunnelGauge';
import { RiteDrop } from '../../LineageGiftFx';
import './table.css';
import { PLATE } from './TablePieces';
import { duelArt, TableHands } from './TableBackdrop';
import { CARD_W, COFFINS, coffinOutline, laneMiddle, LID, LIE, PILE_AT, PILES_X, placeOf, QUEUE, type Row, SLAB, slotMatrix, slotSpot, wellRim } from './tableGeometry';
import { TableJar } from './TableJar';
import { TablePlinth } from './TablePlinth';
import { RunnelWords, TableRunnel, vialSurface } from './TableRunnel';
import { TableTitle } from './TableTitle';

const plate = placeOf('button');
const BUTTONS = { x: plate.x + plate.w / 2, y: plate.y + plate.h / 2 };
const BONES = placeOf('bones');

/** Where a lane's slot lies: in the stone for the two rows in play, hanging before the table for the cards still waiting */
export const slotPlace = (row: Row, lane: number): React.CSSProperties => {
  if (row !== 'queue') return { position: 'absolute', left: 0, top: 0, transform: slotMatrix(row, lane), transformOrigin: '0 0' };
  const { top, scale, at } = QUEUE;
  // A card that comes down lies back and lands exactly in the slot before it
  const to = slotSpot('foe', lane);
  return {
    position: 'absolute',
    left: laneMiddle(lane, at) - CARD_W / 2,
    top,
    transform: `scale(${scale})`,
    transformOrigin: '50% 0',
    '--drop-x': `${((to.x - laneMiddle(lane, at)) / scale).toFixed(1)}px`,
    '--drop-y': `${((to.y - (top + 80 * scale)) / scale).toFixed(1)}px`,
    '--drop-size': to.k / scale,
    '--drop-lie': `${LIE.toFixed(1)}deg`,
  } as React.CSSProperties;
};

interface Props {
  /** Whose stone the table is cut from, 1 to 4 */
  slab: number;
  act: { name: string; stage: number; depth: number };
  boss: { phase: number; phases: 2 | 3; breaking: number | null } | null;
  dolls: [React.ReactNode, React.ReactNode];
  plinth: { isPricked: boolean; isOurs: boolean; onPrick: () => void };
  buttons: React.ReactNode;
  runnel: BloodRunnelGaugeProps & { lite: boolean };
  isRiteOpening: boolean;
  jar: Omit<React.ComponentProps<typeof TableJar>, 'lite'>;
  banner: React.ReactNode;
  bones: React.ReactNode;
  piles: [React.ReactNode, React.ReactNode];
  /** Which queued cards hang from the hands; null when someone stands behind the table instead */
  hangs: boolean[] | null;
}

/** The doll is drawn leaning 11 degrees (the foe's is turned over): this lays each along its own coffin */
const LEAN = [-7, 15];
/** A poppet lies down in its coffin, under the shadow of the rim. With nobody in it the lid is nailed on. */
const Coffin: React.FC<{ n: 0 | 1; children: React.ReactNode }> = ({ n, children }) => {
  const [x] = COFFINS[n];
  if (!children) return <img src={duelArt(n ? 'lid_right' : 'lid_left')} alt="" draggable={false} className="!pointer-events-none absolute max-w-none" style={{ left: LID.x + x, top: LID.y, width: LID.w, height: LID.h }} />;
  const rim = coffinOutline(n).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return (
    <>
      <div className="tbl-doll absolute hover:z-[80]" style={{ left: x, top: 243, transform: 'translateX(-50%)', '--lie': `${LEAN[n]}deg` } as React.CSSProperties}>{children}</div>
      <svg viewBox="0 0 1280 720" className="!pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
        <defs>
          <clipPath id={`tbl-coffin-${n}`}><polygon points={rim} /></clipPath>
          <filter id={`tbl-coffin-soft-${n}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6" /></filter>
        </defs>
        <g clipPath={`url(#tbl-coffin-${n})`}><polygon points={rim} transform="translate(2.5 3)" fill="none" stroke="#000" strokeWidth="9" opacity=".82" filter={`url(#tbl-coffin-soft-${n})`} /></g>
      </svg>
    </>
  );
};

/** The piles stand on the bottom of their wells: this far down the screen */
const PILE_DEEP = 6.5;

/** The banner's own standard, planted in the ground beside the table: a pole behind the cloth, its crossbar the banner's rod */
const POLE_X = 1221;
const TableStandard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="absolute hover:z-[80]" style={{ left: POLE_X, top: 34, transform: 'translateX(-50%)' }}>
    <div aria-hidden="true" className="tbl-pole pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ top: -8, width: 13, height: 700, backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.72), rgba(255,206,150,.2) 32%, rgba(0,0,0,.1) 55%, rgba(0,0,0,.82)), url("${BASE}/assets/text/wood.jpg")` }} />
    <svg aria-hidden="true" className="pointer-events-none absolute left-1/2 -translate-x-1/2 overflow-visible" style={{ top: -34 }} width="40" height="62" viewBox="-20 0 40 62">
      <defs><linearGradient id="tbl-spear" x1="0" x2="1"><stop offset="0" stopColor="#3a3b40" /><stop offset=".42" stopColor="#a9a79f" /><stop offset=".5" stopColor="#4d4c4c" /><stop offset="1" stopColor="#17171a" /></linearGradient></defs>
      <path d="M0 1C6 9 8 14 3.5 21L5 28H-5L-3.5 21C-8 14 -6 9 0 1Z" fill="url(#tbl-spear)" stroke="#0a0706" strokeWidth="1.6" strokeLinejoin="round" />
      {[27, 50].map((y) => <rect key={y} x="-8" y={y} width="16" height="5" rx="1.2" fill="#6d4c22" stroke="#0a0706" strokeWidth="1.3" />)}
    </svg>
    {children}
  </div>
);

/** Everything on the new table that is not a card in play. The solid pieces lie under the cards, the rest over them. */
export const TableFurniture: React.FC<Props> = ({ slab, act, boss, dolls, plinth, buttons, runnel, isRiteOpening, jar, banner, bones, piles, hangs }) => {
  const [foe, own] = dolls;
  const blood = vialSurface(runnel.scale, runnel.winTarget);
  return (
    <>
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <TablePlinth {...plinth} />
        <TableRunnel {...runnel} />
        <TableJar {...jar} lite={runnel.lite} />
        {isRiteOpening && <div className="absolute z-[3]" style={{ left: blood.x, top: blood.y - 190 }}><RiteDrop scale={runnel.scale} winTarget={runnel.winTarget} fall={190} /></div>}
      </div>
      {hangs && <TableHands hangs={hangs} />}
      <div className="absolute inset-0 z-[11] pointer-events-none [&>*]:pointer-events-auto">
        <div className="!pointer-events-none"><TableTitle name={act.name} stage={act.stage} depth={act.depth} boss={boss} /></div>
        <div className="!pointer-events-none"><RunnelWords {...runnel} /></div>
        <Coffin n={0}>{foe}</Coffin>
        <Coffin n={1}>{own}</Coffin>
        <div className="absolute flex flex-col gap-[1px]" style={{ left: BUTTONS.x - PLATE.w / 2, top: BUTTONS.y - PLATE.h / 2 }}>{buttons}</div>
        <div className="absolute" style={{ left: BONES.x, top: BONES.y }}>{bones}</div>
        {piles.map((pile, i) => pile && (
          <React.Fragment key={i}>
            <div className="absolute" style={{ left: PILES_X[i], top: PILE_AT[1] + PILE_DEEP, transform: 'translate(-50%, -50%)' }}>{pile}</div>
            <img src={duelArt(`slab${Math.max(1, Math.min(4, slab))}`)} alt="" draggable={false} className="!pointer-events-none absolute max-w-none" style={{ left: SLAB.x, top: SLAB.y, width: SLAB.w, height: SLAB.h, filter: 'brightness(.8)', clipPath: `polygon(${wellRim(i).map((p) => `${(p.x - SLAB.x).toFixed(1)}px ${(p.y - SLAB.y).toFixed(1)}px`).join(',')})` }} />
          </React.Fragment>
        ))}
        <TableStandard>{banner}</TableStandard>
      </div>
    </>
  );
};
