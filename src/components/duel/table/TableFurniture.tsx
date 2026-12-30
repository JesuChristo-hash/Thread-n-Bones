import React from 'react';
import type { BloodRunnelGaugeProps } from '../../BloodRunnelGauge';
import { RiteDrop } from '../../LineageGiftFx';
import './table.css';
import { TableHands } from './TableBackdrop';
import { laneMiddle, ROWS, CARD_W, type Row } from './tableGeometry';
import { TableJar } from './TableJar';
import { TablePlinth } from './TablePlinth';
import { RunnelWords, TableRunnel, vialSurface } from './TableRunnel';
import { TableTitle } from './TableTitle';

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
  jar: React.ComponentProps<typeof TableJar>;
  banner: React.ReactNode;
  bones: React.ReactNode;
  piles: [React.ReactNode, React.ReactNode];
  /** Which queued cards hang from the hands; null when someone stands behind the table instead */
  hangs: boolean[] | null;
}

const At: React.FC<{ x: number; y: number; scale?: number; children: React.ReactNode }> = ({ x, y, scale = 1, children }) => (
  <div className="absolute hover:z-[80]" style={{ left: x, top: y, transform: `translateX(-50%) scale(${scale})`, transformOrigin: '50% 0' }}>{children}</div>
);

/** Everything on the new table that is not a card in play. The solid pieces lie under the cards, the rest over them. */
export const TableFurniture: React.FC<Props> = ({ act, boss, dolls, plinth, buttons, runnel, isRiteOpening, jar, banner, bones, piles, hangs }) => {
  const [foe, own] = dolls;
  const dollY = boss ? 262 : 224;
  const blood = vialSurface(runnel.scale, runnel.winTarget);
  return (
    <>
      <div className="absolute inset-0 z-[8] pointer-events-none">
        <TablePlinth {...plinth} />
        <TableRunnel {...runnel} />
        <TableJar {...jar} />
        {isRiteOpening && <div className="absolute z-[3]" style={{ left: blood.x, top: blood.y - 190 }}><RiteDrop scale={runnel.scale} winTarget={runnel.winTarget} fall={190} /></div>}
      </div>
      {hangs && <TableHands hangs={hangs} />}
      <div className="absolute inset-0 z-[11] pointer-events-none [&>*]:pointer-events-auto">
        <div className="!pointer-events-none"><TableTitle name={act.name} stage={act.stage} depth={act.depth} boss={boss} /></div>
        <div className="!pointer-events-none"><RunnelWords {...runnel} /></div>
        {foe && <At x={own ? 252 : 296} y={dollY}>{foe}</At>}
        {own && <At x={foe ? 340 : 296} y={dollY}>{own}</At>}
        <div className="tbl-buttons absolute flex flex-col items-center gap-[7px] w-40" style={{ left: 186, top: 558 }}>{buttons}</div>
        <div className="absolute w-[94px]" style={{ left: 1058 - 47, top: 533 }}>{bones}</div>
        <At x={953} y={580} scale={0.96}>{piles[0]}</At>
        <At x={1069} y={582} scale={0.92}>{piles[1]}</At>
        <div className="absolute" style={{ left: 1187 - 45, top: 92 }}>
          <svg aria-hidden="true" className="pointer-events-none absolute bottom-full left-0 mb-[-10px] overflow-visible" width="90" height="102" viewBox="0 0 90 102">
            {[8, 82].map((x) => <g key={x} fill="none"><path d={`M${x} 102V-20`} stroke="#0c0403" strokeWidth="3.6" /><path d={`M${x} 102V-20`} stroke="#5d1512" strokeWidth="2" strokeDasharray="4 1.4" /></g>)}
          </svg>
          {banner}
        </div>
      </div>
    </>
  );
};
