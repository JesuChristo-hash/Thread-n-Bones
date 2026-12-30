import React from 'react';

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
const LOW = 'absolute -translate-x-1/2 whitespace-nowrap flex items-center gap-2 font-bold uppercase text-[11.5px] tracking-[0.2em] text-[#d9c39a] [text-shadow:0_2px_3px_#000,0_0_5px_#000]';

interface Props {
  name: string;
  stage: number;
  depth: number;
  boss: { phase: number; phases: 2 | 3; breaking: number | null } | null;
}

/** The place's name above the table's far edge; in a boss's duel his name on the table, with a seal for each phase */
export const TableTitle: React.FC<Props> = ({ name, stage, depth, boss }) => (
  <div className="absolute inset-0 pointer-events-none select-none font-['Cinzel',_serif]">
    <h2
      className="absolute -translate-x-1/2 text-center font-black uppercase text-[18px] leading-[1.6] tracking-[0.25em] text-[#d6ba94] [text-shadow:0_2px_6px_#000,0_0_8px_#000]"
      style={boss ? { left: 292, top: 207, whiteSpace: 'nowrap', fontSize: 17 } : { left: 300, bottom: 720 - 170, width: 196 }}
    >
      {name}
    </h2>
    {boss ? (
      <div className={LOW} style={{ left: 292, top: 237 }}>
        {Array.from({ length: boss.phases }, (_, i) => i + 1).map((n) => (
          <React.Fragment key={n}>
            {n === 2 && boss.phases === 2 && <span>Phase {ROMAN[boss.phase]} of II</span>}
            <PhaseSeal state={n < boss.phase ? 'broken' : n === boss.phase ? 'now' : 'ahead'} isBreaking={boss.breaking === n} />
          </React.Fragment>
        ))}
        {boss.phases === 3 && <span className="text-[10.5px]">{ROMAN[boss.phase]} &middot; {HIS_PHASES[boss.phase]}</span>}
      </div>
    ) : (
      <div className={LOW} style={{ left: 300, top: 176 }}>
        Stage {stage} <span className="text-[#a63a30]">&diams;</span> Depth {depth}
      </div>
    )}
  </div>
);
