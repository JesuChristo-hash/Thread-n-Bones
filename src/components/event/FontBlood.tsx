import React from 'react';

/**
 * The blood in the campfire's stone font, in the pixels of the font's own picture (845x944). The surface lies below the
 * rim: the back wall shows above it, and its front runs under the lip, which `FONT_LIP` lays over it again.
 */
const [W, H] = [845, 944];
/** Where the front lip's ink begins, from the left end of the opening to the right one */
const LIP: Array<[number, number]> = [
  [167, 78], [174, 86], [190, 94], [220, 106], [245, 112], [270, 117], [320, 121.5], [370, 124.5], [420, 127],
  [470, 126], [520, 122.5], [570, 116], [620, 108], [650, 99.5], [670, 91], [679, 79],
];
/** Cuts the font's picture down to all that stands in front of the blood */
export const FONT_LIP = `polygon(${[[0, 78] as [number, number], ...LIP, [W, 79], [W, H], [0, H]]
  .map(([x, y]) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`).join(',')})`;

const BOX = { x: 160, y: 16, w: 530, h: 130 };
const SURFACE = { cx: 424, cy: 93, rx: 246, ry: 47 };

interface Props {
  /** A creature is going under */
  boiling: boolean;
  /** The second bath, which may drown it */
  perilous: boolean;
}

export const FontBlood: React.FC<Props> = ({ boiling, perilous }) => {
  const id = React.useId();
  const [heart, body] = boiling ? ['#f0604c', '#b81d1d'] : perilous ? ['#e2571c', '#a81b14'] : ['#b81c1c', '#861214'];
  return (
    <svg
      data-arrive="pool"
      aria-hidden="true"
      viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`}
      className="pointer-events-none absolute z-20"
      style={{ left: `${(BOX.x / W) * 100}%`, top: `${(BOX.y / H) * 100}%`, width: `${(BOX.w / W) * 100}%`, height: `${(BOX.h / H) * 100}%` }}
      fill="none"
      strokeLinecap="round"
    >
      <defs>
        <radialGradient id={`${id}b`} gradientUnits="userSpaceOnUse" cx="424" cy="104" r="250" gradientTransform="translate(0 74) scale(1 0.29)">
          <stop offset="0" stopColor={heart} /><stop offset="0.5" stopColor={body} /><stop offset="1" stopColor="#3d0709" />
        </radialGradient>
        {/* The wall behind darkens the far edge, the lip the near one */}
        <linearGradient id={`${id}s`} x1="0" y1="46" x2="0" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#120203" stopOpacity="0.85" /><stop offset="0.34" stopColor="#120203" stopOpacity="0" />
          <stop offset="0.72" stopColor="#120203" stopOpacity="0" /><stop offset="1" stopColor="#120203" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id={`${id}f`}><stop offset="0" stopColor="#ffb45a" stopOpacity="0.75" /><stop offset="0.45" stopColor="#ff6a26" stopOpacity="0.32" /><stop offset="1" stopColor="#ff5a1c" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}c`}><ellipse {...SURFACE} /></clipPath>
      </defs>
      {/* Where it has stood higher, the stone is still wet */}
      <path d="M186 80 C 250 44 340 36 424 36 S 600 44 662 80 C 600 58 520 50 424 50 S 250 58 186 80Z" fill="#4a0a0b" fillOpacity="0.55" />
      <ellipse {...SURFACE} fill="#0b0203" />
      <ellipse {...SURFACE} cy={SURFACE.cy + 2.5} rx={SURFACE.rx - 2} fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`}>
        <ellipse className={boiling || perilous ? 'animate-pulse' : ''} cx="424" cy="98" rx="150" ry="24" fill={heart} fillOpacity={boiling ? 0.6 : 0.28} />
        <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} fill={`url(#${id}s)`} />
        {/* The two candles, seen in it */}
        <ellipse cx="236" cy="93" rx="46" ry="13" fill={`url(#${id}f)`} />
        <ellipse cx="612" cy="93" rx="46" ry="13" fill={`url(#${id}f)`} />
        <path d="M330 92 C 372 84 470 83 516 91 M352 103 C 396 111 462 111 502 102" stroke="#ff8f7d" strokeOpacity="0.42" strokeWidth="2.4" />
        <path d="M262 74 C 300 62 344 57 384 55 M560 71 C 580 75 596 79 608 83" stroke="#ffb3a2" strokeOpacity="0.5" strokeWidth="2.6" />
      </g>
    </svg>
  );
};
