import React from 'react';

const BASE = import.meta.env.BASE_URL || './';
const UNSEEN = 'pointer-events-none absolute opacity-0';

/** The same picture, glowing: laid over the prop and uncovered from its foot up, so its painted runes seem to heat */
export const PropHeat: React.FC<{ src: string }> = ({ src }) => (
  <img
    data-arrive="heat"
    src={`${BASE}${src}`}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`${UNSEEN} inset-0 z-[15] w-full h-full object-contain`}
    style={{ filter: 'brightness(1.75) saturate(1.7) contrast(1.05)' }}
  />
);

export const BasinScenery: React.FC = () => (
  <>
    <span
      data-arrive="bubble"
      aria-hidden="true"
      className={`${UNSEEN} left-[54%] top-[3.4%] z-[36] w-5 h-4 rounded-[50%] border border-[#ff9b8a]/80`}
      style={{ background: 'radial-gradient(circle at 36% 30%, #ff8d7c 0%, #c11d1d 42%, #6e0b0c 100%)' }}
    />
    <svg data-arrive="spray" aria-hidden="true" viewBox="-20 -16 40 24" className={`${UNSEEN} left-[50.5%] top-[0.6%] z-[36] w-11 h-7`}>
      {[[-13, -4, 2.1], [-7, -11, 1.6], [0, -13, 2.3], [7, -10, 1.5], [13, -3, 2]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#d3261f" />
      ))}
    </svg>
  </>
);

/** Over the table's painted circle and the four candles at its corners */
export const AltarScenery: React.FC = () => (
  <>
    <span
      data-arrive="ring"
      aria-hidden="true"
      className={`${UNSEEN} left-[23%] top-[1%] w-[53%] h-[15%] rounded-[50%] border-2 border-[#ffb49a]`}
      style={{ boxShadow: '0 0 22px 5px rgba(255, 60, 30, 0.85), inset 0 0 16px 4px rgba(255, 70, 40, 0.7)' }}
    />
    {[[4.7, 3], [7.3, -4], [89.3, -4], [95.5, 3]].map(([left, top]) => (
      <span
        key={left}
        data-arrive="spark"
        aria-hidden="true"
        className={`${UNSEEN} w-9 h-9 -ml-[18px] -mt-[18px] rounded-full`}
        style={{ left: `${left}%`, top: `${top}%`, background: 'radial-gradient(circle, rgba(255,240,190,0.95) 0%, rgba(255,160,60,0.6) 28%, transparent 68%)' }}
      />
    ))}
  </>
);

/** The altar in five courses, laid from the ground up; cut where its own mouldings are */
const COURSES: Array<{ side: 'l' | 'r'; top: number; bottom: number }> = [
  { side: 'l', top: 79, bottom: 100 },
  { side: 'r', top: 57, bottom: 79 },
  { side: 'l', top: 37, bottom: 57 },
  { side: 'r', top: 19, bottom: 37 },
  { side: 'l', top: 0, bottom: 19 },
];
export const BoneAltarScenery: React.FC = () => (
  <>
    {COURSES.map(({ side, top, bottom }) => (
      <img
        key={top}
        data-arrive={`slice-${side}`}
        src={`${BASE}assets/props/bonelordaltar.png`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 w-full h-full object-contain"
        style={{ clipPath: `inset(${top}% -30% ${100 - bottom}% -30%)` }}
      />
    ))}
    <PropHeat src="assets/props/bonelordaltar.png" />
    <span data-arrive="gaze" aria-hidden="true" className={`${UNSEEN} left-[43.5%] top-[46.2%] z-[16] w-[13%] flex justify-between`}>
      {[0, 1].map((i) => (
        <i key={i} className="block w-2 h-1.5 rounded-[50%] bg-[#ffd9b0]" style={{ boxShadow: '0 0 9px 3px rgba(255, 50, 20, 0.95)' }} />
      ))}
    </span>
  </>
);

export const AnvilScenery: React.FC = () => (
  <>
    <PropHeat src="assets/props/anvil.png" />
    <svg data-arrive="dust" aria-hidden="true" viewBox="0 0 400 70" className={`${UNSEEN} left-[-14%] bottom-[-3%] z-20 w-[128%]`}>
      {[[60, 44, 44, 15], [118, 52, 40, 12], [28, 56, 28, 9], [342, 44, 44, 15], [284, 52, 40, 12], [374, 56, 28, 9], [200, 58, 70, 9]].map(([cx, cy, rx, ry]) => (
        <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill="#8d8074" opacity="0.34" />
      ))}
    </svg>
  </>
);

/** From the loom's beams to its middle, in the loom's own proportions (555x403) */
const THREADS: Array<[number, number, number, number]> = [
  [106, 72, 277, 136], [449, 318, 278, 256], [98, 198, 277, 196], [457, 198, 278, 196], [106, 318, 277, 256], [449, 72, 278, 136],
];
export const LoomScenery: React.FC = () => (
  <>
    {THREADS.map(([x1, y1, x2, y2]) => {
      const length = Math.hypot(x2 - x1, y2 - y1);
      return (
        <span
          key={`${x1}-${y1}`}
          aria-hidden="true"
          className="pointer-events-none absolute z-[6] h-0"
          style={{
            left: `${(x1 / 555) * 100}%`,
            top: `${(y1 / 403) * 100}%`,
            width: `${(length / 555) * 100}%`,
            transformOrigin: '0 0',
            transform: `rotate(${Math.atan2(y2 - y1, x2 - x1)}rad)`,
          }}
        >
          <i data-arrive="thread" className="block h-[2.5px] -mt-px opacity-0 bg-[#c9302a] shadow-[0_0_0_1px_rgba(20,4,4,0.75),0_0_7px_rgba(220,50,40,0.7)]" />
        </span>
      );
    })}
    <svg data-arrive="needle" aria-hidden="true" viewBox="0 0 90 10" className={`${UNSEEN} left-1/2 top-[45%] z-20 w-[90px] -ml-[45px]`}>
      <path d="M90 5 L70 2.6 L10 1.6 Q2 1.6 2 5 Q2 8.4 10 8.4 L70 7.4 Z" fill="#dccdae" stroke="#1a100b" strokeWidth="1.2" />
      <ellipse cx="11" cy="5" rx="5" ry="1.5" fill="#1a100b" />
    </svg>
  </>
);

/** The bench cloth, still rolled, going down ahead of what it uncovers */
export const ClothRoll: React.FC = () => (
  <div
    data-arrive="roll"
    aria-hidden="true"
    className={`${UNSEEN} left-[-8px] right-[-8px] top-0 z-40 h-[22px] -mt-[11px] rounded-[11px]`}
    style={{
      backgroundImage: `linear-gradient(180deg, rgba(255,205,160,0.28) 0%, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.78) 100%), url("${BASE}assets/text/cloth.jpg")`,
      backgroundSize: 'cover, 120px 120px',
      backgroundBlendMode: 'normal, multiply',
      backgroundColor: '#6b1a1c',
      boxShadow: '0 8px 16px rgba(0,0,0,0.85)',
    }}
  />
);

export const PressScenery: React.FC = () => (
  <>
    <svg data-arrive="drop" aria-hidden="true" viewBox="0 0 16 24" className={`${UNSEEN} left-1/2 bottom-[41%] z-[24] w-4 -ml-2`}>
      <path d="M8 1 C10 9 14.5 12 14.5 16.6 A6.5 6.5 0 0 1 1.5 16.6 C1.5 12 6 9 8 1 Z" fill="#6b3a24" stroke="#1c0d08" strokeWidth="1.2" />
      <path d="M5 17 A3.4 3.4 0 0 0 7.4 20" fill="none" stroke="#e3b792" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
    <svg data-arrive="splat" aria-hidden="true" viewBox="-40 -20 80 30" className={`${UNSEEN} left-1/2 bottom-[39.5%] z-[24] w-20 -ml-10`}>
      <ellipse cx="0" cy="4" rx="22" ry="4.5" fill="#6b3a24" />
      {[[-30, -4, 2.6], [-17, -12, 2], [0, -15, 2.6], [16, -12, 1.8], [29, -5, 2.6]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#8f5334" />
      ))}
    </svg>
  </>
);

/** The peddler's cloth over his wares */
export const ShelfCover: React.FC = () => (
  <div
    data-arrive="cover"
    aria-hidden="true"
    className={`${UNSEEN} -inset-x-8 inset-y-1 z-20`}
    style={{
      backgroundImage: `repeating-linear-gradient(97deg, rgba(0,0,0,0.5) 0px, rgba(255,190,150,0.05) 34px, rgba(0,0,0,0.12) 60px, rgba(0,0,0,0.5) 92px), url("${BASE}assets/text/cloth.jpg")`,
      backgroundSize: 'auto, 170px 170px',
      backgroundBlendMode: 'normal, multiply',
      backgroundColor: '#5c1618',
      boxShadow: '0 14px 26px rgba(0,0,0,0.85)',
    }}
  />
);

/** What looks back from an unlit alcove */
export const WatchingEyes: React.FC<{ rare: boolean }> = ({ rare }) => (
  <svg data-arrive="eyes" aria-hidden="true" viewBox="0 0 60 16" className={`${UNSEEN} left-1/2 top-[44%] z-[15] w-24 -ml-12`}>
    {[14, 46].map((cx) => (
      <g key={cx}>
        <ellipse cx={cx} cy="8" rx="10" ry="6.5" fill={rare ? 'rgba(229,60,40,0.35)' : 'rgba(240,170,60,0.3)'} />
        <path d={`M ${cx - 7} 8 Q ${cx} 2 ${cx + 7} 8 Q ${cx} 13 ${cx - 7} 8 Z`} fill={rare ? '#ff7a55' : '#f6c765'} />
        <ellipse cx={cx} cy="7.8" rx="1.5" ry="4.2" fill="#120604" />
      </g>
    ))}
  </svg>
);

/** The room before any light has reached it */
export const RisingLight: React.FC = () => (
  <div
    data-arrive="gloom"
    aria-hidden="true"
    className={`${UNSEEN} inset-0 z-[5]`}
    style={{ background: 'radial-gradient(ellipse at 50% 46%, rgba(4,1,2,0.82) 0%, #040102 72%)' }}
  />
);

/**
 * The back of a card, lying over its face until it is turned up. Not wholly unseen at rest, unlike other scenery:
 * it has to show from the first moment, not from its own beat on.
 */
export const CardBack: React.FC<{ className?: string }> = ({ className = 'inset-0 w-full h-full' }) => (
  <img
    data-arrive="back"
    src={`${BASE}assets/cardbases/cardbacks.png`}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`pointer-events-none absolute z-30 max-w-none opacity-[0.001] ${className}`}
  />
);
