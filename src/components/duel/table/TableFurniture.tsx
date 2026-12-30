import React from 'react';
import type { BloodRunnelGaugeProps } from '../../BloodRunnelGauge';
import { RiteDrop } from '../../LineageGiftFx';
import './table.css';
import { duelArt } from './tableArt';
import { TableHands } from './TableBackdrop';
import { CARD_W, COFFINS, coffinOutline, FOE_TALL, LID, PILE_AT, PILES_X, placeOf, QUEUE_TOP, queueSpot, type Row, SLAB, slotMatrix, slotSpot, wellRim } from './tableGeometry';
import { PileLetter } from './TablePieces';
import { TableJar } from './TableJar';
import { TableSeals } from './TableSeals';
import { TablePlinth } from './TablePlinth';
import { RunnelWords, TableRunnel, vialSurface } from './TableRunnel';
import { HangingBanner, PlaceBanner } from './TableBanners';

const BONES = placeOf('bones');

/** Where a lane's slot lies: in the stone for the two rows in play, hanging before the table for the cards still waiting */
export const slotPlace = (row: Row, lane: number): React.CSSProperties => {
  if (row !== 'queue') return { position: 'absolute', left: 0, top: 0, transform: slotMatrix(row, lane), transformOrigin: '0 0' };
  const { x, scale } = queueSpot(lane);
  // A card that comes down lands exactly in the slot before it
  const to = slotSpot('foe', lane);
  return {
    position: 'absolute',
    left: x - CARD_W / 2,
    top: QUEUE_TOP,
    transform: `scale(${scale})`,
    transformOrigin: '50% 0',
    '--drop-x': `${((to.x - x) / scale).toFixed(1)}px`,
    '--drop-y': `${((to.y - (QUEUE_TOP + 80 * scale)) / scale).toFixed(1)}px`,
    '--drop-size': `${to.k / scale} ${(to.k * FOE_TALL) / scale}`,
  } as React.CSSProperties;
};

interface Props {
  /** Whose stone the table is cut from, 1 to 4 */
  slab: number;
  act: { name: string; stage: number; depth: number; turn: number; isAlarmed: boolean };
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
  /** How many cards each pile shows; the letter floats over the last of them */
  pileCounts: [number, number];
  /** The duel is won and the way on is open */
  won: 'duel' | 'boss' | null;
  /** Which queued cards hang from the hands; null when someone stands behind the table instead */
  hangs: boolean[] | null;
}

/** The doll is drawn leaning 11 degrees (the foe's is turned over): this lays each along its own coffin */
const LEAN = [-7, 15];
/** A poppet lies down in its coffin, under the shadow of the rim. With nobody in it the lid is nailed on. */
const Coffin: React.FC<{ n: 0 | 1; children: React.ReactNode }> = ({ n, children }) => {
  const [x, y] = COFFINS[n];
  if (!children) return <img src={duelArt(n ? 'lid_right' : 'lid_left')} alt="" draggable={false} className="!pointer-events-none absolute max-w-none" style={{ left: LID.x + x, top: LID.y, width: LID.w, height: LID.h }} />;
  const rim = coffinOutline(n).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return (
    <>
      <div className="tbl-doll absolute hover:z-[80]" style={{ left: x, top: y - 56, transform: 'translateX(-50%)', '--lie': `${LEAN[n]}deg` } as React.CSSProperties}>{children}</div>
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

/** Everything on the new table that is not a card in play. The solid pieces lie under the cards, the rest over them. */
export const TableFurniture: React.FC<Props> = ({ slab, act, boss, dolls, plinth, buttons, runnel, isRiteOpening, jar, banner, bones, piles, pileCounts, won, hangs }) => {
  const [foe, own] = dolls;
  const blood = vialSurface(runnel.scale, runnel.winTarget);
  return (
    <>
      {won && <TableSeals slab={Math.max(1, Math.min(4, slab))} isBoss={won === 'boss'} />}
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <TablePlinth {...plinth} />
        <TableRunnel {...runnel} />
        <TableJar {...jar} lite={runnel.lite} />
        {isRiteOpening && <div className="absolute z-[3]" style={{ left: blood.x, top: blood.y - 190 }}><RiteDrop scale={runnel.scale} winTarget={runnel.winTarget} fall={190} /></div>}
      </div>
      {piles.map((pile, i) => pile && <PileLetter key={i} n={i as 0 | 1} count={pileCounts[i]} />)}
      {hangs && <TableHands hangs={hangs} />}
      <div className="absolute inset-0 z-[11] pointer-events-none [&>*]:pointer-events-auto">
        <div className="!pointer-events-none"><RunnelWords {...runnel} /></div>
        <Coffin n={0}>{foe}</Coffin>
        <Coffin n={1}>{own}</Coffin>
        {buttons}
        <div className="absolute" style={{ left: BONES.x, top: BONES.y }}>{bones}</div>
        {piles.map((pile, i) => pile && (
          <React.Fragment key={i}>
            <div className="absolute" style={{ left: PILES_X[i], top: PILE_AT[1] + PILE_DEEP, transform: 'translate(-50%, -50%)' }}>{pile}</div>
            <img src={duelArt(`slab${Math.max(1, Math.min(4, slab))}`)} alt="" draggable={false} className="!pointer-events-none absolute max-w-none" style={{ left: SLAB.x, top: SLAB.y, width: SLAB.w, height: SLAB.h, filter: 'brightness(.8)', clipPath: `polygon(${wellRim(i).map((p) => `${(p.x - SLAB.x).toFixed(1)}px ${(p.y - SLAB.y).toFixed(1)}px`).join(',')})` }} />
          </React.Fragment>
        ))}
        <HangingBanner side="left" act={slab}><PlaceBanner act={slab} {...act} boss={boss} /></HangingBanner>
        <HangingBanner side="right" act={slab}>{banner}</HangingBanner>
      </div>
    </>
  );
};
