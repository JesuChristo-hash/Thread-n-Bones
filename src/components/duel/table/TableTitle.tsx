import React from 'react';
import { duelArt } from './TableBackdrop';
import { placeOf } from './tableGeometry';

const WAX: Record<'broken' | 'now' | 'ahead', [string, string]> = {
  broken: ['#241010', '#5a211c'],
  now: ['#8f1513', '#e06a52'],
  ahead: ['#4c0c0c', '#7a2a24'],
};
const PhaseSeal: React.FC<{ state: keyof typeof WAX; isBreaking: boolean }> = ({ state, isBreaking }) => (
  <svg width="21" height="21" viewBox="-12 -12 24 24" className={isBreaking ? 'tbl-breaking' : ''}>
    <path d="M-10 1c-2-7 4-11 9-10c7-3 12 3 11 9c2 7-4 11-10 10c-6 2-12-3-10-9Z" fill={WAX[state][0]} stroke="#120303" strokeWidth="1.6" />
    <circle r="6" fill="none" stroke={WAX[state][1]} strokeWidth="1.1" />
    {(state === 'broken' || isBreaking) && <path d="M-9 -4 L-2 0 L-4 4 L4 9 M-2 0 L5 -7" stroke="#050101" strokeWidth="2.2" fill="none" />}
  </svg>
);

const ROMAN = ['', 'I', 'II', 'III'];
/** What the Ossifex's phases are called; the others only count */
const HIS_PHASES = ['', 'Ossuary', 'Shadow', 'Eclipse'];
const LOW = 'tbl-punched whitespace-nowrap flex items-center gap-[7px] font-bold uppercase leading-none text-[17px] tracking-[0.07em] [--punch-low:#a98a5c]';

interface Props {
  name: string;
  stage: number;
  depth: number;
  boss: { phase: number; phases: 2 | 3; breaking: number | null } | null;
}

const plate = placeOf('title');

/** An iron plate at the table's far corner: the place and how deep it lies, or a boss's name with a seal for each phase */
export const TableTitle: React.FC<Props> = ({ name, stage, depth, boss }) => (
  <div className="absolute pointer-events-none select-none font-['Cinzel',_serif]" style={{ left: plate.x, top: plate.y, width: plate.w, height: plate.h }}>
    <img src={duelArt('plate_title')} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" />
    <div className="absolute inset-x-0 top-[19px] h-[66px] flex flex-col items-center justify-center gap-[8px]">
      <h2 className="tbl-punched whitespace-nowrap font-bold uppercase leading-none" style={name.length > 16 ? { fontSize: name.length > 21 ? 15 : 19.5, letterSpacing: '0.02em' } : { fontSize: 22.5, letterSpacing: '0.05em' }}>{name}</h2>
      {boss ? (
        <div className={LOW}>
          {Array.from({ length: boss.phases }, (_, i) => i + 1).map((n) => (
            <React.Fragment key={n}>
              {n === 2 && boss.phases === 2 && <span>Phase {ROMAN[boss.phase]} of II</span>}
              <PhaseSeal state={n < boss.phase ? 'broken' : n === boss.phase ? 'now' : 'ahead'} isBreaking={boss.breaking === n} />
            </React.Fragment>
          ))}
          {boss.phases === 3 && <span>{ROMAN[boss.phase]} &middot; {HIS_PHASES[boss.phase]}</span>}
        </div>
      ) : (
        <div className={LOW}>Stage {stage} <span className="text-[#a63a30]">&diams;</span> Depth {depth}</div>
      )}
    </div>
  </div>
);
