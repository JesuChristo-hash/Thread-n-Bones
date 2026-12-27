import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { TobEffectsLayer } from './TobEffectsLayer';
import { getCamera, isTileInView, screenToTile, TobCamera, VIEW_COLS, VIEW_ROWS } from '../utils/tob/tobCamera';
import { formatDice } from './TobActionBar';
import {
  CharacterBuildConfig, createInitialTobState, DEFAULT_BUILD, describeTile, getActorAV,
  getActorDV, getActorWeapons, getPlayerMissileWeapon, getAutoExploreStep, performAutoExploreStep, getTravelPath,
  getTravelTargets, getOverworldTravelPath, performReportTravelBlocked, performToggleCompanionHold,
  getCompanionOrder, COMPANION_ORDER_LABELS, getOverworldLostChance, isSandEdge, getHarvest,
  performReportAutoExploreStop, hasVisibleHostile, checkShot, getAimCandidate, idxOf, inBounds,
  isHostileToPlayer, canTalkDown, LiquidKind, bindStateMap, getMapDims, MUTATION_DEFS,
  MutationId, OW_H, OW_W, owIdxOf, performBarterTrade, performEnterHere, performPassBy, performExitToOverworld,
  performMoveOrAttack, performOverworldMove, performPickup, performCloseDoor, isContainerForbidden,
  performStairs, performUnequipPart, performUseAbility, performUseOrEquipItem, performDisassembleItem,
  performExamineItem, performFireMissile, performModItem, performReverseEngineerItem, performBuildBlueprint,
  computeActorDisassembleYield, getBlueprintBar, getLearnedBlueprints, getModBar, getReverseEngineerBar, getShotsLeft,
  UI_MOD_ORDER, getItemMods, getQuestMarkers, performThrowItem, performSprayABrain, performButcherCorpse,
  getCorpseFreshness, getCorpseThrowRange, performCycleStance, getMissileAmmoKind, AMMO_LABELS,
  performToggleSprint, performReleaseDomination, getDominationStatus, performWait, performRest,
  getPlayerAmbientTemp, getPlayerHeatThirstMultiplier, isPlayerChilled, TobAudioCue, clearTobSave,
  getTobSaveMeta, saveTobGame, TobItem, TobGameState, TobSaveMeta,
  isAdjacentToBecomingNook, performPourLiquid, performFillVessel, performDrinkVessel, performBoilBrackish,
  getOverworldTileName, performSplashLiquid, SPLASH_RANGE, PHIAL_THROW_RANGE, VESSEL_DEFS, isVesselItem,
  getVesselDrams, getVesselCapacity, performDismissVerdictPrompt,
  performDismissVerdictCard, performResolveVerdict, getVerdictOutcomeOf, getVerdictRefusal, TINKER_RECIPES, TINKER_TIER_LABEL,
  formatDisassembleGate, getActorEffectiveInt,
  performCraftTinkerItem, saveTobCheckpoint, clearTobCheckpoint, getActorCarryWeight, getActorCarryCap,
  isOverburdened, noteBurdenChange, getItemWeight, getTradeStock, performLift, quoteBarterTrade,
  loadTobGameAsync, syncTobSaveToCloud, loadTobSaveFromCloud, getStoredCloudHandle, setStoredCloudHandle,
  isCloudSyncAvailable, LIQUID_DEFS, CookingIngredientChoice, getClickWalkPath, GridPoint,
  syncTobSaveFromCloudIfNewer, syncTobSaveOnExit, getLockedHostileTarget, getVisibleHostileCount,
  performCycleTargetLock, performAttackNearest, performCharge, performJuke, performDisarm, getActorMoveSpeed,
  getMentalArmor, canCraftTinkerRecipe, hasLearnedTinkerRecipe, getOpenContainer, performCloseContainer,
  performEndTalk, performLeaveTrade, performDropItem, performOpenParcel, canOpenParcel, performRepairRust,
  getRustRepairBar, getRustedGear,
  canBurrowWall, getRapidAdvanceChoices, hasDiggingClaws, performBurrowStep, performImprintRecoiler,
  performTriggerImprintedRecoiler, performToggleItemLock, performToggleItemImportant, performSetItemNote,
  SKILL_DEFS, type SkillId, getSkillRefusal, getSkillTargets, performUseSkill,
} from '../utils/tobEngine';
import { comparePackItems } from '../utils/tob/tobItemMeta';
import { getSkillActions } from '../utils/tob/tobSkills';
import { TobContainerWindow } from './TobContainerWindow';
import { getBodyRegions, getPackSection, PACK_SECTIONS, PackSectionId } from '../utils/tob/tobEquipment';
import { RUST_REPAIR_COST, getRustPenalty } from '../utils/tob/tobRust';
import { TobTalkCard } from './TobTalkCard';
import { getCreatureLore, getItemLore, getTerrainLore, getOverworldLore } from '../utils/tob/tobLore';
import { type VowId } from '../utils/tob/tobVows';
import { getTobTime, formatTobDate, TURNS_PER_HOUR } from '../utils/tob/tobTime';
import { DUNGEON_CONTAINER_META, DungeonContainerKind } from '../utils/tob/tobLoot';
import { HAZARD_TIER_LABELS, getOverworldHazardTier } from '../utils/tob/tobCrime';
import { TobCompanionWindow } from './TobCompanionWindow';
import {
  TobKeymap, bindKey, isAssignableKey, keyForAction, parseKeymap, translateKey,
} from '../utils/tob/tobKeymap';
import { getBoiledYield, getVesselBlurb } from '../utils/tob/tobLiquids';
import { getVerdictConsequences, VERDICT_SUMMARY, VERDICT_TITLES } from '../utils/tob/tobSump';
import { readTobUnlocks, unlockFugitive } from '../utils/tob/tobUnlocks';
import { TobCampfireWindow } from './tob/TobCampfireWindow';
import { TobCharacterCreation } from './tob/TobCharacterCreation';
import { TobGameOverWindow, TobPylonWindow, TobVerdictWindow, TobVictoryWindow } from './tob/TobEndingWindows';
import { TobActionCells, TobAttributeBar, TobInspectLine, TobPrecogBar, TobSidebar, TobVitalsRibbon } from './tob/TobHud';
import { TobInspectCard } from './tob/TobInspectCard';
import { TobInventoryTab } from './tob/TobInventoryTab';
import { TobJournalTab } from './tob/TobJournalTab';
import { TobLogTab } from './tob/TobLogTab';
import { TobAfflictionsTab } from './tob/TobAfflictionsTab';
import { getEffectRows } from './tob/tobEffectRows';
import { TobControlsGuide, TobDestinationsWindow, TobPauseMenu, TobRemapWindow } from './tob/TobMenuWindows';
import { TobNookWindow } from './tob/TobNookWindow';
import { TobReputationTab } from './tob/TobReputationTab';
import { TobSkillsTab } from './tob/TobSkillsTab';
import { TobTitleScreen } from './tob/TobTitleScreen';
import { TobTradeWindow } from './tob/TobTradeWindow';
import { drawTobMinimap, drawTobPlayfield } from './tob/tobPlayfield';
import {
  ActorPortrait, CANVAS_H, CANVAS_W, type CharTab, type InvPart, type PackRow, type PopAction,
  TILE_H, TILE_W, getVerdictChoices, shotsText,
} from './tob/tobScreenShared';

export interface CavernsOfTobScreenProps {
  onExit: () => void;
}
/** Phase 22: a held key steps at most this often; OS key-repeat is faster than a turn can render. */
const HELD_KEY_STEP_MS = 80;
const EMPTY_TRADE_OFFER: { buyIds: string[]; sellIds: string[] } = { buyIds: [], sellIds: [] };

function dirArrow(dx: number, dy: number): string {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy === 0) return '·';
  if (sx === 0 && sy < 0) return '↑';
  if (sx > 0 && sy < 0) return '↗';
  if (sx > 0 && sy === 0) return '→';
  if (sx > 0 && sy > 0) return '↘';
  if (sx === 0 && sy > 0) return '↓';
  if (sx < 0 && sy > 0) return '↙';
  if (sx < 0 && sy === 0) return '←';
  return '↖';
}


// Actor sprites are rasterized and cached natively in src/utils/tob/tobActorSprites.ts.

function playTobAudioCues(cues: TobAudioCue[]) {
  if (!cues.length) return;
  const unique = new Set(cues);
  try {
    if (unique.has('death')) {
      playSound('defeat');
      return;
    }
    if (unique.has('sever')) playSound('heavy_hit');
    if (unique.has('fire')) ChiptuneAudio.playPistolFire?.();
    if (unique.has('mutation')) ChiptuneAudio.playArcLanceFire?.(1.15, 0.55);
    if (unique.has('stairs')) playSound('stone_move');
    if (unique.has('crit')) {
      ChiptuneAudio.playHeadshotHit?.(unique.has('kill'));
    } else if (unique.has('kill')) {
      ChiptuneAudio.playEnemyHit?.(true);
    } else if (unique.has('hit')) {
      ChiptuneAudio.playEnemyHit?.(false);
    } else if (unique.has('clang')) {
      playSound('armor');
    } else if (unique.has('miss')) {
      playSound('whoosh');
    }
    if (unique.has('hurt')) ChiptuneAudio.playPlayerHurt?.();
    if (unique.has('drink')) playSound('blood_fill');
    else if (unique.has('pickup')) playSound('bone');
    else if (unique.has('step') && unique.size === 1) {
      ChiptuneAudio.playConcreteStep?.(0.92 + Math.random() * 0.16);
    }
  } catch {}
}

/** Share of the playfield width the docked inspect card (plus a tile of breathing room) covers. */
const INSPECT_CARD_SPAN = 0.28;

/**
 * Docks the inspect card on the half of the map away from the inspected tile. It only stays on the
 * tile's own half when the far side would bury the pilgrim and the near side would hide neither.
 */
function pickInspectCardSide(targetX: number, playerX: number, cam: TobCamera): 'left' | 'right' {
  const t = (targetX - cam.x + 0.5) / cam.cols;
  const p = (playerX - cam.x + 0.5) / cam.cols;
  const covers = (side: 'left' | 'right', at: number) =>
    side === 'left' ? at < INSPECT_CARD_SPAN : at > 1 - INSPECT_CARD_SPAN;
  const far = t >= 0.5 ? 'left' : 'right';
  const near = far === 'left' ? 'right' : 'left';
  return covers(far, p) && !covers(near, p) && !covers(near, t) ? near : far;
}

const TOB_MOTION_KEY = 'tob_motion';
const TOB_CRT_KEY = 'tob_terminal_crt';
const TOB_TIPS_SEEN_KEY = 'tob_first_tips_seen';
const TOB_KEYMAP_KEY = 'tob_keymap';

type TobPanelId = 'inventory' | 'factions' | 'journal' | 'skills' | 'campfire' | 'nook' | 'band' | 'afflictions' | 'log';
const CHAR_TABS: ReadonlyArray<{ id: CharTab; label: string; panel: TobPanelId; hotkey?: string; accent: string }> = [
  { id: 'skills', label: 'Skills', panel: 'skills', hotkey: 'k', accent: '#93c5fd' },
  { id: 'equipment', label: 'Equipment', panel: 'inventory', hotkey: 'i', accent: '#5eead4' },
  { id: 'tinkering', label: 'Tinkering', panel: 'inventory', accent: '#38bdf8' },
  { id: 'journal', label: 'Journal', panel: 'journal', accent: '#c084fc' },
  { id: 'quests', label: 'Quests', panel: 'journal', hotkey: 'j', accent: '#fde047' },
  { id: 'reputation', label: 'Reputation', panel: 'factions', hotkey: 'f', accent: '#fbbf24' },
  { id: 'afflictions', label: 'Afflictions', panel: 'afflictions', accent: '#f87171' },
  { id: 'log', label: 'Message Log', panel: 'log', accent: '#7fa4ad' },
];

const isSkillId = (id: MutationId | SkillId): id is SkillId => id in SKILL_DEFS;
/** Sets off whatever was being aimed: a power or a skill. */
const useAimed = (prev: TobGameState, id: MutationId | SkillId, x: number, y: number): TobGameState =>
  isSkillId(id) ? performUseSkill(prev, id, x, y) : performUseAbility(prev, id, x, y);

export const CavernsOfTobScreen: React.FC<CavernsOfTobScreenProps> = ({ onExit }) => {
  const [phase, setPhase] = useState<'TITLE' | 'CHARGEN' | 'PLAYING'>('TITLE');
  const [saveMeta, setSaveMeta] = useState<TobSaveMeta | null>(() => getTobSaveMeta());
  const [showPauseMenu, setShowPauseMenu] = useState(false);
  const [showControlsGuide, setShowControlsGuide] = useState(false);
  const [showFirstTips, setShowFirstTips] = useState(false);
  const dismissFirstTips = useCallback(() => {
    setShowFirstTips(false);
    try {
      window.localStorage.setItem(TOB_TIPS_SEEN_KEY, '1');
    } catch {}
  }, []);
  const [showTitleAudio, setShowTitleAudio] = useState(false);
  const [bgmVol, setBgmVol] = useState<number>(() => {
    try {
      const audioAny = ChiptuneAudio as any;
      const live =
        audioAny.getMusicVolume?.() ??
        audioAny.getBgmVolume?.() ??
        audioAny.musicVolume ??
        audioAny.bgmVolume ??
        (document.querySelector('audio') as HTMLAudioElement | null)?.volume;
      if (typeof live === 'number' && Number.isFinite(live) && live >= 0 && live <= 1) {
        return live;
      }
      const raw = window.localStorage.getItem('tob_bgm_vol');
      if (raw !== null && raw !== '') {
        const v = Number(raw);
        if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
      }
    } catch {}
    return 0.7;
  });
  const [sfxVol, setSfxVol] = useState<number>(() => {
    try {
      const audioAny = ChiptuneAudio as any;
      const live =
        audioAny.getSfxVolume?.() ??
        audioAny.getMasterVolume?.() ??
        audioAny.sfxVolume ??
        audioAny.masterVolume;
      if (typeof live === 'number' && Number.isFinite(live) && live >= 0 && live <= 1) {
        return live;
      }
      const raw = window.localStorage.getItem('tob_sfx_vol');
      if (raw !== null && raw !== '') {
        const v = Number(raw);
        if (Number.isFinite(v) && v >= 0 && v <= 1) return v;
      }
    } catch {}
    return 0.8;
  });
  const [build, setBuild] = useState<CharacterBuildConfig>(DEFAULT_BUILD);

  const [game, setGame] = useState<TobGameState>(() => createInitialTobState(undefined, DEFAULT_BUILD));

  // Unified dynamic BGM router: handles audio unlock, overlay unduck, and biome/landmark/depth transitions
  useEffect(() => {
    const startDesiredTrack = () => {
      if (bgmVol <= 0) return;
      try {
        if (!ChiptuneAudio.ctx) ChiptuneAudio.init();
        if (ChiptuneAudio.ctx?.state === 'suspended') {
          void ChiptuneAudio.ctx.resume().catch(() => {});
        }
        ChiptuneAudio.setOverlayDuck?.(false);

        let desired = 'caverns-of-tob';
        let play = () => ChiptuneAudio.playCavernsOfTob?.(1.4);

        if (phase === 'PLAYING' && game.viewMode !== 'overworld') {
          const tile = game.overworld[owIdxOf(game.owX, game.owY)];
          const biome = tile?.biome;
          const landmark = tile?.landmarkId;

          if (landmark === 'spindle_spire') {
            desired = 'caverns-of-tob-spindle';
            play = () => ChiptuneAudio.playCavernsOfTobSpindle?.(1.6);
          } else if (landmark === 'golgotha_pit') {
            desired = 'caverns-of-tob-abyss';
            play = () => ChiptuneAudio.playCavernsOfTobAbyss?.(1.6);
          } else if (landmark === 'rust_wells') {
            desired = 'caverns-of-tob-deep';
            play = () => ChiptuneAudio.playCavernsOfTobDeep?.(1.5);
          } else if (game.depth === 0 && biome === 'salt_canyons') {
            desired = 'caverns-of-tob-deep';
            play = () => ChiptuneAudio.playCavernsOfTobDeep?.(1.6);
          } else if (game.depth === 0 && biome === 'settlement') {
            desired = 'caverns-of-tob-oasis';
            play = () => ChiptuneAudio.playCavernsOfTobOasis?.(1.4);
          } else if (game.depth === 0 && (biome === 'kiln_ruins' || biome === 'glass_steppe')) {
            desired = 'caverns-of-tob-kiln';
            play = () => ChiptuneAudio.playCavernsOfTobKiln?.(1.5);
          } else if (game.depth === 0 && biome === 'bone_jungle') {
            desired = 'caverns-of-tob-jungle';
            play = () => ChiptuneAudio.playCavernsOfTobJungle?.(1.5);
          } else if (game.depth >= 3) {
            desired = 'caverns-of-tob-abyss';
            play = () => ChiptuneAudio.playCavernsOfTobAbyss?.(1.6);
          } else if (game.depth >= 1) {
            desired = 'caverns-of-tob-deep';
            play = () => ChiptuneAudio.playCavernsOfTobDeep?.(1.6);
          }
        }

        if (ChiptuneAudio.currentTrack === desired) return;
        play();
      } catch {}
    };

    startDesiredTrack();

    const unlockOnInteract = () => {
      startDesiredTrack();
    };
    window.addEventListener('pointerdown', unlockOnInteract, { once: true });
    window.addEventListener('keydown', unlockOnInteract, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnInteract);
      window.removeEventListener('keydown', unlockOnInteract);
    };
  }, [phase, bgmVol, game.viewMode, game.depth, game.owX, game.owY, game.overworld]);
  const [lookCursor, setLookCursor] = useState<{ x: number; y: number } | null>(null);
  /** A power or a skill being aimed: their ids never overlap (tobSkills). */
  const [targetingAbility, setTargetingAbility] = useState<MutationId | SkillId | null>(null);
  /** Which nine of the powers and skills the bar shows (Backslash turns it). */
  const [barPage, setBarPage] = useState(0);
  const [targetingMissile, setTargetingMissile] = useState(false);
  const [targetingGrenadeId, setTargetingGrenadeId] = useState<string | null>(null);
  const [targetingPour, setTargetingPour] = useState<LiquidKind | null>(null);
  // Phase 13.2: pour from a specific vessel, ranged splash/throw from a vessel, hazardous-drink confirm.
  const [pourVesselId, setPourVesselId] = useState<string | null>(null);
  const [targetingSplashId, setTargetingSplashId] = useState<string | null>(null);
  const [drinkConfirmId, setDrinkConfirmId] = useState<string | null>(null);
  const [abandonConfirmId, setAbandonConfirmId] = useState<string | null>(null);
  const [vowConfirm, setVowConfirm] = useState<VowId | null>(null);
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  // Phase 24A: bind the engine to this map once per render, then frame it. The camera follows the pilgrim,
  // and a Look or aiming cursor that leaves the view takes the camera with it.
  const mapDims = bindStateMap(game);
  const camFocusX = game.player.x;
  const camFocusY = game.player.y;
  const camLookX = lookCursor?.x ?? -1;
  const camLookY = lookCursor?.y ?? -1;
  const camera = React.useMemo(() => {
    const onPlayer = getCamera(camFocusX, camFocusY, mapDims.w, mapDims.h, VIEW_COLS, VIEW_ROWS, TILE_W, TILE_H);
    if (camLookX < 0 || isTileInView(onPlayer, camLookX, camLookY)) return onPlayer;
    return getCamera(camLookX, camLookY, mapDims.w, mapDims.h, VIEW_COLS, VIEW_ROWS, TILE_W, TILE_H);
  }, [camFocusX, camFocusY, camLookX, camLookY, mapDims.w, mapDims.h]);
  // One panel at a time: opening any panel replaces whichever was open, so panels can never stack
  // (they share a z-layer, so a second open panel would otherwise land behind the first).
  const [activePanel, setActivePanel] = useState<TobPanelId | null>(null);
  const panelSetters = React.useMemo(() => {
    const make = (id: TobPanelId) => (v: boolean | ((open: boolean) => boolean)) =>
      setActivePanel((cur) => {
        const wasOpen = cur === id;
        const open = typeof v === 'function' ? v(wasOpen) : v;
        if (open) return id;
        return wasOpen ? null : cur;
      });
    return {
      inventory: make('inventory'),
      factions: make('factions'),
      journal: make('journal'),
      skills: make('skills'),
      campfire: make('campfire'),
      nook: make('nook'),
      band: make('band'),
      afflictions: make('afflictions'),
      log: make('log'),
    };
  }, []);
  const showInventory = activePanel === 'inventory';
  const showFactions = activePanel === 'factions';
  const showJournal = activePanel === 'journal';
  const showSkills = activePanel === 'skills';
  useEffect(() => {
    if (!showSkills) setVowConfirm(null);
  }, [showSkills]);
  const showCampfire = activePanel === 'campfire';
  const showNook = activePanel === 'nook';
  const showBand = activePanel === 'band';
  const showAfflictions = activePanel === 'afflictions';
  const showLog = activePanel === 'log';
  const setShowInventory = panelSetters.inventory;
  const setShowFactions = panelSetters.factions;
  const setShowJournal = panelSetters.journal;
  const setShowSkills = panelSetters.skills;
  const setShowCampfire = panelSetters.campfire;
  const setShowNook = panelSetters.nook;
  const setShowBand = panelSetters.band;
  const setShowAfflictions = panelSetters.afflictions;
  const setShowLog = panelSetters.log;
  /** The effect whose row the Afflictions tab opens at (the chip that was clicked). */
  const [effectFocus, setEffectFocus] = useState<string | null>(null);
  const openEffects = (key: string | null) => {
    openCharTab('afflictions');
    setEffectFocus(key);
  };
  const [ccStep, setCcStep] = useState<'mode' | 'genotype' | 'calling' | 'attributes' | 'mutations' | 'location' | 'summary'>('mode');
  const [ccCursorByStep, setCcCursorByStep] = useState<Partial<Record<string, number>>>({});
  const ccKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const invKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const bandKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const pylonKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const tradeKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const talkKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const boxKeyRef = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const [tradeOffer, setTradeOffer] = useState(EMPTY_TRADE_OFFER);
  const [invPane, setInvPane] = useState<'equip' | 'pack'>('equip');
  const [invTab, setInvTab] = useState<'gear' | 'tinker'>('gear');
  const [journalView, setJournalView] = useState<'quests' | 'chronicle'>('quests');
  const charTabStripRef = useRef<HTMLDivElement | null>(null);
  const logModalRef = useRef<HTMLDivElement | null>(null);
  const charTab: CharTab | null =
    activePanel === 'inventory'
      ? invTab === 'tinker'
        ? 'tinkering'
        : 'equipment'
      : activePanel === 'journal'
        ? journalView === 'chronicle'
          ? 'journal'
          : 'quests'
        : activePanel === 'skills'
          ? 'skills'
          : activePanel === 'factions'
            ? 'reputation'
            : activePanel === 'log' || activePanel === 'afflictions'
              ? activePanel
              : null;
  /** Opens a tab of the character window (null closes it). Setters only, so it is safe in stale closures. */
  const openCharTab = (tab: CharTab | null) => {
    if (tab === 'equipment') setInvTab('gear');
    else if (tab === 'tinkering') setInvTab('tinker');
    else if (tab === 'quests') setJournalView('quests');
    else if (tab === 'journal') setJournalView('chronicle');
    setInvSwapPartId(null);
    setAbandonConfirmId(null);
    setEffectFocus(null);
    setActivePanel(tab ? CHAR_TABS.find((t) => t.id === tab)!.panel : null);
  };
  /** Opens `tab`, or closes the window if `tab` is what is showing (the I/K/J/F toggles). */
  const toggleCharTab = (tab: CharTab, alsoClosesOn: CharTab[] = []) =>
    openCharTab(charTab === tab || (charTab !== null && alsoClosesOn.includes(charTab)) ? null : tab);
  const cycleCharTab = (step: number) => {
    if (!charTab) return;
    const i = CHAR_TABS.findIndex((t) => t.id === charTab);
    openCharTab(CHAR_TABS[(i + step + CHAR_TABS.length) % CHAR_TABS.length].id);
  };
  const [invEquipIdx, setInvEquipIdx] = useState(0);
  const [invPackIdx, setInvPackRow] = useState(0);
  // A fitted mod renames its weapon and re-sorts the pack: the cursor stays with the weapon until it is moved.
  const [invFollowId, setInvFollowId] = useState<string | null>(null);
  const setInvPackIdx = (next: React.SetStateAction<number>) => {
    setInvFollowId(null);
    setInvPackRow(next);
  };
  const [invTinkerIdx, setInvTinkerIdx] = useState(0);
  const [invSwapPartId, setInvSwapPartId] = useState<string | null>(null);
  const [invSwapIdx, setInvSwapIdx] = useState(0);
  // Phase 23: collapsed pack sections, and the centred item popup (actions, a mod list, or a full look).
  const [packCollapsed, setPackCollapsed] = useState<PackSectionId[]>([]);
  const [invPopup, setInvPopup] = useState<{ itemId: string; partId?: string } | null>(null);
  const [invPopupIdx, setInvPopupIdx] = useState(0);
  const [invPopupMode, setInvPopupMode] = useState<'actions' | 'mods' | 'look' | 'note'>('actions');
  const [invNoteDraft, setInvNoteDraft] = useState('');

  // Character creation: keyboard driven list navigation (handler is rebuilt each render).
  useEffect(() => {
    if (phase !== 'CHARGEN') return;
    const onKey = (e: KeyboardEvent) => {
      if (ccKeyRef.current?.(e)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'CHARGEN') return;
    document.querySelector('[data-cc-cursor="1"]')?.scrollIntoView({ block: 'nearest' });
  }, [phase, ccStep, ccCursorByStep]);

  useEffect(() => {
    if (!showInventory) {
      setInvSwapPartId(null);
      setInvPopup(null);
    }
  }, [showInventory]);

  // A staged barter offer never outlives its conversation.
  useEffect(() => {
    setTradeOffer(EMPTY_TRADE_OFFER);
  }, [game.activeTradeNpcId]);

  // Phase 24B: clear transient targeting, Look cursor, and stale walk paths on any zone change.
  useEffect(() => {
    setLookCursor(null);
    setWalkPath([]);
    setTargetingAbility(null);
    setTargetingMissile(false);
    setTargetingGrenadeId(null);
    setTargetingPour(null);
    setPourVesselId(null);
    setTargetingSplashId(null);
    setTargetingVerb(null);
    setAutoExploring(false);
    setAutoAttacking(false);
  }, [game.owX, game.owY, game.subX, game.subY, game.depth, game.viewMode]);

  useEffect(() => {
    if (!showInventory) return;
    document.querySelectorAll('[data-inv-cursor="1"]').forEach((el) => el.scrollIntoView({ block: 'nearest' }));
  }, [showInventory, invPane, invTab, invEquipIdx, invPackIdx, invTinkerIdx, invSwapPartId, invSwapIdx, invPopup, invPopupIdx, invPopupMode]);
  const [autoExploring, setAutoExploring] = useState(false);
  const [walkPath, setWalkPath] = useState<GridPoint[]>([]);
  const [owTravel, setOwTravel] = useState<GridPoint | null>(null);
  const [showDestinations, setShowDestinations] = useState(false);
  const [showRemap, setShowRemap] = useState(false);
  const [bindingAction, setBindingAction] = useState<string | null>(null);
  const [keymap, setKeymap] = useState<TobKeymap>(() => {
    try {
      return parseKeymap(window.localStorage.getItem(TOB_KEYMAP_KEY));
    } catch {
      return {};
    }
  });
  // Phase 16: map animation. Off by default only for players whose system asks for reduced motion.
  const [motionOn, setMotionOn] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(TOB_MOTION_KEY);
      if (saved) return saved === 'on';
      return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return true;
    }
  });
  const toggleMotion = () => {
    const next = !motionOn;
    setMotionOn(next);
    try {
      window.localStorage.setItem(TOB_MOTION_KEY, next ? 'on' : 'off');
    } catch {}
  };
  const [terminalCrt, setTerminalCrt] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(TOB_CRT_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const toggleTerminalCrt = () => {
    const next = !terminalCrt;
    setTerminalCrt(next);
    try {
      window.localStorage.setItem(TOB_CRT_KEY, next ? 'on' : 'off');
    } catch {}
  };
  const saveKeymap = useCallback((next: TobKeymap) => {
    setKeymap(next);
    try {
      window.localStorage.setItem(TOB_KEYMAP_KEY, JSON.stringify(next));
    } catch {}
  }, []);
  /** Keycap for an action, after remapping. */
  const kc = (action: string) => keyForAction(keymap, action).toUpperCase();
  const [autoAttacking, setAutoAttacking] = useState(false);
  const [altOverlay, setAltOverlay] = useState(false);
  const [targetingVerb, setTargetingVerb] = useState<'charge' | 'juke' | 'disarm' | 'dig' | 'lift' | 'spray' | null>(null);
  const [sprayItemId, setSprayItemId] = useState<string | null>(null);
  // Phase 22: held-key cadence. Repeats wait for HELD_KEY_STEP_MS and for the last step to reach the screen.
  const heldKeyAtRef = useRef(0);
  const heldKeyBusyRef = useRef(false);
  const autoAttackMetaRef = useRef<{ hp: number; hostiles: number }>({ hp: 999, hostiles: 0 });
  const [cookIngA, setCookIngA] = useState<CookingIngredientChoice>('water');
  const [cookIngB, setCookIngB] = useState<CookingIngredientChoice>('brine_salt');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // Phase 13.4: the overworld terrain layer is painted once per reveal/resize; hovers only redraw markers on top.
  const overworldLayerRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const [viewportTick, setViewportTick] = useState(0);
  useEffect(() => {
    let raf = 0;
    // Wait a frame: the app shell applies its stage scale in response to the same resize event.
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setViewportTick((v) => v + 1));
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  const startRunWithBuild = useCallback((cfg: CharacterBuildConfig) => {
    // The Fugitive origin is offered only once it is unlocked (tobUnlocks); the engine does not ask.
    const initial = createInitialTobState(undefined, { ...cfg, fugitive: Boolean(cfg.fugitive) && readTobUnlocks().fugitiveUnlocked });
    setGame(initial);
    setLookCursor(null);
    setTargetingAbility(null);
    setShowInventory(false);
    setShowFactions(false);
    setAutoExploring(false);
    clearTobSave();
    if (cfg.playMode === 'roleplay') {
      saveTobCheckpoint(initial);
    } else {
      clearTobCheckpoint();
    }
    setShowPauseMenu(false);
    try {
      setShowFirstTips(window.localStorage.getItem(TOB_TIPS_SEEN_KEY) !== '1');
    } catch {}
    setPhase('PLAYING');
    try {
      playSound('ritual_begin');
    } catch {}
  }, []);

  const [cloudHandle, setCloudHandle] = useState<string>(() => getStoredCloudHandle());
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [cloudBusy, setCloudBusy] = useState<boolean>(false);
  const cloudEnabled = isCloudSyncAvailable();

  // Auto-pull newer cloud save on Title Screen when a handle is stored. Never by what is being typed: half a handle
  // may be somebody else's whole one, and a newer save found under it would replace the one kept here.
  useEffect(() => {
    if (phase !== 'TITLE' || !cloudEnabled) return;
    const handle = getStoredCloudHandle().trim();
    if (handle.length < 2) return;
    let cancelled = false;
    void (async () => {
      const localTs = saveMeta?.savedAt ?? 0;
      const res = await syncTobSaveFromCloudIfNewer(handle, localTs);
      if (cancelled) return;
      if (res.updated && res.meta) {
        setSaveMeta(res.meta);
        setCloudStatus(res.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [phase, cloudEnabled]);

  // Keep latest run state in a ref so exit/close listeners never re-bind per turn
  const cloudExitRef = useRef({ phase, game, cloudHandle });
  cloudExitRef.current = { phase, game, cloudHandle };

  // Auto-push to Supabase only on window/tab close or backgrounding
  useEffect(() => {
    if (!cloudEnabled) return;
    const flushCloudSave = () => {
      const { phase: p, game: g, cloudHandle: h } = cloudExitRef.current;
      if (p !== 'PLAYING' || g.gameOver || h.trim().length < 2) return;
      syncTobSaveOnExit(h, g);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushCloudSave();
    };
    window.addEventListener('pagehide', flushCloudSave);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      flushCloudSave();
      window.removeEventListener('pagehide', flushCloudSave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [cloudEnabled]);

  const continueSavedRun = useCallback(async () => {
    const loaded = await loadTobGameAsync();
    if (!loaded) return;
    setGame(loaded);
    setLookCursor(null);
    setTargetingAbility(null);
    setTargetingMissile(false);
    setShowInventory(false);
    setShowFactions(false);
    setShowPauseMenu(false);
    setAutoExploring(false);
    setPhase('PLAYING');
  }, []);

  const handleCloudPush = useCallback(async () => {
    if (!cloudEnabled || cloudBusy) return;
    setCloudBusy(true);
    setCloudStatus('Syncing to cloud...');
    setStoredCloudHandle(cloudHandle);
    const res = await syncTobSaveToCloud(cloudHandle, game);
    setCloudStatus(res.message);
    setCloudBusy(false);
  }, [cloudEnabled, cloudBusy, cloudHandle, game]);

  const handleCloudPull = useCallback(async () => {
    if (!cloudEnabled || cloudBusy) return;
    setCloudBusy(true);
    setCloudStatus('Pulling from cloud...');
    setStoredCloudHandle(cloudHandle);
    const res = await loadTobSaveFromCloud(cloudHandle);
    setCloudStatus(res.message);
    setCloudBusy(false);
    if (res.ok && res.state) {
      setGame(res.state);
      if (res.meta) setSaveMeta(res.meta);
      setLookCursor(null);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowPauseMenu(false);
      setAutoExploring(false);
      setPhase('PLAYING');
    }
  }, [cloudEnabled, cloudBusy, cloudHandle]);

  const updateBgmVol = useCallback((val: number) => {
    const v = Math.max(0, Math.min(1, val));
    setBgmVol(v);
    try {
      window.localStorage.setItem('tob_bgm_vol', String(v));
      const audioAny = ChiptuneAudio as any;
      audioAny.setMusicVolume?.(v);
      audioAny.setBgmVolume?.(v);
      audioAny.setVolume?.(v);
      document.querySelectorAll('audio').forEach((el) => {
        (el as HTMLAudioElement).volume = v;
      });
    } catch {}
  }, []);

  const updateSfxVol = useCallback((val: number) => {
    const v = Math.max(0, Math.min(1, val));
    setSfxVol(v);
    try {
      window.localStorage.setItem('tob_sfx_vol', String(v));
      const audioAny = ChiptuneAudio as any;
      audioAny.setSfxVolume?.(v);
      audioAny.setMasterVolume?.(v);
    } catch {}
  }, []);


  // Rising from the Pylon once, on any seed, opens the Fugitive origin for good.
  useEffect(() => {
    if (phase === 'PLAYING' && game.pylonEnding === 'ascend') unlockFugitive();
  }, [phase, game.pylonEnding]);

  // Auto-save active run; checkpoint settlements in Roleplay mode
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    if (game.gameOver) {
      clearTobSave();
      if (game.playMode !== 'roleplay') {
        clearTobCheckpoint();
      }
      setSaveMeta(null);
    } else {
      saveTobGame(
        game,
        game.playMode === 'roleplay' &&
          game.viewMode === 'local' &&
          game.depth === 0 &&
          game.overworld[owIdxOf(game.owX, game.owY)]?.biome === 'settlement'
      );
    }
  }, [phase, game]);

  const applyUpdate = useCallback((updater: (prev: TobGameState) => TobGameState) => {
    setGame((prev) => {
      const next = noteBurdenChange(prev, updater(prev));
      if (next !== prev && next.pendingAudio.length > 0) {
        playTobAudioCues(next.pendingAudio);
      }
      return next;
    });
  }, []);

  // Click-to-walk A* stepper (aborts immediately if hostile enters FOV)
  useEffect(() => {
    if (phase !== 'PLAYING' || walkPath.length === 0) return;
    if (game.gameOver || game.viewMode !== 'local' || hasVisibleHostile(game)) {
      setWalkPath([]);
      return;
    }
    const timer = window.setTimeout(() => {
      const [nextStep, ...rest] = walkPath;
      const dx = nextStep.x - game.player.x;
      const dy = nextStep.y - game.player.y;
      if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && (dx !== 0 || dy !== 0)) {
        const i = idxOf(nextStep.x, nextStep.y);
        if (game.tiles[i].kind === 'door') {
          // The first bump only opens it; take the same step again unless it refused to budge.
          applyUpdate((prev) => {
            const next = performMoveOrAttack(prev, dx, dy);
            if (next.tiles[i].kind === 'door') setWalkPath([]);
            return next;
          });
          return;
        }
        applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
        setWalkPath(rest);
      } else {
        setWalkPath([]);
      }
    }, 70);
    return () => window.clearTimeout(timer);
  }, [phase, walkPath, game, applyUpdate]);

  // Overworld travel: one step at a time until arrival, an encounter, or the last dram.
  useEffect(() => {
    if (phase !== 'PLAYING' || !owTravel) return;
    if (game.viewMode !== 'overworld') {
      setOwTravel(null);
      return;
    }
    // A sighting holds the journey until the pilgrim looks into it or passes by.
    if (game.roadOffer) return;
    const next = getOverworldTravelPath(game, owTravel.x, owTravel.y)[0];
    if (!next || game.gameOver || game.player.waterDrams <= 0) {
      setOwTravel(null);
      return;
    }
    const timer = window.setTimeout(
      () => applyUpdate((prev) => performOverworldMove(prev, next.x - prev.owX, next.y - prev.owY)),
      160
    );
    return () => window.clearTimeout(timer);
  }, [phase, owTravel, game, applyUpdate]);

  /** Sets off for a known place; something right beside the pilgrim is simply bumped. */
  const travelTo = useCallback(
    (x: number, y: number) => {
      setAutoExploring(false);
      if (game.viewMode === 'overworld') {
        const step = getOverworldTravelPath(game, x, y)[0];
        if (!step) return;
        applyUpdate((prev) => performOverworldMove(prev, step.x - prev.owX, step.y - prev.owY));
        setOwTravel({ x, y });
        return;
      }
      const dx = x - game.player.x;
      const dy = y - game.player.y;
      if (dx === 0 && dy === 0) return;
      const path = hasVisibleHostile(game) ? [] : getTravelPath(game, x, y);
      if (Math.max(Math.abs(dx), Math.abs(dy)) === 1) applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
      else if (path.length > 0) setWalkPath(path);
      else applyUpdate(performReportTravelBlocked);
    },
    [game, applyUpdate]
  );

  /** > and <: use the stairs underfoot, otherwise walk to a known flight. The surface is left from anywhere. */
  const takeStairs = useCallback(
    (dir: 'up' | 'down') => {
      const kind = dir === 'down' ? 'stairs_down' : 'stairs_up';
      const leaving = dir === 'up' && game.depth === 0;
      if (game.viewMode === 'local' && !leaving && !hasVisibleHostile(game)) {
        const at = game.tiles.findIndex((t, i) => t.kind === kind && game.explored[i] === 1);
        const x = at % mapDims.w;
        const y = Math.floor(at / mapDims.w);
        if (at >= 0 && (x !== game.player.x || y !== game.player.y) && getClickWalkPath(game, x, y).length > 0) {
          travelTo(x, y);
          return;
        }
      }
      applyUpdate((prev) => performStairs(prev, dir));
    },
    [game, applyUpdate, travelTo]
  );

  // Phase 22: the Message Log tab opens at the newest entry.
  useEffect(() => {
    if (showLog && logModalRef.current) logModalRef.current.scrollTop = logModalRef.current.scrollHeight;
  }, [showLog]);

  // Phase 22: keep the active character-window tab in view when the strip is narrower than its tabs.
  useEffect(() => {
    const el = charTabStripRef.current?.querySelector<HTMLElement>('[data-active="1"]');
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [charTab]);

  // Phase 22: releasing keys (or leaving the window) ends a held-key run, so the next tap is never throttled.
  useEffect(() => {
    const reset = () => {
      heldKeyAtRef.current = 0;
      heldKeyBusyRef.current = false;
    };
    window.addEventListener('keyup', reset);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('keyup', reset);
      window.removeEventListener('blur', reset);
    };
  }, []);

  // Phase 5.1: Hold Alt for hostility/loot overlay
  useEffect(() => {
    const onAltDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Alt') setAltOverlay(true);
    };
    const onAltUp = (ev: KeyboardEvent) => {
      if (ev.key === 'Alt') setAltOverlay(false);
    };
    const onBlur = () => setAltOverlay(false);
    window.addEventListener('keydown', onAltDown);
    window.addEventListener('keyup', onAltUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onAltDown);
      window.removeEventListener('keyup', onAltUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Phase 5.1: Ctrl+A continuous Auto-Attack stepper (aborts on damage, low HP, or new hostile)
  useEffect(() => {
    if (!autoAttacking || phase !== 'PLAYING' || game.gameOver || game.viewMode !== 'local') {
      if (autoAttacking) setAutoAttacking(false);
      return;
    }
    const visCount = getVisibleHostileCount(game);
    const lowHp = game.player.hp <= Math.ceil(game.player.maxHp * 0.25);
    const tookDamage = game.player.hp < autoAttackMetaRef.current.hp;
    const newHostile = visCount > autoAttackMetaRef.current.hostiles;
    if (visCount === 0 || lowHp || tookDamage || newHostile) {
      setAutoAttacking(false);
      return;
    }
    autoAttackMetaRef.current = { hp: game.player.hp, hostiles: visCount };
    const timer = window.setTimeout(() => {
      applyUpdate((prev) => performAttackNearest(prev));
    }, 95);
    return () => window.clearTimeout(timer);
  }, [autoAttacking, phase, game, applyUpdate]);

  const toggleAutoAttack = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    setAutoExploring(false);
    setWalkPath([]);
    setAutoAttacking((cur) => {
      if (!cur) {
        autoAttackMetaRef.current = {
          hp: game.player.hp,
          hostiles: getVisibleHostileCount(game),
        };
      }
      return !cur;
    });
  }, [game]);

  const triggerChargeVerb = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    if (isOverburdened(game.player)) {
      applyUpdate((prev) => performCharge(prev));
      return;
    }
    setAutoExploring(false);
    setAutoAttacking(false);
    setWalkPath([]);
    const locked = getLockedHostileTarget(game);
    if (locked) {
      const d = Math.max(Math.abs(locked.x - game.player.x), Math.abs(locked.y - game.player.y));
      if (d >= 2 && d <= 5) {
        setTargetingVerb(null);
        setLookCursor(null);
        applyUpdate((prev) => performCharge(prev, locked.x, locked.y));
        return;
      }
    }
    setTargetingAbility(null);
    setTargetingMissile(false);
    setTargetingGrenadeId(null);
    setTargetingPour(null);
    setTargetingSplashId(null);
    setTargetingVerb('charge');
    const candidate = locked ?? getAimCandidate(game);
    setLookCursor(candidate ? { x: candidate.x, y: candidate.y } : { x: game.player.x, y: game.player.y });
  }, [game, applyUpdate]);

  const triggerJukeVerb = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    if (isOverburdened(game.player)) {
      applyUpdate((prev) => performJuke(prev, 0, 0));
      return;
    }
    setAutoExploring(false);
    setAutoAttacking(false);
    setWalkPath([]);
    setTargetingAbility(null);
    setTargetingMissile(false);
    setTargetingGrenadeId(null);
    setTargetingPour(null);
    setTargetingSplashId(null);
    setLookCursor(null);
    setTargetingVerb((cur) => (cur === 'juke' ? null : 'juke'));
  }, [game, applyUpdate]);

  const triggerDisarmVerb = useCallback(() => {
    if (game.viewMode !== 'local' || game.gameOver) return;
    setAutoExploring(false);
    setAutoAttacking(false);
    setWalkPath([]);
    setTargetingVerb(null);
    setLookCursor(null);
    applyUpdate((prev) => performDisarm(prev));
  }, [game, applyUpdate]);

  const beginMissileTargeting = useCallback(() => {
    if (game.viewMode !== 'local') return;
    const mw = getPlayerMissileWeapon(game.player);
    if (!mw || getShotsLeft(game.player, mw) <= 0) return;
    setAutoExploring(false);
    setShowInventory(false);
    setShowFactions(false);
    setTargetingAbility(null);
    setTargetingGrenadeId(null);
    setTargetingMissile(true);
    const visibleEnemy = getAimCandidate(game, 'bolt');
    setLookCursor(
      visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
    );
  }, [game]);

  const beginGrenadeTargeting = useCallback(
    (itemId: string) => {
      if (game.viewMode !== 'local') return;
      // Quirk batch 8: a corpse is thrown through the same cursor, to one tile, as bait.
      const g = game.player.inventory.find((i) => i.id === itemId && (i.grenadeKind || i.corpse));
      if (!g) return;
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowJournal(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(itemId);
      const visibleEnemy = getAimCandidate(game, 'lob');
      setLookCursor(
        visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
      );
    },
    [game]
  );

  // Quirk batch 8: Spray-a-Brain is aimed like Lift and Dig: use it, then press a direction.
  const beginSprayTargeting = useCallback(
    (itemId: string) => {
      if (game.viewMode !== 'local') return;
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowJournal(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(null);
      setLookCursor(null);
      setSprayItemId(itemId);
      setTargetingVerb('spray');
    },
    [game]
  );

  const beginPourTargeting = useCallback(
    (liquid: LiquidKind, vesselId?: string) => {
      if (game.viewMode !== 'local') return;
      setAutoExploring(false);
      setShowCampfire(false);
      setShowInventory(false);
      setShowFactions(false);
      setShowJournal(false);
      setShowSkills(false);
      setShowNook(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(null);
      setTargetingSplashId(null);
      setTargetingPour(liquid);
      setPourVesselId(vesselId ?? null);
      setLookCursor({ x: game.player.x, y: game.player.y });
    },
    [game]
  );

  const beginSplashTargeting = useCallback(
    (vesselId: string) => {
      if (game.viewMode !== 'local') return;
      const v = game.player.inventory.find((i) => i.id === vesselId);
      if (!v || !isVesselItem(v) || getVesselDrams(v) <= 0) return;
      const range = VESSEL_DEFS[v.vesselKind].shatters ? PHIAL_THROW_RANGE : SPLASH_RANGE;
      setAutoExploring(false);
      setShowCampfire(false);
      setShowInventory(false);
      setTargetingAbility(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(null);
      setTargetingPour(null);
      setTargetingSplashId(vesselId);
      const foe = game.enemies.find(
        (e) =>
          !e.isFollower &&
          isHostileToPlayer(game, e) &&
          game.visible[idxOf(e.x, e.y)] === 1 &&
          Math.hypot(e.x - game.player.x, e.y - game.player.y) <= range + 0.5
      );
      setLookCursor(foe ? { x: foe.x, y: foe.y } : { x: game.player.x, y: game.player.y });
    },
    [game]
  );

  const beginTargeting = useCallback(
    (abId: MutationId) => {
      if (game.viewMode !== 'local') return;
      const ab = game.player.abilities.find((a) => a.id === abId);
      if (!ab || ab.cooldownLeft > 0 || (ab.maxCharges > 0 && ab.charges <= 0)) return;
      if (MUTATION_DEFS[abId].targetKind === 'self') {
        setAutoExploring(false);
        setShowInventory(false);
        setShowFactions(false);
        applyUpdate((prev) => performUseAbility(prev, abId, prev.player.x, prev.player.y));
        return;
      }
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setTargetingAbility(abId);
      if (MUTATION_DEFS[abId].targetKind === 'enemy') {
        const visibleEnemy = getAimCandidate(game, abId === 'light_manipulation' ? 'beam' : undefined);
        setLookCursor(
          visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
        );
      } else {
        setLookCursor({ x: game.player.x, y: game.player.y });
      }
    },
    [game, applyUpdate]
  );

  /** Uses a skill action: at once when there is only one thing it could mean, else with an aiming cursor. */
  const beginSkill = useCallback(
    (id: SkillId) => {
      if (game.viewMode !== 'local' || game.gameOver) return;
      const act = SKILL_DEFS[id].active;
      if (!act) return;
      setAutoExploring(false);
      setAutoAttacking(false);
      setWalkPath([]);
      setTargetingVerb(null);
      setTargetingMissile(false);
      setTargetingGrenadeId(null);
      setTargetingPour(null);
      setTargetingSplashId(null);
      setTargetingAbility(null);
      setLookCursor(null);
      const marks = getSkillTargets(game, id);
      const aimed = act.target === 'tile' || (marks.length > 1 && !marks.some((e) => e.id === game.lockedTargetId));
      if (getSkillRefusal(game, id) || !aimed) {
        applyUpdate((prev) => performUseSkill(prev, id));
        return;
      }
      setTargetingAbility(id);
      setLookCursor(marks[0] ? { x: marks[0].x, y: marks[0].y } : { x: game.player.x, y: game.player.y });
    },
    [game, applyUpdate]
  );

  // Scroll message log internally (never scrollIntoView so outer 1280x720 stage stays locked)
  const lastLogId = game.logs.length > 0 ? game.logs[game.logs.length - 1].id : 0;
  useEffect(() => {
    const el = logContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    const raf = requestAnimationFrame(() => {
      if (logContainerRef.current) {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [lastLogId, game.logs.length, phase, game.viewMode]);

  // Auto-explore interval loop
  useEffect(() => {
    if (phase !== 'PLAYING' || !autoExploring || game.viewMode !== 'local') return;
    if (game.gameOver || hasVisibleHostile(game) || getOpenContainer(game) || talkKeyRef.current) {
      setAutoExploring(false);
      applyUpdate(performReportAutoExploreStop);
      return;
    }
    const timer = window.setTimeout(() => {
      const step = getAutoExploreStep(game);
      if (!step) {
        setAutoExploring(false);
        applyUpdate(performReportAutoExploreStop);
        return;
      }
      applyUpdate((prev) => {
        const { state: next, stuck } = performAutoExploreStep(prev);
        if (!stuck) return next;
        setAutoExploring(false);
        return performReportAutoExploreStop(next);
      });
    }, 65);
    return () => window.clearTimeout(timer);
  }, [phase, autoExploring, game, applyUpdate]);

  // Keyboard bindings
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const onKeyDown = (raw: KeyboardEvent) => {
      if (raw.metaKey || raw.altKey) return;
      // Typing in a text box (cloud sync handle, character name, search) never drives the game.
      const typingIn = raw.target as HTMLElement | null;
      if (typingIn && (typingIn.tagName === 'INPUT' || typingIn.tagName === 'TEXTAREA' || typingIn.isContentEditable)) {
        if (raw.key === 'Escape' || raw.key === 'Enter') typingIn.blur();
        return;
      }
      // A button keeps focus after a click (the Auto-Explore pill, a Mend button, a closed window's last
      // button). Space and Enter would then press it as well as drive the game: auto-explore toggled back
      // on, or a key seemed to be eaten. The game reads its own keys, so let the button go.
      if (typingIn && typingIn !== document.body && typingIn.tagName !== 'SELECT' && raw.key !== 'Tab') {
        if (raw.key === ' ' || raw.key === 'Enter') raw.preventDefault();
        typingIn.blur();
      }
      // A held key steps on a steady beat; taps always go straight through.
      if (raw.repeat) {
        const now = performance.now();
        if (heldKeyBusyRef.current || now - heldKeyAtRef.current < HELD_KEY_STEP_MS) {
          raw.preventDefault();
          return;
        }
        // Advance by whole slots so the average lands on the step even though repeats arrive every ~33ms,
        // but never bank more than a fraction of a slot after a stall (no burst of catch-up steps).
        heldKeyAtRef.current = Math.max(heldKeyAtRef.current + HELD_KEY_STEP_MS, now - HELD_KEY_STEP_MS / 4);
        heldKeyBusyRef.current = true;
        requestAnimationFrame(() => {
          heldKeyBusyRef.current = false;
        });
      } else {
        heldKeyAtRef.current = performance.now();
      }
      if (showRemap) {
        raw.preventDefault();
        if (bindingAction) {
          if (raw.key === 'Escape') setBindingAction(null);
          else if (isAssignableKey(raw.key)) {
            saveKeymap(bindKey(keymap, bindingAction, raw.key));
            setBindingAction(null);
          }
        } else if (raw.key === 'Escape') setShowRemap(false);
        return;
      }
      if (showDestinations) {
        raw.preventDefault();
        if (raw.key === 'Escape' || raw.key === 'Backspace') setShowDestinations(false);
        const pick = /^[1-9]$/.test(raw.key) ? getTravelTargets(game)[Number(raw.key) - 1] : undefined;
        if (pick) {
          setShowDestinations(false);
          travelTo(pick.x, pick.y);
        }
        return;
      }
      // Remapped keys are read as the default key they stand in for. The pack and the trade window have
      // letter commands of their own, so they always see the real key.
      // Phase 24B: held-key repeats stop at the map border; crossing into a neighboring zone requires a fresh tap.
      const canPlayerBurrowInto = (prev: TobGameState, bdx: number, bdy: number) => {
        if (prev.viewMode !== 'local') return false;
        const canDig =
          hasDiggingClaws(prev.player) ||
          prev.player.bodyParts.some((bp) => !bp.severed && bp.equipped?.isPickaxe);
        if (!canDig) return false;
        const d = getMapDims(prev);
        const nx = prev.player.x + bdx;
        const ny = prev.player.y + bdy;
        if (nx < 0 || nx >= d.w || ny < 0 || ny >= d.h) return false;
        if (prev.enemies.some((en) => en.hp > 0 && en.x === nx && en.y === ny)) return false;
        return canBurrowWall(prev.tiles[ny * d.w + nx], nx, ny, d.w, d.h);
      };
      const stepLocal = (sdx: number, sdy: number, forceAtk = false) => {
        applyUpdate((prev) => {
          if (raw.repeat) {
            const d = getMapDims(prev);
            const tnx = prev.player.x + sdx;
            const tny = prev.player.y + sdy;
            if (tnx < 0 || tnx >= d.w || tny < 0 || tny >= d.h) return prev;
          }
          if (forceAtk && canPlayerBurrowInto(prev, sdx, sdy)) {
            return performBurrowStep(prev, sdx, sdy);
          }
          return performMoveOrAttack(prev, sdx, sdy, forceAtk);
        });
      };
      const remap =
        showInventory || game.activeTradeNpcId || talkKeyRef.current || boxKeyRef.current ? null : translateKey(keymap, raw.key, raw.shiftKey);
      const e = {
        key: remap?.key ?? raw.key,
        code: remap?.code ?? raw.code,
        location: raw.location,
        shiftKey: raw.shiftKey,
        ctrlKey: raw.ctrlKey,
        altKey: raw.altKey,
        metaKey: raw.metaKey,
        preventDefault: () => raw.preventDefault(),
      } as KeyboardEvent;
      setWalkPath((path) => (path.length > 0 ? [] : path));
      // Any key breaks a journey, except Space to pass by what is holding it up.
      if (!(e.key === ' ' && game.roadOffer)) setOwTravel(null);
      if (showFirstTips) {
        e.preventDefault();
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') dismissFirstTips();
        else if (e.key === '?') {
          dismissFirstTips();
          setShowControlsGuide(true);
        }
        return;
      }
      // Phase 22: [ and ] page through the character window, read from the physical key so nothing remaps them.
      if (charTab && !game.gameOver && !raw.ctrlKey && !invPopup && !invSwapPartId && (raw.key === '[' || raw.key === ']')) {
        raw.preventDefault();
        cycleCharTab(raw.key === ']' ? 1 : -1);
        return;
      }
      // The pack keeps its own letters, but K and J (unused there) still jump to their tabs.
      if (showInventory && !game.gameOver && !invSwapPartId && !invPopup && !raw.ctrlKey && /^[kKjJ]$/.test(raw.key)) {
        raw.preventDefault();
        openCharTab(/^[kK]$/.test(raw.key) ? 'skills' : 'quests');
        return;
      }
      if (showInventory && !game.gameOver && invKeyRef.current) {
        if (invKeyRef.current(e)) e.preventDefault();
        return;
      }
      // Phase 23: the dialogue card and the container window own every key while they are open.
      if (!game.gameOver && !game.activeTradeNpcId && game.activeTalkNpcId && talkKeyRef.current) {
        if (talkKeyRef.current(e)) e.preventDefault();
        return;
      }
      if (!game.gameOver && game.openContainer && boxKeyRef.current) {
        if (boxKeyRef.current(e)) e.preventDefault();
        return;
      }
      if (e.ctrlKey) {
        const k = e.key.toLowerCase();
        const isAllowedCtrl =
          k === 'a' ||
          /^Numpad[1-9]$/.test(e.code) ||
          ['w', 's', 'd', 'q', 'e', 'z', 'c', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', '1', '2', '3', '4', '6', '7', '8', '9'].includes(k);
        if (!isAllowedCtrl) return;
      }
      if (autoExploring) setAutoExploring(false);

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showControlsGuide) {
          setShowControlsGuide(false);
        } else if (showPauseMenu) {
          setShowPauseMenu(false);
        } else if (game.activeTradeNpcId) {
          setGame(performLeaveTrade);
        } else if (showInventory) {
          setShowInventory(false);
        } else if (showFactions) {
          setShowFactions(false);
        } else if (showJournal) {
          setShowJournal(false);
        } else if (showSkills) {
          setShowSkills(false);
        } else if (showAfflictions) {
          setShowAfflictions(false);
        } else if (showLog) {
          setShowLog(false);
        } else if (showCampfire) {
          setShowCampfire(false);
        } else if (showNook) {
          setShowNook(false);
        } else if (showBand) {
          setShowBand(false);
        } else if (targetingMissile) {
          setTargetingMissile(false);
          setLookCursor(null);
        } else if (targetingAbility) {
          setTargetingAbility(null);
          setLookCursor(null);
        } else if (targetingGrenadeId) {
          setTargetingGrenadeId(null);
          setLookCursor(null);
        } else if (autoAttacking) {
          setAutoAttacking(false);
        } else if (targetingVerb) {
          setTargetingVerb(null);
          setLookCursor(null);
        } else if (targetingSplashId) {
          setTargetingSplashId(null);
          setLookCursor(null);
        } else if (targetingPour) {
          setTargetingPour(null);
          setTargetingSplashId(null);
          setLookCursor(null);
        } else if (lookCursor) {
          setLookCursor(null);
        } else {
          setShowPauseMenu(true);
        }
        return;
      }

      if (game.gameOver) {
        if (e.key === 'r' || e.key === 'R' || e.key === 'Enter') {
          e.preventDefault();
          setPhase('CHARGEN');
        }
        return;
      }

      if (game.activeTradeNpcId) {
        if (tradeKeyRef.current?.(e)) e.preventDefault();
        return;
      }

      if (showBand) {
        if (bandKeyRef.current?.(e)) e.preventDefault();
        return;
      }

      if (e.key === '?' && !e.ctrlKey) {
        e.preventDefault();
        setShowControlsGuide((v) => !v);
        return;
      }

      if (game.pylonPromptOpen) {
        e.preventDefault();
        pylonKeyRef.current?.(e);
        return;
      }

      if (game.verdictPromptOpen) {
        e.preventDefault();
        if (e.key === 'Escape') applyUpdate((prev) => performDismissVerdictPrompt(prev));
        const v = getVerdictChoices(game)[Number(e.key) - 1];
        if (v && !getVerdictRefusal(game, v)) applyUpdate((prev) => performResolveVerdict(prev, v));
        return;
      }

      if (showControlsGuide) return;

      if (game.viewMode === 'local' && !showPauseMenu && !showInventory && !showFactions && !showJournal && !showSkills && !showAfflictions && !showLog && !showCampfire && !showNook) {
        if (game.domination && !e.ctrlKey && !e.altKey && (e.key === 'r' || e.key === 'R')) {
          e.preventDefault();
          setTargetingAbility(null);
          setTargetingMissile(false);
          setLookCursor(null);
          applyUpdate((prev) => performReleaseDomination(prev));
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          applyUpdate((prev) => performCycleTargetLock(prev));
          return;
        }
        if (e.ctrlKey && !e.altKey && (e.key === 'a' || e.key === 'A')) {
          e.preventDefault();
          toggleAutoAttack();
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'A' || e.key === 'a')) {
          e.preventDefault();
          setAutoExploring(false);
          setAutoAttacking(false);
          setWalkPath([]);
          applyUpdate((prev) => performAttackNearest(prev));
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'C' || e.key === 'c')) {
          e.preventDefault();
          triggerChargeVerb();
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'J' || e.key === 'j')) {
          e.preventDefault();
          triggerJukeVerb();
          return;
        }
        if (e.shiftKey && !e.ctrlKey && !e.altKey && (e.key === 'D' || e.key === 'd')) {
          e.preventDefault();
          triggerDisarmVerb();
          return;
        }
      }

      // The character window: each key opens its own tab, and closes the window from that tab.
      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setTargetingAbility(null);
        setLookCursor(null);
        toggleCharTab('equipment', ['tinkering']);
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleCharTab('reputation');
        return;
      }

      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        toggleCharTab('quests', ['journal']);
        return;
      }

      if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        toggleCharTab('skills');
        return;
      }

      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setShowInventory(false);
        setShowFactions(false);
        setShowJournal(false);
        setShowSkills(false);
        setShowNook(false);
        setShowCampfire((v) => !v);
        return;
      }

      if ((e.key === 'n' || e.key === 'N') && (showNook || isAdjacentToBecomingNook(game))) {
        e.preventDefault();
        setShowInventory(false);
        setShowFactions(false);
        setShowJournal(false);
        setShowSkills(false);
        setShowCampfire(false);
        setShowNook((v) => !v);
        return;
      }

      if (showPauseMenu || showInventory || showFactions || showJournal || showSkills || showAfflictions || showLog || showCampfire || showNook) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        setAutoExploring(false);
        setShowDestinations(true);
        return;
      }

      if (e.key === '`' && game.viewMode === 'local') {
        e.preventDefault();
        applyUpdate((prev) => performRest(prev, { kind: 'healed' }));
        return;
      }

      if (e.key === "'" && game.viewMode === 'local') {
        e.preventDefault();
        setLookCursor(null);
        setShowBand(true);
        return;
      }

      if (e.key === ';' && game.viewMode === 'local') {
        e.preventDefault();
        applyUpdate(performToggleCompanionHold);
        return;
      }

      // Phase 13.1: z = wait one hour, Shift+Z = rest until dawn (both halt on hostiles, damage or critical thirst)
      if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey && !e.altKey && game.viewMode === 'local') {
        e.preventDefault();
        const restShift = e.shiftKey;
        applyUpdate((prev) =>
          performRest(prev, restShift ? { kind: 'phase', phase: 'dawn' } : { kind: 'turns', turns: TURNS_PER_HOUR })
        );
        return;
      }

      // Overworld controls
      if (game.viewMode === 'overworld') {
        if (e.key === 'Enter' || e.key === '>' || e.key === '.' || e.code === 'Period') {
          e.preventDefault();
          applyUpdate(performEnterHere);
          return;
        }
        if (e.key === ' ' && game.roadOffer) {
          e.preventDefault();
          applyUpdate(performPassBy);
          return;
        }
        let dx = 0;
        let dy = 0;
      // 8-Way Diagonal & Numpad Movement (Numpad 1-9 + Vi-keys y/u/b/n)
      if (e.code === 'Numpad7' || e.key === 'y' || e.key === 'Y') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, -1));
        else stepLocal(-1, -1);
        return;
      }
      if (e.code === 'Numpad9' || e.key === 'u' || e.key === 'U') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, -1));
        else stepLocal(1, -1);
        return;
      }
      if (e.code === 'Numpad1' || e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, 1));
        else stepLocal(-1, 1);
        return;
      }
      if (e.code === 'Numpad3' || e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, 1));
        else stepLocal(1, 1);
        return;
      }
      if (e.code === 'Numpad8') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 0, -1));
        else stepLocal(0, -1);
        return;
      }
      if (e.code === 'Numpad2') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 0, 1));
        else stepLocal(0, 1);
        return;
      }
      if (e.code === 'Numpad4') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, -1, 0));
        else stepLocal(-1, 0);
        return;
      }
      if (e.code === 'Numpad6') {
        e.preventDefault();
        if (game.viewMode === 'overworld') applyUpdate((prev) => performOverworldMove(prev, 1, 0));
        else stepLocal(1, 0);
        return;
      }
      if (e.code === 'Numpad5') {
        e.preventDefault();
        applyUpdate((prev) => performWait(prev));
        return;
      }

        if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') dy = -1;
        else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') dy = 1;
        else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') dx = -1;
        else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') dx = 1;
        if (dx !== 0 || dy !== 0) {
          e.preventDefault();
          applyUpdate((prev) => performOverworldMove(prev, dx, dy));
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        applyUpdate((prev) => performExitToOverworld(prev));
        return;
      }

      if (targetingVerb === 'charge' && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingVerb(null);
        setLookCursor(null);
        applyUpdate((prev) => performCharge(prev, tx, ty));
        return;
      }

      if (targetingPour && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const liq = targetingPour;
        const vid = pourVesselId ?? undefined;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingPour(null);
        setTargetingSplashId(null);
        setLookCursor(null);
        applyUpdate((prev) => performPourLiquid(prev, liq, tx, ty, vid));
        return;
      }

      if (targetingSplashId && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const vid = targetingSplashId;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingSplashId(null);
        setLookCursor(null);
        applyUpdate((prev) => performSplashLiquid(prev, vid, tx, ty));
        return;
      }

      if (targetingGrenadeId && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const gid = targetingGrenadeId;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingGrenadeId(null);
        setLookCursor(null);
        applyUpdate((prev) => performThrowItem(prev, gid, tx, ty));
        return;
      }

      if (targetingMissile && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingMissile(false);
        setLookCursor(null);
        applyUpdate((prev) => performFireMissile(prev, tx, ty));
        return;
      }

      if (targetingAbility && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const ab = targetingAbility;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingAbility(null);
        setLookCursor(null);
        applyUpdate((prev) => useAimed(prev, ab, tx, ty));
        return;
      }

      // The number pad always moves; the number row fires the ability in that slot (and only moves if the
      // slot is empty). Read the physical key, so the pad works with NumLock off too (7 arrives as "Home").
      const padDigit =
        /^Numpad([1-9])$/.exec(e.code)?.[1] ?? (e.location === 3 && /^[1-9]$/.test(e.key) ? e.key : null);

      // Shift + a number-row digit uses the skill in that slot. A body with no powers finds its skills on the bare digits.
      const rowDigit = padDigit || e.ctrlKey ? null : /^Digit([1-9])$/.exec(e.code)?.[1];
      if (rowDigit && (e.shiftKey || game.player.abilities.length === 0)) {
        const sid = getSkillActions(game.player.skills)[Number(rowDigit) - 1];
        if (sid) {
          e.preventDefault();
          beginSkill(sid);
          return;
        }
      }
      if (e.key === '\\') {
        e.preventDefault();
        setBarPage((n) => n + 1);
        return;
      }

      if (!padDigit && !e.ctrlKey && e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        const ab = game.player.abilities[idx];
        if (ab) {
          e.preventDefault();
          beginTargeting(ab.id);
          return;
        }
      }

      if (e.key === 'x' || e.key === 'X') {
        e.preventDefault();
        const mw = getPlayerMissileWeapon(game.player);
        const lockedMissileTarget = !e.shiftKey ? getLockedHostileTarget(game) : null;
        if (lockedMissileTarget && mw && getShotsLeft(game.player, mw) > 0) {
          setAutoExploring(false);
          setAutoAttacking(false);
          applyUpdate((prev) => performFireMissile(prev, lockedMissileTarget.x, lockedMissileTarget.y));
        } else {
          beginMissileTargeting();
        }
        return;
      }

      if (e.key === 't' || e.key === 'T') {
        const g = game.player.inventory.find((i) => i.grenadeKind);
        if (g) {
          e.preventDefault();
          beginGrenadeTargeting(g.id);
          return;
        }
      }

      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        applyUpdate((prev) => performToggleSprint(prev));
        return;
      }

      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        applyUpdate((prev) => performCycleStance(prev));
        return;
      }

      // Phase 22: Dig / force, the browser-safe twin of Ctrl + direction (Ctrl+W closes the tab).
      if (e.key === '-' && !e.ctrlKey && game.viewMode === 'local') {
        e.preventDefault();
        setLookCursor(null);
        setTargetingVerb((v) => (v === 'dig' ? null : 'dig'));
        return;
      }

      // Quirk batch 6: Lift, then a direction: pick the pocket of whoever stands there.
      if ((e.key === '=' || e.key === '+') && !e.ctrlKey && game.viewMode === 'local') {
        e.preventDefault();
        setLookCursor(null);
        setTargetingVerb((v) => (v === 'lift' ? null : 'lift'));
        return;
      }

      if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setTargetingAbility(null);
        setTargetingMissile(false);
        setTargetingGrenadeId(null);
        setLookCursor((cur) => (cur ? null : { x: game.player.x, y: game.player.y }));
        return;
      }

      let dx = 0;
      let dy = 0;
      switch (padDigit ?? e.key) {
        case 'w':
        case 'W':
        case 'ArrowUp':
        case '8':
          dy = -1;
          break;
        case 's':
        case 'S':
        case 'ArrowDown':
        case '2':
          dy = 1;
          break;
        case 'a':
        case 'A':
        case 'ArrowLeft':
        case '4':
          dx = -1;
          break;
        case 'd':
        case 'D':
        case 'ArrowRight':
        case '6':
          dx = 1;
          break;
        case 'y':
        case 'Y':
        case 'q':
        case 'Q':
        case '7':
          dx = -1;
          dy = -1;
          break;
        case 'u':
        case 'U':
        case 'e':
        case 'E':
        case '9':
          dx = 1;
          dy = -1;
          break;
        case 'b':
        case 'B':
        case 'z':
        case 'Z':
        case '1':
          dx = -1;
          dy = 1;
          break;
        case 'n':
        case 'N':
        case 'c':
        case 'C':
        case '3':
          dx = 1;
          dy = 1;
          break;
        default:
          break;
      }

      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        setAutoAttacking(false);
        if (targetingVerb === 'juke') {
          setTargetingVerb(null);
          applyUpdate((prev) => performJuke(prev, dx, dy));
        } else if (targetingVerb === 'dig') {
          setTargetingVerb(null);
          applyUpdate((prev) =>
            canPlayerBurrowInto(prev, dx, dy) ? performBurrowStep(prev, dx, dy) : performMoveOrAttack(prev, dx, dy, true)
          );
        } else if (targetingVerb === 'lift') {
          setTargetingVerb(null);
          applyUpdate((prev) => performLift(prev, dx, dy));
        } else if (targetingVerb === 'spray') {
          setTargetingVerb(null);
          const sid = sprayItemId;
          if (sid) applyUpdate((prev) => performSprayABrain(prev, sid, dx, dy));
        } else if (lookCursor) {
          setLookCursor((cur) =>
            cur
              ? {
                  x: Math.max(0, Math.min(mapDims.w - 1, cur.x + dx)),
                  y: Math.max(0, Math.min(mapDims.h - 1, cur.y + dy)),
                }
              : null
          );
        } else {
          const forceAtk = e.ctrlKey;
          stepLocal(dx, dy, forceAtk);
        }
        return;
      }

      if (lookCursor) return;

      const curTile = game.tiles[idxOf(game.player.x, game.player.y)];
      const isDescendKey =
        e.key === '>' ||
        (e.shiftKey && e.code === 'Period') ||
        ((e.key === '.' || e.code === 'Period') && curTile.kind === 'stairs_down');
      const isAscendKey =
        e.key === '<' ||
        (e.shiftKey && e.code === 'Comma') ||
        ((e.key === ',' || e.code === 'Comma') && curTile.kind === 'stairs_up');

      if (isDescendKey) {
        e.preventDefault();
        takeStairs('down');
      } else if (isAscendKey) {
        e.preventDefault();
        takeStairs('up');
      } else if (e.key === 'Enter') {
        if (curTile.kind === 'stairs_down') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'down'));
        } else if (curTile.kind === 'stairs_up') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'up'));
        }
      } else if (e.key === '.' || e.key === ' ' || padDigit === '5') {
        e.preventDefault();
        applyUpdate((prev) => performWait(prev));
      } else if (e.key === 'g' || e.key === 'G' || e.key === ',') {
        e.preventDefault();
        applyUpdate((prev) => performPickup(prev));
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        applyUpdate((prev) => performCloseDoor(prev));
      } else if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        setAutoExploring(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    game,
    lookCursor,
    targetingAbility,
    targetingMissile,
    beginMissileTargeting,
    beginGrenadeTargeting,
    targetingGrenadeId,
    targetingPour,
    pourVesselId,
    targetingSplashId,
    showPauseMenu,
    showControlsGuide,
    showFirstTips,
    dismissFirstTips,
    showInventory,
    showFactions,
    showJournal,
    showSkills,
    showAfflictions,
    showLog,
    charTab,
    invSwapPartId,
    invPopup,
    showCampfire,
    showNook,
    showBand,
    autoExploring,
    applyUpdate,
    beginTargeting,
    beginSkill,
  , keymap, showRemap, bindingAction, saveKeymap, showDestinations, travelTo, takeStairs, autoAttacking, targetingVerb, sprayItemId, toggleAutoAttack, triggerChargeVerb, triggerJukeVerb, triggerDisarmVerb]);

  // Clear lingering button focus when all modals close so Enter/Space drive the game cleanly.
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const anyModal =
      showPauseMenu ||
      showInventory ||
      showFactions ||
      showJournal ||
      showSkills ||
      showAfflictions ||
      showLog ||
      showCampfire ||
      showNook ||
      showBand ||
      showControlsGuide ||
      showRemap ||
      showDestinations ||
      showFirstTips ||
      Boolean(game.activeTalkNpcId) ||
      Boolean(game.activeTradeNpcId) ||
      Boolean(game.openContainer) ||
      Boolean(game.pylonPromptOpen) ||
      Boolean(game.verdictPromptOpen);
    if (!anyModal && document.activeElement instanceof HTMLButtonElement) {
      document.activeElement.blur();
    }
  }, [
    phase,
    showPauseMenu,
    showInventory,
    showFactions,
    showJournal,
    showSkills,
    showAfflictions,
    showLog,
    showCampfire,
    showNook,
    showBand,
    showControlsGuide,
    showRemap,
    showDestinations,
    showFirstTips,
    game.activeTalkNpcId,
    game.activeTradeNpcId,
    game.openContainer,
    game.pylonPromptOpen,
    game.verdictPromptOpen,
  ]);

  /** How the thing being aimed flies, or null when nothing that flies is being aimed. */
  const aimStyle = targetingMissile || targetingAbility === 'ar_deep_draw' ? 'bolt' : targetingAbility === 'light_manipulation' ? 'beam' : targetingGrenadeId ? 'lob' : null;

  // Main Canvas Rendering
  useEffect(() => {
    drawTobPlayfield({
      game, phase, canvasRef, overworldLayerRef, hoverTile, camera, altOverlay, motionOn, targetingGrenadeId,
      lookCursor, targetingPour, targetingSplashId, aimStyle, targetingMissile, targetingAbility,
    });
  }, [phase, game, camera, lookCursor, hoverTile, targetingAbility, targetingMissile, targetingGrenadeId, targetingPour, targetingSplashId, aimStyle, motionOn, altOverlay, viewportTick]);

  // Zone Minimap Canvas
  useEffect(() => {
    drawTobMinimap({ phase, minimapRef, camera, game });
  }, [phase, game, camera, viewportTick]);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (game.viewMode === 'overworld') {
      const gx = Math.floor(((e.clientX - rect.left) / rect.width) * OW_W);
      const gy = Math.floor(((e.clientY - rect.top) / rect.height) * OW_H);
      if (gx < 0 || gy < 0 || gx >= OW_W || gy >= OW_H) {
        if (hoverTile) setHoverTile(null);
        return;
      }
      setHoverTile((prev) => (prev && prev.x === gx && prev.y === gy ? prev : { x: gx, y: gy }));
      return;
    }
    if (game.viewMode !== 'local') {
      if (hoverTile) setHoverTile(null);
      return;
    }
    const hit = screenToTile(camera, ((e.clientX - rect.left) / rect.width) * CANVAS_W, ((e.clientY - rect.top) / rect.height) * CANVAS_H);
    if (!hit) return;
    const { x: gx, y: gy } = hit;
    setHoverTile((prev) => (prev && prev.x === gx && prev.y === gy ? prev : { x: gx, y: gy }));
    if (targetingGrenadeId || targetingMissile || targetingAbility || targetingPour || targetingSplashId) {
      setLookCursor((prev) => (prev && prev.x === gx && prev.y === gy ? prev : { x: gx, y: gy }));
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (game.viewMode === 'overworld') {
      const gx = Math.floor(((e.clientX - rect.left) / rect.width) * OW_W);
      const gy = Math.floor(((e.clientY - rect.top) / rect.height) * OW_H);
      if (gx === game.owX && gy === game.owY) {
        applyUpdate(performEnterHere);
      } else {
        travelTo(gx, gy);
      }
      return;
    }

    const hit = screenToTile(camera, ((e.clientX - rect.left) / rect.width) * CANVAS_W, ((e.clientY - rect.top) / rect.height) * CANVAS_H);
    if (!hit) return;
    const { x: gx, y: gy } = hit;

    if (targetingGrenadeId) {
      const gid = targetingGrenadeId;
      setTargetingGrenadeId(null);
      setLookCursor(null);
      applyUpdate((prev) => performThrowItem(prev, gid, gx, gy));
      return;
    }

    if (targetingSplashId) {
      const vid = targetingSplashId;
      setTargetingSplashId(null);
      setLookCursor(null);
      applyUpdate((prev) => performSplashLiquid(prev, vid, gx, gy));
      return;
    }

    if (targetingPour) {
      const liq = targetingPour;
      const vid = pourVesselId ?? undefined;
      setTargetingPour(null);
      setLookCursor(null);
      applyUpdate((prev) => performPourLiquid(prev, liq, gx, gy, vid));
      return;
    }

    if (targetingMissile) {
      setTargetingMissile(false);
      setLookCursor(null);
      applyUpdate((prev) => performFireMissile(prev, gx, gy));
      return;
    }

    if (targetingAbility) {
      const ab = targetingAbility;
      setTargetingAbility(null);
      setLookCursor(null);
      applyUpdate((prev) => useAimed(prev, ab, gx, gy));
      return;
    }

    if (lookCursor) {
      setLookCursor({ x: gx, y: gy });
      return;
    }

    if (gx === game.player.x && gy === game.player.y) {
      applyUpdate((prev) => performWait(prev));
      return;
    }

    // Phase 4.3: Click-to-walk hazard-aware A* pathfinding
    if (gx !== game.player.x || gy !== game.player.y) {
      const dist = Math.max(Math.abs(gx - game.player.x), Math.abs(gy - game.player.y));
      if (dist === 1) {
        setWalkPath([]);
        applyUpdate((prev) => performMoveOrAttack(prev, gx - prev.player.x, gy - prev.player.y));
      } else {
        const path = getClickWalkPath(game, gx, gy);
        if (path.length > 0) {
          setAutoExploring(false);
          if (hasVisibleHostile(game)) {
            // Walking halts on sight of a foe, so a far click then buys exactly one step that way.
            const { x, y } = path[0];
            applyUpdate((prev) => performMoveOrAttack(prev, x - game.player.x, y - game.player.y));
          } else {
            setWalkPath(path);
          }
        }
      }
    }
  };

  // ============================================================================
  // CHARACTER CREATION SCREEN
  // ============================================================================
  // ============================================================================
  // CAVERNS OF TOB — MAIN MENU (TITLE)
  // ============================================================================
  if (phase === 'TITLE') {
    return <TobTitleScreen
      saveMeta={saveMeta} continueSavedRun={continueSavedRun} cloudEnabled={cloudEnabled}
      cloudHandle={cloudHandle} setCloudHandle={setCloudHandle} cloudBusy={cloudBusy}
      handleCloudPull={handleCloudPull} cloudStatus={cloudStatus} setPhase={setPhase}
      setShowTitleAudio={setShowTitleAudio} bgmVol={bgmVol} sfxVol={sfxVol} showTitleAudio={showTitleAudio}
      updateBgmVol={updateBgmVol} updateSfxVol={updateSfxVol} onExit={onExit}
    />;
  }

  if (phase === 'CHARGEN') {
    return <TobCharacterCreation
      build={build} setBuild={setBuild} ccStep={ccStep} setCcStep={setCcStep}
      startRunWithBuild={startRunWithBuild} ccCursorByStep={ccCursorByStep}
      setCcCursorByStep={setCcCursorByStep} ccKeyRef={ccKeyRef} setSaveMeta={setSaveMeta} setPhase={setPhase}
    />;
  }

  // ============================================================================
  // ACTIVE GAMEPLAY SCREEN (Qud-Inspired Slate-Teal HUD with Icons & Crisp Type)
  // ============================================================================
  const p = game.player;
  const av = getActorAV(p);
  const dv = getActorDV(p);
  const ma = getMentalArmor(p);
  const weapons = getActorWeapons(p);
  const flurry = Boolean(p.skills?.includes('short_blade_flurry'));
  const weaponsTitle = weapons
    .map((w, i) => {
      const swing =
        i === 0 ? 'always swings' : `${flurry && w.weaponClass === 'short_blade' ? 90 : 55}% chance to follow, -2 to hit`;
      return `${w.name}: PV ${w.pv}, ${formatDice(w)} per penetration, ${swing}`;
    })
    .join('\n');
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const thirstLabel = p.thirst < 30 ? 'Quenched' : p.thirst < 65 ? 'Thirsty' : 'Parched';
  const thirstColor =
    p.thirst < 30 ? 'text-[#5eead4]' : p.thirst < 65 ? 'text-[#fbbf24]' : 'text-[#f87171]';
  const tradeNpc = game.activeTradeNpcId
    ? game.enemies.find((e) => e.id === game.activeTradeNpcId) ?? null
    : null;
  const tradeStock = tradeNpc ? getTradeStock<TobItem>(tradeNpc) : [];
  // Phase 23: the dialogue card and container window, each only while its subject is still there.
  const talkNpc =
    game.activeTalkNpcId && !game.activeTradeNpcId
      ? game.enemies.find((e) => e.id === game.activeTalkNpcId && e.hp > 0 && (!isHostileToPlayer(game, e) || canTalkDown(game, e))) ?? null
      : null;
  const openBox = getOpenContainer(game);
  // Drop staged ids whose item has since left either side (services, rituals).
  const stagedBuyIds = tradeOffer.buyIds.filter((id) => tradeStock.some((it) => it.id === id));
  const stagedSellIds = tradeOffer.sellIds.filter((id) => p.inventory.some((it) => it.id === id));
  const tradeQuote = tradeNpc ? quoteBarterTrade(game, tradeNpc, stagedBuyIds, stagedSellIds) : null;
  const clearTradeOffer = () => setTradeOffer(EMPTY_TRADE_OFFER);
  const toggleTradeItem = (side: 'buyIds' | 'sellIds', id: string) =>
    setTradeOffer((prev) => ({
      ...prev,
      [side]: prev[side].includes(id) ? prev[side].filter((x) => x !== id) : [...prev[side], id],
    }));
  const confirmTradeOffer = () => {
    if (!tradeNpc || tradeQuote?.status !== 'ok') return;
    const npcId = tradeNpc.id;
    applyUpdate((prev) => performBarterTrade(prev, npcId, stagedBuyIds, stagedSellIds));
    clearTradeOffer();
  };
  tradeKeyRef.current = tradeNpc
    ? (e: KeyboardEvent) => {
        if (e.ctrlKey) return false;
        if (e.key === 'Enter') confirmTradeOffer();
        else if (e.key === 'x' || e.key === 'X') clearTradeOffer();
        else return false;
        return true;
      }
    : null;
  const currentOw = game.overworld[owIdxOf(game.owX, game.owY)];

  // ---- Inventory & Equipment screen model (Qud-style limb tree + categorized pack) ----
  // Phase 23: the body diagram, head to toe; extra limbs land in the region of their slot.
  const bodyRegions = getBodyRegions(p.bodyParts);
  const equipRows: Array<{ part: InvPart }> = bodyRegions.flatMap((r) => r.parts.map((part) => ({ part })));

  const PACK_CATEGORY_ORDER = [
    'Melee Weapons',
    'Missile Weapons',
    'Ammunition',
    'Armor',
    'Grenades',
    'Tonics',
    'Tools & Gadgets',
    'Data Disks',
    'Consumables',
    'Liquid Containers',
    'Limbs',
    'Books',
    'Relics',
    'Trade Goods',
    'Unidentified',
  ];
  const packCategory = (it: TobItem): string => {
    if (it.unidentified) return 'Unidentified';
    if (it.isTradeGood) return 'Trade Goods';
    if (it.dataDiskRecipeId) return 'Data Disks';
    if (it.kind === 'weapon') return it.slot === 'missile' ? 'Missile Weapons' : 'Melee Weapons';
    if (it.kind === 'armor') return 'Armor';
    if (it.grenadeKind) return 'Grenades';
    if (it.tonicKind) return 'Tonics';
    if (it.isBook || it.recipeLeaf) return 'Books';
    if (it.gadgetKind || it.recoilerKind || it.reprogrammable) return 'Tools & Gadgets';
    if (it.kind === 'consumable') return 'Consumables';
    if (it.kind === 'ammo') return 'Ammunition';
    if (it.kind === 'waterskin') return 'Liquid Containers';
    if (it.kind === 'limb') return 'Limbs';
    return 'Relics';
  };
  // One order for every item list (pack and both sides of a barter): category, important first, then name.
  const groupItems = (items: TobItem[]) =>
    PACK_CATEGORY_ORDER.map((cat) => ({
      cat,
      items: items.filter((it) => packCategory(it) === cat).sort(comparePackItems),
    })).filter((g) => g.items.length > 0);
  const tradeGroupHead = (cat: string, count: number) => (
    <div className="flex items-center justify-between px-1 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5e8089]">
      <span>{cat}</span>
      <span className="font-normal tracking-normal">{count}</span>
    </div>
  );
  const packGroups = groupItems(p.inventory);
  const packItems = packGroups.flatMap((g) => g.items);
  // Phase 23: the Equipment tab files the pack under nine sections, each one collapsible.
  const packSections = PACK_SECTIONS.map((sec) => {
    const items = p.inventory.filter((it) => getPackSection(it) === sec.id).sort(comparePackItems);
    return { ...sec, items, weight: Math.round(items.reduce((n, it) => n + getItemWeight(it), 0) * 10) / 10 };
  }).filter((sec) => sec.items.length > 0);
  const packRows: PackRow[] = packSections.flatMap((sec): PackRow[] => [
    { kind: 'head', sec },
    ...(packCollapsed.includes(sec.id) ? [] : sec.items.map((it): PackRow => ({ kind: 'item', it }))),
  ]);
  const togglePackSection = (id: PackSectionId) =>
    setPackCollapsed((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const itemStatLine = (it: TobItem): string => {
    if (it.unidentified) return '';
    if (isVesselItem(it)) {
      const held = getVesselDrams(it);
      const cap = getVesselCapacity(it);
      return held > 0 && it.liquidKind ? `${LIQUID_DEFS[it.liquidKind].shortLabel} ${held}/${cap}` : `empty 0/${cap}`;
    }
    // Rust is read-time: show what the item does now, not what it did bright.
    const rust = getRustPenalty(it);
    if (it.kind === 'weapon') {
      return `PV${(it.basePV ?? 4) - rust.pv} ${formatDice({ ...it, dmgBonus: (it.dmgBonus ?? 0) - rust.dmg })}`;
    }
    if (it.kind === 'armor') {
      const tags: string[] = ['AV' + Math.max(0, (it.av ?? 0) - rust.av) + ' DV' + ((it.dv ?? 0) - rust.dv)];
      if (it.maBonus) tags.push('MA+' + it.maBonus);
      if (it.intBonus) tags.push('INT+' + it.intBonus);
      if (it.wilBonus) tags.push('WIL+' + it.wilBonus);
      if (it.strBonus) tags.push('STR+' + it.strBonus);
      if (it.agiBonus) tags.push('AGI+' + it.agiBonus);
      if (it.touBonus) tags.push('TOU+' + it.touBonus);
      if (it.egoBonus) tags.push('EGO+' + it.egoBonus);
      return tags.join(' ');
    }
    if (it.kind === 'ammo' && it.ammoCount !== undefined) return `x${it.ammoCount}`;
    if (it.dataDiskRecipeId) {
      if (hasLearnedTinkerRecipe(p, it.dataDiskRecipeId)) return 'KNOWN';
      const rec = TINKER_RECIPES.find((r) => r.id === it.dataDiskRecipeId);
      return rec ? `T${rec.tinkerTier} DISK` : 'DISK';
    }
    if (it.reprogrammable) return it.imprintedZone ? `→ ${it.imprintedZone.zoneName}` : 'UNIMPRINTED';
    if (it.powerCell) return `${it.cellCharge ?? 0}⚡`;
    if (it.corpse) return getCorpseFreshness(game, it) ?? '';
    return '';
  };
  const itemBlurb = (it: TobItem): string => {
    if (isVesselItem(it)) return getVesselBlurb(it);
    if (it.dataDiskRecipeId) {
      const rec = TINKER_RECIPES.find((r) => r.id === it.dataDiskRecipeId);
      if (rec) {
        return `Optical schematic wafer for ${rec.name}. Requires ${TINKER_TIER_LABEL[rec.tinkerTier]} · INT ${rec.minInt}. ${rec.summary}`;
      }
    }
    return it.description;
  };
  const itemPrimaryLabel = (it: TobItem): string | null =>
    it.unidentified
      ? 'Examine'
      : isVesselItem(it)
        ? getVesselDrams(it) > 0
          ? drinkConfirmId === it.id
            ? 'Confirm Drink'
            : 'Drink'
          : null
      : it.reprogrammable
        ? it.imprintedZone
          ? 'Recoil'
          : 'Imprint'
      : it.recoilerKind
        ? 'Warp'
        : it.grenadeKind
          ? 'Aim'
          : it.corpse
            ? 'Eat raw'
            : it.isSprayABrain
              ? 'Spray'
              : it.capacitorCharge
                ? 'Recharge'
          : it.kind === 'consumable'
            ? it.dataDiskRecipeId
              ? 'Learn'
              : it.isBook || it.recipeLeaf
                ? 'Read'
                : it.exoticIngredient
                  ? null
                  : 'Use'
            : it.slot
              ? 'Equip'
              : null;
  // Hazardous drinks warn first (engine logs the risk, no time passes); the second press commits.
  const drinkVessel = (it: TobItem) => {
    if (!isVesselItem(it) || getVesselDrams(it) <= 0) return;
    const id = it.id;
    const risky = it.liquidKind !== 'water';
    const confirmed = !risky || drinkConfirmId === id;
    setDrinkConfirmId(confirmed ? null : id);
    applyUpdate((prev) => performDrinkVessel(prev, id, confirmed));
  };
  const fillVesselAction = (it: TobItem) => {
    const id = it.id;
    applyUpdate((prev) => performFillVessel(prev, id));
  };
  const pourVesselAction = (it: TobItem) => {
    if (!isVesselItem(it) || !it.liquidKind || getVesselDrams(it) <= 0 || game.viewMode !== 'local') return;
    beginPourTargeting(it.liquidKind, it.id);
  };
  const doItemPrimary = (it: TobItem) => {
    if (isVesselItem(it)) {
      drinkVessel(it);
      return;
    }
    if (it.unidentified) applyUpdate((prev) => performExamineItem(prev, it.id));
    else if (it.reprogrammable) {
      if (it.imprintedZone) {
        setShowInventory(false);
        applyUpdate((prev) => performTriggerImprintedRecoiler(prev, it.id));
      } else {
        applyUpdate((prev) => performImprintRecoiler(prev, it.id));
      }
    }
    else if (it.grenadeKind) beginGrenadeTargeting(it.id);
    else if (it.isSprayABrain && game.viewMode === 'local') beginSprayTargeting(it.id);
    else applyUpdate((prev) => performUseOrEquipItem(prev, it.id));
  };
  const canScrap = (it: TobItem) => it.kind === 'weapon' || it.kind === 'armor' || Boolean(it.salvageOddment);

  const eqIdx = Math.max(0, Math.min(invEquipIdx, equipRows.length - 1));
  const followIdx = invFollowId ? packRows.findIndex((r) => r.kind === 'item' && r.it.id === invFollowId) : -1;
  const pkIdx = followIdx >= 0 ? followIdx : Math.max(0, Math.min(invPackIdx, packRows.length - 1));
  const blueprints = getLearnedBlueprints(p);
  const rustedGear = getRustedGear(p);
  const tinkerCount = TINKER_RECIPES.length + blueprints.length + rustedGear.length;
  const tkIdx = Math.max(0, Math.min(invTinkerIdx, tinkerCount - 1));
  const cursorPart = equipRows[eqIdx]?.part ?? null;
  const cursorRow = packRows[pkIdx] ?? null;
  const cursorItem = cursorRow?.kind === 'item' ? cursorRow.it : null;
  const swapPart = invSwapPartId ? p.bodyParts.find((bp) => bp.id === invSwapPartId) ?? null : null;
  const swapOptions: Array<{ key: string; item: TobItem | null }> = swapPart
    ? [
        ...(swapPart.equipped ? [{ key: '__remove', item: null }] : []),
        ...p.inventory.filter((it) => !it.unidentified && it.slot === swapPart.slot).map((it) => ({ key: it.id, item: it })),
      ]
    : [];
  const swIdx = Math.max(0, Math.min(invSwapIdx, swapOptions.length - 1));
  const carryWt = getActorCarryWeight(p);
  const carryCap = getActorCarryCap(p);

  const openSwap = (part: InvPart) => {
    if (part.severed || part.equipped?.isFungus) return;
    setInvSwapPartId(part.id);
    setInvSwapIdx(0);
  };
  const applySwap = (opt: { item: TobItem | null } | undefined) => {
    if (!swapPart || !opt) return;
    const partId = swapPart.id;
    if (opt.item) {
      const itemId = opt.item.id;
      applyUpdate((prev) => performUseOrEquipItem(prev, itemId, partId));
    } else {
      applyUpdate((prev) => performUnequipPart(prev, partId));
    }
    setInvSwapPartId(null);
  };

  // ---- Phase 23: the centred item popup ----
  const popupItem = invPopup
    ? p.inventory.find((it) => it.id === invPopup.itemId) ??
      p.bodyParts.find((bp) => bp.equipped?.id === invPopup.itemId)?.equipped ??
      null
    : null;
  const popupPart = invPopup?.partId ? p.bodyParts.find((bp) => bp.id === invPopup.partId && bp.equipped?.id === invPopup.itemId) ?? null : null;
  const openItemPopup = (it: TobItem, partId?: string) => {
    setInvPopup({ itemId: it.id, partId });
    setInvPopupIdx(0);
    setInvPopupMode('actions');
  };
  const closeItemPopup = () => setInvPopup(null);
  const popupActions = (it: TobItem): PopAction[] => {
    const id = it.id;
    const inPack = p.inventory.some((x) => x.id === id);
    const local = game.viewMode === 'local';
    const acts: PopAction[] = [];
    if (popupPart) {
      const part = popupPart;
      const fungusBar = part.equipped?.isFungus ? 'Rooted in your flesh; only a cure can strip it' : null;
      acts.push({ key: 'swap', hot: 'W', label: `Swap ${part.label}…`, bar: fungusBar, tone: '#fde68a', run: () => openSwap(part) });
      acts.push({ key: 'unequip', hot: 'U', label: 'Unequip', bar: fungusBar, tone: '#fca5a5', run: () => applyUpdate((prev) => performUnequipPart(prev, part.id)) });
    }
    if (inPack && !it.unidentified && it.slot && (it.kind === 'weapon' || it.kind === 'armor')) {
      const floatBoundBar =
        it.slot === 'floating' && p.bodyParts.some((bp) => bp.slot === 'floating' && bp.equipped?.bound)
          ? 'Floating slot bound by Unindexed Shard'
          : null;
      acts.push({ key: 'equip', hot: 'E', label: 'Equip', bar: floatBoundBar, tone: '#bbf7d0', run: () => applyUpdate((prev) => performUseOrEquipItem(prev, id)) });
    }
    const primary = inPack && !isVesselItem(it) && !it.reprogrammable ? itemPrimaryLabel(it) : null;
    if (primary && primary !== 'Equip') {
      acts.push({ key: 'use', hot: 'U', label: primary, tone: '#bbf7d0', run: () => doItemPrimary(it) });
    }
    if (inPack && isVesselItem(it)) {
      const held = getVesselDrams(it);
      const liq = held > 0 ? it.liquidKind : null;
      const vdef = VESSEL_DEFS[it.vesselKind];
      acts.push({
        key: 'drink',
        hot: 'D',
        label: drinkConfirmId === id ? 'Confirm drink' : 'Drink',
        bar: liq ? null : 'Empty',
        tone: '#bbf7d0',
        run: () => drinkVessel(it),
        stay: liq !== 'water' && drinkConfirmId !== id,
      });
      if (liq === 'brackish_water') {
        acts.push({ key: 'boil', hot: 'B', label: `Boil brackish (+${getBoiledYield(held)} fresh)`, bar: local ? null : 'Only in a zone', tone: '#fdba74', run: () => applyUpdate(performBoilBrackish) });
      }
      acts.push({ key: 'fill', hot: 'F', label: 'Fill', bar: held >= getVesselCapacity(it) ? 'Full' : null, tone: '#bae6fd', run: () => fillVesselAction(it), stay: true });
      acts.push({ key: 'pour', hot: 'P', label: 'Pour', bar: !liq ? 'Empty' : !local ? 'Only in a zone' : null, tone: '#ccfbf1', run: () => pourVesselAction(it) });
      acts.push({
        key: 'splash',
        hot: 'S',
        label: vdef.shatters ? `Throw (${PHIAL_THROW_RANGE})` : `Splash (${SPLASH_RANGE})`,
        bar: !liq ? 'Empty' : !local ? 'Only in a zone' : null,
        tone: '#fed7aa',
        run: () => beginSplashTargeting(id),
      });
    }
    if (it.kind === 'weapon' && !it.unidentified) {
      acts.push({
        key: 'mod',
        hot: 'M',
        label: `Mod (${getItemMods(it).length}/3)`,
        bar: getItemMods(it).length >= 3 ? 'No free mod slots' : null,
        tone: '#bae6fd',
        run: () => {
          setInvPopupMode('mods');
          setInvPopupIdx(0);
        },
        stay: true,
      });
    }
    if (it.rusted) {
      acts.push({
        key: 'mend',
        hot: 'N',
        label: `Mend rust (${RUST_REPAIR_COST.bitsCost}b ${RUST_REPAIR_COST.count}${RUST_REPAIR_COST.tier})`,
        bar: getRustRepairBar(p, it),
        tone: '#fdba74',
        run: () => applyUpdate((prev) => performRepairRust(prev, id)),
        stay: true,
      });
    }
    if (inPack && it.isRepWrit) {
      acts.push({ key: 'sign', hot: 'S', label: 'Sign it over…', tone: '#fde047', run: () => openCharTab('reputation') });
    }
    if (inPack && it.reprogrammable) {
      acts.push({
        key: 'imprint',
        hot: 'I',
        label: 'Imprint here',
        bar: local ? null : 'Only in a zone',
        tone: '#67e8f9',
        run: () => applyUpdate((prev) => performImprintRecoiler(prev, id)),
      });
      if (it.imprintedZone) {
        acts.push({
          key: 'recoil',
          hot: 'R',
          label: `Recoil → ${it.imprintedZone.zoneName}`,
          tone: '#22d3ee',
          run: () => {
            setShowInventory(false);
            applyUpdate((prev) => performTriggerImprintedRecoiler(prev, id));
          },
        });
      }
    }
    if (inPack && it.corpse) {
      acts.push({ key: 'throw', hot: 'T', label: `Throw as bait (${getCorpseThrowRange(it)})`, bar: it.locked ? 'Locked — unlock it first' : !local ? 'Only in a zone' : null, tone: '#fed7aa', run: () => beginGrenadeTargeting(id) });
      acts.push({ key: 'butcher', hot: 'B', label: 'Butcher at a campfire', bar: !local ? 'Only in a zone' : null, tone: '#fdba74', run: () => applyUpdate((prev) => performButcherCorpse(prev, id)) });
    }
    if (inPack && canOpenParcel(game, it)) {
      acts.push({ key: 'open', hot: 'O', label: 'Open the parcel', tone: '#fca5a5', run: () => applyUpdate((prev) => performOpenParcel(prev, id)) });
    }
    if (inPack && canScrap(it)) {
      const y = computeActorDisassembleYield(p, it);
      const disBar = it.questId ? 'Someone is waiting for it' : it.locked ? 'Locked — unlock it first' : formatDisassembleGate(p.skills, getActorEffectiveInt(p));
      acts.push({ key: 'scrap', hot: 'X', label: `Scrap (+${y.bits} bits, ${y.tierCount}${y.tier})`, bar: disBar, tone: '#d8b4fe', run: () => applyUpdate((prev) => performDisassembleItem(prev, id)) });
      if (!it.unidentified && (it.kind === 'weapon' || it.kind === 'armor')) {
        acts.push({ key: 'reveng', hot: 'R', label: 'Reverse engineer', bar: getReverseEngineerBar(p, it), tone: '#a5f3fc', run: () => applyUpdate((prev) => performReverseEngineerItem(prev, id)) });
      }
    }
    if (inPack) {
      acts.push({ key: 'drop', hot: 'G', label: 'Drop', bar: !local ? 'Only in a zone' : it.questId ? 'Someone is waiting for it' : it.locked ? 'Locked — unlock it first' : null, tone: '#fca5a5', run: () => applyUpdate((prev) => performDropItem(prev, id)) });
    }
    acts.push({ key: 'important', hot: 'H', label: it.important ? 'Unmark important' : 'Mark important', tone: '#fde047', run: () => applyUpdate((prev) => performToggleItemImportant(prev, id)), stay: true });
    acts.push({ key: 'lock', hot: 'K', label: it.locked ? 'Unlock' : 'Lock', tone: '#fb923c', run: () => applyUpdate((prev) => performToggleItemLock(prev, id)), stay: true });
    acts.push({ key: 'note', hot: 'A', label: it.note ? 'Edit note…' : 'Add note…', tone: '#99f6e4', run: () => { setInvNoteDraft(it.note ?? ''); setInvPopupMode('note'); }, stay: true });
    acts.push({ key: 'look', hot: 'L', label: 'Look', tone: '#e4f1f3', run: () => setInvPopupMode('look'), stay: true });
    acts.push({ key: 'cancel', hot: 'Esc', label: 'Cancel', tone: '#9ab7be', run: () => undefined });
    return acts;
  };
  const popupModRows = popupItem && popupItem.kind === 'weapon' ? UI_MOD_ORDER.filter((m) => !getItemMods(popupItem).includes(m)) : [];
  const runPopupAction = (a: PopAction | undefined) => {
    if (!a || a.bar) return;
    a.run();
    if (!a.stay) closeItemPopup();
  };
  const popupKey = (k: string): boolean => {
    if (!popupItem) {
      closeItemPopup();
      return true;
    }
    const up = k === 'ArrowUp' || k === '8';
    const down = k === 'ArrowDown' || k === '2';
    if (invPopupMode === 'note') {
      if (k === 'Escape') {
        setInvPopupMode('actions');
        return true;
      }
      return false;
    }
    if (invPopupMode === 'look') {
      if (k === 'Escape' || k === 'Backspace' || k === 'l' || k === 'L' || k === 'Enter') setInvPopupMode('actions');
      return true;
    }
    if (invPopupMode === 'mods') {
      const n = popupModRows.length;
      if (k === 'Escape' || k === 'Backspace') setInvPopupMode('actions');
      else if (up) setInvPopupIdx((i) => (n ? (i - 1 + n) % n : 0));
      else if (down) setInvPopupIdx((i) => (n ? (i + 1) % n : 0));
      else if (k === 'Enter' || k === ' ') {
        const m = popupModRows[Math.min(invPopupIdx, n - 1)];
        const id = popupItem.id;
        if (m && !getModBar(p, popupItem, m)) {
          setInvFollowId(id);
          applyUpdate((prev) => performModItem(prev, id, m));
          setInvPopupMode('actions');
        }
      }
      return true;
    }
    const acts = popupActions(popupItem);
    const n = acts.length;
    if (k === 'Escape' || k === 'Backspace') closeItemPopup();
    else if (up) setInvPopupIdx((i) => (i - 1 + n) % n);
    else if (down) setInvPopupIdx((i) => (i + 1) % n);
    else if (k === 'Enter' || k === ' ') runPopupAction(acts[Math.min(invPopupIdx, n - 1)]);
    else {
      const hit = acts.find((a) => a.hot.length === 1 && a.hot.toLowerCase() === k.toLowerCase());
      if (hit) runPopupAction(hit);
    }
    return true;
  };

  invKeyRef.current = (e: KeyboardEvent) => {
    if (e.ctrlKey) return true;
    const k = e.key;
    const up = k === 'ArrowUp' || k === '8';
    const down = k === 'ArrowDown' || k === '2';
    const step = k === 'PageUp' ? -8 : k === 'PageDown' ? 8 : up ? -1 : down ? 1 : 0;
    const wrap = (i: number, n: number) => (n <= 0 ? 0 : (i + n) % n);
    const clampStep = (i: number, n: number) => (Math.abs(step) > 1 ? Math.max(0, Math.min(n - 1, i + step)) : wrap(i + step, n));

    if (swapPart) {
      if (k === 'Escape' || k === 'Backspace') setInvSwapPartId(null);
      else if (step) setInvSwapIdx(clampStep(swIdx, swapOptions.length));
      else if (k === 'Enter' || k === ' ') applySwap(swapOptions[swIdx]);
      return true;
    }
    if (invPopup) return popupKey(k);
    if (k === 'Escape' || k === 'i' || k === 'I') {
      setShowInventory(false);
      return true;
    }
    if (k === 't' || k === 'T') {
      setInvTab((t) => (t === 'gear' ? 'tinker' : 'gear'));
      return true;
    }
    if (invTab === 'tinker') {
      if (step) setInvTinkerIdx(clampStep(tkIdx, tinkerCount));
      else if (k === 'Enter' || k === ' ') {
        const rec = TINKER_RECIPES[tkIdx];
        const bp = blueprints[tkIdx - TINKER_RECIPES.length];
        const rusty = rustedGear[tkIdx - TINKER_RECIPES.length - blueprints.length];
        if (rusty && !getRustRepairBar(p, rusty)) applyUpdate((prev) => performRepairRust(prev, rusty.id));
        if (bp && !getBlueprintBar(p, bp)) applyUpdate((prev) => performBuildBlueprint(prev, bp.name));
        if (rec && canCraftTinkerRecipe(p, rec).ok) applyUpdate((prev) => performCraftTinkerItem(prev, rec.id));
      } else if (k === 'Tab') setInvTab('gear');
      return true;
    }
    if (k === 'Tab' || k === 'ArrowLeft' || k === 'ArrowRight' || k === '4' || k === '6') {
      const target =
        k === 'Tab' ? (invPane === 'equip' ? 'pack' : 'equip') : k === 'ArrowLeft' || k === '4' ? 'equip' : 'pack';
      setInvPane(target);
      return true;
    }
    if (invPane === 'equip') {
      if (step) setInvEquipIdx(clampStep(eqIdx, equipRows.length));
      else if ((k === 'Enter' || k === ' ') && cursorPart) {
        if (cursorPart.equipped && !cursorPart.severed) openItemPopup(cursorPart.equipped, cursorPart.id);
        else openSwap(cursorPart);
      } else if ((k === 'w' || k === 'W') && cursorPart) openSwap(cursorPart);
      else if ((k === 'u' || k === 'U' || k === 'Delete' || k === 'Backspace') && cursorPart?.equipped) {
        const partId = cursorPart.id;
        applyUpdate((prev) => performUnequipPart(prev, partId));
      }
      return true;
    }
    if (step) setInvPackIdx(clampStep(pkIdx, packRows.length));
    else if (cursorRow?.kind === 'head' && (k === 'Enter' || k === ' ')) togglePackSection(cursorRow.sec.id);
    else if (cursorItem) {
      const id = cursorItem.id;
      if (k === 'Enter' || k === ' ') openItemPopup(cursorItem);
      else if (k === 'e' || k === 'E') doItemPrimary(cursorItem);
      else if ((k === 'g' || k === 'G') && game.viewMode === 'local') applyUpdate((prev) => performDropItem(prev, id));
      else if (isVesselItem(cursorItem) && (k === 'f' || k === 'F')) fillVesselAction(cursorItem);
      else if (isVesselItem(cursorItem) && (k === 'd' || k === 'D')) drinkVessel(cursorItem);
      else if (isVesselItem(cursorItem) && (k === 'p' || k === 'P')) pourVesselAction(cursorItem);
      else if (isVesselItem(cursorItem) && (k === 's' || k === 'S')) beginSplashTargeting(id);
      else if ((k === 'x' || k === 'X') && canScrap(cursorItem)) applyUpdate((prev) => performDisassembleItem(prev, id));
      else if ((k === 'r' || k === 'R') && canScrap(cursorItem) && !cursorItem.unidentified && (cursorItem.kind === 'weapon' || cursorItem.kind === 'armor'))
        applyUpdate((prev) => performReverseEngineerItem(prev, id));
    }
    return true;
  };
  if (!showInventory) invKeyRef.current = null;

  const nearbyObjects: Array<{ key: string; glyph: string; color: string; arrow: string; label: string; x: number; y: number }> = [];
  if (game.viewMode === 'local') {
    for (const e of game.enemies) {
      if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
      nearbyObjects.push({
        key: e.id,
        x: e.x,
        y: e.y,
        glyph: e.glyph,
        color: e.isFollower || (e.isMerchant && !isHostileToPlayer(game, e)) ? '#38bdf8' : e.color,
        arrow: dirArrow(e.x - p.x, e.y - p.y),
        label: `${e.name} (${e.hp}/${e.maxHp})${e.isFollower && getCompanionOrder(game, e) !== 'follow' ? ` · ${COMPANION_ORDER_LABELS[getCompanionOrder(game, e)]}` : ''}`,
      });
    }
    for (const it of game.groundItems) {
      if (it.x === undefined || it.y === undefined) continue;
      if (game.visible[idxOf(it.x, it.y)] !== 1) continue;
      nearbyObjects.push({
        key: it.id,
        x: it.x,
        y: it.y,
        glyph: it.glyph,
        color: it.color,
        arrow: dirArrow(it.x - p.x, it.y - p.y),
        label: it.name,
      });
    }
    for (let y = 0; y < mapDims.h; y++) {
      for (let x = 0; x < mapDims.w; x++) {
        const i = idxOf(x, y);
        if (game.visible[i] !== 1) continue;
        const k = game.tiles[i].kind;
        if (k === 'stairs_down' || k === 'stairs_up') {
          nearbyObjects.push({
            key: `stair-${x}-${y}`,
            x,
            y,
            glyph: k === 'stairs_down' ? '>' : '<',
            color: k === 'stairs_down' ? '#22d3ee' : '#fde047',
            arrow: dirArrow(x - p.x, y - p.y),
            label: k === 'stairs_down' ? 'Stairs Down' : game.depth === 0 ? 'Overworld Ridge' : 'Stairs Up',
          });
        } else if (game.tiles[i].container && !game.tiles[i].container!.opened) {
          nearbyObjects.push({
            key: `box-${x}-${y}`,
            x,
            y,
            glyph: '¤',
            color: '#fbbf24',
            arrow: dirArrow(x - p.x, y - p.y),
            label: `${DUNGEON_CONTAINER_META[(game.tiles[i].feature ?? 'chest') as DungeonContainerKind]?.name ?? 'Container'} (${isContainerForbidden(game, game.tiles[i]) ? 'owned' : 'unsearched'})`,
          });
        } else if (getHarvest(game.tiles[i])) {
          nearbyObjects.push({
            key: `plant-${x}-${y}`,
            x,
            y,
            glyph: '♣',
            color: '#84cc16',
            arrow: dirArrow(x - p.x, y - p.y),
            label: getHarvest(game.tiles[i])!.label,
          });
        }
      }
    }
  }

  const hoveredOw =
    game.viewMode === 'overworld' &&
    hoverTile &&
    hoverTile.x >= 0 &&
    hoverTile.y >= 0 &&
    hoverTile.x < OW_W &&
    hoverTile.y < OW_H
      ? game.overworld[owIdxOf(hoverTile.x, hoverTile.y)]
      : null;
  const focusOw = hoveredOw ?? currentOw;
  const owInfoStrip = (() => {
    if (!focusOw) return '';
    const tags: string[] = [];
    if (focusOw.landmarkId) tags.push('LANDMARK');
    else if (focusOw.biome === 'settlement') tags.push('SETTLEMENT');
    if (typeof focusOw.historicSiteSultanIdx === 'number' && (focusOw.historicSiteRevealed || focusOw.visited)) {
      tags.push('SULTAN SITE Ω');
    }
    const dx = focusOw.x - game.owX;
    const dy = focusOw.y - game.owY;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const status =
      steps === 0
        ? `HERE · Enter or click to descend${(game.roadCalm ?? 0) > 0 ? ` · road quiet for ${game.roadCalm} legs` : ''}`
        : `${steps} ${steps === 1 ? 'tile' : 'tiles'}${focusOw.visited ? ' (walked)' : ''}`;
    for (const m of getQuestMarkers(game)) if (m.x === focusOw.x && m.y === focusOw.y) tags.push(`QUEST: ${m.title}`);
    const tagStr = tags.length > 0 ? ` [${tags.join(' · ')}]` : '';
    const lost = Math.round(getOverworldLostChance(game, focusOw.biome, focusOw) * 100);
    const danger = `${HAZARD_TIER_LABELS[getOverworldHazardTier(focusOw.biome)]}${lost > 0 ? `, ${lost}% to get lost${isSandEdge(game, focusOw.x, focusOw.y) ? ' (edge of the sands)' : ''}` : ''}`;
    return `${getOverworldTileName(focusOw)}${tagStr} [${focusOw.x},${focusOw.y}] · ${danger} · ${status}`;
  })();

  const inspectedText =
    game.viewMode === 'overworld'
      ? owInfoStrip
      : lookCursor
        ? describeTile(game, lookCursor.x, lookCursor.y, true)
        : describeTile(game, p.x, p.y);

  // While aiming, the bar is an order form (action, target, range), never flavour text.
  const targetPrompt = (() => {
    if (game.viewMode !== 'local') return null;
    const aim = ((): { verb: string; detail: string; go: string; max?: number; min?: number; square?: boolean } | null => {
      if (targetingMissile) {
        const gun = getPlayerMissileWeapon(p);
        const kind = getMissileAmmoKind(gun);
        return { verb: 'FIRE', detail: `${gun?.name ?? 'No missile'} · ${shotsText(getShotsLeft(p, gun))} ${AMMO_LABELS[kind]}`, go: 'Fire' };
      }
      if (targetingAbility && isSkillId(targetingAbility)) {
        const sk = SKILL_DEFS[targetingAbility];
        return { verb: 'SKILL', detail: sk.name, go: 'Use', max: sk.active?.range, square: true };
      }
      if (targetingAbility) return { verb: 'USE', detail: MUTATION_DEFS[targetingAbility].name, go: 'Use' };
      if (targetingGrenadeId) {
        const g = p.inventory.find((i) => i.id === targetingGrenadeId);
        if (g?.corpse) return { verb: 'THROW', detail: `${g.name} · bait`, go: 'Throw', max: getCorpseThrowRange(g) };
        return { verb: 'THROW', detail: `${g?.name ?? 'Grenade'} · 3x3 blast`, go: 'Throw', max: 9 };
      }
      if (targetingSplashId) {
        const v = p.inventory.find((i) => i.id === targetingSplashId);
        if (!v || !isVesselItem(v)) return { verb: 'SPLASH', detail: 'Vessel missing', go: 'Splash' };
        const liq = v.liquidKind ? LIQUID_DEFS[v.liquidKind].label : 'Nothing';
        return VESSEL_DEFS[v.vesselKind].shatters
          ? { verb: 'THROW', detail: `${v.name} · ${liq} · 3x3 burst`, go: 'Throw', max: PHIAL_THROW_RANGE }
          : { verb: 'SPLASH', detail: `${liq} · one tile`, go: 'Splash', max: SPLASH_RANGE };
      }
      if (targetingPour) return { verb: 'POUR', detail: LIQUID_DEFS[targetingPour].label, go: 'Pour', max: 1, square: true };
      if (targetingVerb === 'charge') return { verb: 'CHARGE', detail: '+2PV', go: 'Charge', min: 2, max: 5, square: true };
      if (targetingVerb === 'juke') return { verb: 'JUKE', detail: 'Press a direction', go: '' };
      if (targetingVerb === 'dig') return { verb: 'DIG', detail: 'Press a direction to dig, smash or force-attack', go: '' };
      if (targetingVerb === 'lift') return { verb: 'LIFT', detail: 'Press a direction to pick a pocket', go: '' };
      if (targetingVerb === 'spray') return { verb: 'SPRAY', detail: 'Press a direction to wake what is there', go: '' };
      return null;
    })();
    if (!aim) return null;
    if (!lookCursor || !aim.go) return { ...aim, target: '', hp: '', range: '', bad: false };
    const dx = lookCursor.x - p.x;
    const dy = lookCursor.y - p.y;
    const seen = inBounds(lookCursor.x, lookCursor.y) && game.visible[idxOf(lookCursor.x, lookCursor.y)] === 1;
    const foe = seen && (dx || dy) ? game.enemies.find((e) => e.x === lookCursor.x && e.y === lookCursor.y) : undefined;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    // Same reach tests the engine applies: square for pour/charge, half-tile-padded circle for throws.
    const tooFar = aim.max !== undefined && (aim.square ? steps > aim.max : Math.hypot(dx, dy) > aim.max + 0.5);
    const tooNear = aim.min !== undefined && steps < aim.min;
    const shot = aimStyle && seen && (dx || dy) ? checkShot(game, p, lookCursor.x, lookCursor.y, aimStyle) : null;
    const spoiled = shot?.verdict === 'wall' || shot?.verdict === 'friend';
    const note = spoiled ? ` · ${shot.what} in the way` : shot?.verdict === 'foe' ? ` · hits ${shot.what} first` : '';
    const reach = aim.max === undefined ? '' : aim.min ? ` (${aim.min}-${aim.max})` : `/${aim.max}`;
    return {
      ...aim,
      target: !seen ? 'Out of sight' : foe ? foe.name : dx || dy ? 'Open tile' : 'Yourself',
      hp: foe ? `${foe.hp}/${foe.maxHp}` : '',
      range: `${aim.square ? steps : Math.round(Math.hypot(dx, dy))}${reach} tiles${note}`,
      bad: !seen || tooFar || tooNear || spoiled,
    };
  })();

  const terrainLoreAt = (x: number, y: number): string => {
    const t = game.tiles[idxOf(x, y)];
    return getTerrainLore({
      kind: t.kind,
      feature: t.feature,
      material: t.material,
      biome: currentOw?.biome,
      landmarkId: currentOw?.landmarkId,
      depth: game.depth,
      x,
      y,
      zoneKey: `${game.owX}:${game.owY}:${game.depth}`,
      liquidKind: t.liquid?.kind,
      fire: (t.fireTurns ?? 0) > 0,
      ice: (t.iceTurns ?? 0) > 0,
      normality: (t.normalityTurns ?? 0) > 0,
      isBecomingNook: t.isBecomingNook,
      isAscensionPylon: t.isAscensionPylon,
    });
  };
  // Lore for the Look/HERE line: the creature standing there, else the top item, else the ground itself.
  const inspectedLore = (() => {
    if (game.viewMode === 'overworld') {
      return focusOw ? getOverworldLore(focusOw.biome, focusOw.landmarkId, focusOw.x, focusOw.y) : '';
    }
    if (targetPrompt) return '';
    const at = lookCursor ?? { x: p.x, y: p.y };
    if (!inBounds(at.x, at.y)) return '';
    const i = idxOf(at.x, at.y);
    if (game.explored[i] !== 1) return '';
    if (game.visible[i] === 1) {
      const actor = at.x === p.x && at.y === p.y ? null : game.enemies.find((e) => e.x === at.x && e.y === at.y);
      if (actor) return getCreatureLore(actor.name, actor.faction, actor.isMerchant);
      const item = game.groundItems.find((it) => it.x === at.x && it.y === at.y);
      if (item) {
        return item.unidentified
          ? 'An artifact of unknown purpose. It could be anything, which is the problem.'
          : item.bookExcerpt || getItemLore(item.name, itemBlurb(item));
      }
    }
    return terrainLoreAt(at.x, at.y);
  })();

  /** Phase 22: the shared tab strip at the top of every character-window panel. Never wraps; scrolls sideways. */
  const renderCharTabs = () => (
    <div
      data-testid="tob-char-tabs"
      className="h-[24px] shrink-0 flex items-stretch border-b border-[#1f444f] bg-[#061115] text-[10px] font-bold uppercase tracking-[0.12em]"
    >
      <button
        type="button"
        title="Previous tab ([)"
        onClick={() => cycleCharTab(-1)}
        className="px-2 shrink-0 border-r border-[#1f444f] text-[#7fa4ad] hover:text-white hover:bg-[#10282f] cursor-pointer"
      >
        [ ‹
      </button>
      <div
        ref={charTabStripRef}
        className="flex-1 min-w-0 flex items-stretch overflow-x-auto overflow-y-hidden whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CHAR_TABS.map((t) => {
          const active = charTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-char-tab={t.id}
              data-active={active ? '1' : undefined}
              onClick={() => openCharTab(t.id)}
              className={`px-3 shrink-0 flex items-center gap-1.5 border-r border-[#1f444f] cursor-pointer ${
                active ? 'bg-[#10282f] text-white' : 'text-[#7fa4ad] hover:text-[#d7eef2] hover:bg-[#0b1d23]'
              }`}
              style={active ? { boxShadow: `inset 0 -2px 0 ${t.accent}` } : undefined}
            >
              <span style={active ? { color: t.accent } : undefined}>{t.label}</span>
              {t.hotkey && <span className="text-[9px] text-[#4a7c87] normal-case">{kc(t.hotkey)}</span>}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        title="Next tab (])"
        onClick={() => cycleCharTab(1)}
        className="px-2 shrink-0 border-l border-[#1f444f] text-[#7fa4ad] hover:text-white hover:bg-[#10282f] cursor-pointer"
      >
        › ]
      </button>
    </div>
  );

  const inspectTarget = game.viewMode === 'local' ? lookCursor ?? hoverTile : null;
  const inspectCardData = (() => {
    if (!inspectTarget || !inBounds(inspectTarget.x, inspectTarget.y)) return null;
    const ti = idxOf(inspectTarget.x, inspectTarget.y);
    const isVis = game.visible[ti] === 1;
    const isExp = game.explored[ti] === 1;
    if (!isExp) return null;
    const tile = game.tiles[ti];
    const actor = isVis
      ? inspectTarget.x === p.x && inspectTarget.y === p.y
        ? null
        : game.enemies.find((e) => e.x === inspectTarget.x && e.y === inspectTarget.y) ?? null
      : null;
    const items = isVis
      ? game.groundItems.filter((it) => it.x === inspectTarget.x && it.y === inspectTarget.y)
      : [];
    const isInteresting =
      Boolean(actor) ||
      items.length > 0 ||
      tile.kind === 'shrine' ||
      Boolean(tile.isBecomingNook) ||
      (tile.fireTurns ?? 0) > 0 ||
      (tile.forceWallTurns ?? 0) > 0 ||
      (tile.gasTurns ?? 0) > 0 ||
      Boolean(tile.liquid);
    if (!lookCursor && !isInteresting) return null;
    return { x: inspectTarget.x, y: inspectTarget.y, tile, actor, items, isVis };
  })();

  const inspectCardSide = inspectCardData ? pickInspectCardSide(inspectCardData.x, p.x, camera) : 'right';

  const dominationStatus = getDominationStatus(game);

  const effectRows = getEffectRows(game, kc('K'));
  const effectChips = effectRows.filter((r) => r.label);

  const clk = getTobTime(game.turn);
  const ambientTemp = getPlayerAmbientTemp(game);
  const heatStress = getPlayerHeatThirstMultiplier(game);
  const chilled = isPlayerChilled(game);
  const clockTip = [
    formatTobDate(clk),
    `${clk.phaseLabel} · ${clk.moonName}`,
    `Turn ${game.turn}`,
    ambientTemp !== null ? `Open-sky ambient ${ambientTemp}°` : 'Underground: no sun, no stars.',
    heatStress > 1.01 ? `Heat stress: thirst x${heatStress.toFixed(2)}` : '',
    chilled ? 'Chilled: no passive healing until warmer or insulated.' : '',
  ]
    .filter(Boolean)
    .join('\n');
  const bodyTemp = p.temp ?? 25;
  const moveSpeed = getActorMoveSpeed(p);
  const openQuests = (game.quests || []).filter((q) => !q.completed).length;
  const buildPoints =
    (p.attributePoints ?? 0) +
    (p.skillPoints ?? 0) +
    (p.genotype === 'mutant' ? (p.mutationPoints ?? 0) + (getRapidAdvanceChoices(game).length > 0 ? p.rapidAdvancePending ?? 0 : 0) : 0);

  return (
    <div
      className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col overflow-hidden select-none relative"
      data-terminal-crt={terminalCrt ? '1' : '0'}
    >
      {terminalCrt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-50"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.14) 0px, rgba(0, 0, 0, 0.14) 1px, transparent 1px, transparent 3px), radial-gradient(ellipse at center, transparent 58%, rgba(2, 6, 10, 0.42) 100%)',
          }}
        />
      )}
      {/* =====================================================================
          TOP TELEMETRY RIBBON (26px vitals + 22px attributes, effects & panel keys)
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-b border-[#244e59] flex flex-col">
        {/* Row 1: vitals. Only the name and the zone may shrink; nothing else is ever pushed off. */}
        <TobVitalsRibbon
          p={p} game={game} hpPct={hpPct} av={av} dv={dv} ma={ma} moveSpeed={moveSpeed} bodyTemp={bodyTemp}
          heatStress={heatStress} ambientTemp={ambientTemp} chilled={chilled} thirstColor={thirstColor}
          thirstLabel={thirstLabel} clk={clk} clockTip={clockTip} setShowPauseMenu={setShowPauseMenu}
          openEffects={openEffects}
        />

        {/* Row 2: attributes & load, status chips (overflow folds into +N), panel and action keys */}
        <TobAttributeBar
          p={p} carryWt={carryWt} carryCap={carryCap} effectChips={effectChips} openEffects={openEffects} game={game} kc={kc}
          applyUpdate={applyUpdate} showInventory={showInventory} toggleCharTab={toggleCharTab}
          showFactions={showFactions} showJournal={showJournal} openQuests={openQuests} showSkills={showSkills}
          buildPoints={buildPoints} showCampfire={showCampfire} setShowCampfire={setShowCampfire}
          showBand={showBand} setShowBand={setShowBand} showNook={showNook} setShowNook={setShowNook}
          lookCursor={lookCursor} targetPrompt={targetPrompt} setTargetingAbility={setTargetingAbility}
          setLookCursor={setLookCursor} autoExploring={autoExploring} setAutoExploring={setAutoExploring}
          takeStairs={takeStairs}
        />
      </div>

      {/* =====================================================================
          MIDDLE STAGE: MAIN TILE CANVAS (LEFT) + MINIMAP/NEARBY/LOG (RIGHT)
         ===================================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Main Playfield Canvas */}
        <div className="flex-1 min-w-0 h-full bg-[#040a0c] relative overflow-hidden flex items-center justify-center border-r border-[#244e59]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            onMouseMove={handleCanvasMouseMove}
            onMouseLeave={() => setHoverTile(null)}
            className="w-full h-full block cursor-crosshair"
          />
          <TobEffectsLayer game={game} camera={camera} motion={motionOn} redrawKey={viewportTick} />

          {/* Domination banner: always visible while piloting, so the player never forgets whose body this is */}
          {dominationStatus && !game.gameOver && (
            <div className="absolute top-2.5 left-2.5 z-10 w-[300px] bg-[#140a1c]/95 border border-[#e879f9] px-2.5 py-2 text-[11px] shadow-lg space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold uppercase tracking-wider text-[#f5d0fe] truncate" title={dominationStatus.hostName}>
                  Piloting: {dominationStatus.hostName}
                </span>
                <span className={`font-bold shrink-0 ${dominationStatus.turnsLeft <= 5 ? 'text-[#f87171]' : 'text-[#e879f9]'}`}>
                  {dominationStatus.golem ? '' : `${dominationStatus.turnsLeft}t`}
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between text-[10px] text-[#c9a8d6]">
                  <span>Your body</span>
                  <span>
                    HP <strong className="text-white">{dominationStatus.bodyHp}/{dominationStatus.bodyMaxHp}</strong>
                  </span>
                </div>
                <div className="w-full h-1.5 mt-0.5 bg-[#1b0c1e] border border-[#4a2757]">
                  <div
                    className="h-full bg-[#e879f9]"
                    style={{ width: `${Math.max(0, Math.min(100, Math.round((dominationStatus.bodyHp / Math.max(1, dominationStatus.bodyMaxHp)) * 100)))}%` }}
                  />
                </div>
                <div className="text-[10px] text-[#a98ab5] mt-0.5">
                  {dominationStatus.golem ? 'Aboard, behind the hatch. Nothing reaches it there.' : `${dominationStatus.painLeft} more damage to it breaks the tether`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => applyUpdate((prev) => performReleaseDomination(prev))}
                className="w-full py-1 bg-[#2b1240] hover:bg-[#3f1b5e] border border-[#e879f9] text-[10px] font-bold uppercase text-[#fae8ff] cursor-pointer"
              >
                {dominationStatus.golem ? 'Climb out [R]' : 'Return to your body [R]'}
              </button>
            </div>
          )}

          {!game.gameOver && <TobPrecogBar game={game} applyUpdate={applyUpdate} />}

          {/* Floating Qud Inspect Card (Hover or Look) */}
          {inspectCardData && !game.gameOver && !showInventory && !showFactions && !showJournal && !showSkills && !showAfflictions && !showLog && !showCampfire && !showNook && !showBand && !tradeNpc && !talkNpc && !openBox && (
            <TobInspectCard
              inspectCardSide={inspectCardSide} dominationStatus={dominationStatus}
              inspectCardData={inspectCardData} game={game} p={p} kc={kc} itemBlurb={itemBlurb}
              terrainLoreAt={terrainLoreAt}
            />
          )}

          {/* System / Pause Menu Modal */}
          {showPauseMenu && !game.gameOver && (
            <TobPauseMenu
              setShowPauseMenu={setShowPauseMenu} cloudEnabled={cloudEnabled} cloudHandle={cloudHandle}
              setCloudHandle={setCloudHandle} cloudBusy={cloudBusy} handleCloudPush={handleCloudPush}
              handleCloudPull={handleCloudPull} cloudStatus={cloudStatus} bgmVol={bgmVol}
              updateBgmVol={updateBgmVol} sfxVol={sfxVol} updateSfxVol={updateSfxVol}
              toggleMotion={toggleMotion} motionOn={motionOn} toggleTerminalCrt={toggleTerminalCrt} terminalCrt={terminalCrt} setShowControlsGuide={setShowControlsGuide}
              game={game} setSaveMeta={setSaveMeta} setPhase={setPhase} onExit={onExit}
            />
          )}

          {/* First-run tips: shown once per device, on the first turn of a new pilgrim */}
          {showFirstTips && !game.gameOver && (
            <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-40 p-4" onClick={dismissFirstTips}>
              <div
                className="w-full max-w-[520px] max-h-full flex flex-col bg-[#08151a] border border-[#2f6370] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-3 py-1.5 border-b border-[#1f444f] flex items-center justify-between shrink-0">
                  <span className="text-xs font-bold tracking-[0.14em] text-[#fde047]">FIRST STEPS IN TOB</span>
                  <button
                    type="button"
                    onClick={dismissFirstTips}
                    className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC]
                  </button>
                </div>
                <div className="px-3 py-2.5 space-y-2 text-[11px] leading-snug text-[#d7eef2] overflow-y-auto">
                  {([
                    ['WASD', 'Walk, or click a tile to walk there. Bump people to talk and trade; bump enemies to strike.'],
                    ['J', 'Open your journal. Someone in town has work for you, and it names them. It also lists your road kit: what to own before a long road, and who here sells it.'],
                    ['M', 'Leave for the overworld from any surface zone, then press Enter to explore where you stand.'],
                    ['O', 'Auto-explore. It gathers what nobody owns, searches chests, and halts when danger appears. > walks you to stairs you have seen.'],
                    ['`', 'Rest until healed. Backspace lists every place you know and walks you there.'],
                    ['L', 'Look before you fight. Every creature shows a threat rating against you as you stand. From the worst, walk away: break its line of sight, and it only goes to where it last saw you.'],
                    ['X', 'Fire a missile weapon. Slugs pierce shells that turn a blade, so save them for armoured foes.'],
                  ] as const).map(([k, text]) => (
                    <div key={k} className="flex gap-2.5">
                      <span className="w-10 shrink-0 text-right font-bold text-[#fde047]">{k}</span>
                      <span>{text}</span>
                    </div>
                  ))}
                  <div className="border-t border-[#1f444f] pt-2 text-[#9ec2cb]">
                    Water is both your drink and your coin. Dunes and river banks are the gentlest ground;
                    kiln ruins, mountains and fungal marshes kill the unready. Cross sands by day, along their edges.
                  </div>
                </div>
                <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
                  <span>[?] All controls</span>
                  <span>[ENTER] Begin · [ESC] Close</span>
                </div>
              </div>
            </div>
          )}

          {/* Destinations: walk or travel to a known place */}
          {showDestinations && !game.gameOver && (
            <TobDestinationsWindow game={game} setShowDestinations={setShowDestinations} travelTo={travelTo} />
          )}

          {/* Remap Keys */}
          {showRemap && (
            <TobRemapWindow
              setShowRemap={setShowRemap} setBindingAction={setBindingAction} saveKeymap={saveKeymap}
              bindingAction={bindingAction} keymap={keymap} kc={kc}
            />
          )}

          {/* Controls & Keybinds Guide Modal */}
          {showControlsGuide && (
            <TobControlsGuide
              setShowControlsGuide={setShowControlsGuide} keymap={keymap} setBindingAction={setBindingAction}
              setShowRemap={setShowRemap}
            />
          )}

          {/* Ascension Pylon 3-Choice Modal (Act II Climax) */}
          {game.pylonPromptOpen && !game.gameOver && <TobPylonWindow game={game} applyUpdate={applyUpdate} keyRef={pylonKeyRef} />}

          {game.verdictPromptOpen && !game.gameOver && (
            <TobVerdictWindow game={game} applyUpdate={applyUpdate} />
          )}

          {game.sump?.verdict && !game.sump.verdictCardClosed && !game.gameOver && !game.verdictPromptOpen && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
              <div className="w-[500px] bg-[#09161b] border-2 border-[#38bdf8] p-6 text-center shadow-2xl">
                <div className="text-xs tracking-[0.28em] text-[#7dd3fc] uppercase mb-1">Act III · The Aquifer’s Reply</div>
                <div className="text-2xl font-bold text-[#e0f2fe] tracking-[0.12em] mb-3">{VERDICT_TITLES[game.sump.verdict]}</div>
                <div className="text-sm text-[#e4f1f3] mb-4">
                  {VERDICT_SUMMARY[getVerdictOutcomeOf(game, game.sump.verdict)]}
                </div>
                <ul className="text-[11px] text-left text-[#bfe3ea] mb-4 space-y-1 border-t border-[#1f444f] pt-2">
                  {getVerdictConsequences(getVerdictOutcomeOf(game, game.sump.verdict), Boolean(game.fugitive)).map((line) => (
                    <li key={line}>· {line}</li>
                  ))}
                </ul>
                <div className="text-xs text-[#92b8c2] mb-5">
                  Level {p.level} &middot; Turn {game.turn} &middot; Water: {p.waterDrams}$
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => applyUpdate((prev) => performDismissVerdictCard(prev))}
                    className="px-4 py-2 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] text-[#bbf7d0] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Continue Delving
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('CHARGEN')}
                    className="px-4 py-2 bg-[#2b220c] hover:bg-[#403212] border border-[#facc15] text-[#fef08a] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    New Pilgrim
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Death Overlay */}
          {game.victory && !game.victoryDismissed && !game.gameOver && (
            <TobVictoryWindow game={game} p={p} applyUpdate={applyUpdate} setPhase={setPhase} />
          )}

          {game.gameOver && (
            <TobGameOverWindow
              game={game} p={p} setGame={setGame} setLookCursor={setLookCursor}
              setTargetingAbility={setTargetingAbility} setTargetingMissile={setTargetingMissile}
              setTargetingGrenadeId={setTargetingGrenadeId} setTargetingPour={setTargetingPour}
              setTargetingSplashId={setTargetingSplashId} setAutoExploring={setAutoExploring}
              setPhase={setPhase} onExit={onExit}
            />
          )}

          {/* Trade & Water Ritual Modal */}
          {tradeNpc && tradeQuote && !game.gameOver && (
            <TobTradeWindow
              tradeNpc={tradeNpc} game={game} p={p} tradeQuote={tradeQuote} setGame={setGame}
              applyUpdate={applyUpdate} tradeStock={tradeStock} groupItems={groupItems}
              tradeGroupHead={tradeGroupHead} stagedBuyIds={stagedBuyIds} toggleTradeItem={toggleTradeItem}
              itemBlurb={itemBlurb} carryWt={carryWt} carryCap={carryCap} stagedSellIds={stagedSellIds}
              itemStatLine={itemStatLine} clearTradeOffer={clearTradeOffer}
              confirmTradeOffer={confirmTradeOffer}
            />
          )}

          {/* Campfire Cooking & Utility Flasks Modal */}
          {showCampfire && !game.gameOver && (
            <TobCampfireWindow
              game={game} p={p} cookIngA={cookIngA} cookIngB={cookIngB} setShowCampfire={setShowCampfire}
              applyUpdate={applyUpdate} kc={kc} setCookIngA={setCookIngA} setCookIngB={setCookIngB}
              beginPourTargeting={beginPourTargeting}
            />
          )}

          {/* Phase 23: dialogue card (trade opens from it) */}
          {talkNpc && !tradeNpc && !game.gameOver && (
            <TobTalkCard
              game={game}
              npc={talkNpc}
              applyUpdate={applyUpdate}
              onClose={() => setGame(performEndTalk)}
              keyRef={talkKeyRef}
              portrait={(a, size) => <ActorPortrait actor={a} size={size} />}
            />
          )}

          {/* Phase 23: container window */}
          {openBox && !talkNpc && !tradeNpc && !game.gameOver && (
            <TobContainerWindow
              key={`${openBox.x},${openBox.y}`}
              game={game}
              box={openBox}
              applyUpdate={applyUpdate}
              onClose={() => setGame(performCloseContainer)}
              keyRef={boxKeyRef}
              statLine={itemStatLine}
              blurb={itemBlurb}
              pack={packItems}
              danger={hasVisibleHostile(game)}
            />
          )}

          {/* Becoming Nook Surgical Modal */}
          {showBand && !game.gameOver && (
            <TobCompanionWindow
              game={game}
              applyUpdate={applyUpdate}
              onClose={() => setShowBand(false)}
              keyRef={bandKeyRef}
              openKey={kc("'")}
              holdKey={kc(';')}
              portrait={(a, size) => <ActorPortrait actor={a} size={size} />}
              statLine={itemStatLine}
              blurb={itemBlurb}
              pack={packItems}
            />
          )}

          {showNook && !game.gameOver && (
            <TobNookWindow setShowNook={setShowNook} p={p} applyUpdate={applyUpdate} />
          )}

          {/* Weapon Skills & Stances Modal */}
          {showSkills && !game.gameOver && (
            <TobSkillsTab
              p={p} setShowSkills={setShowSkills} renderCharTabs={renderCharTabs} applyUpdate={applyUpdate}
              game={game} vowConfirm={vowConfirm} setVowConfirm={setVowConfirm}
            />
          )}

          {/* Sultan Chronicle & Quests Modal */}
          {showJournal && !game.gameOver && (
            <TobJournalTab
              game={game} p={p} setAbandonConfirmId={setAbandonConfirmId} setShowJournal={setShowJournal}
              travelTo={travelTo} applyUpdate={applyUpdate} renderCharTabs={renderCharTabs}
              journalView={journalView} abandonConfirmId={abandonConfirmId}
            />
          )}

          {showFactions && !game.gameOver && (
            <TobReputationTab game={game} setShowFactions={setShowFactions} renderCharTabs={renderCharTabs} applyUpdate={applyUpdate} />
          )}

          {showAfflictions && !game.gameOver && (
            <TobAfflictionsTab close={() => setShowAfflictions(false)} renderCharTabs={renderCharTabs} rows={effectRows} focusKey={effectFocus} />
          )}

          {/* Phase 22: Message Log tab of the character window: the whole kept log, stamped with day and hour. */}
          {showLog && !game.gameOver && (
            <TobLogTab
              setShowLog={setShowLog} renderCharTabs={renderCharTabs} game={game} logModalRef={logModalRef}
            />
          )}

          {showInventory && !game.gameOver && (
            <TobInventoryTab
              p={p} packCategory={packCategory} itemBlurb={itemBlurb} game={game}
              fillVesselAction={fillVesselAction} drinkVessel={drinkVessel} drinkConfirmId={drinkConfirmId}
              pourVesselAction={pourVesselAction} beginSplashTargeting={beginSplashTargeting}
              itemPrimaryLabel={itemPrimaryLabel} doItemPrimary={doItemPrimary} canScrap={canScrap}
              applyUpdate={applyUpdate} setInvFollowId={setInvFollowId} carryWt={carryWt} carryCap={carryCap}
              setShowInventory={setShowInventory} renderCharTabs={renderCharTabs} setInvTab={setInvTab}
              invTab={invTab} invPane={invPane} setInvPane={setInvPane} equipRows={equipRows} av={av} dv={dv}
              ma={ma} weaponsTitle={weaponsTitle} weapons={weapons} bodyRegions={bodyRegions} eqIdx={eqIdx}
              setInvEquipIdx={setInvEquipIdx} openItemPopup={openItemPopup} openSwap={openSwap}
              beginGrenadeTargeting={beginGrenadeTargeting} packRows={packRows} pkIdx={pkIdx}
              packCollapsed={packCollapsed} setInvPackIdx={setInvPackIdx} togglePackSection={togglePackSection}
              itemStatLine={itemStatLine} cursorPart={cursorPart} cursorItem={cursorItem} cursorRow={cursorRow}
              tkIdx={tkIdx} setInvTinkerIdx={setInvTinkerIdx} blueprints={blueprints} rustedGear={rustedGear}
              popupItem={popupItem} swapPart={swapPart} popupActions={popupActions} invPopupIdx={invPopupIdx}
              closeItemPopup={closeItemPopup} popupPart={popupPart} invPopupMode={invPopupMode}
              popupModRows={popupModRows} setInvPopupIdx={setInvPopupIdx} setInvPopupMode={setInvPopupMode}
              invNoteDraft={invNoteDraft} setInvNoteDraft={setInvNoteDraft}
              saveItemNote={(itemId, raw) => {
                applyUpdate((prev) => performSetItemNote(prev, itemId, raw));
                setInvPopupMode('actions');
              }}
              runPopupAction={runPopupAction} setInvSwapPartId={setInvSwapPartId} swapOptions={swapOptions}
              swIdx={swIdx} setInvSwapIdx={setInvSwapIdx} applySwap={applySwap}
            />
          )}
        </div>

        {/* RIGHT SIDEBAR (256px: Minimap + Nearby Objects + Message Log). The overworld map takes the whole width. */}
        {game.viewMode === 'local' && (
          <TobSidebar
            game={game} minimapRef={minimapRef} nearbyObjects={nearbyObjects}
            setShowDestinations={setShowDestinations} travelTo={travelTo} openCharTab={openCharTab}
            logContainerRef={logContainerRef}
          />
        )}
      </div>

      {/* =====================================================================
          BOTTOM: INSPECT / TARGET PROMPT + ACTION DOCK
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-t border-[#244e59] flex flex-col">
        {/* Inspect line, or a structured prompt while aiming; weapon readout on the right (20px) */}
        <TobInspectLine
          targetPrompt={targetPrompt} game={game} applyUpdate={applyUpdate} inspectedLore={inspectedLore}
          inspectedText={inspectedText} lookCursor={lookCursor} weaponsTitle={weaponsTitle} weapons={weapons}
        />

        {/* Action bar (Phase 15): fixed two-row grid of identical cells, see TobActionBar. */}
        <TobActionCells
          game={game} p={p} targetingVerb={targetingVerb} targetingAbility={targetingAbility}
          beginTargeting={beginTargeting} beginSkill={beginSkill} barPage={barPage} turnBar={() => setBarPage((n) => n + 1)} applyUpdate={applyUpdate} autoAttacking={autoAttacking}
          toggleAutoAttack={toggleAutoAttack} kc={kc} targetingMissile={targetingMissile}
          beginMissileTargeting={beginMissileTargeting} triggerChargeVerb={triggerChargeVerb}
          triggerJukeVerb={triggerJukeVerb} triggerDisarmVerb={triggerDisarmVerb}
        />
      </div>
    </div>
  );
};

export default CavernsOfTobScreen;
