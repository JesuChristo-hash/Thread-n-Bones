import React, { useEffect, useRef, useState } from 'react';
import { usePointerGaze } from '../../../hooks/usePointerGaze';
import { duelArt } from './TableBackdrop';
import { placeOf, PLINTH, project, SQUASH } from './tableGeometry';

const place = placeOf('plinth');
const word = placeOf('commit');
const FULL = 'absolute inset-0 w-full h-full max-w-none';
const top = project(PLINTH.x, PLINTH.y, 16);
const DISH = { w: PLINTH.r * 2 * top.k, h: PLINTH.r * 2 * top.k * SQUASH };
const eye = project(PLINTH.x, PLINTH.y, PLINTH.eyeZ);
/** How far the pressed dish has gone down the screen */
const SUNK = project(PLINTH.x, PLINTH.y, PLINTH.eyeZ - PLINTH.sink).y - eye.y;
/** The ball behind the lids: larger than their gap, so its rim is never seen */
const BALL = 76;

interface Props {
  isPricked: boolean;
  isOurs: boolean;
  onPrick: () => void;
}

/** The lids close for a moment now and then, for as long as the eye has nothing better to do */
const useBlink = (isAwake: boolean) => {
  const [lids, setLids] = useState<'' | 'half' | 'shut'>('');
  useEffect(() => {
    if (!isAwake || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(() => {
        const frames = ['half', 'shut', 'half', ''] as const;
        const next = (i: number) => {
          setLids(frames[i]);
          if (i < frames.length - 1) timer = window.setTimeout(() => next(i + 1), i === 1 ? 90 : 55);
          else wait();
        };
        next(0);
      }, 3600 + Math.random() * 5200);
    };
    wait();
    return () => {
      window.clearTimeout(timer);
      setLids('');
    };
  }, [isAwake]);
  return lids;
};

/**
 * The dish the finger is pricked on. It smoulders under the pointer, sinks into its ring when pressed, and the blood runs
 * out from the eye through its cuts; it stays down and lit until the turn is done. The eye is a ball behind the opening.
 */
export const TablePlinth: React.FC<Props> = ({ isPricked, isOurs, onPrick }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const [isHeld, setIsHeld] = useState(false);
  const canPress = isOurs && !isPricked;
  const isDown = isPricked || (isHeld && canPress);
  const lids = useBlink(!isDown);
  usePointerGaze(ref, (x, y) => {
    if (ballRef.current) ballRef.current.style.transform = `translate(${(x * 10).toFixed(2)}px, ${(y * 5).toFixed(2)}px)`;
  });
  const state = isPricked ? 'lit' : isOurs ? 'ready' : 'off';
  const letGo = () => setIsHeld(false);
  return (
    <div className="tbl-plinth absolute inset-0 pointer-events-none" data-state={state} data-down={isDown || undefined}>
      <span aria-hidden="true" className="tbl-bloom absolute rounded-[50%]" style={{ left: top.x - DISH.w * 0.85, top: top.y - DISH.h * 0.85, width: DISH.w * 1.7, height: DISH.h * 1.7 }} />
      <div className="tbl-dish absolute" style={{ left: place.x, top: place.y, width: place.w, height: place.h }}>
        <div className="absolute overflow-hidden rounded-[50%] bg-[#0a0404]" style={{ left: eye.x - place.x - 31, top: eye.y - place.y - 18 + (isDown ? SUNK : 0), width: 62, height: 36 }}>
          <div ref={ballRef} className="absolute" style={{ left: 31 - BALL / 2, top: 18 - BALL / 2, width: BALL, height: BALL }}>
            <img src={duelArt('eye')} alt="" draggable={false} className={FULL} />
            <img src={duelArt('eye_hot')} alt="" draggable={false} className={`tbl-eye-hot ${FULL}`} />
          </div>
        </div>
        <img src={duelArt('plinth')} alt="" draggable={false} className={FULL} style={{ opacity: isDown || lids ? 0 : 1 }} />
        <img src={duelArt('plinth_half')} alt="" draggable={false} className={FULL} style={{ opacity: lids === 'half' && !isDown ? 1 : 0 }} />
        <img src={duelArt('plinth_shut')} alt="" draggable={false} className={FULL} style={{ opacity: lids === 'shut' && !isDown ? 1 : 0 }} />
        <img src={duelArt('plinth_down')} alt="" draggable={false} className={FULL} style={{ opacity: isDown ? 1 : 0 }} />
        <img src={duelArt('plinth_full')} alt="" draggable={false} className={`tbl-smoulder ${FULL}`} style={{ visibility: isDown || lids ? 'hidden' : undefined }} />
        <img src={duelArt('plinth_full')} alt="" draggable={false} className={`tbl-wake ${FULL}`} style={{ visibility: isDown || lids ? 'hidden' : undefined }} />
        <img src={duelArt('plinth_down_full')} alt="" draggable={false} className={`tbl-run ${FULL}`} style={{ visibility: isDown ? undefined : 'hidden' }} />
        <img src={duelArt('plinth_down_full')} alt="" draggable={false} className={`tbl-run tbl-blaze ${FULL}`} style={{ visibility: isDown ? undefined : 'hidden' }} />
      </div>
      <button
        ref={ref}
        type="button"
        data-duel-part="commit"
        data-part-below={74}
        onPointerDown={() => setIsHeld(true)}
        onPointerUp={letGo}
        onPointerLeave={letGo}
        onPointerCancel={letGo}
        onClick={onPrick}
        disabled={!canPress}
        aria-label="Commit"
        title={isOurs ? 'Prick your finger upon the iron dish to seal your assault' : 'Awaiting your turn...'}
        className="tbl-press absolute rounded-[50%] border-0 bg-transparent outline-none pointer-events-auto touch-manipulation"
        style={{ left: top.x - DISH.w / 2, top: top.y - DISH.h / 2, width: DISH.w, height: DISH.h }}
      />
      <div className="tbl-commit absolute" style={{ left: word.x, top: word.y, width: word.w, height: word.h }}>
        <img src={duelArt('commit')} alt="" draggable={false} className={FULL} style={{ opacity: isPricked ? 0 : 1 }} />
        <img src={duelArt('commit_full')} alt="" draggable={false} className={`tbl-smoulder ${FULL}`} style={{ visibility: isPricked ? 'hidden' : undefined }} />
        <img src={duelArt('committed')} alt="" draggable={false} className={FULL} style={{ opacity: isPricked ? 1 : 0 }} />
        <img src={duelArt('committed_full')} alt="" draggable={false} className={`tbl-run ${FULL}`} style={{ visibility: isPricked ? undefined : 'hidden' }} />
        <img src={duelArt('committed_full')} alt="" draggable={false} className={`tbl-run tbl-blaze ${FULL}`} style={{ visibility: isPricked ? undefined : 'hidden' }} />
      </div>
    </div>
  );
};
