import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BASE, getCardDisplayName, type CardDef } from '../data/gameData';

export interface EvolutionPair {
  from: CardDef;
  to: CardDef;
}

interface EvolutionRevealProps {
  pairs: EvolutionPair[];
  renderCard: (card: CardDef | null, options?: any) => React.ReactNode;
  triggerSfx: (type: any) => void;
  onDone: () => void;
}

/** old: the card as it was. back: turned face-down. new: turned up as what it became. */
type Beat = 'old' | 'back' | 'new';

const OLD_MS = 650;
const BACK_MS = 480;
const NEW_MS = 2100;

/**
 * The same flip a Fledgling makes on the table, held up large, for creatures that grow between duels
 * (the Red Bloodline). One tap or Space turns the card at once; another moves on.
 */
export default function EvolutionReveal({ pairs, renderCard, triggerSfx, onDone }: EvolutionRevealProps) {
  const [beat, setBeat] = useState<Beat>('old');
  const doneRef = useRef(false);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDone();
  }, [onDone]);

  const skip = useCallback(() => {
    if (beat === 'new') finish();
    else setBeat('new');
  }, [beat, finish]);

  const sfxRef = useRef(triggerSfx);
  sfxRef.current = triggerSfx;
  const finishRef = useRef(finish);
  finishRef.current = finish;

  useEffect(() => {
    if (beat === 'back') sfxRef.current('flip');
    if (beat === 'new') sfxRef.current('heavy_hit');
    const id = window.setTimeout(
      () => (beat === 'old' ? setBeat('back') : beat === 'back' ? setBeat('new') : finishRef.current()),
      beat === 'old' ? OLD_MS : beat === 'back' ? BACK_MS : NEW_MS
    );
    return () => window.clearTimeout(id);
  }, [beat]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) skip();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [skip]);

  const scale = pairs.length === 1 ? 2 : pairs.length === 2 ? 1.8 : 1.4;

  return (
    <div
      role="dialog"
      aria-label="A creature evolves"
      onClick={skip}
      className="absolute inset-x-0 top-0 -bottom-12 pb-12 z-[180] flex items-center justify-center gap-14 cursor-pointer select-none evo-veil"
    >
      {pairs.map(({ from, to }) => (
        <div key={to.id} className="flex flex-col items-center">
          <div
            className="relative flex items-center justify-center"
            style={{ width: 112 * scale, height: 160 * scale }}
          >
            {beat === 'new' && (
              <>
                <span aria-hidden="true" className="evo-burst pointer-events-none absolute left-1/2 top-1/2 w-[420px] h-[420px]" />
                <span aria-hidden="true" className="evo-ring pointer-events-none absolute left-1/2 top-1/2 w-[260px] h-[260px] rounded-full border-2 border-[#f3cf7a]" />
              </>
            )}
            <div style={{ transform: `scale(${scale})` }}>
              <div key={beat} className={beat === 'old' ? 'evo-lift' : beat === 'back' ? 'evo-back' : 'animate-flip-up'}>
                {beat === 'back' ? (
                  <div
                    className="w-[112px] h-[160px] bg-no-repeat"
                    style={{ backgroundImage: `url(${BASE}/assets/cardbases/cardbacks.png)`, backgroundSize: '100% 100%' }}
                  />
                ) : (
                  renderCard(beat === 'old' ? from : to, { isClickable: false, disableHoverScale: true, showCost: true })
                )}
              </div>
            </div>
          </div>
          <div
            className={`mt-6 h-8 font-['Cinzel',_serif] font-black text-2xl uppercase tracking-[0.2em] whitespace-nowrap transition-colors duration-300 ${
              beat === 'new' ? 'text-[#f3cf7a]' : 'text-[#cbb794]/80'
            }`}
            style={{ textShadow: '0 0 18px rgba(185,28,28,0.75), 0 2px 5px rgba(0,0,0,1)' }}
          >
            {beat === 'back' ? '' : getCardDisplayName((beat === 'old' ? from : to).name)}
          </div>
        </div>
      ))}
    </div>
  );
}
