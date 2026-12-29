import React, { useRef } from 'react';
import type { CardDef } from '../data/gameData';
import { ARCH, getCardArtStyle, getCardShadowStyle } from '../data/cardArtLayout';
import type { ArtLook } from '../utils/cardArtPaint';
import { useArtLook } from '../utils/cardArtLooks';
import { MOVEMENT_CRESTS, artFacesLeft, getMoveDir } from '../engine/gameRules';
import { ALL_CARD_LOOKUP, RARE_CARD_NAMES, RARE_FRAME_ONLY_NAMES, SIGIL_DESCRIPTIONS, SIGIL_MAPPING, getCardArtUrl, getSigilArtUrl, toAssetSlug , getCardDisplayName, getSigilDisplayName , cardMatchesTribe, TRIBE_EMBROIDERY } from '../data/gameData';

/** The tribes carved into a card's arch. Creatures without a tribe have a bare arch. */
function getTribeMarks(card: CardDef): string[] {
  const tribes = [card.class, ...(card.extraClasses || [])];
  if (tribes.includes('ALL Classes')) return ['ALL Classes'];
  return [...new Set<string>(tribes)].filter((t) => TRIBE_EMBROIDERY[t]).slice(0, 3);
}

/**
 * Keystones set in the crown of the stone arch, each with a tribe's effigy emblem cut into it.
 * The art is baked at the card frame's own 250x364 resolution and placed in frame pixels: the
 * arch is centred on x = 124.5, not on the middle of the card.
 */
const FRAME_W = 250;
const FRAME_H = 364;
const ARCH_CENTRE = 124.5;
const KEYSTONE = { w: 39, h: 42, top: 56, spacing: 37 };
/** The painted recess of the stone arch: art_bg.webp lies under the frame and is cut to its opening. */
const ARCH_BOX: React.CSSProperties = {
  left: `${(ARCH.x / FRAME_W) * 100}%`,
  top: `${(ARCH.y / FRAME_H) * 100}%`,
  width: `${(ARCH.w / FRAME_W) * 100}%`,
  height: `${(ARCH.h / FRAME_H) * 100}%`,
};
/** Creatures are cut off where the painting is: at the opening of the stone frame. */
const ARCH_CLIP = 'inset(2.1% 1.1% 1.6% 1.1% round 50% 50% 0 0 / 44% 44% 0 0)';

const TribeKeystones: React.FC<{ tribes: string[]; base: string }> = ({ tribes, base }) => (
  <>
    {tribes.map((tribe, i) => (
      <img
        key={tribe}
        data-tribe-mark={tribe}
        src={`${base}/assets/cardbases/keystones/${tribe === 'ALL Classes' ? 'all' : tribe.toLowerCase()}.png`}
        alt=""
        draggable={false}
        className="absolute z-10 max-w-none pointer-events-none select-none"
        style={{
          left: `${((ARCH_CENTRE + (i - (tribes.length - 1) / 2) * KEYSTONE.spacing - KEYSTONE.w / 2) / FRAME_W) * 100}%`,
          top: `${(KEYSTONE.top / FRAME_H) * 100}%`,
          width: `${(KEYSTONE.w / FRAME_W) * 100}%`,
          height: `${(KEYSTONE.h / FRAME_H) * 100}%`,
        }}
      />
    ))}
  </>
);

/** What a card's frame says was done to the creature in it. The order is the frames' own, in CardViewInner. */
export const getArtLook = (card: CardDef, hasMoreSigils: (card: CardDef) => boolean): ArtLook | null =>
  card.isMycologistCombined ? 'sewn' : card.isGoobertClone ? 'clone' : hasMoreSigils(card) ? 'crest' : null;

export const getArchBackdropUrl = (base: string): string => `${base}/assets/cardbases/art_bg.webp`;

/** The painted recess behind the creature. Until a changed one is painted, the frame's own dark shows for a moment. */
const ArchBackdrop: React.FC<{ base: string; look: ArtLook | null }> = ({ base, look }) => {
  const src = useArtLook(getArchBackdropUrl(base), look);
  if (!src) return null;
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      data-art-look={look ?? undefined}
      className="absolute z-10 max-w-none pointer-events-none select-none"
      style={ARCH_BOX}
    />
  );
};

/** A creature's picture as its card's frame would have it: plain, cloned, crested or sewn. */
const CreatureArt: React.FC<Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> & { url: string; look: ArtLook | null }> = ({ url, look, ...rest }) => {
  const src = useArtLook(url, look);
  return src ? <img {...rest} src={src} /> : null;
};

export type RenderCardOptions = {
isSelected?: boolean;
      isMarkedSacrifice?: boolean;
      isOpponent?: boolean;
      laneIndex?: number;
      isClickable?: boolean;
      onClick?: () => void;
      customScale?: string;
      showCost?: boolean;
      isAttacking?: boolean;
      attackDirection?: 'left' | 'right' | 'straight';
      isAirborneAttack?: boolean;
      isDirectAttack?: boolean;
      isDamaged?: boolean;
      damagePower?: number;
      isDestroyed?: boolean;
	  isSacrificing?: boolean;
      isSigilJittering?: boolean;
      isHpFlashing?: boolean;
      isDroppingQueue?: boolean;
      isDefending?: boolean;
      isZeroPowerShaking?: boolean;
      isQueue?: boolean;
      disableHoverScale?: boolean;
};

export interface CardViewProps {
  card: CardDef | null;
  options?: RenderCardOptions;
  screen: string;
  phase: string;
  activeTotem: any;
  bossTotem: any;
  playerBoard: (CardDef | null)[];
  enemyBoard: (CardDef | null)[];
  evolvingCards: any[];
  lateralMovements: Record<string, any>;
  summonedCardIds: Set<string>;
  evolvePhase: string | null;
  isSummoningFlag: boolean;
  lateralDeltaVal: any;
  BASE: any;
  getCardAttack: any;
  hasMoreSigilsThanOriginal: any;
  isCardNamed: any;
  setSigilDetailModal: any;
}

function CardViewInner({
  card,
  options,
  screen,
  phase,
  activeTotem,
  bossTotem,
  playerBoard,
  enemyBoard,
  evolvingCards,
  lateralMovements,
  summonedCardIds,
  BASE,
  getCardAttack,
  hasMoreSigilsThanOriginal,
  isCardNamed,
  setSigilDetailModal
}: CardViewProps) {
  const onClickRef = useRef(options?.onClick);
  onClickRef.current = options?.onClick;

    if (!card) return null;

    const isPlayer = !options?.isOpponent;
    const laneIndex = options?.laneIndex;

    // 1. Waterborne states
    const isWaterborne = card.sigils?.includes('Waterborne') || false;
    // Submerges strictly during the opponent's attack phase
    const isSubmergedActive =
      isWaterborne &&
      laneIndex !== undefined &&
      (options?.isOpponent ? phase !== 'ENEMY' : phase === 'ENEMY');

    // 2. Totem logic (active battle screen: player totem & boss/encounter totem)
    const hasAlreadyEvolved = Boolean((card as any).hasEvolved || card.name.startsWith('Elder '));
    const isPlayerTotemAffected =
      screen === 'DUEL' &&
      isPlayer &&
      !!(activeTotem?.head && activeTotem?.body && cardMatchesTribe(card, activeTotem.head)) &&
      !(activeTotem.body === 'Fledgling' && hasAlreadyEvolved);
    const isBossTotemAffected =
      screen === 'DUEL' &&
      !isPlayer &&
      !!(bossTotem?.class && cardMatchesTribe(card, bossTotem.class)) &&
      !(bossTotem.sigil === 'Fledgling' && hasAlreadyEvolved);
    const isTotemAffected = isPlayerTotemAffected || isBossTotemAffected;

    if (isPlayerTotemAffected && activeTotem.body && !card.sigils.includes(activeTotem.body)) {
      card.sigils = [...card.sigils, activeTotem.body];
    }
    if (isBossTotemAffected && bossTotem?.sigil && !card.sigils.includes(bossTotem.sigil)) {
      card.sigils = [...card.sigils, bossTotem.sigil];
    }

    // 3. Attack numbers
    const hasShadow = card.sigils?.includes('Shadow');
    const displayAttack = screen !== 'DUEL'
      ? (card.attack || 0)
      : !options?.isQueue && laneIndex !== undefined
        ? getCardAttack(card, laneIndex, isPlayer)
        : getCardAttack(card);
    const baseStatCompare = card.attack || 0;
    const isBuffed = baseStatCompare < displayAttack;
    const isDebuffed = baseStatCompare > displayAttack;

    let isStinkyDebuffed = false;
    if (!options?.isQueue && laneIndex !== undefined) {
      const oppBoard = isPlayer ? enemyBoard : playerBoard;
      const oppCard = oppBoard[laneIndex] || oppBoard.find(c => c?.isMassive);
      if (oppCard?.sigils.includes('Stinky') && !card.sigils.includes('Made of Stone')) {
        isStinkyDebuffed = true;
      }
    }

    // 4. Alpha-hugging drop-shadow styling (submerged & goobert cards carry natural paper drops, no neon aura)
    let borderStyle = isTotemAffected
      ? '[filter:drop-shadow(0_0_2px_#93c5fd)_drop-shadow(0_0_5px_#3b82f6)_drop-shadow(0_0_10px_rgba(29,78,216,0.85))]'
      : options?.isOpponent
          ? '[filter:drop-shadow(0_4px_8px_rgba(0,0,0,0.85))] hover:[filter:drop-shadow(0_6px_12px_rgba(185,28,28,0.5))]'
          : '[filter:drop-shadow(0_4px_8px_rgba(0,0,0,0.85))] hover:[filter:drop-shadow(0_6px_14px_rgba(217,119,6,0.4))]';

    if (options?.isSelected) {
      borderStyle = options?.disableHoverScale
        ? '[filter:drop-shadow(0_0_3px_#fef08a)_drop-shadow(0_0_8px_#eab308)_drop-shadow(0_0_16px_rgba(217,119,6,0.85))] z-40 brightness-105'
        : '[filter:drop-shadow(0_0_3px_#fef08a)_drop-shadow(0_0_8px_#eab308)_drop-shadow(0_0_16px_rgba(217,119,6,0.85))] -translate-y-3.5 z-40 scale-[1.03] brightness-105';
    }
    if (options?.isMarkedSacrifice) {
      borderStyle = '[filter:drop-shadow(0_0_3px_#fca5a5)_drop-shadow(0_0_8px_#ef4444)_drop-shadow(0_0_16px_rgba(220,38,38,0.9))] animate-sacrifice-shake z-40';
    }

    const isSummoning = card.id ? summonedCardIds.has(card.id) : false;
    const lateralDelta = card.id ? lateralMovements[card.id] : undefined;

    let animClass = '';
    if (options?.isAttacking) {
      const dir = options.attackDirection || 'straight';
      if (options.isOpponent) {
        if (dir === 'left') {
          animClass = 'animate-lunge-e-left z-50';
        } else if (dir === 'right') {
          animClass = 'animate-lunge-e-right z-50';
        } else if (options.isAirborneAttack) {
          animClass = 'animate-lunge-e-airborne z-50';
        } else if (options.isDirectAttack) {
          animClass = 'animate-lunge-e-direct z-50';
        } else {
          animClass = 'animate-lunge-e-straight z-50';
        }
      } else {
        if (dir === 'left') {
          animClass = 'animate-lunge-p-left z-50';
        } else if (dir === 'right') {
          animClass = 'animate-lunge-p-right z-50';
        } else if (options.isAirborneAttack) {
          animClass = 'animate-lunge-p-airborne z-50';
        } else if (options.isDirectAttack) {
          animClass = 'animate-lunge-p-direct z-50';
        } else {
          animClass = 'animate-lunge-p-straight z-50';
        }
      }
    } else if (options?.isZeroPowerShaking) {
      animClass = 'animate-zero-power-shake z-45';
	} else if (options?.isSacrificing) {
      animClass = 'animate-sacrifice-collapse z-40';
    } else if (options?.isDestroyed) {
      animClass = 'animate-destroy-dissolve z-40';
    } else if (options?.isDamaged) {
      const pwr = options.damagePower ?? 1;
      const scaleClass = pwr >= 3 ? 'damage-shake-heavy' : pwr === 2 ? 'damage-shake-med' : 'damage-shake-light';
      animClass = `animate-damage-shake ${scaleClass} z-45`;
    } else if (options?.isSigilJittering) {
      animClass = 'animate-sigil-jitter z-45';
    } else if (isSummoning) {
      animClass = 'animate-summon-wipe';
   } else if (options?.isDroppingQueue) {
      animClass = 'card-dropping-queue';
    }

    // Check if card is flipping through an evolution sequence
    const isPlayerCard = !options?.isOpponent;
    const activeEvolve = laneIndex !== undefined && !options?.isQueue
      ? evolvingCards.find(e => e.isPlayer === isPlayerCard && e.lane === laneIndex)
      : null;
    if (activeEvolve && activeEvolve.phase === 'up') {
      animClass = 'animate-flip-up z-40';
    }

    if (options?.isDefending && !options?.isDamaged) {
      borderStyle += ' ring-2 ring-red-600/70 shadow-[0_0_15px_rgba(239,68,68,0.7)]';
    }

    const strideClass = lateralDelta !== undefined ? 'lane-stride' : '';
    const cardStyle = (lateralDelta !== undefined
      ? { '--stride': lateralDelta, '--lean': Math.sign(lateralDelta), zIndex: 35 }
      : {}) as React.CSSProperties;

    // Movement crests: the creature and its crest both point the way it will go next
    const moveDir =
      laneIndex !== undefined && card.sigils?.some(s => MOVEMENT_CRESTS.includes(s)) ? getMoveDir(card, laneIndex) : null;
    const artFlipped = moveDir !== null && moveDir !== (artFacesLeft(card) ? -1 : 1);
    // A Caiman grows with the health it has kept, and the Mycologist's work is a little larger than life
    const caimanGrowth = isCardNamed(card.name, 'Caiman') ? 1 + Math.min((card as any).caimanPermHpGained || 0, 6) * 0.1 : 1;
    const artGrowth = (card.isMycologistCombined ? 1.1 : 1) * caimanGrowth;
    const artShadow = getCardShadowStyle(getCardArtUrl(card), artGrowth);

    // Resurface animation plays strictly when entering owner's turn phase, never during combat
    const waterborneClass =
      isWaterborne &&
      !isSubmergedActive &&
      laneIndex !== undefined &&
      !options?.isOpponent &&
      phase === 'DRAW'
        ? 'animate-flip-up'
        : '';

    // Decoupled hover transform: hand cards can inspect/zoom, but board cards remain planted on the table
      const shouldHover = options?.isClickable !== false && !options?.disableHoverScale && !options?.isOpponent && !options?.isSelected && laneIndex === undefined;
	  
    // Aged cardboard pulp texture with radial grain and inner rim burn
    let parchmentGradient = 'radial-gradient(circle at 50% 30%, #d8b88a 0%, #c29e6b 70%, #9e7b4c 100%)';
    let parchmentShadow = 'inset 0 0 10px rgba(45, 25, 10, 0.5), inset 0 0 2px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.75)';

    // Cards flip face-down showing strictly the raw card back asset (Waterborne or evolving Phase 1)
    const isMassiveEvolvingFaceDown = laneIndex !== undefined && !options?.isQueue
      ? evolvingCards.some(e => e.isPlayer === !options?.isOpponent && e.lane === laneIndex && e.phase === 'down')
      : false;

    if (isSubmergedActive || isMassiveEvolvingFaceDown) {
      parchmentGradient = 'radial-gradient(circle at 50% 30%, #87a7ab 0%, #5d878e 70%, #3f656b 100%)';
      parchmentShadow = 'inset 0 0 10px rgba(25, 55, 60, 0.6), inset 0 0 2px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.75)';
    } else if (card.isSacrifice && card.name !== 'Squirrel') {
      parchmentGradient = 'radial-gradient(circle at 50% 30%, #caa885 0%, #b08a5f 70%, #856138 100%)';
      parchmentShadow = 'inset 0 0 10px rgba(45, 25, 10, 0.6), inset 0 0 2px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.75)';
    } else if (card.isGoobertClone) {
      parchmentGradient = 'radial-gradient(circle at 50% 30%, #b8caa0 0%, #90aa6e 70%, #6e884d 100%)';
      parchmentShadow = 'inset 0 0 10px rgba(56, 79, 34, 0.5), inset 0 0 2px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.75)';
    } else if (card.isMycologistCombined) {
      parchmentGradient = 'radial-gradient(circle at 50% 30%, #ceb6d2 0%, #aa81b2 70%, #83568c 100%)';
      parchmentShadow = 'inset 0 0 10px rgba(75, 40, 82, 0.5), inset 0 0 2px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.75)';
    } else if (options?.isOpponent) {
      parchmentGradient = 'radial-gradient(circle at 50% 30%, #c5a786 0%, #ad8861 70%, #8a643d 100%)';
      parchmentShadow = 'inset 0 0 10px rgba(45, 25, 10, 0.5), inset 0 0 2px rgba(0,0,0,0.8), 0 4px 12px rgba(0,0,0,0.75)';
    }

    const cardCombinedStyle: React.CSSProperties = {
      background: parchmentGradient,
      boxShadow: parchmentShadow,
    };

    // Display all active sigils (dynamically scaled up to 8 medallions)
    const allSigils = card.sigils || [];
    const displaySigils = allSigils.slice(0, 8);

    // Full pre-rendered massive card bypass (Blood Moon)
    const isBloodMoon =
      card.name?.toLowerCase().includes('moon') ||
      card.id?.toLowerCase().includes('moon');

    if (isBloodMoon) {
      return (
        <div
          key={card.id || `${card.name}-${options?.laneIndex ?? 0}`}
          onClick={() => onClickRef.current?.()}
          style={cardStyle}
          className={`relative inline-block w-[112px] h-[160px] shrink-0 select-none ${strideClass} ${
            options?.onClick || options?.isClickable ? 'cursor-pointer' : ''
          } ${options?.customScale || ''}`}
        >
          <div
            className={`relative w-full h-full box-border rounded-sm select-none overflow-visible bg-cover bg-center transform-gpu origin-bottom ${
              shouldHover
                ? 'transition-transform duration-200 ease-out will-change-transform hover:scale-105 hover:-translate-y-2 hover:z-30 cursor-pointer'
                : 'transition-transform duration-200 ease-out'
            } ${borderStyle} ${animClass}`}
            style={{
              backgroundImage: `url(${BASE}/assets/cardbases/blood_moon.webp)`,
              backgroundSize: '100% 100%',
            }}
          >
            {/* Blood Moon Sigil Array with Hover Zoom (No Modal Tooltip) */}
            <div className="absolute bottom-[22%] left-0 right-0 flex items-center justify-center gap-1 px-1 z-30 pointer-events-auto">
              {(card.sigils || []).map((sigil: any, idx: number) => {
                const sigilName = typeof sigil === 'string' ? sigil : sigil?.name || '';
                const iconSrc = typeof sigil === 'object' && sigil?.icon
                  ? sigil.icon
                  : getSigilArtUrl(sigilName);

                return (
                  <div
                    key={`${sigilName}-${idx}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSigilDetailModal({
                        name: sigilName,
                        desc: SIGIL_DESCRIPTIONS[sigilName] || 'A dark, inscrutable power.',
                      });
                    }}
                    className="relative z-10 transition-transform duration-150 ease-out hover:scale-135 active:scale-125 hover:z-40 origin-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] touch-manipulation"
                  >
                    <img
                      src={iconSrc}
                      alt={getSigilDisplayName(sigilName)}
                      loading="eager"
                      decoding="async"
                      className="w-[22px] h-[22px] object-contain select-none pointer-events-none"
                      onError={(e) => {
                        // Fallback to text icon if PNG asset path differs
                        const target = e.currentTarget;
                        target.style.display = 'none';
                        if (target.nextElementSibling) {
                          (target.nextElementSibling as HTMLElement).style.display = 'block';
                        }
                      }}
                    />
                    <span className="hidden text-xs filter sepia-[0.8] select-none pointer-events-none">
                      {(typeof (window as any).SIGIL_MAPPING !== 'undefined' && (window as any).SIGIL_MAPPING[sigilName]) || '⭐'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Dynamic Health Socket for Blood Moon */}
            <div className="absolute bottom-[6.5%] right-[5%] w-[23%] h-[16%] flex items-center justify-center pointer-events-none z-20">
              <span className="font-['Cinzel',_serif] font-black text-sm leading-none text-red-500 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                {card.health}
              </span>
            </div>
          </div>
        </div>
      );
    }

    // Cards flip face-down showing strictly the raw card back asset (Waterborne or evolving Phase 1)
    const isEvolvingFaceDown = laneIndex !== undefined && !options?.isQueue
      ? evolvingCards.some(e => e.isPlayer === !options?.isOpponent && e.lane === laneIndex && e.phase === 'down')
      : false;

    if (isSubmergedActive || isEvolvingFaceDown) {
      return (
        <div
          key={`${card.id || card.name}-submerged-${options?.laneIndex ?? laneIndex ?? 0}`}
          onClick={() => onClickRef.current?.()}
          style={cardStyle}
          className={`relative inline-block w-[112px] h-[160px] shrink-0 select-none ${strideClass} ${
            options?.onClick || options?.isClickable ? 'cursor-pointer' : ''
          } ${options?.customScale || ''}`}
        >
          <div
            className={`relative w-full h-full box-border rounded-sm select-none bg-contain bg-no-repeat bg-center overflow-hidden transform-gpu origin-bottom animate-flip-down ${
              shouldHover
                ? 'transition-transform duration-200 ease-out will-change-transform hover:scale-105 hover:-translate-y-2 hover:z-30 cursor-pointer'
                : 'transition-transform duration-200 ease-out'
            } ${borderStyle} ${animClass}`}
            style={{
              backgroundImage: `url(${BASE}/assets/cardbases/cardbacks.png)`,
              backgroundSize: '100% 100%',
            }}
          />
        </div>
      );
    }

    // Determine the appropriate card base texture (24-variant matrix: Rare x Variant x Cost)
    const isRareBase = RARE_CARD_NAMES.has(card.name) || RARE_FRAME_ONLY_NAMES.has(card.name);
    const artLook = getArtLook(card, hasMoreSigilsThanOriginal);
    const baseVariant = `${artLook ? { sewn: 'combined_', clone: 'duplicate_', crest: 'bestowed_' }[artLook] : ''}card_base`;
    const costSuffix =
      options?.showCost === false
        ? 'NOCOST'
        : (card.cost ?? 0) > 0
          ? 'BLOODCOST'
          : (card.boneCost ?? 0) > 0
            ? 'BONECOST'
            : 'NOCOST';
    const tribeMarks = getTribeMarks(card);
    const activeCardBase = `${BASE}/assets/cardbases/${isRareBase ? 'RARE_' : ''}${baseVariant}_${costSuffix}.png`;

    return (
      <div
        key={card.id || `${card.name}-${options?.laneIndex ?? 0}`}
        onClick={() => onClickRef.current?.()}
        style={cardStyle}
        className={`relative inline-block w-[112px] h-[160px] shrink-0 select-none ${strideClass} ${
          options?.onClick || options?.isClickable ? 'cursor-pointer' : ''
        } ${options?.customScale || ''}`}
      >
        <div
            className={`relative w-full h-full box-border select-none bg-contain bg-no-repeat bg-center ${
              animClass
                ? 'transition-none'
                : shouldHover
                  ? 'transition-transform duration-200 ease-out will-change-transform hover:scale-105 hover:-translate-y-2 hover:z-30 cursor-pointer'
                  : 'transition-transform duration-200 ease-out'
            } ${borderStyle} ${animClass} ${waterborneClass}`}
            style={{
              backgroundImage: `url(${activeCardBase})`,
              backgroundSize: '100% 100%',
            }}
          >
          {/* --- TOP HEADER (8% - 18%) --- */}
          {/* Bone Cost: Left Lanyard Tag — Ivory Bone Crest + Numeral */}
            {options?.showCost !== false && card.boneCost !== undefined && card.boneCost > 0 && (
              <div
                data-card-cost-type="bone"
                className="absolute top-[11.5%] left-[4.2%] w-[11%] h-[17.5%] flex flex-col items-center justify-center gap-[1.5px] pointer-events-none z-10 leading-none select-none"
              >
                <svg
                  viewBox="0 0 24 14"
                  className="w-[12.5px] h-[8px] -rotate-[12deg] -translate-x-[0.5px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]"
                  aria-hidden="true"
                >
                  <path
                    d="M5.2 4.3 C3.4 2.1, 0.9 3.2, 1.5 5.4 C2.0 6.6, 3.1 6.9, 3.1 7.0 C3.1 7.1, 2.0 7.4, 1.5 8.6 C0.9 10.8, 3.4 11.9, 5.2 9.7 C6.1 8.8, 6.8 8.6, 8.2 8.6 L15.8 8.6 C17.2 8.6, 17.9 8.8, 18.8 9.7 C20.6 11.9, 23.1 10.8, 22.5 8.6 C22.0 7.4, 20.9 7.1, 20.9 7.0 C20.9 6.9, 22.0 6.6, 22.5 5.4 C23.1 3.2, 20.6 2.1, 18.8 4.3 C17.9 5.2, 17.2 5.4, 15.8 5.4 L8.2 5.4 C6.8 5.4, 6.1 5.2, 5.2 4.3 Z"
                    fill="#efe3c9"
                    stroke="#1c1510"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path d="M7.6 6.6 L16.4 6.6" stroke="#fff9ec" strokeWidth="0.9" strokeLinecap="round" opacity="0.75" />
                  <path d="M7.8 7.7 L16.2 7.7" stroke="#9c896c" strokeWidth="0.75" strokeLinecap="round" opacity="0.85" />
                </svg>
                <span
                  className="font-['Cinzel',_serif] text-[9px] font-black tracking-tight leading-none"
                  style={{
                    color: '#f5e8cc',
                    WebkitTextFillColor: '#f5e8cc',
                    textShadow: '0 1px 2px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,0.85)',
                  }}
                >
                  {card.boneCost}
                </span>
              </div>
            )}

            {/* Card Name: Centered inside Top Scroll Ribbon */}
            <div className="absolute top-[5.1%] left-[16.5%] right-[16.5%] h-[17px] flex items-center justify-center overflow-hidden pointer-events-none z-10">
              <span
                style={{
                  color: '#211f1d',
                  WebkitTextFillColor: '#211f1d',
                  textShadow: '0 1px 0 rgba(255, 236, 192, 0.58)',
                  fontWeight: 900,
                }}
                className={`font-['CinzelCardTitle',_'Cinzel',_serif] font-black uppercase text-center whitespace-nowrap leading-none pointer-events-none select-none ${
                  getCardDisplayName(card.name).length >= 15
                    ? 'text-[6.8px] tracking-[-0.06em]'
                    : getCardDisplayName(card.name).length >= 13
                    ? 'text-[7.5px] tracking-[-0.05em]'
                    : getCardDisplayName(card.name).length >= 11
                    ? 'text-[8.2px] tracking-[-0.03em]'
                    : getCardDisplayName(card.name).length >= 9
                    ? 'text-[9.5px] tracking-[-0.02em]'
                    : getCardDisplayName(card.name).length >= 7
                    ? 'text-[10.5px] tracking-[-0.01em]'
                    : 'text-[11.5px] tracking-[0.01em]'
                }`}
              >
                {getCardDisplayName(card.name)}
              </span>
            </div>

          {/* Blood Cost: Right Lanyard Tag — Arterial Blood Droplets */}
          {options?.showCost !== false && card.cost !== undefined && card.cost > 0 && (() => {
            const dropSize =
              card.cost >= 4
                ? 'w-[6px] h-[7.5px]'
                : card.cost === 3
                  ? 'w-[7px] h-[9px]'
                  : card.cost === 2
                    ? 'w-[8px] h-[10.5px]'
                    : 'w-[9.5px] h-[12.5px]';
            const stackGap = card.cost >= 4 ? '-space-y-[1px]' : card.cost === 3 ? 'gap-0' : 'gap-[1px]';
            const renderDrop = (keyIdx: number) => (
              <svg
                key={keyIdx}
                viewBox="0 0 14 19"
                className={`${dropSize} drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]`}
                aria-hidden="true"
              >
                <path
                  d="M7 1.2 C7 1.2, 12.6 8.3, 12.6 12.2 C12.6 15.5, 10.1 17.8, 7 17.8 C3.9 17.8, 1.4 15.5, 1.4 12.2 C1.4 8.3, 7 1.2, 7 1.2 Z"
                  fill="#a61318"
                  stroke="#1c0506"
                  strokeWidth="1.45"
                  strokeLinejoin="round"
                />
                <path
                  d="M2.6 12.4 C2.9 15.1, 4.9 16.7, 7.2 16.7 C9.6 16.7, 11.4 15.0, 11.6 12.1 C10.7 14.2, 8.9 15.2, 6.7 15.1 C4.6 15.0, 3.2 13.8, 2.6 12.4 Z"
                  fill="#5a080c"
                  opacity="0.88"
                />
                <ellipse cx="6.6" cy="11.2" rx="2.7" ry="3.3" fill="#dc2626" opacity="0.65" />
                <path
                  d="M5.4 7.4 C4.3 9.2, 3.7 10.9, 4.0 12.5"
                  fill="none"
                  stroke="#fecaca"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                <circle cx="5.7" cy="6.1" r="0.65" fill="#fff5f5" opacity="0.9" />
              </svg>
            );

            return (
              <div
                data-card-cost-type="blood"
                className={`absolute top-[11.2%] right-[4.2%] w-[11%] h-[17.8%] translate-x-[0.5px] flex flex-col items-center justify-center ${stackGap} pointer-events-none z-10 select-none`}
              >
                {card.cost <= 4 ? (
                  Array.from({ length: card.cost }).map((_, i) => renderDrop(i))
                ) : (
                  <>
                    {renderDrop(0)}
                    <span
                      className="font-['Cinzel',_serif] text-[8.5px] font-black leading-none mt-[1px]"
                      style={{ color: '#fecaca', WebkitTextFillColor: '#fecaca', textShadow: '0 1px 2px rgba(0,0,0,0.95)' }}
                    >
                      {card.cost}
                    </span>
                  </>
                )}
              </div>
            );
          })()}

         {/* --- ARCH WINDOW (Aligned to updated card_base.png stone recess) --- */}
          <ArchBackdrop base={BASE} look={artLook} />
          <div className="absolute pointer-events-none z-10" style={{ ...ARCH_BOX, clipPath: ARCH_CLIP }}>
            {artShadow && (
              <div className="absolute" style={{ ...artShadow, transform: artFlipped ? 'scaleX(-1)' : undefined }} />
            )}
            <CreatureArt
              url={getCardArtUrl(card)}
              look={artLook}
              alt={getCardDisplayName(card.name)}
              loading="eager"
              decoding="async"
              fetchPriority={options?.isOpponent ? 'high' : 'auto'}
              className="absolute max-w-none pointer-events-none select-none"
              style={{
                ...getCardArtStyle(getCardArtUrl(card), artGrowth),
                transform: moveDir !== null ? `scaleX(${artFlipped ? -1 : 1})` : undefined,
                transition: 'transform 140ms ease-in-out',
              }}
              draggable={false}
              onError={(e) => {
                const img = e.target as HTMLImageElement;
                const literalSlug = toAssetSlug(card.name);
                const literalUrl = `${BASE}/assets/cardart/${literalSlug}.webp`;

                // If the alias lookup failed, try the raw name before giving up
                if (!img.dataset.triedLiteral && img.src !== literalUrl) {
                  img.dataset.triedLiteral = 'true';
                  img.src = literalUrl;
                  return;
                }

                img.style.display = 'none';
                if (img.parentElement) {
                  const fallback = document.createElement('span');
                  fallback.className = 'absolute inset-0 text-3xl select-none flex items-center justify-center';
                  fallback.innerText = card.emoji;
                  img.parentElement.appendChild(fallback);
                }
              }}
            />
          </div>
          {/* --- TRIBE KEYSTONE (crown of the arch): in front of the creature, so it always reads --- */}
          <TribeKeystones tribes={tribeMarks} base={BASE} />
          {/* --- ACTIVE SIGIL CRESTS (Large centered #1 between stats; flanking arc in 4 - 2 - 1 - 3 - 5 order) --- */}
            <div className="absolute inset-0 z-20 pointer-events-none">
            {displaySigils.map((s, idx) => {
              // Anchor positions (left%, top%) on 112x160 card:
              // 0 -> #1 center lower; 1 -> #2 upper-left; 2 -> #3 upper-right; 3 -> #4 far-left; 4 -> #5 far-right
              const spreadPair = displaySigils.length === 2 || displaySigils.length === 3;
              const crestSlots: Array<{ left: string; top: string; size: string; z: string }> = [
                { left: '50%', top: displaySigils.length === 1 ? '82.8%' : '84.8%', size: 'w-[30px] h-[30px]', z: 'z-30' },
                { left: spreadPair ? '28.5%' : '31%', top: '77.8%', size: 'w-[19px] h-[19px]', z: 'z-20' },
                { left: spreadPair ? '71.5%' : '69%', top: '77.8%', size: 'w-[19px] h-[19px]', z: 'z-20' },
                { left: '15%', top: '75%', size: 'w-[17px] h-[17px]', z: 'z-20' },
                { left: '85%', top: '75%', size: 'w-[17px] h-[17px]', z: 'z-20' },
                { left: '15%', top: '61.2%', size: 'w-[15px] h-[15px]', z: 'z-20' },
                { left: '85%', top: '61.2%', size: 'w-[15px] h-[15px]', z: 'z-20' },
                { left: '50%', top: '69.2%', size: 'w-[15px] h-[15px]', z: 'z-20' },
              ];
              const slot = crestSlots[idx] || crestSlots[crestSlots.length - 1];
              const medallionSizeClass = slot.size;

              const isOnField = options?.laneIndex !== undefined && !options?.isQueue;
                const isArmorSigil = s === 'Armored';
                const isArmorBroken = isArmorSigil && Boolean(card.shieldBroken) && isOnField;
                const isArmorActive = isArmorSigil && !card.shieldBroken && isOnField;

                const armorTitle = isArmorActive
                  ? `${getSigilDisplayName('Armored')} (Active): Negates the next instance of damage taken.`
                  : isArmorBroken
                  ? `${getSigilDisplayName('Armored')} (Broken): Armor was shattered; absorbs no further damage.`
                  : `${getSigilDisplayName(s)}: ${SIGIL_DESCRIPTIONS[s] || ''}`;

                const medallionBorderClass = isArmorActive
                  ? 'border-amber-400/90 bg-[#2b1d11] shadow-[0_0_8px_rgba(251,191,36,0.65),inset_0_1px_2px_rgba(255,255,255,0.25)]'
                  : isArmorBroken
                  ? 'border-stone-800 bg-[#120e0c] opacity-35 grayscale shadow-none'
                  : 'bg-transparent border-transparent';

                return (
                  <div
                    key={`sigil-${s}-${idx}`}
                    style={{ left: slot.left, top: slot.top }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSigilDetailModal({
                        name: s,
                        desc: isArmorSigil ? armorTitle : (SIGIL_DESCRIPTIONS[s] || 'A dark, inscrutable power.'),
                      });
                    }}
                    className={`${medallionSizeClass} ${slot.z} absolute -translate-x-1/2 -translate-y-1/2 shrink-0 rounded-full border flex items-center justify-center overflow-visible pointer-events-auto cursor-pointer transition-transform duration-150 ease-out hover:scale-135 active:scale-125 hover:z-40 origin-center drop-shadow-[0_2px_3px_rgba(0,0,0,0.85)] touch-manipulation ${medallionBorderClass}`}
                  >
                    <img
                      src={getSigilArtUrl(s)}
                      alt={getSigilDisplayName(s)}
                      className="w-full h-full object-contain"
                      style={{
                        // Strider's wind is drawn blowing right, Stampede's boar charging left
                        transform:
                          moveDir !== null && MOVEMENT_CRESTS.includes(s)
                            ? `scaleX(${s === 'Rampager' ? -moveDir : moveDir})`
                            : undefined,
                        transition: 'transform 140ms ease-in-out',
                        imageRendering: 'pixelated', filter: 'drop-shadow(1px 0 0 #22130c) drop-shadow(-1px 0 0 #22130c) drop-shadow(0 1px 0 #22130c) drop-shadow(0 -1px 0 #22130c)' }}
                      onError={(e) => {
                        const target = e.target as HTMLElement;
                        target.style.display = 'none';
                        if (target.parentElement) {
                          const fallback = document.createElement('span');
                          fallback.className = `${idx === 0 ? 'text-[12px]' : idx <= 2 ? 'text-[9px]' : 'text-[8px]'} leading-none`;
                          fallback.innerText = SIGIL_MAPPING[s] || '•';
                          target.parentElement.appendChild(fallback);
                        }
                      }}
                    />
                    {isArmorBroken && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                        <span className="text-[12px] font-black text-red-600/90 leading-none drop-shadow-[0_1px_1px_#000]">
                          ✕
                        </span>
                      </div>
                    )}
                  </div>
                );
            })}
          </div>

          {/* --- BOTTOM STAT SOCKETS (Centered inside stone wells at 87%) --- */}
          {!isCardNamed(card.name, 'Trade Pelt') && (
            <>
          {/* Attack (Left Medallion) */}
          <div className="absolute bottom-[3.2%] left-[4.5%] w-[22.5%] h-[15.5%] flex items-center justify-center pointer-events-none z-20">
            <span
              style={hasShadow ? undefined : { textShadow: '0 2px 3px rgba(0,0,0,1), 0 1px 1px rgba(0,0,0,1), 0 0 5px rgba(0,0,0,0.95)' }}
              className={`font-['Cinzel',_serif] font-black text-sm leading-none pointer-events-none ${
                hasShadow
                  ? 'text-purple-950 drop-shadow-[0_0_6px_rgba(168,85,247,0.7)]'
                  : !hasShadow && (isStinkyDebuffed || isDebuffed)
                  ? 'text-red-700 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                  : isBuffed
                  ? 'text-emerald-400 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                  : 'text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]'
              }`}
            >
              {displayAttack}
            </span>
          </div>

          {/* Health (Right Medallion) - wrapped in a protective gold ring only while Armor is active on the field */}
            <div
              className={`absolute bottom-[3.2%] right-[4.5%] w-[22.5%] h-[15.5%] rounded-full flex items-center justify-center pointer-events-none z-20 transition-all duration-200 ${
                options?.laneIndex !== undefined && !options?.isQueue && card.sigils?.includes('Armored') && !card.shieldBroken
                  ? 'ring-2 ring-amber-400/80 shadow-[0_0_8px_rgba(251,191,36,0.55)]'
                  : ''
              }`}
            >
            <span
              style={hasShadow ? undefined : { textShadow: '0 2px 3px rgba(0,0,0,1), 0 1px 1px rgba(0,0,0,1), 0 0 5px rgba(0,0,0,0.95)' }}
              className={`font-['Cinzel',_serif] font-black text-sm leading-none pointer-events-none ${
                hasShadow
                  ? 'text-purple-950 drop-shadow-[0_0_6px_rgba(168,85,247,0.7)]'
                  : options?.isHpFlashing
                  ? 'hp-flash text-red-600 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                  : card.health < (ALL_CARD_LOOKUP[card.name]?.health ?? card.health)
                  ? 'text-red-600 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                  : 'text-stone-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]'
              }`}
            >
              {card.health}
            </span>
          </div>
            </>
          )}
        </div>
      </div>
    );
}

function shallowSigilsEqual(a?: string[], b?: string[]): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function cardsVisuallyEqual(a: CardDef | null, b: CardDef | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.name === b.name &&
    a.attack === b.attack &&
    a.health === b.health &&
    a.cost === b.cost &&
    (a as any).costType === (b as any).costType &&
    (a as any).bloodCost === (b as any).bloodCost &&
    (a as any).boneCost === (b as any).boneCost &&
    a.class === b.class &&
    shallowSigilsEqual(a.extraClasses, b.extraClasses) &&
    (a as any).isMycologistCombined === (b as any).isMycologistCombined &&
    a.isGoobertClone === b.isGoobertClone &&
    (a as any).hasEvolved === (b as any).hasEvolved &&
    (a as any).isTransformed === (b as any).isTransformed &&
    (a as any).caimanBonusHp === (b as any).caimanBonusHp &&
    (a as any).caimanPermHpGained === (b as any).caimanPermHpGained &&
    (a as any).permanentHealthBonus === (b as any).permanentHealthBonus &&
    a.artUrl === b.artUrl &&
    a.sprintDir === b.sprintDir &&
    (a as any).artOverride === (b as any).artOverride &&
    (a as any).facing === (b as any).facing &&
    shallowSigilsEqual(a.sigils, b.sigils)
  );
}

function optionsVisuallyEqual(a?: RenderCardOptions, b?: RenderCardOptions): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.isSelected === b.isSelected &&
    a.isMarkedSacrifice === b.isMarkedSacrifice &&
    a.isOpponent === b.isOpponent &&
    a.laneIndex === b.laneIndex &&
    a.isClickable === b.isClickable &&
    a.customScale === b.customScale &&
    a.showCost === b.showCost &&
    a.isAttacking === b.isAttacking &&
    a.attackDirection === b.attackDirection &&
    a.isAirborneAttack === b.isAirborneAttack &&
    a.isDirectAttack === b.isDirectAttack &&
    a.isDamaged === b.isDamaged &&
    a.isDestroyed === b.isDestroyed &&
    a.isSacrificing === b.isSacrificing &&
    a.isSigilJittering === b.isSigilJittering &&
    a.isHpFlashing === b.isHpFlashing &&
    a.isDroppingQueue === b.isDroppingQueue &&
    a.isDefending === b.isDefending &&
    a.isZeroPowerShaking === b.isZeroPowerShaking &&
    a.isQueue === b.isQueue &&
    a.disableHoverScale === b.disableHoverScale
  );
}

const CardView = React.memo(CardViewInner, (prev, next) => {
  if (!cardsVisuallyEqual(prev.card, next.card)) return false;
  if (!optionsVisuallyEqual(prev.options, next.options)) return false;
  if (prev.screen !== next.screen) return false;
  if (prev.evolvePhase !== next.evolvePhase) return false;
  if (prev.isSummoningFlag !== next.isSummoningFlag) return false;
  if (prev.lateralDeltaVal !== next.lateralDeltaVal) return false;

  // Only care about phase/totems/boards when on the DUEL screen
  if (next.screen === 'DUEL') {
    if (prev.phase !== next.phase) return false;
    if (next.options?.isOpponent) {
      if (prev.bossTotem !== next.bossTotem) return false;
    } else {
      if (prev.activeTotem !== next.activeTotem) return false;
    }
    // Board changes only matter for cards actually sitting in a lane (aura/stinky/leader buffs)
    if (next.options?.laneIndex !== undefined) {
      if (prev.playerBoard !== next.playerBoard || prev.enemyBoard !== next.enemyBoard) return false;
    }
  }
  return true;
});

export default CardView;
