import React from 'react';
import type { BloodRunnelGaugeProps } from '../../BloodRunnelGauge';
import { RiteDrop } from '../../LineageGiftFx';
import './table.css';
import { duelArt, TableHands } from './TableBackdrop';
import { CARD_W, COFFINS, coffinOutline, laneMiddle, LID, PILE_AT, PILES_X, placeOf, ROWS, type Row } from './tableGeometry';
import { TableJar } from './TableJar';
import { TablePlinth } from './TablePlinth';
import { RunnelWords, TableRunnel, vialSurface } from './TableRunnel';
import { TableTitle } from './TableTitle';

const plate = placeOf('button');
const BUTTONS = { x: plate.x + plate.w / 2, y: plate.y + plate.h / 2 };
const BONES = placeOf('bones');

/** Where a lane's slot lies: cards only grow smaller toward the far edge, they never lean */
export const slotPlace = (row: Row, lane: number): React.CSSProperties => {
  const { top, scale, at } = ROWS[row];
  const style: Record<string, string | number> = {
    position: 'absolute',
    left: laneMiddle(lane, at) - CARD_W / 2,
    top,
    transform: `scale(${scale})`,
    transformOrigin: '50% 0',
  };
  if (row === 'queue') {
    // A card that comes down from the queue lands exactly in the lane before it
    const to = ROWS.foe;
    style['--drop-x'] = `${((laneMiddle(lane, to.at) - laneMiddle(lane, at)) / scale).toFixed(1)}px`;
    style['--drop-y'] = `${((to.top + 80 * to.scale - (top + 80 * scale)) / scale).toFixed(1)}px`;
    style['--drop-size'] = to.scale / scale;
  }
  return style as React.CSSProperties;
};

interface Props {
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

const At: React.FC<{ x: number; y: number; scale?: number; children: React.ReactNode }> = ({ x, y, scale = 1, children }) => (
  <div className="absolute hover:z-[80]" style={{ left: x, top: y, transform: `translateX(-50%) scale(${scale})`, transformOrigin: '50% 0' }}>{children}</div>
);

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

/** Everything on the new table that is not a card in play. The solid pieces lie under the cards, the rest over them. */
export const TableFurniture: React.FC<Props> = ({ act, boss, dolls, plinth, buttons, runnel, isRiteOpening, jar, banner, bones, piles, hangs }) => {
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
        <div className="absolute flex flex-col gap-[3px]" style={{ left: BUTTONS.x - 82, top: BUTTONS.y - 15 }}>{buttons}</div>
        <div className="absolute" style={{ left: BONES.x, top: BONES.y }}>{bones}</div>
        {piles.map((pile, i) => pile && <div key={i} className="absolute hover:z-[80]" style={{ left: PILES_X[i], top: PILE_AT[1], transform: 'translate(-50%, -50%)' }}>{pile}</div>)}
        <At x={1044} y={8}>
          <svg aria-hidden="true" className="pointer-events-none absolute bottom-full left-0 mb-[-12px] overflow-visible" width="158" height="30" viewBox="0 0 158 30">
            {[14, 144].map((x) => <g key={x} fill="none"><path d={`M${x} 30V-40`} stroke="#0c0403" strokeWidth="3.6" /><path d={`M${x} 30V-40`} stroke="#5d1512" strokeWidth="2" strokeDasharray="4 1.4" /></g>)}
          </svg>
          {banner}
        </At>
      </div>
    </>
  );
};
