import React, { type JSX } from 'react';
import MapScreen from './MapScreen';
import { getLapName } from '../engine/gameRules';
import { type RenderCardOptions } from './CardView';
import ActCutscene from './ActCutscene';
import { RitualSlateButton, SigilInspectionModal, RitualReliquaryShell, RitualBrassSlider } from './BattleFlankUI';
import type { NachtCoopConfig } from '../utils/nachtCoop';
import { ActMapData } from '../data/mapGenerator';
import type { ActBossType } from '../data/mapGenerator';
import { type VowId } from '../utils/seededRng';
import { Menu } from 'lucide-react';
import { CardDef, Totem, GamePhase, ScreenState, RunStats, BossCombatState, getSigilArtUrl, SIGIL_MAPPING, TOKEN_SQUIRREL, ItemId, cloneCard, transformAmorphous, applyPlayerTotem, getCardDisplayName, getSigilDisplayName } from '../data/gameData';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { writeMegastructureLock } from '../utils/megastructureLock';
import { type PersistentArchive } from '../data/archive';
import AchievementToast, { type AchievementToastPayload } from './AchievementToast';
import { ArchiveModal } from './ArchiveModal';

export interface StageOverlaysCtx {
  activeTotem: Totem;
  deck: CardDef[];
  dieModal: { roll: number; count: number } | null;
  duelRngRef: React.MutableRefObject<() => number>;
  flockSquirrelHealthBonusRef: React.MutableRefObject<number>;
  flockWorthySquirrelsRef: React.MutableRefObject<boolean>;
  isAcornActive: boolean;
  isTutorialGlitching: boolean;
  items: (ItemId | null)[];
  modalAlert: { title: string; message: string; eyebrow?: string; previewCard?: CardDef | null; isWin?: boolean; btnText: string; onAction: () => void; } | null;
  ouroborosBuffs: number;
  renderCard: (card: CardDef | null, options?: RenderCardOptions) => JSX.Element | null;
  scale: number;
  screen: ScreenState;
  setDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setDieModal: React.Dispatch<React.SetStateAction<{ roll: number; count: number } | null>>;
  setHand: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setSigilDetailModal: React.Dispatch<React.SetStateAction<{ name: string; desc: string } | null>>;
  sigilDetailModal: { name: string; desc: string } | null;
  [key: string]: any;
}

export function StageOverlays({ ctx }: { ctx: StageOverlaysCtx }) {
  const {
    activeTotem,
    addLog,
    applySquirrelDrawCost,
    deck,
    dieModal,
    duelRngRef,
    flockSquirrelHealthBonusRef,
    flockWorthySquirrelsRef,
    isAcornActive,
    isTutorialGlitching,
    items,
    modalAlert,
    ouroborosBuffs,
    renderCard,
    scale,
    screen,
    setDeck,
    setDieModal,
    setHand,
    setSigilDetailModal,
    sigilDetailModal,
    triggerSfx,
  } = ctx;

  return (
    <>
      {/* Loaded Die Deck Choice Modal */}
      {dieModal && (
        <div className="fixed inset-0 bg-black/85 z-[120] flex items-center justify-center p-4 backdrop-blur-xs font-mono select-none">
          <div className="max-w-xs w-full bg-[#120c09] border border-[#5a3822] p-5 text-center shadow-2xl rounded-sm">
            <div className="text-4xl mb-2">🎲 {dieModal.roll}</div>
            <div className="text-amber-200 font-bold text-sm tracking-widest uppercase mb-1">Loaded Die Cast</div>
            <p className="text-xs text-neutral-400 mb-4">
              Choose which deck yields {dieModal.count} {dieModal.count === 1 ? 'card' : 'cards'}:
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => {
                  const count = dieModal.count;
                  const drawnSquirrels: CardDef[] = [];
                  for (let i = 0; i < count; i++) {
                    const card = applyPlayerTotem(cloneCard(TOKEN_SQUIRREL, ouroborosBuffs), activeTotem);
                    if (flockSquirrelHealthBonusRef.current > 0) {
                      card.health = (card.health || 1) + flockSquirrelHealthBonusRef.current;
                    }
                    if (flockWorthySquirrelsRef.current) {
                      const sigs = [...(card.sigils || [])];
                      if (!sigs.includes('Worthy Sacrifice')) sigs.push('Worthy Sacrifice');
                      card.sigils = sigs;
                    }
                    if (isAcornActive) {
                      card.attack = (card.attack || 0) + 1;
                      card.health = (card.health || 0) + 1;
                    }
                    drawnSquirrels.push(card);
                  }
                  setHand(prev => [...prev, ...drawnSquirrels]);
                  triggerSfx('draw');
                  addLog(`Loaded Die drew ${count} ${count === 1 ? 'Squirrel' : 'Squirrels'}.`);
                  setDieModal(null);
                  applySquirrelDrawCost(count);
                }}
                className="px-3.5 py-2 bg-[#221610] hover:bg-[#342218] border border-[#5a3822] text-amber-200 text-xs font-bold uppercase rounded-sm cursor-pointer transition-colors"
              >
                Squirrels ({dieModal.count})
              </button>

              <button
                onClick={() => {
                  const count = dieModal.count;
                  const remainingDeck = [...deck];
                  const drawnCards: CardDef[] = [];
                  let pitySquirrelCount = 0;

                  for (let i = 0; i < count; i++) {
                    if (remainingDeck.length > 0) {
                      const drawn = remainingDeck.pop()!;
                      drawnCards.push(transformAmorphous(applyPlayerTotem(drawn, activeTotem), duelRngRef.current));
                    } else {
                      pitySquirrelCount += 1;
                      const pity = applyPlayerTotem(cloneCard(TOKEN_SQUIRREL, ouroborosBuffs), activeTotem);
                      if (flockSquirrelHealthBonusRef.current > 0) {
                        pity.health = (pity.health || 1) + flockSquirrelHealthBonusRef.current;
                      }
                      if (flockWorthySquirrelsRef.current) {
                        const sigs = [...(pity.sigils || [])];
                        if (!sigs.includes('Worthy Sacrifice')) sigs.push('Worthy Sacrifice');
                        pity.sigils = sigs;
                      }
                      if (isAcornActive) {
                        pity.attack = (pity.attack || 0) + 1;
                        pity.health = (pity.health || 0) + 1;
                      }
                      drawnCards.push(pity);
                      addLog("Your deck is empty! A Squirrel answers the Loaded Die.");
                    }
                  }

                  setDeck(remainingDeck);
                  setHand(prev => [...prev, ...drawnCards]);
                  triggerSfx('draw');
                  addLog(`Loaded Die drew: ${drawnCards.map(c => getCardDisplayName(c.name)).join(', ')}.`);
                  setDieModal(null);
                  if (pitySquirrelCount > 0) {
                    applySquirrelDrawCost(pitySquirrelCount);
                  }
                }}
                className="px-3.5 py-2 bg-[#221610] hover:bg-[#342218] border border-[#5a3822] text-amber-200 text-xs font-bold uppercase rounded-sm cursor-pointer transition-colors"
              >
                Creatures ({dieModal.count})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SIGIL / CREST INSPECTION RELIQUARY MODAL
         ========================================================================= */}
      {sigilDetailModal && (
        <SigilInspectionModal
          name={getSigilDisplayName(sigilDetailModal.name)}
          desc={sigilDetailModal.desc}
          artUrl={getSigilArtUrl(sigilDetailModal.name)}
          fallbackSymbol={SIGIL_MAPPING[sigilDetailModal.name] || '✦'}
          onClose={() => setSigilDetailModal(null)}
        />
      )}

      {/* =========================================================================
          GLOBAL MODAL ALERT
         ========================================================================= */}
      {modalAlert && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[3px] pointer-events-auto select-none animate-fade-up">
          <div
            className={`relative w-[92%] max-w-md rounded-[3px] border px-6 py-6 sm:px-7 sm:py-7 flex flex-col items-center text-center font-mono overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,228,185,0.14),inset_0_0_32px_rgba(0,0,0,0.72)] ${
              modalAlert.isWin ? 'border-[#6e4f2c]/90' : 'border-red-900/90'
            }`}
            style={{
              background: modalAlert.isWin
                ? 'radial-gradient(ellipse at 50% 0%, rgba(180,126,56,0.22) 0%, rgba(18,12,8,0.96) 56%, rgba(10,7,5,0.98) 100%)'
                : 'radial-gradient(ellipse at 50% 0%, rgba(165,34,28,0.24) 0%, rgba(18,9,8,0.96) 56%, rgba(10,5,5,0.98) 100%)',
            }}
          >
            {/* Inner Double-Rule Hairline Frame */}
            <div
              className={`pointer-events-none absolute inset-2 border rounded-[2px] ${
                modalAlert.isWin ? 'border-[#8a6539]/30' : 'border-red-800/30'
              }`}
            />
            {/* Engraved Brass / Crimson Corner Brackets */}
            <span className={`pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 ${modalAlert.isWin ? 'border-[#cfa159]/85' : 'border-red-500/80'}`} />
            <span className={`pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 ${modalAlert.isWin ? 'border-[#cfa159]/85' : 'border-red-500/80'}`} />
            <span className={`pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 ${modalAlert.isWin ? 'border-[#cfa159]/85' : 'border-red-500/80'}`} />
            <span className={`pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 ${modalAlert.isWin ? 'border-[#cfa159]/85' : 'border-red-500/80'}`} />

            {/* Top Crest Eyebrow */}
            <div
              className={`relative z-10 text-[11px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.28em] mb-1.5 ${
                modalAlert.isWin ? 'text-[#c99b56]/90' : 'text-red-400/85'
              }`}
            >
              {modalAlert.eyebrow || (() => {
                const t = (modalAlert.title || '').toUpperCase();
                if (t.includes('DROWNED') || t.includes('BAPTIZ') || t.includes('CHAPEL')) return '◆ Sanguis Submersus ◆';
                if (t.includes('THREAD') || t.includes('WOVEN') || t.includes('TOTEM')) return '◆ Sinew & Spool ◆';
                if (t.includes('SACRIFIC') || t.includes('ALTAR') || t.includes('SIGIL')) return '◆ Ex Ossibus Virtus ◆';
                if (t.includes('STAMP') || t.includes('FORGE') || t.includes('ANVIL')) return '◆ Ferrum & Cinis ◆';
                if (t.includes('BARGAIN') || t.includes('TRADE') || t.includes('PELT')) return '◆ Pactum Obscurum ◆';
                return modalAlert.isWin ? '◆ Benedictio Noctis ◆' : '◆ Memento Mori ◆';
              })()}
            </div>

            {/* Engraved Title */}
            <h2
              className={`relative z-10 text-xl sm:text-2xl font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] ${
                modalAlert.isWin ? 'text-[#f6e2bc]' : 'text-red-300'
              }`}
            >
              {modalAlert.title}
            </h2>

            {/* Ornate Divider */}
            <div className="relative z-10 flex items-center justify-center gap-2.5 w-full my-3.5">
              <span
                className={`h-px flex-1 max-w-[90px] bg-gradient-to-r from-transparent ${
                  modalAlert.isWin ? 'to-[#a67c42]/80' : 'to-red-700/80'
                }`}
              />
              <span className={`text-[11px] ${modalAlert.isWin ? 'text-[#d4af37]' : 'text-red-400'}`}>❖</span>
              <span
                className={`h-px flex-1 max-w-[90px] bg-gradient-to-l from-transparent ${
                  modalAlert.isWin ? 'to-[#a67c42]/80' : 'to-red-700/80'
                }`}
              />
            </div>

            {/* Optional Woven/Rewarded Card Preview */}
            {modalAlert.previewCard && (
              <div className="relative z-10 flex flex-col items-center mb-4">
                <div className="scale-[0.88] origin-center rounded-[4px] shadow-[0_0_28px_rgba(212,175,55,0.4)]">
                  {renderCard(modalAlert.previewCard, { isClickable: false, disableHoverScale: true })}
                </div>
              </div>
            )}

            {/* Body Copy */}
            <p className="relative z-10 text-xs sm:text-[13px] font-mono text-[#dfd0b6]/92 mb-6 leading-relaxed px-2">
              {modalAlert.message}
            </p>

            {/* Tactile Engraved Action Button */}
            <button
              onClick={modalAlert.onAction}
              className={`relative z-10 px-7 py-2.5 rounded-[2px] border font-['Cinzel',_serif] font-bold text-xs uppercase tracking-[0.24em] shadow-[0_4px_14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,235,200,0.12)] active:translate-y-[1px] transition-all duration-150 cursor-pointer ${
                modalAlert.isWin
                  ? 'bg-gradient-to-b from-[#2e2014] to-[#17100a] hover:from-[#3d2a19] hover:to-[#20160d] border-[#b88d4f]/85 hover:border-[#f0cf88] text-[#f4dfb7] hover:text-white'
                  : 'bg-gradient-to-b from-[#361210] to-[#1a0807] hover:from-[#471815] hover:to-[#240b0a] border-red-700/85 hover:border-red-400 text-red-100 hover:text-white'
              }`}
            >
              {modalAlert.btnText}
            </button>
          </div>
        </div>
      )}

        {/* Global Glitch / VHS Screen-Tear Overlay */}
        {isTutorialGlitching && (
          <div className="absolute inset-0 z-[100] pointer-events-none overflow-hidden select-none">
            <style>{`
              @keyframes vhsJitter {
                0% { transform: translate(0, 0) skewX(0deg); filter: contrast(110%) brightness(100%); }
                10% { transform: translate(-10px, 4px) skewX(-3deg); filter: contrast(260%) brightness(150%) invert(30%); }
                20% { transform: translate(12px, -4px) skewX(4deg); filter: hue-rotate(90deg) contrast(300%); }
                30% { transform: translate(-16px, 2px) skewX(-5deg); filter: invert(90%); }
                40% { transform: translate(14px, -6px) skewX(2deg); filter: contrast(200%) saturate(300%); }
                50% { transform: translate(-8px, 9px) skewX(4deg); filter: invert(100%) brightness(220%); }
                60% { transform: translate(18px, -2px) skewX(-3deg); filter: hue-rotate(240deg) contrast(220%); }
                70% { transform: translate(-12px, -6px) skewX(5deg); filter: contrast(300%) invert(40%); }
                80% { transform: translate(9px, 7px) skewX(-2deg); filter: contrast(160%) brightness(70%); }
                90% { transform: translate(-5px, -3px) skewX(3deg); filter: invert(85%); }
                100% { transform: translate(0, 0) skewX(0deg); filter: contrast(110%) brightness(100%); }
              }
              @keyframes sliceTear1 {
                0%, 100% { clip-path: inset(0 0 0 0); transform: translateX(0); }
                15% { clip-path: inset(14% 0 62% 0); transform: translateX(-45px); }
                35% { clip-path: inset(48% 0 32% 0); transform: translateX(55px); }
                55% { clip-path: inset(72% 0 8% 0); transform: translateX(-60px); }
                75% { clip-path: inset(22% 0 52% 0); transform: translateX(40px); }
                90% { clip-path: inset(86% 0 2% 0); transform: translateX(-25px); }
              }
              @keyframes sliceTear2 {
                0%, 100% { clip-path: inset(0 0 0 0); transform: translateX(0); }
                10% { clip-path: inset(28% 0 46% 0); transform: translateX(50px); }
                30% { clip-path: inset(6% 0 78% 0); transform: translateX(-48px); }
                60% { clip-path: inset(58% 0 18% 0); transform: translateX(65px); }
                80% { clip-path: inset(82% 0 4% 0); transform: translateX(-38px); }
              }
              @keyframes scanlineDrift {
                0% { background-position: 0 0; }
                100% { background-position: 0 100%; }
              }
              @keyframes noisePulse {
                0%, 100% { opacity: 0.3; }
                25% { opacity: 0.9; }
                50% { opacity: 0.15; }
                75% { opacity: 0.95; }
              }
            `}</style>

            {/* Violent screen warp & high-contrast negative flicker */}
            <div
              className="absolute inset-0 backdrop-invert backdrop-contrast-200"
              style={{ animation: 'vhsJitter 0.14s infinite steps(2)' }}
            />

            {/* CRT Horizontal Scanlines */}
            <div
              className="absolute inset-0 mix-blend-hard-light pointer-events-none opacity-50"
              style={{
                backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.85) 0px, rgba(0,0,0,0.85) 2px, transparent 2px, transparent 4px)',
                backgroundSize: '100% 4px',
                animation: 'scanlineDrift 0.18s linear infinite',
              }}
            />

            {/* Cyan Channel Displaced Slice */}
            <div
              className="absolute inset-0 bg-cyan-400/25 mix-blend-color-dodge backdrop-blur-[1px]"
              style={{ animation: 'sliceTear1 0.16s infinite steps(1)' }}
            />

            {/* Crimson Negative Displaced Slice */}
            <div
              className="absolute inset-0 bg-red-600/35 mix-blend-difference"
              style={{ animation: 'sliceTear2 0.13s infinite steps(1)' }}
            />

            {/* Vertical CRT Phosphor Bar Jitter */}
            <div
              className="absolute inset-0 mix-blend-overlay pointer-events-none"
              style={{
                backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, transparent 3px, rgba(0,0,0,0.35) 6px)',
                animation: 'noisePulse 0.07s infinite',
              }}
            />
          </div>
        )}
    </>
  );
}

export interface ViewportPreFpsOverlaysCtx {
  actCutscene: number | null;
  activeAchievementToast: AchievementToastPayload | null;
  activeTotem: Totem;
  activeVows: VowId[];
  battleDrag: { pointerId: number; cardIndex: number; card: CardDef; x: number; y: number; isTouch: boolean; hoveredLane: number | null; markedLanes: number[]; } | null;
  battleHold: { cardIndex: number; x: number; y: number; isTouch: boolean; } | null;
  blood: number;
  currentScaleRef: React.MutableRefObject<number>;
  isLossSequenceActive: boolean;
  items: (ItemId | null)[];
  liteMode: boolean;
  lossQuote: string;
  masterDeck: CardDef[];
  mazeTransition: { direction: 'ENTER' | 'EXIT'; phase: 'CLOSE' | 'OPEN'; } | null;
  phase: GamePhase;
  playerBoard: (CardDef | null)[];
  postBossReveal: { bossKey: 'The Weaver' | 'Zealot' | 'The Begotten' | 'BoneLord'; mapSnapshot: ActMapData; phase: 'WIPE' | 'GLYPH' | 'SLIDE' | 'ENTER'; } | null;
  renderCard: (card: CardDef | null, options?: RenderCardOptions) => JSX.Element | null;
  runSeed: string;
  finalBossesDefeated: number;
  scale: number;
  setActCutscene: React.Dispatch<React.SetStateAction<number | null>>;
  startingBones: number;
  totalOverkillDamage: number;
  [key: string]: any;
}

export function ViewportPreFpsOverlays({ ctx }: { ctx: ViewportPreFpsOverlaysCtx }) {
  const {
    actCutscene,
    activeAchievementToast,
    activeTotem,
    activeVows,
    battleDrag,
    battleHold,
    blood,
    canvasScale,
    currentScaleRef,
    getEventScreenBgStyle,
    getTouchDragLiftPx,
    isLossSequenceActive,
    items,
    liteMode,
    lossQuote,
    masterDeck,
    mazeTransition,
    phase,
    playerBoard,
    postBossReveal,
    renderCard,
    runSeed,
    finalBossesDefeated,
    scale,
    setActCutscene,
    startingBones,
    totalOverkillDamage,
  } = ctx;

  return (
    <>
    {/* Hold-to-Drag Charge Pill (Battle Hand) */}
    {battleHold && !battleDrag && (() => {
      const holdScale = currentScaleRef.current || canvasScale || 1;
      const holdOffset = Math.round((battleHold.isTouch ? 30 : 28) * holdScale);
      return (
        <div
          aria-hidden="true"
          data-battle-hold-pill="true"
          className="fixed z-[225] pointer-events-none select-none flex flex-col items-center gap-1"
          style={{
            left: `${battleHold.x}px`,
            top: `${battleHold.y - holdOffset}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="px-2 py-0.5 rounded-[2px] bg-[#140a08]/95 border border-[#c8a363]/75 shadow-[0_6px_18px_rgba(0,0,0,0.92)]">
            <div className="text-[10.5px] font-mono uppercase tracking-[0.2em] text-[#f4dfb6] text-center leading-none">
              Hold to Drag
            </div>
            <div className="mt-1 h-[3px] w-16 rounded-full bg-black/80 overflow-hidden border border-[#6e5235]/50">
              <div className="h-full w-full bg-gradient-to-r from-[#b91c1c] via-[#e5b85c] to-[#fef08a] card-hold-bar" />
            </div>
          </div>
        </div>
      );
    })()}

    {/* Floating Lifted Ghost Card for Battle Hand -> Board Lane Dragging */}
    {battleDrag && (() => {
      const reqBlood = battleDrag.card.cost || 0;
      const markedBlood = battleDrag.markedLanes.reduce(
        (sum, l) => sum + (playerBoard[l]?.sigils.includes('Worthy Sacrifice') ? 3 : 1),
        0
      );
      const effBlood = blood + markedBlood;
      const bloodSatisfied = reqBlood > 0 && effBlood >= reqBlood;
      const activeScale = Math.max(0.35, Math.min(1.12, currentScaleRef.current || canvasScale || 1));
      const touchLift = getTouchDragLiftPx(battleDrag.isTouch);
      return (
        <div
          aria-hidden="true"
          data-battle-drag-ghost="true"
          className="fixed z-[230] pointer-events-none select-none will-change-transform"
          style={{
            left: `${battleDrag.x}px`,
            top: `${battleDrag.y - touchLift}px`,
            transform: 'translate3d(-50%, -50%, 0)',
          }}
        >
          <div
            className="flex flex-col items-center"
            style={{
              transform: `rotate(${battleDrag.hoveredLane !== null ? '0deg' : '-3deg'}) scale(${activeScale * (battleDrag.hoveredLane !== null ? 1.04 : 0.98)})`,
              transition: 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
              filter: battleDrag.hoveredLane !== null
                ? 'drop-shadow(0 18px 28px rgba(0,0,0,0.95)) drop-shadow(0 0 22px rgba(244,215,139,0.78))'
                : 'drop-shadow(0 20px 30px rgba(0,0,0,0.95)) drop-shadow(0 0 14px rgba(220,38,38,0.45))',
            }}
          >
            {reqBlood > 0 && (
              <div
                className={`mb-1.5 px-2 py-0.5 rounded-[2px] border font-mono text-[11px] font-bold uppercase tracking-[0.14em] whitespace-nowrap flex items-center gap-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.95)] ${
                  bloodSatisfied
                    ? 'bg-[#1a1308]/95 border-amber-400/90 text-amber-200'
                    : 'bg-[#200708]/95 border-red-500/85 text-red-200'
                }`}
              >
                <span className="flex items-center gap-1">
                  {Array.from({ length: reqBlood }).map((_, i) => (
                    <span
                      key={i}
                      className={`inline-block w-1.5 h-1.5 rounded-full border ${
                        i < effBlood
                          ? bloodSatisfied
                            ? 'bg-amber-300 border-amber-100 shadow-[0_0_5px_rgba(251,191,36,0.9)]'
                            : 'bg-red-500 border-red-200 shadow-[0_0_5px_rgba(239,68,68,0.9)]'
                          : 'bg-transparent border-red-400/75'
                      }`}
                    />
                  ))}
                </span>
                <span>{bloodSatisfied ? 'READY' : `${effBlood}/${reqBlood} BLOOD`}</span>
              </div>
            )}
            {renderCard(battleDrag.card, { isClickable: false, disableHoverScale: true })}
          </div>
        </div>
      );
    })()}

    {/* Full-Viewport Act Transition Cutscene (portaled to document.body) */}
    {actCutscene !== null && <ActCutscene key={actCutscene} act={actCutscene} onDone={() => setActCutscene(null)} />}

    {/* Achievement Unsealed Pop-Up Notification */}
    <AchievementToast toast={activeAchievementToast} />

    {/* Dramatic Loss Transition Overlay */}
    {isLossSequenceActive && (
      <div className="fixed inset-0 z-[220] pointer-events-auto flex flex-col items-center justify-center overflow-hidden select-none animate-menu-fade-in">
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{
            background:
              'radial-gradient(circle at center, rgba(48, 8, 10, 0.72) 0%, rgba(16, 3, 5, 0.93) 60%, rgba(0, 0, 0, 0.98) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center text-center px-6">
          {(() => {
            const gameOverImg = `${import.meta.env.BASE_URL || './'}assets/text/gameover.png`;
            return (
              <span
                className="relative inline-block animate-occult-pulse"
                style={{
                  filter: 'drop-shadow(0 0 34px rgba(220,38,38,0.88)) drop-shadow(0 6px 18px rgba(0,0,0,0.98))',
                }}
              >
                <span className="relative inline-block" style={{ isolation: 'isolate' }}>
                  <img
                    src={gameOverImg}
                    alt="Game Over"
                    className="block w-[22rem] sm:w-[36rem] md:w-[44rem] max-w-[92vw] h-auto object-contain"
                    style={{ filter: 'brightness(1.12) contrast(1.06)' }}
                    draggable={false}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#fca5a5] via-[#dc2626] to-[#6b0f12]"
                    style={{
                      mixBlendMode: 'multiply',
                      WebkitMaskImage: `url("${gameOverImg}")`,
                      maskImage: `url("${gameOverImg}")`,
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
          <div
            className="mt-6 text-base sm:text-xl md:text-2xl font-mono font-bold uppercase tracking-[0.16em] text-transparent bg-clip-text bg-gradient-to-b from-[#fecaca] via-[#f87171] to-[#dc2626] max-w-3xl leading-relaxed"
            style={{ filter: 'drop-shadow(0 3px 14px rgba(0,0,0,1)) drop-shadow(0 0 12px rgba(220,38,38,0.55))' }}
          >
            {lossQuote}
          </div>
        </div>
      </div>
    )}

      {postBossReveal && (
        <div className="fixed inset-0 z-[92] overflow-hidden pointer-events-none flex items-center justify-center">
          <div
            className="relative shrink-0"
            style={{
              width: 1280,
              height: 720,
              transform: `scale(${canvasScale})`,
              transformOrigin: 'center center',
            }}
          >
          <MapScreen
            mapData={postBossReveal.mapSnapshot}
            bgStyle={getEventScreenBgStyle('crossroads-select.jpg')}
            deckSize={masterDeck.length}
            overkillBlood={totalOverkillDamage}
            startingBones={startingBones}
            activeTotem={activeTotem}
            runSeed={runSeed}
            lapName={getLapName(finalBossesDefeated)}
            activeVows={activeVows}
            liteMode={liteMode}
            postBossPortal={{
              bossKey: postBossReveal.bossKey,
              phase: postBossReveal.phase,
            }}
            onSelectNode={() => {}}
          />
          </div>
        </div>
      )}

      {mazeTransition && (
        <div className="fixed inset-0 z-[94] pointer-events-none overflow-hidden">
          <div
            key={`maze-top-${mazeTransition.phase}`}
            className={`absolute inset-x-0 top-0 h-1/2 bg-[#060507] border-b border-[#5c4938]/75 shadow-[0_14px_40px_rgba(0,0,0,0.98)] ${
              mazeTransition.phase === 'CLOSE' ? 'animate-maze-top-close' : 'animate-maze-top-open'
            }`}
          />
          <div
            key={`maze-bot-${mazeTransition.phase}`}
            className={`absolute inset-x-0 bottom-0 h-1/2 bg-[#060507] border-t border-[#5c4938]/75 shadow-[0_-14px_40px_rgba(0,0,0,0.98)] ${
              mazeTransition.phase === 'CLOSE' ? 'animate-maze-bot-close' : 'animate-maze-bot-open'
            }`}
          />
          <div
            key={`maze-veil-${mazeTransition.phase}`}
            className={`absolute inset-0 ${
              mazeTransition.phase === 'CLOSE' ? 'animate-maze-veil-in' : 'animate-maze-veil-out'
            }`}
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(18,12,8,0.42) 0%, rgba(4,3,5,0.96) 74%)',
            }}
          />
        </div>
      )}
    </>
  );
}

export interface ViewportPostFpsOverlaysCtx {
  activeTotem: Totem;
  activeVows: VowId[];
  activeVowsRef: React.MutableRefObject<VowId[]>;
  actMap: ActMapData | null;
  actMapRef: React.MutableRefObject<ActMapData | null>;
  archive: PersistentArchive;
  archiveModalTab: 'COMPENDIUM' | 'LEDGER' | null;
  audioEnabled: boolean;
  consecutiveOneTurnWins: number;
  currentStageName: string;
  duelsCompleted: number;
  dungeonSession: { mode: 'POST_BOSS' | 'NODE_MAZE' | 'SANDBOX'; bossKey?: ActBossType; seedKey?: string; act?: number; pendingNextAct?: number; pendingNextMap?: ActMapData; initialMegaDepth?: number; initialCombatRange?: boolean; initialNacht?: boolean; nachtCoop?: NachtCoopConfig | null; } | null;
  hasDefeatedWeaver: boolean;
  items: (ItemId | null)[];
  level: number;
  liteMode: boolean;
  masterDeck: CardDef[];
  megaDepthRef: React.MutableRefObject<number>;
  musicVol: number;
  otkCooldown: number;
  ouroborosBuffs: number;
  permanentScaleDebuff: number;
  preDuelMapRef: React.MutableRefObject<ActMapData | null>;
  runLiveRef: React.MutableRefObject<boolean>;
  bossAftermathRef: React.MutableRefObject<'REWARD' | 'ROOM' | 'RITUAL' | null>;
  leaveWithoutRun: () => void;
  runSeed: string;
  runSeedRef: React.MutableRefObject<string>;
  runStats: RunStats;
  scale: number;
  screen: ScreenState;
  setArchiveModalTab: React.Dispatch<React.SetStateAction<'COMPENDIUM' | 'LEDGER' | null>>;
  setAudioEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  setBossState: React.Dispatch<React.SetStateAction<BossCombatState>>;
  setMegaLockDepth: React.Dispatch<React.SetStateAction<number | null>>;
  setMusicVol: React.Dispatch<React.SetStateAction<number>>;
  setSavedRunExists: React.Dispatch<React.SetStateAction<boolean>>;
  setSfxVol: React.Dispatch<React.SetStateAction<number>>;
  setShowPauseMenu: React.Dispatch<React.SetStateAction<boolean>>;
  sfxVol: number;
  showPauseMenu: boolean;
  stage: number;
  startingBones: number;
  startingBonesRef: React.MutableRefObject<number>;
  totalOverkillDamage: number;
  totemPieces: Array<{ type: 'head' | 'body'; value: string }>;
  [key: string]: any;
}

export function ViewportPostFpsOverlays({ ctx }: { ctx: ViewportPostFpsOverlaysCtx }) {
  const {
    activeTotem,
    activeVows,
    activeVowsRef,
    actMap,
    actMapRef,
    archive,
    archiveModalTab,
    audioEnabled,
    canvasScale,
    clearRunSave,
    consecutiveOneTurnWins,
    currentStageName,
    duelsCompleted,
    dungeonSession,
    hasDefeatedWeaver,
    items,
    level,
    liteMode,
    masterDeck,
    megaDepthRef,
    musicVol,
    otkCooldown,
    ouroborosBuffs,
    permanentScaleDebuff,
    portraitHoldGlow,
    preDuelMapRef,
    RUN_SAVE_KEY,
    runLiveRef,
    bossAftermathRef,
    leaveWithoutRun,
    runSeed,
    runSeedRef,
    runStats,
    scale,
    screen,
    setArchiveModalTab,
    setAudioEnabled,
    setBossState,
    setMegaLockDepth,
    setMusicVol,
    setSavedRunExists,
    setScreen,
    setSfxVol,
    setShowPauseMenu,
    sfxVol,
    showPauseMenu,
    stage,
    startingBones,
    startingBonesRef,
    toggleLiteMode,
    totalOverkillDamage,
    totemPieces,
    triggerSfx,
    cancelPortraitScrabbleHold,
    startPortraitScrabbleHold,
  } = ctx;

  return (
    <>
      {archiveModalTab && (
        <ArchiveModal
          initialTab={archiveModalTab}
          archive={archive}
          canvasScale={canvasScale}
          isMainMenu={['TITLE', 'MENU', 'SPLASH', 'START'].includes(screen)}
          onClose={() => setArchiveModalTab(null)}
        />
      )}

      {showPauseMenu && (
        <div
          onClick={() => {
            setShowPauseMenu(false);
            try {
              const fpsEl = document.querySelector('canvas[data-fps-canvas="1"]') as HTMLCanvasElement | null;
              const p = fpsEl?.requestPointerLock?.() as unknown as Promise<void> | undefined;
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch {}
          }}
          className="fixed inset-0 bg-black/84 z-[140] flex items-center justify-center p-4 backdrop-blur-[3px] select-none"
          role="dialog"
          aria-modal="true"
          aria-label="The Sanctuary Pause Menu"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 w-[392px] flex items-center justify-center"
            style={{ transform: `scale(${canvasScale})`, transformOrigin: "center center" }}
          >
          <RitualReliquaryShell
            variant="crimson"
            className="animate-sigil-modal-in w-full text-center"
          >
            <div className="px-7 pt-7 pb-6">
              {/* Engraved Crown Eyebrow & Title */}
              <div
                className="text-[11px] font-['Cinzel',_serif] font-bold text-[#c49a5c]/90 tracking-[0.3em] uppercase mb-1"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,0.95)' }}
              >
                ◆ Ritual Paused ◆
              </div>
              <h2
                className="text-[21px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-[#f3dfb8] leading-tight"
                style={{ textShadow: '0 2px 6px rgba(0,0,0,1), 0 0 14px rgba(185,28,28,0.34)' }}
              >
                The Sanctuary
              </h2>

              {/* Tapered Engraved Brass-Crimson Rule */}
              <div className="w-full flex items-center justify-center gap-2 my-3.5" aria-hidden="true">
                <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#9f773d]/75 to-[#b91c1c]/85" />
                <svg viewBox="0 0 10 10" className="w-[9px] h-[9px] shrink-0 overflow-visible">
                  <polygon points="5,0.6 9.4,5 5,9.4 0.6,5" fill="#991b1b" stroke="#dfba7c" strokeWidth="0.9" />
                </svg>
                <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#9f773d]/75 to-[#b91c1c]/85" />
              </div>

              <div className="flex flex-col gap-3 w-full">
                {/* Recessed Carved-Slate Audio Chamber */}
                <div className="relative w-full py-3.5 px-4 flex flex-col gap-3.5 text-left bg-[#090505]/74 border border-[#4a3524]/70 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92)]">
                  <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-[#b08749]/55" />
                  <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r border-[#b08749]/55" />
                  <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l border-[#b08749]/55" />
                  <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-[#b08749]/55" />

                  <RitualBrassSlider
                    label="Music Volume"
                    value={musicVol}
                    onChange={(val) => {
                      setMusicVol(val);
                      if (!audioEnabled && val > 0) setAudioEnabled(true);
                      ChiptuneAudio.setMusicVolume(val);
                    }}
                  />

                  <RitualBrassSlider
                    label="Sound FX Volume"
                    value={sfxVol}
                    onChange={(val) => {
                      setSfxVol(val);
                      if (!audioEnabled && val > 0) setAudioEnabled(true);
                      ChiptuneAudio.setSfxVolume(val);
                    }}
                    onPointerUp={() => ChiptuneAudio.playSfxPreview()}
                  />

                  <div className="h-px w-full bg-gradient-to-r from-transparent via-[#5c432c]/60 to-transparent" />

                  {/* Lite Mode (Weather & Ambient FX Density Toggle) */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-['Cinzel',_serif] text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#e6d2b1]">
                        Lite Mode
                      </div>
                      <div className="text-[11px] font-mono text-[#9d8b74] leading-tight mt-0.5">
                        {liteMode ? 'Reduced FX & 320×180 dungeon' : 'Full storm & ember FX'}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={liteMode}
                      data-pause-lite-toggle="true"
                      onClick={() => {
                        triggerSfx('draw');
                        toggleLiteMode();
                      }}
                      className={`shrink-0 flex items-center gap-2 px-2.5 py-1 rounded-[2px] border font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.18em] transition-all cursor-pointer ${
                        liteMode
                          ? 'bg-[#25120d] border-[#c99b56]/90 text-[#f5dfb3] shadow-[inset_0_0_10px_rgba(201,155,86,0.2)]'
                          : 'bg-[#120b0a] border-[#4a372a]/85 text-[#9c8b78] hover:border-[#806342] hover:text-[#dfd0ba]'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rotate-45 border transition-colors ${
                          liteMode
                            ? 'bg-[#f4d78b] border-[#fff4d6] shadow-[0_0_6px_rgba(244,215,139,0.8)]'
                            : 'bg-transparent border-[#6e5c4a]'
                        }`}
                      />
                      <span>{liteMode ? 'ON' : 'OFF'}</span>
                    </button>
                  </div>
                </div>

                {/* Compendium & Lifetime Ledger */}
                <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                  <RitualSlateButton
                    disabled={screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX'}
                    title={
                      screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX'
                        ? 'Unavailable inside Megastructure'
                        : undefined
                    }
                    onClick={() => {
                      setShowPauseMenu(false);
                      setArchiveModalTab('COMPENDIUM');
                    }}
                    label="Compendium"
                    block
                  />
                  <RitualSlateButton
                    disabled={screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX'}
                    title={
                      screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX'
                        ? 'Unavailable inside Megastructure'
                        : undefined
                    }
                    onClick={() => {
                      setShowPauseMenu(false);
                      setArchiveModalTab('LEDGER');
                    }}
                    label="Ledger"
                    block
                  />
                </div>

                <div className="h-px w-full my-0.5 bg-gradient-to-r from-transparent via-[#9f773d]/45 to-transparent" />

                {/* Resume Ritual */}
                <RitualSlateButton
                  onClick={() => {
                    setShowPauseMenu(false);
                    try {
                      const fpsEl = document.querySelector('canvas[data-fps-canvas="1"]') as HTMLCanvasElement | null;
                      const p = fpsEl?.requestPointerLock?.() as unknown as Promise<void> | undefined;
                      if (p && typeof p.catch === 'function') p.catch(() => {});
                    } catch {}
                  }}
                  label="Resume Ritual"
                  block
                />

                {/* Before a run begins there is nothing to save and nothing to end */}
                {!runLiveRef.current && !(screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX') ? (
                  <RitualSlateButton
                    onClick={() => {
                      try {
                        ChiptuneAudio.playAmbient();
                      } catch (e) {
                        console.warn("Audio switch blocked:", e);
                      }
                      leaveWithoutRun();
                    }}
                    label="Return to Title"
                    block
                  />
                ) : (
                <>
                {/* Postpone Ritual (Save & Return to Title) */}
                <RitualSlateButton
                  onClick={() => {
                    const inMega = screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX' && !dungeonSession?.initialNacht && !dungeonSession?.nachtCoop && !dungeonSession?.initialCombatRange;
                    if (inMega) {
                      const locked = writeMegastructureLock(megaDepthRef.current);
                      setMegaLockDepth(locked);
                    }
                    if (runLiveRef.current && masterDeck && masterDeck.length > 0) {
                      // Mid-duel, or with a boss's spoils still unclaimed, the autosave already holds the right moment
                      const keepAutosave = preDuelMapRef.current !== null || bossAftermathRef.current !== null;
                      if (!keepAutosave || !localStorage.getItem(RUN_SAVE_KEY) || inMega) {
                        try {
                          // Build on this run's autosave: it holds fields not listed here (flock bargains, jar tier, cat count)
                          const autosave = JSON.parse(localStorage.getItem(RUN_SAVE_KEY) || 'null');
                          const base = autosave && autosave.runSeed === runSeedRef.current ? autosave : {};
                          localStorage.setItem(RUN_SAVE_KEY, JSON.stringify({
                            ...base,
                            masterDeck,
                            items,
                            totalOverkillDamage,
                            stage,
                            level,
                            duelsCompleted,
                            totemPieces,
                            activeTotem,
                            currentStageName,
                            startingBones: startingBonesRef.current !== undefined ? startingBonesRef.current : startingBones,
                            ouroborosBuffs,
                            runStats,
                            standardBossOrder: (window as any).__standardBossOrder,
                            hasDefeatedWeaver,
                            permanentScaleDebuff,
                            consecutiveOneTurnWins,
                            otkCooldown,
                            actMap: preDuelMapRef.current ?? actMapRef.current,
                            runSeed: runSeedRef.current,
                            activeVows: activeVowsRef.current,
                            inMegastructure: inMega,
                            megaDepth: megaDepthRef.current,
                            savedAt: Date.now(),
                          }));
                          setSavedRunExists(true);
                        } catch (e) {
                          console.warn("Postpone save failed:", e);
                        }
                      }
                    }
                    runLiveRef.current = false; // the save now owns the run until it is resumed
                    bossAftermathRef.current = null;
                    preDuelMapRef.current = null;
                    try {
                      ChiptuneAudio.playAmbient();
                    } catch (e) {
                      console.warn("Audio switch blocked:", e);
                    }
                    setShowPauseMenu(false);
                    setScreen('SPLASH');
                  }}
                  label="Postpone Ritual"
                  block
                />

                {/* End Ritual (Surrender & Wipe Save) */}
                <RitualSlateButton
                  variant="danger"
                  disabled={screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX'}
                  title={
                    screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX'
                      ? 'Unavailable inside Megastructure'
                      : undefined
                  }
                  onClick={() => {
                    clearRunSave();
                    setShowPauseMenu(false);
                    triggerSfx('defeat');
                    setBossState(prev => ({
                      ...prev,
                      isRitualComplete: false,
                      ritualEndedVoluntarily: false,
                      ritualSurrendered: true,
                    }));
                    setScreen('GAME_OVER');
                  }}
                  label="End Ritual"
                  block
                />
                </>
                )}
              </div>
            </div>
          </RitualReliquaryShell>
          </div>
        </div>
      )}


        {/* Mobile Orientation Blocker (Secret 4s Hold Bone & Tile Entry) */}
      <div
        onPointerDown={startPortraitScrabbleHold}
        onPointerUp={cancelPortraitScrabbleHold}
        onPointerLeave={cancelPortraitScrabbleHold}
        onPointerCancel={cancelPortraitScrabbleHold}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 z-[9999] bg-[#04060a] flex flex-col items-center justify-center text-amber-100 p-6 text-center portrait:flex landscape:hidden select-none touch-none pointer-events-auto"
      >
        <div
          className="text-4xl mb-4 font-mono animate-pulse"
          style={
            portraitHoldGlow > 0
              ? {
                  filter: `drop-shadow(0 0 ${(8 + portraitHoldGlow * 22).toFixed(1)}px rgba(251, 191, 36, ${(0.35 + portraitHoldGlow * 0.65).toFixed(2)})) drop-shadow(0 0 ${(14 + portraitHoldGlow * 30).toFixed(1)}px rgba(220, 38, 38, ${(0.25 + portraitHoldGlow * 0.65).toFixed(2)}))`,
                  transform: `scale(${(1 + portraitHoldGlow * 0.14).toFixed(3)})`,
                  transition: 'none',
                }
              : { transition: 'filter 220ms ease-out, transform 220ms ease-out' }
          }
        >
          ⤹ 📱
        </div>
        <p
          className="font-serif text-sm tracking-[0.2em] uppercase text-stone-300 mb-2"
          style={
            portraitHoldGlow > 0
              ? {
                  color: '#fde68a',
                  textShadow: `0 0 ${(8 + portraitHoldGlow * 18).toFixed(1)}px rgba(251, 191, 36, ${(0.35 + portraitHoldGlow * 0.6).toFixed(2)})`,
                }
              : undefined
          }
        >
          Ritual Requires Landscape
        </p>
        <p className="font-mono text-[11.5px] tracking-widest uppercase text-stone-500">
          Rotate your device to begin your ritual
        </p>
      </div>
    </>
  );
}
