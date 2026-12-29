import React from 'react';

/**
 * The Steeple's windows: one of leaded glass for each vow that can be sworn, drawn once per vow from the tables below.
 * The panes round the emblem are cut by a hash, so a window always looks the same.
 */
const [W, H] = [240, 430];
const [CX, CY] = [120, 180];
const BASE = import.meta.env.BASE_URL || './';
const LEAD = '#0b0806';
/** A lancet: straight sides, and two arcs that meet in a point */
const ARCH = `M4 ${H - 4} V132 C4 66 58 18 ${CX} 4 C182 18 236 66 236 132 V${H - 4} Z`;

interface Glass { panes: string[]; halo: [string, string]; ground: string; emblem: React.ReactNode }

const GLASS: Record<string, Glass> = {
  'Trial of Power': {
    panes: ['#7a4a12', '#935a14', '#5d2f10', '#a86d1c', '#6b2410'], halo: ['#d99a2b', '#b5651d'], ground: '#4a1a10',
    emblem: (
      <>
        <path d="M120 84 L132 104 V194 H108 V104 Z" fill="#c9d3d6" />
        <path d="M120 84 L132 104 V194 H120 Z" fill="#8fa0a8" />
        <path d="M76 190 Q98 200 120 194 Q142 200 164 190 L168 204 Q142 212 120 208 Q98 212 72 204 Z" fill="#e2b13c" />
        <path d="M112 208 H128 V230 H112 Z" fill="#7b2a16" />
        <circle cx="120" cy="236" r="9" fill="#e2b13c" />
        <path d="M94 180 C80 160 92 146 86 126 C104 140 108 160 102 180 Z" fill="#e8762a" />
        <path d="M146 180 C160 160 148 146 154 126 C136 140 132 160 138 180 Z" fill="#e8762a" />
      </>
    ),
  },
  'Trial of Blood': {
    panes: ['#5c0f14', '#7d1519', '#420b12', '#8f2420', '#350a18'], halo: ['#c23a2c', '#8c1a1e'], ground: '#2a0810',
    emblem: (
      <>
        <path d="M120 82 C126 104 148 124 148 146 A28 28 0 0 1 92 146 C92 124 114 104 120 82 Z" fill="#c4161c" />
        <path d="M120 82 C126 104 148 124 148 146 A28 28 0 0 1 120 174 Z" fill="#8e0f16" />
        <path d="M104 146 C104 156 110 162 116 164" fill="none" stroke="#ff9a86" strokeWidth="4" strokeLinecap="round" />
        <path d="M80 180 H160 C158 206 142 216 128 218 V230 H146 V240 H94 V230 H112 V218 C98 216 82 206 80 180 Z" fill="#d6a53a" />
        <path d="M120 180 H160 C158 206 142 216 128 218 V230 H146 V240 H120 Z" fill="#a8761f" />
      </>
    ),
  },
  'Trial of Bones': {
    panes: ['#33434d', '#42545c', '#27343d', '#566a70', '#2f3a34'], halo: ['#93a5a2', '#6b7f80'], ground: '#17212a',
    emblem: (
      <>
        <path d="M64 208 L168 232 M176 208 L72 232" stroke={LEAD} strokeWidth="19" strokeLinecap="round" />
        <path d="M64 208 L168 232 M176 208 L72 232" stroke="#cbbf9d" strokeWidth="12" strokeLinecap="round" />
        <path d="M120 84 C156 84 172 108 170 136 C169 152 160 160 156 166 L154 188 H86 L84 166 C80 160 71 152 70 136 C68 108 84 84 120 84 Z" fill="#e6dcc0" />
        <path d="M120 84 C156 84 172 108 170 136 C169 152 160 160 156 166 L154 188 H120 Z" fill="#c0b28f" />
        <path d="M84 134 C88 122 106 122 110 134 C110 150 88 152 84 134 Z M130 134 C134 122 152 122 156 134 C152 152 130 150 130 134 Z" fill="#7c1c1c" />
        <path d="M120 148 L112 164 H128 Z" fill="#17110f" />
        <path d="M103 174 V188 M114 174 V188 M126 174 V188 M137 174 V188" stroke={LEAD} strokeWidth="3" />
      </>
    ),
  },
  'Trial of Health': {
    panes: ['#1f4a34', '#2c5e3c', '#17382c', '#3f7244', '#4b5a22'], halo: ['#d8b545', '#8d9a3a'], ground: '#122a22',
    emblem: (
      <>
        <path d="M120 74 C130 90 138 98 134 114 H106 C102 98 110 90 120 74 Z" fill="#f0a02c" />
        <path d="M120 90 C126 98 128 104 126 114 H114 C112 104 114 98 120 90 Z" fill="#ffe59a" />
        <path d="M120 126 C108 102 70 106 70 142 C70 180 104 202 120 224 C136 202 170 180 170 142 C170 106 132 102 120 126 Z" fill="#c22a26" />
        <path d="M120 126 C132 102 170 106 170 142 C170 180 136 202 120 224 Z" fill="#94191d" />
        <path d="M66 158 C88 146 104 172 122 158 C140 146 154 170 174 156" fill="none" stroke={LEAD} strokeWidth="11" />
        <path d="M66 158 C88 146 104 172 122 158 C140 146 154 170 174 156" fill="none" stroke="#b98d4a" strokeWidth="5" />
        <path d="M84 150 L80 140 M104 164 L108 153 M136 153 L132 142 M156 160 L162 150 M92 158 L88 170 M146 158 L148 170" stroke="#b98d4a" strokeWidth="3.4" strokeLinecap="round" />
      </>
    ),
  },
  'Trial of Wisdom': {
    panes: ['#33265c', '#433274', '#241b46', '#574089', '#1f2f5e'], halo: ['#c9a545', '#7f63b5'], ground: '#170f30',
    emblem: (
      <>
        <path d="M120 78 L180 212 H60 Z" fill="#d9b04a" />
        <path d="M120 78 L180 212 H120 Z" fill="#a97f2a" />
        <path d="M120 108 L160 199 H80 Z" fill="#2a1c55" />
        <path d="M84 172 C100 148 140 148 156 172 C140 194 100 194 84 172 Z" fill="#efe6cf" />
        <circle cx="120" cy="171" r="14" fill="#3f7fb0" />
        <circle cx="120" cy="171" r="6" fill="#0c0a12" />
        <path d="M76 226 L68 240 M98 226 L94 242 M120 226 V244 M142 226 L146 242 M164 226 L172 240" stroke="#e7c25c" strokeWidth="6" strokeLinecap="round" />
      </>
    ),
  },
  'Trial of Kin': {
    panes: ['#17474f', '#1f5b60', '#123640', '#2f6f6a', '#3a4a2a'], halo: ['#d0a94c', '#4d9490'], ground: '#0d2630',
    emblem: (
      <>
        {([[120, 128, '#d6a53a'], [94, 176, '#c3512f'], [146, 176, '#e6dcc0']] as const).map(([x, y, colour]) => (
          <React.Fragment key={colour}>
            <circle cx={x} cy={y} r="35" fill="none" stroke={LEAD} strokeWidth="18" />
            <circle cx={x} cy={y} r="35" fill="none" stroke={colour} strokeWidth="11" />
          </React.Fragment>
        ))}
        {/* The first passes over the third, so that none can be taken out */}
        <path d="M150 110 A35 35 0 0 1 152 143" fill="none" stroke={LEAD} strokeWidth="18" />
        <path d="M149 108 A35 35 0 0 1 151 145" fill="none" stroke="#d6a53a" strokeWidth="11" />
        <path d="M120 148 L132 162 L120 178 L108 162 Z" fill="#8e1c1c" />
      </>
    ),
  },
};

const hash = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
/** Rows of leaning quarries, their corners pushed about */
const QUARRIES = (() => {
  const [cols, rows] = [6, 10];
  const at = (c: number, r: number) => [
    Math.round((c / cols) * W + (c > 0 && c < cols ? (hash(c, r) - 0.5) * 20 + (r % 2 ? 9 : -9) : 0)),
    Math.round((r / rows) * H + (r > 0 && r < rows ? (hash(r, c + 9) - 0.5) * 16 : 0)),
  ];
  return Array.from({ length: cols * rows }, (_, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)];
    return { d: `M${at(c, r)} L${at(c + 1, r)} L${at(c + 1, r + 1)} L${at(c, r + 1)} Z`, pick: hash(i, 3), lit: hash(i, 7) };
  });
})();
const HALO = 16;
const [R_IN, R_OUT] = [90, 106];
/** The field behind an emblem is leaded in rays, or it would be one flat disc */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const [a, b] = [i, i + 1].map((n) => ((n + 0.5) / 12) * Math.PI * 2);
  const p = (r: number, angle: number) => `${(CX + r * Math.cos(angle)).toFixed(1)} ${(CY + r * Math.sin(angle)).toFixed(1)}`;
  return { d: `M${CX} ${CY} L${p(R_IN, a)} A${R_IN} ${R_IN} 0 0 1 ${p(R_IN, b)} Z`, lit: hash(i, 11) };
});
const haloPiece = (i: number) => {
  const p = (r: number, n: number) => {
    const a = (n / HALO) * Math.PI * 2;
    return `${(CX + r * Math.cos(a)).toFixed(1)} ${(CY + r * Math.sin(a)).toFixed(1)}`;
  };
  return `M${p(R_IN, i)} L${p(R_OUT, i)} A${R_OUT} ${R_OUT} 0 0 1 ${p(R_OUT, i + 1)} L${p(R_IN, i + 1)} A${R_IN} ${R_IN} 0 0 0 ${p(R_IN, i)} Z`;
};

/** `dim` for a window that is only behind something, `dark` once the light behind it is gone */
export const TrialWindow: React.FC<{ trial: string; state?: 'lit' | 'dim' | 'dark'; className?: string }> = ({ trial, state = 'lit', className = '' }) => {
  const glass = GLASS[trial] ?? GLASS['Trial of Kin'];
  const id = React.useId();
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
      style={state === 'dark' ? { filter: 'grayscale(0.85) brightness(0.4)' } : undefined}
    >
      <defs>
        <clipPath id={`${id}a`}><path d={ARCH} /></clipPath>
        <radialGradient id={`${id}l`} cx="50%" cy="38%" r="72%">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.4" />
          <stop offset="0.45" stopColor="#ffdf9a" stopOpacity="0.06" />
          <stop offset="1" stopColor="#050302" stopOpacity="0.72" />
        </radialGradient>
      </defs>
      <g clipPath={`url(#${id}a)`} strokeLinejoin="round">
        <g stroke={LEAD} strokeWidth="3.2">
          {QUARRIES.map(({ d, pick, lit }) => (
            <path key={d} d={d} fill={glass.panes[Math.floor(pick * glass.panes.length)]} fillOpacity={0.72 + lit * 0.28} />
          ))}
          {RAYS.map(({ d, lit }) => (
            <React.Fragment key={d}>
              <path d={d} fill={glass.ground} />
              <path d={d} fill={glass.halo[1]} fillOpacity={0.12 + lit * 0.3} />
            </React.Fragment>
          ))}
          {Array.from({ length: HALO }, (_, i) => (
            <path key={i} d={haloPiece(i)} fill={glass.halo[i % 2]} fillOpacity={0.8 + hash(i, 5) * 0.2} />
          ))}
          <g transform={`translate(0 ${CY - 158})`}>{glass.emblem}</g>
        </g>
        {/* Old glass: streaked and uneven */}
        <image href={`${BASE}assets/title/bone_surface.webp`} width={H} height={H} x={-90} preserveAspectRatio="xMidYMid slice" opacity="0.5" style={{ mixBlendMode: 'multiply' }} />
        <rect width={W} height={H} fill={`url(#${id}l)`} />
        {state === 'dim' && <rect width={W} height={H} fill="#070403" opacity="0.7" />}
      </g>
      <path d={ARCH} fill="none" stroke="#070504" strokeWidth="8" />
      <path d={ARCH} fill="none" stroke="#6d5638" strokeWidth="2.4" />
    </svg>
  );
};

/** A witness's candle: unlit until the witness has spoken, and blown out if the vow is broken */
export const WitnessCandle: React.FC<{ state: 'unlit' | 'lit' | 'out' }> = ({ state }) => (
  <div aria-hidden="true" className="relative w-[18px] h-11">
    <div className="absolute inset-0 rounded-t-[4px]" style={{ background: 'linear-gradient(90deg,#4d3c25,#a98d61 38%,#7c6240 62%,#2e2214)', boxShadow: '0 0 0 1.5px #120b06' }} />
    <div className="absolute left-1/2 -top-[6px] w-[2px] h-[7px] -translate-x-1/2 bg-[#120b06]" />
    {state === 'lit' && (
      <div className="trial-flame lite-still absolute left-[1px] -top-[29px] w-[14px] h-[26px]">
        <div className="absolute -inset-[24px] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,166,60,0.42), transparent 68%)' }} />
        <svg viewBox="0 0 14 27" className="absolute inset-0"><path d="M7 0 C9 8 14 12 13 19 C12 25 9 27 7 27 C4 27 1 25 1 19 C1 13 6 9 7 0Z" fill="#f28a22" /><path d="M7 10 C8 15 11 17 10 21 C9 25 8 26 7 26 C5 26 4 24 4 21 C4 17 7 15 7 10Z" fill="#ffe7a0" /></svg>
      </div>
    )}
    {state === 'out' && (
      <svg className="trial-wisp absolute -top-[38px] left-[1px]" width="14" height="36" viewBox="0 0 18 52"><path d="M9 52 C2 40 16 32 9 20 S 12 6 8 0" fill="none" stroke="#b9ad9a" strokeWidth="2.4" strokeLinecap="round" /></svg>
    )}
  </div>
);
