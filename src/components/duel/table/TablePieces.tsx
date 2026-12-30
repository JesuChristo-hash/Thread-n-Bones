import React, { useEffect, useRef, useState } from 'react';
import type { RitualCardDeckProps } from '../../BattleFlankUI';
import { duelArt } from './TableBackdrop';
import { fieldOf, ironOf, LEFT_LEAN, letterOver, PILE_AT, pileCards, PILE_SIZE, pileLift, placeOf, sizeAt } from './tableGeometry';

const FULL = 'absolute inset-0 w-full h-full max-w-none pointer-events-none select-none';
const tray = placeOf('bones');
const pile = placeOf('deck');
const PLATES = (['button', 'button_low'] as const).map((piece) => ({ art: duelArt(`plate_${piece}`), place: placeOf(piece), iron: ironOf(piece), field: fieldOf(piece) }));

/** A small iron plate with a word punched in it, on the first or the second place under the plinth */
export const TableButton: React.FC<{ n: 0 | 1; label: string; onClick: () => void }> = ({ n, label, onClick }) => {
  const { art, place, iron, field } = PLATES[n];
  return (
    <div className="tbl-plate !pointer-events-none absolute" style={{ left: place.x, top: place.y, width: place.w, height: place.h }}>
      <img src={art} alt="" draggable={false} className={FULL} />
      <span aria-hidden="true" className="tbl-punched absolute flex items-center justify-center whitespace-nowrap font-['Cinzel',_serif] text-[21px] font-bold uppercase leading-none tracking-[0.07em]" style={field}>{label}</span>
      <button type="button" onClick={onClick} aria-label={label} className="pointer-events-auto absolute border-0 bg-transparent p-0 outline-none cursor-pointer" style={iron} />
    </div>
  );
};

/** The Bone, as the parlor's coin has it (`BoneIcon`) */
const BONE = 'M6.4 14.1L14.1 6.4C13.6 4.5 14.6 2.8 16.4 2.6C17.8 2.5 18.8 3.4 18.9 4.6C20.3 4.7 21.4 5.7 21.4 7.2C21.3 9 19.6 10.2 17.6 9.9L9.9 17.6C10.4 19.5 9.4 21.2 7.6 21.4C6.2 21.5 5.2 20.6 5.1 19.4C3.7 19.3 2.6 18.3 2.6 16.8C2.7 15 4.4 13.8 6.4 14.1Z';

/** The bones in hand: their mark lying in a dark wooden dish, and the number in the field beside it */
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
      <svg viewBox="0 0 24 24" className="absolute overflow-visible" style={{ left: 24, top: 24.5, width: 32, height: 28, transform: `skewX(${-LEFT_LEAN}deg)` }} preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="tbl-bone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6e0" /><stop offset=".55" stopColor="#dccaa6" /><stop offset="1" stopColor="#93794f" /></linearGradient></defs>
        <path d={BONE} transform="translate(.7 1.3)" fill="#000" stroke="#000" strokeWidth="1.8" strokeLinejoin="round" />
        <path d={BONE} fill="url(#tbl-bone)" stroke="#2b1a0c" strokeWidth="1" strokeLinejoin="round" />
      </svg>
      <span className="absolute flex items-center justify-center font-['Cinzel',_serif] text-[24px] font-black leading-none tbl-punched" style={{ left: 65, top: 23, width: 66, height: 32, transform: `skewX(${-LEFT_LEAN}deg)` }}>{bones}</span>
      {change !== 0 && <span className="tbl-gain absolute left-full top-[26px] whitespace-nowrap font-['Cinzel',_serif] text-[14px] font-black [text-shadow:0_1px_3px_#000,0_0_5px_#000]" style={{ color: change > 0 ? '#ecd6a4' : '#d9695a' }}>{change > 0 ? `+${change}` : change}</span>}
    </div>
  );
};

/** A pile lying on the slab, as thick as it has cards. The states are the old deck's (`RitualCardDeck`), so is `data-draw-pile`. */
export const TablePile: React.FC<RitualCardDeckProps> = ({ glyphAlt, alt, disabled, isDrawReady, onClick, title, cardCount, isSealed = false, isBloodExhausted = false }) => {
  const cards = pileCards(cardCount);
  const k = sizeAt(PILE_AT[1]);
  const w = PILE_SIZE[0] * k;
  const h = PILE_SIZE[1] * k * 0.87;
  const isReady = isDrawReady && !disabled;
  return (
    <div data-draw-pile={glyphAlt} className="tbl-pile relative" data-ready={isReady || undefined} data-debt={isBloodExhausted || undefined} style={{ width: w, height: h }}>
      <span aria-hidden="true" className="tbl-pile-glow" style={{ top: -pileLift(cards) }} />
      <span aria-hidden="true" data-pile-top className="absolute left-0 w-full h-full" style={{ top: -pileLift(cards) }} />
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

/** `low`: by eye, how many pixels lower than the middle of the card each looks right */
const LETTERS = [{ pile: 'S', art: 'letter_s', w: 50, low: 3 }, { pile: 'C', art: 'letter_c', w: 43, low: 2 }] as const;
const LETTER_H = 68;
/** The bone letter of a pile, by itself above it, with its shadow on whatever lies under it. `HandFlight` keeps it over the card drawn from there. */
export const PileLetter: React.FC<{ n: 0 | 1; count: number }> = ({ n, count }) => {
  const { pile: name, art, w, low } = LETTERS[n];
  const lie = (up: number): React.CSSProperties => ({ width: w, height: LETTER_H, transformOrigin: '0 0', transform: letterOver(n, count, up, w, LETTER_H) });
  return (
    <div aria-hidden="true" data-pile-letter={name} className="tbl-letter pointer-events-none absolute inset-0 z-[12]">
      <img src={duelArt(art)} alt="" draggable={false} className="absolute left-0 top-0 max-w-none" style={{ ...lie(0), filter: 'brightness(0) blur(1.6px)', opacity: 0.6, translate: `4px ${4 + low}px` }} />
      <div className="tbl-letter-floats absolute inset-0" style={{ animationDelay: `${-1.7 * n}s` }}><img src={duelArt(art)} alt="" draggable={false} className="absolute left-0 top-0 max-w-none" style={{ ...lie(9), translate: `0 ${low}px` }} /></div>
    </div>
  );
};
