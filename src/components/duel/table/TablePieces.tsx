import React, { useEffect, useRef, useState } from 'react';
import type { RitualCardDeckProps } from '../../BattleFlankUI';
import { duelArt } from './TableBackdrop';
import { PILE_AT, PILE_CARDS, PILE_SIZE, pileLift, placeOf, sizeAt } from './tableGeometry';

const FULL = 'absolute inset-0 w-full h-full max-w-none pointer-events-none select-none';
const plate = placeOf('button');
const tray = placeOf('bones');
const pile = placeOf('deck');
/** A plate's own iron inside its picture */
const PLATE = { w: 164, h: 30 };

/** A small iron plate with a word punched in it */
export const TableButton: React.FC<{ label: string; onClick: () => void; title?: string }> = ({ label, onClick, title }) => (
  <button type="button" onClick={onClick} title={title} className="tbl-plate relative block border-0 bg-transparent p-0 outline-none cursor-pointer" style={{ width: PLATE.w, height: PLATE.h }}>
    <img src={duelArt('plate_button')} alt="" draggable={false} className="absolute max-w-none pointer-events-none" style={{ left: (PLATE.w - plate.w) / 2, top: (PLATE.h - plate.h) / 2, width: plate.w, height: plate.h }} />
    <span className="tbl-punched relative font-['Cinzel',_serif] text-[15px] font-black uppercase leading-none tracking-[0.08em]">{label}</span>
  </button>
);

/** The bones in hand: a wooden dish of them, and their number in the hollow beside it */
export const TableBones: React.FC<{ bones: number; isShaking: boolean }> = ({ bones, isShaking }) => {
  const before = useRef(bones);
  const [change, setChange] = useState(0);
  useEffect(() => {
    const by = bones - before.current;
    before.current = bones;
    if (!by) return;
    setChange(by);
    const timer = window.setTimeout(() => setChange(0), 950);
    return () => window.clearTimeout(timer);
  }, [bones]);
  return (
    <div className="tbl-bones relative" data-change={change > 0 ? 'gain' : change < 0 ? 'spend' : undefined} title={`Bones: ${bones}`} style={{ width: tray.w, height: tray.h }}>
      <img src={duelArt('bones')} alt="" draggable={false} className={`${FULL} ${isShaking || change ? 'animate-bone-shake' : ''}`} />
      <span className="absolute flex items-center justify-center font-['Cinzel',_serif] text-[23px] font-black leading-none text-[#f0dfbd] [text-shadow:0_2px_2px_#000,0_0_4px_#000]" style={{ left: 61, top: 24, width: 68, height: 30 }}>{bones}</span>
      {change !== 0 && <span className="tbl-gain absolute left-full top-[26px] whitespace-nowrap font-['Cinzel',_serif] text-[14px] font-black [text-shadow:0_1px_3px_#000,0_0_5px_#000]" style={{ color: change > 0 ? '#ecd6a4' : '#d9695a' }}>{change > 0 ? `+${change}` : change}</span>}
    </div>
  );
};

/** A pile lying on the slab, as thick as it has cards. The states are the old deck's (`RitualCardDeck`), so is `data-draw-pile`. */
export const TablePile: React.FC<RitualCardDeckProps> = ({ glyphAlt, alt, disabled, isDrawReady, onClick, title, cardCount, isSealed = false, isBloodExhausted = false }) => {
  const level = cardCount <= 1 ? 0 : cardCount <= 4 ? 1 : cardCount <= 9 ? 2 : 3;
  const cards = PILE_CARDS[level];
  const k = sizeAt(PILE_AT[1]);
  const w = PILE_SIZE[0] * k;
  const h = PILE_SIZE[1] * k * 0.87;
  const isReady = isDrawReady && !disabled;
  return (
    <div data-draw-pile={glyphAlt} className="tbl-pile relative" data-ready={isReady || undefined} data-debt={isBloodExhausted || undefined} style={{ width: w, height: h }}>
      <div className="tbl-pile-lift absolute inset-0">
        <img
          src={duelArt(`deck_${glyphAlt === 'S' ? 's' : 'c'}_${cards}`)}
          alt={alt}
          draggable={false}
          className="absolute max-w-none pointer-events-none select-none"
          style={{ left: pile.x - PILE_AT[0] + w / 2, top: pile.y - PILE_AT[1] + h / 2, width: pile.w, height: pile.h }}
        />
        {isSealed && (
          <svg viewBox="0 0 88 118" preserveAspectRatio="none" className="absolute left-0 w-full h-full pointer-events-none" style={{ top: -pileLift(cards) }} aria-hidden="true">
            {['M2 14L86 104', 'M86 14L2 104'].map((d) => <g key={d} fill="none"><path d={d} stroke="#0c0202" strokeWidth="6.5" /><path d={d} stroke="#4f0d0c" strokeWidth="4" /><path d={d} stroke="#8c2a22" strokeWidth="1.4" strokeDasharray="4 3" /></g>)}
          </svg>
        )}
        <button type="button" disabled={disabled} onClick={onClick} title={title} aria-label={alt} className="absolute left-0 w-full border-0 bg-transparent p-0 outline-none" style={{ top: -pileLift(cards), height: h + pileLift(cards), cursor: isReady ? 'pointer' : 'not-allowed' }} />
      </div>
      {isBloodExhausted && !isSealed && <span className="pointer-events-none absolute left-1/2 top-full mt-[2px] -translate-x-1/2 whitespace-nowrap font-mono text-[12px] font-black uppercase tracking-[0.1em] text-[#f0a594] [text-shadow:0_1px_2px_#000,0_0_6px_#000]">-1 Blood</span>}
    </div>
  );
};
