import React from 'react';
import { ActBossType, MapNodeType } from '../data/mapGenerator';

export type BossFigurineKind =
  | 'boss_weaver'
  | 'boss_zealot'
  | 'boss_begotten'
  | 'boss_bonelord';

export type FigurineKind = MapNodeType | BossFigurineKind | 'player' | 'obscured';

export const resolveBossFigurineKind = (bossType?: ActBossType): BossFigurineKind => {
  switch (bossType) {
    case 'The Weaver':
      return 'boss_weaver';
    case 'Zealot':
      return 'boss_zealot';
    case 'The Begotten':
      return 'boss_begotten';
    case 'BoneLord':
    default:
      return 'boss_bonelord';
  }
};

/**
 * Shared SVG material gradients matching the game's hand-inked dark gothic prop aesthetic
 * (cracked cold ash-stone, blackened wrought iron, rusty ochre grime, weathered ossuary bone,
 * dried-blood crimson, and smoldering etched occult runes).
 */
export const MapFigurineSharedDefs: React.FC = () => (
  <>
    <linearGradient id="figStoneDark" x1="12%" y1="0%" x2="88%" y2="100%">
      <stop offset="0%" stopColor="#6a6963" />
      <stop offset="48%" stopColor="#3e3d3a" />
      <stop offset="100%" stopColor="#1b1a19" />
    </linearGradient>

    <linearGradient id="figStoneLight" x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stopColor="#8f8c83" />
      <stop offset="52%" stopColor="#585651" />
      <stop offset="100%" stopColor="#282725" />
    </linearGradient>

    <linearGradient id="figIronForged" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stopColor="#7a7873" />
      <stop offset="46%" stopColor="#42403e" />
      <stop offset="100%" stopColor="#161515" />
    </linearGradient>

    <linearGradient id="figRustPatina" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#8f5a33" />
      <stop offset="55%" stopColor="#5d361b" />
      <stop offset="100%" stopColor="#29150a" />
    </linearGradient>

    <linearGradient id="figBoneWeathered" x1="12%" y1="0%" x2="88%" y2="100%">
      <stop offset="0%" stopColor="#d4c7ac" />
      <stop offset="52%" stopColor="#978870" />
      <stop offset="100%" stopColor="#4a4033" />
    </linearGradient>

    <linearGradient id="figBonePale" x1="10%" y1="0%" x2="90%" y2="100%">
      <stop offset="0%" stopColor="#e5dac2" />
      <stop offset="54%" stopColor="#b2a288" />
      <stop offset="100%" stopColor="#5c4f3e" />
    </linearGradient>

    <linearGradient id="figWoodCharred" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#806142" />
      <stop offset="52%" stopColor="#4d3723" />
      <stop offset="100%" stopColor="#21160d" />
    </linearGradient>

    <linearGradient id="figBloodDried" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stopColor="#9e2c23" />
      <stop offset="52%" stopColor="#661813" />
      <stop offset="100%" stopColor="#310908" />
    </linearGradient>

    <linearGradient id="figEmberRune" x1="50%" y1="100%" x2="50%" y2="0%">
      <stop offset="0%" stopColor="#8f180e" />
      <stop offset="48%" stopColor="#dc3f22" />
      <stop offset="100%" stopColor="#ff9e57" />
    </linearGradient>

    <linearGradient id="figWaxMoss" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#758464" />
      <stop offset="52%" stopColor="#424d38" />
      <stop offset="100%" stopColor="#1b2017" />
    </linearGradient>
  </>
);

interface MapFigurineTokenProps {
  kind: FigurineKind;
  className?: string;
  glowSilhouette?: boolean;
  glowColor?: string;
}

const INK = '#090707';
const INK_CRACK = '#100d0c';
const RIM_CHALK = '#a4a096';

export const MapFigurineToken: React.FC<MapFigurineTokenProps> = ({
  kind,
  className = 'w-12 h-[58px]',
  glowSilhouette = false,
  glowColor,
}) => {
  const isHostile =
    kind === 'combat' || kind === 'elite_combat' || kind === 'boss' || kind.startsWith('boss_');
  const g = (url: string) => (glowSilhouette ? glowColor || 'currentColor' : url);

  const stoneDark = g('url(#figStoneDark)');
  const stoneLight = g('url(#figStoneLight)');
  const iron = g('url(#figIronForged)');
  const rust = g('url(#figRustPatina)');
  const bone = g('url(#figBoneWeathered)');
  const bonePale = g('url(#figBonePale)');
  const wood = g('url(#figWoodCharred)');
  const blood = g('url(#figBloodDried)');
  const ember = g('url(#figEmberRune)');
  const moss = g('url(#figWaxMoss)');
  const strokeInk = glowSilhouette ? glowColor || 'currentColor' : INK;

  /**
   * Stepped cracked stone & rust-patinated circular plinth matching campfire.png's base.
   */
  const renderStoneBase = (wide = false) => {
    const rx1 = wide ? 14.5 : 12.2;
    const rx2 = wide ? 11.4 : 9.4;
    return (
      <g>
        {/* Lower heavy stone slab */}
        <path
          d={`M ${20 - rx1} 41.2 L ${20 - rx1} 43.2 C ${20 - rx1} 45.8, ${20 + rx1} 45.8, ${20 + rx1} 43.2 L ${20 + rx1} 41.2 Z`}
          fill={stoneDark}
          stroke={strokeInk}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <ellipse
          cx="20"
          cy="41.2"
          rx={rx1}
          ry={wide ? 3.5 : 3.1}
          fill={stoneLight}
          stroke={strokeInk}
          strokeWidth="1.75"
        />
        {/* Upper stepped tier */}
        <ellipse
          cx="20"
          cy="39.2"
          rx={rx2}
          ry={wide ? 2.5 : 2.2}
          fill={stoneDark}
          stroke={strokeInk}
          strokeWidth="1.5"
        />
        {!glowSilhouette && (
          <>
            {/* Mottled rust/mud grime blotches */}
            <path
              d={`M ${20 - rx1 + 2.2} 41.2 Q ${20 - rx1 + 5.5} 40.2, ${20 - rx1 + 7.2} 42.2 Q ${20 - rx1 + 4.5} 43.6, ${20 - rx1 + 2} 42.4 Z`}
              fill={rust}
              opacity="0.72"
            />
            <path
              d={`M ${20 + rx1 - 6.8} 41.5 Q ${20 + rx1 - 3.6} 40.3, ${20 + rx1 - 1.8} 42.1 Q ${20 + rx1 - 4.2} 43.4, ${20 + rx1 - 6.8} 42.4 Z`}
              fill={isHostile ? blood : rust}
              opacity="0.65"
            />
            {/* Chipped upper rim highlight + jagged stone cracks */}
            <path
              d={`M ${20 - rx1 + 3.2} 39.2 A ${rx1 - 2.6} 2.2 0 0 1 ${20 + rx1 - 3.2} 39.2`}
              fill="none"
              stroke={RIM_CHALK}
              strokeWidth="0.65"
              opacity="0.4"
            />
            <path
              d={`M ${20 - 5.2} 41.4 L ${20 - 4.1} 42.8 L ${20 - 4.8} 44.3 M ${20 + 6.4} 40.8 L ${20 + 5.3} 42.6 L ${20 + 6.2} 44.1`}
              fill="none"
              stroke={INK_CRACK}
              strokeWidth="0.85"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
    );
  };

  const renderBody = () => {
    switch (kind) {
      /* =====================================================================
         CAMPFIRE — Directly mirrors campfire.png (cracked stone baptismal
         brazier chalice, twin iron side sconces, dried-blood cross, ember fire)
         ===================================================================== */
      case 'campfire':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Fluted cracked stone chalice stem */}
            <path
              d="M 13.8 39.2 L 15.6 28.6 L 14.8 26.8 L 16.2 22.8 L 23.8 22.8 L 25.2 26.8 L 24.4 28.6 L 26.2 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Twin wrought-iron side candle sconces */}
            <path
              d="M 9.6 15.4 C 7.6 15.4, 6.2 16.8, 5.4 18.8 M 30.4 15.4 C 32.4 15.4, 33.8 16.8, 34.6 18.8"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            <path
              d="M 2.6 12.6 L 8.2 12.6 L 7.2 18.6 L 3.6 18.6 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M 31.8 12.6 L 37.4 12.6 L 36.4 18.6 L 32.8 18.6 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Wide weathered stone chalice bowl */}
            <path
              d="M 8.6 13.0 C 9.4 21.0, 13.4 24.6, 20 24.6 C 26.6 24.6, 30.6 21.0, 31.4 13.0 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Stone rim ellipse */}
            <ellipse
              cx="20"
              cy="12.8"
              rx="11.6"
              ry="3.0"
              fill={stoneLight}
              stroke={strokeInk}
              strokeWidth="1.65"
            />
            {!glowSilhouette && (
              <ellipse cx="20" cy="12.8" rx="8.8" ry="1.7" fill="#171211" stroke={INK_CRACK} strokeWidth="0.9" />
            )}
            {/* Smoldering blood-ember fire rising clearly out of the basin */}
            <path
              d="M 20 1.4 C 24.4 5.8, 26.2 9.4, 24.6 12.8 C 23.0 13.8, 17.0 13.8, 15.4 12.8 C 13.8 9.2, 15.8 6.4, 17.4 4.8 C 17.6 7.0, 18.5 7.4, 19.0 6.4 C 19.2 4.6, 19.4 3.0, 20 1.4 Z"
              fill={ember}
              stroke={strokeInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                <path
                  d="M 20 5.6 C 21.8 8.0, 22.5 10.4, 21.6 12.4 L 18.4 12.4 C 17.6 10.4, 18.4 8.0, 20 5.6 Z"
                  fill="#ffd28c"
                  opacity="0.86"
                />
                {/* Rust blotches & cracks on bowl and stem */}
                <path d="M 10.8 17.8 Q 14.2 19.6, 13.6 22.8 Q 10.6 21.0, 10.8 17.8 Z" fill={rust} opacity="0.72" />
                <path d="M 25.2 19.8 Q 28.4 18.2, 28.8 21.0 Q 26.6 23.2, 24.4 22.8 Z" fill={rust} opacity="0.74" />
                <path d="M 16.4 31.4 Q 18.4 33.8, 17.6 37.8 L 15.2 37.8 Z" fill={rust} opacity="0.62" />
                <path
                  d="M 14.4 27.6 L 25.6 27.6 M 24.2 15.2 L 23.0 18.2 L 25.4 20.2 M 16.4 31.0 L 18.6 33.4 L 17.4 36.8"
                  fill="none"
                  stroke={INK_CRACK}
                  strokeWidth="0.85"
                  strokeLinecap="round"
                />
                {/* Signature dried-blood crimson cross on chalice front */}
                <path
                  d="M 19.0 16.4 H 21.0 V 18.4 H 23.0 V 20.0 H 21.0 V 23.4 H 19.0 V 20.0 H 17.0 V 18.4 H 19.0 Z"
                  fill={blood}
                  stroke={INK}
                  strokeWidth="0.95"
                  strokeLinejoin="round"
                />
              </>
            )}
          </g>
        );

      /* =====================================================================
         BONELORD — Mirrors bonelordaltar.png (stepped dark crypt shrine,
         curved bone horns, central ossuary skull in spiked iron medallion)
         ===================================================================== */
      case 'bonelord':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Sweeping weathered bone horns flanking shrine */}
            <path
              d="M 11.4 17.8 C 4.8 15.2, 3.0 8.8, 6.2 3.2 C 7.4 8.2, 9.8 11.4, 13.6 13.0 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path
              d="M 28.6 17.8 C 35.2 15.2, 37.0 8.8, 33.8 3.2 C 32.6 8.2, 30.2 11.4, 26.4 13.0 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            {/* Cracked stepped dark stone shrine monolith */}
            <path
              d="M 9.6 39.2 L 10.6 13.4 L 13.2 10.4 L 26.8 10.4 L 29.4 13.4 L 30.4 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Spiked iron medallion frame */}
            <circle cx="20" cy="24.2" r="8.0" fill={iron} stroke={strokeInk} strokeWidth="1.6" />
            {/* Grimy weathered ossuary skull */}
            <path
              d="M 14.8 22.4 C 14.8 18.6, 17.0 17.0, 20 17.0 C 23.0 17.0, 25.2 18.6, 25.2 22.4 C 25.2 24.8, 23.8 26.2, 23.0 27.2 L 22.6 30.2 L 17.4 30.2 L 17.0 27.2 C 16.2 26.2, 14.8 24.8, 14.8 22.4 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                <circle cx="17.7" cy="23.2" r="1.7" fill={INK} />
                <circle cx="22.3" cy="23.2" r="1.7" fill={INK} />
                <polygon points="20,25.2 21.1,27.2 18.9,27.2" fill={INK} />
                <path d="M 18.5 28.4 V 30.0 M 20 28.4 V 30.0 M 21.5 28.4 V 30.0" stroke={INK} strokeWidth="0.9" />
                {/* Etched glowing occult ember runes on side columns & top */}
                <path d="M 13.2 12.2 H 26.8" stroke={ember} strokeWidth="1.35" strokeLinecap="round" opacity="0.88" />
                <path d="M 12.2 33.4 V 36.2 M 27.8 33.4 V 36.2" stroke={ember} strokeWidth="1.15" strokeLinecap="round" opacity="0.8" />
                <path d="M 11.4 16.2 L 13.0 18.6 M 28.4 30.4 L 26.8 32.8" stroke={INK_CRACK} strokeWidth="0.85" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         ANVIL — Mirrors anvil.png (heavy horned forged iron anvil atop
         riveted gothic stone block, glowing red summoning rune on top)
         ===================================================================== */
      case 'anvil':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Riveted dark gothic stone pedestal block */}
            <path
              d="M 11.4 39.2 L 12.4 25.4 L 27.6 25.4 L 28.6 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Heavy horned forged-iron anvil body */}
            <path
              d="M 2.8 14.4 L 30.6 14.4 L 36.4 16.2 L 33.2 20.4 L 28.0 21.6 L 26.6 26.2 L 13.4 26.2 L 12.4 21.4 C 8.4 21.2, 5.0 18.8, 2.8 14.4 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Glowing crimson summoning rune ring on top face */}
                <ellipse
                  cx="20.6"
                  cy="13.2"
                  rx="6.2"
                  ry="2.2"
                  fill="none"
                  stroke={ember}
                  strokeWidth="1.5"
                />
                <circle cx="20.6" cy="13.2" r="1.4" fill="#ff9e57" />
                {/* Chipped iron bevel + rust grime + carved cross */}
                <path d="M 5.4 15.6 H 29.6" stroke={RIM_CHALK} strokeWidth="0.75" opacity="0.45" />
                <path d="M 6.8 16.6 Q 10.6 17.8, 11.2 19.6 L 8.2 19.2 Z" fill={rust} opacity="0.7" />
                <path d="M 20 27.4 V 35.6 M 17.2 30.4 H 22.8" stroke={blood} strokeWidth="1.7" strokeLinecap="round" />
                <path d="M 13.8 27.4 L 15.2 30.0 L 14.2 32.8 M 26.2 33.0 L 24.4 35.4" stroke={INK_CRACK} strokeWidth="0.85" />
                {/* Glowing side runes */}
                <path d="M 15.2 20.6 L 16.6 23.4 M 24.8 20.6 L 23.4 23.4" stroke={ember} strokeWidth="1.15" strokeLinecap="round" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         ALTAR — Mirrors sacrifice.png (wide riveted stone sacrificial slab,
         twin corner candles, glowing circle-cross sigil, iron ritual blade)
         ===================================================================== */
      case 'altar':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Wide stone sacrificial altar table */}
            <path
              d="M 5.4 20.4 L 34.6 20.4 L 33.2 25.0 L 30.6 25.0 L 31.6 39.2 L 8.4 39.2 L 9.4 25.0 L 6.8 25.0 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Twin dripping tallow candles on altar corners */}
            <rect x="7.0" y="14.2" width="3.4" height="6.4" rx="0.7" fill={bone} stroke={strokeInk} strokeWidth="1.35" />
            <rect x="29.6" y="14.2" width="3.4" height="6.4" rx="0.7" fill={bone} stroke={strokeInk} strokeWidth="1.35" />
            {/* Forged blackened-iron ritual dagger plunged into center */}
            <path
              d="M 20 3.0 L 23.4 13.2 L 20 20.6 L 16.6 13.2 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M 14.2 12.6 H 25.8" stroke={strokeInk} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 14.8 12.6 H 25.2" stroke={rust} strokeWidth="1.4" strokeLinecap="round" />
            {!glowSilhouette && (
              <>
                {/* Candle flames */}
                <path d="M 8.7 10.6 C 9.8 12.2, 9.8 13.8, 8.7 14.0 C 7.6 13.8, 7.6 12.2, 8.7 10.6 Z" fill={ember} />
                <path d="M 31.3 10.6 C 32.4 12.2, 32.4 13.8, 31.3 14.0 C 30.2 13.8, 30.2 12.2, 31.3 10.6 Z" fill={ember} />
                {/* Blood pool on altar lip */}
                <path d="M 12.6 20.6 H 27.4 L 25.8 23.0 H 14.2 Z" fill={blood} opacity="0.88" />
                {/* Central circle-cross sigil directly from sacrifice.png */}
                <circle cx="20" cy="31.4" r="5.2" fill="#171312" stroke={strokeInk} strokeWidth="1.4" />
                <circle cx="20" cy="31.4" r="3.6" fill="none" stroke={ember} strokeWidth="1.3" />
                <path d="M 20 26.8 V 36.0 M 15.4 31.4 H 24.6" stroke={ember} strokeWidth="1.25" strokeLinecap="round" />
                <path d="M 10.2 27.6 L 12.0 30.4 M 29.8 33.4 L 27.8 35.8" stroke={INK_CRACK} strokeWidth="0.85" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         FLOCK — Zealot Black Ram bust with coiled weathered bone horns & cross
         ===================================================================== */
      case 'flock':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Cloaked dark shoulders */}
            <path
              d="M 10.4 39.2 C 11.4 30.8, 12.8 25.4, 14.0 22.6 L 26.0 22.6 C 27.2 25.4, 28.6 30.8, 29.6 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Heavy coiled weathered bone ram horns */}
            <path
              d="M 13.6 13.2 C 5.8 11.2, 3.8 19.6, 10.2 22.4 C 12.2 23.2, 13.4 20.6, 11.6 19.0 C 9.4 17.4, 10.4 15.4, 13.6 15.8 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path
              d="M 26.4 13.2 C 34.2 11.2, 36.2 19.6, 29.8 22.4 C 27.8 23.2, 26.6 20.6, 28.4 19.0 C 30.6 17.4, 29.6 15.4, 26.4 15.8 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            {/* Inked charcoal-obsidian ram skull head */}
            <path
              d="M 13.0 14.8 C 13.0 9.0, 16.0 6.8, 20 6.8 C 24.0 6.8, 27.0 9.0, 27.0 14.8 C 27.0 19.8, 24.0 24.8, 20 25.4 C 16.0 24.8, 13.0 19.8, 13.0 14.8 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Horn ridges */}
                <path d="M 7.8 15.4 L 9.8 16.8 M 7.6 18.8 L 9.8 19.0 M 32.2 15.4 L 30.2 16.8 M 32.4 18.8 L 30.2 19.0" stroke={INK_CRACK} strokeWidth="0.9" />
                {/* Piercing ember-amber eyes + carved blood cross on brow */}
                <ellipse cx="16.4" cy="17.2" rx="1.6" ry="1.15" fill="#ffad5c" stroke={INK} strokeWidth="0.7" />
                <ellipse cx="23.6" cy="17.2" rx="1.6" ry="1.15" fill="#ffad5c" stroke={INK} strokeWidth="0.7" />
                <path d="M 20 9.6 V 14.4 M 17.8 11.8 H 22.2" stroke={blood} strokeWidth="1.75" strokeLinecap="round" />
                <path d="M 14.4 28.6 L 16.6 35.4 M 25.6 28.6 L 23.4 35.4" stroke={INK_CRACK} strokeWidth="0.9" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         TOTEM — Grim hand-stitched weathered burlap poppet effigy
         ===================================================================== */
      case 'totem':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Stitched burlap poppet body */}
            <path
              d="M 14.8 39.2 L 15.8 27.8 L 8.2 22.8 L 10.4 19.0 L 16.0 21.6 L 16.0 17.0 L 24.0 17.0 L 24.0 21.6 L 29.6 19.0 L 31.8 22.8 L 24.2 27.8 L 25.2 39.2 L 21.2 39.2 L 20 32.2 L 18.8 39.2 Z"
              fill={wood}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Stuffed burlap head */}
            <circle cx="20" cy="11.2" r="6.4" fill={wood} stroke={strokeInk} strokeWidth="1.75" />
            {!glowSilhouette && (
              <>
                {/* Ritual iron pin sticking out of head */}
                <line x1="24.8" y1="7.4" x2="31.2" y2="3.4" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="31.4" cy="3.2" r="1.5" fill={blood} stroke={INK} strokeWidth="0.9" />
                {/* Cross-stitched X button eyes & mouth */}
                <path d="M 16.6 9.8 L 18.6 11.8 M 18.6 9.8 L 16.6 11.8" stroke={INK} strokeWidth="1.35" strokeLinecap="round" />
                <path d="M 21.4 9.8 L 23.4 11.8 M 23.4 9.8 L 21.4 11.8" stroke={INK} strokeWidth="1.35" strokeLinecap="round" />
                <path d="M 17.4 14.2 H 22.6 M 18.4 13.4 V 15.0 M 20 13.4 V 15.0 M 21.6 13.4 V 15.0" stroke={INK} strokeWidth="0.95" />
                {/* Sewn crimson patch heart + torso stitch marks */}
                <polygon points="20,21.4 23.2,24.8 20,28.2 16.8,24.8" fill={blood} stroke={INK} strokeWidth="1.15" />
                <path d="M 16.6 31.4 H 18.4 M 21.6 33.4 H 23.4" stroke={INK} strokeWidth="0.95" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         CARVING — Iron-hung stitched patchwork tribal banner effigy
         ===================================================================== */
      case 'carving':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Iron banner pole & crossbar */}
            <line x1="20" y1="3.4" x2="20" y2="39.2" stroke={strokeInk} strokeWidth="2.6" strokeLinecap="round" />
            <line x1="7.4" y1="8.4" x2="32.6" y2="8.4" stroke={strokeInk} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="8.0" y1="8.4" x2="32.0" y2="8.4" stroke={iron} strokeWidth="1.3" strokeLinecap="round" />
            {/* Tattered weathered hide patchwork banner */}
            <path
              d="M 10.0 9.0 L 30.0 9.0 L 29.4 29.2 L 24.4 33.6 L 20 37.6 L 15.6 32.8 L 10.6 29.6 Z"
              fill={wood}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                <path d="M 10.6 21.2 Q 14.6 23.0, 14.2 28.4 L 11.0 28.0 Z" fill={rust} opacity="0.65" />
                {/* Hand-stitched border thread */}
                <path
                  d="M 12.6 11.6 H 27.4 V 27.6 L 20 34.4 L 12.6 27.6 Z"
                  fill="none"
                  stroke={bone}
                  strokeWidth="0.95"
                  strokeDasharray="2.4 1.8"
                  opacity="0.72"
                />
                {/* Carved weathered bone & blood tribal crest */}
                <polygon points="20,14.2 25.0,21.0 20,27.8 15.0,21.0" fill={bone} stroke={INK} strokeWidth="1.3" />
                <polygon points="20,17.2 22.4,21.0 20,24.8 17.6,21.0" fill={blood} stroke={INK} strokeWidth="0.85" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         GOOBERT — Heavy inked iron & charred-wood wax seal stamp
         ===================================================================== */
      case 'goobert':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Heavy inked iron stamp platen */}
            <path
              d="M 9.0 24.6 L 31.0 24.6 L 32.4 38.6 L 7.6 38.6 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Turned wood & iron stamp knob handle */}
            <path
              d="M 16.0 24.6 C 16.6 19.2, 15.6 15.2, 13.8 11.6 C 13.0 7.6, 15.8 4.4, 20 4.4 C 24.2 4.4, 27.0 7.6, 26.2 11.6 C 24.4 15.2, 23.4 19.2, 24.0 24.6 Z"
              fill={wood}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Iron collar band */}
            <rect x="14.2" y="21.4" width="11.6" height="3.6" rx="0.8" fill={stoneLight} stroke={strokeInk} strokeWidth="1.5" />
            {!glowSilhouette && (
              <>
                {/* Oozing dark moss-verdigris occult ink cushion + drips */}
                <path
                  d="M 8.6 32.6 H 31.4 L 32.0 38.4 H 8.0 Z"
                  fill={moss}
                  stroke={INK}
                  strokeWidth="1.2"
                />
                <path
                  d="M 11.4 38.2 C 11.4 40.6, 13.4 40.6, 13.4 38.2 M 26.2 38.2 C 26.2 41.2, 28.4 41.2, 28.4 38.2"
                  fill={moss}
                  stroke={INK}
                  strokeWidth="1.15"
                />
                {/* Ink woodgrain + iron cracks */}
                <path d="M 18.2 7.8 C 17.6 11.2, 18.6 14.6, 18.2 19.2 M 21.8 8.4 C 22.4 12.2, 21.4 15.2, 21.8 19.0" stroke={INK_CRACK} strokeWidth="0.85" />
                <path d="M 11.4 26.8 L 13.4 29.8 M 28.6 26.4 L 26.6 29.4" stroke={INK_CRACK} strokeWidth="0.85" />
                <circle cx="20" cy="28.6" r="1.6" fill={blood} stroke={INK} strokeWidth="0.8" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         MYCOLOGIST — Conjoined stitched twin weathered ossuary skulls
         ===================================================================== */
      case 'mycologist':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Ragged dark stitched mantle */}
            <path
              d="M 9.6 39.2 C 10.8 31.2, 12.2 25.8, 13.4 22.4 L 26.6 22.4 C 27.8 25.8, 29.2 31.2, 30.4 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Left sculpted weathered ossuary skull */}
            <path
              d="M 7.6 13.2 C 7.6 8.2, 10.6 5.8, 14.4 5.8 C 17.8 5.8, 20.0 7.8, 20.0 11.4 L 20.0 21.8 L 11.4 21.8 L 10.8 18.8 C 9.2 17.8, 7.6 16.0, 7.6 13.2 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            {/* Right sculpted shadow-stone twin skull */}
            <path
              d="M 32.4 13.2 C 32.4 8.2, 29.4 5.8, 25.6 5.8 C 22.2 5.8, 20.0 7.8, 20.0 11.4 L 20.0 21.8 L 28.6 21.8 L 29.2 18.8 C 30.8 17.8, 32.4 16.0, 32.4 13.2 Z"
              fill={stoneLight}
              stroke={strokeInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Paired dark eye sockets & tooth ridges on both twin skulls */}
                <ellipse cx="11.6" cy="13.4" rx="1.65" ry="1.8" fill={INK} />
                <ellipse cx="16.4" cy="13.4" rx="1.35" ry="1.6" fill={INK} />
                <ellipse cx="23.6" cy="13.4" rx="1.35" ry="1.6" fill={INK} />
                <ellipse cx="28.4" cy="13.4" rx="1.65" ry="1.8" fill={INK} />
                <path d="M 13.2 19.2 V 21.6 M 15.8 19.2 V 21.6 M 24.2 19.2 V 21.6 M 26.8 19.2 V 21.6" stroke={INK} strokeWidth="0.95" />
                {/* Heavy vertical surgical suture seam + crimson cross stitches */}
                <line x1="20" y1="6.8" x2="20" y2="37.4" stroke={INK} strokeWidth="2.0" />
                {[10.2, 14.8, 19.2, 25.4, 30.4, 35.0].map((y) => (
                  <line
                    key={y}
                    x1="16.8"
                    y1={y}
                    x2="23.2"
                    y2={y}
                    stroke={blood}
                    strokeWidth="1.55"
                    strokeLinecap="round"
                  />
                ))}
              </>
            )}
          </g>
        );

      /* =====================================================================
         COST — Cracked iron reliquary spire cradling a heavy blood-drop relic
         ===================================================================== */
      case 'cost':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Spiked iron reliquary cradle & stem */}
            <path
              d="M 15.2 39.2 L 16.8 27.4 L 23.2 27.4 L 24.8 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M 9.6 22.0 L 13.8 28.4 L 26.2 28.4 L 30.4 22.0 L 27.4 24.8 L 12.6 24.8 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            {/* Heavy inked dried-blood offering drop */}
            <path
              d="M 20 3.6 C 20 3.6, 29.4 14.0, 29.4 20.6 C 29.4 26.2, 25.2 29.4, 20 29.4 C 14.8 29.4, 10.6 26.2, 10.6 20.6 C 10.6 14.0, 20 3.6, 20 3.6 Z"
              fill={blood}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Inked facet shading + subtle crimson rim highlight */}
                <path d="M 15.8 18.8 C 15.4 16.2, 16.8 13.2, 18.4 10.8" fill="none" stroke="#d95c4e" strokeWidth="1.35" strokeLinecap="round" opacity="0.72" />
                <path d="M 24.6 18.4 C 25.4 21.8, 24.0 25.4, 21.0 26.8" fill="none" stroke={INK} strokeWidth="1.15" strokeLinecap="round" opacity="0.65" />
                <path d="M 20 29.4 V 35.6" stroke={blood} strokeWidth="1.6" strokeLinecap="round" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         CAVE — Cracked gothic stone trial barrow archway + watching occult eye
         ===================================================================== */
      /* =====================================================================
         DUNGEON — Weathered stone catacomb archway with iron portcullis grate
      ===================================================================== */
      case 'dungeon':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Heavy stone archway pillars & lintel */}
            <path
              d="M 8.4 39.2 L 8.4 16.5 C 8.4 9.5, 13.5 5.6, 20 5.6 C 26.5 5.6, 31.6 9.5, 31.6 16.5 L 31.6 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Recessed dark tunnel mouth */}
            <path
              d="M 13.0 39.0 L 13.0 18.2 C 13.0 13.4, 16.1 10.6, 20 10.6 C 23.9 10.6, 27.0 13.4, 27.0 18.2 L 27.0 39.0 Z"
              fill={glowSilhouette ? stoneDark : '#0c0a0b'}
              stroke={strokeInk}
              strokeWidth="1.4"
            />
            {!glowSilhouette && (
              <>
                {/* Wrought-iron portcullis bars */}
                <line x1="16.5" y1="11.6" x2="16.5" y2="33.5" stroke={iron} strokeWidth="1.3" />
                <line x1="20.0" y1="10.8" x2="20.0" y2="33.5" stroke={iron} strokeWidth="1.3" />
                <line x1="23.5" y1="11.6" x2="23.5" y2="33.5" stroke={iron} strokeWidth="1.3" />
                <line x1="13.2" y1="19.5" x2="26.8" y2="19.5" stroke={iron} strokeWidth="1.2" />
                <line x1="13.2" y1="26.5" x2="26.8" y2="26.5" stroke={iron} strokeWidth="1.2" />
                {/* Keystone highlight */}
                <path
                  d="M 18.2 6.0 L 21.8 6.0 L 21.0 10.2 L 19.0 10.2 Z"
                  fill={stoneLight}
                  stroke={strokeInk}
                  strokeWidth="0.9"
                />
              </>
            )}
          </g>
        );

      case 'cave':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Pointed gothic stone barrow monolith */}
            <path
              d="M 7.8 39.2 L 8.8 19.6 C 9.8 10.8, 14.4 6.2, 20 5.4 C 25.6 6.2, 30.2 10.8, 31.2 19.6 L 32.2 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Rust blotches & masonry cracks */}
                <path d="M 9.2 28.4 Q 12.2 29.6, 12.6 35.4 L 9.0 35.8 Z" fill={rust} opacity="0.65" />
                <path d="M 11.4 14.8 L 14.6 16.2 M 28.6 16.0 L 25.4 17.6 M 20 6.0 V 10.8" stroke={INK_CRACK} strokeWidth="0.95" />
                {/* Abyssal pointed crypt doorway */}
                <path
                  d="M 13.0 39.2 L 13.6 22.8 C 14.0 16.4, 16.8 13.2, 20 12.6 C 23.2 13.2, 26.0 16.4, 26.4 22.8 L 27.0 39.2 Z"
                  fill="#060506"
                  stroke={INK}
                  strokeWidth="1.4"
                />
                {/* Watching occult eye in the abyss */}
                <path d="M 14.2 24.4 Q 20 18.8, 25.8 24.4 Q 20 30.0, 14.2 24.4 Z" fill={bonePale} stroke={INK} strokeWidth="1.05" />
                <circle cx="20" cy="24.4" r="2.6" fill={ember} stroke={INK} strokeWidth="0.8" />
                <ellipse cx="20" cy="24.4" rx="0.85" ry="2.2" fill={INK} />
              </>
            )}
          </g>
        );

      /* =====================================================================
         CHOICE — Three fanned tattered parchment occult cards in iron clasp
         ===================================================================== */
      case 'choice':
        return (
          <g>
            {renderStoneBase(true)}
            <g transform="rotate(-22 20 34)">
              <rect x="13.2" y="8.4" width="13.2" height="25.2" rx="1.2" fill={bone} stroke={strokeInk} strokeWidth="1.6" />
            </g>
            <g transform="rotate(22 20 34)">
              <rect x="13.2" y="8.4" width="13.2" height="25.2" rx="1.2" fill={bone} stroke={strokeInk} strokeWidth="1.6" />
            </g>
            <rect x="13.0" y="6.0" width="14.0" height="27.8" rx="1.2" fill={bonePale} stroke={strokeInk} strokeWidth="1.75" />
            {/* Forged iron card clamp at base */}
            <rect x="13.6" y="33.0" width="12.8" height="6.0" rx="0.8" fill={iron} stroke={strokeInk} strokeWidth="1.5" />
            {!glowSilhouette && (
              <>
                <rect x="15.0" y="8.2" width="10.0" height="22.8" fill="none" stroke={INK_CRACK} strokeWidth="0.75" opacity="0.65" />
                <polygon points="20,13.0 23.8,19.2 20,25.4 16.2,19.2" fill={blood} stroke={INK} strokeWidth="1.05" />
                <path d="M 13.8 11.4 L 16.0 12.6 M 26.2 25.8 L 24.0 27.0" stroke={INK_CRACK} strokeWidth="0.8" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         ITEMS — Heavy iron-strapped charred gothic reliquary chest
         ===================================================================== */
      case 'items':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Forged iron ring handle */}
            <path d="M 14.2 16.4 C 14.2 9.4, 25.8 9.4, 25.8 16.4" fill="none" stroke={strokeInk} strokeWidth="3.4" strokeLinecap="round" />
            <path d="M 14.2 16.4 C 14.2 9.4, 25.8 9.4, 25.8 16.4" fill="none" stroke={iron} strokeWidth="1.4" strokeLinecap="round" />
            {/* Arched gothic reliquary coffer */}
            <path
              d="M 8.2 17.6 C 12.0 14.6, 28.0 14.6, 31.8 17.6 L 32.6 38.6 L 7.4 38.6 Z"
              fill={wood}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Heavy riveted blackened-iron bands */}
                <rect x="11.4" y="16.2" width="3.2" height="22.2" fill={iron} stroke={INK} strokeWidth="1.15" />
                <rect x="25.4" y="16.2" width="3.2" height="22.2" fill={iron} stroke={INK} strokeWidth="1.15" />
                <line x1="8.0" y1="24.2" x2="32.0" y2="24.2" stroke={INK} strokeWidth="2.0" />
                {/* Iron lockplate + ember keyhole */}
                <path d="M 16.6 21.4 H 23.4 V 28.4 L 20 30.8 L 16.6 28.4 Z" fill={stoneLight} stroke={INK} strokeWidth="1.25" />
                <circle cx="20" cy="24.8" r="1.4" fill={ember} />
                <path d="M 20 25.4 L 19.2 28.4 H 20.8 Z" fill={ember} />
                <path d="M 8.6 31.6 Q 11.4 33.4, 11.2 37.2 L 8.2 37.6 Z" fill={rust} opacity="0.62" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         COMBAT — Crossed chipped forged blades behind scarred iron shield
         ===================================================================== */
      case 'combat':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Sharp pointed crossed forged-iron broadswords */}
            <path
              d="M 5.6 3.4 L 11.4 6.0 L 31.2 31.0 L 28.0 33.4 L 8.2 8.4 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M 34.4 3.4 L 28.6 6.0 L 8.8 31.0 L 12.0 33.4 L 31.8 8.4 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Forged crossguards & pommels at lower flanks */}
            <line x1="6.2" y1="27.8" x2="13.4" y2="33.4" stroke={strokeInk} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="33.8" y1="27.8" x2="26.6" y2="33.4" stroke={strokeInk} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="6.8" y1="28.3" x2="12.8" y2="32.9" stroke={rust} strokeWidth="1.2" strokeLinecap="round" />
            <line x1="33.2" y1="28.3" x2="27.2" y2="32.9" stroke={rust} strokeWidth="1.2" strokeLinecap="round" />
            {/* Riveted cracked gothic steel heater shield */}
            <path
              d="M 10.6 14.6 L 29.4 14.6 L 29.4 25.8 C 29.4 32.6, 24.8 36.8, 20 39.2 C 15.2 36.8, 10.6 32.6, 10.6 25.8 Z"
              fill={stoneLight}
              stroke={strokeInk}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                <path d="M 11.8 24.6 Q 15.4 26.6, 15.2 32.6 L 12.2 30.2 Z" fill={rust} opacity="0.58" />
                {/* Dried-blood cross on shield */}
                <path
                  d="M 18.4 17.8 H 21.6 V 22.6 H 26.2 V 25.8 H 21.6 V 34.4 H 18.4 V 25.8 H 13.8 V 22.6 H 18.4 Z"
                  fill={blood}
                  stroke={INK}
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
                {/* Battle notch crack */}
                <path d="M 27.8 17.8 L 24.4 20.0 L 25.6 21.6" fill="none" stroke={INK_CRACK} strokeWidth="1.0" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         ELITE COMBAT — Brutal spiked horned iron war-helm with glowing visor
         ===================================================================== */
      case 'elite_combat':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Sweeping weathered bone war-horns */}
            <path
              d="M 12.4 17.6 C 5.0 15.6, 3.0 8.6, 6.2 2.4 C 7.8 7.4, 10.4 10.8, 14.8 12.2 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M 27.6 17.6 C 35.0 15.6, 37.0 8.6, 33.8 2.4 C 32.2 7.4, 29.6 10.8, 25.2 12.2 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Armored iron pauldrons / bust */}
            <path
              d="M 9.2 39.2 C 10.6 30.4, 12.2 25.6, 13.8 22.6 L 26.2 22.6 C 27.8 25.6, 29.4 30.4, 30.8 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Jagged iron spiked war-crown */}
            <path
              d="M 12.8 10.6 L 14.8 4.4 L 17.8 8.8 L 20 2.6 L 22.2 8.8 L 25.2 4.4 L 27.2 10.6 Z"
              fill={blood}
              stroke={strokeInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Blackened-steel great-helm */}
            <path
              d="M 12.0 15.2 C 12.0 10.2, 15.4 7.8, 20 7.8 C 24.6 7.8, 28.0 10.2, 28.0 15.2 L 26.4 24.2 L 20 26.6 L 13.6 24.2 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Dark visor T-slit with glowing ember eyes */}
                <path d="M 14.2 16.4 H 25.8 L 25.0 18.6 H 21.2 V 24.0 H 18.8 V 18.6 H 15.0 Z" fill={INK} />
                <circle cx="16.8" cy="17.5" r="1.25" fill={ember} />
                <circle cx="23.2" cy="17.5" r="1.25" fill={ember} />
                {/* Chest blood sigil + armor cracks */}
                <polygon points="20,28.2 23.6,32.4 20,36.6 16.4,32.4" fill={blood} stroke={INK} strokeWidth="1.05" />
                <path d="M 14.0 11.8 L 16.6 14.0 M 26.0 11.8 L 23.8 13.8" stroke={INK_CRACK} strokeWidth="0.9" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         BOSS 1: THE WEAVER — Hooded arachnid seamstress with shears, spindle,
         multiple spindly weaving arms & cobweb silk threads (mirrors weaver.png)
         ===================================================================== */
      case 'boss_weaver':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Spindly arachnid limbs & shoulder spikes fanning from the cloak */}
            <path
              d="M 13.8 17.4 L 7.4 12.0 L 10.6 5.2 M 26.2 17.4 L 32.6 12.4 L 30.8 6.4"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <path
                d="M 13.8 17.4 L 7.4 12.0 L 10.6 5.2 M 26.2 17.4 L 32.6 12.4 L 30.8 6.4"
                fill="none"
                stroke={stoneLight}
                strokeWidth="0.95"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {/* Mid-left arm holding pointed wooden thread spindle */}
            <path
              d="M 13.2 21.8 L 6.0 19.2"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {!glowSilhouette && (
              <path d="M 13.2 21.8 L 6.0 19.2" fill="none" stroke={stoneLight} strokeWidth="0.85" strokeLinecap="round" />
            )}
            <path
              d="M 1.8 14.0 L 7.6 18.8 L 9.8 24.4 L 5.4 20.6 Z"
              fill={wood}
              stroke={strokeInk}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            {/* Mid-right arm wielding open forged-iron tailor shears */}
            <path
              d="M 26.8 21.8 L 32.4 18.8"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {!glowSilhouette && (
              <path d="M 26.8 21.8 L 32.4 18.8" fill="none" stroke={stoneLight} strokeWidth="0.85" strokeLinecap="round" />
            )}
            <path
              d="M 32.2 18.8 L 36.2 11.4 L 34.0 18.2 L 39.0 15.0 L 33.4 19.8 Z"
              fill={bonePale}
              stroke={strokeInk}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            {/* Lower jagged spider-leg cloak claws gripping plinth */}
            <path
              d="M 12.2 33.4 L 7.6 35.6 L 6.8 40.4 M 27.8 33.4 L 32.4 35.6 L 33.2 40.4"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <path
                d="M 12.2 33.4 L 7.6 35.6 L 6.8 40.4 M 27.8 33.4 L 32.4 35.6 L 33.2 40.4"
                fill="none"
                stroke={stoneLight}
                strokeWidth="0.85"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {/* Tattered hooded cloak silhouette */}
            <path
              d="M 10.6 39.2 L 12.6 25.0 L 11.6 17.6 C 12.4 12.8, 15.2 9.4, 20 8.0 C 24.8 9.4, 27.6 12.8, 28.4 17.6 L 27.4 25.0 L 29.4 39.2 L 24.8 36.4 L 22.0 39.4 L 20 35.8 L 18.0 39.4 L 15.2 36.4 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Delicate pale cobweb strands across upper limbs */}
                <path
                  d="M 10.4 8.0 Q 14.4 10.8, 16.4 11.4 M 30.8 8.4 Q 26.2 11.4, 24.0 11.6 M 6.4 18.8 Q 10.4 24.6, 12.2 28.4"
                  fill="none"
                  stroke={bonePale}
                  strokeWidth="0.8"
                  opacity="0.72"
                />
                {/* Deep hollow cowl with 4 glowing crimson spider-loom eyes */}
                <path
                  d="M 15.6 15.2 C 15.6 11.0, 17.4 9.6, 20 9.6 C 22.6 9.6, 24.4 11.0, 24.4 15.2 C 24.4 18.2, 22.4 20.6, 20 21.0 C 17.6 20.6, 15.6 18.2, 15.6 15.2 Z"
                  fill={INK}
                />
                <circle cx="18.2" cy="14.6" r="1.15" fill={ember} />
                <circle cx="21.8" cy="14.6" r="1.15" fill={ember} />
                <circle cx="17.2" cy="16.8" r="0.8" fill={blood} />
                <circle cx="22.8" cy="16.8" r="0.8" fill={blood} />
                {/* Crimson thread wound on spindle & draped web collar */}
                <path d="M 4.4 16.8 L 7.6 19.6" stroke={blood} strokeWidth="1.8" strokeLinecap="round" />
                <path d="M 15.4 21.6 Q 20 25.0, 24.6 21.6 M 16.4 24.6 Q 20 27.6, 23.6 24.6" fill="none" stroke={RIM_CHALK} strokeWidth="0.75" opacity="0.58" />
                <polygon points="20,26.8 22.8,30.2 20,33.6 17.2,30.2" fill={blood} stroke={INK} strokeWidth="1.0" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         BOSS 2: THE ZEALOT — Tall pointed inquisitor miter, barbed iron
         thorn-halo, crooked cross-staff with tattered crimson banner & censer
         (mirrors zealot.png)
         ===================================================================== */
      case 'boss_zealot':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Barbed iron thorn-halo behind the mitre */}
            <circle cx="20.6" cy="10.8" r="7.4" fill="none" stroke={strokeInk} strokeWidth="2.4" />
            <path
              d="M 20.6 1.6 V 4.2 M 13.8 5.2 L 15.6 6.8 M 27.4 5.2 L 25.6 6.8 M 11.4 10.8 H 13.6 M 27.6 10.8 H 29.8"
              stroke={strokeInk}
              strokeWidth="2.0"
              strokeLinecap="round"
            />
            {!glowSilhouette && (
              <>
                <circle cx="20.6" cy="10.8" r="7.4" fill="none" stroke={stoneLight} strokeWidth="0.95" />
                <path
                  d="M 20.6 1.8 V 4.2 M 14.0 5.4 L 15.6 6.8 M 27.2 5.4 L 25.6 6.8 M 11.6 10.8 H 13.6 M 27.6 10.8 H 29.6"
                  stroke={stoneLight}
                  strokeWidth="0.75"
                  strokeLinecap="round"
                />
              </>
            )}
            {/* Spiked iron shoulder reliquary prongs */}
            <path
              d="M 14.6 19.6 L 11.4 14.6 M 26.4 19.6 L 30.2 14.0 M 28.4 20.2 L 32.6 16.2"
              stroke={strokeInk}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            {!glowSilhouette && (
              <path
                d="M 14.6 19.6 L 11.4 14.6 M 26.4 19.6 L 30.2 14.0 M 28.4 20.2 L 32.6 16.2"
                stroke={stoneLight}
                strokeWidth="0.75"
                strokeLinecap="round"
              />
            )}
            {/* Tall pulpit cassock & ragged clerical cloak */}
            <path
              d="M 11.2 39.2 L 12.8 22.4 L 15.2 18.8 L 26.0 18.8 L 28.8 22.6 L 30.0 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Tall pointed gothic inquisitor miter */}
            <path
              d="M 15.6 14.8 L 16.2 7.2 L 20.6 2.6 L 25.0 7.2 L 25.6 14.8 Z"
              fill={stoneLight}
              stroke={strokeInk}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Crooked wooden & iron cross-staff on left side */}
            <path
              d="M 7.2 3.2 L 9.8 39.4 M 3.0 8.2 L 12.6 7.4"
              stroke={strokeInk}
              strokeWidth="2.9"
              strokeLinecap="round"
            />
            {!glowSilhouette && (
              <path
                d="M 7.2 3.4 L 9.8 39.2 M 3.2 8.2 L 12.4 7.4"
                stroke={wood}
                strokeWidth="1.15"
                strokeLinecap="round"
              />
            )}
            <path
              d="M 4.4 8.2 L 11.2 7.6 L 10.4 18.4 L 7.6 15.6 L 5.0 19.4 Z"
              fill={blood}
              stroke={strokeInk}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            {/* Swinging chained iron censer on right */}
            <path d="M 29.4 23.6 L 33.8 22.2 L 33.8 30.0" fill="none" stroke={strokeInk} strokeWidth="2.0" strokeLinecap="round" />
            {!glowSilhouette && (
              <path d="M 29.4 23.6 L 33.8 22.2 L 33.8 30.0" fill="none" stroke={RIM_CHALK} strokeWidth="0.7" strokeDasharray="1.8 1.2" strokeLinecap="round" />
            )}
            <path
              d="M 30.8 30.2 H 36.8 L 35.6 34.8 L 33.8 36.2 L 32.0 34.8 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Dried-blood cross etched on mitre brow */}
                <path d="M 20.6 5.4 V 11.6 M 18.4 8.2 H 22.8" stroke={blood} strokeWidth="1.55" strokeLinecap="round" />
                {/* Abyssal hood shadow under mitre with piercing ember fanatic eyes */}
                <path
                  d="M 16.2 15.2 C 16.2 13.8, 17.8 13.0, 20.6 13.0 C 23.4 13.0, 25.0 13.8, 25.0 15.2 C 25.0 18.2, 23.2 20.4, 20.6 20.8 C 18.0 20.4, 16.2 18.2, 16.2 15.2 Z"
                  fill={INK}
                />
                <circle cx="18.8" cy="16.4" r="1.15" fill={ember} />
                <circle cx="22.4" cy="16.4" r="1.15" fill={ember} />
                {/* Crimson clerical stole & glowing censer coal */}
                <path d="M 16.4 21.8 L 15.4 37.2 M 24.8 21.8 L 25.8 37.2" stroke={blood} strokeWidth="2.1" strokeLinecap="round" />
                <path d="M 20.6 23.0 V 29.2 M 18.6 25.4 H 22.6" stroke={bonePale} strokeWidth="1.15" strokeLinecap="round" />
                <circle cx="33.8" cy="32.4" r="1.15" fill={ember} />
              </>
            )}
          </g>
        );

      /* =====================================================================
         BOSS 3: THE BEGOTTEN — Cocked tattered Victorian top-hat sprouting
         gnarled thorny dead-tree branches & Victorian frock-coat
         (mirrors begotten.png)
         ===================================================================== */
      case 'boss_begotten':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Gnarled thorny dead-tree branches erupting from hat & shoulders */}
            <path
              d="M 13.0 11.4 L 6.4 7.4 L 3.4 8.4 M 6.4 7.4 L 5.6 3.6 M 17.8 6.4 L 16.6 1.8 M 22.4 8.6 L 26.8 4.4 L 28.4 2.0 M 12.2 22.8 L 5.2 20.0 L 2.8 16.8 M 27.6 22.2 L 34.4 17.8 L 36.6 14.0 M 34.4 17.8 L 37.2 19.6"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <path
                d="M 13.0 11.4 L 6.4 7.4 L 3.4 8.4 M 6.4 7.4 L 5.6 3.6 M 17.8 6.4 L 16.6 1.8 M 22.4 8.6 L 26.8 4.4 L 28.4 2.0 M 12.2 22.8 L 5.2 20.0 L 2.8 16.8 M 27.6 22.2 L 34.4 17.8 L 36.6 14.0 M 34.4 17.8 L 37.2 19.6"
                fill="none"
                stroke={wood}
                strokeWidth="0.95"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {/* Tattered Victorian frock-coat & wide coattails */}
            <path
              d="M 9.8 39.2 L 12.4 25.4 L 13.2 20.6 L 26.8 20.6 L 28.2 25.8 L 31.2 39.2 L 24.4 37.0 L 20 39.2 L 15.6 37.0 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Shadowed hollow child head beneath tilted top-hat */}
            <circle cx="20.4" cy="16.2" r="5.4" fill={INK} stroke={strokeInk} strokeWidth="1.65" />
            {/* Iconic tilted Victorian top-hat */}
            <g transform="rotate(-18 18.6 10.6)">
              <path
                d="M 11.4 12.4 L 13.0 3.2 L 24.4 3.2 L 25.8 12.4 Z"
                fill={iron}
                stroke={strokeInk}
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <ellipse cx="18.6" cy="12.6" rx="10.2" ry="2.2" fill={stoneLight} stroke={strokeInk} strokeWidth="1.65" />
              {!glowSilhouette && (
                <>
                  {/* Dried-blood ribbon hatband */}
                  <path d="M 11.8 10.4 H 25.4" stroke={blood} strokeWidth="2.1" />
                  <path d="M 14.2 5.2 L 15.8 8.2" stroke={RIM_CHALK} strokeWidth="0.7" opacity="0.45" />
                </>
              )}
            </g>
            {!glowSilhouette && (
              <>
                {/* Eerie hollow child eyes beneath the brim */}
                <circle cx="18.6" cy="16.6" r="1.2" fill={ember} />
                <circle cx="22.8" cy="16.2" r="1.2" fill={ember} />
                {/* Pale tattered Victorian ruffled cravat & brass/rust coat buttons */}
                <path
                  d="M 17.6 21.4 L 22.8 21.4 L 21.6 26.8 L 20 28.2 L 18.4 26.8 Z"
                  fill={bone}
                  stroke={INK}
                  strokeWidth="1.0"
                  strokeLinejoin="round"
                />
                <circle cx="20" cy="30.6" r="1.05" fill={rust} stroke={INK} strokeWidth="0.65" />
                <circle cx="20" cy="34.2" r="1.05" fill={rust} stroke={INK} strokeWidth="0.65" />
                {/* Thorny bramble accent curling over lapel */}
                <path d="M 12.4 26.8 Q 16.0 29.0, 14.8 33.4 M 27.8 27.0 Q 24.6 30.2, 26.2 34.4" fill="none" stroke={INK_CRACK} strokeWidth="0.95" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         BOSS 4: THE BONE LORD — Towering hooded ossuary sovereign crowned with
         massive branching bone antlers, rib-like shoulder prongs & heavy chains
         (mirrors bonelord.png; also default fallback for generic 'boss')
         ===================================================================== */
      case 'boss_bonelord':
      case 'boss':
        return (
          <g>
            {renderStoneBase(true)}
            {/* Massive multi-tined branching weathered-bone stag antlers */}
            <path
              d="M 15.4 13.0 C 9.2 12.2, 4.4 8.2, 4.2 2.4 C 6.2 6.0, 9.2 8.2, 13.6 9.4 M 9.0 9.6 L 9.8 3.6 M 12.2 10.6 L 13.8 5.2"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 15.4 13.0 C 9.2 12.2, 4.4 8.2, 4.2 2.4 M 9.0 9.6 L 9.8 3.6 M 12.2 10.6 L 13.8 5.2"
              fill="none"
              stroke={bonePale}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M 24.6 13.0 C 30.8 12.2, 35.6 8.2, 35.8 2.4 C 33.8 6.0, 30.8 8.2, 26.4 9.4 M 31.0 9.6 L 30.2 3.6 M 27.8 10.6 L 26.2 5.2"
              fill="none"
              stroke={strokeInk}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 24.6 13.0 C 30.8 12.2, 35.6 8.2, 35.8 2.4 M 31.0 9.6 L 30.2 3.6 M 27.8 10.6 L 26.2 5.2"
              fill="none"
              stroke={bonePale}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Curved bone rib-like shoulder prongs */}
            <path
              d="M 11.4 22.4 C 6.8 20.6, 4.6 17.6, 3.8 14.4 C 6.6 16.4, 9.4 18.0, 12.8 18.8 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M 28.6 22.4 C 33.2 20.6, 35.4 17.6, 36.2 14.4 C 33.4 16.4, 30.6 18.0, 27.2 18.8 Z"
              fill={bone}
              stroke={strokeInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Towering hooded dark ossuary robes */}
            <path
              d="M 8.8 39.2 L 10.6 24.2 C 11.4 20.4, 13.0 18.2, 14.2 16.8 C 14.2 11.2, 16.8 7.6, 20 6.8 C 23.2 7.6, 25.8 11.2, 25.8 16.8 C 27.0 18.2, 28.6 20.4, 29.4 24.2 L 31.2 39.2 Z"
              fill={iron}
              stroke={strokeInk}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Pitch-black abyssal cowl opening & smoldering crimson-ember eyes */}
                <path
                  d="M 15.6 15.6 C 15.6 11.4, 17.4 9.6, 20 9.6 C 22.6 9.6, 24.4 11.4, 24.4 15.6 C 24.4 18.6, 22.6 21.2, 20 21.8 C 17.4 21.2, 15.6 18.6, 15.6 15.6 Z"
                  fill={INK}
                />
                <circle cx="18.0" cy="15.8" r="1.4" fill={ember} />
                <circle cx="22.0" cy="15.8" r="1.4" fill={ember} />
                <circle cx="18.0" cy="15.6" r="0.55" fill="#fff0c8" />
                <circle cx="22.0" cy="15.6" r="0.55" fill="#fff0c8" />
                {/* Heavy draped iron chains & bone ossuary clasp */}
                <path
                  d="M 11.4 27.6 Q 20 31.4, 28.6 27.6 M 10.6 33.4 Q 20 36.8, 29.4 33.4"
                  fill="none"
                  stroke={RIM_CHALK}
                  strokeWidth="1.25"
                  strokeDasharray="2.4 1.6"
                  opacity="0.72"
                />
                <circle cx="20" cy="27.4" r="2.8" fill={bone} stroke={INK} strokeWidth="1.2" />
                <circle cx="20" cy="27.4" r="1.15" fill={blood} />
              </>
            )}
          </g>
        );

      /* =====================================================================
         PLAYER — Cloaked weathered-bone Pilgrim pawn (high contrast vs stone)
         ===================================================================== */
      case 'player':
        return (
          <g>
            {renderStoneBase(false)}
            {/* Cloaked weathered-bone wanderer body */}
            <path
              d="M 11.2 39.2 C 12.6 30.2, 14.4 23.6, 15.8 19.6 L 24.2 19.6 C 25.6 23.6, 27.4 30.2, 28.8 39.2 Z"
              fill={bonePale}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {/* Iron shoulder cowl collar */}
            <ellipse cx="20" cy="19.6" rx="6.0" ry="2.1" fill={iron} stroke={strokeInk} strokeWidth="1.5" />
            {/* Hooded bone finial head */}
            <path
              d="M 13.4 13.4 C 13.4 7.6, 16.8 4.6, 20 4.2 C 23.2 4.6, 26.6 7.6, 26.6 13.4 C 26.6 16.8, 24.0 19.0, 20 19.0 C 16.0 19.0, 13.4 16.8, 13.4 13.4 Z"
              fill={bonePale}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Deep shadowed hood opening + twin pale eye pinpoints */}
                <path d="M 16.2 12.8 C 16.2 9.4, 18.0 7.8, 20 7.8 C 22.0 7.8, 23.8 9.4, 23.8 12.8 C 23.8 15.2, 22.0 16.8, 20 16.8 C 18.0 16.8, 16.2 15.2, 16.2 12.8 Z" fill={INK} />
                <circle cx="18.3" cy="12.6" r="0.95" fill="#ffd9a0" />
                <circle cx="21.7" cy="12.6" r="0.95" fill="#ffd9a0" />
                {/* Inked robe drapery folds + crimson cloak brooch */}
                <path d="M 16.4 23.4 L 15.0 36.8 M 23.6 23.4 L 25.0 36.8" stroke={INK_CRACK} strokeWidth="0.95" />
                <polygon points="20,24.6 23.0,28.2 20,31.8 17.0,28.2" fill={blood} stroke={INK} strokeWidth="1.05" />
                <circle cx="20" cy="28.2" r="1.0" fill="#ffad5c" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         START — Cracked Gothic Waystone Obelisk with etched compass-cross
         ===================================================================== */
      case 'start':
        return (
          <g>
            {renderStoneBase(false)}
            <path
              d="M 12.4 39.2 L 14.4 13.8 L 20 5.4 L 25.6 13.8 L 27.6 39.2 Z"
              fill={stoneLight}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                <path d="M 13.6 30.4 Q 17.0 31.8, 16.6 37.8 L 13.2 38.0 Z" fill={rust} opacity="0.65" />
                <path d="M 24.4 20.6 L 21.8 23.2 L 23.4 25.4 M 15.2 17.4 L 17.8 19.6" fill="none" stroke={INK_CRACK} strokeWidth="0.9" />
                {/* Carved compass-cross waymarker */}
                <path d="M 20 12.8 V 25.0 M 15.4 18.2 H 24.6" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
                <path d="M 20 13.6 V 24.2 M 16.2 18.2 H 23.8" stroke={blood} strokeWidth="1.15" strokeLinecap="round" />
                <circle cx="20" cy="18.2" r="1.5" fill={ember} stroke={INK} strokeWidth="0.7" />
              </>
            )}
          </g>
        );

      /* =====================================================================
         OBSCURED — Chained cracked obsidian monolith with carved ? glyph
         ===================================================================== */
      case 'obscured':
      default:
        return (
          <g>
            {renderStoneBase(false)}
            <path
              d="M 11.4 39.2 L 13.2 14.0 L 20 7.6 L 26.8 14.0 L 28.6 39.2 Z"
              fill={stoneDark}
              stroke={strokeInk}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            {!glowSilhouette && (
              <>
                {/* Crossed iron chains */}
                <path d="M 12.4 17.8 L 27.6 34.4 M 27.6 17.8 L 12.4 34.4" stroke={INK} strokeWidth="2.4" strokeDasharray="3.2 1.8" opacity="0.72" />
                <text
                  x="20"
                  y="29.4"
                  textAnchor="middle"
                  fontSize="14.5"
                  fontFamily="Cinzel, serif"
                  fontWeight="800"
                  fill={bonePale}
                  stroke={INK}
                  strokeWidth="0.9"
                  paintOrder="stroke"
                >
                  ?
                </text>
              </>
            )}
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 40 48"
      className={`${className} overflow-visible`}
      aria-hidden="true"
    >
      {renderBody()}
    </svg>
  );
};

export default MapFigurineToken;
