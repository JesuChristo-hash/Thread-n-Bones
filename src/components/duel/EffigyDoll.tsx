import React from 'react';
import { getSigilArtUrl, SIGIL_DESCRIPTIONS, TRIBE_EMBROIDERY, type Tribe } from '../../data/gameData';
import { EffigyInspectionPlaque, EffigySpecimenTag, type EffigyTheme } from '../BattleFlankUI';

interface Props {
  uid: string;
  roleLabel: string;
  tooltipTitle: string;
  tribeName: string;
  sigilName: string;
  theme: EffigyTheme;
  /** On the new table only this word is written under it; the rest is told on hover */
  caption?: string;
  /** A height class; the width follows */
  height: string;
}

/** The stitched poppet on the duel table: whose creatures bear which crest */
export const EffigyDoll: React.FC<Props> = ({ uid, roleLabel, tooltipTitle, tribeName, sigilName, theme, caption, height }) => {
  const isWeaver = theme === 'weaver';
  const isFoe = theme === 'foe';

  const dollFilterClass = isWeaver
    ? 'hue-rotate-[255deg] saturate-[1.35] brightness-[0.82] contrast-[1.15] drop-shadow-[0_8px_16px_rgba(88,28,135,0.6)]'
    : isFoe
      ? 'hue-rotate-[-32deg] saturate-[1.35] brightness-[0.76] contrast-[1.15] drop-shadow-[0_8px_16px_rgba(127,29,29,0.55)]'
      : 'drop-shadow-[0_8px_14px_rgba(0,0,0,0.85)]';

  const crestDesc = `All ${isWeaver || isFoe ? 'enemy ' : ''}${tribeName} creatures bear the ${sigilName || 'unmarked'} Crest.`;
  const sigilDesc = sigilName ? (SIGIL_DESCRIPTIONS as Record<string, string>)[sigilName] : '';

  return (
    <div className={`group relative z-10 hover:z-[80] flex flex-col items-center select-none cursor-help ${!caption && (isWeaver || isFoe) ? '-translate-y-1.5' : ''}`}>
      {/* Physical Stitched Burlap Doll Container */}
      <div className={`relative z-20 flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.05] ${height} aspect-[235/347]`}>
        <div className={`relative w-full h-full pointer-events-none ${isWeaver || isFoe ? '-scale-x-100' : ''} ${dollFilterClass}`}>
          <img
            src={`${import.meta.env.BASE_URL || './'}assets/text/effigy.png`}
            alt={tooltipTitle}
            draggable={false}
            className="w-full h-full object-contain"
          />

          <svg
            viewBox="0 0 235 347"
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              WebkitMaskImage: `url(${import.meta.env.BASE_URL || './'}assets/text/effigy.png)`,
              maskImage: `url(${import.meta.env.BASE_URL || './'}assets/text/effigy.png)`,
              WebkitMaskSize: '100% 100%',
              maskSize: '100% 100%',
            }}
          >
            <defs>
              <filter id={`${uid}-effigyBlur`} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.2" />
              </filter>
              <radialGradient id={`${uid}-effigyHeadPatchFill`} cx="42%" cy="34%" r="72%">
                <stop offset="0%" stopColor="#301d13" />
                <stop offset="62%" stopColor="#1b100b" />
                <stop offset="100%" stopColor="#0f0806" />
              </radialGradient>
              <radialGradient id={`${uid}-effigyTorsoPatchFill`} cx="40%" cy="32%" r="74%">
                <stop offset="0%" stopColor="#4c1518" />
                <stop offset="56%" stopColor="#260a0c" />
                <stop offset="100%" stopColor="#120506" />
              </radialGradient>
              <clipPath id={`${uid}-effigyCrestClip2`}>
                <circle cx="131" cy="187" r="33" />
              </clipPath>
              <radialGradient id={`${uid}-effigyBulge`} cx="34%" cy="28%" r="78%">
                <stop offset="0%" stopColor="#fff4dc" stopOpacity="0.16" />
                <stop offset="48%" stopColor="#fff" stopOpacity="0" />
                <stop offset="100%" stopColor="#000" stopOpacity="0.52" />
              </radialGradient>
            </defs>

            <image
              href={`${import.meta.env.BASE_URL || './'}assets/text/effigy.png`}
              x="0"
              y="0"
              width="235"
              height="347"
              preserveAspectRatio="none"
            />

            {/* HEAD: Hand-Cut Espresso Felt Tribal Patch */}
            {tribeName && (
              <g transform="rotate(-9 104 61)">
                <path
                  d="M 104 35 C 122 35 130 45 130 61 C 130 76 120 87 104 91 C 88 87 78 76 78 61 C 78 45 86 35 104 35 Z"
                  fill="#000"
                  opacity="0.58"
                  filter={`url(#${uid}-effigyBlur)`}
                />
                <path
                  d="M 104 33 C 122 33 130 43 130 59 C 130 74 120 85 104 89 C 88 85 78 74 78 59 C 78 43 86 33 104 33 Z"
                  fill={`url(#${uid}-effigyHeadPatchFill)`}
                  stroke="#5e3e24"
                  strokeWidth="1.2"
                />
                <path
                  d="M 104 33 C 122 33 130 43 130 59 C 130 74 120 85 104 89 C 88 85 78 74 78 59 C 78 43 86 33 104 33 Z"
                  fill={`url(#${uid}-effigyBulge)`}
                />
                <path
                  d="M 104 36.5 C 119 36.5 126.5 45 126.5 59 C 126.5 72 118 81.5 104 85 C 90 81.5 81.5 72 81.5 59 C 81.5 45 89 36.5 104 36.5 Z"
                  fill="none"
                  stroke="#d9b46e"
                  strokeOpacity="0.82"
                  strokeWidth="1.25"
                  strokeDasharray="3.4 2.6"
                  strokeLinecap="round"
                />
                {[
                  [104, 33.5],
                  [104, 88.5],
                  [78.5, 59],
                  [129.5, 59],
                ].map(([sx, sy], i) => (
                  <g key={`${uid}-hd-x-${i}`} stroke="#e4c27d" strokeWidth="1.35" strokeLinecap="round" opacity="0.9">
                    <line x1={sx - 2.6} y1={sy - 2.6} x2={sx + 2.6} y2={sy + 2.6} />
                    <line x1={sx + 2.6} y1={sy - 2.6} x2={sx - 2.6} y2={sy + 2.6} />
                  </g>
                ))}
              </g>
            )}

            {/* TORSO: Hand-Sewn Crimson Wool Crest Medallion */}
            {sigilName && (
              <>
                <g transform="translate(3 2) rotate(-11 131 187)">
                  <g transform="translate(131 187) scale(0.92 1) translate(-131 -187)">
                    <circle cx="131" cy="189.5" r="34" fill="#000" opacity="0.56" filter={`url(#${uid}-effigyBlur)`} />
                    <circle
                      cx="131"
                      cy="187"
                      r="33.5"
                      fill={`url(#${uid}-effigyTorsoPatchFill)`}
                      stroke="#6e2a26"
                      strokeWidth="1.3"
                    />
                    <circle
                      cx="131"
                      cy="187"
                      r="25"
                      fill="#120607"
                      fillOpacity="0.65"
                      stroke="#b88c4c"
                      strokeOpacity="0.38"
                      strokeWidth="0.85"
                    />
                    <image
                      href={getSigilArtUrl(sigilName)}
                      x="109"
                      y="165"
                      width="44"
                      height="44"
                      preserveAspectRatio="xMidYMid meet"
                      style={{
                        imageRendering: 'pixelated',
                        filter: 'brightness(1.16) sepia(0.24) contrast(1.08) drop-shadow(0 1px 2px rgba(0,0,0,0.9))',
                      }}
                    />
                    <circle cx="131" cy="187" r="33.5" fill={`url(#${uid}-effigyBulge)`} />
                    <circle
                      cx="131"
                      cy="187"
                      r="29.8"
                      fill="none"
                      stroke="#dfbb74"
                      strokeOpacity="0.85"
                      strokeWidth="1.3"
                      strokeDasharray="3.8 3"
                      strokeLinecap="round"
                    />
                    {[0, 90, 180, 270].map((deg) => {
                      const rad = (deg * Math.PI) / 180;
                      const tx = 131 + Math.cos(rad) * 33.2;
                      const ty = 187 + Math.sin(rad) * 33.2;
                      return (
                        <g key={`${uid}-torso-x-${deg}`} stroke="#e6c582" strokeWidth="1.35" strokeLinecap="round" opacity="0.92">
                          <line x1={tx - 2.6} y1={ty - 2.6} x2={tx + 2.6} y2={ty + 2.6} />
                          <line x1={tx + 2.6} y1={ty - 2.6} x2={tx - 2.6} y2={ty + 2.6} />
                        </g>
                      );
                    })}
                  </g>
                </g>
                <image
                  href={`${import.meta.env.BASE_URL || './'}assets/text/effigy.png`}
                  x="0"
                  y="0"
                  width="235"
                  height="347"
                  preserveAspectRatio="none"
                  clipPath={`url(#${uid}-effigyCrestClip2)`}
                  opacity="0.24"
                  style={{ mixBlendMode: 'multiply' }}
                />
              </>
            )}
          </svg>

          {tribeName && (
            <div
              className="absolute pointer-events-none flex items-center justify-center"
              style={{
                left: '44.3%',
                top: '17.4%',
                width: '21%',
                aspectRatio: '1 / 1',
                transform: 'translate(-50%, -50%) rotate(-9deg)',
              }}
            >
              <div
                className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:text-[#f5dfa8]"
                style={{ filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,0.95)) drop-shadow(0 0 2px rgba(240,204,132,0.35))' }}
              >
                {TRIBE_EMBROIDERY[tribeName as Tribe] || <span className="text-[11.5px]">✦</span>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Diegetic Stitched / Pinned Specimen Tag Under Doll */}
      {caption ? (
        <span className={`mt-[3px] pl-[0.16em] font-['Cinzel',_serif] text-[12px] font-bold uppercase leading-none tracking-[0.16em] [text-shadow:0_1px_2px_#000,0_0_4px_#000] ${theme === 'player' ? 'text-[#d9c39a]' : 'text-[#e58a7c]'}`}>{caption}</span>
      ) : (
      <EffigySpecimenTag
        roleLabel={roleLabel}
        tribeName={tribeName}
        sigilName={sigilName}
        theme={theme}
      />
      )}

      {/* Carved Slate & Brass-Cornered Hover Grimoire Plaque */}
      <EffigyInspectionPlaque
        tooltipTitle={tooltipTitle}
        tribeName={tribeName}
        sigilName={sigilName}
        sigilIconUrl={sigilName ? getSigilArtUrl(sigilName) : undefined}
        crestDesc={crestDesc}
        sigilDesc={sigilDesc}
        theme={theme}
      />
    </div>
  );
};
