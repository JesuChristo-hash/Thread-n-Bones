import React from 'react';
import art from '../../data/bossArt.json';

const BASE = import.meta.env.BASE_URL || './';

/** The bosses' pictures, names and what hangs from them are made by scripts/build-boss-art.mjs, never by hand. */
export type BossFigureName = 'weaver' | 'zealot' | 'begotten';
export type BossName = BossFigureName | 'ossifex';
interface Hanging { x: number; y: number; w: number; h: number; ox: number; oy: number }
const FIGURES = art.figures as unknown as Record<string, { w: number; h: number; hangs: Record<string, Hanging> }>;

export const pictureUrl = (name: string): string => `${BASE}assets/bosses/${name}.webp`;
export const getBossArtUrls = (): string[] => [
  ...Object.entries(FIGURES).flatMap(([name, { hangs }]) => [name, ...Object.keys(hangs).map((part) => `${name}_${part}`)]),
  ...Object.keys(art.names).map((name) => `name_${name}`),
].map(pictureUrl);

export const getBossFigureWidth = (name: BossFigureName, height: number): number => (FIGURES[name].w * height) / FIGURES[name].h;

/**
 * A boss at the given height. What hangs free of the figure (censer, toys) is a picture of its own behind it and sways
 * from its string; an entrance can swing it harder through the part `hang`.
 */
export const BossFigure: React.FC<{ name: BossFigureName; height: number; className?: string; style?: React.CSSProperties }> = ({ name, height, className = '', style }) => {
  const { w, h, hangs } = FIGURES[name];
  const s = height / h;
  const px = (v: number) => Math.round(v * s * 10) / 10;
  return (
    <div aria-hidden="true" className={`relative pointer-events-none select-none ${className}`} style={{ width: px(w), height, ...style }}>
      {Object.entries(hangs).map(([part, at], i) => {
        const pivot = `${px(at.ox)}px ${px(at.oy)}px`;
        return (
          <div key={part} data-arrive="hang" className="absolute" style={{ left: px(at.x), top: px(at.y), transformOrigin: pivot }}>
            <img
              src={pictureUrl(`${name}_${part}`)}
              alt=""
              draggable={false}
              className="boss-sway lite-still block max-w-none"
              style={{ width: px(at.w), height: px(at.h), transformOrigin: pivot, animationDuration: `${3.7 + i * 0.55}s`, animationDelay: `${-i * 1.3}s` }}
            />
          </div>
        );
      })}
      <img src={pictureUrl(name)} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" />
    </div>
  );
};

/**
 * A boss at home, standing in its own event behind whatever is done there. `left` and `top` are stage pixels. Only on
 * a screen with room for it: the narrow layouts fill the whole width with what can be chosen.
 */
export const BossHost: React.FC<{ name: BossFigureName; height: number; left: number; top: number; /** An animation class for what it just saw */ mood?: string }> = ({ name, height, left, top, mood = '' }) => (
  <div className="hidden lg:block absolute z-[6] pointer-events-none" style={{ left, top }}>
    <div data-arrive="host" className="relative">
      <div
        aria-hidden="true"
        className="absolute left-[8%] right-[8%] -bottom-2 h-10"
        style={{ background: 'radial-gradient(ellipse farthest-side, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.5) 55%, transparent 100%)' }}
      />
      <div className={mood} style={{ transformOrigin: '45% 100%' }}>
        <BossFigure name={name} height={height} />
      </div>
    </div>
  </div>
);

export const OssifexFace: React.FC<{ height: number }> = ({ height }) => {
  const { w, h } = FIGURES.ossifex_face;
  const sides = 'linear-gradient(90deg, transparent 0%, #000 26%, #000 74%, transparent 100%)';
  return (
    <img
      src={pictureUrl('ossifex_face')}
      alt=""
      draggable={false}
      className="block max-w-none"
      // The picture runs on past its sides, so it is let go into the dark there
      style={{ height, width: Math.round((w * height) / h), WebkitMaskImage: sides, maskImage: sides }}
    />
  );
};

/**
 * A boss's name in letters of its own material, one element each so that they can be sewn, burnt, stamped or rolled
 * into place. Parts: `letter` for all of them and `l0`, `l1`... for one. `scale` is stage pixels to a pixel of the picture.
 */
export const BossNameLetters: React.FC<{ name: BossName; scale: number; /** This one (`late`) goes on upside down first (`wrong`) */ wrong?: number }> = ({ name, scale, wrong }) => {
  const { w, h, says, letters } = art.names[name];
  return (
    <span role="img" aria-label={says} className="relative block" style={{ width: w * scale, height: h * scale }}>
      {letters.map(([from, to], n) => {
        const style: React.CSSProperties = {
          left: from * scale,
          width: (to - from) * scale,
          height: h * scale,
          backgroundImage: `url("${pictureUrl(`name_${name}`)}")`,
          backgroundSize: `${w * scale}px ${h * scale}px`,
          backgroundPosition: `${-from * scale}px 0`,
        };
        return (
          <React.Fragment key={n}>
            {n === wrong && <span data-arrive="wrong" className="absolute top-0 opacity-0" style={{ ...style, rotate: '180deg' }} />}
            <span data-arrive={n === wrong ? 'late' : `letter l${n}`} className="absolute top-0" style={style} />
          </React.Fragment>
        );
      })}
    </span>
  );
};
