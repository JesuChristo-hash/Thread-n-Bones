import React, { useId, useRef } from 'react';
import { usePointerGaze } from '../../../hooks/usePointerGaze';
import { duelArt } from './TableBackdrop';
import { placeOf, PLINTH, project, SQUASH } from './tableGeometry';

const place = placeOf('plinth');
const top = project(PLINTH.x, PLINTH.y, 16);
const DISH = { w: PLINTH.r * 2 * top.k, h: PLINTH.r * 2 * top.k * SQUASH };
const eye = project(PLINTH.x, PLINTH.y, PLINTH.eyeZ);
// The lids: where two circles overlap, 40 wide and 18 high on the dish (the shader's `ves`)
const LIDS = 'M-18.4 0 A26 26 0 0 1 18.4 0 A26 26 0 0 1 -18.4 0 Z';

interface Props {
  isPricked: boolean;
  isOurs: boolean;
  onPrick: () => void;
}

/** The dish the finger is pricked on. It lights under the pointer, stays lit once pressed, and its eye follows you. */
export const TablePlinth: React.FC<Props> = ({ isPricked, isOurs, onPrick }) => {
  const id = useId().replace(/:/g, '');
  const ref = useRef<HTMLButtonElement>(null);
  const irisRef = useRef<SVGGElement>(null);
  usePointerGaze(ref, (x, y) => irisRef.current?.setAttribute('transform', `translate(${(x * 8).toFixed(2)} ${(y * 2.6).toFixed(2)})`));
  const state = isPricked ? 'lit' : isOurs ? 'ready' : 'off';
  return (
    <div className="tbl-plinth absolute inset-0 pointer-events-none" data-state={state}>
      <div className="tbl-dish absolute" style={{ left: place.x, top: place.y, width: place.w, height: place.h }}>
        <img src={duelArt('plinth')} alt="" draggable={false} className="tbl-cold absolute inset-0 w-full h-full" />
        <img src={duelArt('plinth_full')} alt="" draggable={false} className="tbl-hot absolute inset-0 w-full h-full" />
        <svg viewBox="-20 -12 40 24" className="absolute" style={{ left: eye.x - place.x - 20, top: eye.y - place.y - 10.5, width: 40, height: 24 }}>
          <defs>
            <clipPath id={`lids-${id}`}><path d={LIDS} transform={`scale(1 ${SQUASH})`} /></clipPath>
            <radialGradient id={`amber-${id}`}><stop offset="0" stopColor="#e9b04a" /><stop offset=".6" stopColor="#8f5716" /><stop offset="1" stopColor="#2a1504" /></radialGradient>
            <radialGradient id={`crimson-${id}`}><stop offset="0" stopColor="#ff8a74" /><stop offset=".5" stopColor="#c81c18" /><stop offset="1" stopColor="#3a0505" /></radialGradient>
          </defs>
          <g clipPath={`url(#lids-${id})`}>
            <g ref={irisRef}>
              <ellipse rx="7.6" ry={7.6 * SQUASH} fill={`url(#amber-${id})`} stroke="#120805" strokeWidth="1" />
              <ellipse className="tbl-hot" rx="7.9" ry={7.9 * SQUASH} fill={`url(#crimson-${id})`} stroke="#120305" strokeWidth="1" />
              <ellipse rx="1.9" ry="5.2" fill="#050203" />
              <circle cx="-2.6" cy="-2.2" r="1" fill="#fff4e0" opacity=".85" />
            </g>
            <path d="M-20 -12 H20 V-4 Q0 -11 -20 -4 Z" fill="#050202" opacity=".6" />
          </g>
        </svg>
      </div>
      <button
        ref={ref}
        type="button"
        data-duel-part="commit"
        data-part-below={62}
        onClick={onPrick}
        disabled={!isOurs || isPricked}
        aria-label="Commit"
        title={isOurs ? 'Prick your finger upon the iron dish to seal your assault' : 'Awaiting your turn...'}
        className="tbl-press absolute rounded-[50%] border-0 bg-transparent outline-none pointer-events-auto"
        style={{ left: top.x - DISH.w / 2, top: top.y - DISH.h / 2, width: DISH.w, height: DISH.h }}
      />
      <div className="tbl-commit absolute" style={{ left: 177, top: 504, width: 178, height: 46 }}>
        <img src={duelArt('commit')} alt="" draggable={false} className="absolute inset-0 w-full h-full object-contain" />
        <span className="tbl-hot" style={{ maskImage: `url(${duelArt('commit')})`, WebkitMaskImage: `url(${duelArt('commit')})` }} />
      </div>
    </div>
  );
};
