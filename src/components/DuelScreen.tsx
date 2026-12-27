import React from 'react';
import { TalismanEye } from './TransitionOverlays';
import ActWeather from './ActWeather';
import EvolutionReveal, { type EvolutionPair } from './EvolutionReveal';
import DuelTelemetryBanner, { BloodBankVessel, BoneOssuaryPlaque } from './DuelTelemetryBanner';
import BloodRunnelGauge from './BloodRunnelGauge';
import { TribeAttackVfx, type TribeStrikeEvent } from './TribeAttackVfx';
import { HandFlight, LaneFlight, useHandGlide } from './CardFlight';
import { DirectBlowLayer } from './DirectBlowLayer';
import BrittleShatter, { type ShatterEvent } from './BrittleShatter';
import { MarrowFall, RiteDrop, SwarmGather, ThickHide } from './LineageGiftFx';
import { ItemVfxOverlay, type ItemVfxEvent } from './ItemVfxOverlay';
import { StageDepthPlaque, EffigySpecimenTag, EffigyInspectionPlaque, RitualSlateButton, RitualCardDeck } from './BattleFlankUI';
import { ActMapData } from '../data/mapGenerator';
import { getBleedRule, getLapName, getWinTargetForLap } from '../engine/gameRules';
import type { VowId } from '../utils/seededRng';
import { Flame, X, Layers, Menu } from 'lucide-react';
import { Tribe, CardDef, Totem, GamePhase, BossCombatState, BASE, getSigilArtUrl, getArenaBackground, SIGIL_DESCRIPTIONS, getTutorialDialoguePosition, TRIBE_EMBROIDERY, ALL_CARD_LOOKUP, ItemId, ALL_ITEMS, cloneCard, getCardDisplayName, cardMatchesTribe } from '../data/gameData';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { type PersistentArchive } from '../data/archive';
import { MenuFade } from './MenuFade';

export interface DuelScreenCtx {
  activeAttacker: { isPlayer: boolean; lane: number; targetLane: number; isAirborne: boolean; isDirect: boolean; direction: 'left' | 'right' | 'straight'; } | null;
  activeDefendingLane: { isPlayer: boolean; lane: number } | null;
  activeItemVfx: ItemVfxEvent | null;
  activeTotem: Totem;
  actMap: ActMapData | null;
  archive: PersistentArchive;
  battleDrag: { pointerId: number; cardIndex: number; card: CardDef; x: number; y: number; isTouch: boolean; hoveredLane: number | null; markedLanes: number[]; } | null;
  battleHold: { cardIndex: number; x: number; y: number; isTouch: boolean; } | null;
  battleWonAction: (() => void) | null;
  evolutionReveal: { pairs: EvolutionPair[]; onDone: () => void } | null;
  triggerSfx: (type: any) => void;
  /** Something still hides the table, so nothing worth seeing should start yet */
  isScreenCovered: boolean;
  lineageGift: string | null;
  battleWonIsBoss: boolean;
  blood: number;
  bones: number;
  boneShaking: boolean;
  bossIntroBanner: { type: 'BoneLord' | 'The Weaver' | 'Zealot' | 'The Begotten'; eyebrow: string; subtitle: string; img: string; silhouette: string; accent: 'crimson' | 'violet' | 'amber' | 'emerald'; } | null;
  bossIntroTimerRef: React.MutableRefObject<number | null>;
  bossPhase: number;
  bossPhaseBreaking: number | null;
  bossState: BossCombatState;
  bossTotem: { class: Tribe; sigil: string } | null;
  currentStageName: string;
  damagedCard: { isPlayer: boolean; lane: number } | null;
  deck: CardDef[];
  destroyedCard: { isPlayer: boolean; lane: number } | null;
  shatteringCards: ShatterEvent[];
  dialogueQueue: string[];
  dialogueTotalSteps: number;
  droppingQueueLane: number | null;
  duelFieldRef: React.RefObject<HTMLDivElement | null>;
  duelsCompleted: number;
  enemyBoard: (CardDef | null)[];
  enemyQueue: (CardDef | null)[];
  flockNoSquirrelTurns: boolean;
  flockSquirrelLockDraws: number;
  hand: CardDef[];
  hasCompletedFirstRun: boolean;
  hpFlashingCard: { isPlayer: boolean; lane: number } | null;
  incineratingLane: number | null;
  isAmpouleCracked: boolean;
  isBloodMoonDropping: boolean;
  isBoardRumbling: boolean;
  isBossMatch: boolean;
  isEnemyRetracting: boolean;
  isGrizzlyShaking: boolean;
  isHeavyRecoil: boolean;
  isHitStop: boolean;
  isLossSequenceActive: boolean;
  isOverkill: boolean;
  isPhaseTransition: boolean;
  isScaleHeavySlam: boolean;
  isTalismanPricked: boolean;
  isTutorialDuel: boolean;
  items: (ItemId | null)[];
  itemTargetMode: ItemId | null;
  itemTargetSourceSlot: number | null;
  jarTier: 1 | 2 | 3;
  jitteringCard: { isPlayer: boolean; lane: number } | null;
  lateralMovements: Record<string, number>;
  level: number;
  liteMode: boolean;
  phase: GamePhase;
  playerBoard: (CardDef | null)[];
  sacrificedUnkillableCardIds: string[];
  sacrificingLane: number | null;
  sacrificingLanes: number[];
  scale: number;
  scaleRumble: boolean;
  selectedHandIndex: number | null;
  setBossIntroBanner: React.Dispatch<React.SetStateAction<{ type: 'BoneLord' | 'The Weaver' | 'Zealot' | 'The Begotten'; eyebrow: string; subtitle: string; img: string; silhouette: string; accent: 'crimson' | 'violet' | 'amber' | 'emerald'; } | null>>;
  setBossState: React.Dispatch<React.SetStateAction<BossCombatState>>;
  setDialogueQueue: React.Dispatch<React.SetStateAction<string[]>>;
  setEnemyBoard: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setIsBloodMoonDropping: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBoardRumbling: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPauseMenu: React.Dispatch<React.SetStateAction<boolean>>;
  setSigilDetailModal: React.Dispatch<React.SetStateAction<{ name: string; desc: string } | null>>;
  setZealotParalyzedBanner: React.Dispatch<React.SetStateAction<boolean>>;
  bleedNext: number;
  bleedPulse: { id: number; oz: number };
  finalBossesDefeated: number;
  activeVows: VowId[];
  shuntPulseId: number;
  shuntVentedOz: number;
  sigilBadges: Array<{ id: number; isPlayer: boolean; lane: number; text: string; tone: 'gold' | 'bone' | 'blood' | 'emerald' | 'violet'; }>;
  squirrelsDrawnThisDuel: number;
  stage: number;
  suppressBattleClickRef: React.MutableRefObject<boolean>;
  totalOverkillDamage: number;
  tribeStrikeVfx: TribeStrikeEvent[];
  turnNumber: number;
  tutorialOutro: { won: boolean; tip: string } | null;
  zealotParalyzedBanner: boolean;
  zeroPowerShakingCard: { isPlayer: boolean; lane: number } | null;
  [key: string]: any;
}

export default function DuelScreen({ ctx }: { ctx: DuelScreenCtx }) {
  const {
    activeAttacker,
    activeDefendingLane,
    activeItemVfx,
    activeTotem,
    actMap,
    archive,
    battleDrag,
    battleHold,
    battleWonAction,
    evolutionReveal,
    lineageGift,
    battleWonIsBoss,
    blood,
    bones,
    boneShaking,
    bossIntroBanner,
    bossIntroTimerRef,
    bossPhase,
    bossPhaseBreaking,
    bossState,
    bossTotem,
    currentStageName,
    damagedCard,
    deck,
    destroyedCard,
    shatteringCards,
    dialogueQueue,
    dialogueTotalSteps,
    dismissPhaseTransition,
    displayStage,
    droppingQueueLane,
    duelFieldRef,
    duelsCompleted,
    endTutorialDuel,
    enemyBoard,
    enemyQueue,
    flockNoSquirrelTurns,
    flockSquirrelLockDraws,
    getRequiredScaleWinDamage,
    hand,
    handleContinueRitual,
    handleDraw,
    handleEndRitual,
    handleEndTurn,
    handleHandCardPointerDown,
    handleItemTargetLane,
    handlePlayerSlotClick,
    handleTalismanPrick,
    handleUseItem,
    hasCompletedFirstRun,
    hpFlashingCard,
    incineratingLane,
    isAmpouleCracked,
    isBloodMoonDropping,
    isBoardRumbling,
    isBossMatch,
    isCinematic,
    isEnemyRetracting,
    isGrizzlyShaking,
    isHeavyRecoil,
    isHitStop,
    isLossSequenceActive,
    isOverkill,
    isPhaseTransition,
    isScaleHeavySlam,
    isTalismanPricked,
    isTutorialDuel,
    items,
    itemTargetMode,
    itemTargetSourceSlot,
    jarTier,
    jitteringCard,
    lateralMovements,
    level,
    liteMode,
    openDevMenu,
    openViewDeck,
    phase,
    playerBoard,
    renderActWeather,
    renderCard,
    sacrificedUnkillableCardIds,
    sacrificingLane,
    sacrificingLanes,
    scale,
    scaleRumble,
    selectedHandIndex,
    selectHandCard,
    setBossIntroBanner,
    setBossState,
    setDialogueQueue,
    setEnemyBoard,
    setIsBloodMoonDropping,
    setIsBoardRumbling,
    setShowPauseMenu,
    setSigilDetailModal,
    setZealotParalyzedBanner,
    showDevTools,
    bleedNext,
    bleedPulse,
    finalBossesDefeated,
    activeVows,
    shuntPulseId,
    shuntVentedOz,
    sigilBadges,
    SQUIRREL_FREE_LIMIT,
    squirrelsDrawnThisDuel,
    stage,
    suppressBattleClickRef,
    totalOverkillDamage,
    tribeStrikeVfx,
    triggerSfx,
    isScreenCovered,
    turnNumber,
    tutorialOutro,
    zealotParalyzedBanner,
    zeroPowerShakingCard,
  } = ctx;

  // The Lineage's gift is acted out once, as the duel opens
  const handRowRef = useHandGlide(hand);
  const giftOpening = turnNumber === 1 && !bossIntroBanner ? lineageGift : null;

  return (
        <div
          ref={duelFieldRef}
          style={{
            backgroundColor: '#100c0a',
            backgroundImage: `radial-gradient(ellipse at center, rgba(0,0,0,0.1) 0%, rgba(10,7,5,0.55) 90%), url('${
              isBossMatch && bossState.type === 'BoneLord'
                ? `${import.meta.env.BASE_URL || './'}assets/backgrounds/finalboss.jpg`
                : getArenaBackground(actMap?.act ?? displayStage, isBossMatch, bossState.type ?? undefined)
            }')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundBlendMode: 'normal',
            // Covers the edge bared when a direct blow knocks the table (DirectBlowLayer)
            boxShadow: '0 0 0 32px #0a0706',
            transition: bossState.bgTransitionDuration > 0 ? `background-color ${bossState.bgTransitionDuration}s ease-in-out` : 'background-color 1.5s ease-in-out',
          }}
          className={`flex-1 flex flex-col justify-between p-2 sm:p-4 relative overflow-hidden transition-colors duration-700 ${
            isGrizzlyShaking ? 'animate-grizzly-shake' : ''
          }`}
        >

          <DirectBlowLayer fieldRef={duelFieldRef} />

          {/* Heavy Vignette Overlay */}
          <div
            className="absolute inset-0 pointer-events-none z-0"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(16,11,8,0.08) 0%, rgba(12,8,6,0.34) 58%, rgba(8,5,4,0.82) 94%)',
            }}
          />


          {/* Battle Arena Weather Layer (z-[5]: above arena backdrop, strictly behind cards & HUD) */}
          {renderActWeather('pointer-events-none absolute inset-0 z-[5] overflow-hidden select-none', 'duel')}

          {/* Sparse Slow-Rising Ambient Fire Embers (skipped in Act 4 Lite Mode where ActWeather renders rising embers) */}
          {(!liteMode || (actMap?.act ?? displayStage) < 4) && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-0" style={{ contain: 'strict' }}>
              {[
                { left: '12%', bottom: '6%', delay: '0s', duration: '7s', size: 10 },
                { left: '26%', bottom: '3%', delay: '2.4s', duration: '8.5s', size: 7 },
                { left: '48%', bottom: '10%', delay: '4.8s', duration: '6.5s', size: 10 },
                { left: '68%', bottom: '5%', delay: '1.2s', duration: '9s', size: 7 },
                { left: '84%', bottom: '8%', delay: '3.6s', duration: '7.8s', size: 10 },
                { left: '92%', bottom: '4%', delay: '5.2s', duration: '8s', size: 7 },
              ].map((ember, i) => (
                <div
                  key={`ember-${i}`}
                  className="absolute rounded-full animate-ember pointer-events-none"
                  style={{
                    left: ember.left,
                    bottom: ember.bottom,
                    width: ember.size,
                    height: ember.size,
                    background:
                      'radial-gradient(circle, rgba(253,230,138,0.95) 0%, rgba(245,158,11,0.7) 40%, transparent 72%)',
                    willChange: 'transform, opacity',
                    animationDelay: ember.delay,
                    animationDuration: ember.duration,
                  }}
                />
              ))}
            </div>
          )}

          {/* Animated Boss Phase-Reactive Atmosphere (separate from Act Weather, mobile-lightweight & clear center) */}
          {isBossMatch && (() => {
            const type = bossState.type;
            const isBoneLord = type === 'BoneLord';
            const isZealot = type === 'Zealot';
            const isBegotten = type === 'The Begotten';
            const p2 = bossPhase === 2;
            const p3 = bossPhase >= 3;

            // Single-layer composite backdrop: bottom underglow + perimeter color wash + light overall tint
            // BoneLord: crimson/violet/bloodmoon | Zealot: gold | Begotten: green | Weaver: purple
            const compositeBg = isBoneLord
              ? (p3
                  ? 'linear-gradient(to top, rgba(185,28,28,0.58) 0%, rgba(127,29,29,0.2) 34%, transparent 62%), radial-gradient(ellipse at 50% 46%, rgba(127,29,29,0.14) 0%, rgba(153,27,27,0.34) 56%, rgba(36,4,6,0.82) 96%)'
                  : p2
                    ? 'linear-gradient(to top, rgba(107,33,168,0.54) 0%, rgba(88,28,135,0.18) 34%, transparent 62%), radial-gradient(ellipse at 50% 46%, rgba(88,28,135,0.14) 0%, rgba(76,29,149,0.34) 56%, rgba(16,4,28,0.84) 96%)'
                    : 'linear-gradient(to top, rgba(140,22,22,0.44) 0%, rgba(69,10,10,0.14) 32%, transparent 60%), radial-gradient(ellipse at 50% 46%, rgba(95,12,12,0.1) 0%, rgba(127,29,29,0.26) 58%, rgba(22,4,5,0.78) 96%)')
              : isZealot
                ? (p2
                    ? 'linear-gradient(to top, rgba(245,158,11,0.48) 0%, rgba(180,83,9,0.22) 34%, transparent 62%), radial-gradient(ellipse at 50% 46%, rgba(217,119,6,0.14) 0%, rgba(180,96,18,0.34) 56%, rgba(40,18,4,0.82) 96%)'
                    : 'linear-gradient(to top, rgba(217,119,6,0.38) 0%, rgba(120,53,15,0.14) 32%, transparent 60%), radial-gradient(ellipse at 50% 46%, rgba(146,64,14,0.1) 0%, rgba(168,92,28,0.24) 58%, rgba(30,14,6,0.76) 96%)')
                : isBegotten
                  ? (p2
                      ? 'linear-gradient(to top, rgba(34,197,94,0.46) 0%, rgba(21,128,61,0.18) 34%, transparent 62%), radial-gradient(ellipse at 50% 46%, rgba(22,163,74,0.14) 0%, rgba(21,128,61,0.34) 56%, rgba(4,34,16,0.82) 96%)'
                      : 'linear-gradient(to top, rgba(16,140,74,0.38) 0%, rgba(6,78,59,0.12) 32%, transparent 60%), radial-gradient(ellipse at 50% 46%, rgba(6,95,70,0.1) 0%, rgba(16,110,64,0.24) 58%, rgba(4,24,14,0.76) 96%)')
                  : (p2
                      ? 'linear-gradient(to top, rgba(192,38,211,0.44) 0%, rgba(126,34,206,0.2) 34%, transparent 62%), radial-gradient(ellipse at 50% 46%, rgba(147,51,234,0.14) 0%, rgba(134,25,143,0.34) 56%, rgba(28,5,40,0.82) 96%)'
                      : 'linear-gradient(to top, rgba(109,40,217,0.38) 0%, rgba(59,7,100,0.14) 32%, transparent 60%), radial-gradient(ellipse at 50% 46%, rgba(76,29,149,0.1) 0%, rgba(91,33,182,0.26) 58%, rgba(16,6,30,0.78) 96%)');

            // Upper focal glow / phase halo (bounded element, no blur filter)
            const showHalo = isBoneLord ? (p2 || p3) : p2;
            const haloBorder = isBoneLord
              ? (p3 ? 'border-red-500/45' : 'border-purple-400/35')
              : isZealot
                ? 'border-amber-400/40'
                : isBegotten
                  ? 'border-emerald-400/40'
                  : 'border-fuchsia-400/40';
            const haloBg = isBoneLord
              ? (p3
                  ? 'radial-gradient(circle, rgba(220,38,38,0.12) 0%, rgba(185,28,28,0.28) 54%, rgba(239,68,68,0.42) 68%, transparent 74%)'
                  : 'radial-gradient(circle, rgba(147,51,234,0.1) 0%, rgba(107,33,168,0.24) 54%, rgba(192,132,252,0.32) 68%, transparent 74%)')
              : isZealot
                ? 'radial-gradient(circle, rgba(245,158,11,0.1) 0%, rgba(217,119,6,0.24) 54%, rgba(251,191,36,0.36) 68%, transparent 74%)'
                : isBegotten
                  ? 'radial-gradient(circle, rgba(34,197,94,0.08) 0%, rgba(22,163,74,0.24) 54%, rgba(74,222,128,0.34) 68%, transparent 74%)'
                  : 'radial-gradient(circle, rgba(168,85,247,0.1) 0%, rgba(192,38,211,0.24) 54%, rgba(232,121,249,0.34) 68%, transparent 74%)';

            // Bounded swirling miasma (760px instead of 300% viewport so mobile stays fast; skipped in Lite Mode)
            const swirlBg = isBoneLord
              ? (p2
                  ? 'conic-gradient(from 0deg, transparent 0deg, rgba(147,51,234,0.22) 70deg, transparent 150deg, rgba(185,28,28,0.22) 240deg, transparent 360deg)'
                  : 'conic-gradient(from 0deg, transparent 0deg, rgba(220,38,38,0.26) 75deg, transparent 160deg, rgba(153,27,27,0.22) 250deg, transparent 360deg)')
              : isZealot
                ? 'conic-gradient(from 0deg, transparent 0deg, rgba(245,158,11,0.24) 75deg, transparent 165deg, rgba(217,119,6,0.2) 255deg, transparent 360deg)'
                : isBegotten
                  ? 'conic-gradient(from 0deg, transparent 0deg, rgba(34,197,94,0.22) 75deg, transparent 165deg, rgba(16,185,129,0.18) 255deg, transparent 360deg)'
                  : 'conic-gradient(from 0deg, transparent 0deg, rgba(168,85,247,0.24) 75deg, transparent 165deg, rgba(217,70,239,0.2) 255deg, transparent 360deg)';

            const swirlOpacity = isBoneLord ? (p3 ? 0.85 : p2 ? 0.72 : 0.55) : (p2 ? 0.72 : 0.38);
            const swirlDuration = isBoneLord ? (p3 ? '24s' : p2 ? '34s' : '46s') : (p2 ? '30s' : '50s');

            return (
              <div
                className="absolute inset-0 pointer-events-none overflow-hidden z-0 transition-all duration-1000"
                style={{ contain: 'strict' }}
              >
                {/* Layer 1: Combined phase-reactive color wash, perimeter vignette & underglow (1 static DOM layer) */}
                <div
                  className="absolute inset-0 transition-all duration-1000"
                  style={{ background: compositeBg }}
                />

                {/* Layer 2: Bounded rotating miasma ring (skipped in Lite Mode; masked center keeps boss art crisp) */}
                {!liteMode && (
                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[760px] h-[760px] rounded-full animate-spin transition-opacity duration-1000 will-change-transform"
                    style={{
                      animationDuration: swirlDuration,
                      animationDirection: 'reverse',
                      opacity: swirlOpacity,
                      background: swirlBg,
                      WebkitMaskImage: 'radial-gradient(circle, transparent 22%, #000 54%, transparent 72%)',
                      maskImage: 'radial-gradient(circle, transparent 22%, #000 54%, transparent 72%)',
                    }}
                  />
                )}

                {/* Layer 3: Phase 2 / 3 ritual halo / eclipse corona */}
                {showHalo && (
                  <div
                    className={`absolute left-1/2 top-[22%] -translate-x-1/2 -translate-y-1/2 ${p3 ? 'w-[500px] h-[500px]' : 'w-[430px] h-[430px]'} rounded-full border ${haloBorder} transition-all duration-1000 ${liteMode ? '' : 'animate-pulse'}`}
                    style={{
                      background: haloBg,
                      animationDuration: p3 ? '4s' : '5.5s',
                    }}
                  />
                )}
              </div>
            );
          })()}

          {/* Pre-Fight Boss Ritual Intro Banner */}
          {evolutionReveal && (
            <EvolutionReveal
              pairs={evolutionReveal.pairs}
              onDone={evolutionReveal.onDone}
              renderCard={renderCard}
              triggerSfx={triggerSfx}
            />
          )}
          <MenuFade>{bossIntroBanner && (
            <div
              onClick={() => {
                if (bossIntroTimerRef.current) {
                  window.clearTimeout(bossIntroTimerRef.current);
                  bossIntroTimerRef.current = null;
                }
                setBossIntroBanner(null);
              }}
              className="absolute inset-0 z-[60] flex flex-col items-center justify-center px-0 bg-black/70 backdrop-blur-[2.5px] cursor-pointer select-none animate-menu-fade-in overflow-hidden"
            >
              {/* Dramatic Backlit Boss Silhouette Looming Behind the Banner */}
              <div className="pointer-events-none relative w-full flex flex-col items-center justify-end">
                <div className="relative flex items-end justify-center w-full -mb-[72px] z-10">
                  {/* Accent Radial Backlight Halo so dark woodcut edges pop sharply */}
                  <div
                    className="pointer-events-none absolute left-1/2 bottom-0 -translate-x-1/2 w-[440px] h-[440px] rounded-full blur-[34px] opacity-85"
                    style={{
                      background:
                        bossIntroBanner.accent === 'crimson'
                          ? 'radial-gradient(circle at 50% 48%, rgba(220,38,38,0.52) 0%, rgba(127,29,29,0.28) 44%, transparent 74%)'
                          : bossIntroBanner.accent === 'violet'
                            ? 'radial-gradient(circle at 50% 48%, rgba(168,85,247,0.5) 0%, rgba(88,28,135,0.28) 44%, transparent 74%)'
                            : bossIntroBanner.accent === 'emerald'
                              ? 'radial-gradient(circle at 50% 48%, rgba(16,185,129,0.48) 0%, rgba(6,78,59,0.28) 44%, transparent 74%)'
                              : 'radial-gradient(circle at 50% 48%, rgba(245,158,11,0.48) 0%, rgba(146,64,14,0.28) 44%, transparent 74%)',
                    }}
                  />
                  <div
                    className="relative z-10 px-10 pt-8"
                    style={{
                      WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%)',
                      maskImage: 'linear-gradient(to bottom, #000 0%, #000 72%, transparent 100%)',
                    }}
                  >
                    <img
                      src={bossIntroBanner.silhouette}
                      alt={`${bossIntroBanner.type} silhouette`}
                      draggable={false}
                      className="h-[340px] max-w-[760px] w-auto object-contain select-none"
                      style={{
                        filter:
                          bossIntroBanner.accent === 'crimson'
                            ? 'drop-shadow(0 0 18px rgba(220,38,38,0.75)) drop-shadow(0 0 3px rgba(254,202,202,0.55))'
                            : bossIntroBanner.accent === 'violet'
                              ? 'drop-shadow(0 0 18px rgba(168,85,247,0.75)) drop-shadow(0 0 3px rgba(233,213,255,0.55))'
                              : bossIntroBanner.accent === 'emerald'
                                ? 'drop-shadow(0 0 18px rgba(16,185,129,0.72)) drop-shadow(0 0 3px rgba(167,243,208,0.52))'
                                : 'drop-shadow(0 0 18px rgba(245,158,11,0.72)) drop-shadow(0 0 3px rgba(254,243,199,0.55))',
                      }}
                    />
                  </div>
                </div>

                {/* Foreground Ritual Nameplate Strip */}
                <div
                  className={`w-full max-w-none relative z-20 py-6 sm:py-8 px-6 sm:px-10 text-center border-y shadow-[0_0_80px_rgba(0,0,0,0.95)] ${
                    bossIntroBanner.accent === 'crimson'
                      ? 'border-red-600/85 bg-[linear-gradient(90deg,transparent_0%,rgba(16,4,5,0.94)_14%,rgba(38,6,8,0.96)_50%,rgba(16,4,5,0.94)_86%,transparent_100%)] shadow-[0_0_90px_rgba(185,28,28,0.55)]'
                      : bossIntroBanner.accent === 'violet'
                        ? 'border-purple-500/80 bg-[linear-gradient(90deg,transparent_0%,rgba(14,8,20,0.94)_14%,rgba(32,12,48,0.96)_50%,rgba(14,8,20,0.94)_86%,transparent_100%)] shadow-[0_0_80px_rgba(126,34,206,0.45)]'
                        : bossIntroBanner.accent === 'emerald'
                          ? 'border-emerald-500/80 bg-[linear-gradient(90deg,transparent_0%,rgba(5,18,12,0.94)_14%,rgba(9,38,24,0.96)_50%,rgba(5,18,12,0.94)_86%,transparent_100%)] shadow-[0_0_80px_rgba(16,185,129,0.4)]'
                          : 'border-amber-600/80 bg-[linear-gradient(90deg,transparent_0%,rgba(18,11,6,0.94)_14%,rgba(38,22,10,0.96)_50%,rgba(18,11,6,0.94)_86%,transparent_100%)] shadow-[0_0_80px_rgba(217,119,6,0.42)]'
                  }`}
                >
                  <div className="flex items-center justify-center gap-3.5 mb-2.5">
                    <span className="h-px w-14 sm:w-24 bg-gradient-to-r from-transparent via-[#c49a5c]/80 to-[#f4d78b]" />
                    <span
                      className={`font-mono text-[11.5px] sm:text-[11px] font-bold uppercase tracking-[0.34em] ${
                        bossIntroBanner.accent === 'crimson'
                          ? 'text-red-400'
                          : bossIntroBanner.accent === 'violet'
                            ? 'text-purple-300'
                            : bossIntroBanner.accent === 'emerald'
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                      }`}
                    >
                      {bossIntroBanner.eyebrow}
                    </span>
                    <span className="h-px w-14 sm:w-24 bg-gradient-to-l from-transparent via-[#c49a5c]/80 to-[#f4d78b]" />
                  </div>

                  <div className="flex items-center justify-center my-1">
                    {(() => {
                      const titleStyle =
                        bossIntroBanner.accent === 'crimson'
                          ? {
                              gradient: 'from-[#fecaca] via-[#ef4444] to-[#7f1d1d]',
                              glow: 'drop-shadow(0 0 26px rgba(220,38,38,0.85)) drop-shadow(0 4px 14px rgba(0,0,0,0.98))',
                            }
                          : bossIntroBanner.accent === 'violet'
                            ? {
                                gradient: 'from-[#f3e8ff] via-[#c084fc] to-[#581c87]',
                                glow: 'drop-shadow(0 0 24px rgba(168,85,247,0.82)) drop-shadow(0 4px 14px rgba(0,0,0,0.98))',
                              }
                            : bossIntroBanner.accent === 'emerald'
                              ? {
                                  gradient: 'from-[#d1fae5] via-[#34d399] to-[#065f46]',
                                  glow: 'drop-shadow(0 0 24px rgba(16,185,129,0.78)) drop-shadow(0 4px 14px rgba(0,0,0,0.98))',
                                }
                              : {
                                  gradient: 'from-[#fef3c7] via-[#f59e0b] to-[#92400e]',
                                  glow: 'drop-shadow(0 0 24px rgba(245,158,11,0.8)) drop-shadow(0 4px 14px rgba(0,0,0,0.98))',
                                };
                      return (
                        <span className="relative inline-block mx-auto" style={{ filter: titleStyle.glow }}>
                          <span className="relative inline-block" style={{ isolation: 'isolate' }}>
                            <img
                              src={bossIntroBanner.img}
                              alt={bossIntroBanner.type === 'BoneLord' ? 'The Ossifex' : bossIntroBanner.type}
                              draggable={false}
                              className={`block w-auto object-contain ${
                                bossIntroBanner.type === 'BoneLord'
                                  ? 'max-h-24 sm:max-h-32'
                                  : 'max-h-20 sm:max-h-28'
                              }`}
                              style={{ filter: 'brightness(1.12) contrast(1.06)' }}
                            />
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${titleStyle.gradient}`}
                              style={{
                                mixBlendMode: 'multiply',
                                WebkitMaskImage: `url("${bossIntroBanner.img}")`,
                                maskImage: `url("${bossIntroBanner.img}")`,
                                WebkitMaskSize: '100% 100%',
                                maskSize: '100% 100%',
                                WebkitMaskRepeat: 'no-repeat',
                                maskRepeat: 'no-repeat',
                                WebkitMaskPosition: 'center',
                                maskPosition: 'center',
                              }}
                            />
                          </span>
                        </span>
                      );
                    })()}
                  </div>

                  <p className="mt-2.5 font-['Cinzel',_serif] italic text-xs sm:text-sm tracking-[0.1em] text-[#e6d1b0]/90">
                    {bossIntroBanner.subtitle}
                  </p>
                  <div className="mt-2.5 text-[11px] font-mono uppercase tracking-[0.28em] text-[#9b8265]/75">
                    Click or press Space to face the altar
                  </div>
                </div>
              </div>
            </div>
          )}</MenuFade>

          {/* Item Activation VFX Overlay (effect-specific GPU-composited feedback for all 8 relics) */}
          <ItemVfxOverlay vfx={activeItemVfx} />

          {/* Pre-Transition Boss Phase-End Arena Fracture Pulse (plays before Phase Transition banner) */}
          {bossPhaseBreaking !== null && isBossMatch && (
            <div
              aria-hidden="true"
              data-boss-phase-breaking-overlay="true"
              className="pointer-events-none fixed inset-0 z-[56] animate-boss-phase-edge"
              style={{
                background:
                  'radial-gradient(ellipse at center, transparent 42%, rgba(153, 27, 27, 0.34) 76%, rgba(220, 38, 38, 0.72) 100%)',
                boxShadow: 'inset 0 0 90px rgba(239, 68, 68, 0.65), inset 0 0 28px rgba(254, 202, 202, 0.35)',
              }}
            />
          )}

          {/* Cinematic Boss Phase-Shift Banner (Phase II / Phase III) */}
          <MenuFade>{isPhaseTransition && isBossMatch && (() => {
            const isBL = bossState.type === 'BoneLord';
            const phaseRoman = bossPhase === 3 ? 'III' : 'II';
            const phaseTitle = isBL
              ? (bossPhase === 3 ? 'THE BLOOD MOON DESCENDS' : 'SHADOW INVERSION')
              : bossState.type === 'The Weaver'
                ? 'THE WEAVER REFUSES'
                : bossState.type === 'Zealot'
                  ? 'THE ZEALOT ASCENDS'
                  : 'THE PRESS AWAKENS';
            const phaseSub = isBL
              ? (bossPhase === 3
                  ? 'The ossuary sky splits open — endure the Eclipse.'
                  : 'Power and flesh invert beneath the Ossifex’s gaze.')
              : bossState.type === 'Zealot'
                ? 'Stone walls encase your field. Your next turn is seized.'
                : 'The gauge resets. Brace for the second movement.';

            return (
              <div
                onClick={dismissPhaseTransition}
                className="fixed inset-0 z-[58] pointer-events-auto cursor-pointer bg-black/45 flex items-center justify-center select-none"
              >
                <div className="edge-band edge-band--full edge-band--red w-full relative py-7 px-6 text-center animate-menu-fade-in">
                  <div className="flex items-center justify-center gap-3 mb-1.5">
                    <span className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-red-500/80" />
                    <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.34em] text-red-400">
                      Phase {phaseRoman}
                    </span>
                    <span className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-red-500/80" />
                  </div>
                  <div className="font-['Cinzel',_serif] font-black text-2xl sm:text-4xl uppercase tracking-[0.2em] text-[#f7e5c4] drop-shadow-[0_2px_18px_rgba(220,38,38,0.75)]">
                    {phaseTitle}
                  </div>
                  <p className="mt-1.5 font-['Cinzel',_serif] italic text-xs sm:text-sm tracking-[0.08em] text-[#d6b79c]/90">
                    {phaseSub}
                  </p>
                  <div className="mt-3 text-[11px] font-mono uppercase tracking-[0.28em] text-[#9b8265]/80">
                    Click or press Space to continue
                  </div>
                </div>
              </div>
            );
          })()}</MenuFade>
          {/* Zealot Phase 2 Diegetic Turn-Skip Banner */}
          <MenuFade>{zealotParalyzedBanner && (
            <div
              onClick={() => {
                setZealotParalyzedBanner(false);
                handleEndTurn(true);
              }}
              className="fixed inset-0 z-[59] pointer-events-auto cursor-pointer bg-black/45 flex items-center justify-center select-none"
            >
              <div className="edge-band edge-band--full edge-band--red w-full relative py-6 px-6 text-center animate-menu-fade-in">
                <div className="font-mono text-[11.5px] font-bold uppercase tracking-[0.34em] text-red-400 mb-1">
                  ✦ The Zealot&rsquo;s Grace ✦
                </div>
                <div className="font-['Cinzel',_serif] font-black text-xl sm:text-3xl uppercase tracking-[0.22em] text-[#f5e6cc] drop-shadow-[0_2px_16px_rgba(220,38,38,0.8)]">
                  Turn Seized
                </div>
                <p className="mt-1 font-['Cinzel',_serif] italic text-xs sm:text-sm tracking-[0.08em] text-stone-300/90">
                  Paralyzed in stone — the serpent strikes unopposed.
                </p>
                <div className="mt-3 text-[11px] font-mono uppercase tracking-[0.28em] text-[#9b8265]/80">
                  Click or press Space to continue
                </div>
              </div>
            </div>
          )}</MenuFade>

          {tutorialOutro && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 pointer-events-auto select-none animate-menu-fade-in">
              <div className="w-[92%] max-w-md p-5 rounded-[3px] border border-[#8c6747]/80 bg-[#120c08]/95 shadow-[0_8px_25px_rgba(0,0,0,0.95)] flex flex-col items-center text-center font-mono">
                <div className="text-[11.5px] tracking-[0.26em] uppercase mb-2 font-bold text-amber-700/80">
                  {tutorialOutro.won ? '+-- THE DUEL IS WON --+' : '+-- THE DUEL IS LOST --+'}
                </div>
                <p className="text-sm sm:text-base italic font-mono text-amber-100 mb-4 leading-snug">
                  "{tutorialOutro.tip}"
                </p>
                <button
                  onClick={endTutorialDuel}
                  className="bg-[#1e1510] hover:bg-[#2b1e17] active:bg-[#140e0a] border border-[#593d25] rounded-sm shadow-[0_2px_0_#0a0807] transition-all font-['Cinzel',_serif] font-bold text-[11px] uppercase tracking-widest text-[#ebd9bf] hover:text-white px-5 py-1 cursor-pointer"
                >
                  CONTINUE
                </button>
              </div>
            </div>
          )}
          {/* Dialogue Popup Overlay (Modal backdrop shields table from input during speech) */}
          <MenuFade>{bossState.activeDialogue && (
        <div
          className={`fixed inset-0 z-50 ${
            isTutorialDuel
              ? 'pointer-events-none bg-transparent'
              : 'bg-black/60 flex items-center justify-center pointer-events-auto'
          }`}
        >
          <div
            className={`pointer-events-auto select-none transition-all duration-300 ${
              isTutorialDuel
                ? getTutorialDialoguePosition(bossState.activeDialogue)
                : 'w-[92%] max-w-md'
            }`}
          >
              <div className={`p-4 sm:p-5 rounded-[3px] border flex flex-col items-center text-center font-mono w-full ${
                bossState.type === 'BoneLord' && !isTutorialDuel
                  ? 'border-red-800/90 bg-[radial-gradient(ellipse_at_top,#21080a_0%,#0d0506_75%)] shadow-[0_14px_40px_rgba(0,0,0,0.96),0_0_26px_rgba(185,28,28,0.35)]'
                  : 'border-[#8c6747]/80 bg-[#120c08]/95 shadow-[0_8px_25px_rgba(0,0,0,0.95)]'
              }`}>
                <div className={`text-[11.5px] tracking-[0.26em] uppercase mb-2 font-bold ${
                  bossState.type === 'BoneLord' && !isTutorialDuel
                    ? 'text-red-400/95'
                    : 'text-amber-700/80'
                }`}>
                  {isTutorialDuel
                    ? `+-- THEMS THE RULES (${dialogueTotalSteps - dialogueQueue.length}/${dialogueTotalSteps}) --+`
                    : bossState.type === 'BoneLord'
                      ? '✦ THE OSSIFEX ✦'
                      : '+-- OCCULT WHISPERS --+'}
                </div>
                <p className="text-sm sm:text-base italic font-mono text-amber-100 mb-3 leading-snug">
                  "{bossState.activeDialogue}"
                </p>
                <button
                  onClick={() => {
                    if (dialogueQueue.length > 0) {
                      const nextMessage = dialogueQueue[0];
                      setDialogueQueue(prev => prev.slice(1));
                      setBossState(prev => ({ ...prev, activeDialogue: nextMessage }));
                      return;
                    }

                    if (bossState.type === 'Zealot' && bossState.phase === 2 && bossState.skipNextPlayerTurn) {
                      setBossState(prev => ({
                        ...prev,
                        activeDialogue: null,
                      }));
                      handleEndTurn(true);
                      return;
                    }

                    if (bossState.type === 'The Begotten' || (bossState.type as any) === 'Goobert') {
                      setBossState(prev => ({
                        ...prev,
                        activeDialogue: null,
                        bgHex: '#2AA331',
                        bgTransitionDuration: 6,
                      }));
                    } else if (bossState.type === 'BoneLord') {
                      setBossState(prev => ({
                        ...prev,
                        activeDialogue: null,
                        bgHex: '#300202',
                        bgTransitionDuration: 8,
                      }));

                      // If Phase 3 is active and Blood Moon is waiting in the heavens, slam it down now
                      if (bossPhase === 3 && !enemyBoard.some(c => c?.isMassive)) {
                        setIsBoardRumbling(true);
                        triggerSfx('hit');
                        if (typeof ChiptuneAudio !== 'undefined' && (ChiptuneAudio as any).playFinalBossPhase3) {
                          (ChiptuneAudio as any).playFinalBossPhase3(0.6);
                        }

                        setTimeout(() => {
                          const bloodMoonCard = {
                            ...cloneCard(ALL_CARD_LOOKUP['BLOOD MOON'], 0),
                            id: `blood-moon-${Date.now()}`
                          };
                          setEnemyBoard([bloodMoonCard, null, null, null]);
                          setIsBloodMoonDropping(true);
                          setTimeout(() => {
                            setIsBoardRumbling(false);
                            setIsBloodMoonDropping(false);
                          }, 2400);
                        }, 300);
                      }
                    } else {
                      setBossState(prev => ({ ...prev, activeDialogue: null }));
                    }
                  }}
                  className={
                    isTutorialDuel
                      ? "bg-[#1e1510] hover:bg-[#2b1e17] active:bg-[#140e0a] border border-[#593d25] rounded-sm shadow-[0_2px_0_#0a0807] transition-all font-['Cinzel',_serif] font-bold text-[11px] uppercase tracking-widest text-[#ebd9bf] hover:text-white px-5 py-1 cursor-pointer"
                      : "bg-[#181310] hover:bg-[#231b16] active:bg-[#120e0b] border border-[#2f241c] rounded-sm shadow-[0_2px_0_#0a0807,inset_0_1px_0_rgba(255,255,255,0.06)] active:translate-y-[1px] active:shadow-none transition-all duration-75 font-['Cinzel',_serif] font-bold text-xs uppercase tracking-widest text-[#cfb794] hover:text-[#f3ede2] px-6 py-2 cursor-pointer select-none"
                  }
                >
                  {dialogueQueue.length > 0 ? (isTutorialDuel ? 'NEXT RULE →' : 'CONTINUE') : (isTutorialDuel ? 'BEGIN DUEL' : 'CONTINUE')}
                </button>
              </div>
            </div>
          </div>
        )}</MenuFade>

          {/* Post-Ossifex Triumph Overlay */}
          {bossState.isRitualComplete && (
            <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/88 backdrop-blur-sm p-4 font-mono select-none animate-menu-fade-in">
              <div className="relative max-w-lg w-full text-center rounded-[3px] border border-[#c89d4c]/85 bg-[radial-gradient(ellipse_at_top,#26160b_0%,#110a07_58%,#090605_100%)] p-7 sm:p-9 shadow-[0_28px_70px_rgba(0,0,0,0.98),0_0_60px_rgba(212,175,55,0.22)] overflow-hidden">
                <span className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-[#e5c16b]/85" />
                <span className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-[#e5c16b]/85" />
                <span className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-[#e5c16b]/85" />
                <span className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-[#e5c16b]/85" />

                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-[#d4af37]/85" />
                  <span className="text-[11.5px] font-mono font-bold uppercase tracking-[0.32em] text-[#e5c16b]">
                    Sanctuary Seal Broken
                  </span>
                  <span className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-[#d4af37]/85" />
                </div>

                <h2 className="font-['Cinzel',_serif] text-2xl sm:text-3xl font-black uppercase tracking-[0.2em] text-[#fae7b8] drop-shadow-[0_2px_18px_rgba(234,179,8,0.45)] mb-2">
                  The Ossifex Lies Bound
                </h2>
                <p className="font-['Cinzel',_serif] italic text-xs sm:text-sm text-[#d4bea0]/90 mb-7 leading-relaxed">
                  {finalBossesDefeated >= 3
                    ? 'Three times bound. No higher mark is carved in the archive: S++ is yours.'
                    : finalBossesDefeated === 2
                      ? 'Twice bound: S+ is yours. One more would carve S++, the highest mark there is.'
                      : 'The sacred ritual has been completed. Will you seal the archive, or descend further into madness?'}
                </p>

                <div className="flex flex-col gap-3">
                  <button
                    onClick={handleEndRitual}
                    className="bg-gradient-to-b from-[#3b2814] to-[#20150a] hover:from-[#4d341a] hover:to-[#2a1b0d] active:translate-y-[1px] border border-[#e5c16b]/90 rounded-[2px] shadow-[0_4px_18px_rgba(212,175,55,0.28),inset_0_1px_0_rgba(255,244,200,0.22)] transition-all duration-100 font-['Cinzel',_serif] font-bold text-xs uppercase tracking-[0.22em] text-[#fff2cc] hover:text-white px-6 py-3 cursor-pointer select-none"
                  >
                    Seal the Archives · Claim Victory
                  </button>
                  <button
                    onClick={handleContinueRitual}
                    className="bg-[#18120e] hover:bg-[#241a14] active:translate-y-[1px] border border-[#5a422c]/85 hover:border-[#c99b56] rounded-[2px] shadow-[0_2px_0_#0a0807] transition-all duration-100 font-['Cinzel',_serif] font-bold text-xs uppercase tracking-[0.2em] text-[#cbb28d] hover:text-[#f6e8cc] px-6 py-2.5 cursor-pointer select-none"
                  >
                    Continue the Ritual · {getLapName(finalBossesDefeated)}
                  </button>
                  <p className="text-[11.5px] leading-relaxed text-[#a98f6d]">
                    A new seed from Act I. Your deck, relics and blood come with you. Foes fight at full
                    strength and take <span className="text-[#fecaca] font-bold">+{getWinTargetForLap(finalBossesDefeated)}</span> to fell; you still fall at -5.{' '}
                    <span className="text-[#fecaca]">
                      {getBleedRule(finalBossesDefeated, activeVows) === 'open'
                        ? 'You begin every duel already Bleeding Out.'
                        : 'Lose Blood in a duel and you Bleed Out, leaking more each turn.'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {isBossMatch && (
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.12)_0%,transparent_75%)] animate-pulse" />
          )}


  {/* Battlefield Stage: Proportional Positioning Canvas */}
          <div className="relative w-full flex-1 min-h-0 flex items-center justify-center z-10">
            <div className="relative w-[860px] sm:w-[920px] h-[550px] shrink-0">

              {/* FIXED LEFT FLANK: Wraps BOTH Upper Tier AND Lower Tier in a single column */}
              <div className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 flex flex-col items-center justify-between h-[510px] w-44 select-none pointer-events-auto py-1 z-20 scale-105 origin-left">
                
                {/* Upper Tier: Stage Text & Active Totems */}
                <div className="flex flex-col items-center justify-center text-center gap-1.5 w-full relative -translate-y-5 sm:-translate-y-6 -translate-x-6 sm:-translate-x-8">
                  {/* Stage Text on Individual Lines */}
                  <div className="flex flex-col items-center justify-center select-none text-center">
                    <h2 className={`font-['Cinzel',_serif] font-black text-base sm:text-lg tracking-[0.25em] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${
                      isBossMatch && bossState.type === 'BoneLord'
                        ? 'text-red-200 drop-shadow-[0_0_12px_rgba(220,38,38,0.65)]'
                        : 'text-[#d6ba94]'
                    }`}>
                      {isBossMatch
                        ? (bossState.type === 'Zealot'
                            ? "The Zealot"
                            : bossState.type === 'The Begotten' || (bossState.type as any) === 'Goobert'
                              ? "The Begotten"
                              : bossState.type === 'BoneLord'
                                ? "The Ossifex"
                                : "The Weaver")
                        : currentStageName}
                    </h2>
                    <StageDepthPlaque
                      label={
                        isBossMatch
                          ? bossState.type === 'BoneLord'
                            ? bossPhase === 1
                              ? 'Phase I • Ossuary'
                              : bossPhase === 2
                                ? 'Phase II • Shadow'
                                : 'Phase III • Eclipse'
                            : `Stage ${stage} • Phase ${bossPhase}`
                          : `Stage ${stage} • Depth ${level}`
                      }
                      isBoss={isBossMatch}
                      isBoneLord={isBossMatch && bossState.type === 'BoneLord'}
                      bossPhase={bossPhase}
                      breakingPhase={bossPhaseBreaking}
                    />
                  </div>

                  {/* Physical Stitched Effigy & Enemy Poppet Table Display */}
                  {(Boolean(bossTotem && (!isBossMatch || bossState.type === 'The Weaver')) || Boolean(activeTotem?.head && activeTotem?.body)) && (() => {
                    const showEnemyPoppet = Boolean(bossTotem && (!isBossMatch || bossState.type === 'The Weaver'));
                    const showPlayerEffigy = Boolean(activeTotem?.head && activeTotem?.body);
                    const isDual = showEnemyPoppet && showPlayerEffigy;

                    const renderDoll = (opts: {
                      uid: string;
                      roleLabel: string;
                      tooltipTitle: string;
                      tribeName: string;
                      sigilName: string;
                      theme: 'player' | 'weaver' | 'foe';
                    }) => {
                      const { uid, roleLabel, tooltipTitle, tribeName, sigilName, theme } = opts;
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
                        <div key={uid} className={`group relative z-10 hover:z-[80] flex flex-col items-center select-none cursor-help ${isWeaver || isFoe ? '-translate-y-1.5' : ''}`}>
                          {/* Physical Stitched Burlap Doll Container */}
                          <div className={`relative z-20 flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.05] ${isDual ? 'h-[100px]' : 'h-[106px]'} aspect-[235/347]`}>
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
                          <EffigySpecimenTag
                            roleLabel={roleLabel}
                            tribeName={tribeName}
                            sigilName={sigilName}
                            theme={theme}
                          />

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

                    return (
                      <div className={`flex flex-row items-end justify-center w-full mt-0.5 ${isDual ? 'gap-1 -mx-2' : 'gap-2'}`}>
                        {showEnemyPoppet && bossTotem && renderDoll({
                          uid: 'enemy',
                          roleLabel: isBossMatch && bossState.type === 'The Weaver' ? 'Weaver Poppet' : 'Foe Poppet',
                          tooltipTitle: isBossMatch && bossState.type === 'The Weaver' ? "Weaver's Poppet" : 'Foe Poppet',
                          tribeName: (bossTotem as any).class || (bossTotem as any).tribe || (bossTotem as any).head || 'Canine',
                          sigilName: (bossTotem as any).sigil || (bossTotem as any).body || '',
                          theme: isBossMatch && bossState.type === 'The Weaver' ? 'weaver' : 'foe',
                        })}
                        {showPlayerEffigy && renderDoll({
                          uid: 'player',
                          roleLabel: 'Effigy',
                          tooltipTitle: 'Stitched Effigy',
                          tribeName: activeTotem.head || 'Canine',
                          sigilName: activeTotem.body || '',
                          theme: 'player',
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Lower Tier: End Turn Button & Utility Plaques */}
                <div className="flex flex-col items-center gap-0 w-full mt-auto mb-0 pt-0 relative translate-y-0">
                  {/* Diegetic Blood-Prick Talisman (Sculpted Forged-Iron & Tarnished-Brass Plinth) */}
                  <div className="flex flex-col items-center mt-0.5 -translate-x-6 sm:-translate-x-8 group select-none">
                    <div className="relative flex items-center justify-center">
                      {/* Sculpted Outer Forged-Iron & Tarnished-Brass Plinth Bezel SVG */}
                      <svg
                        viewBox="-8 -8 116 116"
                        className={`pointer-events-none absolute -inset-[9px] w-[calc(100%+18px)] h-[calc(100%+18px)] z-20 overflow-visible transition-all duration-200 ${
                          isTalismanPricked
                            ? 'translate-y-1 scale-[0.98]'
                            : phase === 'PLAY'
                              ? 'group-active:translate-y-1 group-active:scale-[0.98]'
                              : 'opacity-60'
                        }`}
                        aria-hidden="true"
                      >
                        <defs>
                          <linearGradient id="plinthBezelBrass" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor={isTalismanPricked ? '#ef4444' : '#c9a063'} />
                            <stop offset="45%" stopColor={isTalismanPricked ? '#7f1d1d' : '#5e3f20'} />
                            <stop offset="100%" stopColor="#1b1109" />
                          </linearGradient>
                          <linearGradient id="plinthIronRing" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#4f4034" />
                            <stop offset="50%" stopColor="#201915" />
                            <stop offset="100%" stopColor="#0b0807" />
                          </linearGradient>
                        </defs>

                        {/* Outer cast-iron shadow ring */}
                        <circle cx="50" cy="50" r="52.4" fill="none" stroke="#060404" strokeWidth="3.2" />
                        {/* Main forged iron & tarnished brass outer rim */}
                        <circle
                          cx="50"
                          cy="50"
                          r="51.2"
                          fill="none"
                          stroke="url(#plinthIronRing)"
                          strokeWidth="3.4"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="49.7"
                          fill="none"
                          stroke="url(#plinthBezelBrass)"
                          strokeWidth="1.2"
                          className={`transition-all duration-200 ${
                            isTalismanPricked
                              ? 'stroke-[#ef4444] drop-shadow-[0_0_5px_rgba(239,68,68,0.9)]'
                              : 'group-hover:stroke-[#ef4444] group-hover:drop-shadow-[0_0_4px_rgba(239,68,68,0.75)]'
                          }`}
                        />

                        {/* Engraved Arcane Compass Tick Ring (32 precision graduation notches) */}
                        <g
                          className={`transition-all duration-200 ${
                            isTalismanPricked
                              ? 'stroke-[#ef4444] drop-shadow-[0_0_3px_rgba(239,68,68,0.85)]'
                              : 'stroke-[#6b5642]/70 group-hover:stroke-[#dc2626]'
                          }`}
                        >
                          {Array.from({ length: 32 }, (_, i) => {
                            const deg = i * 11.25;
                            const isCardinal = i % 8 === 0;
                            const isOrdinal = i % 4 === 0 && !isCardinal;
                            const rOut = 48.2;
                            const rIn = isCardinal ? 44.8 : isOrdinal ? 45.6 : 46.7;
                            return (
                              <line
                                key={i}
                                x1="50"
                                y1={50 - rOut}
                                x2="50"
                                y2={50 - rIn}
                                strokeWidth={isCardinal ? '1.15' : isOrdinal ? '0.85' : '0.55'}
                                transform={`rotate(${deg} 50 50)`}
                              />
                            );
                          })}
                        </g>

                        {/* 4 Cardinal Forged Brass Spear-Clasps Gripping the Plinth Rim (N / E / S / W) */}
                        {[0, 90, 180, 270].map((deg) => (
                          <g key={`card-${deg}`} transform={`rotate(${deg} 50 50)`}>
                            <path
                              d="M 46.2 -3.6 L 53.8 -3.6 L 55.2 0.8 L 52.2 3.4 L 47.8 3.4 L 44.8 0.8 Z"
                              fill="url(#plinthBezelBrass)"
                              stroke="#120a06"
                              strokeWidth="0.9"
                            />
                            <circle
                              cx="50"
                              cy="-0.4"
                              r="1.35"
                              fill={isTalismanPricked ? '#fca5a5' : '#1b1109'}
                              stroke={isTalismanPricked ? '#ef4444' : '#e5c185'}
                              strokeWidth="0.5"
                              className="transition-colors duration-200 group-hover:fill-[#ef4444]"
                            />
                          </g>
                        ))}

                        {/* 4 Ordinal Forged Iron & Brass Rivet Lugs (NE / SE / SW / NW) */}
                        {[45, 135, 225, 315].map((deg) => (
                          <g key={`ord-${deg}`} transform={`rotate(${deg} 50 50)`}>
                            <rect
                              x="47.2"
                              y="-2.6"
                              width="5.6"
                              height="4.4"
                              rx="1"
                              fill="url(#plinthIronRing)"
                              stroke="#8f6a38"
                              strokeWidth="0.65"
                            />
                            <circle cx="50" cy="-0.4" r="1.0" fill="#cfa668" stroke="#180f08" strokeWidth="0.4" />
                          </g>
                        ))}
                      </svg>

                      <button
                          onClick={handleTalismanPrick}
                          disabled={phase !== 'PLAY' || isTalismanPricked}
                          title={phase === 'PLAY' ? "Prick your finger upon the iron dish to seal your assault" : "Awaiting your turn..."}
                          style={{
                            backgroundImage: `radial-gradient(circle at 38% 30%, rgba(36,30,28,0.45), rgba(13,11,13,0.84) 70%, rgba(7,5,7,0.95) 100%), url("${import.meta.env.BASE_URL || './'}assets/text/slate.jpg")`,
                            backgroundSize: 'cover, 140px 140px',
                            backgroundPosition: 'center, center',
                          }}
                          className={`relative overflow-hidden w-[132px] h-[132px] sm:w-[142px] sm:h-[142px] rounded-full bg-[#131114] border-0 flex items-center justify-center select-none outline-none transition-all duration-200 ${
                            isTalismanPricked
                              ? 'translate-y-1 scale-[0.98] shadow-[0_1px_0_#070504,inset_0_5px_14px_rgba(0,0,0,0.98),0_0_28px_rgba(239,68,68,0.85)] cursor-default'
                              : phase === 'PLAY'
                                ? 'shadow-[0_6px_16px_rgba(0,0,0,0.92),inset_0_2px_10px_rgba(0,0,0,0.9)] hover:shadow-[0_0_24px_rgba(239,68,68,0.55),0_0_44px_rgba(185,28,28,0.3),inset_0_0_16px_rgba(185,28,28,0.35)] cursor-pointer active:translate-y-1 active:scale-[0.98]'
                                : 'opacity-60 shadow-[0_4px_12px_rgba(0,0,0,0.75)] cursor-not-allowed'
                          }`}
                        >
                          {/* Inner Radial Bloodlight Atmosphere (Hover & Pricked) */}
                          <div
                            className={`absolute inset-0 rounded-full transition-opacity duration-300 pointer-events-none ${
                              isTalismanPricked
                                ? 'opacity-100 bg-[radial-gradient(circle,rgba(220,38,38,0.35)_0%,rgba(153,27,27,0.15)_55%,transparent_75%)]'
                                : 'opacity-0 group-hover:opacity-100 bg-[radial-gradient(circle,rgba(220,38,38,0.25)_0%,rgba(153,27,27,0.1)_50%,transparent_75%)]'
                            }`}
                          />

                          {/* Outermost Band: Full-Bleed Perimeter Zalgo Inscription Loop */}
                          <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                            <defs>
                              <path
                                id="talismanOuterZalgoPath"
                                d="M 50, 6.5 a 43.5,43.5 0 1,1 0,87 a 43.5,43.5 0 1,1 0,-87"
                              />
                            </defs>
                            <text
                              className={`font-mono text-[3.7px] font-bold select-none tracking-[0.03em] transition-all duration-200 ${
                                isTalismanPricked
                                  ? 'fill-[#ef4444] drop-shadow-[0_0_3px_rgba(239,68,68,0.7)]'
                                  : 'fill-[#0a090b] group-hover:fill-[#ef4444] group-hover:drop-shadow-[0_0_3px_rgba(239,68,68,0.6)]'
                              }`}
                            >
                              <textPath
                                href="#talismanOuterZalgoPath"
                                startOffset="0%"
                                textLength="273.3"
                                lengthAdjust="spacing"
                              >
                                S̴̵̷A̸̷N̴̵̷G̸̷U̴̵̷I̸̷S̴̵̷ • E̸̷X̴̵̷C̴̵̷I̸̷D̴̵̷I̸̷U̴̵̷M̸̷ • ᚛ᚨ̴̵̷ᛚ̴̵̷ᛏ̴̵̷ᚨ̴̵̷ᚱ̴̵̷᚜ • O̸̷B̸̷L̴̵̷A̴̵̷T̸̷I̸̷O̴̵̷ • M̸̷O̴̵̷R̸̷T̴̵̷A̸̷L̸̷I̸̷S̴̵̷ • S̴̵̷A̸̷N̴̵̷G̸̷U̴̵̷I̸̷S̴̵̷ • E̸̷X̴̵̷C̴̵̷I̸̷D̴̵̷I̸̷U̴̵̷M̸̷ • ᚛ᚨ̴̵̷ᛚ̴̵̷ᛏ̴̵̷ᚨ̴̵̷ᚱ̴̵̷᚜ • O̸̷B̸̷L̴̵̷A̴̵̷T̸̷I̸̷O̴̵̷ • M̸̷O̴̵̷R̸̷T̴̵̷A̸̷L̸̷I̸̷S̴̵̷ •
                              </textPath>
                            </text>
                          </svg>

                          {/* Plinth Fissures: hairline cracks running in from the rim */}
                          <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 w-full h-full z-[5]" aria-hidden="true">
                            <defs>
                              <g id="plinthFissures" fill="none" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M 8 24 L 14 27 L 13 33 L 21 36 L 24 43 L 31 45" />
                                <path d="M 13 33 L 6 37" />
                                <path d="M 21 36 L 24 30 L 22 25" />
                                <path d="M 91 74 L 85 72 L 84 66 L 77 64 L 74 57" />
                                <path d="M 84 66 L 90 63" />
                                <path d="M 77 64 L 79 70 L 76 76" />
                                <path d="M 26 92 L 29 86 L 27 80 L 33 76 L 32 70" />
                                <path d="M 29 86 L 36 88" />
                                <path d="M 76 9 L 72 14 L 75 19 L 70 23 L 71 29" />
                                <path d="M 98 48 L 92 50 L 90 55" />
                                <path d="M 2 55 L 8 57 L 10 62" />
                              </g>
                            </defs>
                            <use href="#plinthFissures" stroke="rgba(255,235,210,0.14)" strokeWidth="0.5" transform="translate(0.5 0.6)" className={`transition-opacity duration-200 ${isTalismanPricked ? 'opacity-0' : 'group-hover:opacity-0'}`} />
                            <use
                              href="#plinthFissures"
                              strokeWidth="0.9"
                              className={`transition-all duration-200 ${
                                isTalismanPricked
                                  ? 'stroke-[#ef4444] drop-shadow-[0_0_3px_rgba(239,68,68,0.8)]'
                                  : 'stroke-[#050405] opacity-90 group-hover:stroke-[#ef4444] group-hover:opacity-100 group-hover:drop-shadow-[0_0_3px_rgba(239,68,68,0.7)]'
                              }`}
                            />
                          </svg>

                          {/* Pentagram PNG: black at rest, lit on hover/prick */}
                          <img
                            src={`${import.meta.env.BASE_URL || './'}assets/text/plinth.png`}
                            alt=""
                            draggable={false}
                            className={`absolute inset-[8%] w-[84%] h-[84%] object-contain pointer-events-none select-none transition-all duration-200 ${
                              isTalismanPricked
                                ? 'brightness-110 saturate-150 drop-shadow-[0_0_4px_rgba(255,120,120,1)] drop-shadow-[0_0_14px_rgba(239,68,68,1)] drop-shadow-[0_0_32px_rgba(220,38,38,0.95)]'
                                : 'brightness-[0.12] opacity-90 group-hover:brightness-110 group-hover:saturate-150 group-hover:opacity-100 group-hover:drop-shadow-[0_0_4px_rgba(255,120,120,1)] group-hover:drop-shadow-[0_0_14px_rgba(239,68,68,1)] group-hover:drop-shadow-[0_0_32px_rgba(220,38,38,0.95)]'
                            }`}
                          />

                          {/* Inner Core SVG */}
                          <svg viewBox="0 0 100 100" className="relative z-10 w-[92px] h-[92px] sm:w-[106px] sm:h-[106px] overflow-visible pointer-events-none transition-transform duration-150">
                            <defs>
                              <path
                                id="talismanInnerZalgoPath"
                                d="M 50, 12.5 a 37.5,37.5 0 1,1 0,75 a 37.5,37.5 0 1,1 0,-75"
                              />
                            </defs>

                            {/* Plinth Inner Engraved Groove & Ring */}
                            <circle
                              cx="50"
                              cy="50"
                              r="44.2"
                              fill="none"
                              stroke={isTalismanPricked ? '#991b1b' : '#3a2d22'}
                              strokeWidth="1.2"
                              strokeDasharray="3 2.5"
                              className="transition-colors duration-200 group-hover:stroke-[#991b1b]"
                            />
                            <circle
                              cx="50"
                              cy="50"
                              r="41.8"
                              fill="none"
                              stroke={isTalismanPricked ? '#7f1d1d' : '#0a090b'}
                              strokeWidth="1.8"
                              className="transition-colors duration-200 group-hover:stroke-[#7f1d1d]"
                            />

                            {/* Inner Ring: 360-Degree Zalgo Inscription Loop */}
                            <text
                              className={`font-mono text-[4.1px] font-bold select-none tracking-[0.04em] transition-all duration-200 ${
                                isTalismanPricked
                                  ? 'fill-[#ef4444] drop-shadow-[0_0_3px_rgba(239,68,68,0.75)]'
                                  : 'fill-[#0a090b] group-hover:fill-[#ef4444] group-hover:drop-shadow-[0_0_3px_rgba(239,68,68,0.6)]'
                              }`}
                            >
                              <textPath
                                href="#talismanInnerZalgoPath"
                                startOffset="0%"
                                textLength="235.6"
                                lengthAdjust="spacing"
                              >
                                S̴̵̷A̸̷C̴̵̷R̴̵̷I̸̷F̴̵̷I̸̷C̴̵̷I̸̷U̴̵̷M̸̷ • M̴̵̷O̸̷R̴̵̷T̸̷I̸̷S̴̵̷ • S̴̵̷A̸̷N̴̵̷G̸̷U̴̵̷I̸̷S̴̵̷ • ᚛ᛟ̴̵̷ᛋ̴̵̷ᚱ̴̵̷ᛏ̴̵̷ᚦ̴̵̷᚜ • V̴̵̷O̸̷I̴̵̷D̸̷ • S̴̵̷A̸̷C̴̵̷R̴̵̷I̸̷F̴̵̷I̸̷C̴̵̷I̸̷U̴̵̷M̸̷ • M̴̵̷O̸̷R̴̵̷T̸̷I̸̷S̴̵̷ • S̴̵̷A̸̷N̴̵̷G̸̷U̴̵̷I̸̷S̴̵̷ • ᚛ᛟ̴̵̷ᛋ̴̵̷ᚱ̴̵̷ᛏ̴̵̷ᚦ̴̵̷᚜ • V̴̵̷O̸̷I̴̵̷D̸̷ •
                              </textPath>
                            </text>

                            {/* Centermost Pupil & Living Eyeball (Tracks Mouse) */}
                            <TalismanEye isTalismanPricked={isTalismanPricked} />
                          </svg>
                        </button>
                    </div>

                      <pre
                        style={{ fontFamily: '"ArtMono", "DejaVu Sans Mono", monospace', letterSpacing: '0px' }}
                        className={`text-[5px] leading-[4.5px] whitespace-pre select-none pointer-events-none origin-top mt-4 -mb-4 transition-all duration-200 text-center ${
                          isTalismanPricked
                            ? 'scale-[0.38] text-red-400 font-bold drop-shadow-[0_0_8px_rgba(239,68,68,0.95)]'
                            : phase === 'PLAY'
                              ? 'scale-[0.46] text-[#a3907c] group-hover:text-red-400 group-hover:drop-shadow-[0_0_6px_rgba(239,68,68,0.7)]'
                              : 'scale-[0.46] text-stone-700'
                        }`}
                      >
                        {isTalismanPricked ? (
` ▄████████  ▄██████▄    ▄▄▄▄███▄▄▄▄     ▄▄▄▄███▄▄▄▄    ▄█     ███         ███        ▄████████ ████████▄  
███    ███ ███    ███ ▄██▀▀▀███▀▀▀██▄ ▄██▀▀▀███▀▀▀██▄ ███  ▀█████████▄ ▀█████████▄  ███    ███ ███   ▀███ 
███    █▀  ███    ███ ███   ███   ███ ███   ███   ███ ███▌   ▀███▀▀██    ▀███▀▀██   ███    █▀  ███    ███ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███   ▀     ███   ▀  ▄███▄▄▄     ███    ███ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███         ███     ▀▀███▀▀▀     ███    ███ 
███    █▄  ███    ███ ███   ███   ███ ███   ███   ███ ███     ███         ███       ███    █▄  ███    ███ 
███    ███ ███    ███ ███   ███   ███ ███   ███   ███ ███     ███         ███       ███    ███ ███   ▄███ 
████████▀   ▀██████▀   ▀█   ███   █▀   ▀█   ███   █▀  █▀    ▄████▀      ▄████▀      ██████████ ████████▀  `
                        ) : (
` ▄████████  ▄██████▄    ▄▄▄▄███▄▄▄▄     ▄▄▄▄███▄▄▄▄    ▄█     ███     
 ███    ███ ███    ███ ▄██▀▀▀███▀▀▀██▄ ▄██▀▀▀███▀▀▀██▄ ███  ▀█████████▄ 
███    █▀  ███    ███ ███   ███   ███ ███   ███   ███ ███▌   ▀███▀▀██ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███   ▀ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███     
███    █▄  ███    ███ ███   ███   ███ ███   ███   ███ ███     ███     
███    ███ ███    ███ ███   ███   ███ ███   ███   ███ ███     ███     
████████▀   ▀██████▀   ▀█   ███   █▀   ▀█   ███   █▀  █▀    ▄████▀    `
                        )}
                      </pre>
                    </div>

                  {/* Carved-Stone Utility Plaques (Expand when Dev Tools is hidden; compact when all 3 show) */}
                  <div className={`flex flex-col items-center w-full -translate-x-6 sm:-translate-x-8 ${showDevTools ? 'gap-1.5 mt-1.5' : 'gap-2.5 mt-2.5'}`}>
                    <RitualSlateButton
                      onClick={openViewDeck}
                      icon={<Layers className={showDevTools ? 'w-3.5 h-3.5' : 'w-4 h-4'} />}
                      label="VIEW DECK"
                      compact={showDevTools}
                    />
                    <RitualSlateButton
                      onClick={() => setShowPauseMenu(true)}
                      icon={<Menu className={showDevTools ? 'w-3.5 h-3.5' : 'w-4 h-4'} />}
                      label="SANCTUARY"
                      compact={showDevTools}
                    />
                    {showDevTools && (
                      <RitualSlateButton
                        onClick={openDevMenu}
                        label="DEV TOOLS"
                        title="Development Tools"
                        variant="dev"
                        compact={true}
                      />
                    )}
                  </div>
                </div>

              </div> {/* Closes FIXED LEFT FLANK */}

              {/* FIXED-WIDTH CENTER BATTLEFIELD: Absolute dead-center in the arena */}
                    <div data-table-column className="absolute left-1/2 -translate-x-1/2 -top-[79px] w-[500px] sm:w-[512px] max-w-full z-10 origin-top scale-[1.02]">
                  <div className={`w-full flex flex-col items-center justify-start ${isHeavyRecoil ? 'animate-heavy-recoil' : isBoardRumbling ? 'animate-board-rumble' : ''} ${isHitStop ? 'hitstop-freeze' : ''}`}>
                      {/* Opponent Field: Massive Boss 8-Zone Monolith OR Standard Rows 1 & 2 */}
                    {(() => {
                      const massiveBoss = enemyBoard.find(c => c?.isMassive);
                      if (massiveBoss) {
                        const isAttacking = activeAttacker?.isPlayer === false;
                        const isDamaged = damagedCard?.isPlayer === false;
                        const isHpFlashing = hpFlashingCard?.isPlayer === false;
                        const isDefending = activeDefendingLane?.isPlayer === false;
                        const isDestroyed = destroyedCard?.isPlayer === false;
                        const isSigilJitter = jitteringCard?.isPlayer === false;
                        const isZeroPower = zeroPowerShakingCard?.isPlayer === false;

                        let bossAnimClass = '';
                        if (isBloodMoonDropping) {
                          bossAnimClass = 'anim-blood-moon-drop z-50';
                        } else if (isAttacking) {
                          // Massive monolith always slams straight forward, ignoring lane strike angles
                          bossAnimClass = 'animate-lunge-e-straight z-50';
                        } else if (isZeroPower) {
                          bossAnimClass = 'animate-zero-power-shake z-45';
                        } else if (isDestroyed) {
                          bossAnimClass = 'animate-destroy-dissolve z-40';
                        } else if (isDamaged) {
                          bossAnimClass = 'animate-damage-shake z-45';
                        } else if (isSigilJitter) {
                          bossAnimClass = 'animate-sigil-jitter z-45';
                        }

                        const defBorder = isDefending && !isDamaged ? 'ring-2 ring-red-600/70 shadow-[0_0_20px_rgba(239,68,68,0.7)]' : '';

                        return (
                          <div className="relative w-full max-w-[420px] sm:max-w-[500px] h-[300px] sm:h-[332px] my-1 flex items-center justify-center overflow-visible select-none z-20">
                            <div
                              className={`relative w-full h-full rounded-sm overflow-hidden bg-cover bg-center shadow-[0_0_35px_rgba(185,28,28,0.35)] ${
                                isEnemyRetracting
                                  ? 'transition-all duration-700 ease-in-out -translate-y-28 opacity-0 pointer-events-none'
                                  : `${bossAnimClass}${defBorder}`
                              }`}
                              style={{
                                backgroundImage: `url(${BASE}/assets/cardbases/blood_moon.webp)`,
                                backgroundSize: '100% 100%',
                              }}
                            >
                              {/* Pulsing Crimson Atmospheric Aura */}
                              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.18)_0%,transparent_75%)] animate-pulse pointer-events-none" />
                              {tribeStrikeVfx
                                .filter(v => v.targetIsPlayer === false && v.isMassiveTarget)
                                .map(v => (
                                  <TribeAttackVfx
                                    key={v.id}
                                    styleType={v.style}
                                    direction={v.direction}
                                    className="!inset-[8%]"
                                  />
                                ))}

                              {/* 5 Sigil Icons Centered Between Sockets Under Card Art */}
                              <div
                                className="absolute flex items-center justify-between z-20 pointer-events-auto"
                                style={{
                                  left: '25%',
                                  width: '50%',
                                  top: '81.0%',
                                  transform: 'translateY(-50%)',
                                }}
                              >
                                {massiveBoss.sigils?.map((sigilName, sIdx) => {
                                  const artUrl = typeof getSigilArtUrl === 'function' ? getSigilArtUrl(sigilName) : undefined;
                                  return (
                                    <div
                                      key={`moon-sigil-${sIdx}`}
                                        onClick={() => {
                                          if (typeof setSigilDetailModal === 'function') {
                                            const desc = (SIGIL_DESCRIPTIONS as Record<string, string>)[sigilName] || '';
                                            setSigilDetailModal({ name: sigilName, desc });
                                          }
                                        }}
                                        className="w-1/5 flex items-center justify-center cursor-pointer transition-transform hover:scale-125 active:scale-95 select-none"
                                    >
                                      {artUrl ? (
                                        <img
                                          src={artUrl}
                                          alt={sigilName}
                                          className="w-7 h-7 sm:w-8 sm:h-8 object-contain filter contrast-125 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] drop-shadow-[0_0_8px_rgba(0,0,0,0.85)]"
                                          onError={(e) => {
                                            (e.currentTarget as HTMLElement).style.display = 'none';
                                          }}
                                        />
                                      ) : (
                                        <span className="text-sm">👁️</span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>

                              {/* Attack Number Centered in Left Stone Socket */}
                              <div
                                className="absolute pointer-events-none z-20 flex items-center justify-center select-none w-16 h-16"
                                style={{
                                  left: '17.6%',
                                  top: '81.6%',
                                  transform: 'translate(-50%, -50%)',
                                }}
                              >
                                <span className="font-['Cinzel',_serif] font-black text-2xl sm:text-3xl text-[#ebd9bf] leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
                                  {massiveBoss.attack}
                                </span>
                              </div>

                              {/* Health Number Centered in Right Stone Socket */}
                              <div
                                className="absolute pointer-events-none z-20 flex items-center justify-center select-none w-16 h-16"
                                style={{
                                  left: '82.2%',
                                  top: '81.6%',
                                  transform: 'translate(-50%, -50%)',
                                }}
                              >
                                <span
                                  className={`font-['Cinzel',_serif] font-black text-2xl sm:text-3xl leading-none transition-colors duration-150 ${
                                    isHpFlashing
                                      ? 'text-white drop-shadow-[0_0_12px_rgba(255,255,255,1)]'
                                      : 'text-red-500 drop-shadow-[0_2px_6px_rgba(220,38,38,0.95)]'
                                  }`}
                                >
                                  {massiveBoss.health}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      const hideBossCards = isBossMatch && Boolean(bossState.activeDialogue);

                      return (
                        <>
                          {/* Row 1: Opponent Queue Row */}
                           <div className={`relative flex justify-center items-center gap-2 sm:gap-2.5 mt-0 mb-1 w-full overflow-visible ${droppingQueueLane !== null ? 'z-40' : ''}`}>
                             {enemyQueue.map((rawCard, idx) => {
                               const card = hideBossCards ? null : rawCard;
                               const isDropping = droppingQueueLane === idx;
                               return (
                                 <div
                                   key={`e-queue-slot-${idx}`}
                                    className={`w-24 sm:w-28 h-36 sm:h-40 shrink-0 rounded-[2px] flex items-center justify-center relative box-border border border-black/70 bg-[#0b0a0c]/48 shadow-[inset_0_2px_12px_rgba(0,0,0,0.85)] overflow-visible ${isDropping ? 'z-40' : card ? 'z-20' : 'z-0'}`}
                                  >
                                    <div
                                      className="pointer-events-none absolute inset-0 rounded-[2px] opacity-[0.22] brightness-[0.55]"
                                      style={{
                                        backgroundImage: `url("${import.meta.env.BASE_URL || './'}assets/text/mapbg.jpg")`,
                                        backgroundSize: '260px 260px',
                                        backgroundPosition: `${idx * 73 + 12}px ${idx * 41 + 18}px`,
                                      }}
                                    />
                                    <div className="pointer-events-none absolute inset-[4px] rounded-[1px] border border-[#7f1d1d]/65 shadow-[0_0_6px_rgba(127,29,29,0.22)]" />
                                    {(!card || isDropping) && (
                                      <svg
                                        className={`w-7 h-7 sm:w-8 sm:h-8 pointer-events-none select-none transition-colors duration-500 ${
                                          battleWonAction
                                            ? battleWonIsBoss
                                              ? 'text-[#f3cf7a] animate-pulse drop-shadow-[0_0_12px_rgba(234,179,8,0.95)]'
                                              : 'text-red-500 animate-pulse drop-shadow-[0_0_8px_rgba(239,68,68,0.95)]'
                                            : 'text-[#c4a47c]/80 drop-shadow-[0_3px_5px_rgba(0,0,0,0.95)]'
                                        }`}
                                        style={{ transform: battleWonAction ? 'scaleY(-1)' : 'scaleY(1)', transition: 'transform 0.6s ease-in-out, color 0.5s' }}
                                        viewBox="0 0 24 28"
                                        fill="none"
                                      >
                                        <polygon points="12,1.5 14.2,4 12,6.5 9.8,4" fill="currentColor" opacity="0.85" />
                                        <path d="M12 6.5 L12 21.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square" />
                                        <path d="M5.5 15.5 L12 25.5 L18.5 15.5 L12 18.8 Z" fill="currentColor" />
                                      </svg>
                                    )}

                                   {card && (
                                     <div
                                       className={`w-full h-full flex items-center justify-center transition-all duration-300 ease-out ${
                                         card.isDying
                                           ? 'opacity-0 scale-75 pointer-events-none'
                                           : isEnemyRetracting
                                           ? 'transition-all duration-700 ease-in-out -translate-y-28 opacity-0 pointer-events-none'
                                           : isDropping
                                             ? 'transition-transform duration-300 ease-in-out translate-y-[calc(100%+8px)] z-40 opacity-100 brightness-100 scale-100 pointer-events-none'
                                             : 'animate-queue-slide-in opacity-70 brightness-[0.76] contrast-[0.94] saturate-[0.8] scale-[0.94]'
                                       }`}
                                     >
                                       {renderCard(card, {
                                         isOpponent: true,
                                         isQueue: true,
                                         laneIndex: idx,
                                         disableHoverScale: true,
                                       })}
                                     </div>
                                   )}
                                 </div>
                               );
                             })}
                           </div>

                           {/* Row 2: Opponent Active Board Slots */}
                           <div className="relative flex justify-center items-center gap-2 sm:gap-2.5 mt-0 mb-0 w-full overflow-visible">
                             {enemyBoard.map((rawCard, idx) => {
                                 const card = hideBossCards ? null : rawCard;
                                 const isAttackingThisLane = activeAttacker?.isPlayer === false && activeAttacker?.lane === idx;
                                 const isDamagedThisLane = damagedCard?.isPlayer === false && damagedCard?.lane === idx;
                                 const isDestroyedThisLane = destroyedCard?.isPlayer === false && destroyedCard?.lane === idx;
                                 const isIncineratingThisLane = incineratingLane === idx;
                                 const isHpFlashingThisLane = hpFlashingCard?.isPlayer === false && hpFlashingCard?.lane === idx;
                                 const isSigilJitterThisLane = jitteringCard?.isPlayer === false && jitteringCard?.lane === idx;
                                 const isDefendingThisLane = activeDefendingLane?.isPlayer === false && activeDefendingLane?.lane === idx;
                                 const isZeroPowerThisLane = zeroPowerShakingCard?.isPlayer === false && zeroPowerShakingCard?.lane === idx;
                                 const movingDeltaThisLane = card?.id ? lateralMovements[card.id] : undefined;
                                 const isMovingThisLane = movingDeltaThisLane !== undefined;
                                 const isShatteringThisLane = shatteringCards.some(s => !s.isPlayer && s.lane === idx);
                                 const movingLaneZ = movingDeltaThisLane !== undefined
                                   ? (movingDeltaThisLane > 0 ? ['z-[46]', 'z-[44]', 'z-[42]', 'z-[40]'][idx] : ['z-[40]', 'z-[42]', 'z-[44]', 'z-[46]'][idx])
                                   : '';
                                 return (
                                   <div
                                     key={`e-slot-${idx}`}
                                     onClick={() => {
                                       if (itemTargetMode) {
                                         handleItemTargetLane(idx);
                                       }
                                     }}
                                     className={`w-24 sm:w-28 h-36 sm:h-40 shrink-0 rounded-[2px] flex items-center justify-center relative box-border border border-black/75 bg-[#0d0c0e]/52 shadow-[inset_0_2px_14px_rgba(0,0,0,0.86)] overflow-visible ${
                                       isAttackingThisLane ? 'z-50' : isMovingThisLane ? movingLaneZ : isShatteringThisLane ? 'z-30' : card ? 'z-20' : 'z-0'
                                     } ${
                                       itemTargetMode && card
                                         ? 'ring-2 ring-red-500/80 animate-pulse cursor-crosshair scale-[1.02]'
                                         : ''
                                     }`}
                                   >
                                     <div
                                       className="pointer-events-none absolute inset-0 rounded-[2px] opacity-[0.26] brightness-[0.55]"
                                       style={{
                                         backgroundImage: `url("${import.meta.env.BASE_URL || './'}assets/text/mapbg.jpg")`,
                                         backgroundSize: '260px 260px',
                                         backgroundPosition: `${idx * 89 + 115}px ${idx * 53 + 94}px`,
                                       }}
                                     />
                                     <div className="pointer-events-none absolute inset-[4px] rounded-[1px] border border-[#991b1b]/75 shadow-[0_0_8px_rgba(153,27,27,0.26)]" />
                                     {/* Large Matchbook True Incinerate & Ash Rig */}
                                     {isIncineratingThisLane && (
                                       <div className="absolute inset-0 z-50 pointer-events-none overflow-visible flex items-center justify-center">
                                         {/* Core Thermal Radiance */}
                                         <div className="absolute -inset-4 bg-radial from-orange-500/80 via-red-600/40 to-transparent blur-md pointer-events-none" />

                                         {/* Leaping Outer Flame Front (Licking above the card frame) */}
                                         <div className="absolute -top-10 inset-x-0 bottom-0 pointer-events-none flex justify-center items-end overflow-visible">
                                           <div 
                                             className="w-14 h-32 bg-gradient-to-t from-red-600 via-orange-500 to-amber-200 blur-[2px] rounded-t-full opacity-90 anim-flame-a"
                                             style={{ clipPath: 'polygon(50% 0%, 85% 35%, 100% 70%, 80% 100%, 20% 100%, 0% 70%, 15% 35%)' }}
                                           />
                                           <div 
                                             className="absolute w-10 h-28 bg-gradient-to-t from-orange-600 via-amber-400 to-yellow-100 blur-[1px] rounded-t-full opacity-95 anim-flame-b"
                                             style={{ clipPath: 'polygon(50% 0%, 90% 40%, 100% 80%, 75% 100%, 25% 100%, 0% 80%, 10% 40%)' }}
                                           />
                                           <div className="absolute w-6 h-16 bg-white blur-[1px] rounded-t-full opacity-95 anim-flame-a bottom-2" />
                                         </div>

                                         {/* Burning Base Hearth Line */}
                                         <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-red-600 via-orange-500 to-transparent opacity-90 blur-[1px]" />

                                         {/* Drifting Embers */}
                                         <div className="absolute inset-0 pointer-events-none overflow-visible">
                                           <span 
                                             className="absolute left-3 bottom-4 w-1.5 h-1.5 rounded-full bg-amber-100 shadow-[0_0_8px_#ff5500]"
                                             style={{ animation: 'emberDrift1 0.75s ease-out infinite' }}
                                           />
                                           <span 
                                             className="absolute right-4 bottom-6 w-1 h-1 rounded-full bg-yellow-200 shadow-[0_0_6px_#ff3300]"
                                             style={{ animation: 'emberDrift2 0.85s ease-out 0.1s infinite' }}
                                           />
                                           <span 
                                             className="absolute left-8 bottom-2 w-2 h-2 rounded-full bg-orange-200 shadow-[0_0_10px_#ff8800]"
                                             style={{ animation: 'emberDrift3 0.65s ease-out 0.2s infinite' }}
                                           />
                                           <span 
                                             className="absolute right-8 bottom-3 w-1.5 h-1 rounded-full bg-red-400 shadow-[0_0_6px_#ff1100]"
                                             style={{ animation: 'emberDrift4 0.9s ease-out 0.15s infinite' }}
                                           />
                                         </div>
                                       </div>
                                     )}

                                     {(!card || isAttackingThisLane) && (
                                       <span className="absolute text-[11.5px] font-mono text-amber-900/30 select-none pointer-events-none">
                                         •
                                       </span>
                                     )}
                                    {card ? (
                                      <div
                                        className={`w-full h-full flex items-center justify-center transition-all duration-300 ease-out ${
                                          isIncineratingThisLane
                                            ? 'anim-card-char pointer-events-none'
                                            : card.isDying || isDestroyedThisLane
                                           ? 'opacity-0 scale-75 pointer-events-none'
                                           : isEnemyRetracting
                                           ? 'transition-all duration-700 ease-in-out -translate-y-28 opacity-0 pointer-events-none'
                                           : ''
                                       }`}
                                     >
                                       {renderCard(card, {
                                         isOpponent: true,
                                         laneIndex: idx,
                                         disableHoverScale: true,
                                         isAttacking: isAttackingThisLane,
                                         attackDirection: isAttackingThisLane ? activeAttacker?.direction : undefined,
                                         isAirborneAttack: isAttackingThisLane ? activeAttacker?.isAirborne : undefined,
                                         isDirectAttack: isAttackingThisLane ? activeAttacker?.isDirect : undefined,
                                         isDamaged: isDamagedThisLane,
                                          damagePower: isDamagedThisLane ? ((damagedCard as any)?.power ?? 1) : undefined,
                                         isDestroyed: isDestroyedThisLane,
                                         isHpFlashing: isHpFlashingThisLane,
                                         isSigilJittering: isSigilJitterThisLane,
                                         isDefending: isDefendingThisLane,
                                         isZeroPowerShaking: isZeroPowerThisLane,
                                       })}
                                     </div>
                                   ) : null}
                                      {tribeStrikeVfx
                                        .filter(v => v.targetIsPlayer === false && !v.isMassiveTarget && v.targetLane === idx)
                                        .map(v => (
                                          <TribeAttackVfx key={v.id} styleType={v.style} direction={v.direction} />
                                        ))}
                                      {shatteringCards
                                        .filter(s => !s.isPlayer && s.lane === idx)
                                        .map(s => (
                                          <BrittleShatter key={s.id} card={s.card} isPlayer={false} renderCard={renderCard} />
                                        ))}
                                      {sigilBadges
                                        .filter(b => b.isPlayer === false && b.lane === idx)
                                        .map((b, bIdx) => (
                                          <div
                                            key={b.id}
                                            style={{ top: `${6 - bIdx * 18}px` }}
                                            className={`pointer-events-none absolute left-1/2 z-[60] px-2 py-0.5 rounded-[2px] border font-mono font-bold text-[11px] uppercase tracking-[0.16em] whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.92)] animate-sigil-badge ${
                                              b.tone === 'bone'
                                                ? 'bg-[#1c1813]/95 border-[#cbb794]/90 text-[#f3e6cf]'
                                                : b.tone === 'blood'
                                                  ? 'bg-[#2a0909]/95 border-red-400/90 text-red-100'
                                                  : b.tone === 'emerald'
                                                    ? 'bg-[#092116]/95 border-emerald-400/90 text-emerald-100'
                                                    : b.tone === 'violet'
                                                      ? 'bg-[#1b0f26]/95 border-purple-400/90 text-purple-100'
                                                      : 'bg-[#211608]/95 border-[#e5c16b]/90 text-[#f7dfa0]'
                                            }`}
                                          >
                                            {b.text}
                                          </div>
                                        ))}
                                 </div>
                               );
                             })}
                             {battleWonAction && (
                               battleWonIsBoss ? (
                                 <button
                                   onClick={battleWonAction}
                                   className="edge-band edge-band--gold absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto w-full max-w-3xl z-[60] py-4 px-8 flex flex-col items-center justify-center gap-1 cursor-pointer select-none group"
                                 >
                                   <span className="font-mono text-[11.5px] sm:text-[11px] font-bold uppercase tracking-[0.38em] text-[#f3cf7a] drop-shadow-[0_0_10px_rgba(234,179,8,0.75)] whitespace-nowrap">
                                     ✦ {bossState.type === 'Zealot' ? 'The Zealot' : bossState.type} Felled ✦
                                   </span>
                                   <span
                                     className="font-['Cinzel',_serif] font-black text-3xl sm:text-4xl uppercase tracking-[0.32em] text-red-400 group-hover:text-[#fff3ce] animate-pulse transition-colors whitespace-nowrap"
                                     style={{ textShadow: '0 0 26px rgba(239,68,68,0.95), 0 0 10px rgba(212,175,55,0.55), 0 2px 6px rgba(0,0,0,1)' }}
                                   >
                                     CLAIM SPOILS
                                   </span>
                                 </button>
                               ) : (
                                 <button
                                   onClick={battleWonAction}
                                   className="edge-band edge-band--red absolute inset-x-0 top-1/2 -translate-y-1/2 mx-auto w-full max-w-3xl z-[60] px-8 py-4 font-['Cinzel',_serif] font-black text-3xl sm:text-4xl uppercase tracking-[0.3em] text-red-500 hover:text-red-300 whitespace-nowrap cursor-pointer select-none"
                                   style={{ textShadow: '0 0 22px rgba(239,68,68,0.95), 0 0 6px rgba(0,0,0,1)' }}
                                 >
                                   <span className="animate-pulse">CONTINUE</span>
                                 </button>
                               )
                             )}
                           </div>
                         </>
                       );
                     })()}

                 {/* Row 3: Player Active Board Slots */}
                  {(() => {
                    const activeSelectedCard =
                      phase === 'PLAY'
                        ? (battleDrag?.card ?? (selectedHandIndex !== null ? hand[selectedHandIndex] : null))
                        : null;
                    const reqBlood = activeSelectedCard?.cost || 0;
                    const reqBones = activeSelectedCard?.boneCost || 0;
                    const dragMarkedLanes = battleDrag?.markedLanes || [];
                    const markedBlood = dragMarkedLanes.reduce(
                      (sum, l) => sum + (playerBoard[l]?.sigils.includes('Worthy Sacrifice') ? 3 : 1),
                      0
                    );
                    const effectiveBlood = blood + markedBlood;
                    const needsSacrifice = Boolean(activeSelectedCard && reqBlood > 0 && effectiveBlood < reqBlood);
                    const readyToPlace = Boolean(activeSelectedCard && effectiveBlood >= reqBlood && bones >= reqBones);
                    const isCardSacrificable = (c: typeof playerBoard[number]) => {
                      if (!c) return false;
                      const hasSacrificeOverride = c.sigils.includes('Worthy Sacrifice') || c.sigils.includes('Many Lives');
                      if (c.unsacrificable && !hasSacrificeOverride) return false;
                      const key = c.id || c.name || '';
                      if (key && sacrificedUnkillableCardIds.includes(key)) return false;
                      return true;
                    };
                    const availableBoardBlood = reqBlood > 0 && blood < reqBlood
                      ? playerBoard.reduce((sum, c) => sum + (isCardSacrificable(c) ? (c!.sigils.includes('Worthy Sacrifice') ? 3 : 1) : 0), 0)
                      : 0;
                    const shortOnBlood = needsSacrifice && blood + availableBoardBlood < reqBlood;

                    const showPlacePrompt = readyToPlace && ((!hasCompletedFirstRun && duelsCompleted === 0) || dragMarkedLanes.length > 0);
                    const showSelectionBanner = Boolean(
                      activeSelectedCard && (needsSacrifice || showPlacePrompt || !readyToPlace)
                    );
                    const isSacrificeBusy = sacrificingLane !== null || sacrificingLanes.length > 0;

                    return (
                      <div data-player-row className="relative w-full mt-0.5 mb-0 overflow-visible z-30">
                        {showSelectionBanner && activeSelectedCard && (
                          <div
                            className={`absolute -top-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-2.5 py-0.5 rounded-[2px] border backdrop-blur-sm shadow-[0_4px_14px_rgba(0,0,0,0.75)] whitespace-nowrap font-mono text-[11.5px] tracking-[0.14em] uppercase ${
                              needsSacrifice
                                ? 'bg-[#1b0808]/95 border-red-500/70'
                                : showPlacePrompt
                                ? 'bg-[#1a1309]/95 border-amber-400/70'
                                : 'bg-[#14100d]/95 border-[#8c6747]/60'
                            }`}
                          >
                            {needsSacrifice ? (
                              <div className={`flex items-center gap-2 ${shortOnBlood ? 'text-red-300/80' : 'text-red-200'}`}>
                                <span className="flex items-center gap-1">
                                  {Array.from({ length: reqBlood }).map((_, i) => (
                                    <span
                                      key={i}
                                      className={`inline-block w-2 h-2 rounded-full border ${
                                        i < effectiveBlood
                                          ? 'bg-red-500 border-red-300 shadow-[0_0_6px_rgba(239,68,68,0.9)]'
                                          : 'bg-transparent border-red-400/70'
                                      }`}
                                    />
                                  ))}
                                </span>
                                <span>
                                  {shortOnBlood
                                    ? `Need ${reqBlood} Blood (Only ${blood + availableBoardBlood} Available)`
                                    : battleDrag
                                      ? dragMarkedLanes.length > 0
                                        ? `Marked ${effectiveBlood}/${reqBlood} Blood — Sweep Another Creature`
                                        : `Sweep Across Creatures to Sacrifice (${effectiveBlood}/${reqBlood} Blood)`
                                      : `Sacrifice ${blood}/${reqBlood} Blood — Click Creatures`}
                                </span>
                              </div>
                            ) : showPlacePrompt ? (
                              <span className="text-amber-200">
                                {dragMarkedLanes.length > 0
                                  ? `Blood Ready (${Math.min(effectiveBlood, reqBlood)}/${reqBlood}) — Release to Sacrifice & Summon`
                                  : `Place ${getCardDisplayName(activeSelectedCard.name)} in an Open Lane`}
                              </span>
                            ) : (
                              <span className="text-[#cfb794]">
                                Needs {reqBones} Bones ({bones}/{reqBones})
                              </span>
                            )}
                          </div>
                        )}

                        {/* Gothic Ritual-Cloth Battle Seam */}
                        <div className="pointer-events-none flex items-center justify-center gap-3 w-[94%] mx-auto mt-0 mb-0.5 select-none">
                          <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#7a2420]/55 to-[#9c7a4c]/60" />
                          <span className="w-1.5 h-1.5 rotate-45 bg-[#2a0d0d] border border-[#9c7a4c]/75 shadow-[0_0_6px_rgba(122,36,32,0.65)]" />
                          <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#7a2420]/55 to-[#9c7a4c]/60" />
                        </div>

                        <div className="flex justify-center items-center gap-2 sm:gap-2.5 w-full overflow-visible relative">
                          {playerBoard.map((card, idx) => {
                            const markedIdx = dragMarkedLanes.indexOf(idx);
                            const isMarkedForDragSacrifice = markedIdx !== -1;
                            const willVacateOnDrop = Boolean(
                              isMarkedForDragSacrifice && card && !card.sigils.includes('Many Lives')
                            );
                            const canSacrificeThis = Boolean(
                              needsSacrifice && !isMarkedForDragSacrifice && isCardSacrificable(card) && !isSacrificeBusy
                            );
                            const canPlaceHere = Boolean(
                              readyToPlace && (!card || willVacateOnDrop) && !isSacrificeBusy
                            );
                            const canAcceptDrop = Boolean(
                              battleDrag && (canPlaceHere || canSacrificeThis || (needsSacrifice && isMarkedForDragSacrifice))
                            );
                            const isDropHovered = Boolean(canAcceptDrop && battleDrag?.hoveredLane === idx);
                            const isDimmedTarget = Boolean(
                              (needsSacrifice && !canSacrificeThis && !isMarkedForDragSacrifice && sacrificingLane !== idx && !sacrificingLanes.includes(idx)) ||
                              (readyToPlace && Boolean(card) && !willVacateOnDrop && !isMarkedForDragSacrifice)
                            );
                            const isAttackingThisLane = activeAttacker?.isPlayer === true && activeAttacker?.lane === idx;
                            const isDamagedThisLane = damagedCard?.isPlayer === true && damagedCard?.lane === idx;
                            const isDestroyedThisLane = destroyedCard?.isPlayer === true && destroyedCard?.lane === idx;
                            const isHpFlashingThisLane = hpFlashingCard?.isPlayer === true && hpFlashingCard?.lane === idx;
                            const isSigilJitterThisLane = jitteringCard?.isPlayer === true && jitteringCard?.lane === idx;
                            const isDefendingThisLane = activeDefendingLane?.isPlayer === true && activeDefendingLane?.lane === idx;
                            const isZeroPowerThisLane = zeroPowerShakingCard?.isPlayer === true && zeroPowerShakingCard?.lane === idx;
                            const movingDeltaThisLane = card?.id ? lateralMovements[card.id] : undefined;
                            const isMovingThisLane = movingDeltaThisLane !== undefined;
                            const isShatteringThisLane = shatteringCards.some(s => s.isPlayer && s.lane === idx);
                            const movingLaneZ = movingDeltaThisLane !== undefined
                              ? (movingDeltaThisLane > 0 ? ['z-[46]', 'z-[44]', 'z-[42]', 'z-[40]'][idx] : ['z-[40]', 'z-[42]', 'z-[44]', 'z-[46]'][idx])
                              : '';

                            const slotStyle = isMarkedForDragSacrifice
                              ? canPlaceHere
                                ? 'border-amber-300 bg-red-950/55 shadow-[inset_0_2px_14px_rgba(0,0,0,0.75),0_0_20px_rgba(239,68,68,0.68)] cursor-pointer'
                                : 'border-red-400 bg-red-950/55 shadow-[inset_0_2px_14px_rgba(0,0,0,0.75),0_0_18px_rgba(239,68,68,0.7)] cursor-pointer'
                              : canSacrificeThis
                              ? 'border-red-500/85 bg-red-950/35 hover:bg-red-900/45 hover:border-red-300 shadow-[inset_0_2px_12px_rgba(0,0,0,0.75),0_0_16px_rgba(220,38,38,0.42)] cursor-pointer'
                              : canPlaceHere
                              ? 'border-amber-400/80 bg-amber-950/25 hover:bg-amber-900/35 hover:border-amber-200 shadow-[inset_0_2px_12px_rgba(0,0,0,0.75),0_0_14px_rgba(217,119,6,0.34)] cursor-pointer'
                              : isDimmedTarget
                              ? 'border-[#5e564f]/20 bg-[#0b0a0c]/30 opacity-45 cursor-not-allowed'
                              : 'border-black/75 hover:border-[#7f1d1d]/80 bg-[#0d0c0e]/58 hover:bg-[#1a0b0c]/72 shadow-[inset_0_2px_14px_rgba(0,0,0,0.88)] cursor-pointer';

                            const dragSlotHighlight = isDropHovered
                              ? 'event-drop-slot-active'
                              : canAcceptDrop
                                ? 'event-drop-slot-ready'
                                : '';

                            return (
                              <div
                                key={`p-slot-${idx}`}
                                data-battle-drop-lane={idx}
                                data-battle-drop-enabled={canAcceptDrop ? 'true' : 'false'}
                                data-battle-sacrifice-marked={isMarkedForDragSacrifice ? 'true' : 'false'}
                                onClick={() => handlePlayerSlotClick(idx)}
                                className={`w-24 sm:w-28 h-36 sm:h-40 shrink-0 rounded-[2px] flex items-center justify-center relative box-border border transition-all duration-150 overflow-visible ${slotStyle} ${dragSlotHighlight} ${
                                  isAttackingThisLane ? 'z-50' : isMovingThisLane ? movingLaneZ : isShatteringThisLane ? 'z-30' : card ? 'z-20' : 'z-0'
                                }`}
                              >
                                <div
                                  className="pointer-events-none absolute inset-0 rounded-[2px] opacity-[0.26] brightness-[0.55]"
                                  style={{
                                    backgroundImage: `url("${import.meta.env.BASE_URL || './'}assets/text/mapbg.jpg")`,
                                    backgroundSize: '260px 260px',
                                    backgroundPosition: `${idx * 67 + 190}px ${idx * 59 + 170}px`,
                                  }}
                                />
                                <div className="pointer-events-none absolute inset-[4px] rounded-[1px] border border-[#991b1b]/75 shadow-[0_0_8px_rgba(153,27,27,0.26)]" />
                                <span className="pointer-events-none absolute top-1 left-1 w-2 h-2 border-t border-l border-[#b91c1c]/65" />
                                <span className="pointer-events-none absolute top-1 right-1 w-2 h-2 border-t border-r border-[#b91c1c]/65" />
                                <span className="pointer-events-none absolute bottom-1 left-1 w-2 h-2 border-b border-l border-[#b91c1c]/65" />
                                <span className="pointer-events-none absolute bottom-1 right-1 w-2 h-2 border-b border-r border-[#b91c1c]/65" />
                                {(!card || isAttackingThisLane) && (
                                  <span
                                    className={`absolute font-mono select-none pointer-events-none transition-colors ${
                                      canPlaceHere
                                        ? 'text-[11.5px] text-amber-300/90 tracking-[0.18em] animate-pulse font-bold'
                                        : 'text-[11px] text-amber-900/40 tracking-widest'
                                    }`}
                                  >
                                    {canPlaceHere ? (isDropHovered ? 'DROP' : 'PLACE') : '+'}
                                  </span>
                                )}
                                {card ? (
                                  <LaneFlight card={card}>{renderCard(card, {
                                    laneIndex: idx,
                                    isSacrificing: sacrificingLane === idx || sacrificingLanes.includes(idx),
                                    isClickable: !isDimmedTarget,
                                    disableHoverScale: true,
                                    isAttacking: isAttackingThisLane,
                                    attackDirection: isAttackingThisLane ? activeAttacker?.direction : undefined,
                                    isAirborneAttack: isAttackingThisLane ? activeAttacker?.isAirborne : undefined,
                                    isDirectAttack: isAttackingThisLane ? activeAttacker?.isDirect : undefined,
                                    isDamaged: isDamagedThisLane,
                                          damagePower: isDamagedThisLane ? ((damagedCard as any)?.power ?? 1) : undefined,
                                    isDestroyed: isDestroyedThisLane,
                                    isHpFlashing: isHpFlashingThisLane,
                                    isSigilJittering: isSigilJitterThisLane,
                                    isDefending: isDefendingThisLane,
                                    isZeroPowerShaking: isZeroPowerThisLane,
                                  })}</LaneFlight>
                                ) : null}
                                {isMarkedForDragSacrifice && card && (
                                  <>
                                    <div className="pointer-events-none absolute inset-0 z-30 rounded-[2px] bg-red-950/45 border-2 border-red-400/90 flex items-center justify-center">
                                      <span className="px-1.5 py-0.5 rounded-[2px] bg-[#2a0505]/95 border border-red-400/90 text-[#fecaca] font-mono text-[11px] font-bold tracking-[0.15em] uppercase shadow-[0_0_12px_rgba(239,68,68,0.9)]">
                                        {isDropHovered && willVacateOnDrop ? '† SUMMON HERE' : `† MARKED ${markedIdx + 1}`}
                                      </span>
                                    </div>
                                  </>
                                )}
                                {canSacrificeThis && card && !isMarkedForDragSacrifice && (
                                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-1.5 py-0.5 rounded-[2px] bg-[#240606]/95 border border-red-400/80 text-red-100 font-mono text-[10.5px] sm:text-[11px] tracking-[0.14em] uppercase whitespace-nowrap shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                                    {card.sigils.includes('Worthy Sacrifice') ? '† +3 BLOOD' : '† SACRIFICE'}
                                  </div>
                                )}
                                      {tribeStrikeVfx
                                        .filter(v => v.targetIsPlayer === true && v.targetLane === idx)
                                        .map(v => (
                                          <TribeAttackVfx key={v.id} styleType={v.style} direction={v.direction} fromAbove />
                                        ))}
                                      {shatteringCards
                                        .filter(s => s.isPlayer && s.lane === idx)
                                        .map(s => (
                                          <BrittleShatter key={s.id} card={s.card} isPlayer renderCard={renderCard} />
                                        ))}
                                      {sigilBadges
                                        .filter(b => b.isPlayer === true && b.lane === idx)
                                        .map((b, bIdx) => (
                                          <div
                                            key={b.id}
                                            style={{ top: `${6 - bIdx * 18}px` }}
                                            className={`pointer-events-none absolute left-1/2 z-[60] px-2 py-0.5 rounded-[2px] border font-mono font-bold text-[11px] uppercase tracking-[0.16em] whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.92)] animate-sigil-badge ${
                                              b.tone === 'bone'
                                                ? 'bg-[#1c1813]/95 border-[#cbb794]/90 text-[#f3e6cf]'
                                                : b.tone === 'blood'
                                                  ? 'bg-[#2a0909]/95 border-red-400/90 text-red-100'
                                                  : b.tone === 'emerald'
                                                    ? 'bg-[#092116]/95 border-emerald-400/90 text-emerald-100'
                                                    : b.tone === 'violet'
                                                      ? 'bg-[#1b0f26]/95 border-purple-400/90 text-purple-100'
                                                      : 'bg-[#211608]/95 border-[#e5c16b]/90 text-[#f7dfa0]'
                                            }`}
                                          >
                                            {b.text}
                                          </div>
                                        ))}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                      {/* Row 4: Player Hand */}
                <div
                  ref={handRowRef}
                  className="relative w-full flex items-start justify-center min-h-[148px] sm:min-h-[156px] mt-3 pb-0 px-1 overflow-visible z-40 origin-top scale-[1.11] sm:scale-[1.13]"
                >
                  {hand.map((card, idx) => {
                          // Loosened overlap ladder so cards fan out legibly without choking the art
                          let overlapStyle: React.CSSProperties = {};
                          if (idx > 0) {
                            if (hand.length <= 2) {
                              overlapStyle = { marginLeft: '-10px' };
                            } else if (hand.length === 3) {
                              overlapStyle = { marginLeft: '-16px' };
                            } else if (hand.length === 4) {
                              overlapStyle = { marginLeft: '-24px' };
                            } else if (hand.length === 5) {
                              overlapStyle = { marginLeft: '-32px' };
                            } else if (hand.length === 6) {
                              overlapStyle = { marginLeft: '-48px' };
                            } else if (hand.length === 7) {
                              overlapStyle = { marginLeft: '-58px' };
                            } else if (hand.length === 8) {
                              overlapStyle = { marginLeft: '-66px' };
                            } else {
                              overlapStyle = { marginLeft: '-74px' };
                            }
                          }
                          const isSelected = selectedHandIndex === idx;
                          const isDraggingThis = battleDrag?.cardIndex === idx;
                          const isHoldingThis = battleHold?.cardIndex === idx;

                          // Physical hand arc: outer cards dip and tilt outward from the palm
                          const mid = (hand.length - 1) / 2;
                          const offsetFromCenter = hand.length > 1 ? idx - mid : 0;
                          const fanAngle = Math.max(-11, Math.min(11, offsetFromCenter * 2.8));
                          const fanDipY = Math.min(8, Math.pow(Math.abs(offsetFromCenter), 1.65) * 1.2);

                          return (
                            /* Stationary Slot Container: captures mouse/touch events & maintains layout geometry */
                            <div
                              key={card.id || `hand-${card.name}-${idx}`}
                              data-battle-hand-idx={idx}
                              data-fan={fanAngle}
                              onPointerDown={(e) => handleHandCardPointerDown(e, idx)}
                              onClick={() => {
                                if (suppressBattleClickRef.current) return;
                                selectHandCard(idx);
                              }}
                                style={{
                                  ...overlapStyle,
                                  touchAction: 'none',
                                  transform: `translateY(${fanDipY}px) rotate(${fanAngle}deg)`,
                                  transformOrigin: '50% 120%',
                                  transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                                  ...(isCinematic
                                    ? { transformStyle: 'preserve-3d' }
                                    : { backfaceVisibility: 'hidden' }),
                                }}
                                className={`group/handcard relative shrink-0 cursor-pointer select-none hover:!rotate-0 hover:!translate-y-0 before:absolute before:-inset-x-3 before:-top-1 before:-bottom-6 before:z-0 before:content-[''] ${
                                   isSelected || isHoldingThis ? 'z-40 !rotate-0 !translate-y-0' : 'hover:z-30 z-10'
                                 } ${isDraggingThis ? 'opacity-25' : ''}`}
                             >
                               {/* Animated Card Surface: Decoupled from hit target with dampened spring physics */}
                               <div
                                 style={{
                                   transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), filter 220ms cubic-bezier(0.22, 1, 0.36, 1), z-index 0ms',
                                   transitionDelay: '30ms',
                                   ...(isCinematic
                                     ? { transformStyle: 'preserve-3d' }
                                     : { backfaceVisibility: 'hidden', transform: 'translateZ(0)' }),
                                 }}
                                 className={`relative origin-top group-hover/handcard:transition-delay-[0ms] ${
                                   isHoldingThis
                                     ? 'z-40 card-hold-charging'
                                     : isSelected
                                       ? 'z-40 -translate-y-1.5 scale-[1.03]'
                                       : 'group-hover/handcard:z-30 group-hover/handcard:-translate-y-2 group-hover/handcard:scale-[1.04]'
                                 }`}
                               >
                          <HandFlight card={card} fanAngle={fanAngle} held={Boolean(bossIntroBanner) || isScreenCovered} onLeavePile={() => triggerSfx('draw')}>
                            {renderCard(card, {
                              isSelected,
                              isClickable: phase === 'PLAY',
                              disableHoverScale: true,
                            })}
                            {lineageGift === 'witchcraft' && !bossIntroBanner && cardMatchesTribe(card, 'Hooved') && <ThickHide />}
                            {giftOpening === 'infestation' && (card as any).isSwarmGift && <SwarmGather />}
                          </HandFlight>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
                </div>

              {/* FIXED FLANK: Bleeding Stone Runnel & Blood Ampoule Rack + S & C Draw Decks directly beneath */}
<div className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 flex flex-col items-center justify-center gap-3 w-auto select-none pointer-events-auto z-20">
  <div className="flex items-start justify-center gap-6 translate-x-2 sm:translate-x-3 h-[396px]">
    {/* Floating OVERKILL text anchored above runnel without displacing layout */}
    {isOverkill && (
      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-sm font-mono font-black text-red-500 uppercase tracking-widest animate-bounce drop-shadow-[0_0_12px_rgba(239,68,68,1)] text-center leading-none whitespace-nowrap pointer-events-none z-30">
        OVERKILL
      </div>
    )}

    {/* 1. THE BLEEDING STONE RUNNEL (Carved Aged Slate Monolith & Blown-Glass Ampoule) */}
    <div className="relative shrink-0">
    {giftOpening === 'eldritch' && <RiteDrop scale={scale} winTarget={getRequiredScaleWinDamage()} />}
    <BloodRunnelGauge
      scale={scale}
      winTarget={getRequiredScaleWinDamage()}
      isOverkill={isOverkill}
      isScaleHeavySlam={isScaleHeavySlam}
      scaleRumble={scaleRumble}
      isAmpouleCracked={isAmpouleCracked}
      isTurnOneDanger={turnNumber === 1 && scale >= 4}
      turnNumber={turnNumber}
      shuntPulseId={shuntPulseId}
      shuntVentedOz={shuntVentedOz}
      bleedNext={bleedNext}
      bleedPulse={bleedPulse}
    />
    </div>

  {/* 2. TURN (ROMAN) & RELICS BANNER + BLOOD/BONES COLUMN (Right of Runnel) */}
  <div className="flex flex-col items-center gap-2 w-[84px] sm:w-[90px] h-full overflow-visible">
    <DuelTelemetryBanner
      turnNumber={turnNumber}
      stage={actMap?.act ?? stage}
      isTurnOneDanger={turnNumber === 1 && scale >= 4}
      items={items.map((id) => (id && ALL_ITEMS[id] ? ALL_ITEMS[id] : null))}
      phase={phase}
      itemTargetSourceSlot={itemTargetSourceSlot}
      onUseItem={handleUseItem}
    />
    {(() => {
      const displayBloodOz = totalOverkillDamage || 0;
      return (
        <div className="flex flex-col items-center mt-3.5 h-0 overflow-visible">
          <BloodBankVessel displayBloodOz={displayBloodOz} isOverkill={isOverkill} tier={jarTier} />
        </div>
      );
    })()}
  </div>
  </div> {/* End Runnel + Banner Column Row */}

  {/* Lower Flank: Centered Bones Counter directly above lowered S & C Decks */}
  <div className="flex flex-col items-center gap-2.5 w-full relative mt-3 sm:mt-4 translate-y-4 sm:translate-y-5 translate-x-2.5 sm:translate-x-3.5">
    <div className={`relative w-[88px] sm:w-[94px] ${giftOpening === 'ossuary' ? 'gift-knock' : ''}`}>
      {giftOpening === 'ossuary' && <MarrowFall />}
      <BoneOssuaryPlaque bones={bones} boneShaking={boneShaking} />
    </div>
    <div className="flex items-center justify-center gap-5 w-full min-w-[184px] sm:min-w-[196px] relative font-mono translate-y-3 sm:translate-y-4">
      {/* Squirrel Deck (Physical Stacked Cards — Shaded Crimson w/ Blood Splatter after 13 draws) */}
      <RitualCardDeck
        cardBackSrc={`${BASE}/assets/cardbases/cardbacks.png`}
        glyphSrc={`${BASE}/assets/cardbases/S.png`}
        alt="Squirrel Deck"
        glyphAlt="S"
        disabled={phase !== 'DRAW' || isLossSequenceActive}
        isDrawReady={phase === 'DRAW' && !isLossSequenceActive}
        onClick={() => handleDraw('sacrifice')}
        title={
          flockNoSquirrelTurns && flockSquirrelLockDraws > 0 && deck.length > 0
            ? `Sealed by The Zealot's Flock (${flockSquirrelLockDraws} turn${flockSquirrelLockDraws === 1 ? '' : 's'} left)`
            : flockNoSquirrelTurns && flockSquirrelLockDraws > 0 && deck.length === 0
              ? 'Creature deck empty — Seal fractured: draw a desperation Squirrel.'
              : squirrelsDrawnThisDuel >= SQUIRREL_FREE_LIMIT
                ? 'BLOOD DEBT: Squirrel pile bled dry! Every Squirrel drawn costs -1 Blood on the Runnel (lethal at -5).'
                : `Draw Squirrel (${SQUIRREL_FREE_LIMIT - squirrelsDrawnThisDuel} remaining before Blood Debt)`
        }
        cardCount={
          squirrelsDrawnThisDuel >= SQUIRREL_FREE_LIMIT
            ? 3
            : Math.max(2, SQUIRREL_FREE_LIMIT - squirrelsDrawnThisDuel)
        }
        isSealed={Boolean(flockNoSquirrelTurns && flockSquirrelLockDraws > 0 && deck.length > 0)}
        isBloodExhausted={squirrelsDrawnThisDuel >= SQUIRREL_FREE_LIMIT}
      />

      {/* Creature Deck (Dynamic Physical Stack Height Based on Remaining Cards) */}
      {deck.length > 0 && (
        <RitualCardDeck
          cardBackSrc={`${BASE}/assets/cardbases/cardbacks.png`}
          glyphSrc={`${BASE}/assets/cardbases/C.png`}
          alt="Creature Deck"
          glyphAlt="C"
          disabled={phase !== 'DRAW' || isLossSequenceActive}
          isDrawReady={phase === 'DRAW' && !isLossSequenceActive}
          onClick={() => handleDraw('main')}
          title={`Draw Creature from Deck (${deck.length} remaining)`}
          cardCount={deck.length}
        />
      )}
    </div>

    </div> {/* End Lower Bones + Decks Wrapper */}
</div> {/* End FIXED FLANK wrapper */}
            </div>
          </div>    
        </div>
  );
}
