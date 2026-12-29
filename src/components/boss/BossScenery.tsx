import React from 'react';
import { BossFigure, BossNameLetters, OssifexFace, getBossFigureWidth, pictureUrl, type BossName } from './BossFigure';

/**
 * What each boss's entrance is made of, standing as it will rest once everything has arrived. What only passes through
 * is unseen at rest. `data-arrive` names the parts that bossEntrances.ts moves. Places are stage pixels (1280x720).
 */
const BASE = import.meta.env.BASE_URL || './';
const CENTRE = 640;

const ROOMS: Record<BossName, { picture: string; tint: string; light: string }> = {
  weaver: { picture: 'weaverboss', tint: '#3a2b45', light: 'rgba(150,120,170,0.34)' },
  zealot: { picture: 'zealotboss', tint: '#5a3310', light: 'rgba(214,140,44,0.3)' },
  begotten: { picture: 'begottenboss', tint: '#4a3018', light: 'rgba(196,142,84,0.26)' },
  ossifex: { picture: 'finalboss', tint: '#5c0d0d', light: 'rgba(170,20,20,0.4)' },
};

/** The boss's own arena, far off in the dark and in the boss's own colour */
const Room: React.FC<{ boss: BossName }> = ({ boss }) => {
  const { picture, tint, light } = ROOMS[boss];
  return (
    <div data-arrive="room" className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: tint,
          backgroundImage: `linear-gradient(rgba(6,4,4,0.5), rgba(6,4,4,0.5)), url("${BASE}assets/backgrounds/${picture}.jpg")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundBlendMode: 'normal, luminosity',
          opacity: 0.62,
        }}
      />
      <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 46% 62% at 50% 40%, ${light}, transparent 100%)` }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 62% 74% at 50% 42%, transparent 30%, rgba(5,3,3,0.94) 100%)' }} />
    </div>
  );
};

/** Threads shot across the dark: from, to */
const STRANDS: Array<[number, number, number, number]> = [
  [-10, 60, 1290, 250], [1290, 20, -10, 330], [-10, 470, 1290, 130], [180, -10, 1000, 730], [1120, -10, 240, 730],
  [-10, 210, 760, -10], [1290, 420, 520, -10], [1290, 560, -10, 150], [-10, 640, 900, -10], [420, -10, 1290, 640], [860, -10, -10, 560],
];
const Strands: React.FC = () => (
  <>
    {STRANDS.map(([x, y, toX, toY], i) => (
      <div
        key={i}
        className="absolute"
        style={{ left: x, top: y, width: Math.hypot(toX - x, toY - y), height: 0, transformOrigin: '0 0', transform: `rotate(${Math.atan2(toY - y, toX - x)}rad)` }}
      >
        <div data-arrive="strand" className="w-full origin-left" style={{ height: i % 3 ? 1 : 2, background: i % 3 ? 'rgba(196,178,146,0.34)' : 'rgba(214,196,160,0.5)', boxShadow: '0 1px 0 rgba(0,0,0,0.7)' }} />
      </div>
    ))}
  </>
);

const Needle: React.FC<{ part: string; left: number }> = ({ part, left }) => (
  <svg data-arrive={part} aria-hidden="true" className="absolute opacity-0 overflow-visible" style={{ left, top: 40 }} width="120" height="60" viewBox="0 0 120 60">
    <path d="M96 -28 C 70 -70, 10 -60, -30 -8 S -90 30, -130 12" fill="none" stroke="#1a1210" strokeWidth="4" />
    <path d="M96 -28 C 70 -70, 10 -60, -30 -8 S -90 30, -130 12" fill="none" stroke="#d6c49e" strokeWidth="2" />
    <path d="M0 40 L92 -34 Q104 -40 100 -28 Z" fill="#cfc8bb" stroke="#17110f" strokeWidth="2" strokeLinejoin="round" />
    <path d="M8 34 L88 -29" stroke="#fffaf0" strokeWidth="1.4" />
    <ellipse cx="94" cy="-31" rx="4.4" ry="1.6" transform="rotate(-39 94 -31)" fill="#17110f" />
  </svg>
);

const CANDLES = [[62, 640, 74], [112, 662, 50], [158, 648, 92], [206, 670, 60]].flatMap(([x, y, h]) => [[x, y, h], [1280 - x, y, h]]);
const Candles: React.FC = () => (
  <>
    {CANDLES.map(([x, y, h], i) => (
      <div key={i} className="absolute" style={{ left: x - 9, top: y - h, width: 18, height: h }}>
        <div className="absolute inset-0 rounded-t-[4px]" style={{ background: 'linear-gradient(90deg,#4d3c25,#a98d61 38%,#7c6240 62%,#2e2214)', boxShadow: '0 0 0 1.5px #120b06' }} />
        <div className="absolute left-1/2 -top-[7px] w-[2px] h-[8px] -translate-x-1/2 bg-[#120b06]" />
        <div data-arrive="flame" className="absolute opacity-0" style={{ left: 2, top: -31, width: 14, height: 27 }}>
          <div className="absolute -inset-[26px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,166,60,0.4), transparent 68%)' }} />
          <svg viewBox="0 0 14 27" className="absolute inset-0"><path d="M7 0 C9 8 14 12 13 19 C12 25 9 27 7 27 C4 27 1 25 1 19 C1 13 6 9 7 0Z" fill="#f28a22" /><path d="M7 10 C8 15 11 17 10 21 C9 25 8 26 7 26 C5 26 4 24 4 21 C4 17 7 15 7 10Z" fill="#ffe7a0" /></svg>
        </div>
        <svg data-arrive="wisp" className="absolute opacity-0" style={{ left: 0, top: -58 }} width="18" height="52" viewBox="0 0 18 52"><path d="M9 52 C2 40 16 32 9 20 S 12 6 8 0" fill="none" stroke="#b9ad9a" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </div>
    ))}
  </>
);

/** The press's sheet, with whatever has been printed on it */
const SHEET = { left: CENTRE - 262, top: 14, width: 524, height: 634 };
const Print: React.FC<{ part: string; children: React.ReactNode }> = ({ part, children }) => (
  <div data-arrive={part} className="absolute inset-0" style={{ mixBlendMode: 'multiply' }}>{children}</div>
);
const INK = 'grayscale(1) contrast(1.6) brightness(0.8)';
const Impression: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <img src={pictureUrl('begotten')} alt="" draggable={false} className="absolute max-w-none" style={{ left: 38, top: 10, width: getBossFigureWidth('begotten', 624), height: 624, filter: INK, ...style }} />
);
const PAPER = 'radial-gradient(ellipse at 30% 20%, rgba(255,244,214,0.5), transparent 60%), radial-gradient(ellipse at 88% 92%, rgba(96,58,24,0.45), transparent 46%), radial-gradient(ellipse at 6% 78%, rgba(96,58,24,0.3), transparent 34%), linear-gradient(160deg,#cdb78a,#b39a6b)';
const TORN = 'polygon(0% 12%, 2% 4%, 9% 7%, 17% 2%, 29% 6%, 41% 1%, 55% 5%, 68% 2%, 80% 7%, 91% 1%, 98% 6%, 100% 22%, 98.6% 48%, 100% 74%, 97.5% 97%, 88% 93%, 76% 99%, 61% 94%, 47% 98%, 33% 93%, 20% 99%, 8% 95%, 1.4% 98%, 0% 80%, 1.4% 52%)';

const Hand: React.FC<{ side: 'l' | 'r' }> = ({ side }) => {
  // The title's hands lie in one picture: this is where each is in it, in its own pixels
  const [x, y, w, h] = side === 'l' ? [318, 512, 446, 380] : [1036, 512, 446, 380];
  const s = 0.86;
  return (
    <div data-arrive={`hand-${side}`} className="absolute" style={{ top: -34, left: side === 'l' ? 22 : 1280 - 22 - w * s, width: w * s, height: h * s }}>
      <div className="absolute inset-0" style={{ backgroundImage: `url("${BASE}assets/title/hands.webp")`, backgroundSize: `${1800 * s}px auto`, backgroundPosition: `${-x * s}px ${-y * s}px` }} />
    </div>
  );
};
/** Eye sockets, as parts of the face's height and width: the crowned skull's, then the elk's */
const EYES: Array<[number, number, number]> = [[0.421, 0.523, 40], [0.584, 0.523, 40], [0.226, 0.327, 30], [0.782, 0.327, 30]];
const FACE_H = 716;

const SCENES: Record<BossName, React.FC> = {
  weaver: () => {
    const h = 640;
    const w = getBossFigureWidth('weaver', h);
    return (
      <>
        <Strands />
        <div className="absolute" style={{ left: CENTRE - w / 2 - 6, top: 0 }}>
          <div data-arrive="boss">
            <div className="absolute" style={{ left: w * 0.47, bottom: h * 0.8, width: 2, height: 900, background: 'rgba(214,196,160,0.75)' }} />
            <div className="absolute" style={{ left: w * 0.41, bottom: h * 0.78, width: 1.5, height: 900, background: 'rgba(214,196,160,0.5)' }} />
            <BossFigure name="weaver" height={h} />
          </div>
        </div>
      </>
    );
  },
  zealot: () => {
    const h = 760;
    const w = getBossFigureWidth('zealot', h);
    return (
      <>
        <div data-arrive="glow" className="absolute inset-x-0 bottom-0 h-[620px] opacity-80" style={{ background: 'radial-gradient(ellipse 44% 78% at 50% 100%, rgba(236,138,34,0.5), rgba(130,60,10,0.2) 55%, transparent 100%)' }} />
        {[0, 1, 2].map((i) => (
          <div key={i} data-arrive="ring" className="absolute rounded-full opacity-0" style={{ left: CENTRE - 300, top: -330, width: 600, height: 600, background: 'radial-gradient(circle, transparent 50%, rgba(240,190,96,0.3) 62%, transparent 70%)' }} />
        ))}
        <div className="absolute" style={{ left: CENTRE - w / 2 + 6, top: 10 }}>
          <div data-arrive="boss"><BossFigure name="zealot" height={h} /></div>
        </div>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} data-arrive="puff" className="absolute rounded-full opacity-0" style={{ left: 760 + (i % 3) * 18, top: 330 + (i % 2) * 24, width: 220, height: 170, background: 'radial-gradient(ellipse, rgba(190,176,152,0.4), rgba(150,134,110,0.16) 45%, transparent 70%)' }} />
        ))}
        <Candles />
      </>
    );
  },
  begotten: () => {
    const h = 624;
    return (
      <>
        <div data-arrive="sheet" className="absolute" style={{ ...SHEET, background: PAPER, boxShadow: '0 18px 50px rgba(0,0,0,0.85), 0 0 0 1px rgba(40,24,10,0.8)', rotate: '-0.8deg' }}>
          <div data-arrive="print1" className="absolute inset-0 opacity-0 overflow-hidden"><Impression style={{ rotate: '-9deg', translate: '-26px 30px', opacity: 0.34 }} /></div>
          <div data-arrive="print2" className="absolute inset-0 opacity-0 overflow-hidden">
            <Impression style={{ clipPath: 'inset(0 0 58% 0)', translate: '34px -6px', rotate: '2deg', opacity: 0.72 }} />
            <Impression style={{ clipPath: 'inset(42% 0 0 0)', translate: '-22px 8px', rotate: '-3deg', opacity: 0.62 }} />
          </div>
          <Print part="ghost"><Impression style={{ translate: '-24px 6px', opacity: 0.2 }} /></Print>
        </div>
        <div className="absolute" style={{ left: SHEET.left + 38, top: SHEET.top + 10 }}>
          <div data-arrive="boss"><BossFigure name="begotten" height={h} /></div>
        </div>
        <div data-arrive="platen" className="absolute opacity-0 rounded-[6px]" style={{ left: CENTRE - 306, top: -20, width: 612, height: 690, background: 'linear-gradient(180deg,#1c1612,#4a3e32 34%,#352b22 66%,#191310)', boxShadow: '0 0 0 3px #060403, 0 30px 60px rgba(0,0,0,0.9), inset 0 0 0 14px #19130f, inset 0 0 0 16px #3d3125' }}>
          <div className="absolute left-1/2 -top-[320px] w-[92px] h-[330px] -translate-x-1/2" style={{ background: 'repeating-linear-gradient(172deg,#4a3d30 0 9px,#17110d 9px 18px)', boxShadow: '0 0 0 3px #060403' }} />
          {[[30, 30], [558, 30], [30, 636], [558, 636]].map(([x, y]) => (
            <span key={`${x}-${y}`} className="absolute w-6 h-6 rounded-full" style={{ left: x, top: y, background: 'radial-gradient(circle at 36% 30%,#7a6650,#33281e 55%,#0d0907)' }} />
          ))}
        </div>
      </>
    );
  },
  ossifex: () => {
    const w = Math.round(FACE_H * 0.75);
    return (
      <>
        <div className="absolute" style={{ left: CENTRE - w / 2, top: -46 }}>
          <div data-arrive="boss" className="relative">
            <OssifexFace height={FACE_H} />
            {EYES.map(([x, y, r]) => (
              <div key={`${x}`} data-arrive="eye" className="absolute rounded-full opacity-75" style={{ left: x * w - r, top: y * FACE_H - r, width: r * 2, height: r * 2, background: 'radial-gradient(circle, #ffd9b0 0 5%, rgba(255,64,40,0.95) 12%, rgba(190,14,14,0.5) 34%, transparent 68%)' }} />
            ))}
          </div>
        </div>
        <Hand side="l" />
        <Hand side="r" />
        <div data-arrive="hall" className="absolute inset-0 opacity-0 bg-cover bg-center" style={{ backgroundImage: `url("${BASE}assets/backgrounds/finalboss.jpg")` }} />
      </>
    );
  },
};

const SHADE = 'linear-gradient(90deg, transparent 2%, #000 24%, #000 76%, transparent 98%)';
const NAMES: Record<BossName, { scale: number; wrong?: number }> = {
  weaver: { scale: 0.53 },
  zealot: { scale: 0.53 },
  begotten: { scale: 0.46, wrong: 4 },
  ossifex: { scale: 0.5 },
};

export const BossScene: React.FC<{ boss: BossName }> = ({ boss }) => {
  const Scene = SCENES[boss];
  return (
    <>
      <Room boss={boss} />
      <Scene />
      <div
        className="absolute inset-x-0 bottom-0 h-[400px]"
        style={{
          background: 'linear-gradient(transparent, rgba(6,3,3,0.1) 18%, rgba(6,3,3,0.34) 36%, rgba(6,3,3,0.78) 60%, rgba(6,3,3,0.96))',
          // The sides are left alone: the Zealot's candles stand there
          WebkitMaskImage: SHADE,
          maskImage: SHADE,
        }}
      />
    </>
  );
};

export const BossNameplate: React.FC<{ boss: BossName }> = ({ boss }) => {
  const { scale, wrong } = NAMES[boss];
  return (
    <div className="relative">
      {boss === 'begotten' && (
        <div data-arrive="strip" className="absolute -inset-x-9 -inset-y-3" style={{ filter: 'drop-shadow(0 8px 14px rgba(0,0,0,0.8))' }}>
          <div className="w-full h-full" style={{ background: PAPER, clipPath: TORN }} />
        </div>
      )}
      {boss === 'begotten' && (
        <svg data-arrive="blot" aria-hidden="true" className="absolute overflow-visible" style={{ left: 372, top: 34 }} width="90" height="80" fill="#120b07">
          <path d="M8 40 C-6 30 6 8 26 12 C34 -6 60 -2 62 14 C84 10 92 36 76 46 C84 64 60 78 48 66 C34 82 8 70 14 54Z" opacity="0.5" />
          <circle cx="-8" cy="20" r="4" /><circle cx="96" cy="60" r="5" /><circle cx="88" cy="4" r="3" /><circle cx="6" cy="78" r="3.4" />
        </svg>
      )}
      {boss === 'zealot' && (
        <div className="absolute inset-0">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} data-arrive="ember" className="absolute opacity-0 rounded-full" style={{ left: `${(i + (i > 2 ? 0.55 : 0)) * 10.6 - 3}%`, top: '-10%', width: '17%', height: '120%', background: 'radial-gradient(ellipse, rgba(255,120,24,0.75), rgba(200,60,8,0.25) 50%, transparent 72%)' }} />
          ))}
        </div>
      )}
      <BossNameLetters name={boss} scale={scale} wrong={wrong} />
      {boss === 'weaver' && (
        <>
          <div data-arrive="seam" className="absolute left-1 right-1 -bottom-1 h-[3px]" style={{ background: 'repeating-linear-gradient(90deg,#d6c49e 0 13px,transparent 13px 21px)' }} />
          <Needle part="needle" left={0} />
          <Needle part="cut" left={830} />
        </>
      )}
    </div>
  );
};
