import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { SoundEffectType } from '../../audio/ChiptuneAudio';
import { BASE, getSigilDisplayName } from '../../data/gameData';
import CrestSocket, { CREST_LAYOUT } from '../CrestSocket';
import { buildArrival, playArrival, prefersReducedMotion } from '../event/arrivalPlayer';
import { BLOOD_MOON_ARRIVAL, COUNT } from './bloodMoonArrival';

const picture = (name: string) => `${BASE}/assets/cardbases/${name}.webp`;
export const getBloodMoonUrls = (): string[] => ['blood_moon', 'blood_moon_disc', 'blood_moon_shadow'].map(picture);

/** The square round the moon in the card's painting (2000x1329), as scripts/build-blood-moon.mjs cuts it */
const MOON: React.CSSProperties = {
  left: `${(455 / 2000) * 100}%`, top: `${(255 / 1329) * 100}%`, width: `${(594 / 2000) * 100}%`, height: `${(594 / 1329) * 100}%`,
};
const DISC = `url(${picture('blood_moon_disc')})`;
/** Strips of the moon that slip aside for a moment, as its picture is already broken: from the top and from the bottom, % */
const SLIPS = [[14, 78], [33, 60], [47, 49], [71, 20]];
/** Dust along the lower edge: how far from the middle, -1 to 1, and how wide */
const PUFFS = [[-0.98, 88], [-0.72, 70], [-0.44, 92], [-0.16, 64], [0.14, 76], [0.4, 90], [0.7, 68], [0.97, 86]];

interface Props {
  attack: number;
  health: number;
  maxHealth: number;
  crests: string[];
  /** What the fight is doing to the card, as a class */
  className: string;
  isLeaving: boolean;
  isHpFlashing: boolean;
  /** It is only now called down */
  isArriving: boolean;
  /** Something still covers the table: it waits, unseen */
  isCovered: boolean;
  lite: boolean;
  triggerSfx: (type: SoundEffectType) => void;
  onCrest: (crest: string) => void;
  children?: React.ReactNode;
}

/**
 * The Ossifex's last card. The painting is never touched: over its moon lies the same moon cut out, which flickers, and a
 * shadow that covers more of it as its health falls, until it is wholly eclipsed. It comes down once nothing covers the
 * table (bloodMoonArrival.ts); as with the other bosses, the first press or key only skips to the end of that.
 */
export const BloodMoon: React.FC<Props> = ({
  attack, health, maxHealth, crests, className, isLeaving, isHpFlashing, isArriving, isCovered, lite, triggerSfx, onCrest, children,
}) => {
  const slotRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Element | null>(null);
  const [state, setState] = useState<'waiting' | 'falling' | 'standing'>(isArriving ? 'waiting' : 'standing');
  const [counted, setCounted] = useState<number | null>(null);
  const [plain] = useState(() => lite || prefersReducedMotion());
  const sfxRef = useRef(triggerSfx);
  sfxRef.current = triggerSfx;

  useLayoutEffect(() => { setStage(slotRef.current?.closest('[data-duel-stage]') ?? null); }, []);
  // The fight may put the card down a moment before it says that it falls
  const wasCalledRef = useRef(isArriving);
  if (isArriving && !wasCalledRef.current) { wasCalledRef.current = true; setState('waiting'); }
  if (!isArriving && wasCalledRef.current && state === 'standing') wasCalledRef.current = false;
  if (state === 'waiting' && !isCovered && stage) setState('falling');

  useLayoutEffect(() => {
    if (state !== 'falling' || !stage) return;
    const animations = buildArrival(stage as HTMLElement, BLOOD_MOON_ARRIVAL, plain);
    let count = 0;
    if (!plain) {
      setCounted(0);
      const from = performance.now() + COUNT.at;
      count = window.setInterval(() => setCounted(Math.max(0, Math.min(1, (performance.now() - from) / COUNT.ms))), 40);
    }
    const stop = playArrival(animations, BLOOD_MOON_ARRIVAL, plain, (sfx) => sfxRef.current(sfx), () => setState('standing'));
    return () => {
      stop();
      window.clearInterval(count);
      setCounted(null);
      animations.forEach((a) => a.cancel());
    };
  }, [state, stage, plain]);

  // Whatever the fight does to it, it does to a card that stands
  const struckRef = useRef(health);
  useEffect(() => {
    if (struckRef.current !== health) setState((now) => (now === 'falling' ? 'standing' : now));
    struckRef.current = health;
  }, [health]);

  const left = Math.max(0, Math.min(1, health / maxHealth));
  const falling = state === 'falling' && !plain;
  return (
    <div
      ref={slotRef}
      className="relative w-full max-w-[420px] sm:max-w-[500px] h-[300px] sm:h-[332px] my-1 select-none z-20"
      style={state === 'waiting' ? { visibility: 'hidden' } : undefined}
    >
      {falling && <div data-arrive="cast" className="absolute -inset-3 opacity-0 bg-[radial-gradient(ellipse_closest-side,rgba(0,0,0,0.95)_0%,rgba(0,0,0,0.8)_62%,transparent_100%)]" />}
      {falling && <div data-arrive="ring" className="absolute -inset-2 opacity-0 rounded-[10px] border-4 border-red-400 shadow-[0_0_26px_rgba(255,80,60,0.9)]" />}
      <div data-arrive="card" className="relative w-full h-full">
        <div
          className={`relative w-full h-full rounded-sm overflow-hidden shadow-[0_0_35px_rgba(185,28,28,0.35)] ${
            isLeaving ? 'transition-all duration-700 ease-in-out -translate-y-28 opacity-0 pointer-events-none' : className
          }`}
          style={{ background: `url(${picture('blood_moon')}) center / 100% 100%` }}
        >
          <div className="blood-moon-glow lite-still absolute pointer-events-none" style={MOON} />
          <div
            aria-hidden="true"
            className="absolute overflow-hidden pointer-events-none"
            style={{ ...MOON, maskImage: DISC, WebkitMaskImage: DISC, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }}
          >
            {!lite && SLIPS.map(([top, bottom], i) => (
              <div
                key={top}
                className="blood-moon-slip absolute inset-0"
                style={{ backgroundImage: DISC, backgroundSize: '100% 100%', clipPath: `inset(${top}% 0 ${bottom}% 0)`, animationDelay: `${i * 70}ms`, ['--slip' as string]: `${i % 2 ? -5 : 6}%` }}
              />
            ))}
            <div className="absolute inset-0 transition-transform duration-700 ease-out" style={{ transform: `translateX(${(left * 104).toFixed(1)}%)` }}>
              <div data-arrive="eclipse" className="absolute inset-0" style={{ background: `url(${picture('blood_moon_shadow')}) center / 100% 100%` }} />
            </div>
            {falling && <div data-arrive="flare" className="absolute inset-0 opacity-0 bg-[radial-gradient(circle,rgba(255,214,170,0.75)_0%,rgba(255,80,50,0.45)_55%,transparent_100%)]" />}
          </div>
          {children}

          <div className="absolute flex items-center justify-between z-20" style={{ left: '25.1%', width: '49.2%', top: '81%', transform: 'translateY(-50%)' }}>
            {crests.map((crest) => (
              <div key={crest} data-arrive="crest" className="w-1/5">
                <div onClick={() => onCrest(crest)} className="flex items-center justify-center cursor-pointer transition-transform hover:scale-125 active:scale-95">
                  <CrestSocket
                    sigil={crest}
                    base={BASE}
                    label={getSigilDisplayName(crest)}
                    width={CREST_LAYOUT[2].width}
                    className="w-[90%] aspect-square shadow-[0_2px_3px_rgba(0,0,0,0.75)]"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="absolute pointer-events-none z-20 flex items-center justify-center w-16 h-16 -translate-x-1/2 -translate-y-1/2" style={{ left: '17.6%', top: '81.2%' }}>
            <span data-arrive="attack" className="block font-['Cinzel',_serif] font-black text-3xl text-[#ebd9bf] leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
              {attack}
            </span>
          </div>
          <div className="absolute pointer-events-none z-20 flex items-center justify-center w-16 h-16 -translate-x-1/2 -translate-y-1/2" style={{ left: '81.8%', top: '81.2%' }}>
            <span
              data-arrive="health"
              className={`block font-['Cinzel',_serif] font-black text-3xl leading-none transition-colors duration-150 ${
                isHpFlashing ? 'text-white drop-shadow-[0_0_12px_rgba(255,255,255,1)]' : 'text-[#f3d9c4] drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]'
              }`}
            >
              {counted === null ? health : Math.round(health * counted)}
            </span>
          </div>
        </div>
      </div>
      {falling && PUFFS.map(([side, width]) => (
        <div
          key={side}
          data-arrive="puff"
          data-side={side}
          className="absolute -bottom-6 h-14 opacity-0 rounded-full pointer-events-none bg-[radial-gradient(ellipse_closest-side,rgba(226,178,150,0.9)_0%,rgba(168,104,86,0.5)_50%,transparent_100%)]"
          style={{ width, left: `calc(${50 + side * 49}% - ${width / 2}px)` }}
        />
      ))}
      {falling && stage && createPortal(
        <div data-arrive="dark" className="absolute inset-0 z-[55] opacity-0 pointer-events-none bg-[radial-gradient(ellipse_46%_52%_at_50%_30%,rgba(8,3,4,0.5)_0%,rgba(8,3,4,0.78)_55%,rgba(5,2,3,0.98)_100%)]" />,
        stage
      )}
    </div>
  );
};
