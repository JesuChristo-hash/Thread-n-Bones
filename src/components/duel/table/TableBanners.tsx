import React from 'react';
import { ClothBanner, toRoman } from '../../DuelTelemetryBanner';

/** Where the middle of each banner hangs, and how far down its rod is */
const HANGS = { left: 96, right: 1184 };
const ROD_Y = 46;
/** Both cloths are cut alike */
export const CLOTH = { width: 'w-[118px]', high: 296 };
/** From the middle of a rod to the thread at each end, and how far apart the two are at the top, out of sight */
const THREADS = [58, 40];

/**
 * A banner on two threads that come down from above the stage: it swings from up there, in the act's own wind.
 * Stand-in threads, as in `TableHands`: the real ones are to come from the title's rig.
 */
export const HangingBanner: React.FC<{ side: 'left' | 'right'; act: number; children: React.ReactNode }> = ({ side, act, children }) => {
  const [low, high] = THREADS;
  return (
    <div className="tbl-hang absolute hover:z-[80]" data-side={side} data-wind={act} style={{ left: HANGS[side], top: 0, width: 0, transformOrigin: '0 -40px' }}>
      <svg aria-hidden="true" className="pointer-events-none absolute overflow-visible" style={{ left: 0, top: 0 }} width="1" height="1">
        {[-1, 1].map((end) => {
          const d = `M${end * high} -44 L${end * low} ${ROD_Y + 7}`;
          return (
            <g key={end}>
              <path d={d} stroke="#140304" strokeWidth="3.4" /><path d={d} stroke="#7d1512" strokeWidth="1.8" />
              <rect x={end * low - 3.4} y={ROD_Y + 1} width="6.8" height="14" rx="2.4" fill="#5e100e" stroke="#140304" strokeWidth="1.2" />
              <path d={`M${end * low - 3} ${ROD_Y + 5}l6 2M${end * low - 3} ${ROD_Y + 9}l6 2`} stroke="#b0402f" strokeWidth="1" />
            </g>
          );
        })}
      </svg>
      <div className="absolute" style={{ left: 0, top: ROD_Y, transform: 'translateX(-50%)' }}>{children}</div>
    </div>
  );
};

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

const GOLD = "text-transparent bg-clip-text bg-gradient-to-b from-[#fff2d6] via-[#ecd09a] to-[#b98d4d] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]";
const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="text-[12.5px] font-bold uppercase leading-none tracking-[0.08em] pl-[0.08em] text-[#e6cca8]">{children}</span>
);
const Count: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className={`mt-1.5 text-[26px] font-black leading-none ${GOLD}`}>{children}</span>;

interface Props {
  act: number;
  name: string;
  stage: number;
  depth: number;
  turn: number;
  isAlarmed: boolean;
  boss: { phase: number; phases: 2 | 3; breaking: number | null } | null;
}

/** The place and how deep it lies, or a boss's name with a seal for each phase, and the turn: one word to a line, so none runs off the cloth */
export const PlaceBanner: React.FC<Props> = ({ act, name, stage, depth, turn, isAlarmed, boss }) => {
  // Small words share a line with the one after them
  const lines = name.split(' ').reduce<string[]>((all, word) => {
    const last = all[all.length - 1];
    if (last && last.length + word.length < 7) all[all.length - 1] = `${last} ${word}`;
    else all.push(word);
    return all;
  }, []);
  return (
    <ClothBanner stage={act} isAlarmed={isAlarmed} width={CLOTH.width} high={CLOTH.high}>
      <div className="relative z-10 w-[108px] flex flex-col items-center font-['Cinzel',_serif]">
        <h2 className="w-full flex flex-col items-center gap-[5px] pb-3 border-b border-[#8f3027]/80 font-black uppercase">
          {lines.map((line, i) => <span key={i} className={`whitespace-nowrap leading-none tracking-[0.03em] ${GOLD}`} style={{ fontSize: Math.min(20, 142 / line.length) }}>{line}</span>)}
        </h2>
        {boss ? (
          <div className="flex flex-col items-center pt-3 pb-2">
            <Label>Phase</Label>
            <Count>{ROMAN[boss.phase]}</Count>
            <div className="mt-2.5 flex gap-[7px]">
              {Array.from({ length: boss.phases }, (_, i) => i + 1).map((n) => (
                <PhaseSeal key={n} state={n < boss.phase ? 'broken' : n === boss.phase ? 'now' : 'ahead'} isBreaking={boss.breaking === n} />
              ))}
            </div>
            {boss.phases === 3 && <span className="mt-2.5 text-[13px] font-bold uppercase leading-none tracking-[0.06em] text-[#e6cca8]">{HIS_PHASES[boss.phase]}</span>}
          </div>
        ) : (
          <div className="flex pt-3 pb-2 gap-[14px]">
            <div className="flex flex-col items-center"><Label>Stage</Label><Count>{stage}</Count></div>
            <div className="flex flex-col items-center"><Label>Depth</Label><Count>{depth}</Count></div>
          </div>
        )}
        <div className="w-full flex flex-col items-center pt-3 border-t border-[#8f3027]/80" title={`Turn ${turn}`}><Label>Turn</Label><Count>{toRoman(turn)}</Count></div>
      </div>
    </ClothBanner>
  );
};
