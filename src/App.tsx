/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, type JSX } from 'react';

import MapScreen from './components/MapScreen';
import { TalismanEye, BattleTransitionOverlay, SmokeTransitionOverlay } from './components/TransitionOverlays';
import { isCardNamed, getStageBgClass, applyBegottenStamp, buildStrikeTargets, isLeftFacingCard, calculateGrade, isStarterDraftEligible, getBaseSigilCount, hasMoreSigilsThanOriginal, getBloodToBoneCost, getBoneToBloodCost, canAnvilBloodToBone, canAnvilHollow } from './engine/gameRules';
export { getStageBgClass };
import CardView, { type RenderCardOptions } from './components/CardView';
import ActWeather from './components/ActWeather';
import ActCutscene from './components/ActCutscene';
import DuelTelemetryBanner, { BloodBankVessel, BoneOssuaryPlaque } from './components/DuelTelemetryBanner';
import BloodRunnelGauge from './components/BloodRunnelGauge';
import { TribeAttackVfx, resolveTribeAttackStyle, type TribeStrikeEvent } from './components/TribeAttackVfx';
import { ItemVfxOverlay, type ItemVfxEvent, type ItemVfxKind } from './components/ItemVfxOverlay';
import {
  StageDepthPlaque,
  EffigySpecimenTag,
  EffigyInspectionPlaque,
  RitualSlateButton,
  RitualCardDeck,
  SigilInspectionModal,
  RitualReliquaryShell,
  RitualBrassSlider,
} from './components/BattleFlankUI';
import DevMenuScreen from './components/DevMenuScreen';
import GameOverScreen from './components/GameOverScreen';
import SplashScreen from './components/SplashScreen';
import DeckSelectScreen from './components/DeckSelectScreen';
import EventScreens from './components/EventScreens';
import { ActMapData, MapNode, generateActMap, getBossForAct, getOrInitBossOrder } from './data/mapGenerator';
import {
  RITUAL_VOWS,
  RITUAL_VOW_MAP,
  createSeededRng,
  generateRandomSeed,
  normalizeSeed,
  type VowId,
} from './utils/seededRng';

import {
  Skull,
  Flame,
  Sparkles,
  RefreshCw,
  Search,
  BookOpen,
  Wrench,
  X,
  Volume2,
  VolumeX,
  Shield,
  Zap,
  Award,
  ChevronRight,
  Eye,
  Info,
  ChevronDown,
  Layers,
  HelpCircle,
  RotateCcw,
  Menu,
  Bell
} from 'lucide-react';

import {
  Tribe,
  CardInstance,
  TRIBE_ICONS,
  CardDef,
  Totem,
  GamePhase,
  ScreenState,
  RunStats,
  BossType,
  BossCombatState,
  BASE,
  discordGif,
  toAssetSlug,
  getCardArtUrl,
  CARD_ART_OFFSETS,
  getSigilArtUrl,
  getBackgroundUrl,
  getArenaBackground,
  getScreenBgStyle,
  SIGIL_MAPPING,
  SIGIL_DESCRIPTIONS,
  TOKEN_SQUIRREL,
  TOKEN_RABBIT,
  TOKEN_CHIME,
  TOKEN_DAM,
  TOKEN_TAIL,
  TOKEN_VERTIBRAE,
  getTutorialDialoguePosition,
  TRIBE_EMBROIDERY,
  TOKEN_PELT,
  TOKEN_BEE,
  CARD_STONE_WALL,
  CARD_FELLED_TREE,
  CARD_GRIZZLY,
  MAIN_DECK_POOL,
  ALL_CARD_LOOKUP,
  CARD_FLAMING_SKELETON,
  ItemId,
  ItemDef,
  ALL_ITEMS,
  BOSS_EXCLUSIVE_CARDS,
  preloadCoreAssets,
  EvolutionTarget,
  EVOLUTION_MAP,
  WOODCARVER_BOSS_TOTEM_SIGILS,
  ENEMY_EXCLUDED_CARD_NAMES,
  ENEMY_MAIN_DECK_POOL,
  EVENT_EXCLUDED_CARD_NAMES,
  EVENT_CARD_POOL,
  RARE_CARD_POOL,
  BossDialogueSet,
  BOSS_DIALOGUES,
  generateCardId,
  cloneCard,
  transformAmorphous,
  applyPlayerTotem
, getCardDisplayName, getSigilDisplayName , cardMatchesTribe , ITEM_ART_FILES } from './data/gameData';

// --- Built-in Chiptune Audio Synthesizer ---


import { ChiptuneAudio, playSound, getAudioEngine, type SoundEffectType } from './audio/ChiptuneAudio';
import {
  evaluateArchiveAchievements,
  loadArchive,
  recordArchiveMilestone,
  recordBossVictory,
  recordDiscoveredCards,
  recordRunCompletion,
  resetArchive,
  type PersistentArchive,
} from './data/archive';
import { isAscendedArchive } from './data/achievements';
import AchievementToast, { toToastPayload, type AchievementToastPayload } from './components/AchievementToast';
import { ArchiveModal } from './components/ArchiveModal';
const chiptuneAudio = ChiptuneAudio;


// --- Diegetic Talisman Watcher Eye (Tracks Cursor via Direct DOM Transform) ---
const DISCORD_LOCK = {
  salt: "cce1168b088e90691675f91b195bfab1",
  iv: "c665a153f1cd6939973c66d5",
  data: "2ca5dfac6d42da6d5dea6ad952b9e0b42a5bb4a31e128b766ee46e35fef657d2cbd4988663839372d713b34b533b91a6ec078b68e4c3d701"
};

async function unlockSecretUrl(passcode: string): Promise<string | null> {
  try {
    const fromHex = (hex: string) => new Uint8Array(hex.match(/.{1,2}/g)!.map(byte => parseInt(byte, 16)));
    const enc = new TextEncoder();
    const salt = fromHex(DISCORD_LOCK.salt);
    const iv = fromHex(DISCORD_LOCK.iv);
    const data = fromHex(DISCORD_LOCK.data);

    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(passcode),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    const key = await window.crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const decrypted = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      data
    );

    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}

export default function App() {
  // Preload all art and backgrounds generated at build time
  useEffect(() => {
    fetch('/asset-manifest.json')
      .then(res => res.json())
      .then((files: string[]) => {
        files.forEach(file => {
          const img = new Image();
          img.src = file.startsWith('/') ? file : `/${file}`;
        });
      })
      .catch(() => {});
  }, []);

  // --- Game Flow & Navigation ---
  const [screen, setScreenRaw] = useState<ScreenState>('SPLASH');
  const [logs, setLogs] = useState<string[]>(['> System initialized. Awaiting lineage selection...']);
  const [showPauseMenu, setShowPauseMenu] = useState<boolean>(false);
  const [actCutscene, setActCutscene] = useState<number | null>(null);
  const [archive, setArchive] = useState<PersistentArchive>(() => loadArchive());
  const isForcedDevBossRef = useRef<boolean>(false);
  const [devConfirmWipeArchive, setDevConfirmWipeArchive] = useState<boolean>(false);
  const [archiveModalTab, setArchiveModalTab] = useState<'COMPENDIUM' | 'LEDGER' | null>(null);
  const recordedGameOverRef = useRef<boolean>(false);
  const [selectedLineage, setSelectedLineage] = useState<string | null>(null);
  const [showAudioSettings, setShowAudioSettings] = useState<boolean>(false);
  const chiptuneAudio = ChiptuneAudio;
  const [previousScreen, setPreviousScreen] = useState<ScreenState>('DUEL');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  // --- Cryptographic Discord Gate State ---
  const [showDiscordPrompt, setShowDiscordPrompt] = useState(false);
  const [discordInput, setDiscordInput] = useState('');
  const [discordError, setDiscordError] = useState(false);
  const [unlockedDiscordUrl, setUnlockedDiscordUrl] = useState<string | null>(() => {
    return sessionStorage.getItem('sacrificial_discord_unlocked');
  });

  const [showDevTools, setShowDevTools] = useState(false);
  const [devTapCount, setDevTapCount] = useState(0);
  const devTapTimerRef = useRef<number | null>(null);

  const handleSecretDevTap = () => {
    if (devTapTimerRef.current) clearTimeout(devTapTimerRef.current);
    const nextCount = devTapCount + 1;
    if (nextCount >= 5) {
      setShowDevTools(prev => !prev);
      setDevTapCount(0);
    } else {
      setDevTapCount(nextCount);
      devTapTimerRef.current = window.setTimeout(() => setDevTapCount(0), 2000);
    }
  };
  const handleDiscordClick = (e: React.MouseEvent) => {
    if (unlockedDiscordUrl) return;
    e.preventDefault();
    setShowDiscordPrompt(true);
  };

  const handleAttemptUnlock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const url = await unlockSecretUrl(discordInput.trim());
    if (url) {
      setUnlockedDiscordUrl(url);
      sessionStorage.setItem('sacrificial_discord_unlocked', url);
      setShowDiscordPrompt(false);
      setDiscordError(false);
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      setDiscordError(true);
      setDiscordInput('');
    }
  };

  // Atmospheric Occult Black Smoke Transition State
  const screenStageRef = useRef<HTMLDivElement>(null);
  const prevScreenRef = useRef<ScreenState>('SPLASH');
  const [smokePhase, setSmokePhase] = useState<'IDLE' | 'IN' | 'OUT'>('IDLE');
  const [battleWipePhase, setBattleWipePhase] = useState<'IDLE' | 'IN' | 'OUT'>('IDLE');
  const [menuFadingOut, setMenuFadingOut] = useState<boolean>(false);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const battleWipeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastBattleWipeAtRef = useRef<number>(0);
  const menuFadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerBattleWipe = useCallback(() => {
    const now = Date.now();
    if (now - lastBattleWipeAtRef.current < 900) return;
    lastBattleWipeAtRef.current = now;

    if (battleWipeTimerRef.current) clearTimeout(battleWipeTimerRef.current);
    setBattleWipePhase('IN');
    triggerSfx('whoosh');
    battleWipeTimerRef.current = setTimeout(() => {
      setBattleWipePhase('OUT');
      battleWipeTimerRef.current = setTimeout(() => {
        setBattleWipePhase('IDLE');
      }, 380);
    }, 300);
  }, []);

  const isMenuScreen = (s: ScreenState) =>
    s === 'VIEW_DECK' || s === 'DEV_MENU' || s === 'EVENT_HOARDER_SEARCH';

  const setScreen = useCallback((next: ScreenState | ((prev: ScreenState) => ScreenState)) => {
    const current = prevScreenRef.current;
    const nextVal = typeof next === 'function' ? next(current) : next;
    if (nextVal === current) return;

    // Save previous screen only when leaving active gameplay
    if (!isMenuScreen(current)) {
      setPreviousScreen(current);
    }

    // Closing a menu back to gameplay: fade out before unmounting
    if (isMenuScreen(current) && !isMenuScreen(nextVal)) {
      setMenuFadingOut(true);
      if (menuFadeTimerRef.current) clearTimeout(menuFadeTimerRef.current);
      menuFadeTimerRef.current = setTimeout(() => {
        setMenuFadingOut(false);
        prevScreenRef.current = nextVal;
        setScreenRaw(nextVal);
      }, 200);
      return;
    }

    const isConsecutiveDuel = current === 'DUEL' && nextVal === 'DUEL';
    const isSplash = nextVal === 'SPLASH';
    const isMenuTransition = isMenuScreen(current) || isMenuScreen(nextVal);

    // Suppress heavy transition for fast menus or splash screen
    if (!isConsecutiveDuel && !isSplash && !isMenuTransition) {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);

      // Phase 1 (320ms): Volumetric smoke crossfade inward
      setSmokePhase('IN');
      triggerSfx('whoosh');

      transitionTimerRef.current = setTimeout(() => {
        // Phase 2: Mount new screen behind peak smoke veil
        prevScreenRef.current = nextVal;
        setScreenRaw(nextVal);

        // Phase 3 (80ms): Brief settle before dissipating
        transitionTimerRef.current = setTimeout(() => {
          setSmokePhase('OUT');

          // Phase 4 (380ms): Smoke lifts and clears
          transitionTimerRef.current = setTimeout(() => {
            setSmokePhase('IDLE');
          }, 380);
        }, 80);
      }, 320);
    } else {
      if (isConsecutiveDuel) {
        triggerBattleWipe();
      }
      setSmokePhase('IDLE');
      prevScreenRef.current = nextVal;
      setScreenRaw(nextVal);
    }
  }, [triggerBattleWipe]);

  // --- Campaign / Run State ---
  const [hasCompletedTutorial, setHasCompletedTutorial] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sacrificial_scales_tutorial_done') === 'true';
    } catch {
      return true;
    }
  });
  const [isTutorialGlitching, setIsTutorialGlitching] = useState<boolean>(false);
  const [tutorialOutro, setTutorialOutro] = useState<{ won: boolean; tip: string } | null>(null);
  const [isTutorialDuel, setIsTutorialDuel] = useState<boolean>(false);
  const [dialogueQueue, setDialogueQueue] = useState<string[]>([]);
  const [dialogueTotalSteps, setDialogueTotalSteps] = useState<number>(1);
  const [tutorialSacrificeTriggered, setTutorialSacrificeTriggered] = useState<boolean>(false);
  const [tutorialQueueTriggered, setTutorialQueueTriggered] = useState<boolean>(false);
  const [tutorialTurn2Triggered, setTutorialTurn2Triggered] = useState<boolean>(false);
  const [encounter, setEncounter] = useState<number>(1);
  const [duelsCompleted, setDuelsCompleted] = useState<number>(0);
  const [stage, setStage] = useState<number>(1);
  const [level, setLevel] = useState<number>(1);
  const [currentStageName, setCurrentStageName] = useState<string>('Forgotten Graveyard');
  const [ouroborosBuffs, setOuroborosBuffs] = useState<number>(0);
  const [catSacrifices, setCatSacrifices] = useState<number>(0);
  const [startingBones, setStartingBones] = useState<number>(0);
  const startingBonesRef = useRef<number>(0);
  useEffect(() => {
    startingBonesRef.current = startingBones;
  }, [startingBones]);
  const [totemPieces, setTotemPieces] = useState<Array<{ type: 'head' | 'body'; value: string }>>([]);
  const [activeTotem, setActiveTotem] = useState<Totem>({ head: null, body: null });
  const [masterDeck, setMasterDeck] = useState<CardDef[]>([]);
  const masterDeckRef = useRef<CardDef[]>([]);
  const [consecutiveOneTurnWins, setConsecutiveOneTurnWins] = useState<number>(0);
  const [otkCooldown, setOtkCooldown] = useState<number>(0);
  const [permanentScaleDebuff, setPermanentScaleDebuff] = useState<number>(0);
  const [pendingBossGrizzlyWall, setPendingBossGrizzlyWall] = useState<boolean>(false);
  const [isGrizzlyShaking, setIsGrizzlyShaking] = useState<boolean>(false);
  const [grizzlyWallActiveInDuel, setGrizzlyWallActiveInDuel] = useState<boolean>(false);
  useEffect(() => {
    masterDeckRef.current = masterDeck;
  }, [masterDeck]);
  useEffect(() => {
  }, []);

  // Hidden Run Statistics Trackers
  const [runStats, setRunStats] = useState<RunStats>({
    bossesDefeated: 0,
    scaleDamageDealt: 0,
    scaleDamageTaken: 0,
    cardsSacrificed: 0,
    enemyCardsDestroyed: 0,
    grizzlyWallsSurvived: 0,
    clearedStages: 0,
    finalBossesDefeated: 0,
  });
  const runStatsRef = useRef<RunStats>(runStats);
  useEffect(() => {
    runStatsRef.current = runStats;
  }, [runStats]);

  // Visual-only trackers (preserves runStats and end-game scoring equations)
  const displayStage = (runStats?.bossesDefeated ?? 0) + 1;
  const displayDepth = (duelsCompleted % 6) + 1;

  // Boss Combat & Phase State
  const [bossState, setBossState] = useState<BossCombatState>({
    type: null,
    phase: 1,
    phase1CardsPlayed: 0,
    skipNextPlayerTurn: false,
    activeDialogue: null,
    bgHex: '#18181b',
    bgTransitionDuration: 0,
    isRitualComplete: false,
    ritualEndedVoluntarily: false,
  });

  // Calculate required scale damage to defeat opponent (base 5; 7 on run 2; 13 on run 3+)
  const getRequiredScaleWinDamage = useCallback((): number => {
    if (runStats.finalBossesDefeated >= 2) return 13;
    if (runStats.finalBossesDefeated === 1) return 7;
    return 5;
  }, [runStats.finalBossesDefeated]);

  // --- Duel Match State ---
  const [scale, setScale] = useState<number>(0); // player wins at >= getRequiredScaleWinDamage(), loses at <= -5
  const prevScaleRef = useRef<number>(scale);
  const [scaleRumble, setScaleRumble] = useState<boolean>(false);

  // --- Master Scaler & Calibrated Matrix Coordinate System (1280x720 reference) ---
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const [currentScale, setCurrentScale] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    }
    return 1;
  });
  const currentScaleRef = useRef<number>(1);

// --- Items System State ---
  const [items, setItems] = useState<(ItemId | null)[]>([
    'coin_purse',
    'magical_hat',
    'large_matchbook'
  ]);
  const [itemTargetMode, setItemTargetMode] = useState<ItemId | null>(null);
  const [itemTargetSourceSlot, setItemTargetSourceSlot] = useState<number | null>(null);
  const [crucifixUsedThisDuel, setCrucifixUsedThisDuel] = useState<boolean>(false);
  const [isAcornActive, setIsAcornActive] = useState<boolean>(false);
  const [dieModal, setDieModal] = useState<{ roll: number; count: number } | null>(null);
  const [isBoardShaking, setIsBoardShaking] = useState<boolean>(false);

  const updateScale = useCallback(() => {
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const scaleX = vw / 1280;
    const scaleY = vh / 720;
    const scale = Math.min(scaleX, scaleY);
    setCurrentScale(scale);
    currentScaleRef.current = scale;
    const container = document.getElementById('game-container');
    if (container) {
      container.style.setProperty('--active-scale', scale.toString());
    }
  }, []);

  useEffect(() => {
    updateScale();
    window.addEventListener('resize', updateScale);
    window.addEventListener('orientationchange', updateScale);
    window.visualViewport?.addEventListener('resize', updateScale);
    return () => {
      window.removeEventListener('resize', updateScale);
      window.removeEventListener('orientationchange', updateScale);
      window.visualViewport?.removeEventListener('resize', updateScale);
    };
  }, [updateScale]);

  // Unified Desktop & Mobile Hold-to-Drag State for Battle Hand -> Board Lanes
  const BATTLE_HOLD_TO_DRAG_MS = 260;
  const BATTLE_HOLD_CHARGE_SHOW_MS = 75;
  const BATTLE_HOLD_MOVE_TOLERANCE_PX = 14;
  const [battleDrag, setBattleDrag] = useState<{
    pointerId: number;
    cardIndex: number;
    card: CardDef;
    x: number;
    y: number;
    isTouch: boolean;
    hoveredLane: number | null;
    markedLanes: number[];
  } | null>(null);
  const [battleHold, setBattleHold] = useState<{
    cardIndex: number;
    x: number;
    y: number;
    isTouch: boolean;
  } | null>(null);
  const battleDragRef = useRef<{
    pointerId: number;
    cardIndex: number;
    card: CardDef;
    x: number;
    y: number;
    isTouch: boolean;
    hoveredLane: number | null;
    markedLanes: number[];
  } | null>(null);
  const pendingBattleDragRef = useRef<{
    pointerId: number;
    cardIndex: number;
    card: CardDef;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    isTouch: boolean;
    chargeTimer: number | null;
    holdTimer: number | null;
  } | null>(null);
  const suppressBattleClickRef = useRef<boolean>(false);
  const handlePlayerSlotClickRef = useRef<(laneIndex: number, specificHandIndex?: number) => void>(() => {});
  const handleBatchDragSacrificeRef = useRef<(cardIndex: number, markedLanes: number[], dropLane: number, summonAfter: boolean) => void>(() => {});
  const battleDragSnapshotRef = useRef<{
    playerBoard: (CardDef | null)[];
    blood: number;
    bones: number;
    sacrificedUnkillableCardIds: string[];
  }>({
    playerBoard: [null, null, null, null],
    blood: 0,
    bones: 0,
    sacrificedUnkillableCardIds: [],
  });

  const [phase, setPhase] = useState<GamePhase>('DRAW');
  const [turnNumber, setTurnNumber] = useState<number>(1);
  const [isAmpouleCracked, setIsAmpouleCracked] = useState<boolean>(false);
  const [shuntPulseId, setShuntPulseId] = useState<number>(0);
  const [shuntVentedOz, setShuntVentedOz] = useState<number>(0);
  const ampouleCrackedRef = useRef<boolean>(false);
  const lastShuntBurstTimeRef = useRef<number>(0);
  const shuntResetTimerRef = useRef<number | null>(null);
  const SQUIRREL_FREE_LIMIT = 13;
  const [squirrelsDrawnThisDuel, setSquirrelsDrawnThisDuel] = useState<number>(0);
  const squirrelsDrawnRef = useRef<number>(0);
  const [blood, setBlood] = useState<number>(0);
  const [bones, setBones] = useState<number>(0);
  const [hand, setHand] = useState<CardDef[]>([]);
  const [deck, setDeck] = useState<CardDef[]>([]);
  const [selectedHandIndex, setSelectedHandIndex] = useState<number | null>(null);
  const [playerBoard, setPlayerBoard] = useState<(CardDef | null)[]>([null, null, null, null]);
  const [enemyBoard, setEnemyBoard] = useState<(CardDef | null)[]>([null, null, null, null]);
  const [enemyQueue, setEnemyQueue] = useState<(CardDef | null)[]>([null, null, null, null]);
  const [damagedQueueLane, setDamagedQueueLane] = useState<number | null>(null);
  const [enemyWavesLeft, setEnemyWavesLeft] = useState<number>(2);
  const [enemyMaxDuelCards, setEnemyMaxDuelCards] = useState<number>(10);
  const [enemyCardsPlayed, setEnemyCardsPlayed] = useState<number>(0);
  const enemyCardsPlayedRef = useRef<number>(0);

  // Boss State
  const [isBossMatch, setIsBossMatch] = useState<boolean>(false);
  const [musicVol, setMusicVol] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('sacrificial_scales_music_vol');
      if (saved !== null) {
        const parsed = parseFloat(saved);
        if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
      }
    } catch {}
    return 0.3;
  });
  const [sfxVol, setSfxVol] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('sacrificial_scales_sfx_vol');
      if (saved !== null) {
        const parsed = parseFloat(saved);
        if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
      }
    } catch {}
    return 0.5;
  });
  const [liteMode, setLiteMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('thread_bones_lite_mode');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true;
  });
  const toggleLiteMode = () => {
    setLiteMode((prev) => {
      const next = !prev;
      try { localStorage.setItem('thread_bones_lite_mode', String(next)); } catch {}
      return next;
    });
  };
  const [bossPhase, setBossPhase] = useState<number>(1);
  const [bossPhaseBreaking, setBossPhaseBreaking] = useState<number | null>(null);
  const [activeItemVfx, setActiveItemVfx] = useState<ItemVfxEvent | null>(null);
  const itemVfxTimerRef = useRef<number | null>(null);
  const triggerItemVfx = useCallback(
    (kind: ItemVfxKind, opts?: Omit<ItemVfxEvent, 'id' | 'kind'>, durationMs: number = 960) => {
      if (itemVfxTimerRef.current) window.clearTimeout(itemVfxTimerRef.current);
      setActiveItemVfx({ id: Date.now() + Math.random(), kind, ...opts });
      const sfxMap: Record<ItemVfxKind, SoundEffectType> = {
        magical_hat_rabbit: 'item_hat_rabbit',
        magical_hat_stone: 'item_hat_stone',
        bone_lords_horn: 'item_bone_horn',
        joker_stamp: 'item_joker_stamp',
        large_matchbook: opts?.variant === 'stone_deflect' ? 'item_matchbook_stone' : 'item_matchbook_fire',
        coin_purse_bones: 'item_coin_purse',
        coin_purse_barter: 'item_coin_purse',
        bronze_crucifix_sever: 'item_crucifix_sever',
        bronze_crucifix_eclipse: 'item_crucifix_eclipse',
        bronze_crucifix_inert: 'item_crucifix_inert',
        loaded_die_roll: 'item_loaded_die',
        bronze_acorn: 'item_bronze_acorn',
      };
      playSound(sfxMap[kind]);
      itemVfxTimerRef.current = window.setTimeout(() => {
        setActiveItemVfx(null);
        itemVfxTimerRef.current = null;
      }, durationMs);
    },
    []
  );
  const [bossTotem, setBossTotem] = useState<{ class: Tribe; sigil: string } | null>(null);
  const [hasDefeatedWeaver, setHasDefeatedWeaver] = useState<boolean>(false);
  const [woodcarverClasses, setWoodcarverClasses] = useState<Tribe[]>([]);
  const [isPhaseTransition, setIsPhaseTransition] = useState<boolean>(false);
  const [bossIntroBanner, setBossIntroBanner] = useState<{
    type: 'BoneLord' | 'The Weaver' | 'Zealot' | 'The Begotten';
    eyebrow: string;
    subtitle: string;
    img: string;
    silhouette: string;
    accent: 'crimson' | 'violet' | 'amber' | 'emerald';
  } | null>(null);
  const bossIntroTimerRef = useRef<number | null>(null);
  const phaseTransitionResolveRef = useRef<(() => void) | null>(null);

  const dismissPhaseTransition = useCallback(() => {
    setIsPhaseTransition(false);
    if (phaseTransitionResolveRef.current) {
      const resolve = phaseTransitionResolveRef.current;
      phaseTransitionResolveRef.current = null;
      resolve();
    }
  }, []);

  const triggerBossIntroBanner = useCallback((bType: 'BoneLord' | 'The Weaver' | 'Zealot' | 'The Begotten') => {
    if (bossIntroTimerRef.current) {
      window.clearTimeout(bossIntroTimerRef.current);
      bossIntroTimerRef.current = null;
    }
    const base = import.meta.env.BASE_URL || './';
    const metaMap = {
      BoneLord: {
        eyebrow: 'Final Reckoning · Act IV',
        subtitle: 'Pitch-black eye sockets turn toward the runnel.',
        img: `${base}assets/text/bone-lord-final-boss.png`,
        silhouette: `${base}assets/props/bonelord.png`,
        accent: 'crimson' as const,
      },
      'The Weaver': {
        eyebrow: 'Act Boss · The Loom',
        subtitle: 'Hunched over sinew and burlap, threading your doom.',
        img: `${base}assets/text/weaver.png`,
        silhouette: `${base}assets/props/weaver.png`,
        accent: 'violet' as const,
      },
      Zealot: {
        eyebrow: 'Act Boss · The Steeple',
        subtitle: 'The Altar of the Old One remembers every drop spilled.',
        img: `${base}assets/text/zealot.png`,
        silhouette: `${base}assets/props/zealot.png`,
        accent: 'amber' as const,
      },
      'The Begotten': {
        eyebrow: 'Act Boss · The Rotary Press',
        subtitle: 'Wet ink and living caricatures spill across the slab.',
        img: `${base}assets/text/begotten.png`,
        silhouette: `${base}assets/props/begotten.png`,
        accent: 'emerald' as const,
      },
    };
    const m = metaMap[bType];
    setBossIntroBanner({ type: bType, ...m });
  }, []);
  const [isBloodMoonDropping, setIsBloodMoonDropping] = useState<boolean>(false);
  const [isOverkill, setIsOverkill] = useState<boolean>(false);
  // Non-boss victory: CONTINUE prompt on the board replaces the "Enemy Felled" modal
  const [battleWonAction, setBattleWonAction] = useState<(() => void) | null>(null);
  const [battleWonIsBoss, setBattleWonIsBoss] = useState<boolean>(false);
  const [zealotParalyzedBanner, setZealotParalyzedBanner] = useState<boolean>(false);

  useEffect(() => {
    if (!bossIntroBanner && !isPhaseTransition && !zealotParalyzedBanner) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        if (bossIntroBanner) {
          setBossIntroBanner(null);
        } else if (zealotParalyzedBanner) {
          setZealotParalyzedBanner(false);
          handleEndTurn(true);
        } else if (isPhaseTransition) {
          dismissPhaseTransition();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [bossIntroBanner, isPhaseTransition, zealotParalyzedBanner, dismissPhaseTransition]);
  useEffect(() => {
    if (!battleWonAction) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) battleWonAction();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [battleWonAction]);
  const [sacrificedUnkillableCardIds, setSacrificedUnkillableCardIds] = useState<string[]>([]);

  // Morsel stats passed to next played creature
  const [morselStats, setMorselStats] = useState<{ attack: number; health: number }>({ attack: 0, health: 0 });

  // Undo / backup snapshot for cancelling sacrifices before playing card
  const [backupState, setBackupState] = useState<{
    playerBoard: (CardDef | null)[];
    blood: number;
    bones: number;
    hand: CardDef[];
    morselStats: { attack: number; health: number };
  } | null>(null);

  // --- Modals & Inspect Views ---
  const [modalAlert, setModalAlert] = useState<{
    title: string;
    message: string;
    eyebrow?: string;
    previewCard?: CardDef | null;
    isWin?: boolean;
    btnText: string;
    onAction: () => void;
  } | null>(null);

  const [selectedDeckCardDetail, setSelectedDeckCardDetail] = useState<CardDef | null>(null);
  const [sigilDetailModal, setSigilDetailModal] = useState<{ name: string; desc: string } | null>(null);

  // Draft State
  const [draftPlayerDeck, setDraftPlayerDeck] = useState<CardDef[]>([]);
  const [draftTradePool, setDraftTradePool] = useState<(CardDef | null)[]>([]);
  const [draftTradesLeft, setDraftTradesLeft] = useState<number>(2);
  const [draftSelectedDeckIdx, setDraftSelectedDeckIdx] = useState<number | null>(null);
  const [draftSelectedTradeIdx, setDraftSelectedTradeIdx] = useState<number | null>(null);
  const [draftRevealedIndices, setDraftRevealedIndices] = useState<number[]>([0, 1, 2, 3, 4, 5, 6, 7]);
  const [draftFlippingDown, setDraftFlippingDown] = useState<boolean>(false);
  const [draftFlippingUp, setDraftFlippingUp] = useState<boolean>(false);
  const isRandomizerDraftRef = useRef<boolean>(false);

  // Crossroads & Event States
  const [crossroadsOptions, setCrossroadsOptions] = useState<string[]>([]);
  const [actMap, setActMap] = useState<ActMapData | null>(null);
  const actMapRef = useRef<ActMapData | null>(null);
  const preDuelMapRef = useRef<ActMapData | null>(null);
  useEffect(() => { actMapRef.current = actMap; }, [actMap]);

  // Deterministic Run Seed & Post-Clear Ritual Vows (Penances)
  const [runSeed, setRunSeed] = useState<string>('');
  const runSeedRef = useRef<string>('');
  const duelRngRef = useRef<() => number>(() => Math.random());
  const [isLossSequenceActive, setIsLossSequenceActive] = useState<boolean>(false);
  const [lossQuote, setLossQuote] = useState<string>('The Sacred Threads Drag you into the Abyss');

  const seededShuffle = <T,>(arr: T[], rng: () => number): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const getEventRng = (namespace: string): (() => number) => {
    const activeSeed = runSeedRef.current || runSeed || 'UNSEEDED';
    const actId = actMapRef.current?.act ?? stage;
    const nodeId = actMapRef.current?.currentNodeId ?? `d${duelsCompleted}`;
    return createSeededRng(`${activeSeed}:evt:${actId}:${nodeId}:${namespace}`);
  };

  // Shared Stamp Press imperfection table for The Begotten (same odds as player Stamp event)
  const [runSeedInput, setRunSeedInput] = useState<string>('');
  const [activeVows, setActiveVows] = useState<VowId[]>([]);
  const activeVowsRef = useRef<VowId[]>([]);
  const [copiedEndSeed, setCopiedEndSeed] = useState<boolean>(false);
  const [hasCompletedFirstRun, setHasCompletedFirstRun] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('sacrificial_scales_completed_first_run') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => { runSeedRef.current = runSeed; }, [runSeed]);
  useEffect(() => { activeVowsRef.current = activeVows; }, [activeVows]);

  const applyBloodFamineIfActive = (card: CardDef): CardDef => {
    if (!activeVowsRef.current.includes('blood_famine')) return card;
    if (card.unsacrificable || card.isSacrifice || (card as any).isTerrain) return card;
    return {
      ...card,
      health: Math.max(1, (card.health || 1) - 1),
    };
  };

  const toggleRitualVow = (vowId: VowId) => {
    setActiveVows(prev => {
      const next = prev.includes(vowId) ? prev.filter(id => id !== vowId) : [...prev, vowId];
      activeVowsRef.current = next;
      return next;
    });
    triggerSfx('draw');
  };

// Event action lock to prevent double-clicks and spam
  const [isEventBusy, setIsEventBusy] = useState<boolean>(false);
  const [isTotemFadingOut, setIsTotemFadingOut] = useState<boolean>(false);
  const [totemChoicesHidden, setTotemChoicesHidden] = useState<boolean>(false);

  // Campfire Event
  const [campfireCardIdx, setCampfireCardIdx] = useState<number | null>(null);
  const [campfireAnimState, setCampfireAnimState] = useState<'idle' | 'dipping' | 'drowning' | 'blessed'>('idle');
  const [campfireBuffType, setCampfireBuffType] = useState<'attack' | 'health'>('attack');
  const [campfireStage, setCampfireStage] = useState<number>(0);
  const [isCampfireSafe, setIsCampfireSafe] = useState<boolean>(false);

  // Altar Event
  const [altarHostId, setAltarHostId] = useState<string | null>(null);
  const [altarSacrificeId, setAltarSacrificeId] = useState<string | null>(null);
  const [altarAnimPhase, setAltarAnimPhase] = useState<'idle' | 'sacrificing' | 'descending' | 'done'>('idle');
  const [altarStageCards, setAltarStageCards] = useState<{
    host: CardDef;
    sacrifice: CardDef;
    mergedHost: CardDef;
  } | null>(null);

  // Transmutation Table (Anvil) Event
  const [anvilSelectedId, setAnvilSelectedId] = useState<string | null>(null);
  const [anvilStrikeAnim, setAnvilStrikeAnim] = useState<'idle' | 'hammer' | 'forceps'>('idle');

  // The Zealot's Flock Event (run-persistent blessings/curses & pen UI state)
  type FlockOptionId =
    | 'stat_boost_disappearing_relics'
    | 'bones_drain'
    | 'thin_deck_scale_debt'
    | 'touch_of_death_brittle'
    | 'two_squirrels_locked_draw'
    | 'blood_gauge_hand_penalty'
    | 'airborne_waterborne'
    | 'glass_cannon'
    | 'goaded_bulk'
    | 'extra_draw_scale_penalty'
    | 'unkillable_strip_relics'
    | 'worthy_squirrels_no_free_squirrel'
    | 'mild_starting_bones'
    | 'mild_hardy_squirrels'
    | 'mild_sharpen_claws'
    | 'mild_thick_hide'
    | 'mild_barbed_pact'
    | 'mild_digger_tithe'
    | 'grey_sheep_squirrels';

  interface FlockOptionDef {
    id: FlockOptionId;
    blessing: string;
    curse: string | null;
    isGrey?: boolean;
  }

  const FLOCK_OPTIONS: Record<FlockOptionId, FlockOptionDef> = {
    stat_boost_disappearing_relics: {
      id: 'stat_boost_disappearing_relics',
      blessing: 'All your creatures gain +1 Health and +1 Attack',
      curse: 'Your relic slots disappear after use.',
    },
    bones_drain: {
      id: 'bones_drain',
      blessing: 'Gain +5 starting Bones',
      curse: 'You lose 2 Bones at the End of each of your turns.',
    },
    thin_deck_scale_debt: {
      id: 'thin_deck_scale_debt',
      blessing: 'Remove 2 Cards from your Deck',
      curse: 'The next 2 battles begin with -2 on the Blood Gauge.',
    },
    touch_of_death_brittle: {
      id: 'touch_of_death_brittle',
      blessing: 'All cards in your current deck gain Touch of Death',
      curse: 'All cards in your deck also gain Brittle.',
    },
    two_squirrels_locked_draw: {
      id: 'two_squirrels_locked_draw',
      blessing: 'Start each battle with 2 Squirrels',
      curse: 'Cannot Draw Squirrels for the first 2 turns of each battle.',
    },
    blood_gauge_hand_penalty: {
      id: 'blood_gauge_hand_penalty',
      blessing: 'Start each battle with +2 on the Blood Gauge',
      curse: 'Your starting hand is reduced by 1.',
    },
    airborne_waterborne: {
      id: 'airborne_waterborne',
      blessing: 'All cards in your current deck gain Airborne',
      curse: 'All cards in your current deck gain Waterborne.',
    },
    glass_cannon: {
      id: 'glass_cannon',
      blessing: 'All cards in your current deck gain +2 Attack',
      curse: 'All cards in your current deck lose 2 Health (min 1).',
    },
    goaded_bulk: {
      id: 'goaded_bulk',
      blessing: 'All cards in your current deck gain +1 Attack and +2 Health',
      curse: 'Add 2 Trade Pelts to your deck.',
    },
    extra_draw_scale_penalty: {
      id: 'extra_draw_scale_penalty',
      blessing: 'Start each battle with +1 extra card in hand',
      curse: 'Start each battle with -2 on the Blood Gauge.',
    },
    unkillable_strip_relics: {
      id: 'unkillable_strip_relics',
      blessing: '2 random cards in your deck gain Unkillable',
      curse: 'Destroy all Relics and lose all Overkill Blood.',
    },
    worthy_squirrels_no_free_squirrel: {
      id: 'worthy_squirrels_no_free_squirrel',
      blessing: 'Your Squirrels gain Worthy Sacrifice',
      curse: 'Start each battle without a free Squirrel in hand.',
    },
    mild_starting_bones: {
      id: 'mild_starting_bones',
      blessing: 'Gain +2 starting Bones',
      curse: 'Your next battle begins with -2 on the Blood Gauge.',
    },
    mild_hardy_squirrels: {
      id: 'mild_hardy_squirrels',
      blessing: '+1 Health to Squirrels for the rest of the run',
      curse: 'Lose all Overkill Blood.',
    },
    mild_sharpen_claws: {
      id: 'mild_sharpen_claws',
      blessing: '2 random creatures in your deck gain +1 Attack',
      curse: '2 random creatures in your deck lose 1 Health (min 1).',
    },
    mild_thick_hide: {
      id: 'mild_thick_hide',
      blessing: '2 random creatures in your deck gain +2 Health',
      curse: '1 random creature in your deck loses 1 Attack (min 0).',
    },
    mild_barbed_pact: {
      id: 'mild_barbed_pact',
      blessing: '2 random creatures in your deck gain Barbed Hide',
      curse: 'Those 2 creatures lose 1 Health (min 1).',
    },
    mild_digger_tithe: {
      id: 'mild_digger_tithe',
      blessing: '2 random creatures in your deck gain Grave Digger',
      curse: 'Lose 1 random Relic (if you hold any).',
    },
    grey_sheep_squirrels: {
      id: 'grey_sheep_squirrels',
      blessing: '+3 Health to Squirrels',
      curse: null,
      isGrey: true,
    },
  };

  interface FlockSheepEntity {
    id: number;
    x: number;
    y: number;
    optionId: FlockOptionId;
    isGrey: boolean;
    flip: boolean;
    wanderAnim: 'sheepWanderA' | 'sheepWanderB';
    duration: number;
    delay: number;
    dismissed?: boolean;
  }

  const [flockUsedOptions, setFlockUsedOptions] = useState<FlockOptionId[]>([]);
  const [flockDisappearingRelics, setFlockDisappearingRelics] = useState<boolean>(false);
  const [flockBoneDrain, setFlockBoneDrain] = useState<boolean>(false);
  const [flockScaleDebtBattles, setFlockScaleDebtBattles] = useState<number>(0);
  const [flockExtraSquirrel, setFlockExtraSquirrel] = useState<boolean>(false);
  const [flockNoSquirrelTurns, setFlockNoSquirrelTurns] = useState<boolean>(false);
  const [flockSquirrelLockDraws, setFlockSquirrelLockDraws] = useState<number>(0);
  const [flockStartingScaleBonus, setFlockStartingScaleBonus] = useState<boolean>(false);
  const [flockHandPenalty, setFlockHandPenalty] = useState<boolean>(false);
  const [flockSquirrelHealthBonus, setFlockSquirrelHealthBonus] = useState<number>(0);
  const [flockExtraOpeningCard, setFlockExtraOpeningCard] = useState<boolean>(false);
  const [flockStartingScalePenalty, setFlockStartingScalePenalty] = useState<boolean>(false);
  const [flockWorthySquirrels, setFlockWorthySquirrels] = useState<boolean>(false);
  const [flockNoStartingSquirrel, setFlockNoStartingSquirrel] = useState<boolean>(false);

  const flockDisappearingRelicsRef = useRef<boolean>(false);
  const flockBoneDrainRef = useRef<boolean>(false);
  const flockScaleDebtBattlesRef = useRef<number>(0);
  const flockExtraSquirrelRef = useRef<boolean>(false);
  const flockNoSquirrelTurnsRef = useRef<boolean>(false);
  const flockStartingScaleBonusRef = useRef<boolean>(false);
  const flockHandPenaltyRef = useRef<boolean>(false);
  const flockSquirrelHealthBonusRef = useRef<number>(0);
  const flockExtraOpeningCardRef = useRef<boolean>(false);
  const flockStartingScalePenaltyRef = useRef<boolean>(false);
  const flockWorthySquirrelsRef = useRef<boolean>(false);
  const flockNoStartingSquirrelRef = useRef<boolean>(false);

  useEffect(() => { flockDisappearingRelicsRef.current = flockDisappearingRelics; }, [flockDisappearingRelics]);
  useEffect(() => { flockBoneDrainRef.current = flockBoneDrain; }, [flockBoneDrain]);
  useEffect(() => { flockScaleDebtBattlesRef.current = flockScaleDebtBattles; }, [flockScaleDebtBattles]);
  useEffect(() => { flockExtraSquirrelRef.current = flockExtraSquirrel; }, [flockExtraSquirrel]);
  useEffect(() => { flockNoSquirrelTurnsRef.current = flockNoSquirrelTurns; }, [flockNoSquirrelTurns]);
  useEffect(() => { flockStartingScaleBonusRef.current = flockStartingScaleBonus; }, [flockStartingScaleBonus]);
  useEffect(() => { flockHandPenaltyRef.current = flockHandPenalty; }, [flockHandPenalty]);
  useEffect(() => { flockSquirrelHealthBonusRef.current = flockSquirrelHealthBonus; }, [flockSquirrelHealthBonus]);
  useEffect(() => { flockExtraOpeningCardRef.current = flockExtraOpeningCard; }, [flockExtraOpeningCard]);
  useEffect(() => { flockStartingScalePenaltyRef.current = flockStartingScalePenalty; }, [flockStartingScalePenalty]);
  useEffect(() => { flockWorthySquirrelsRef.current = flockWorthySquirrels; }, [flockWorthySquirrels]);
  useEffect(() => { flockNoStartingSquirrelRef.current = flockNoStartingSquirrel; }, [flockNoStartingSquirrel]);

  const [flockSheepList, setFlockSheepList] = useState<FlockSheepEntity[]>([]);
  const [flockSelectedSheepId, setFlockSelectedSheepId] = useState<number | null>(null);
  const [flockRepicksUsed, setFlockRepicksUsed] = useState<number>(0);
  const [flockPendingRemovals, setFlockPendingRemovals] = useState<number>(0);
  const [flockRemovalSelectedIds, setFlockRemovalSelectedIds] = useState<string[]>([]);

  // Bone Lord Event
  const [boneLordSelectedIdx, setBoneLordSelectedIdx] = useState<number | null>(null);
  const [boneLordAnimPhase, setBoneLordAnimPhase] = useState<'idle' | 'offering' | 'blessed'>('idle');
  const [boneLordStageData, setBoneLordStageData] = useState<{ card: CardDef; bonus: number } | null>(null);

  // Mycologist Event
  const [mycoSelectedIndices, setMycoSelectedIndices] = useState<number[]>([]);
  const [mycoHasDuplicates, setMycoHasDuplicates] = useState<boolean>(true);
  const [mycoOfferedCard, setMycoOfferedCard] = useState<CardDef | null>(null);

  // Goobert Event
  const [goobertSelectedIdx, setGoobertSelectedIdx] = useState<number | null>(null);
  const [goobertStampedCard, setGoobertStampedCard] = useState<CardDef | null>(null);
  const [goobertOriginalSnapshot, setGoobertOriginalSnapshot] = useState<CardDef | null>(null);
  const [mycoAnimPhase, setMycoAnimPhase] = useState<'idle' | 'sewing' | 'woven'>('idle');
  const [mycoStageCards, setMycoStageCards] = useState<{
    twin1: CardDef;
    twin2: CardDef;
    fused: CardDef;
  } | null>(null);

  // Cave Trial Event
  const [caveTrials, setCaveTrials] = useState<string[]>([]);
  const [caveSelectedTrial, setCaveSelectedTrial] = useState<string | null>(null);
  const [caveRevealCount, setCaveRevealCount] = useState<number>(0);
  const [caveVerdictReady, setCaveVerdictReady] = useState<boolean>(false);
  const [caveShowRewards, setCaveShowRewards] = useState<boolean>(false);
  const [campfireHolding, setCampfireHolding] = useState<boolean>(false);
  const [goobertStamping, setGoobertStamping] = useState<boolean>(false);
  const eventTimersRef = useRef<number[]>([]);

  const clearEventTimers = () => {
    eventTimersRef.current.forEach(id => window.clearTimeout(id));
    eventTimersRef.current = [];
  };

  const scheduleEventTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      eventTimersRef.current = eventTimersRef.current.filter(t => t !== id);
      fn();
    }, ms);
    eventTimersRef.current.push(id);
  };
  const [caveDrawnCards, setCaveDrawnCards] = useState<CardDef[]>([]);
  const [cavePassed, setCavePassed] = useState<boolean>(false);
  const [caveRewardCards, setCaveRewardCards] = useState<CardDef[]>([]);
  const [caveSelectedRewardIdx, setCaveSelectedRewardIdx] = useState<number | null>(null);

  // Card Choice Event
  const [choiceCards, setChoiceCards] = useState<CardDef[]>([]);
  const [choiceIsRare, setChoiceIsRare] = useState<boolean>(false);
  const [choiceSelectedIdx, setChoiceSelectedIdx] = useState<number | null>(null);
  const [choiceRerollsLeft, setChoiceRerollsLeft] = useState<number>(1);

  // Hoarder Search Event
  const [hoarderSelectedIdx, setHoarderSelectedIdx] = useState<number | null>(null);

  // Totem Event
  const [totemRewardChoices, setTotemRewardChoices] = useState<Array<{ type: 'head' | 'body'; value: string }>>([]);
  const [selectedTotemRewardIdx, setSelectedTotemRewardIdx] = useState<number | null>(null);
  const [hoveredTotemRewardIdx, setHoveredTotemRewardIdx] = useState<number | null>(null);
  const [totemStage, setTotemStage] = useState<'REWARD' | 'ASSEMBLE'>('REWARD');
  const [assemblyHeadIdx, setAssemblyHeadIdx] = useState<number | null>(null);
  const [assemblyBodyIdx, setAssemblyBodyIdx] = useState<number | null>(null);
  const [carvingTribes, setCarvingTribes] = useState<Tribe[]>([]);
  const [carvingPickedTribe, setCarvingPickedTribe] = useState<Tribe | null>(null);
  const [carvingSummonedCard, setCarvingSummonedCard] = useState<CardDef | null>(null);
  const [costBargainPickedType, setCostBargainPickedType] = useState<string | null>(null);
  const [costBargainRevealedCard, setCostBargainRevealedCard] = useState<CardDef | null>(null);
  const [choiceDealGen, setChoiceDealGen] = useState<number>(0);
  const [effigyStitchingAnim, setEffigyStitchingAnim] = useState<boolean>(false);
  const [costChoices, setCostChoices] = useState<Array<'1 Blood' | '2 Blood' | '3 Blood' | 'Bones'>>([]);

  // Combat Animation State Specifications
  const [activeAttacker, setActiveAttacker] = useState<{
    isPlayer: boolean;
    lane: number;
    targetLane: number;
    isAirborne: boolean;
    isDirect: boolean;
    direction: 'left' | 'right' | 'straight';
  } | null>(null);
  const [activeDefendingLane, setActiveDefendingLane] = useState<{ isPlayer: boolean; lane: number } | null>(null);
  const [damagedCard, setDamagedCard] = useState<{ isPlayer: boolean; lane: number } | null>(null);
  const [evolvingCards, setEvolvingCards] = useState<Array<{ isPlayer: boolean; lane: number; phase: 'up' | 'down' }>>([]);
  const [destroyedCard, setDestroyedCard] = useState<{ isPlayer: boolean; lane: number } | null>(null);
  const [incineratingLane, setIncineratingLane] = useState<number | null>(null);
  const [sacrificingLane, setSacrificingLane] = useState<number | null>(null);
  const [sacrificingLanes, setSacrificingLanes] = useState<number[]>([]);
  const [hpFlashingCard, setHpFlashingCard] = useState<{ isPlayer: boolean; lane: number } | null>(null);
  const [jitteringCard, setJitteringCard] = useState<{ isPlayer: boolean; lane: number } | null>(null);
  const [droppingQueueLane, setDroppingQueueLane] = useState<number | null>(null);
  const [lateralMovements, setLateralMovements] = useState<Record<string, number>>({});
  const [isBoardRumbling, setIsBoardRumbling] = useState<boolean>(false);
  const [isHeavyRecoil, setIsHeavyRecoil] = useState<boolean>(false);
  const [isHitStop, setIsHitStop] = useState<boolean>(false);
  const [isScaleHeavySlam, setIsScaleHeavySlam] = useState<boolean>(false);
  const [sigilBadges, setSigilBadges] = useState<Array<{
    id: number;
    isPlayer: boolean;
    lane: number;
    text: string;
    tone: 'gold' | 'bone' | 'blood' | 'emerald' | 'violet';
  }>>([]);
  const [tribeStrikeVfx, setTribeStrikeVfx] = useState<TribeStrikeEvent[]>([]);
  const tribeStrikeIdRef = useRef<number>(1);
  const sigilBadgeIdRef = useRef<number>(1);
  const [summonedCardIds, setSummonedCardIds] = useState<Set<string>>(new Set());

  const [boneShaking, setBoneShaking] = useState<boolean>(false);
  const [zeroPowerShakingCard, setZeroPowerShakingCard] = useState<{ isPlayer: boolean; lane: number } | null>(null);
  const [isEnemyRetracting, setIsEnemyRetracting] = useState<boolean>(false);
  const [totalOverkillDamage, setTotalOverkillDamage] = useState<number>(0);
  // Overkill jar: pending tier ratchets up at 20 / 50, displayed tier swaps only at battle start
  const [jarTier, setJarTier] = useState<1 | 2 | 3>(1);
  const pendingJarTierRef = useRef<1 | 2 | 3>(1);
  useEffect(() => {
    const target: 1 | 2 | 3 = totalOverkillDamage >= 50 ? 3 : totalOverkillDamage >= 20 ? 2 : 1;
    if (target > pendingJarTierRef.current) pendingJarTierRef.current = target;
  }, [totalOverkillDamage]);
  const [highestOverkill, setHighestOverkill] = useState<number>(0);

  // --- Achievement Pop-Up Toast Queue & Real-Time Evaluator ---
  const [activeAchievementToast, setActiveAchievementToast] = useState<AchievementToastPayload | null>(null);
  const achievementToastQueueRef = useRef<AchievementToastPayload[]>([]);
  const achievementToastTimerRef = useRef<number | null>(null);
  const prevAscendedRef = useRef<boolean>(isAscendedArchive(archive));

  const pumpAchievementToastQueue = useCallback(() => {
    if (achievementToastTimerRef.current !== null) return;
    const next = achievementToastQueueRef.current.shift();
    if (!next) {
      setActiveAchievementToast(null);
      return;
    }
    setActiveAchievementToast(next);
    try {
      if (next.isAscensionFinale) {
        playSound('ritual_begin');
      } else {
        triggerSfx('victory');
      }
    } catch {}
    achievementToastTimerRef.current = window.setTimeout(() => {
      achievementToastTimerRef.current = null;
      setActiveAchievementToast(null);
      window.setTimeout(() => pumpAchievementToastQueue(), 180);
    }, 4150);
  }, []);

  const enqueueAchievementToasts = useCallback(
    (payloads: AchievementToastPayload[]) => {
      if (!payloads.length) return;
      achievementToastQueueRef.current.push(...payloads);
      pumpAchievementToastQueue();
    },
    [pumpAchievementToastQueue]
  );

  useEffect(() => {
    return () => {
      if (achievementToastTimerRef.current !== null) {
        window.clearTimeout(achievementToastTimerRef.current);
      }
    };
  }, []);

  // Automatically evaluate achievements whenever PersistentArchive changes and fire pop-up toasts
  useEffect(() => {
    const { next, newlyUnlocked } = evaluateArchiveAchievements(archive);
    const nowAscended = isAscendedArchive(next);
    const becameAscended = !prevAscendedRef.current && nowAscended;
    prevAscendedRef.current = nowAscended;

    if (newlyUnlocked.length > 0) {
      setArchive(next);
      const toasts: AchievementToastPayload[] = newlyUnlocked.map(toToastPayload);
      if (becameAscended) {
        toasts.push({
          id: 'ascended_100_finale',
          title: 'Ascended Altar & Forbidden Lineage',
          description: '100% Achievements unsealed! The Title Altar has ascended and the 8th Forbidden Deck awaits.',
          icon: 'crown',
          isAscensionFinale: true,
        });
      }
      enqueueAchievementToasts(toasts);
    } else if (becameAscended) {
      enqueueAchievementToasts([
        {
          id: 'ascended_100_finale',
          title: 'Ascended Altar & Forbidden Lineage',
          description: '100% Achievements unsealed! The Title Altar has ascended and the 8th Forbidden Deck awaits.',
          icon: 'crown',
          isAscensionFinale: true,
        },
      ]);
    }
  }, [archive, enqueueAchievementToasts]);

  // Live in-run milestone hooks so achievements pop the moment they are earned
  useEffect(() => {
    if (highestOverkill >= 10 && highestOverkill > (archive.highestOverkill || 0)) {
      setArchive(prev => recordArchiveMilestone(prev, { highestOverkill }));
    }
  }, [highestOverkill, archive.highestOverkill]);

  useEffect(() => {
    if (ouroborosBuffs >= 4 && !archive.hadOuroboros5) {
      setArchive(prev => recordArchiveMilestone(prev, { hadOuroboros5: true }));
    }
  }, [ouroborosBuffs, archive.hadOuroboros5]);

  useEffect(() => {
    if (activeTotem?.head && activeTotem?.body && !archive.hadTotemForged) {
      setArchive(prev => recordArchiveMilestone(prev, { hadTotemForged: true }));
    }
  }, [activeTotem?.head, activeTotem?.body, archive.hadTotemForged]);

  useEffect(() => {
    if (mycoAnimPhase === 'woven' && !archive.hadMycoFuse) {
      setArchive(prev => recordArchiveMilestone(prev, { hadMycoFuse: true }));
    }
  }, [mycoAnimPhase, archive.hadMycoFuse]);

  useEffect(() => {
    if ((anvilStrikeAnim === 'hammer' || anvilStrikeAnim === 'forceps') && !archive.hadAnvilForge) {
      setArchive(prev => recordArchiveMilestone(prev, { hadAnvilForge: true }));
    }
  }, [anvilStrikeAnim, archive.hadAnvilForge]);

  useEffect(() => {
    if (battleWonAction && !archive.hadDuelWin) {
      setArchive(prev => recordArchiveMilestone(prev, { hadDuelWin: true }));
    }
  }, [battleWonAction, archive.hadDuelWin]);

  // Persist newly encountered cards & sigils to Compendium
  useEffect(() => {
    const onBoard = (playerBoard || []).filter((c): c is CardDef => Boolean(c));
    const combined = [...(masterDeck || []), ...(hand || []), ...onBoard];
    if (combined.length > 0) {
      setArchive(prev => recordDiscoveredCards(prev, combined));
    }
  }, [masterDeck, hand, playerBoard]);

  // Persist run completion stats once per GAME_OVER transition
  useEffect(() => {
    if (screen === 'GAME_OVER') {
      if (!hasCompletedFirstRun) {
        setHasCompletedFirstRun(true);
        try {
          localStorage.setItem('sacrificial_scales_completed_first_run', '1');
        } catch {}
      }
      if (!recordedGameOverRef.current) {
        recordedGameOverRef.current = true;
        const won = Boolean(bossState?.ritualEndedVoluntarily) || (runStatsRef.current?.finalBossesDefeated || 0) > 0;
        const grade = calculateGrade(runStatsRef.current, activeVowsRef.current);
        setArchive(prev =>
          recordRunCompletion(
            prev,
            runStatsRef.current,
            highestOverkill,
            won,
            selectedLineage,
            grade.score,
            grade.letter,
            grade.color,
            runSeed,
            activeVowsRef.current.length
          )
        );
      }
    } else {
      recordedGameOverRef.current = false;
    }
  }, [screen, highestOverkill, bossState?.ritualEndedVoluntarily]);
  const [showOverkill, setShowOverkill] = useState<boolean>(false);
  const [isTalismanPricked, setIsTalismanPricked] = useState<boolean>(false);
  const isCinematic = false;

  // --- Run Persistence & Auto-Save ---
  interface RunSaveData {
    masterDeck: CardDef[];
    items: (ItemId | null)[];
    totalOverkillDamage: number;
    highestOverkill?: number;
    jarTier?: number;
    stage: number;
    level: number;
    duelsCompleted: number;
    totemPieces: any[];
    activeTotem: { head: any; body: any };
    currentStageName: string;
    startingBones?: number;
    ouroborosBuffs?: number;
    catSacrifices?: number;
    runStats?: RunStats;
    standardBossOrder?: ('Zealot' | 'The Begotten' | 'The Weaver')[];
    hasDefeatedWeaver?: boolean;
    permanentScaleDebuff?: number;
    consecutiveOneTurnWins?: number;
    otkCooldown?: number;
    actMap?: ActMapData | null;
    runSeed?: string;
    activeVows?: VowId[];
    isCampfireSafe?: boolean;
    flockUsedOptions?: string[];
    flockDisappearingRelics?: boolean;
    flockBoneDrain?: boolean;
    flockScaleDebtBattles?: number;
    flockExtraSquirrel?: boolean;
    flockNoSquirrelTurns?: boolean;
    flockStartingScaleBonus?: boolean;
    flockHandPenalty?: boolean;
    flockSquirrelHealthBonus?: number;
    flockExtraOpeningCard?: boolean;
    flockStartingScalePenalty?: boolean;
    flockWorthySquirrels?: boolean;
    flockNoStartingSquirrel?: boolean;
    savedAt: number;
  }

  const RUN_SAVE_KEY = 'thread_bones_run_save';

  const [showContinueModal, setShowContinueModal] = useState<boolean>(false);
  const [savedRunExists, setSavedRunExists] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem('thread_bones_run_save') !== null;
    } catch {
      return false;
    }
  });

  const recoverStrandedMap = (
    map: ActMapData,
    deckSize: number,
    mapOpts: { seed?: string; allEliteRow2?: boolean; forcedHand?: boolean }
  ): ActMapData => {
    if (map.completedBoss) return map;
    const currNode = map.nodes.find(n => n.id === map.currentNodeId);
    if (currNode && currNode.nextIds.length > 0) return map;
    const preMap = preDuelMapRef.current;
    if (preMap && preMap.act === map.act) {
      const preNode = preMap.nodes.find(n => n.id === preMap.currentNodeId);
      if (preNode && preNode.nextIds.length > 0) return preMap;
    }
    const visited = [...(map.visitedNodeIds || [])].reverse();
    for (const id of visited) {
      if (id === map.currentNodeId) continue;
      const candidate = map.nodes.find(n => n.id === id);
      if (candidate && candidate.nextIds.length > 0) {
        return {
          ...map,
          currentNodeId: candidate.id,
          visitedNodeIds: (map.visitedNodeIds || []).filter(v => v !== map.currentNodeId),
        };
      }
    }
    const safeAct = Math.max(1, Math.min(4, map.act || 1));
    return generateActMap(safeAct, getBossForAct(safeAct, mapOpts.seed), deckSize, mapOpts);
  };

  const clearRunSave = () => {
    preDuelMapRef.current = null;
    try {
      localStorage.removeItem(RUN_SAVE_KEY);
      setSavedRunExists(false);
    } catch (e) {
      console.warn("Failed to clear save:", e);
    }
  };

  useEffect(() => {
    if (screen === 'SPLASH' || screen === 'DECK_SELECT' || screen === 'DRAFT' || screen === 'DUEL' || screen === 'GAME_OVER' || preDuelMapRef.current !== null) {
      return;
    }
    if (masterDeck && masterDeck.length > 0) {
      try {
        const payload: RunSaveData = {
          masterDeck,
          items,
          totalOverkillDamage,
          highestOverkill,
          jarTier: pendingJarTierRef.current,
          stage,
          level,
          duelsCompleted,
          totemPieces,
          activeTotem,
          currentStageName,
          startingBones: startingBonesRef.current !== undefined ? startingBonesRef.current : startingBones,
          ouroborosBuffs,
          catSacrifices,
          runStats: runStatsRef.current,
          standardBossOrder: (window as any).__standardBossOrder,
          hasDefeatedWeaver,
          permanentScaleDebuff,
          consecutiveOneTurnWins,
          otkCooldown,
          actMap: actMapRef.current,
          runSeed: runSeedRef.current,
          activeVows: activeVowsRef.current,
          isCampfireSafe,
          flockUsedOptions,
          flockDisappearingRelics,
          flockBoneDrain,
          flockScaleDebtBattles,
          flockExtraSquirrel,
          flockNoSquirrelTurns,
          flockStartingScaleBonus,
          flockHandPenalty,
          flockSquirrelHealthBonus,
      flockExtraOpeningCard,
      flockStartingScalePenalty,
      flockWorthySquirrels,
      flockNoStartingSquirrel,
          savedAt: Date.now(),
        };
        localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(payload));
        setSavedRunExists(true);
      } catch (e) {
        console.warn("Auto-save failed:", e);
      }
    }
  }, [masterDeck, items, totalOverkillDamage, highestOverkill, stage, level, duelsCompleted, totemPieces, activeTotem, currentStageName, startingBones, ouroborosBuffs, catSacrifices, runStats, permanentScaleDebuff, consecutiveOneTurnWins, otkCooldown, actMap, runSeed, activeVows, isCampfireSafe, flockUsedOptions, flockDisappearingRelics, flockBoneDrain, flockScaleDebtBattles, flockExtraSquirrel, flockNoSquirrelTurns, flockStartingScaleBonus, flockHandPenalty, flockSquirrelHealthBonus, flockExtraOpeningCard, flockStartingScalePenalty, flockWorthySquirrels, flockNoStartingSquirrel, screen]);

  // --- Item Restock & Blood Bank Pricing ---
  const ITEM_COSTS: Record<ItemId, number> = {
    magical_hat: 4,
    coin_purse: 4,
    bronze_acorn: 6,
    bronze_crucifix: 6,
    bone_lords_horn: 6,
    loaded_die: 6,
    joker_stamp: 8,
    large_matchbook: 8,
  };

  const [itemChoices, setItemChoices] = useState<ItemId[]>([]);
  const [cacheConsolationCard, setCacheConsolationCard] = useState<CardDef | null>(null);
  const [hasPurchasedItemThisEvent, setHasPurchasedItemThisEvent] = useState<boolean>(false);

  const startItemEvent = () => {
    setHasPurchasedItemThisEvent(false);
    setCacheConsolationCard(null);
    const pool: ItemId[] = [
      'magical_hat',
      'bone_lords_horn',
      'joker_stamp',
      'large_matchbook',
      'coin_purse',
      'loaded_die',
      'bronze_acorn'
    ];
    const shuffled = seededShuffle(pool, getEventRng('items:pool')).slice(0, 3);
    setItemChoices(shuffled);
    setScreen('EVENT_ITEMS');
  };

  const handleSelectItem = (selectedId: ItemId) => {
    const baseCost = ITEM_COSTS[selectedId] ?? 6;
    const cost = activeVowsRef.current.includes('empty_satchel') ? Math.ceil(baseCost * 1.5) : baseCost;
    const emptySlot = items.findIndex(slot => slot === null);

    if (emptySlot === -1) {
      addLog("Your satchel is full. Consume or discard an item first.");
      return;
    }

    if (totalOverkillDamage < cost) {
      addLog(`Not enough blood. ${ALL_ITEMS[selectedId].name} costs ${cost} oz.`);
      return;
    }

    setHasPurchasedItemThisEvent(true);
    setTotalOverkillDamage(prev => Math.max(0, prev - cost));
    setItems(prev => {
      const next = [...prev];
      next[emptySlot] = selectedId;
      return next;
    });
    setItemChoices(prev => prev.filter(id => id !== selectedId));
    triggerSfx('draw');
    addLog(`Extracted ${ALL_ITEMS[selectedId].name} for ${cost} oz of blood.`);
  };

  const handleLeaveCache = () => {
    const satchelFull = items.findIndex(s => s === null) === -1;
    const canAffordAny = itemChoices.some(id => totalOverkillDamage >= (activeVowsRef.current.includes('empty_satchel') ? Math.ceil((ITEM_COSTS[id] ?? 6) * 1.5) : (ITEM_COSTS[id] ?? 6)));
    const cannotBuyAnything = satchelFull || !canAffordAny;

    // Only grant token if player bought nothing and cannot purchase anything
    if (!hasPurchasedItemThisEvent && cannotBuyAnything) {
      // Pull strictly from EVENT_CARD_POOL to respect ban lists (Red Colossus, Mycelium, evolutions)
      const validPool = EVENT_CARD_POOL.filter(
        c => !c.unsacrificable && 
             !c.isSacrifice && 
             c.cost !== undefined && 
             !(c as any).isTerrain && 
             c.name !== 'Stone Wall' && 
             c.name !== 'Felled Tree' &&
             c.name !== 'Trade Pelt'
      );
      const candidates = validPool.length > 0 ? validPool : EVENT_CARD_POOL;
      const consolationRng = getEventRng('items:consolation');
      const rawChosen = candidates[Math.floor(consolationRng() * candidates.length)];
      const rewardCard = transformAmorphous(cloneCard(rawChosen, 0), consolationRng);

      triggerSfx('draw');
      setCacheConsolationCard(rewardCard);
      addLog(`Peddler presents a token for the road: ${getCardDisplayName(rewardCard.name)}.`);
    } else {
      addLog("Departed the Surplus Cache.");
      returnToMap();
    }
  };

  const handleConfirmConsolation = () => {
    if (!cacheConsolationCard) return;

    // Append strictly to masterDeck to preserve all prior deck upgrades
    const updatedMasterDeck = [...masterDeck, cacheConsolationCard];
    setMasterDeck(updatedMasterDeck);
    if (typeof masterDeckRef !== 'undefined' && masterDeckRef?.current) {
      masterDeckRef.current = updatedMasterDeck;
    }

    triggerSfx('play');
    addLog(`${getCardDisplayName(cacheConsolationCard.name)} safely stowed into your deck.`);
    setCacheConsolationCard(null);
    returnToMap(updatedMasterDeck);
  };

  useEffect(() => {
    if (phase === 'PLAY') {
      setIsTalismanPricked(false);
    }
  }, [phase]);

  // Combat Animation Async Helpers returning Promises
  const animateAttackLunge = async (attacker: {
    isPlayer: boolean;
    lane: number;
    targetLane: number;
    isAirborne: boolean;
    isDirect: boolean;
    direction: 'left' | 'right' | 'straight';
    power?: number;
  }) => {
    const { power = 1, ...lungeState } = attacker;
    const windupMs = power >= 3 ? 90 : power === 2 ? 65 : 40;
    setActiveAttacker(lungeState);
    await new Promise(res => setTimeout(res, windupMs + 340));
    setActiveAttacker(null);
  };

  const animateZeroPowerAttack = async (isPlayer: boolean, lane: number) => {
    setZeroPowerShakingCard({ isPlayer, lane });
    await new Promise(res => setTimeout(res, 350));
    setZeroPowerShakingCard(null);
  };

  const triggerBoneShake = () => {
    setBoneShaking(true);
    setTimeout(() => setBoneShaking(false), 350);
  };

  const spawnSigilBadge = (
    isPlayer: boolean,
    lane: number,
    text: string,
    tone: 'gold' | 'bone' | 'blood' | 'emerald' | 'violet' = 'gold'
  ) => {
    const id = sigilBadgeIdRef.current++;
    setSigilBadges(prev => [...prev.slice(-10), { id, isPlayer, lane, text, tone }]);
    window.setTimeout(() => {
      setSigilBadges(prev => prev.filter(b => b.id !== id));
    }, 950);
  };

  const spawnTribeStrikeVfx = (
    targetIsPlayer: boolean,
    targetLane: number,
    attackerCard?: CardDef | null,
    direction: 'left' | 'right' | 'straight' = 'straight',
    isMassiveTarget = false
  ) => {
    const id = tribeStrikeIdRef.current++;
    const style = resolveTribeAttackStyle(attackerCard);
    setTribeStrikeVfx(prev => [
      ...prev.slice(-8),
      { id, targetIsPlayer, targetLane, isMassiveTarget, style, direction },
    ]);
    window.setTimeout(() => {
      setTribeStrikeVfx(prev => prev.filter(v => v.id !== id));
    }, 560);
  };

  const triggerMicroHitstop = async (ms = 55) => {
    setIsHitStop(true);
    await new Promise(res => setTimeout(res, ms));
    setIsHitStop(false);
  };

  const triggerScaleHeavySlam = () => {
    setIsScaleHeavySlam(true);
    window.setTimeout(() => setIsScaleHeavySlam(false), 430);
  };

  const animateCardDamage = async (isPlayer: boolean, lane: number, dmgAmount = 1, isLethal = false) => {
    const isHeavy = dmgAmount >= 3 || isLethal;
    triggerSfx(dmgAmount >= 2 || isLethal ? 'heavy_hit' : 'hit');
    const hitstopMs = isLethal || dmgAmount >= 5 ? 65 : dmgAmount >= 3 ? 52 : dmgAmount === 2 ? 44 : 40;
    await triggerMicroHitstop(hitstopMs);
    if (isHeavy) {
      setIsHeavyRecoil(true);
      window.setTimeout(() => setIsHeavyRecoil(false), 320);
    } else if (dmgAmount >= 2) {
      setIsBoardRumbling(true);
      window.setTimeout(() => setIsBoardRumbling(false), 160);
    }
    setDamagedCard({ isPlayer, lane, power: dmgAmount } as any);
    await new Promise(res => setTimeout(res, dmgAmount >= 3 ? 190 : 150));
    setDamagedCard(null);
  };

  const animateCardDestroy = async (isPlayer: boolean, lane: number) => {
    setDestroyedCard({ isPlayer, lane });
    await new Promise(res => setTimeout(res, 200));
    setDestroyedCard(null);
  };

  const animateDirectDamageRumble = async (dmgAmount = 1, isLethalSwing = false) => {
    const isHeavy = dmgAmount >= 3 || isLethalSwing;
    triggerSfx(dmgAmount >= 2 || isLethalSwing ? 'heavy_hit' : 'hit');
    const hitstopMs = isLethalSwing || dmgAmount >= 5 ? 65 : dmgAmount >= 3 ? 54 : dmgAmount === 2 ? 45 : 40;
    await triggerMicroHitstop(hitstopMs);
    if (isHeavy) {
      setIsHeavyRecoil(true);
      triggerScaleHeavySlam();
      await new Promise(res => setTimeout(res, 180));
      setIsHeavyRecoil(false);
    } else {
      setIsBoardRumbling(true);
      await new Promise(res => setTimeout(res, dmgAmount === 2 ? 185 : 150));
      setIsBoardRumbling(false);
    }
  };

  const triggerSigilJitter = async (isPlayer: boolean, lane: number) => {
    setJitteringCard({ isPlayer, lane });
    await new Promise(res => setTimeout(res, 100));
    setJitteringCard(null);
  };

  const triggerHpFlash = (isPlayer: boolean, lane: number) => {
    setHpFlashingCard({ isPlayer, lane });
    setTimeout(() => {
      setHpFlashingCard(prev => (prev?.isPlayer === isPlayer && prev?.lane === lane ? null : prev));
    }, 500);
  };

  const triggerLateralMove = async (cardId: string, deltaLanes: number) => {
    setLateralMovements(prev => ({ ...prev, [cardId]: deltaLanes }));
    await new Promise(res => setTimeout(res, 250));
    setLateralMovements(prev => {
      const next = { ...prev };
      delete next[cardId];
      return next;
    });
  };

  const triggerSummonWipe = (cardId?: string) => {
    if (!cardId) return;
    setSummonedCardIds(prev => new Set(prev).add(cardId));
    setTimeout(() => {
      setSummonedCardIds(prev => {
        const next = new Set(prev);
        next.delete(cardId);
        return next;
      });
    }, 320);
  };


  // Dev Console State
  const [devForceSubmenuOpen, setDevForceSubmenuOpen] = useState<boolean>(false);
  const [devTab, setDevTab] = useState<'ACTIONS' | 'ALTER_DECK' | 'CARDS' | 'SIGILS' | 'ARCHIVE'>('ACTIONS');
  const [devCardSearch, setDevCardSearch] = useState<string>('');
  const [devCardsFilter, setDevCardsFilter] = useState<string>('');
  const [ritualReadyProgress, setRitualReadyProgress] = useState<number>(0);
  const isRitualReady = ritualReadyProgress >= 100;

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    let cancelled = false;

    const initPreloader = () => {
      const minBootMs = 900;
      const start = performance.now();

      // Stage 1: Critical boot assets (splash + immediate menus) — unlocks Begin Duel fast
      const criticalUrls = Array.from(new Set<string>([
        `${BASE}/assets/text/pentagram.png`,
        `${BASE}/assets/backgrounds/splash.jpg`,
        `${BASE}/assets/backgrounds/deck-selection.jpg`,
        `${BASE}/assets/text/cloth.jpg`,
        `${BASE}/assets/text/wood.jpg`,
        `${BASE}/assets/text/slate.jpg`,
        `${BASE}/assets/cardbases/card_base_NOCOST.png`,
        `${BASE}/assets/cardbases/card_base_BLOODCOST.png`,
        `${BASE}/assets/cardbases/card_base_BONECOST.png`,
        `${BASE}/assets/cardbases/cardbacks.png`,
      ])).filter(Boolean);

      // Stage 2: Background warmup (battle/map/cards/sigils) — streams quietly after boot
      const backgroundUrls = Array.from(new Set<string>([
        `${BASE}/assets/backgrounds/draft.jpg`,
        `${BASE}/assets/backgrounds/battlebg1.jpg`,
        `${BASE}/assets/props/fullbg1.jpeg`,
        `${BASE}/assets/props/fullbg23.jpeg`,
        `${BASE}/assets/props/fullbg4.jpeg`,
        `${BASE}/assets/text/plinth.png`,
        `${BASE}/assets/text/symbols.png`,
        `${BASE}/assets/text/blood01.png`,
        `${BASE}/assets/text/blood02.png`,
        `${BASE}/assets/text/blood03.png`,
        `${BASE}/assets/text/blood04.png`,
        `${BASE}/assets/text/bloodbath.png`,
        ...['card_base', 'bestowed_card_base', 'combined_card_base', 'duplicate_card_base'].flatMap((v) =>
          ['NOCOST', 'BLOODCOST', 'BONECOST'].flatMap((c) => [
            ...(v === 'card_base' ? [] : [`${BASE}/assets/cardbases/${v}_${c}.png`]),
            `${BASE}/assets/cardbases/RARE_${v}_${c}.png`,
          ])
        ),
        ...Object.values(ITEM_ART_FILES).map((f) => `${BASE}/assets/text/${f}`),
        `${BASE}/assets/cardart/chime1.png`,
        `${BASE}/assets/cardart/chime2.png`,
        `${BASE}/assets/props/cemeteryback.jpeg`,
        `${BASE}/assets/props/cemeteryfront.png`,
        `${BASE}/assets/props/ossuaryback.jpeg`,
        `${BASE}/assets/props/ossuaryfront.png`,
        `${BASE}/assets/props/chapelback.jpeg`,
        `${BASE}/assets/props/chapelfront.png`,
        `${BASE}/assets/props/endback.jpeg`,
        `${BASE}/assets/props/endfront.png`,
        ...Object.values(ALL_CARD_LOOKUP)
          .filter((c) => c.name !== 'BLOOD MOON' && c.name !== 'Chime')
          .map((c) => getCardArtUrl(c)),
        ...Object.keys(SIGIL_MAPPING).map((s) => getSigilArtUrl(s)),
      ])).filter(Boolean);

      let loadedCount = 0;
      const totalCritical = criticalUrls.length || 1;
      const criticalQueue = [...criticalUrls];
      const bgQueue = [...backgroundUrls];

      const loadOne = (src: string, highPriority = false) =>
        new Promise<void>((res, rej) => {
          const img = new Image();
          img.decoding = 'async';
          if (highPriority) (img as any).fetchPriority = 'high';
          img.onload = () => res();
          img.onerror = () => rej();
          img.src = src;
        });

      const runQueue = async (queue: string[], concurrency: number, isCritical: boolean) => {
        const worker = async () => {
          while (queue.length > 0 && !cancelled) {
            const src = queue.shift()!;
            try {
              await loadOne(src, isCritical);
            } catch {
              try {
                await loadOne(src, false);
              } catch {
                // Ignore genuinely missing assets so boot never stalls
              }
            } finally {
              if (isCritical) loadedCount++;
            }
          }
        };
        await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, () => worker()));
      };

      runQueue(criticalQueue, 4, true).then(() => {
        if (!cancelled) {
          runQueue(bgQueue, 4, false);
        }
      });

      interval = setInterval(() => {
        const elapsedRatio = Math.min(1, (performance.now() - start) / minBootMs);
        const assetRatio = loadedCount / totalCritical;
        const combined = Math.min(elapsedRatio, assetRatio);

        setRitualReadyProgress(Math.floor(combined * 100));

        if (combined >= 1) {
          clearInterval(interval);
        }
      }, 60);
    };

        initPreloader();

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
    };
  }, []);
  const [devInspectCard, setDevInspectCard] = useState<CardDef | null>(null);
  const [devAlterCard, setDevAlterCard] = useState<CardDef | null>(null);

  // Duel field ref for shake animations
  const duelFieldRef = useRef<HTMLDivElement>(null);
  const logBoxRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback((msg: string) => {
    setLogs(prev => {
      const next = [...prev, `> ${msg}`];
      return next.slice(-40);
    });
  }, []);

  const triggerSfx = useCallback((type: SoundEffectType) => {
    if (audioEnabled) playSound(type);
  }, [audioEnabled]);

  // Trigger small rumble animation when scale increases or decreases
  useEffect(() => {
    if (prevScaleRef.current !== scale) {
      prevScaleRef.current = scale;
      setScaleRumble(true);
      const timer = setTimeout(() => setScaleRumble(false), 200);
      return () => clearTimeout(timer);
    }
  }, [scale]);

  const resetArterialShunt = useCallback(() => {
    ampouleCrackedRef.current = false;
    lastShuntBurstTimeRef.current = 0;
    squirrelsDrawnRef.current = 0;
    if (shuntResetTimerRef.current !== null) {
      window.clearTimeout(shuntResetTimerRef.current);
      shuntResetTimerRef.current = null;
    }
    setIsAmpouleCracked(false);
    setShuntPulseId(0);
    setShuntVentedOz(0);
    setSquirrelsDrawnThisDuel(0);
  }, []);

  const triggerArterialShunt = useCallback(
    (ventedDelta: number, requestBurst: boolean) => {
      ampouleCrackedRef.current = true;
      setIsAmpouleCracked(true);

      if (ventedDelta > 0) {
        setShuntVentedOz((prev) => prev + ventedDelta);
      }

      if (shuntResetTimerRef.current !== null) {
        window.clearTimeout(shuntResetTimerRef.current);
      }
      shuntResetTimerRef.current = window.setTimeout(() => {
        setShuntVentedOz(0);
        shuntResetTimerRef.current = null;
      }, 3000);

      const now = Date.now();
      if (requestBurst && now - lastShuntBurstTimeRef.current > 240) {
        lastShuntBurstTimeRef.current = now;
        setShuntPulseId((prev) => prev + 1);
        triggerSfx('glass_shunt');
      } else if (ventedDelta > 0) {
        triggerSfx('blood_fill');
      }
    },
    [triggerSfx]
  );

  // Arterial Shunt safety observer: fractures ampoule & plays shatter burst if pressure reaches +4 on Turn 1
  useEffect(() => {
    if (turnNumber === 1 && scale >= 4 && !ampouleCrackedRef.current) {
      triggerArterialShunt(0, true);
    }
  }, [turnNumber, scale, triggerArterialShunt]);

  // Clear transient Turn 1 callout burst once Turn 2+ begins (leaving persistent glass scar if cracked)
  useEffect(() => {
    if (turnNumber > 1) {
      if (shuntResetTimerRef.current !== null) {
        window.clearTimeout(shuntResetTimerRef.current);
        shuntResetTimerRef.current = null;
      }
      setShuntPulseId(0);
      setShuntVentedOz(0);
    }
  }, [turnNumber]);

  // Sync ChiptuneAudio BGM with screen state and mute status
  useEffect(() => {
    if (!audioEnabled) {
      ChiptuneAudio.stop();
      return;
    }

    // Do not interrupt or overwrite battle/boss music while inspecting overlays or mid-smoke transition
    if (
      screen === 'VIEW_DECK' ||
      screen === 'DEV_MENU' ||
      screen === 'EVENT_HOARDER_SEARCH' ||
      (smokePhase === 'IN' && screen !== 'GAME_OVER')
    ) {
      return;
    }

    if (screen === 'DUEL') {
      if (isLossSequenceActive) {
        if (ChiptuneAudio.currentTrack !== 'gameover') {
          ChiptuneAudio.playGameOver?.(1.6);
        }
        return;
      }
      if (isBossMatch) {
        if (bossState.type === 'BoneLord') {
          const desiredTrack = bossPhase === 3 ? 'bloodmoon-phase3' : 'finalboss';
          if (ChiptuneAudio.currentTrack !== desiredTrack) {
            if (bossPhase === 3) ChiptuneAudio.playFinalBossPhase3?.(0.6);
            else ChiptuneAudio.playFinalBoss?.(1.8);
          }
        } else if (bossState.type === 'Zealot' && ChiptuneAudio.currentTrack !== 'boss-Zealot') {
          ChiptuneAudio.playTheZealot?.(1.5);
        } else if (bossState.type === 'The Begotten' && ChiptuneAudio.currentTrack !== 'boss-The Begotten') {
          ChiptuneAudio.playTheBegotten?.(1.8);
        } else if (bossState.type === 'The Weaver' && ChiptuneAudio.currentTrack !== 'boss-The Weaver') {
          ChiptuneAudio.playTheWeaver?.(1.5);
        }
      } else if (ChiptuneAudio.currentTrack !== 'battle') {
        ChiptuneAudio.playBattle();
      }
    } else if (screen === 'GAME_OVER') {
      if (bossState.ritualEndedVoluntarily) {
        if (ChiptuneAudio.currentTrack !== 'victory') {
          ChiptuneAudio.playVictory?.(2.2);
        }
      } else if (ChiptuneAudio.currentTrack !== 'gameover') {
        ChiptuneAudio.playGameOver?.(2.0);
      }
    } else {
      if (ChiptuneAudio.currentTrack !== 'cabin') {
        ChiptuneAudio.playCabin();
      }
    }
  }, [screen, audioEnabled, isBossMatch, bossState.type, bossState.ritualEndedVoluntarily, bossPhase, smokePhase, showContinueModal, isLossSequenceActive]);

  // Wake suspended AudioContext on first user interaction so Main Menu BGM starts cleanly
  useEffect(() => {
    if (!audioEnabled || screen !== 'SPLASH') return;
    const unlockMenuAudio = () => {
      try {
        if (!ChiptuneAudio.ctx) ChiptuneAudio.init();
        if (ChiptuneAudio.ctx?.state === 'suspended') {
          void ChiptuneAudio.ctx.resume();
        }
        if (ChiptuneAudio.currentTrack !== 'cabin') {
          ChiptuneAudio.playCabin();
        }
        ChiptuneAudio.setOverlayDuck?.(true);
      } catch {}
    };
    window.addEventListener('pointerdown', unlockMenuAudio, { once: true });
    window.addEventListener('keydown', unlockMenuAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockMenuAudio);
      window.removeEventListener('keydown', unlockMenuAudio);
    };
  }, [audioEnabled, screen, showContinueModal]);

  const [showViewDeck, setShowViewDeck] = useState<boolean>(false);

  // Gently sweep music bus low-pass down (~900 Hz) while Pause or Deck overlay is open
  useEffect(() => {
    const shouldDuck = Boolean(showPauseMenu || showViewDeck || screen === 'SPLASH' || screen === 'VIEW_DECK' || screen === 'DEV_MENU' || screen === 'EVENT_HOARDER_SEARCH');
    ChiptuneAudio.setOverlayDuck?.(shouldDuck);
    document.documentElement.setAttribute('data-wx-pause', shouldDuck ? '1' : '0');
  }, [showPauseMenu, showViewDeck, screen]);

  // Cleanup audio nodes on unmount
  useEffect(() => {
    return () => {
      ChiptuneAudio.stop();
    };
  }, []);

  // Shake animation trigger with 0.1s initial delay and 0.3s duration
  const shakeField = () => {
    setTimeout(() => {
      if (duelFieldRef.current) {
        duelFieldRef.current.classList.add('animate-shake');
        setTimeout(() => {
          duelFieldRef.current?.classList.remove('animate-shake');
        }, 300);
      }
    }, 100);
  };
  const [canvasScale, setCanvasScale] = useState(1);

  useEffect(() => {
    const updateCanvasSize = () => {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const scaleX = vw / 1280;
      const scaleY = vh / 720;
      setCanvasScale(Math.min(scaleX, scaleY));
    };
    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    window.addEventListener('orientationchange', updateCanvasSize);
    window.visualViewport?.addEventListener('resize', updateCanvasSize);
    return () => {
      window.removeEventListener('resize', updateCanvasSize);
      window.removeEventListener('orientationchange', updateCanvasSize);
      window.visualViewport?.removeEventListener('resize', updateCanvasSize);
    };
  }, []);
  const openViewDeck = () => {
    setShowViewDeck(true);
  };

  const openDevMenu = () => {
    setPreviousScreen(screen);
    setScreen('DEV_MENU');
  };

  const handleRestartRun = (replaySeed?: unknown) => {
    const seedToReplay = typeof replaySeed === 'string' ? normalizeSeed(replaySeed) : '';
    isForcedDevBossRef.current = false;
    setRunSeedInput(seedToReplay);
    setScreen(seedToReplay ? 'DECK_SELECT' : 'SPLASH');
    setScale(0);
    setBlood(0);
    setTotalOverkillDamage(0);
    pendingJarTierRef.current = 1;
    setJarTier(1);
    setHighestOverkill(0);
    setIsOverkill(false);
    setShowOverkill(false);
    setBones(startingBones);
    setStartingBones(0);
    setCatSacrifices(0);
    startingBonesRef.current = 0;
    setHand([]);
    setDeck([]);
    setPlayerBoard([null, null, null, null]);
    setEnemyBoard([null, null, null, null]);
    setEnemyQueue([null, null, null, null]);
    setMasterDeck([]);
    setStage(1);
    setLevel(1);
    setDuelsCompleted(0);
    setBossPhase(1);
    setIsBossMatch(false);
    setBossTotem(null);
    setActiveTotem({ head: null, body: null });
    setTotemPieces([]);
    setActMap(null);
    actMapRef.current = null;
    preDuelMapRef.current = null;
    setTurnNumber(1);
    resetArterialShunt();
    setIsLossSequenceActive(false);
    setAltarAnimPhase('idle');
    setAltarStageCards(null);
    setCampfireAnimState('idle');
    setGoobertStampedCard(null);
    setGoobertOriginalSnapshot(null);
    setMycoAnimPhase('idle');
    setMycoStageCards(null);
    setBoneLordAnimPhase('idle');
    setBoneLordStageData(null);
    setCarvingPickedTribe(null);
    setCarvingSummonedCard(null);
    setCostBargainPickedType(null);
    setCostBargainRevealedCard(null);
    setEffigyStitchingAnim(false);
    setAnvilSelectedId(null);
    setAnvilStrikeAnim('idle');
    setIsCampfireSafe(false);
    setFlockUsedOptions([]);
    setFlockDisappearingRelics(false);
    flockDisappearingRelicsRef.current = false;
    setFlockBoneDrain(false);
    flockBoneDrainRef.current = false;
    setFlockScaleDebtBattles(0);
    flockScaleDebtBattlesRef.current = 0;
    setFlockExtraSquirrel(false);
    flockExtraSquirrelRef.current = false;
    setFlockNoSquirrelTurns(false);
    flockNoSquirrelTurnsRef.current = false;
    setFlockSquirrelLockDraws(0);
    setFlockStartingScaleBonus(false);
    flockStartingScaleBonusRef.current = false;
    setFlockHandPenalty(false);
    flockHandPenaltyRef.current = false;
    setFlockSquirrelHealthBonus(0);
    flockSquirrelHealthBonusRef.current = 0;
    setFlockExtraOpeningCard(false);
    flockExtraOpeningCardRef.current = false;
    setFlockStartingScalePenalty(false);
    flockStartingScalePenaltyRef.current = false;
    setFlockWorthySquirrels(false);
    flockWorthySquirrelsRef.current = false;
    setFlockNoStartingSquirrel(false);
    flockNoStartingSquirrelRef.current = false;
    setFlockSheepList([]);
    setFlockSelectedSheepId(null);
    setFlockRepicksUsed(0);
    setFlockPendingRemovals(0);
    setFlockRemovalSelectedIds([]);
    setItems(activeVowsRef.current.includes('empty_satchel') ? [null, null, null] : ['coin_purse', 'magical_hat', 'large_matchbook']);
    setItemTargetMode(null);
    setItemTargetSourceSlot(null);
    setCrucifixUsedThisDuel(false);
    setIsAcornActive(false);
    setDieModal(null);
    setShowPauseMenu(false);
    setModalAlert(null);
    setBossState({
      type: null,
      phase: 1,
      phase1CardsPlayed: 0,
      skipNextPlayerTurn: false,
      activeDialogue: null,
      bgHex: '#18181b',
      bgTransitionDuration: 0,
      isRitualComplete: false,
      ritualEndedVoluntarily: false,
    });
    setRunStats({
      bossesDefeated: 0,
      scaleDamageDealt: 0,
      scaleDamageTaken: 0,
      cardsSacrificed: 0,
      enemyCardsDestroyed: 0,
      grizzlyWallsSurvived: 0,
      clearedStages: 0,
      finalBossesDefeated: 0,
    });
  };

                                                 // Ant Count calculation across both sides of the board
  const getAntCount = useCallback((pBoard: (CardDef | null)[] = playerBoard, eBoard: (CardDef | null)[] = enemyBoard): number => {
    let count = 0;
    pBoard.forEach(c => { if (c?.tags?.includes('Ant')) count++; });
    eBoard.forEach(c => { if (c?.tags?.includes('Ant')) count++; });
    return count;
  }, [playerBoard, enemyBoard]);

  // Attack Calculation (Ants, Lammergeier, Leaders, Stinky, Vertibrae)
  const getCardAttack = useCallback((
    card: CardDef | null,
    laneIndex?: number,
    isPlayer?: boolean,
    customPBoard?: (CardDef | null)[],
    customEBoard?: (CardDef | null)[],
    isQueue?: boolean
  ): number => {
    if (!card) return 0;
    let base = card.attack || 0;

    const currentPBoard = customPBoard || playerBoard;
    const currentEBoard = customEBoard || enemyBoard;

    if (card.sigils?.includes('Shadow')) {
      // Under Shadow, base attack is locked to the swapped health value stored on the card.
      // Dynamic base bonuses (Ant count, Lammergeier bones) do not double-dip.
      base = card.attack || 0;
    } else if (card.sigils?.includes('Shadow')) {
      // Under Shadow, base attack is locked to the swapped health value stored on the card.
      // Dynamic base bonuses (Ant count, Lammergeier bones) do not double-dip.
      base = card.attack || 0;
    } else if (card.tags?.includes('Ant')) {
      base = getAntCount(currentPBoard, currentEBoard) + (card.attack || 0);
    } else if (isCardNamed(card.name, "Lammergeier")) {
      base = (isPlayer !== false ? Math.floor((bones || 0) / 2) : 0) + (card.attack || 0);
    }

    let leaderBonus = 0;
    let vertibraeBonus = 0;
    let stinkyPenalty = 0;

    // Leader buffs, Vertibrae buffs, and Stinky penalties strictly apply to active frontline combatants.
    // Backrow queue cards are waiting off-field and have no active adjacent neighbors.
    if (!isQueue && laneIndex !== undefined && isPlayer !== undefined) {
      const board = isPlayer ? currentPBoard : currentEBoard;
      const oppBoard = isPlayer ? currentEBoard : currentPBoard;

      const leftNeighbor = laneIndex > 0 ? board[laneIndex - 1] : null;
      const rightNeighbor = laneIndex < 3 ? board[laneIndex + 1] : null;

      // Only give the Leader buff if the neighbor is alive (health > 0)
      if (leftNeighbor && (leftNeighbor.health || 0) > 0 && leftNeighbor.sigils.includes('Leader')) {
        leaderBonus += 1;
      }
      if (rightNeighbor && (rightNeighbor.health || 0) > 0 && rightNeighbor.sigils.includes('Leader')) {
        leaderBonus += 1;
      }

      // Vertibrae had the exact same bug with Demon Elk, so we fix that too
      if (card.name === "Vertibrae") {
        if (leftNeighbor && (leftNeighbor.health || 0) > 0 && isCardNamed(leftNeighbor.name, "Demon Elk")) {
          vertibraeBonus += 1;
        }
        if (rightNeighbor && (rightNeighbor.health || 0) > 0 && isCardNamed(rightNeighbor.name, "Demon Elk")) {
          vertibraeBonus += 1;
        }
      }

      if (oppBoard[laneIndex]?.sigils.includes('Stinky') || oppBoard.some(c => c?.isMassive && c.sigils.includes('Stinky'))) {
        stinkyPenalty = 1;
      }
    }

    return Math.max(0, base + leaderBonus + vertibraeBonus - stinkyPenalty);
  }, [playerBoard, enemyBoard, bones, getAntCount]);

  // Stage names generator
  const STAGE_POOL = ["Forgotten Graveyard", "Sunken Crypts", "Desolate Ossuary", "Charnel Grounds"];
  const stagePoolRef = useRef<string[]>([...STAGE_POOL]);
  const getRandomStageName = (): string => {
    if (stagePoolRef.current.length === 0) {
      stagePoolRef.current = [...STAGE_POOL];
    }
    const idx = Math.floor(Math.random() * stagePoolRef.current.length);
    return stagePoolRef.current.splice(idx, 1)[0];
  };

  // --- Squirrel Blood-Debt Exhaustion (After 13 drawn squirrels, each costs -1 Blood Gauge, lethal at -5) ---
  const triggerBloodDebtDefeat = () => {
    const debtQuotes = [
      "The Squirrel pile ran dry... and took your blood instead.",
      "Thirteen was mercy. The rest was debt.",
      "You bled yourself hollow reaching for one more Squirrel.",
      "Too many small offerings. The Runnel is empty.",
    ];
    setPhase('COMBAT');
    setLossQuote(debtQuotes[Math.floor(Math.random() * debtQuotes.length)]);
    setIsHeavyRecoil(true);
    setIsLossSequenceActive(true);
    triggerSfx('defeat');
    if (audioEnabled && ChiptuneAudio.currentTrack !== 'gameover') {
      ChiptuneAudio.playGameOver?.(1.6);
    }
    window.setTimeout(() => {
      setIsHeavyRecoil(false);
    }, 420);
    window.setTimeout(() => {
      setIsLossSequenceActive(false);
      handleLossMatch();
    }, 3220);
  };

  const applySquirrelDrawCost = (drawnCount: number): boolean => {
    if (drawnCount <= 0) return false;
    const prevDrawn = squirrelsDrawnRef.current;
    const nextDrawn = prevDrawn + drawnCount;
    squirrelsDrawnRef.current = nextDrawn;
    setSquirrelsDrawnThisDuel(nextDrawn);

    const bloodPenalty =
      Math.max(0, nextDrawn - SQUIRREL_FREE_LIMIT) -
      Math.max(0, prevDrawn - SQUIRREL_FREE_LIMIT);

    if (prevDrawn < SQUIRREL_FREE_LIMIT && nextDrawn >= SQUIRREL_FREE_LIMIT && bloodPenalty === 0) {
      addLog("The Squirrel pile has bled dry (13 drawn). Every Squirrel drawn hereafter costs -1 Blood on the Runnel!");
    }

    if (bloodPenalty > 0) {
      const nextScale = scale - bloodPenalty;
      setScale(nextScale);
      triggerSfx('blood_drain');
      addLog(
        `Blood Debt! Drawing ${bloodPenalty === 1 ? 'a Squirrel' : `${bloodPenalty} Squirrels`} from the bled-dry pile drained -${bloodPenalty} Blood from your Runnel.`
      );
      if (nextScale <= -5) {
        addLog("Your Blood Runnel emptied to -5 from Blood Debt!");
        triggerBloodDebtDefeat();
        return true;
      }
    }
    return false;
  };

  // --- Draw Mechanics ---
  const handleDraw = (type: 'sacrifice' | 'main') => {
    if (phase !== 'DRAW' || isLossSequenceActive) return;
    if (type === 'sacrifice' && flockNoSquirrelTurnsRef.current && flockSquirrelLockDraws > 0) {
      triggerSfx('hit');
      addLog(`The Zealot's curse seals your Squirrel pile (${flockSquirrelLockDraws} turn${flockSquirrelLockDraws === 1 ? '' : 's'} remaining).`);
      return;
    }
    let card: CardDef;
    let drewSquirrel = false;
    if (type === 'sacrifice') {
      drewSquirrel = true;
      card = applyPlayerTotem(cloneCard(TOKEN_SQUIRREL, ouroborosBuffs), activeTotem);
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
      addLog("Drew a Squirrel.");
    } else {
      if (deck.length === 0) {
        drewSquirrel = true;
        addLog("Your deck is empty! A Squirrel approaches out of pity.");
        card = applyPlayerTotem(cloneCard(TOKEN_SQUIRREL, ouroborosBuffs), activeTotem);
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
      } else {
        const remaining = [...deck];
        const drawn = remaining.pop()!;
        setDeck(remaining);
        card = transformAmorphous(applyPlayerTotem(drawn, activeTotem), duelRngRef.current);
        addLog(`Drew ${getCardDisplayName(card.name)}.`);
      }
    }
    if (flockSquirrelLockDraws > 0) {
      setFlockSquirrelLockDraws(prev => Math.max(0, prev - 1));
    }
    setHand(prev => [...prev, card]);

    if (drewSquirrel) {
      const diedToBloodDebt = applySquirrelDrawCost(1);
      if (diedToBloodDebt) return;
    }

    if (bossState.type === 'Zealot' && bossState.phase === 2 && bossState.skipNextPlayerTurn) {
      setZealotParalyzedBanner(true);
    }

    // --- ITEM EFFECT: Flaming Skeleton Spread at End of Opponent Turn ---
    setEnemyBoard(prev => {
      const next = [...prev];
      let spreadOccurred = false;
      for (let i = 0; i < 4; i++) {
        if (next[i]?.name === 'Flaming Skeleton') {
          const adjLanes = [i - 1, i + 1].filter(l => l >= 0 && l <= 3);
          for (const adj of adjLanes) {
            if (next[adj]?.name === 'Skeleton') {
              next[adj] = {
                ...cloneCard(CARD_FLAMING_SKELETON),
                id: `flaming-skeleton-${Date.now()}-${adj}`
              };
              spreadOccurred = true;
              addLog(`The inferno catches! Skeleton in lane ${adj + 1} becomes a Flaming Skeleton.`);
            }
          }
        }
      }
      return spreadOccurred ? next : prev;
    });

    setPhase('PLAY');
    triggerSfx('draw');
  };

  // --- Hand Selection & Undo Backup ---
  const cancelHandSelection = () => {
    if (backupState && (blood > backupState.blood || bones > backupState.bones || JSON.stringify(playerBoard) !== JSON.stringify(backupState.playerBoard))) {
      setPlayerBoard(backupState.playerBoard);
      setBlood(backupState.blood);
      setBones(backupState.bones);
      setHand(backupState.hand);
      setMorselStats(backupState.morselStats);
      addLog("Sacrifice sequence cancelled. Sacrificed creatures restored to board.");
    }
    setSelectedHandIndex(null);
    setBackupState(null);
    setSacrificedUnkillableCardIds([]);
  };

  const selectHandCard = (idx: number) => {
    if (phase !== 'PLAY') return;

    if (selectedHandIndex === idx) {
      cancelHandSelection();
    } else {
      if (selectedHandIndex !== null && backupState && (blood > backupState.blood || bones > backupState.bones || JSON.stringify(playerBoard) !== JSON.stringify(backupState.playerBoard))) {
        setPlayerBoard(backupState.playerBoard);
        setBlood(backupState.blood);
        setBones(backupState.bones);
        setHand(backupState.hand);
        setMorselStats(backupState.morselStats);
        addLog("Sacrifice sequence cancelled due to switching cards.");
        setSelectedHandIndex(null);
        setBackupState(null);
        setSacrificedUnkillableCardIds([]);
        return;
      }
      setSelectedHandIndex(idx);
      setBackupState({
        playerBoard: JSON.parse(JSON.stringify(playerBoard)),
        blood,
        bones,
        hand: JSON.parse(JSON.stringify(hand)),
        morselStats: { ...morselStats }
      });
      setSacrificedUnkillableCardIds([]);
    }
  };

  // --- Playing Cards & Sacrifices ---
  const handlePlayerSlotClick = useCallback(async (laneIndex: number, specificHandIndex?: number) => {
    if (phase !== 'PLAY' || sacrificingLane !== null) return;

    const activeHandIndex = specificHandIndex !== undefined ? specificHandIndex : selectedHandIndex;

    if (activeHandIndex === null) {
      if (playerBoard[laneIndex]) {
        addLog("Select a card from your hand first to play it or sacrifice for it.");
      }
      return;
    }

    const existingCard = playerBoard[laneIndex];

    // SACRIFICE LOGIC
    if (existingCard) {
      const existingSacKey = existingCard.id || existingCard.name || '';
      if (existingSacKey && sacrificedUnkillableCardIds.includes(existingSacKey)) {
        addLog(`${getCardDisplayName(existingCard.name)} has already been sacrificed for this summon.`);
        return;
      }
      const targetCard = hand[activeHandIndex];
      if (!targetCard) return;

      const requiredBlood = targetCard.cost || 0;
      if (requiredBlood <= 0) {
        addLog(`${getCardDisplayName(targetCard.name)} does not require blood.`);
        return;
      }

      if (blood >= requiredBlood) {
        addLog(`You already have enough blood to summon ${getCardDisplayName(targetCard.name)}.`);
        return;
      }

      const hasSacrificeOverride =
        existingCard.sigils.includes('Worthy Sacrifice') || existingCard.sigils.includes('Many Lives');

      if (existingCard.unsacrificable && !hasSacrificeOverride) {
        addLog(`${getCardDisplayName(existingCard.name)} cannot be sacrificed.`);
        return;
      }

      const cardIdentifier = existingCard.id || existingCard.name || '';
      if (existingCard.sigils.includes('Unkillable') && sacrificedUnkillableCardIds.includes(cardIdentifier)) {
        addLog(`${getCardDisplayName(existingCard.name)} (Unkillable) has already been sacrificed for this summon attempt.`);
        return;
      }

      // Ensure drag-to-sacrifice also anchors selection & undo backup cleanly
      if (selectedHandIndex !== activeHandIndex) {
        setSelectedHandIndex(activeHandIndex);
      }
      if (!backupState) {
        setBackupState({
          playerBoard: JSON.parse(JSON.stringify(playerBoard)),
          blood,
          bones,
          hand: JSON.parse(JSON.stringify(hand)),
          morselStats: { ...morselStats }
        });
      }

      {
        triggerSfx('sacrifice');

        if (isCardNamed(existingCard.name, "Ouroboros")) {
          const nextBuff = ouroborosBuffs + 1;
          setOuroborosBuffs(nextBuff);
          setMasterDeck(prev => prev.map(c => {
            if (isCardNamed(c.name, "Ouroboros")) {
              return { ...c, attack: (c.attack || 0) + 1, health: (c.health || 0) + 1 };
            }
            return c;
          }));
          addLog("Ouroboros was sacrificed! Its eternal form grows stronger (+1/+1).");
        }

        if (existingCard.sigils.includes('Morsel')) {
          setMorselStats(prev => ({
            attack: prev.attack + (existingCard.attack || 0),
            health: prev.health + (existingCard.health || 0)
          }));
          addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}! Morsel buffs (+${existingCard.attack || 0}/+${existingCard.health || 0}) ready for next creature.`);
        }

        const bloodYield = existingCard.sigils.includes('Worthy Sacrifice') ? 3 : 1;
        const boneYield = existingCard.sigils.includes('Bone King') ? 4 : 1;

        setBlood(b => b + bloodYield);
        setBones(b => b + boneYield);
        setRunStats(prev => ({
          ...prev,
          cardsSacrificed: prev.cardsSacrificed + 1,
        }));
        addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}. Gained ${bloodYield} Blood and ${boneYield} Bone(s).`);

        if (isTutorialDuel && !tutorialSacrificeTriggered) {
          setTutorialSacrificeTriggered(true);
          setDialogueTotalSteps(2);
          setBossState(prev => ({
            ...prev,
            activeDialogue: "Bones build up from every one of your creatures felled…",
          }));
          setDialogueQueue(["Bones are spent on creatures that cost Bones instead of Blood.", "Commit to your actions."]);
          setDialogueTotalSteps(3);
        }


          let catAscended = false;
          if (isCardNamed(existingCard.name, 'Cat')) {
            const CAT_ASCENSION_SACRIFICES = 9;
            const nextCatSacs = catSacrifices + 1;
            setCatSacrifices(nextCatSacs);
            if (nextCatSacs >= CAT_ASCENSION_SACRIFICES && ALL_CARD_LOOKUP['Anubis']) {
              catAscended = true;
              const catBase = ALL_CARD_LOOKUP['Cat'];
              const anubisBase = ALL_CARD_LOOKUP['Anubis'];
              const buildAnubis = (src: CardDef): CardDef => {
                const evolved = cloneCard(anubisBase, ouroborosBuffs);
                evolved.id = src.id;
                if ((src as any).masterId) (evolved as any).masterId = (src as any).masterId;
                evolved.attack = (anubisBase.attack || 0) + Math.max(0, (src.attack || 0) - (catBase?.attack || 0));
                evolved.health = (anubisBase.health || 0) + Math.max(0, (src.health || 0) - (catBase?.health || 0));
                if (src.isGoobertClone) evolved.isGoobertClone = true;
                if (src.isMycologistCombined) evolved.isMycologistCombined = true;
                evolved.sigils = Array.from(new Set([...(anubisBase.sigils || []), ...(src.sigils || []), 'Many Lives']));
                (evolved as any).hasEvolved = true;
                return evolved;
              };
              const targetMasterId = (existingCard as any).masterId || existingCard.id;
              setMasterDeck(prev => prev.map(c =>
                (c.id === targetMasterId || ((c as any).masterId && (c as any).masterId === targetMasterId)) && isCardNamed(c.name, 'Cat')
                  ? buildAnubis(c)
                  : c
              ));
              if (existingCard.sigils.includes('Many Lives')) {
                setSacrificedUnkillableCardIds(prev => [...prev, existingCard.id || existingCard.name || '']);
                setPlayerBoard(prev => {
                  const copy = [...prev];
                  const cur = copy[laneIndex];
                  if (!cur) return prev;
                  copy[laneIndex] = applyPlayerTotem(buildAnubis(cur), activeTotem);
                  return copy;
                });
                spawnSigilBadge(true, laneIndex, 'ANUBIS', 'gold');
                addLog("Cat's nine lives are spent—it ascends into Anubis and retains Many Lives!");
                return;
              }
            }
          }

          if (existingCard.sigils.includes('Many Lives') && !catAscended) {
            setSacrificedUnkillableCardIds(prev => [...prev, existingCard.id || existingCard.name || '']);
            if (isCardNamed(existingCard.name, 'Experiment')) {
              const nextTransformed = !existingCard.isTransformed;
              setPlayerBoard(prev => {
                const copy = [...prev];
                const cur = copy[laneIndex];
                if (!cur) return prev;
                if (nextTransformed) {
                  const hadAirborne = (cur.sigils || []).includes('Airborne');
                  copy[laneIndex] = {
                    ...cur,
                    isTransformed: true,
                    attack: (cur.attack || 0) + 2,
                    sigils: hadAirborne ? cur.sigils : [...(cur.sigils || []), 'Airborne'],
                    experimentGrantedAirborne: !hadAirborne,
                  };
                } else {
                  const nextSigils = cur.experimentGrantedAirborne
                    ? (cur.sigils || []).filter(s => s !== 'Airborne')
                    : (cur.sigils || []);
                  copy[laneIndex] = {
                    ...cur,
                    isTransformed: false,
                    attack: Math.max(0, (cur.attack || 0) - 2),
                    sigils: nextSigils,
                    experimentGrantedAirborne: false,
                  };
                }
                return copy;
              });
              addLog(
                nextTransformed
                  ? `${getCardDisplayName(existingCard.name)} convulses under the knife—sprouting wings (+2 ATK, Airborne)!`
                  : `${getCardDisplayName(existingCard.name)} collapses back into its docile form (-2 ATK, lost Airborne).`
              );
            } else {
              addLog(`${getCardDisplayName(existingCard.name)} was sacrificed but remains on the board thanks to Many Lives!`);
            }
            return;
          }

          // Trigger physical collapse animation before clearing board slot
          setSacrificingLane(laneIndex);
          await new Promise(res => setTimeout(res, 220));
          setSacrificingLane(null);

          setPlayerBoard(prev => {
            const copy = [...prev];
            copy[laneIndex] = null;
            return copy;
          });

          if (existingCard.sigils.includes('Unkillable')) {
            setSacrificedUnkillableCardIds(prev => [...prev, cardIdentifier]);
            const masterCard = masterDeck.find(c => c.id === existingCard.id);
            const returned = cloneCard(masterCard || existingCard, ouroborosBuffs);
            if (isCardNamed(existingCard.name, 'Ouroboros')) {
              returned.attack = (existingCard.attack || 0) + 1;
              returned.health = (existingCard.health || 0) + 1;
            }
            setHand(prev => [...prev, applyPlayerTotem(transformAmorphous(returned, duelRngRef.current), activeTotem)]);
            addLog(`${getCardDisplayName(existingCard.name)} returned to hand (Unkillable)!`);
          } else if (existingCard.sigils.includes('Pack-Animal')) {
            const masterCard = masterDeck.find(c => c.id === existingCard.id);
            const returned = cloneCard(masterCard || existingCard, ouroborosBuffs);
            returned.attack = Math.max(returned.attack || 0, existingCard.attack || 0);
            returned.health = Math.max(returned.health || 0, existingCard.health || 0);
            if (isCardNamed(existingCard.name, 'Ouroboros')) {
              returned.attack = (existingCard.attack || 0) + 1;
              returned.health = (existingCard.health || 0) + 1;
            }
            const baseSigils = masterCard?.sigils || existingCard.sigils.filter(s => s !== activeTotem?.body);
            returned.sigils = Array.from(new Set(baseSigils));
            setDeck(prev => [transformAmorphous(returned, duelRngRef.current), ...prev]);
            addLog(`${getCardDisplayName(existingCard.name)} returned to the bottom of your deck (Pack-Animal)!`);
          }
          return;
      }
    }

    // PLAY CARD INTO EMPTY SLOT
    if (!existingCard && activeHandIndex !== null) {
      const cardToPlay = hand[activeHandIndex];
      if (!cardToPlay) return;
      const requiredBlood = cardToPlay.cost || 0;
      const requiredBones = cardToPlay.boneCost || 0;

      const canAfford = blood >= requiredBlood && bones >= requiredBones;

      if (!canAfford) {
        addLog(`Not enough resources! Requires ${requiredBlood ? `${requiredBlood} Blood ` : ''}${requiredBones ? `${requiredBones} Bones` : ''}.`);
        return;
      }

      // All blood must be consumed when a summon is successful
      setBlood(0);
      setBones(b => Math.max(0, b - requiredBones));
      if (requiredBones > 0) {
        triggerBoneShake();
      }

      const playedCard = cloneCard(cardToPlay, ouroborosBuffs);
      if (!playedCard.id) playedCard.id = `card-${Date.now()}-${Math.random()}`;
      (playedCard as any).masterId = (cardToPlay as any).masterId || cardToPlay.id;
      triggerSummonWipe(playedCard.id);

      if (playedCard.name.startsWith("Red ")) {
        playedCard.wasPlayedThisDuel = true;
        setMasterDeck(prev => prev.map(c => 
          (c.id === cardToPlay.id || c.name === cardToPlay.name) 
            ? { ...c, wasPlayedThisDuel: true } 
            : c
        ));
      }

      if (morselStats.attack > 0 || morselStats.health > 0) {
        playedCard.attack = (playedCard.attack || 0) + morselStats.attack;
        playedCard.health = (playedCard.health || 0) + morselStats.health;
        spawnSigilBadge(true, laneIndex, `MORSEL +${morselStats.attack}/+${morselStats.health}`, 'emerald');
        addLog(`${getCardDisplayName(playedCard.name)} consumed the Morsel, gaining +${morselStats.attack}/+${morselStats.health}!`);
        setMorselStats({ attack: 0, health: 0 });
      }

      if (activeTotem.head && activeTotem.body && cardMatchesTribe(playedCard, activeTotem.head)) {
        spawnSigilBadge(true, laneIndex, `EFFIGY: ${activeTotem.body.toUpperCase()}`, 'violet');
      }
      setPlayerBoard(prev => {
        const copy = [...prev];
        copy[laneIndex] = playedCard;
        return copy;
      });

      setHand(prev => prev.filter((_, idx) => idx !== activeHandIndex));
      setSelectedHandIndex(null);
      setBackupState(null);
      setSacrificedUnkillableCardIds([]);
      triggerSfx('play');
      addLog(`Played ${getCardDisplayName(playedCard.name)} in lane ${laneIndex + 1}.`);

      // On-play sigil triggers
      if (playedCard.sigils.includes('Fecundity')) {
        const fecundityCopy = cloneCard(playedCard, ouroborosBuffs);
        fecundityCopy.sigils = fecundityCopy.sigils.filter(s => s !== 'Fecundity');
        setHand(prev => [...prev, applyPlayerTotem(fecundityCopy, activeTotem)]);
        addLog(`${getCardDisplayName(playedCard.name)} duplicated into your hand!`);
      }
      if (playedCard.sigils.includes('Rabbit Hole')) {
        const extraSigils = playedCard.sigils.filter(s => s !== 'Rabbit Hole');
        const rabbit = cloneCard(TOKEN_RABBIT);
        extraSigils.forEach(s => {
          if (!rabbit.sigils.includes(s)) rabbit.sigils.push(s);
        });
        setHand(prev => [...prev, applyPlayerTotem(rabbit, activeTotem)]);
        addLog(`A Rabbit emerged from the Warren into your hand!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
      }
      if (playedCard.sigils.includes('Ant Spawner')) {
        const ant = cloneCard(ALL_CARD_LOOKUP['Worker Ant']);
        setHand(prev => [...prev, applyPlayerTotem(ant, activeTotem)]);
        addLog("A Worker Ant scurried into your hand!");
      }
      if (playedCard.sigils.includes('Demon Spawn')) {
        const extraSigils = playedCard.sigils.filter(s => s !== 'Demon Spawn');
        setPlayerBoard(prev => {
          const nextBoard = [...prev];
          const createChime = (variant: 1 | 2) => {
            const chime = cloneCard(TOKEN_CHIME);
        chime.artUrl = `${import.meta.env.BASE_URL || './'}assets/cardart/chime${variant}.png`;
            chime.id = `chime-${Date.now()}-${Math.random()}`;
            extraSigils.forEach(s => {
              if (!chime.sigils.includes(s)) chime.sigils.push(s);
            });
            triggerSummonWipe(chime.id);
            return applyPlayerTotem(chime, activeTotem);
          };
          if (laneIndex > 0 && !nextBoard[laneIndex - 1]) {
            nextBoard[laneIndex - 1] = createChime(2);
          }
          if (laneIndex < 3 && !nextBoard[laneIndex + 1]) {
            nextBoard[laneIndex + 1] = createChime(1);
          }
          return nextBoard;
        });
        addLog(`Chimes sounded, materializing in adjacent spaces!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
      }
      if (playedCard.sigils.includes('Dam Builder')) {
        const extraSigils = playedCard.sigils.filter(s => s !== 'Dam Builder');
        setPlayerBoard(prev => {
          const nextBoard = [...prev];
          const createDam = () => {
            const dam = cloneCard(TOKEN_DAM);
            dam.id = `dam-${Date.now()}-${Math.random()}`;
            extraSigils.forEach(s => {
              if (!dam.sigils.includes(s)) dam.sigils.push(s);
            });
            triggerSummonWipe(dam.id);
            return applyPlayerTotem(dam, activeTotem);
          };
          if (laneIndex > 0 && !nextBoard[laneIndex - 1]) {
            nextBoard[laneIndex - 1] = createDam();
          }
          if (laneIndex < 3 && !nextBoard[laneIndex + 1]) {
            nextBoard[laneIndex + 1] = createDam();
          }
          return nextBoard;
        });
        addLog(`Dams constructed in adjacent spaces!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
      }
      if (!enemyBoard[laneIndex]) {
        const guardianIdx = enemyBoard.findIndex(c => c?.sigils.includes('Guardian'));
        if (guardianIdx !== -1) {
          const gCard = enemyBoard[guardianIdx];
          if (gCard) {
            const cardId = gCard.id || `guardian-${guardianIdx}-${Date.now()}`;
            gCard.id = cardId;
            await triggerLateralMove(cardId, laneIndex - guardianIdx);
            setEnemyBoard(prev => {
              const nextBoard = [...prev];
              nextBoard[laneIndex] = gCard;
              nextBoard[guardianIdx] = null;
              return nextBoard;
            });
            addLog(`Enemy ${getCardDisplayName(gCard.name)} leaped to guard lane ${laneIndex + 1}!`);
          }
        }
      }
      if (playedCard.sigils.includes('Hoarder')) {
        if (deck.length > 0) {
          setScreen('EVENT_HOARDER_SEARCH');
        } else {
          addLog(`Your deck is empty. ${getCardDisplayName(playedCard.name)} found nothing.`);
        }
      }
    }
  }, [
    phase,
    selectedHandIndex,
    playerBoard,
    enemyBoard,
    blood,
    bones,
    hand,
    deck.length,
    backupState,
    sacrificedUnkillableCardIds,
    ouroborosBuffs,
    catSacrifices,
    masterDeck,
    activeTotem,
    morselStats,
    addLog,
    triggerSfx
  ]);

  handlePlayerSlotClickRef.current = handlePlayerSlotClick;

  // Keep fresh battle snapshot in ref for synchronous drag hit-testing & marking
  battleDragSnapshotRef.current = {
    playerBoard,
    blood,
    bones,
    sacrificedUnkillableCardIds,
  };

  const isBoardCardSacrificable = useCallback((c: CardDef | null, sacrificedIds: string[]): boolean => {
    if (!c) return false;
    const hasSacrificeOverride = c.sigils.includes('Worthy Sacrifice') || c.sigils.includes('Many Lives');
    if (c.unsacrificable && !hasSacrificeOverride) return false;
    const key = c.id || c.name || '';
    if (key && sacrificedIds.includes(key)) return false;
    return true;
  }, []);

  const handleBatchDragSacrificeAndSummon = useCallback(async (
    cardIndex: number,
    markedLanes: number[],
    dropLane: number,
    summonAfter: boolean
  ) => {
    if (phase !== 'PLAY' || sacrificingLane !== null || sacrificingLanes.length > 0) return;
    const cardToPlay = hand[cardIndex];
    if (!cardToPlay) return;

    const reqBlood = cardToPlay.cost || 0;
    const reqBones = cardToPlay.boneCost || 0;

    // Validate marked lanes against current board
    const validMarked: number[] = [];
    const seenIds = new Set<string>(sacrificedUnkillableCardIds);
    for (const l of markedLanes) {
      const c = playerBoard[l];
      if (!c) continue;
      if (!isBoardCardSacrificable(c, Array.from(seenIds))) continue;
      const key = c.id || c.name || '';
      if (key) seenIds.add(key);
      validMarked.push(l);
    }

    if (validMarked.length === 0) {
      handlePlayerSlotClickRef.current(dropLane, cardIndex);
      return;
    }

    // Anchor selection & undo backup if partial sacrifice only
    if (!summonAfter) {
      if (selectedHandIndex !== cardIndex) {
        setSelectedHandIndex(cardIndex);
      }
      if (!backupState) {
        setBackupState({
          playerBoard: JSON.parse(JSON.stringify(playerBoard)),
          blood,
          bones,
          hand: JSON.parse(JSON.stringify(hand)),
          morselStats: { ...morselStats }
        });
      }
    }

    triggerSfx('sacrifice');

    let gainedBlood = 0;
    let gainedBones = 0;
    let batchMorselAtk = 0;
    let batchMorselHp = 0;
    let batchOuroborosInc = 0;
    let runningCatSacs = catSacrifices;
    const nextUnkillableIds = [...sacrificedUnkillableCardIds];
    const returnedToHand: CardDef[] = [];
    const returnedToDeck: CardDef[] = [];
    const vacatingLanes: number[] = [];
    const updatedBoard = [...playerBoard];
    const anubisMasterIds: string[] = [];

    for (const laneIdx of validMarked) {
      const existingCard = updatedBoard[laneIdx];
      if (!existingCard) continue;

      if (isCardNamed(existingCard.name, 'Ouroboros')) {
        batchOuroborosInc += 1;
        addLog("Ouroboros was sacrificed! Its eternal form grows stronger (+1/+1).");
      }

      if (existingCard.sigils.includes('Morsel')) {
        batchMorselAtk += existingCard.attack || 0;
        batchMorselHp += existingCard.health || 0;
        addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}! Morsel buffs (+${existingCard.attack || 0}/+${existingCard.health || 0}) ready for next creature.`);
      }

      const bloodYield = existingCard.sigils.includes('Worthy Sacrifice') ? 3 : 1;
      const boneYield = existingCard.sigils.includes('Bone King') ? 4 : 1;
      gainedBlood += bloodYield;
      gainedBones += boneYield;
      addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}. Gained ${bloodYield} Blood and ${boneYield} Bone(s).`);

      const cardIdentifier = existingCard.id || existingCard.name || '';
      let catAscended = false;
      if (isCardNamed(existingCard.name, 'Cat')) {
        const CAT_ASCENSION_SACRIFICES = 9;
        runningCatSacs += 1;
        if (runningCatSacs >= CAT_ASCENSION_SACRIFICES && ALL_CARD_LOOKUP['Anubis']) {
          catAscended = true;
          const catBase = ALL_CARD_LOOKUP['Cat'];
          const anubisBase = ALL_CARD_LOOKUP['Anubis'];
          const buildAnubis = (src: CardDef): CardDef => {
            const evolved = cloneCard(anubisBase, ouroborosBuffs + batchOuroborosInc);
            evolved.id = src.id;
            if ((src as any).masterId) (evolved as any).masterId = (src as any).masterId;
            evolved.attack = (anubisBase.attack || 0) + Math.max(0, (src.attack || 0) - (catBase?.attack || 0));
            evolved.health = (anubisBase.health || 0) + Math.max(0, (src.health || 0) - (catBase?.health || 0));
            if (src.isGoobertClone) evolved.isGoobertClone = true;
            if (src.isMycologistCombined) evolved.isMycologistCombined = true;
            evolved.sigils = Array.from(new Set([...(anubisBase.sigils || []), ...(src.sigils || []), 'Many Lives']));
            (evolved as any).hasEvolved = true;
            return evolved;
          };
          const targetMasterId = (existingCard as any).masterId || existingCard.id;
          if (targetMasterId) anubisMasterIds.push(targetMasterId);
          if (existingCard.sigils.includes('Many Lives')) {
            if (cardIdentifier) nextUnkillableIds.push(cardIdentifier);
            updatedBoard[laneIdx] = applyPlayerTotem(buildAnubis(existingCard), activeTotem);
            spawnSigilBadge(true, laneIdx, 'ANUBIS', 'gold');
            addLog("Cat's nine lives are spent—it ascends into Anubis and retains Many Lives!");
            continue;
          }
        }
      }

      if (existingCard.sigils.includes('Many Lives') && !catAscended) {
        if (cardIdentifier) nextUnkillableIds.push(cardIdentifier);
        if (isCardNamed(existingCard.name, 'Experiment')) {
          const nextTransformed = !existingCard.isTransformed;
          if (nextTransformed) {
            const hadAirborne = (existingCard.sigils || []).includes('Airborne');
            updatedBoard[laneIdx] = {
              ...existingCard,
              isTransformed: true,
              attack: (existingCard.attack || 0) + 2,
              sigils: hadAirborne ? existingCard.sigils : [...(existingCard.sigils || []), 'Airborne'],
              experimentGrantedAirborne: !hadAirborne,
            };
          } else {
            const nextSigils = existingCard.experimentGrantedAirborne
              ? (existingCard.sigils || []).filter(s => s !== 'Airborne')
              : (existingCard.sigils || []);
            updatedBoard[laneIdx] = {
              ...existingCard,
              isTransformed: false,
              attack: Math.max(0, (existingCard.attack || 0) - 2),
              sigils: nextSigils,
              experimentGrantedAirborne: false,
            };
          }
          addLog(
            nextTransformed
              ? `${getCardDisplayName(existingCard.name)} convulses under the knife—sprouting wings (+2 ATK, Airborne)!`
              : `${getCardDisplayName(existingCard.name)} collapses back into its docile form (-2 ATK, lost Airborne).`
          );
        } else {
          addLog(`${getCardDisplayName(existingCard.name)} was sacrificed but remains on the board thanks to Many Lives!`);
        }
        continue;
      }

      vacatingLanes.push(laneIdx);
      updatedBoard[laneIdx] = null;

      if (existingCard.sigils.includes('Unkillable')) {
        if (cardIdentifier) nextUnkillableIds.push(cardIdentifier);
        const masterCard = masterDeck.find(c => c.id === existingCard.id);
        const returned = cloneCard(masterCard || existingCard, ouroborosBuffs + batchOuroborosInc);
        if (isCardNamed(existingCard.name, 'Ouroboros')) {
          returned.attack = (existingCard.attack || 0) + 1;
          returned.health = (existingCard.health || 0) + 1;
        }
        returnedToHand.push(applyPlayerTotem(transformAmorphous(returned, duelRngRef.current), activeTotem));
        addLog(`${getCardDisplayName(existingCard.name)} returned to hand (Unkillable)!`);
      } else if (existingCard.sigils.includes('Pack-Animal')) {
        const masterCard = masterDeck.find(c => c.id === existingCard.id);
        const returned = cloneCard(masterCard || existingCard, ouroborosBuffs + batchOuroborosInc);
        returned.attack = Math.max(returned.attack || 0, existingCard.attack || 0);
        returned.health = Math.max(returned.health || 0, existingCard.health || 0);
        if (isCardNamed(existingCard.name, 'Ouroboros')) {
          returned.attack = (existingCard.attack || 0) + 1;
          returned.health = (existingCard.health || 0) + 1;
        }
        const baseSigils = masterCard?.sigils || existingCard.sigils.filter(s => s !== activeTotem?.body);
        returned.sigils = Array.from(new Set(baseSigils));
        returnedToDeck.push(transformAmorphous(returned, duelRngRef.current));
        addLog(`${getCardDisplayName(existingCard.name)} returned to the bottom of your deck (Pack-Animal)!`);
      }
    }

    if (batchOuroborosInc > 0) {
      setOuroborosBuffs(prev => prev + batchOuroborosInc);
      setMasterDeck(prev => prev.map(c =>
        isCardNamed(c.name, 'Ouroboros')
          ? { ...c, attack: (c.attack || 0) + batchOuroborosInc, health: (c.health || 0) + batchOuroborosInc }
          : c
      ));
    }
    if (runningCatSacs !== catSacrifices) {
      setCatSacrifices(runningCatSacs);
    }
    if (anubisMasterIds.length > 0 && ALL_CARD_LOOKUP['Anubis']) {
      const catBase = ALL_CARD_LOOKUP['Cat'];
      const anubisBase = ALL_CARD_LOOKUP['Anubis'];
      setMasterDeck(prev => prev.map(c => {
        const mid = (c as any).masterId || c.id;
        if (mid && anubisMasterIds.includes(mid) && isCardNamed(c.name, 'Cat')) {
          const evolved = cloneCard(anubisBase, ouroborosBuffs + batchOuroborosInc);
          evolved.id = c.id;
          if ((c as any).masterId) (evolved as any).masterId = (c as any).masterId;
          evolved.attack = (anubisBase.attack || 0) + Math.max(0, (c.attack || 0) - (catBase?.attack || 0));
          evolved.health = (anubisBase.health || 0) + Math.max(0, (c.health || 0) - (catBase?.health || 0));
          if (c.isGoobertClone) evolved.isGoobertClone = true;
          if (c.isMycologistCombined) evolved.isMycologistCombined = true;
          evolved.sigils = Array.from(new Set([...(anubisBase.sigils || []), ...(c.sigils || []), 'Many Lives']));
          (evolved as any).hasEvolved = true;
          return evolved;
        }
        return c;
      }));
    }

    setRunStats(prev => ({
      ...prev,
      cardsSacrificed: prev.cardsSacrificed + validMarked.length,
    }));

    if (isTutorialDuel && !tutorialSacrificeTriggered) {
      setTutorialSacrificeTriggered(true);
      setDialogueTotalSteps(2);
      setBossState(prev => ({
        ...prev,
        activeDialogue: "Bones build up from every one of your creatures felled…",
      }));
      setDialogueQueue(["Bones are spent on creatures that cost Bones instead of Blood.", "Commit to your actions."]);
          setDialogueTotalSteps(3);
    }

    // Play simultaneous collapse animation on all vacating lanes
    if (vacatingLanes.length > 0) {
      setSacrificingLanes(vacatingLanes);
      await new Promise(res => setTimeout(res, 220));
      setSacrificingLanes([]);
    }

    if (returnedToDeck.length > 0) {
      setDeck(prev => [...returnedToDeck, ...prev]);
    }

    const totalBloodAfter = blood + gainedBlood;
    const totalBonesAfter = bones + gainedBones;
    const canSummonNow = summonAfter && totalBloodAfter >= reqBlood && totalBonesAfter >= reqBones && !updatedBoard[dropLane];

    if (!canSummonNow) {
      setBlood(totalBloodAfter);
      setBones(totalBonesAfter);
      setPlayerBoard(updatedBoard);
      if (batchMorselAtk > 0 || batchMorselHp > 0) {
        setMorselStats(prev => ({
          attack: prev.attack + batchMorselAtk,
          health: prev.health + batchMorselHp,
        }));
      }
      setSacrificedUnkillableCardIds(nextUnkillableIds);
      if (returnedToHand.length > 0) {
        setHand(prev => [...prev, ...returnedToHand]);
      }
      return;
    }

    // Summon immediately into dropLane after completing all marked sacrifices!
    setBlood(0);
    setBones(Math.max(0, totalBonesAfter - reqBones));
    if (reqBones > 0) {
      triggerBoneShake();
    }

    const playedCard = cloneCard(cardToPlay, ouroborosBuffs + batchOuroborosInc);
    if (!playedCard.id) playedCard.id = `card-${Date.now()}-${Math.random()}`;
    (playedCard as any).masterId = (cardToPlay as any).masterId || cardToPlay.id;
    triggerSummonWipe(playedCard.id);

    if (playedCard.name.startsWith("Red ")) {
      playedCard.wasPlayedThisDuel = true;
      setMasterDeck(prev => prev.map(c =>
        (c.id === cardToPlay.id || c.name === cardToPlay.name)
          ? { ...c, wasPlayedThisDuel: true }
          : c
      ));
    }

    const totalMorselAtk = morselStats.attack + batchMorselAtk;
    const totalMorselHp = morselStats.health + batchMorselHp;
    if (totalMorselAtk > 0 || totalMorselHp > 0) {
      playedCard.attack = (playedCard.attack || 0) + totalMorselAtk;
      playedCard.health = (playedCard.health || 0) + totalMorselHp;
      spawnSigilBadge(true, dropLane, `MORSEL +${totalMorselAtk}/+${totalMorselHp}`, 'emerald');
      addLog(`${getCardDisplayName(playedCard.name)} consumed the Morsel, gaining +${totalMorselAtk}/+${totalMorselHp}!`);
      setMorselStats({ attack: 0, health: 0 });
    }

    if (activeTotem.head && activeTotem.body && cardMatchesTribe(playedCard, activeTotem.head)) {
      spawnSigilBadge(true, dropLane, `EFFIGY: ${activeTotem.body.toUpperCase()}`, 'violet');
    }

    updatedBoard[dropLane] = playedCard;

    // Adjacent token builders (Demon Spawn / Dam Builder)
    if (playedCard.sigils.includes('Demon Spawn')) {
      const extraSigils = playedCard.sigils.filter(s => s !== 'Demon Spawn');
      const createChime = (variant: 1 | 2) => {
        const chime = cloneCard(TOKEN_CHIME);
        chime.artUrl = `${import.meta.env.BASE_URL || './'}assets/cardart/chime${variant}.png`;
        chime.id = `chime-${Date.now()}-${Math.random()}`;
        extraSigils.forEach(s => { if (!chime.sigils.includes(s)) chime.sigils.push(s); });
        triggerSummonWipe(chime.id);
        return applyPlayerTotem(chime, activeTotem);
      };
      if (dropLane > 0 && !updatedBoard[dropLane - 1]) updatedBoard[dropLane - 1] = createChime(2);
      if (dropLane < 3 && !updatedBoard[dropLane + 1]) updatedBoard[dropLane + 1] = createChime(1);
      addLog(`Chimes sounded, materializing in adjacent spaces!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
    }
    if (playedCard.sigils.includes('Dam Builder')) {
      const extraSigils = playedCard.sigils.filter(s => s !== 'Dam Builder');
      const createDam = () => {
        const dam = cloneCard(TOKEN_DAM);
        dam.id = `dam-${Date.now()}-${Math.random()}`;
        extraSigils.forEach(s => { if (!dam.sigils.includes(s)) dam.sigils.push(s); });
        triggerSummonWipe(dam.id);
        return applyPlayerTotem(dam, activeTotem);
      };
      if (dropLane > 0 && !updatedBoard[dropLane - 1]) updatedBoard[dropLane - 1] = createDam();
      if (dropLane < 3 && !updatedBoard[dropLane + 1]) updatedBoard[dropLane + 1] = createDam();
      addLog(`Dams constructed in adjacent spaces!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
    }

    setPlayerBoard(updatedBoard);

    const extraHandAdds: CardDef[] = [...returnedToHand];
    if (playedCard.sigils.includes('Fecundity')) {
      const fecundityCopy = cloneCard(playedCard, ouroborosBuffs + batchOuroborosInc);
      fecundityCopy.sigils = fecundityCopy.sigils.filter(s => s !== 'Fecundity');
      extraHandAdds.push(applyPlayerTotem(fecundityCopy, activeTotem));
      addLog(`${getCardDisplayName(playedCard.name)} duplicated into your hand!`);
    }
    if (playedCard.sigils.includes('Rabbit Hole')) {
      const extraSigils = playedCard.sigils.filter(s => s !== 'Rabbit Hole');
      const rabbit = cloneCard(TOKEN_RABBIT);
      extraSigils.forEach(s => { if (!rabbit.sigils.includes(s)) rabbit.sigils.push(s); });
      extraHandAdds.push(applyPlayerTotem(rabbit, activeTotem));
      addLog(`A Rabbit emerged from the Warren into your hand!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
    }
    if (playedCard.sigils.includes('Ant Spawner')) {
      const ant = cloneCard(ALL_CARD_LOOKUP['Worker Ant']);
      extraHandAdds.push(applyPlayerTotem(ant, activeTotem));
      addLog("A Worker Ant scurried into your hand!");
    }

    setHand(prev => [...prev.filter((_, idx) => idx !== cardIndex), ...extraHandAdds]);
    setSelectedHandIndex(null);
    setBackupState(null);
    setSacrificedUnkillableCardIds([]);
    triggerSfx('play');
    addLog(`Played ${getCardDisplayName(playedCard.name)} in lane ${dropLane + 1}.`);

    if (!enemyBoard[dropLane]) {
      const guardianIdx = enemyBoard.findIndex(c => c?.sigils.includes('Guardian'));
      if (guardianIdx !== -1) {
        const gCard = enemyBoard[guardianIdx];
        if (gCard) {
          const cardId = gCard.id || `guardian-${guardianIdx}-${Date.now()}`;
          gCard.id = cardId;
          await triggerLateralMove(cardId, dropLane - guardianIdx);
          setEnemyBoard(prev => {
            const nextBoard = [...prev];
            nextBoard[dropLane] = gCard;
            nextBoard[guardianIdx] = null;
            return nextBoard;
          });
          addLog(`Enemy ${getCardDisplayName(gCard.name)} leaped to guard lane ${dropLane + 1}!`);
        }
      }
    }
    if (playedCard.sigils.includes('Hoarder')) {
      if (deck.length > 0) {
        setScreen('EVENT_HOARDER_SEARCH');
      } else {
        addLog(`Your deck is empty. ${getCardDisplayName(playedCard.name)} found nothing.`);
      }
    }
  }, [
    phase,
    sacrificingLane,
    sacrificingLanes.length,
    hand,
    playerBoard,
    enemyBoard,
    blood,
    bones,
    deck.length,
    selectedHandIndex,
    backupState,
    sacrificedUnkillableCardIds,
    ouroborosBuffs,
    catSacrifices,
    masterDeck,
    activeTotem,
    morselStats,
    isTutorialDuel,
    tutorialSacrificeTriggered,
    isBoardCardSacrificable,
    addLog,
    triggerSfx,
  ]);

  handleBatchDragSacrificeRef.current = handleBatchDragSacrificeAndSummon;

  // --- Unified Hold-to-Drag Engine for Battle Hand -> Player Board Slots (with Multi-Sacrifice Sweep) ---
  const clearPendingBattleDrag = useCallback(() => {
    const pending = pendingBattleDragRef.current;
    if (pending) {
      if (pending.chargeTimer) window.clearTimeout(pending.chargeTimer);
      if (pending.holdTimer) window.clearTimeout(pending.holdTimer);
    }
    pendingBattleDragRef.current = null;
    setBattleHold(null);
  }, []);

  const getTouchDragLiftPx = useCallback((isTouch: boolean): number => {
    if (!isTouch) return 0;
    const scale = currentScaleRef.current || 1;
    return Math.round(8 * scale);
  }, []);

  const findPointerBattleLane = useCallback((clientX: number, clientY: number): number | null => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-battle-drop-lane]');
    const pad = Math.max(8, Math.round(16 * (currentScaleRef.current || 1)));
    let bestLane: number | null = null;
    let bestDist = Infinity;
    nodes.forEach((el) => {
      const laneAttr = el.getAttribute('data-battle-drop-lane');
      if (laneAttr === null) return;
      const laneIdx = Number(laneAttr);
      if (Number.isNaN(laneIdx)) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (
        clientX >= r.left - pad &&
        clientX <= r.right + pad &&
        clientY >= r.top - pad &&
        clientY <= r.bottom + pad
      ) {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const d = Math.hypot(clientX - cx, clientY - cy);
        if (d < bestDist) {
          bestDist = d;
          bestLane = laneIdx;
        }
      }
    });
    return bestLane;
  }, []);

  const evaluateDragOverLane = useCallback((
    card: CardDef,
    currentMarked: number[],
    rawLane: number | null
  ): { nextMarked: number[]; validHoveredLane: number | null; newlyMarked: boolean } => {
    const snap = battleDragSnapshotRef.current;
    const reqBlood = card.cost || 0;
    const reqBones = card.boneCost || 0;
    let nextMarked = currentMarked;
    let newlyMarked = false;

    const calcMarkedBlood = (lanes: number[]) =>
      lanes.reduce((sum, l) => sum + (snap.playerBoard[l]?.sigils.includes('Worthy Sacrifice') ? 3 : 1), 0);

    let effectiveBlood = snap.blood + calcMarkedBlood(nextMarked);

    // Automatically mark any swept sacrificable creature while still needing blood
    if (rawLane !== null && reqBlood > 0 && effectiveBlood < reqBlood) {
      const targetCard = snap.playerBoard[rawLane];
      if (
        targetCard &&
        !nextMarked.includes(rawLane) &&
        isBoardCardSacrificable(targetCard, snap.sacrificedUnkillableCardIds)
      ) {
        nextMarked = [...nextMarked, rawLane];
        newlyMarked = true;
        effectiveBlood = snap.blood + calcMarkedBlood(nextMarked);
      }
    }

    if (rawLane === null) {
      return { nextMarked, validHoveredLane: null, newlyMarked };
    }

    const slotCard = snap.playerBoard[rawLane];
    if (effectiveBlood >= reqBlood && snap.bones >= reqBones) {
      // Ready to summon: can drop on any empty lane OR any marked lane that will vacate (!Many Lives)
      const willVacate = nextMarked.includes(rawLane) && Boolean(slotCard) && !slotCard!.sigils.includes('Many Lives');
      const canDropHere = !slotCard || willVacate;
      return { nextMarked, validHoveredLane: canDropHere ? rawLane : null, newlyMarked };
    }

    if (reqBlood > 0 && effectiveBlood < reqBlood) {
      // Still gathering blood: dropping on a marked or sacrificable creature performs partial sacrifice
      const canSacThis = Boolean(slotCard && (nextMarked.includes(rawLane) || isBoardCardSacrificable(slotCard, snap.sacrificedUnkillableCardIds)));
      return { nextMarked, validHoveredLane: canSacThis ? rawLane : null, newlyMarked };
    }

    return { nextMarked, validHoveredLane: null, newlyMarked };
  }, [isBoardCardSacrificable]);

  useEffect(() => {
    if (screen !== 'DUEL' || phase !== 'PLAY' || sacrificingLane !== null || sacrificingLanes.length > 0) {
      clearPendingBattleDrag();
      battleDragRef.current = null;
      setBattleDrag(null);
    }
  }, [screen, phase, sacrificingLane, sacrificingLanes.length, clearPendingBattleDrag]);

  useEffect(() => {
    const updateActiveDragPosition = (clientX: number, clientY: number) => {
      const active = battleDragRef.current;
      if (!active) return;
      const hitX = clientX;
      const hitY = clientY - getTouchDragLiftPx(active.isTouch);
      const rawLane = findPointerBattleLane(hitX, hitY);
      const { nextMarked, validHoveredLane, newlyMarked } = evaluateDragOverLane(
        active.card,
        active.markedLanes,
        rawLane
      );
      if (newlyMarked) {
        triggerSfx('draw');
      }
      const next = {
        ...active,
        x: clientX,
        y: clientY,
        hoveredLane: validHoveredLane,
        markedLanes: nextMarked,
      };
      battleDragRef.current = next;
      setBattleDrag(next);
    };

    const onPointerMove = (e: PointerEvent) => {
      const active = battleDragRef.current;
      const pending = pendingBattleDragRef.current;

      if (active) {
        if (e.pointerId !== active.pointerId) return;
        updateActiveDragPosition(e.clientX, e.clientY);
        return;
      }

      if (!pending || e.pointerId !== pending.pointerId) return;
      pending.lastX = e.clientX;
      pending.lastY = e.clientY;
      const dist = Math.hypot(e.clientX - pending.startX, e.clientY - pending.startY);
      if (dist > BATTLE_HOLD_MOVE_TOLERANCE_PX) {
        clearPendingBattleDrag();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const active = battleDragRef.current;
      if (!active) return;
      e.preventDefault();
      if (active.isTouch && e.touches.length > 0) {
        const t = e.touches[0];
        updateActiveDragPosition(t.clientX, t.clientY);
      }
    };

    const finishBattleDrag = (e: PointerEvent) => {
      const active = battleDragRef.current;
      const pending = pendingBattleDragRef.current;

      if (active) {
        if (e.pointerId !== active.pointerId) return;
        const hitX = e.clientX;
        const hitY = e.clientY - getTouchDragLiftPx(active.isTouch);
        const rawLane = findPointerBattleLane(hitX, hitY);
        const { nextMarked, validHoveredLane } = evaluateDragOverLane(
          active.card,
          active.markedLanes,
          rawLane
        );
        const dropLane = validHoveredLane ?? active.hoveredLane;
        suppressBattleClickRef.current = true;
        window.setTimeout(() => {
          suppressBattleClickRef.current = false;
        }, 160);

        if (dropLane !== null) {
          if (nextMarked.length > 0) {
            const snap = battleDragSnapshotRef.current;
            const reqBlood = active.card.cost || 0;
            const reqBones = active.card.boneCost || 0;
            const markedBlood = nextMarked.reduce(
              (sum, l) => sum + (snap.playerBoard[l]?.sigils.includes('Worthy Sacrifice') ? 3 : 1),
              0
            );
            const summonAfter = snap.blood + markedBlood >= reqBlood && snap.bones >= reqBones;
            handleBatchDragSacrificeRef.current(active.cardIndex, nextMarked, dropLane, summonAfter);
          } else {
            handlePlayerSlotClickRef.current(dropLane, active.cardIndex);
          }
        }
        clearPendingBattleDrag();
        battleDragRef.current = null;
        setBattleDrag(null);
        return;
      }

      if (pending && e.pointerId !== pending.pointerId) return;
      clearPendingBattleDrag();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('pointerup', finishBattleDrag);
    window.addEventListener('pointercancel', finishBattleDrag);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('pointerup', finishBattleDrag);
      window.removeEventListener('pointercancel', finishBattleDrag);
    };
  }, [findPointerBattleLane, evaluateDragOverLane, clearPendingBattleDrag, triggerSfx, getTouchDragLiftPx]);

  const handleHandCardPointerDown = (e: React.PointerEvent, idx: number) => {
    if (screen !== 'DUEL' || phase !== 'PLAY' || sacrificingLane !== null || sacrificingLanes.length > 0) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const card = hand[idx];
    if (!card) return;

    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const startX = e.clientX;
    const startY = e.clientY;

    clearPendingBattleDrag();

    const chargeTimer = window.setTimeout(() => {
      const cur = pendingBattleDragRef.current;
      if (!cur || battleDragRef.current) return;
      setBattleHold({
        cardIndex: cur.cardIndex,
        x: cur.lastX,
        y: cur.lastY,
        isTouch: cur.isTouch,
      });
    }, BATTLE_HOLD_CHARGE_SHOW_MS);

    const holdTimer = window.setTimeout(() => {
      const cur = pendingBattleDragRef.current;
      if (!cur || battleDragRef.current) return;
      setBattleHold(null);
      const hitY = cur.lastY - getTouchDragLiftPx(cur.isTouch);
      const rawLane = findPointerBattleLane(cur.lastX, hitY);
      const { nextMarked, validHoveredLane } = evaluateDragOverLane(cur.card, [], rawLane);
      const started = {
        pointerId: cur.pointerId,
        cardIndex: cur.cardIndex,
        card: cur.card,
        x: cur.lastX,
        y: cur.lastY,
        isTouch: cur.isTouch,
        hoveredLane: validHoveredLane,
        markedLanes: nextMarked,
      };
      battleDragRef.current = started;
      setBattleDrag(started);
      triggerSfx('draw');
    }, BATTLE_HOLD_TO_DRAG_MS);

    pendingBattleDragRef.current = {
      pointerId: e.pointerId,
      cardIndex: idx,
      card,
      startX,
      startY,
      lastX: startX,
      lastY: startY,
      isTouch,
      chargeTimer,
      holdTimer,
    };
  };

// --- Items Engine Execution Handlers ---
  const handleUseItem = (slotIndex: number) => {
    if (phase !== 'PLAY') return;
    const itemId = items[slotIndex];
    if (!itemId) return;

    // Targeted items toggle board selection mode
    if (itemId === 'joker_stamp' || itemId === 'large_matchbook') {
      if (itemTargetMode === itemId && itemTargetSourceSlot === slotIndex) {
        setItemTargetMode(null);
        setItemTargetSourceSlot(null);
        addLog('Targeting cancelled.');
      } else {
        setItemTargetMode(itemId);
        setItemTargetSourceSlot(slotIndex);
        addLog(`Select a creature on the opponent's front row to use ${ALL_ITEMS[itemId].name}.`);
      }
      return;
    }

    consumeAndExecuteItem(slotIndex, itemId);
  };

  const consumeAndExecuteItem = (slotIndex: number, itemId: ItemId) => {
    const nextItems = [...items];

    switch (itemId) {
      case 'magical_hat': {
        nextItems[slotIndex] = null;
        triggerSfx('draw');
        if (duelRngRef.current() < 0.5) {
          triggerItemVfx('magical_hat_rabbit', undefined, 860);
          const rab = cloneCard(TOKEN_RABBIT);
          setHand(prev => [...prev, rab]);
          addLog("You reach into the Magical Hat... and pull out a Rabbit!");
        } else {
          const lane = Math.floor(duelRngRef.current() * 4);
          const existingVictim = playerBoard[lane];
          const stoneWallCard = ALL_CARD_LOOKUP['Stone Wall'] || {
            name: 'Stone Wall',
            class: 'Terrain' as any,
            attack: 0,
            health: 3,
            cost: 0,
            emoji: '🧱',
            sigils: []
          };

          (async () => {
            triggerItemVfx('magical_hat_stone', { lane }, 820);
            if (existingVictim) {
              triggerSfx('sacrifice');
              await animateCardDestroy(true, lane);
              addLog(`The Magical Hat drops a ${getCardDisplayName('Stone Wall')} into lane ${lane + 1}, crushing your ${getCardDisplayName(existingVictim.name)}!`);
            } else {
              addLog(`The Magical Hat manifests a Stone Wall in lane ${lane + 1}.`);
            }

            const wallId = `stone-hat-${Date.now()}`;
            triggerSummonWipe(wallId);
            triggerSfx('hit');
            setIsBoardRumbling(true);
            setTimeout(() => setIsBoardRumbling(false), 220);

            setPlayerBoard(prev => {
              const next = [...prev];
              next[lane] = {
                ...cloneCard(stoneWallCard),
                id: wallId
              };
              return next;
            });
          })();
        }
        break;
      }

      case 'bone_lords_horn': {
        nextItems[slotIndex] = null;
        triggerSfx('bone');
        const occupiedLanes = playerBoard.map((c, idx) => (c ? idx : -1)).filter(idx => idx !== -1);
        triggerItemVfx('bone_lords_horn', { lanes: occupiedLanes }, 920);
        setIsBoardShaking(true);
        setTimeout(() => setIsBoardShaking(false), 600);

        setPlayerBoard(prev => {
          return prev.map((card, idx) => {
            if (!card) return null;
            let replacementKey = 'Skeleton';
            if (card.class === 'Insect') replacementKey = 'Exoskeleton';
            else if (card.class === 'Reptile') replacementKey = 'Tortoise Shell';
            else if (card.class === 'Canine') replacementKey = 'Skeleton Canine';
            else if (card.class === 'Hooved') replacementKey = 'Demon Elk';
            else if (card.class === 'Avian') replacementKey = 'Reaper';

            const baseCard = ALL_CARD_LOOKUP[replacementKey] || ALL_CARD_LOOKUP['Skeleton'];
            addLog(`Your ${getCardDisplayName(card.name)} evolves into a ${getCardDisplayName(baseCard.name)}!`);
            return {
              ...cloneCard(baseCard),
              id: `bonehorn-${Date.now()}-${idx}`
            };
          });
        });
        break;
      }

      case 'coin_purse': {
        if (isBossMatch && bossState?.type === 'Zealot' && bossPhase === 2) {
          nextItems[slotIndex] = 'bronze_crucifix';
          triggerSfx('bell');
          triggerItemVfx('coin_purse_barter', undefined, 940);
          setModalAlert({
            title: 'Render Unto Caesar',
            message: 'The Zealot seizes the pouch of coins with feverish eyes and tosses you an ancient Bronze Crucifix in return.',
            btnText: 'Accept the Relic',
            onAction: () => setModalAlert(null as any)
          });
          addLog("The Zealot bartered the Bronze Crucifix for your Coin Purse.");
        } else {
          nextItems[slotIndex] = null;
          triggerSfx('bone');
          triggerItemVfx('coin_purse_bones', undefined, 960);
          setBones(b => b + 4);
          addLog("You untie the Coin Purse, gathering 4 bones.");
        }
        break;
      }

      case 'bronze_crucifix': {
        if (!isBossMatch || bossState?.type !== 'BoneLord') {
          triggerItemVfx('bronze_crucifix_inert', undefined, 720);
          if (crucifixUsedThisDuel) {
            addLog("The Bronze Crucifix lies inert for the remainder of this duel.");
            return;
          }
          setCrucifixUsedThisDuel(true);
          addLog("...after picking this up, you don't really want to get rid of it just yet...");
          return;
        }

        nextItems[slotIndex] = null;
        triggerSfx('hit');

        if (bossPhase === 1) {
          triggerItemVfx('bronze_crucifix_sever', undefined, 980);
          setBossPhaseBreaking(1);
          window.setTimeout(() => setBossPhaseBreaking(null), 900);
          addLog("The Bronze Crucifix radiates blinding radiance! Phase 1 is severed.");
          setScale(0);

          const nextEBoard: (CardDef | null)[] = [null, null, null, null];
          const nextEQueue: (CardDef | null)[] = [null, null, null, null];

          let reaperCol = -1;
          const emptyCols = [0, 1, 2, 3].filter(c => playerBoard[c] === null);
          if (emptyCols.length > 0) {
            reaperCol = emptyCols[0];
          } else {
            let maxAtk = -1;
            for (let c = 0; c < 4; c++) {
              const pCard = playerBoard[c];
              if (pCard) {
                const atk = getCardAttack(pCard, c, true, playerBoard, nextEBoard);
                if (atk > maxAtk) {
                  maxAtk = atk;
                  reaperCol = c;
                }
              }
            }
          }
          if (reaperCol === -1) reaperCol = 0;

          nextEBoard[reaperCol] = cloneCard(ALL_CARD_LOOKUP['Reaper'], 0);
          const treeCard = ALL_CARD_LOOKUP['Felled Tree'] || {
            name: 'Felled Tree',
            class: 'No Class',
            attack: 0,
            health: 3,
            emoji: '🌳',
            sigils: ['Made of Stone'],
            unsacrificable: true,
          };
          const queueCols = [0, 1, 2, 3].filter(c => c !== reaperCol);
          nextEQueue[queueCols[0] ?? 0] = cloneCard(treeCard, 0);
          nextEQueue[queueCols[1] ?? 1] = cloneCard(ALL_CARD_LOOKUP['Skeleton'], 0);

          const nextPBoard = playerBoard.map((c, idx) => {
            if (!c) return null;
            const currentEffectiveAttack = getCardAttack(c, idx, true, playerBoard, nextEBoard);
            return {
              ...c,
              attack: Math.max(0, c.health || 0),
              health: Math.max(1, currentEffectiveAttack),
              sigils: Array.from(new Set([...c.sigils, 'Shadow'])),
            };
          });

          setEnemyBoard(nextEBoard);
          setEnemyQueue(nextEQueue);
          setPlayerBoard(nextPBoard);
          setBossPhase(2);
          setBossState(prev => ({
            ...prev,
            phase: 2,
            activeDialogue: null,
            bgHex: '#230618',
            bgTransitionDuration: 4,
          }));
          addLog("=== THE BONE LORD: PHASE 2 INITIALIZED ===");
          addLog("Shadow envelops your creatures! Power and health inverted!");
        } else if (bossPhase === 2) {
          triggerItemVfx('bronze_crucifix_sever', undefined, 980);
          setBossPhaseBreaking(2);
          window.setTimeout(() => setBossPhaseBreaking(null), 900);
          addLog("The Bronze Crucifix radiates blinding radiance! Phase 2 is severed.");
          setScale(0);

          const bloodMoonCard = {
            ...cloneCard(ALL_CARD_LOOKUP['BLOOD MOON'], 0),
            id: `blood-moon-${Date.now()}`,
          };
          setEnemyBoard([bloodMoonCard, null, null, null]);
          setEnemyQueue([null, null, null, null]);
          setBossPhase(3);
          setBossState(prev => ({
            ...prev,
            phase: 3,
            activeDialogue: null,
            bgHex: '#300202',
            bgTransitionDuration: 5,
          }));
          setIsBoardRumbling(true);
          setIsBloodMoonDropping(true);
          if (typeof ChiptuneAudio !== 'undefined' && (ChiptuneAudio as any).playFinalBossPhase3) {
            (ChiptuneAudio as any).playFinalBossPhase3(0.6);
          }
          setTimeout(() => {
            setIsBoardRumbling(false);
            setIsBloodMoonDropping(false);
          }, 1400);
          addLog("=== THE BONE LORD: PHASE 3 - THE BLOOD MOON DESCENDS ===");
        } else if (bossPhase === 3) {
          triggerItemVfx('bronze_crucifix_eclipse', undefined, 1020);
          setEnemyBoard([null, null, null, null]);
          setEnemyQueue([null, null, null, null]);
          setBossState(prev => ({ ...prev, isBloodMoonDarkened: true }));
          addLog("...the moon turns dark...");
          setModalAlert({
            title: 'The Bone Lord Speaks',
            message: '....fool.....',
            btnText: 'Witness',
            onAction: () => {
              setModalAlert(null as any);
              handleWinMatch();
            }
          });
        }
        break;
      }

      case 'loaded_die': {
        nextItems[slotIndex] = null;
        triggerSfx('draw');
        const roll = Math.floor(duelRngRef.current() * 6) + 1;
        triggerItemVfx('loaded_die_roll', { roll }, 960);
        if (roll === 5) {
          setHand(prev => {
            const count = prev.length;
            const rabbits = Array.from({ length: count }, () => cloneCard(TOKEN_RABBIT));
            addLog(`You rolled a 5! Your entire hand turns into ${count} Rabbits!`);
            return rabbits;
          });
        } else {
          const drawCount = (roll === 1 || roll === 3) ? 1 : Math.floor(roll / 2);
          window.setTimeout(() => {
            setDieModal({ roll, count: drawCount });
          }, 620);
        }
        break;
      }

      case 'bronze_acorn': {
        nextItems[slotIndex] = null;
        triggerSfx('play');
        triggerItemVfx('bronze_acorn', undefined, 980);
        setIsAcornActive(true);

        const buffCard = (c: CardDef | null) => {
          if (c && c.name === 'Squirrel') {
            return {
              ...c,
              attack: (c.attack || 0) + 1,
              health: (c.health || 0) + 1
            };
          }
          return c;
        };

        setPlayerBoard(prev => prev.map(buffCard));
        setHand(prev => prev.map(c => buffCard(c)!));
        addLog("The Bronze Acorn takes root. All Squirrels gain +1 Power and +1 Health!");
        break;
      }
    }

    if (flockDisappearingRelicsRef.current && items[slotIndex] !== null && nextItems[slotIndex] === null) {
      nextItems.splice(slotIndex, 1);
      addLog("The Zealot's curse consumes the empty relic slot forever.");
    }
    setItems(nextItems);
  };

  const handleItemTargetLane = async (laneIndex: number) => {
    const targetCard = enemyBoard[laneIndex];
    if (!targetCard) return;

    const sourceSlot = itemTargetSourceSlot;
    const mode = itemTargetMode;

    setItemTargetMode(null);
    setItemTargetSourceSlot(null);

    setItems(prev => {
      const next = [...prev];
      if (sourceSlot !== null) {
        if (flockDisappearingRelicsRef.current) {
          next.splice(sourceSlot, 1);
          addLog("The Zealot's curse consumes the empty relic slot forever.");
        } else {
          next[sourceSlot] = null;
        }
      }
      return next;
    });

    if (mode === 'joker_stamp') {
      triggerSfx('play');
      triggerItemVfx('joker_stamp', { lane: laneIndex }, 860);
      setEnemyBoard(prev => {
        const next = [...prev];
        if (next[laneIndex]) {
          next[laneIndex] = {
            ...next[laneIndex]!,
            sigils: ['Waterborne'],
            attack: 0,
            health: 1
          };
        }
        return next;
      });
      addLog(`The Joker Stamp brands enemy ${getCardDisplayName(targetCard.name)} with Waterborne, reducing it to 0/1.`);
    } else if (mode === 'large_matchbook') {
      const affectedCols = [laneIndex - 1, laneIndex, laneIndex + 1].filter(c => c >= 0 && c <= 3);
      if (targetCard.name === 'Stone Wall') {
        triggerItemVfx('large_matchbook', { lane: laneIndex, lanes: affectedCols, variant: 'stone_deflect' }, 860);
        setIsBoardShaking(true);
        setTimeout(() => setIsBoardShaking(false), 500);
        addLog("The Stone Wall remains unscathed by the matchbook's flame!");
      } else if (targetCard.name === 'Skeleton') {
        triggerSfx('hit');
        triggerItemVfx('large_matchbook', { lane: laneIndex, lanes: affectedCols, variant: 'flaming_skeleton' }, 940);
        setEnemyBoard(prev => {
          const next = [...prev];
          next[laneIndex] = {
            ...cloneCard(CARD_FLAMING_SKELETON),
            id: `flaming-skeleton-${Date.now()}`
          };
          return next;
        });
        addLog(`The Skeleton erupts into a Flaming Skeleton!`);
      } else {
        triggerSfx('hit');
        triggerItemVfx('large_matchbook', { lane: laneIndex, lanes: affectedCols, variant: 'incinerate' }, 960);
        setIncineratingLane(laneIndex);
        addLog(`The Large Matchbook incinerates enemy ${getCardDisplayName(targetCard.name)}!`);
        await new Promise(res => setTimeout(res, 950));
        setEnemyBoard(prev => {
          const next = [...prev];
          next[laneIndex] = null;
          return next;
        });
        setIncineratingLane(null);
      }

      // Inflict Burn on player's corresponding and adjacent columns
      setPlayerBoard(prev => {
        const next = [...prev];
        affectedCols.forEach(col => {
          const pc = next[col];
          if (pc) {
            (pc as any).isBurned = true;
            pc.attack = Math.max(0, (pc.attack || 0) - 1);
            pc.health = (pc.health || 0) - 2;
            if (pc.health <= 0) {
              addLog(`The backdraft burns away your ${getCardDisplayName(pc.name)} in lane ${col + 1}!`);
              next[col] = null;
            } else {
              addLog(`Your ${getCardDisplayName(pc.name)} in lane ${col + 1} catches fire (-1 ATK, -2 HP)!`);
            }
          }
        });
        return next;
      });
    }
  };
  
  // --- End Turn & Combat Resolution ---
  const handleEndTurn = async (forceForfeit: boolean = false, skipSfx: boolean = false) => {
    if (phase !== 'PLAY' && !forceForfeit) return;

    setSelectedHandIndex(null);
    setBackupState(null);
    setSacrificedUnkillableCardIds([]);
    setBlood(0);
    setMorselStats({ attack: 0, health: 0 });

    setPhase('COMBAT');
    if (!forceForfeit) {
      if (!skipSfx) triggerSfx('bell');
      addLog("=== COMBAT: Player Assault ===");
    } else {
      addLog("=== TURN FORFEIT: Paralyzed by Divine Grace ===");
    }

    await executeCombatPhase(forceForfeit);
  };

  // --- Diegetic Stone Glyph Trigger ---
  const handleTalismanPrick = () => {
    if (phase !== 'PLAY' || isTalismanPricked) return;
    setIsTalismanPricked(true);
    triggerSfx('talisman_prick');
    setTimeout(() => {
      handleEndTurn(false, true);
    }, 220);
  };

  // --- Global Keyboard & Scroll Wheel Controls (Esc / Space / Draw Wheel) ---
  const lastWheelDrawRef = React.useRef<number>(0);
  const hotkeyRef = React.useRef({
    screen,
    phase,
    showPauseMenu,
    showAudioSettings,
    showViewDeck,
    modalAlert,
    sigilDetailModal,
    bossIntroBanner,
    selectedHandIndex,
    sacrificingLane,
    isTalismanPricked,
    blood,
    hasActiveDialogue: Boolean(bossState.activeDialogue),
    setShowPauseMenu,
    setShowAudioSettings,
    setShowViewDeck,
    setSigilDetailModal,
    setBossIntroBanner,
    bossIntroTimerRef,
    cancelHandSelection,
    handleTalismanPrick,
    handleDraw,
  });
  hotkeyRef.current = {
    screen,
    phase,
    showPauseMenu,
    showAudioSettings,
    showViewDeck,
    modalAlert,
    sigilDetailModal,
    bossIntroBanner,
    selectedHandIndex,
    sacrificingLane,
    isTalismanPricked,
    blood,
    hasActiveDialogue: Boolean(bossState.activeDialogue),
    setShowPauseMenu,
    setShowAudioSettings,
    setShowViewDeck,
    setSigilDetailModal,
    setBossIntroBanner,
    bossIntroTimerRef,
    cancelHandSelection,
    handleTalismanPrick,
    handleDraw,
  };

  useEffect(() => {
    const isInsideScrollable = (el: HTMLElement | null): boolean => {
      let node = el;
      while (node && node !== document.body) {
        const style = window.getComputedStyle(node);
        const scrollableY = style.overflowY === 'auto' || style.overflowY === 'scroll';
        if (scrollableY && node.scrollHeight > node.clientHeight + 2) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const s = hotkeyRef.current;
      const target = e.target as HTMLElement | null;
      const isTyping = Boolean(
        target && (
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable
        )
      );

      if (e.key === 'Escape') {
        if (e.repeat) return;
        if (s.showAudioSettings) {
          e.preventDefault();
          s.setShowAudioSettings(false);
          return;
        }
        if (s.showViewDeck) {
          e.preventDefault();
          s.setShowViewDeck(false);
          return;
        }
        if (s.showPauseMenu) {
          e.preventDefault();
          s.setShowPauseMenu(false);
          return;
        }
        if (s.screen === 'DUEL' && s.phase === 'PLAY' && s.selectedHandIndex !== null) {
          e.preventDefault();
          s.cancelHandSelection();
          return;
        }
        if (s.screen !== 'SPLASH' && s.screen !== 'GAME_OVER') {
          e.preventDefault();
          s.setShowPauseMenu(true);
        }
        return;
      }

      if ((e.key === 'd' || e.key === 'D') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (isTyping || e.repeat) return;
        if (s.showViewDeck) {
          e.preventDefault();
          s.setShowViewDeck(false);
          return;
        }
        if (
          !s.showPauseMenu &&
          !s.showAudioSettings &&
          s.screen !== 'SPLASH' &&
          s.screen !== 'DECK_SELECT' &&
          s.screen !== 'GAME_OVER' &&
          s.screen !== 'DEV_MENU'
        ) {
          e.preventDefault();
          s.setShowViewDeck(true);
        }
        return;
      }

      if (e.code === 'Space' || e.key === ' ') {
        if (isTyping || e.repeat) return;
        const blurActive = () => {
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
        };
        if (s.modalAlert) {
          e.preventDefault();
          blurActive();
          s.modalAlert.onAction();
          return;
        }
        if (s.sigilDetailModal) {
          e.preventDefault();
          blurActive();
          s.setSigilDetailModal(null);
          return;
        }
        if (s.bossIntroBanner) {
          e.preventDefault();
          blurActive();
          if (s.bossIntroTimerRef.current) {
            window.clearTimeout(s.bossIntroTimerRef.current);
            s.bossIntroTimerRef.current = null;
          }
          s.setBossIntroBanner(null);
          return;
        }
        if (s.showAudioSettings) {
          e.preventDefault();
          blurActive();
          s.setShowAudioSettings(false);
          return;
        }
        if (s.showViewDeck) {
          e.preventDefault();
          blurActive();
          s.setShowViewDeck(false);
          return;
        }
        if (s.showPauseMenu) {
          e.preventDefault();
          blurActive();
          s.setShowPauseMenu(false);
          return;
        }
        if (
          s.screen === 'DUEL' &&
          s.phase === 'PLAY' &&
          !s.hasActiveDialogue &&
          s.sacrificingLane === null &&
          !s.isTalismanPricked &&
          s.blood === 0
        ) {
          e.preventDefault();
          blurActive();
          s.handleTalismanPrick();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      const s = hotkeyRef.current;
      if (
        s.screen !== 'DUEL' ||
        s.phase !== 'DRAW' ||
        s.showPauseMenu ||
        s.showAudioSettings ||
        s.showViewDeck ||
        s.hasActiveDialogue
      ) {
        return;
      }
      if (Math.abs(e.deltaY) < 12) return;
      if (isInsideScrollable(e.target as HTMLElement | null)) return;

      const now = Date.now();
      if (now - lastWheelDrawRef.current < 450) return;
      lastWheelDrawRef.current = now;

      e.preventDefault();
      s.handleDraw(e.deltaY < 0 ? 'main' : 'sacrifice');
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      const s = hotkeyRef.current;
      if (
        s.screen === 'DUEL' &&
        s.phase === 'PLAY' &&
        !s.showPauseMenu &&
        !s.showAudioSettings &&
        !s.showViewDeck &&
        !s.hasActiveDialogue &&
        s.sacrificingLane === null &&
        s.selectedHandIndex !== null
      ) {
        s.cancelHandSelection();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('contextmenu', onContextMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, []);

  // --- Movement Resolution with Lateral Translation Animations ---
  const ACT4_FIRE_EVENT_BGS: Record<string, string> = {
    'altarevent.jpg': 'fire_altarevent.jpg',
    'bonelordevent.jpg': 'fire_bonelordevent.jpg',
    'campfireevent.jpg': 'fire_campfireevent.jpg',
    'choiceevent.jpg': 'fire_choiceevent.jpg',
    'costeventbg.jpg': 'fire_costeventbg.jpg',
    'crossroads-select.jpg': 'fire_crossroads-select.jpg',
    'merchant_event.jpg': 'fire_merchant_event.jpg',
    'trialevent.jpg': 'fire_trialevent.jpg',
    'tribeeventbg.jpg': 'fire_tribeevent.jpg',
    'weaverevent.jpg': 'fire_weaverevent.jpg',
    'zealotboss.jpg': 'fire_zealotboss.jpg',
  };
  const getEventScreenBgStyle = (filename: string): React.CSSProperties => {
    const currentAct = actMap?.act ?? displayStage;
    const resolved = currentAct === 4 && ACT4_FIRE_EVENT_BGS[filename] ? ACT4_FIRE_EVENT_BGS[filename] : filename;
    return getScreenBgStyle(resolved);
  };

  const renderActWeather = (posClass: string, keyPrefix: string) => (
    <ActWeather act={actMap?.act ?? displayStage} posClass={posClass} keyPrefix={keyPrefix} boss={keyPrefix === 'duel' && isBossMatch} lite={liteMode} />
  );



  const resolveMovements = async (isPlayer: boolean, board: (CardDef | null)[]): Promise<(CardDef | null)[]> => {
    const nextBoard = [...board];
    const movedSet = new Set<string>();

    for (let i = 0; i < 4; i++) {
      const card = nextBoard[i];
      if (!card || !card.id || movedSet.has(card.id)) continue;

      const hasSprint = card.sigils.includes('Sprinter');
      const hasRampager = card.sigils.includes('Rampager');
      const hasHefty = card.sigils.includes('Hefty');
      if (!hasSprint && !hasRampager && !hasHefty) continue;

      movedSet.add(card.id);
      let dir = card.sprintDir ?? (isLeftFacingCard(card.name) ? -1 : 1);
        let target = i + dir;

        // 1. SPRINTER: Moves into open space; bounces immediately off board edges
        if (hasSprint && !hasHefty && !hasRampager) {
          if (target < 0 || target > 3) {
            dir = -dir;
            target = i + dir;
          }

          const canMove = target >= 0 && target <= 3 && nextBoard[target] === null;

          if (canMove) {
            await triggerSigilJitter(isPlayer, i);
            await new Promise(res => setTimeout(res, 65));
            await triggerLateralMove(card.id, target - i);
            nextBoard[target] = card;
            if (isCardNamed(card.name, "Demon Elk")) {
              nextBoard[i] = isPlayer ? applyPlayerTotem(cloneCard(TOKEN_VERTIBRAE), activeTotem) : cloneCard(TOKEN_VERTIBRAE);
            } else {
              nextBoard[i] = null;
            }
            card.sprintDir = dir;
            addLog(`${isPlayer ? 'Your' : 'Enemy'} ${getCardDisplayName(card.name)} stepped into lane ${target + 1}.`);
            if (isPlayer) setPlayerBoard([...nextBoard]);
            else setEnemyBoard([...nextBoard]);
            await new Promise(res => setTimeout(res, 100));
          } else {
            card.sprintDir = -dir;
            addLog(`${isPlayer ? 'Your' : 'Enemy'} ${getCardDisplayName(card.name)} was blocked and turned around.`);
            if (isPlayer) setPlayerBoard([...nextBoard]);
            else setEnemyBoard([...nextBoard]);
          }
        }

        // 2. RAMPAGER: Displaces target card; bounces immediately off board edges
        else if (hasRampager) {
          if (target < 0 || target > 3) {
            dir = -dir;
            target = i + dir;
          }

          const canMove = target >= 0 && target <= 3;

          if (canMove) {
            const swapped = nextBoard[target];
            await Promise.all([
              triggerLateralMove(card.id, target - i),
              swapped?.id ? triggerLateralMove(swapped.id, i - target) : Promise.resolve(),
            ]);
            nextBoard[target] = card;
            nextBoard[i] = swapped;
            card.sprintDir = dir;
            addLog(`${isPlayer ? 'Your' : 'Enemy'} ${getCardDisplayName(card.name)} rampaged, displacing ${swapped ? getCardDisplayName(swapped.name) : 'empty space'}.`);
            if (isPlayer) setPlayerBoard([...nextBoard]);
            else setEnemyBoard([...nextBoard]);
            await new Promise(res => setTimeout(res, 100));
          } else {
            card.sprintDir = -dir;
            addLog(`${isPlayer ? 'Your' : 'Enemy'} ${getCardDisplayName(card.name)} hit the edge and turned around.`);
            if (isPlayer) setPlayerBoard([...nextBoard]);
            else setEnemyBoard([...nextBoard]);
          }
        }

        // 3. HEFTY: Shoves line toward nearest empty slot; bounces immediately off board edges
        else if (hasHefty) {
          if (target < 0 || target > 3) {
            dir = -dir;
            target = i + dir;
          }

          let emptySlot = -1;
          for (let j = target; j >= 0 && j <= 3; j += dir) {
            if (nextBoard[j] === null) {
              emptySlot = j;
              break;
            }
          }

          if (emptySlot !== -1) {
            const shiftPromises: Promise<void>[] = [];
            for (let j = emptySlot; j !== i; j -= dir) {
              const shiftCard = nextBoard[j - dir];
              if (shiftCard?.id) {
                shiftPromises.push(triggerLateralMove(shiftCard.id, dir));
              }
            }
            if (card.id) shiftPromises.push(triggerLateralMove(card.id, dir));
            await Promise.all(shiftPromises);
            for (let j = emptySlot; j !== i; j -= dir) {
              nextBoard[j] = nextBoard[j - dir];
            }
            nextBoard[target] = card;
            if (isCardNamed(card.name, "Demon Elk")) {
              nextBoard[i] = isPlayer ? applyPlayerTotem(cloneCard(TOKEN_VERTIBRAE), activeTotem) : cloneCard(TOKEN_VERTIBRAE);
            } else {
              nextBoard[i] = null;
            }
            card.sprintDir = dir;
            addLog(`${getCardDisplayName(card.name)} shoved the line toward lane ${emptySlot + 1}.`);
            if (isPlayer) setPlayerBoard([...nextBoard]);
            else setEnemyBoard([...nextBoard]);
            await new Promise(res => setTimeout(res, 100));
          } else {
            card.sprintDir = -dir;
            addLog(`${getCardDisplayName(card.name)} could not shove and turned around.`);
            if (isPlayer) setPlayerBoard([...nextBoard]);
            else setEnemyBoard([...nextBoard]);
          }
        }
    }

    return nextBoard;
  };

  // --- Evolution Resolution ---
  const resolveEvolutions = async (isPlayer: boolean, board: (CardDef | null)[]): Promise<(CardDef | null)[]> => {
    // Find any cards maturing via Fledgling
    const evolvingLanes: number[] = [];
    board.forEach((card, idx) => {
      if (card && card.sigils.includes('Fledgling') && ((card.age || 0) + 1) >= 1) {
        evolvingLanes.push(idx);
      }
    });

    if (evolvingLanes.length > 0) {
      // Phase 1: Flip old card face-down to show card back
      setEvolvingCards(evolvingLanes.map(lane => ({ isPlayer, lane, phase: 'down' })));
      await new Promise(res => setTimeout(res, 250));
    }

    const nextBoard = board.map(card => {
      if (!card || !card.sigils.includes('Fledgling')) return card;
      const age = (card.age || 0) + 1;
      if (age >= 1) {
        const evoTarget = EVOLUTION_MAP[card.name] || card.evolvesInto;
        let evoName: string | undefined;

        if (Array.isArray(evoTarget)) {
          const roll = duelRngRef.current() * 100;
          let acc = 0;
          for (const opt of evoTarget) {
            acc += opt.chance;
            if (roll < acc) {
              evoName = opt.target;
              break;
            }
          }
          if (!evoName && evoTarget.length > 0) {
            evoName = evoTarget[0].target;
          }
        } else if (typeof evoTarget === 'string') {
          evoName = evoTarget;
        }

        if (evoName && ALL_CARD_LOOKUP[evoName]) {
            const evolved = cloneCard(ALL_CARD_LOOKUP[evoName], ouroborosBuffs);
            evolved.id = card.id;
            evolved.attack = (evolved.attack || 0) + Math.max(0, (card.attack || 0) - (ALL_CARD_LOOKUP[card.name]?.attack || 0));
            evolved.health = (evolved.health || 0) + Math.max(0, (card.health || 0) - (ALL_CARD_LOOKUP[card.name]?.health || 0));
            if (card.isGoobertClone) evolved.isGoobertClone = true;
            if (card.isMycologistCombined) evolved.isMycologistCombined = true;

            // Retain altar-transferred crests across evolution
            const basePreEvoSigils = ALL_CARD_LOOKUP[card.name]?.sigils || [];
            const inheritedSigils = (card.sigils || []).filter(s => {
              if (basePreEvoSigils.includes(s)) return false;
              if (s === 'Fledgling') return false;
              if (isPlayer && activeTotem && cardMatchesTribe(card, activeTotem.head) && s === activeTotem.body) {
                return false;
              }
              return true;
            });
            inheritedSigils.forEach(s => {
              if (!evolved.sigils.includes(s)) {
                evolved.sigils.push(s);
              }
            });

            (evolved as any).hasEvolved = true;
            addLog(`${isPlayer ? 'Your' : 'Enemy'} ${getCardDisplayName(card.name)} matured into a ${getCardDisplayName(evoName)}!`);
            const finalEvolved = isPlayer ? applyPlayerTotem(evolved, activeTotem) : evolved;
            finalEvolved.sigils = (finalEvolved.sigils || []).filter(s => s !== 'Fledgling');
            return finalEvolved;
          } else {
          const elder = { ...card };
          (elder as any).hasEvolved = true;
          elder.name = `Elder ${card.name}`;
          elder.attack = (elder.attack || 0) + 1;
          elder.health = (elder.health || 0) + 2;
          elder.sigils = (elder.sigils || []).filter(s => s !== 'Fledgling');
          addLog(`${isPlayer ? 'Your' : 'Enemy'} ${getCardDisplayName(card.name)} matured into an Elder form! (+1 ATK / +2 HP)`);
          return elder;
        }
      }
      return { ...card, age };
    });

    if (evolvingLanes.length > 0) {
      evolvingLanes.forEach(evLane => spawnSigilBadge(isPlayer, evLane, 'EVOLVED', 'gold'));
      // Update board state mid-flip so the card reveals its evolved art
      if (isPlayer) {
        setPlayerBoard(nextBoard);
      } else {
        setEnemyBoard(nextBoard);
      }

      // Phase 2: Flip evolved card face-up onto the board
      setEvolvingCards(evolvingLanes.map(lane => ({ isPlayer, lane, phase: 'up' })));
      triggerSfx('play');
      await new Promise(res => setTimeout(res, 250));

      setEvolvingCards([]);
    }

    return nextBoard;
  };

  // --- Complete Combat Execution with Visual Pacing ---
  const executeCombatPhase = async (forceSkipPlayerStrikes: boolean = false) => {
    const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
    let currentScale = scale;
    let turnBloodDealt = 0;
    let currPBoard = [...playerBoard];
    let currEBoard = [...enemyBoard];
    let currEQueue = [...enemyQueue];
    let currDeck = [...deck];
    let currBones = bones;
    let handAdditions: CardDef[] = [];

    const checkScaleMatch = (val: number): 'WIN' | 'LOSS' | 'PHASE_SHIFT' | 'CONTINUE' => {
      const winTarget = getRequiredScaleWinDamage();
      if (val >= winTarget) {
        if (isBossMatch) {
          if ((bossState.type === 'The Weaver' || (bossState.type as any) === 'Woodcarver' || !bossState.type) && bossPhase === 1) return 'PHASE_SHIFT';
          if (bossState.type === 'Zealot' && bossPhase === 1) return 'PHASE_SHIFT';
          if (bossState.type === 'The Begotten' && bossPhase === 1) return 'PHASE_SHIFT';
          if (bossState.type === 'BoneLord' && (bossPhase === 1 || bossPhase === 2)) return 'PHASE_SHIFT';
        }
        return 'WIN';
      }
      if (val <= -5) {
        return 'LOSS';
      }
      return 'CONTINUE';
    };

    // 1. PLAYER STRIKES
    const shouldSkipPlayerStrikes = forceSkipPlayerStrikes || bossState.skipNextPlayerTurn;
    if (shouldSkipPlayerStrikes) {
      setBossState(prev => ({ ...prev, skipNextPlayerTurn: false }));
      addLog("=== THE ZEALOT: Your turn is skipped! Your creatures cannot strike or resolve sigils. ===");
      await sleep(800);
    }

    for (let lane = 0; lane < 4; lane++) {
      if (shouldSkipPlayerStrikes) break;

      const pCard = currPBoard[lane];
      if (!pCard) continue;

      pCard.hasAttackedThisTurn = true;

      let pAtk = getCardAttack(pCard, lane, true, currPBoard, currEBoard);
      if (pAtk <= 0) {
        // Cards with 0 power apply a shake animation in place of an attack, as they can not deal damage
        await animateZeroPowerAttack(true, lane);
        await sleep(150);
        continue;
      }

      // Omnistrike: strikes each opposing occupied space from left to right; if none, strikes directly once
      let targets: number[] = [];
      if (pCard.sigils.includes('Omnistrike')) {
        const occupiedLanes = [0, 1, 2, 3].filter(l => currEBoard[l] !== null && !currEBoard[l]!.sigils.includes('Waterborne'));
        targets = occupiedLanes.length > 0 ? occupiedLanes : [lane];
      } else {
        targets = buildStrikeTargets(lane, pCard.sigils);
      }

      for (const tLane of targets) {
        if (!currPBoard[lane] || currPBoard[lane]!.health <= 0) break;

        // Massive entities (Blood Moon) occupy the entire enemy frontline
        const massiveCardIdx = currEBoard.findIndex(c => c?.isMassive);
        const hasMassive = massiveCardIdx !== -1;
        let eCard = hasMassive ? currEBoard[massiveCardIdx] : currEBoard[tLane];
        const targetSlotIndex = hasMassive ? massiveCardIdx : tLane;

        const isAirborne = pCard.sigils.includes('Airborne');

        if (!eCard) {
          const burrowerIdx = currEBoard.findIndex(c => c?.sigils.includes('Burrower') && (!isAirborne || c.sigils.includes('Mighty Leap')));
          if (burrowerIdx !== -1) {
            const burrowerCard = currEBoard[burrowerIdx];
            if (burrowerCard?.id) {
              await triggerLateralMove(burrowerCard.id, tLane - burrowerIdx);
            }
            currEBoard[tLane] = currEBoard[burrowerIdx];
            currEBoard[burrowerIdx] = null;
            eCard = currEBoard[tLane];
            addLog(`Enemy ${getCardDisplayName(eCard?.name)} burrowed to block lane ${tLane + 1}!`);
            setEnemyBoard([...currEBoard]);
            await sleep(150);
          }
        }

        // Re-evaluate effective attack after Burrower / board shifts (e.g. Stinky + Burrower dropping attack to 0)
        pAtk = getCardAttack(pCard, lane, true, currPBoard, currEBoard);
        if (pAtk <= 0) {
          await animateZeroPowerAttack(true, lane);
          if (eCard?.sigils.includes('Stinky')) {
            addLog(`${getCardDisplayName(pCard.name)}'s attack was reduced to 0 by ${getCardDisplayName(eCard.name)}'s Stinky!`);
          }
          await sleep(150);
          break;
        }

        const blocksAirborne = eCard && eCard.sigils.includes('Mighty Leap');
        const isSubmerged = eCard && eCard.sigils.includes('Waterborne');
        const hitsDirectly = (isAirborne && !blocksAirborne) || isSubmerged || !eCard;
        const isDirectLunge = hitsDirectly && !isAirborne;
        const direction: 'left' | 'right' | 'straight' = tLane < lane ? 'left' : tLane > lane ? 'right' : 'straight';

        // 1. Attack Lunge (asynchronously returning Promise)
        await animateAttackLunge({
          isPlayer: true,
          lane,
          targetLane: tLane,
          isAirborne,
          isDirect: isDirectLunge,
          direction,
          power: pAtk,
        });

        if (eCard && !hitsDirectly) {
          // Loose Tail evasive drop
          if (eCard.sigils.includes('Loose Tail')) {
            const escapeLanes = [tLane + 1, tLane - 1].filter(l => l >= 0 && l <= 3 && !currEBoard[l]);
            if (escapeLanes.length > 0) {
              const currentTotalCards = currEBoard.filter(c => c !== null).length + currEQueue.filter(c => c !== null).length;
              if (isBossMatch || currentTotalCards < 6) {
                await triggerSigilJitter(false, tLane);
                const esc = escapeLanes[0];
                await triggerLateralMove(eCard.id || `tail-esc-${tLane}`, esc - tLane);
                currEBoard[esc] = { ...eCard, sigils: eCard.sigils.filter(s => s !== 'Loose Tail') };
                currEBoard[tLane] = cloneCard(TOKEN_TAIL);
                triggerSummonWipe(currEBoard[tLane].id);
                eCard = currEBoard[tLane];
                addLog(`Enemy ${getCardDisplayName(currEBoard[esc]?.name)} shed its tail and slipped away!`);
                setEnemyBoard([...currEBoard]);
                await sleep(150);
              }
            }
          }

          // Scapegoat: Adjacent enemy intercepts lethal blow
          let effectiveEnemyLane = tLane;
          if (!(eCard.sigils.includes('Armored') && !eCard.shieldBroken) && !hasMassive) {
            const wouldKillEnemy = (pCard.sigils.includes('Touch of Death') && !eCard.sigils.includes('Made of Stone')) || pAtk >= eCard.health;
            if (wouldKillEnemy) {
              const adjScapegoatLane = [tLane - 1, tLane + 1].find(
                l => l >= 0 && l <= 3 && currEBoard[l] && currEBoard[l]!.health > 0 && currEBoard[l]!.sigils.includes('Scapegoat')
              );
              if (adjScapegoatLane !== undefined) {
                const protectedName = eCard.name;
                effectiveEnemyLane = adjScapegoatLane;
                eCard = currEBoard[effectiveEnemyLane]!;
                await triggerSigilJitter(false, effectiveEnemyLane);
                addLog(`Enemy ${getCardDisplayName(eCard.name)} intercepted the lethal blow meant for ${getCardDisplayName(protectedName)}!`);
              }
            }
          }

          const finalEnemySlot = hasMassive ? massiveCardIdx : effectiveEnemyLane;
          spawnTribeStrikeVfx(false, finalEnemySlot, pCard, direction, hasMassive);

          if (eCard.sigils.includes('Armored') && !eCard.shieldBroken) {
            await triggerSigilJitter(false, effectiveEnemyLane);
            eCard.shieldBroken = true;
            triggerSfx('armor');
            spawnSigilBadge(false, effectiveEnemyLane, 'ARMOR BLOCKED', 'bone');
            addLog(`Enemy ${getCardDisplayName(eCard.name)}'s armor absorbed the attack!`);
            setEnemyBoard([...currEBoard]);
          } else {
            const isTouchOfDeathLethal = pCard.sigils.includes('Touch of Death') && !eCard.sigils.includes('Made of Stone');
            const willKillEnemy = isTouchOfDeathLethal || eCard.health - pAtk <= 0;
            // Damage Reaction with micro-hitstop on heavy/lethal blows
            await animateCardDamage(false, effectiveEnemyLane, pAtk, willKillEnemy && pAtk >= 3);

            const prevEHealth = eCard.health;

            if (isTouchOfDeathLethal) {
              await triggerSigilJitter(true, lane);
              spawnSigilBadge(false, effectiveEnemyLane, 'DEATHTOUCH', 'blood');
              eCard.health = 0;
              addLog(`Touch of Death! Enemy ${getCardDisplayName(eCard.name)} perishes instantly.`);
            } else {
              eCard.health -= pAtk;
              addLog(`${getCardDisplayName(pCard.name)} dealt ${pAtk} damage to enemy ${getCardDisplayName(eCard.name)}.`);
            }

            // Leech: Steals the slain target's total health on kill
            const stolenHealth = Math.max(0, prevEHealth);
            if (pCard.sigils.includes('Leech') && eCard.health <= 0 && stolenHealth > 0 && pCard.health > 0) {
              await triggerSigilJitter(true, lane);
              pCard.health += stolenHealth;
              spawnSigilBadge(true, lane, `LEECH +${stolenHealth} HP`, 'emerald');
              triggerHpFlash(true, lane);

              // Caiman hidden ability: permanently gains half of all health drained via Leech
              if (isCardNamed(pCard.name, 'Caiman')) {
                const prevRem = (pCard as any).caimanLeechRemainder || 0;
                const totalPool = prevRem + stolenHealth;
                const permGain = Math.floor(totalPool / 2);
                const nextRem = totalPool % 2;
                (pCard as any).caimanLeechRemainder = nextRem;
                if (permGain > 0) {
                  (pCard as any).caimanPermHpGained = ((pCard as any).caimanPermHpGained || 0) + permGain;
                  const targetMasterId = (pCard as any).masterId || pCard.id;
                  setMasterDeck(prev => {
                    const next = prev.map(c =>
                      c.id === targetMasterId
                        ? {
                            ...c,
                            health: (c.health || 0) + permGain,
                            caimanPermHpGained: ((c as any).caimanPermHpGained || 0) + permGain,
                            caimanLeechRemainder: nextRem,
                          } as any
                        : c
                    );
                    masterDeckRef.current = next;
                    return next;
                  });
                  addLog(`${getCardDisplayName(pCard.name)} permanently grew (+${permGain} Max HP)!`);
                } else {
                  const targetMasterId = (pCard as any).masterId || pCard.id;
                  setMasterDeck(prev => {
                    const next = prev.map(c =>
                      c.id === targetMasterId ? ({ ...c, caimanLeechRemainder: nextRem } as any) : c
                    );
                    masterDeckRef.current = next;
                    return next;
                  });
                }
              }

              setPlayerBoard([...currPBoard]);
              addLog(`${getCardDisplayName(pCard.name)}'s Leech drained ${stolenHealth} Health from ${getCardDisplayName(eCard.name)}!`);
            }

            // Immediately cut all music to absolute silence when the Blood Moon is shattered
            if (eCard.health <= 0 && (eCard.name === 'BLOOD MOON' || (eCard as any).isMassive)) {
              if (typeof ChiptuneAudio !== 'undefined' && (ChiptuneAudio as any).stopAll) {
                (ChiptuneAudio as any).stopAll(0.3);
              }
            }

            triggerHpFlash(false, effectiveEnemyLane);
            setEnemyBoard([...currEBoard]);

            // Sharp Quills counterattack from enemy
            if (eCard.sigils.includes('Sharp Quills')) {
              await triggerSigilJitter(false, effectiveEnemyLane);
              spawnSigilBadge(false, effectiveEnemyLane, 'QUILLS', 'blood');
              await animateCardDamage(true, lane, 1, false);
              pCard.health -= 1;
              triggerHpFlash(true, lane);
              setPlayerBoard([...currPBoard]);
              addLog(`Enemy ${getCardDisplayName(eCard.name)}'s Sharp Quills dealt 1 damage back to ${getCardDisplayName(pCard.name)}!`);

              if (pCard.sigils.includes('Bees Within')) {
                await triggerSigilJitter(true, lane);
                handAdditions.push(applyPlayerTotem(cloneCard(TOKEN_BEE), activeTotem));
                addLog(`Your ${getCardDisplayName(pCard.name)}'s Bees Within stirred a ${getCardDisplayName('Bee')} into hand!`);
              }

              if (pCard.health <= 0) {
                // Card Destroyed: Upward vertical wipe/dissolve over 0.2s then remove
                await animateCardDestroy(true, lane);
                const bYield = pCard.sigils.includes('Bone King') ? 4 : 1;
                currBones += bYield;
                setBones(currBones);
                addLog(`Your ${getCardDisplayName(pCard.name)} perished from Sharp Quills. (+${bYield} Bones)`);

                if (isCardNamed(pCard.name, "Ouroboros")) {
                  setOuroborosBuffs(prev => prev + 1);
                  setMasterDeck(prev => prev.map(c => isCardNamed(c.name, "Ouroboros") ? { ...c, attack: (c.attack || 0) + 1, health: (c.health || 0) + 1 } : c));
                }

                if (pCard.sigils.includes('Unkillable')) {
                  const m = masterDeck.find(c => c.id === pCard.id);
                  handAdditions.push(applyPlayerTotem(cloneCard(m || pCard, ouroborosBuffs), activeTotem));
                }

                currPBoard[lane] = null;
                setPlayerBoard([...currPBoard]);
              }
            }

            if (eCard.health <= 0) {
              addLog(`Enemy ${getCardDisplayName(eCard.name)} was slain!`);
              // Card Destroyed: Upward vertical wipe/dissolve over 0.2s then remove from DOM
              await animateCardDestroy(false, finalEnemySlot);
              currEBoard[finalEnemySlot] = null;
              setRunStats(s => ({ ...s, enemyCardsDestroyed: s.enemyCardsDestroyed + 1 }));
              setEnemyBoard([...currEBoard]);

              currPBoard.forEach((c, cIdx) => {
                if (c?.sigils.includes('Scavenger')) {
                  triggerSigilJitter(true, cIdx);
                  currBones += 1;
                  setBones(currBones);
                  addLog(`Scavenger gained 1 Bone from the slaughter.`);
                }
              });

              if (pCard.health > 0 && pCard.sigils.includes('Bloodlust')) {
                await triggerSigilJitter(true, lane);
                pCard.attack = (pCard.attack || 0) + 1;

                // Hodag's Bloodlust permanently commits its attack growth to masterDeck
                if (isCardNamed(pCard.name, 'Hodag')) {
                  const targetMasterId = (pCard as any).masterId || pCard.id;
                  setMasterDeck(prev => {
                    const next = prev.map(c =>
                      c.id === targetMasterId || isCardNamed(c.name, 'Hodag')
                        ? { ...c, attack: (c.attack || 0) + 1 }
                        : c
                    );
                    masterDeckRef.current = next;
                    return next;
                  });
                }

                setPlayerBoard([...currPBoard]);
                addLog(`${getCardDisplayName(pCard.name)}'s Bloodlust surged (+1 ATK)!`);
              }

              // Rule 1: Excess / Trample Damage
              if (pAtk > prevEHealth && prevEHealth > 0) {
                const excess = pAtk - prevEHealth;
                const backRowCard = currEQueue[effectiveEnemyLane];

                if (pCard.sigils.includes('Trample')) {
                  await triggerSigilJitter(true, lane);
                  await animateDirectDamageRumble(excess, currentScale + excess >= 5);
                  let trampleVented = 0;
                  for (let pt = 0; pt < excess; pt++) {
                    if (turnNumber === 1 && currentScale >= 4) {
                      turnBloodDealt += 1;
                      trampleVented += 1;
                      setTotalOverkillDamage(prev => (prev || 0) + 1);
                      triggerArterialShunt(1, trampleVented === 1);
                      await sleep(60);
                    } else {
                      currentScale += 1;
                      setScale(currentScale);
                      triggerSfx('blood_fill');
                      await sleep(80);
                    }
                  }
                  spawnSigilBadge(true, lane, `TRAMPLE +${excess}`, 'gold');
                  if (trampleVented > 0) {
                    addLog(`${getCardDisplayName(pCard.name)}'s Trample drove ${excess} excess damage into the runnel (shunt vented ${trampleVented} oz)!`);
                  } else {
                    addLog(`${getCardDisplayName(pCard.name)}'s Trample drove ${excess} excess damage directly into the opponent's runnel!`);
                  }
                } else if (backRowCard) {
                  if (backRowCard.sigils.includes('Armored') && !backRowCard.shieldBroken) {
                    await triggerSigilJitter(false, effectiveEnemyLane);
                    backRowCard.shieldBroken = true;
                    setDamagedQueueLane(effectiveEnemyLane);
                    triggerSfx('armor');
                    await sleep(150);
                    setDamagedQueueLane(null);
                    addLog(`Excess damage (${excess}) struck enemy ${getCardDisplayName(backRowCard.name)} in the back row, but its Armor absorbed the blow!`);
                    setEnemyQueue([...currEQueue]);
                  } else {
                    backRowCard.health -= excess;
                    setDamagedQueueLane(effectiveEnemyLane);
                    triggerSfx('hit');
                    await sleep(150);
                    setDamagedQueueLane(null);
                    addLog(`Excess damage! Leftover ${excess} damage struck enemy ${getCardDisplayName(backRowCard.name)} in the back row (Lane ${effectiveEnemyLane + 1})!`);

                    if (backRowCard.health <= 0) {
                      addLog(`Enemy ${getCardDisplayName(backRowCard.name)} in the back row was destroyed by excess damage!`);
                      currEQueue[effectiveEnemyLane] = { ...backRowCard, isDying: true };
                      setEnemyQueue([...currEQueue]);
                      await sleep(300);
                      currEQueue[effectiveEnemyLane] = null;
                      setEnemyQueue([...currEQueue]);

                      currPBoard.forEach((c, cIdx) => {
                        if (c?.sigils.includes('Scavenger')) {
                          triggerSigilJitter(true, cIdx);
                          currBones += 1;
                          setBones(currBones);
                          addLog(`Scavenger gained 1 Bone from the slaughter.`);
                        }
                      });
                    } else {
                      setEnemyQueue([...currEQueue]);
                    }
                  }
                } else {
                  addLog(`Excess damage (${excess}) dissipated — no enemy creature in back row of lane ${effectiveEnemyLane + 1}.`);
                }
              }
            }
          }
        } else {
          // Direct Player Damage with scaled hitstop & blood-runnel weight
          await animateDirectDamageRumble(pAtk, currentScale + pAtk >= 5);

          // Step gauge 1 point at a time with tick sound
          let ventedThisStrike = 0;
          for (let pt = 0; pt < pAtk; pt++) {
            // Arterial Shunt: On Turn 1, hydraulic pressure cannot force the column past +4.
            // Excess volume diverts directly through the petcock into the banked ounce reservoir.
            if (turnNumber === 1 && currentScale >= 4) {
              turnBloodDealt += 1;
              ventedThisStrike += 1;
              setTotalOverkillDamage(prev => (prev || 0) + 1);
              triggerArterialShunt(1, ventedThisStrike === 1);
              await sleep(60);
            } else {
              currentScale += 1;
              setScale(currentScale);
              triggerSfx('blood_fill');
              await sleep(80);
            }
          }

          if (ventedThisStrike > 0) {
            addLog(`${getCardDisplayName(pCard.name)} struck for ${pAtk}! Arterial shunt held gauge at +4; vented ${ventedThisStrike} oz into reservoir.`);
          } else {
            addLog(`${getCardDisplayName(pCard.name)} struck the opponent directly for ${pAtk}!`);
          }

          // Forager: Draw 1 card from main deck on direct scale damage
          if (pCard.sigils.includes('Forager') && pAtk > 0) {
            await triggerSigilJitter(true, lane);
            if (currDeck.length > 0) {
              const drawnCard = currDeck.pop()!;
              const processedCard = transformAmorphous(applyPlayerTotem(drawnCard, activeTotem), duelRngRef.current);
              handAdditions.push(processedCard);
              setDeck([...currDeck]);
              spawnSigilBadge(true, lane, 'FORAGER +1', 'gold');
              addLog(`${getCardDisplayName(pCard.name)}'s Forager drew ${getCardDisplayName(processedCard.name)} from your deck!`);
            } else {
              addLog(`${getCardDisplayName(pCard.name)}'s Forager searched your deck, but it was empty.`);
            }
          }
        }

        // Sequential async pause between each hit
        await sleep(150);

        // Only Phase Shift interrupts immediately; normal WIN lets all lane attacks finish
        const matchStatus = checkScaleMatch(currentScale);
        const isBoneLordPhase2Shift = isBossMatch && bossState.type === 'BoneLord' && bossPhase === 2 && currentScale >= getRequiredScaleWinDamage();

        if (matchStatus === 'PHASE_SHIFT' || isBoneLordPhase2Shift) {
          const nextPhase = bossPhase + 1;
          // Visual pre-transition Boss Phase End indicator: shatter the Boss Phase Seal & fracture arena edges before the transition banner appears
          setBossPhaseBreaking(bossPhase);
          setIsBoardRumbling(true);
          triggerSfx('hit');
          await sleep(920);
          setBossPhaseBreaking(null);
          setIsBoardRumbling(false);

          setScale(-permanentScaleDebuff - (activeVowsRef.current.includes('heavier_scale_debt') ? 1 : 0));
          setBossPhase(nextPhase);
          setIsPhaseTransition(true);
          triggerSfx('victory');

          // Pause between phases until the player clicks or presses Space
          await new Promise<void>((resolve) => {
            phaseTransitionResolveRef.current = resolve;
          });

          if (pendingBossGrizzlyWall || (activeVowsRef.current.includes('too_fast_too_soon') && nextPhase === 2)) {
            setPendingBossGrizzlyWall(false);
            setGrizzlyWallActiveInDuel(true);
            setConsecutiveOneTurnWins(0);
            setOtkCooldown(2);
            setIsGrizzlyShaking(true);
            setTimeout(() => setIsGrizzlyShaking(false), 1200);

            currEBoard = [0, 1, 2, 3].map(i => ({
              ...cloneCard(CARD_GRIZZLY),
              sigils: ['Mighty Leap'],
              id: `grizzly-boss-front-${Date.now()}-${i}`
            }));
            currEQueue = [0, 1, 2, 3].map(i => ({
              ...cloneCard(CARD_GRIZZLY),
              sigils: ['Mighty Leap'],
              id: `grizzly-boss-back-${Date.now()}-${i}`
            }));
            addLog("TOO FAST. TOO SOON. The Grizzly Wall floods the boss arena!");
          } else if (bossState.type === 'The Weaver' || (bossState.type as any) === 'Woodcarver') {
            // 1. Fadeout and wipe both frontline and queue
            setEnemyBoard(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            setEnemyQueue(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            await sleep(400);
            currEBoard = [null, null, null, null];
            currEQueue = [null, null, null, null];
            setEnemyBoard([null, null, null, null]);
            setEnemyQueue([null, null, null, null]);

           // 2. Weaver Phase 2: Flip to the opposite tribe and carve a lethal totem
            const p1Tribe: Tribe = woodcarverClasses[0] || 'Insect';
            const candidateTribes: Tribe[] = ['Canine', 'Avian', 'Insect', 'Hooved', 'Reptile', 'Vermin'];
            const p2Tribe: Tribe = woodcarverClasses[1] && woodcarverClasses[1] !== p1Tribe
              ? woodcarverClasses[1]
              : (candidateTribes.filter(t => t !== p1Tribe)[Math.floor(duelRngRef.current() * (candidateTribes.length - 1))]);

            const lethalSigilPool = ['Touch of Death', 'Double Strike', 'Bifurcated Strike', 'Sharp Quills', 'Mighty Leap'];
            const chosenLethalSigil = lethalSigilPool[Math.floor(duelRngRef.current() * lethalSigilPool.length)];
            setBossTotem({ class: p2Tribe, sigil: chosenLethalSigil });

            // Siphon candidates exclusively from her second tribe
            const tribePool = ENEMY_MAIN_DECK_POOL.filter(c => cardMatchesTribe(c, p2Tribe));
            const validPool = tribePool.length > 0 ? tribePool : ENEMY_MAIN_DECK_POOL;
            const lowTier = validPool.filter(c => (c.attack || 0) <= 1);
            const frontPool = lowTier.length > 0 ? lowTier : validPool;

            const makeP2Beast = (pool: CardDef[]) => {
              const beast = cloneCard(pool[Math.floor(duelRngRef.current() * pool.length)], 0);
              if (cardMatchesTribe(beast, p2Tribe) && !beast.sigils.includes(chosenLethalSigil)) {
                beast.sigils.push(chosenLethalSigil);
              }
              return beast;
            };

            // Paced battlefield: 2 active frontliners and 1 queue reserve matching the new totem
            currEBoard = [
              null,
              makeP2Beast(frontPool),
              makeP2Beast(validPool),
              null,
            ];

            currEQueue = [
              null,
              null,
              makeP2Beast(validPool),
              null,
            ];

            setBossState(prev => ({
              ...prev,
              phase: 2,
              activeDialogue: null,
            }));

            addLog("=== THE WEAVER: PHASE 2 INITIALIZED ===");
            addLog(`The Weaver carves a deadly totem: [${p2Tribe}] denizens gain [${chosenLethalSigil}]!`);
          } else if (bossState.type === 'Zealot') {
            // 1. Fadeout and wipe both frontline and queue
            setEnemyBoard(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            setEnemyQueue(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            await sleep(400);

            // Wipe The Zealot's battlefield clean entering Phase 2
            currEBoard = [null, null, null, null];
            currEQueue = [null, null, null, null];
            setEnemyBoard([null, null, null, null]);
            setEnemyQueue([null, null, null, null]);

            // Fill empty player slots with Stone Walls
            currPBoard = currPBoard.map(slot => (slot === null ? cloneCard(ALL_CARD_LOOKUP['Stone Wall'], 0) : slot));

            // Locate player's highest power card on board
            let targetCol = 0;
            let highestPower = -1;
            for (let c = 0; c < 4; c++) {
              const card = currPBoard[c];
              if (card) {
                const power = getCardAttack(card, c, true, currPBoard, currEBoard);
                if (power > highestPower) {
                  highestPower = power;
                  targetCol = c;
                }
              }
            }

            // Adder queued in lane confronting highest power card
            currEQueue[targetCol] = cloneCard(ALL_CARD_LOOKUP['Adder'], 0);

            setBossState(prev => ({
              ...prev,
              phase: 2,
              skipNextPlayerTurn: true,
            }));

            addLog("=== THE ZEALOT: PHASE 2 INITIALIZED ===");
            addLog("The battlefield is cleansed! Stone Walls encase your field, and an Adder coils in the queue!");
          } else if (bossState.type === 'The Begotten' || (bossState.type as any) === 'Goobert') {
            // 1. Clear both frontline and queue into paint splatters
            setEnemyBoard(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            setEnemyQueue(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            await sleep(400);
            currEBoard = [null, null, null, null];
            currEQueue = [null, null, null, null];
            setEnemyBoard([null, null, null, null]);
            setEnemyQueue([null, null, null, null]);

            // 2. Identify highest threat player creature
            let targetCol = 0;
            let highestPower = -1;
            for (let c = 0; c < 4; c++) {
              const card = currPBoard[c];
              if (card) {
                const power = getCardAttack(card, c, true, currPBoard, currEBoard);
                if (power > highestPower) {
                  highestPower = power;
                  targetCol = c;
                }
              }
            }

            // Lane confronting player's strongest creature: Stamped Mirror Print (uses same imperfect Press odds)
            const pressRng = duelRngRef.current;
            const threatenedCard = currPBoard[targetCol];
            const mirrorBase = threatenedCard
              ? threatenedCard
              : (ALL_CARD_LOOKUP['Wolf'] || ALL_CARD_LOOKUP['Amoeba']);
            const mirrorPrint = applyBegottenStamp(mirrorBase, pressRng);
            mirrorPrint.id = `goobert-press-mirror-${Date.now()}`;
            currEBoard[targetCol] = mirrorPrint;

            // Flank with Press Slimes (imperfectly stamped rather than auto-buffed)
            const adjacentCols = [0, 1, 2, 3].filter(c => c !== targetCol);
            const leftFlank = adjacentCols[0] ?? 0;
            const rightFlank = adjacentCols[1] ?? 3;

            const makePressAmalgam = (idSuffix: string) => {
              const base = cloneCard(ALL_CARD_LOOKUP['Amoeba'] || ALL_CARD_LOOKUP['Amalgam'], 0);
              base.attack = 2;
              base.health = 3;
              base.sigils = ['Amorphous'];
              const amalgam = applyBegottenStamp(base, pressRng);
              amalgam.id = `goobert-press-${idSuffix}-${Date.now()}`;
              return amalgam;
            };

            currEBoard[leftFlank] = makePressAmalgam('flankA');
            currEBoard[rightFlank] = makePressAmalgam('flankB');

            setBossState(prev => ({
              ...prev,
              phase: 2,
              activeDialogue: null,
              bgHex: '#2AA331',
              bgTransitionDuration: 6,
            }));
            addLog("=== THE BEGOTTEN: PHASE 2 - ROTARY PRESS INITIALIZED ===");
            addLog(`The Press slams down: Mirror Print in lane ${targetCol + 1} and Stamped Amalgams flank the board!`);
          } else if (bossState.type === 'BoneLord') {
            // Fadeout existing cards before Phase 2 or Phase 3 setup
            setEnemyBoard(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            setEnemyQueue(prev => prev.map(c => c ? { ...c, isDying: true } : null));
            await sleep(400);
            currEBoard = [null, null, null, null];
            currEQueue = [null, null, null, null];
            setEnemyBoard([null, null, null, null]);
            setEnemyQueue([null, null, null, null]);
            if (bossPhase === 1) {
              // Reaper placed in an empty column opposing player, or opposing highest attack card
              let reaperCol = -1;
              const emptyCols = [0, 1, 2, 3].filter(c => currPBoard[c] === null);
              if (emptyCols.length > 0) {
                reaperCol = emptyCols[0];
              } else {
                let maxAtk = -1;
                for (let c = 0; c < 4; c++) {
                  const pCard = currPBoard[c];
                  if (pCard) {
                    const atk = getCardAttack(pCard, c, true, currPBoard, currEBoard);
                    if (atk > maxAtk) {
                      maxAtk = atk;
                      reaperCol = c;
                    }
                  }
                }
              }
              if (reaperCol === -1) reaperCol = 0;

              currEBoard[reaperCol] = cloneCard(ALL_CARD_LOOKUP['Reaper'], 0);

              const treeCard = ALL_CARD_LOOKUP['Felled Tree'] || {
                name: 'Felled Tree',
                class: 'No Class',
                attack: 0,
                health: 3,
                emoji: '🌳',
                sigils: ['Made of Stone'],
                unsacrificable: true,
              };
              const queueCols = [0, 1, 2, 3].filter(c => c !== reaperCol);
              currEQueue[queueCols[0] ?? 0] = cloneCard(treeCard, 0);
              currEQueue[queueCols[1] ?? 1] = cloneCard(ALL_CARD_LOOKUP['Skeleton'], 0);

              // Apply Shadow sigil to all player cards: swap power & health cleanly
              currPBoard = currPBoard.map((c, idx) => {
                if (!c) return null;
                const currentEffectiveAttack = getCardAttack(c, idx, true, currPBoard, currEBoard);
                return {
                  ...c,
                  attack: Math.max(0, c.health || 0),
                  health: Math.max(1, currentEffectiveAttack),
                  sigils: Array.from(new Set([...c.sigils, 'Shadow'])),
                };
              });

              setBossState(prev => ({
                ...prev,
                phase: 2,
                activeDialogue: null,
                bgHex: '#230618',
                bgTransitionDuration: 4,
              }));

              addLog("=== THE BONE LORD: PHASE 2 INITIALIZED ===");
              addLog("Shadow envelops your creatures! Power and health inverted!");
            } else if (bossPhase === 2) {
              // Phase 3: Battlefield is stripped clean & the Blood Moon descends immediately
              const bloodMoonCard = {
                ...cloneCard(ALL_CARD_LOOKUP['BLOOD MOON'], 0),
                id: `blood-moon-${Date.now()}`,
              };
              currEBoard = [bloodMoonCard, null, null, null];
              currEQueue = [null, null, null, null];

              setBossState(prev => ({
                ...prev,
                phase: 3,
                activeDialogue: null,
                bgHex: '#300202',
                bgTransitionDuration: 5,
              }));

              setIsBoardRumbling(true);
              setIsBloodMoonDropping(true);
              triggerSfx('heavy_hit');
              if (typeof ChiptuneAudio !== 'undefined' && (ChiptuneAudio as any).playFinalBossPhase3) {
                (ChiptuneAudio as any).playFinalBossPhase3(0.6);
              }
              setTimeout(() => {
                setIsBoardRumbling(false);
                setIsBloodMoonDropping(false);
              }, 2400);

              addLog("=== THE BONE LORD: PHASE 3 - THE BLOOD MOON DESCENDS ===");
            }
          }

          setEnemyWavesLeft(2);
          setEnemyBoard([...currEBoard]);
          setEnemyQueue([...currEQueue]);
          setPlayerBoard(currPBoard);
          setBones(currBones);
          setHand(prev => [...prev, ...handAdditions]);
          if (turnBloodDealt > 0) {
            setHighestOverkill(prev => Math.max(prev, turnBloodDealt));
          }
          setTurnNumber(prev => prev + 1);
          setPhase('DRAW');
          addLog(`=== BOSS PHASE ${nextPhase}: A new turn begins! Draw from your Deck or Squirrels. ===`);
          return;
        }
      }
      await sleep(150);
    }

    setActiveAttacker(null);
    setActiveDefendingLane(null);
    if (turnBloodDealt > 0) {
      setHighestOverkill(prev => Math.max(prev, turnBloodDealt));
    }

    // End of player attack turn: Bone Digger generation and Brittle destruction
    let bonesDug = 0;
    for (let c = 0; c < 4; c++) {
      const card = currPBoard[c];
      if (card && card.sigils.includes('Bone Digger')) {
        bonesDug += 1;
        currBones += 1;
        spawnSigilBadge(true, c, '+1 BONE', 'bone');
        addLog(`${getCardDisplayName(card.name)}'s Bone Digger unearthed 1 Bone.`);
      }
      if (card && card.sigils.includes('Brittle') && card.hasAttackedThisTurn) {
        const brittleYield = (card.sigils.includes('Bone King') ? 4 : 1) + 1;
        currBones += brittleYield;
        currPBoard[c] = null;
        spawnSigilBadge(true, c, `BRITTLE +${brittleYield} BONES`, 'bone');
        if (isCardNamed(card.name, 'Arachnid')) {
          const m = masterDeck.find(mc => mc.id === card.id);
          setHand(prev => [...prev, applyPlayerTotem(cloneCard(m || card, ouroborosBuffs), activeTotem)]);
          addLog(`Your ${getCardDisplayName(card.name)} shed its brittle husk and returned to your hand (+${brittleYield} Bones)!`);
        } else {
          addLog(`Your ${getCardDisplayName(card.name)} perished from Brittle (+${brittleYield} Bones).`);
        }
      } else if (card) {
        card.hasAttackedThisTurn = false;
      }
    }

    if (bonesDug > 0) {
      triggerSfx('bone');
    }

    setBones(currBones);
    setPlayerBoard([...currPBoard]);

    // ALL attacks have completed — evaluate dynamic scale victory and overkill
    const targetWinDamage = getRequiredScaleWinDamage();
    if (currentScale >= targetWinDamage) {
      const overkillTotal = Math.max(0, currentScale - targetWinDamage);

      setRunStats(prev => ({
        ...prev,
        scaleDamageDealt: prev.scaleDamageDealt + Math.max(0, currentScale),
      }));

      if (overkillTotal > 0) {
        turnBloodDealt += overkillTotal;
        setHighestOverkill(prev => Math.max(prev, turnBloodDealt));
        setIsOverkill(true);
        setIsEnemyRetracting(true);
        const tickCount = Math.min(overkillTotal, 10);
        const stepSize = overkillTotal / tickCount;
        let credited = 0;
        for (let ok = 0; ok < tickCount; ok++) {
          const nextCredited = ok === tickCount - 1 ? overkillTotal : Math.round(stepSize * (ok + 1));
          const delta = nextCredited - credited;
          credited = nextCredited;
          if (delta > 0) {
            currentScale -= delta;
            setScale(currentScale);
            setTotalOverkillDamage(prev => prev + delta);
          }
          triggerSfx('blood_fill');
          await sleep(75);
        }
        triggerSfx('overkill');
        triggerScaleHeavySlam();

        // Snappy overkill retract + pulse (~0.65s total)
        await sleep(220);
        currEBoard = [null, null, null, null];
        currEQueue = [null, null, null, null];
        setEnemyBoard([null, null, null, null]);
        setEnemyQueue([null, null, null, null]);
        setIsEnemyRetracting(false);

        await sleep(430);
        setIsOverkill(false);
      }

      setScale(currentScale);
      setPlayerBoard(currPBoard);
      setEnemyBoard(currEBoard);
      setEnemyQueue(currEQueue);
      setPhase('GAME_OVER');
      triggerSfx('victory');

      await sleep(400);
      handleWinMatch();
      return;
    }

    currPBoard = await resolveMovements(true, currPBoard);
    setPlayerBoard([...currPBoard]);
    await sleep(250);

    currPBoard = await resolveEvolutions(true, currPBoard);
    setPlayerBoard([...currPBoard]);
    await sleep(250);

    // 2. ENEMY COUNTERATTACK WITH PACING
    setPhase('ENEMY');
    addLog("=== COMBAT: Opponent Counter-Attack ===");
    await sleep(350);

    // Tidal Lock: Purges Squirrels and Rabbits on the player's side
    const enemyHasTidalLock = [...currEBoard, ...currEQueue].some(c => c?.sigils.includes('Tidal Lock'));
    if (enemyHasTidalLock) {
      let tidalPurged = false;
      for (let c = 0; c < 4; c++) {
        const pCard = currPBoard[c];
        if (pCard && (pCard.name === 'Squirrel' || pCard.name === 'Rabbit')) {
          currPBoard[c] = null;
          currBones += 1;
          tidalPurged = true;
        }
      }
      if (tidalPurged) {
        setPlayerBoard([...currPBoard]);
        setBones(currBones);
        addLog("Tidal Lock pulled the tides! All Squirrels and Rabbits on your field were consumed.");
        await sleep(400);
      }
    }

    // Advance Queued Opponents to Frontline step by step with translation animations
    for (let i = 0; i < 4; i++) {
      if (!currEBoard[i] && currEQueue[i]) {
        // Animate visual translation from queue slot to destination slot before re-parenting
        setDroppingQueueLane(i);
        await sleep(300);

        currEBoard[i] = currEQueue[i];
        currEQueue[i] = null;
        setDroppingQueueLane(null);

        addLog(`Enemy ${getCardDisplayName(currEBoard[i]?.name)} advanced to lane ${i + 1}.`);
        triggerSfx('play');
        setEnemyBoard([...currEBoard]);
        setEnemyQueue([...currEQueue]);
        await sleep(150);

        if (!currPBoard[i]) {
          const pGuardianIdx = currPBoard.findIndex(c => c?.sigils.includes('Guardian'));
          if (pGuardianIdx !== -1) {
            const pCardToMove = currPBoard[pGuardianIdx];
            if (pCardToMove?.id) {
              await triggerLateralMove(pCardToMove.id, i - pGuardianIdx);
            }
            currPBoard[i] = currPBoard[pGuardianIdx];
            currPBoard[pGuardianIdx] = null;
            addLog(`Your ${getCardDisplayName(currPBoard[i]?.name)} leaped to block lane ${i + 1}!`);
            setPlayerBoard([...currPBoard]);
            await sleep(150);
          }
        }
      }
    }

    // Enemy Frontline Strikes
    for (let lane = 0; lane < 4; lane++) {
      const eCard = currEBoard[lane];
      if (!eCard) continue;

      let eAtk = getCardAttack(eCard, lane, false, currPBoard, currEBoard);
      if (eAtk <= 0) {
        // Cards with 0 power apply a shake animation in place of an attack, as they can not deal damage
        await animateZeroPowerAttack(false, lane);
        await sleep(150);
        continue;
      }

      eCard.hasAttackedThisTurn = true;

      // Omnistrike: strikes each opposing occupied space from left to right; if none, strikes directly once
      let targets: number[] = [];
      if (eCard.sigils.includes('Omnistrike')) {
        const occupiedLanes = [0, 1, 2, 3].filter(l => currPBoard[l] !== null && !currPBoard[l]!.sigils.includes('Waterborne'));
        targets = occupiedLanes.length > 0 ? occupiedLanes : [lane];
      } else {
        targets = buildStrikeTargets(lane, eCard.sigils);
      }

      for (const tLane of targets) {
        if (!currEBoard[lane] || currEBoard[lane]!.health <= 0) break;

        let pCard = currPBoard[tLane];
        const isAirborne = eCard.sigils.includes('Airborne');

        if (!pCard) {
          const burrowerIdx = currPBoard.findIndex(c => c?.sigils.includes('Burrower') && (!isAirborne || c.sigils.includes('Mighty Leap')));
          if (burrowerIdx !== -1) {
            const burrowerCard = currPBoard[burrowerIdx];
            if (burrowerCard?.id) {
              await triggerLateralMove(burrowerCard.id, tLane - burrowerIdx);
            }
            currPBoard[tLane] = currPBoard[burrowerIdx];
            currPBoard[burrowerIdx] = null;
            pCard = currPBoard[tLane];
            addLog(`Your ${getCardDisplayName(pCard?.name)} burrowed to defend lane ${tLane + 1}!`);
            setPlayerBoard([...currPBoard]);
            await sleep(150);
          }
        }

        // Re-evaluate effective attack after Burrower / board shifts (e.g. Stinky + Burrower dropping attack to 0)
        eAtk = getCardAttack(eCard, lane, false, currPBoard, currEBoard);
        if (eAtk <= 0) {
          await animateZeroPowerAttack(false, lane);
          if (pCard?.sigils.includes('Stinky')) {
            addLog(`Enemy ${getCardDisplayName(eCard.name)}'s attack was reduced to 0 by ${getCardDisplayName(pCard.name)}'s Stinky!`);
          }
          await sleep(150);
          break;
        }

        const blocksAirborne = pCard && pCard.sigils.includes('Mighty Leap');
        const isSubmerged = pCard && pCard.sigils.includes('Waterborne');
        const hitsDirectly = (isAirborne && !blocksAirborne) || isSubmerged || !pCard;
        const isDirectLunge = hitsDirectly && !isAirborne;
        const direction: 'left' | 'right' | 'straight' = tLane < lane ? 'left' : tLane > lane ? 'right' : 'straight';

        // 1. Attack Lunge (asynchronously returning Promise)
        await animateAttackLunge({
          isPlayer: false,
          lane,
          targetLane: tLane,
          isAirborne,
          isDirect: isDirectLunge,
          direction,
          power: eAtk,
        });

        if (pCard && !hitsDirectly) {
          if (pCard.sigils.includes('Loose Tail')) {
            const escapeLanes = [tLane + 1, tLane - 1].filter(l => l >= 0 && l <= 3 && !currPBoard[l]);
            if (escapeLanes.length > 0) {
              await triggerSigilJitter(true, tLane);
              const esc = escapeLanes[0];
              await triggerLateralMove(pCard.id || `p-tail-${tLane}`, esc - tLane);
              currPBoard[esc] = { ...pCard, sigils: pCard.sigils.filter(s => s !== 'Loose Tail') };
              currPBoard[tLane] = applyPlayerTotem(cloneCard(TOKEN_TAIL), activeTotem);
              triggerSummonWipe(currPBoard[tLane].id);
              pCard = currPBoard[tLane];
              addLog(`Your ${getCardDisplayName(currPBoard[esc]?.name)} slipped away, leaving its tail behind!`);
              setPlayerBoard([...currPBoard]);
              await sleep(150);
            }
          }

          // Scapegoat: Adjacent allied creature intercepts lethal blow
          let effectivePlayerLane = tLane;
          if (!(pCard.sigils.includes('Armored') && !pCard.shieldBroken)) {
            const wouldKillPlayer = (eCard.sigils.includes('Touch of Death') && !pCard.sigils.includes('Made of Stone')) || eAtk >= pCard.health;
            if (wouldKillPlayer) {
              const adjScapegoatLane = [tLane - 1, tLane + 1].find(
                l => l >= 0 && l <= 3 && currPBoard[l] && currPBoard[l]!.health > 0 && currPBoard[l]!.sigils.includes('Scapegoat')
              );
              if (adjScapegoatLane !== undefined) {
                const protectedName = pCard.name;
                effectivePlayerLane = adjScapegoatLane;
                pCard = currPBoard[effectivePlayerLane]!;
                await triggerSigilJitter(true, effectivePlayerLane);
                addLog(`Your ${getCardDisplayName(pCard.name)} leaped in front of ${getCardDisplayName(protectedName)} to intercept the lethal blow!`);
              }
            }
          }

          spawnTribeStrikeVfx(true, effectivePlayerLane, eCard, direction, false);

          if (pCard.sigils.includes('Armored') && !pCard.shieldBroken) {
            await triggerSigilJitter(true, effectivePlayerLane);
            pCard.shieldBroken = true;
            triggerSfx('armor');
            addLog(`Your ${getCardDisplayName(pCard.name)}'s armor absorbed the attack!`);
            setPlayerBoard([...currPBoard]);
          } else {
            // Damage Reaction:
            // "Card Damaged: Target card applies a 0.15s shake animation and red hue flash. Displayed Health value must flash and decrement ONLY after the shake completes."
            const isEnemyTouchOfDeath = eCard.sigils.includes('Touch of Death') && !pCard.sigils.includes('Made of Stone');
            await animateCardDamage(true, effectivePlayerLane, eAtk, isEnemyTouchOfDeath || pCard.health - eAtk <= 0);

            const prevPHealth = pCard.health;

            // Made of Stone: Immune to Touch of Death
            const isTouchOfDeath = eCard.sigils.includes('Touch of Death') && !pCard.sigils.includes('Made of Stone');
            if (isTouchOfDeath) {
              await triggerSigilJitter(false, lane);
              pCard.health = 0;
              addLog(`Enemy ${getCardDisplayName(eCard.name)} struck with Touch of Death! Your ${getCardDisplayName(pCard.name)} perished.`);
            } else {
              pCard.health -= eAtk;
              addLog(`Enemy ${getCardDisplayName(eCard.name)} dealt ${eAtk} damage to your ${getCardDisplayName(pCard.name)}.`);
            }

            // Leech: Steals the slain target's total health on kill
            const stolenEnemyHealth = Math.max(0, prevPHealth);
            if (eCard.sigils.includes('Leech') && pCard.health <= 0 && stolenEnemyHealth > 0 && eCard.health > 0) {
              await triggerSigilJitter(false, lane);
              eCard.health += stolenEnemyHealth;
              triggerHpFlash(false, lane);
              setEnemyBoard([...currEBoard]);
              addLog(`Enemy ${getCardDisplayName(eCard.name)}'s Leech drained ${stolenEnemyHealth} Health from your ${getCardDisplayName(pCard.name)}!`);
            }

            triggerHpFlash(true, effectivePlayerLane);
            setPlayerBoard([...currPBoard]);

            // The Daus Retribution
            if (pCard.name === "Chime") {
              const dausIdx = currPBoard.findIndex(c => isCardNamed(c?.name, "The Daus"));
              if (dausIdx !== -1) {
                const dausAtk = getCardAttack(currPBoard[dausIdx], dausIdx, true, currPBoard, currEBoard);
                const dausDir: 'left' | 'right' | 'straight' = lane < dausIdx ? 'left' : lane > dausIdx ? 'right' : 'straight';
                await triggerSigilJitter(true, dausIdx);
                await animateAttackLunge({
                  isPlayer: true,
                  lane: dausIdx,
                  targetLane: lane,
                  isAirborne: false,
                  isDirect: false,
                  direction: dausDir,
                });
                spawnTribeStrikeVfx(false, lane, currPBoard[dausIdx], dausDir, false);
                await animateCardDamage(false, lane);
                eCard.health -= dausAtk;
                triggerHpFlash(false, lane);
                addLog(`${getCardDisplayName('The Daus')} avenged the ${getCardDisplayName('Chime')}, striking enemy ${getCardDisplayName(eCard.name)} for ${dausAtk}!`);
                if (eCard.health <= 0) {
                  await animateCardDestroy(false, lane);
                  currEBoard[lane] = null;
                  setRunStats(s => ({ ...s, enemyCardsDestroyed: s.enemyCardsDestroyed + 1 }));
                }
                setEnemyBoard([...currEBoard]);
                await sleep(150);
              }
            }

            // Player Sharp Quills
            if (pCard.sigils.includes('Sharp Quills')) {
              await triggerSigilJitter(true, effectivePlayerLane);
              await animateCardDamage(false, lane);
              eCard.health -= 1;
              triggerHpFlash(false, lane);
              addLog(`Your ${getCardDisplayName(pCard.name)}'s Sharp Quills dealt 1 damage back to enemy ${getCardDisplayName(eCard.name)}!`);
              if (eCard.health <= 0) {
                await animateCardDestroy(false, lane);
                currEBoard[lane] = null;
                setRunStats(s => ({ ...s, enemyCardsDestroyed: s.enemyCardsDestroyed + 1 }));
              }
              setEnemyBoard([...currEBoard]);
            }

            if (pCard.sigils.includes('Bees Within')) {
              await triggerSigilJitter(true, effectivePlayerLane);
              handAdditions.push(applyPlayerTotem(cloneCard(TOKEN_BEE), activeTotem));
              addLog(`Your ${getCardDisplayName(pCard.name)}'s Bees Within yielded a ${getCardDisplayName('Bee')} to hand!`);
            }

            if (pCard.health <= 0) {
              await animateCardDestroy(true, effectivePlayerLane);
              const bYield = pCard.sigils.includes('Bone King') ? 4 : 1;
              currBones += bYield;
              setBones(currBones);
              addLog(`Your ${getCardDisplayName(pCard.name)} perished. (+${bYield} Bones)`);

              if (isCardNamed(pCard.name, "Ouroboros")) {
                setOuroborosBuffs(prev => prev + 1);
                setMasterDeck(prev => prev.map(c => isCardNamed(c.name, "Ouroboros") ? { ...c, attack: (c.attack || 0) + 1, health: (c.health || 0) + 1 } : c));
              }

              if (pCard?.sigils.includes('Unkillable')) {
                const dying = pCard;
                // Match by ID or card name to grab persistent campfire/masterDeck upgrades
                const m = masterDeck.find(c => (dying.id && c.id === dying.id) || c.name === dying.name);
                const restoredDef = cloneCard(m || dying, ouroborosBuffs);

                // Restore full max health and wipe combat damage / temporary board penalties
                const baseLookup = ALL_CARD_LOOKUP[dying.name];
                restoredDef.health = m?.health ?? baseLookup?.health ?? dying.health;
                restoredDef.attack = m?.attack ?? baseLookup?.attack ?? dying.attack;

                handAdditions.push(applyPlayerTotem(restoredDef, activeTotem));
              }

              // Only pull a Corpse Eater from hand if that specific card instance hasn't already leaped onto the board this turn
                const ceIdx = hand.findIndex(
                  c => c.sigils.includes('Corpse Eater') && !currPBoard.some(b => b?.id === c.id)
                );
                if (ceIdx !== -1) {
                  const ceCard = hand[ceIdx];
                  // Filter by unique card ID so previously used instances are removed from hand state
                  setHand(h => h.filter(c => c.id !== ceCard.id));
                  triggerSummonWipe(ceCard.id);
                  currPBoard[effectivePlayerLane] = ceCard;
                  spawnSigilBadge(true, effectivePlayerLane, 'CORPSE EATER', 'violet');
                  addLog(`Corpse Eater triggered! ${getCardDisplayName(ceCard.name)} leaped into the fray!`);
                } else {
                  currPBoard[effectivePlayerLane] = null;
                }
                setPlayerBoard([...currPBoard]);

              if (eCard.sigils.includes('Trample') && eAtk > prevPHealth && prevPHealth > 0) {
                const excess = eAtk - prevPHealth;
                await triggerSigilJitter(false, lane);
                await animateDirectDamageRumble(excess, currentScale - excess <= -5);
                for (let pt = 0; pt < excess; pt++) {
                  currentScale -= 1;
                  setScale(currentScale);
                  triggerSfx('blood_drain');
                  await sleep(80);
                }
                setRunStats(s => ({ ...s, scaleDamageTaken: s.scaleDamageTaken + excess }));
                addLog(`Enemy ${getCardDisplayName(eCard.name)}'s Trample drove ${excess} excess damage directly into your runnel!`);
              }
            }
          }
        } else {
          // Direct Enemy Damage with scaled hitstop & blood-runnel weight
          await animateDirectDamageRumble(eAtk, currentScale - eAtk <= -5);
          for (let pt = 0; pt < eAtk; pt++) {
            currentScale -= 1;
            setScale(currentScale);
            triggerSfx('blood_drain');
            await sleep(80);
          }
          setRunStats(s => ({ ...s, scaleDamageTaken: s.scaleDamageTaken + eAtk }));
          addLog(`Enemy ${getCardDisplayName(eCard.name)} struck you directly for ${eAtk}!`);
        }

        // Sequential async pause between each hit
        await sleep(150);

        const matchStatus = checkScaleMatch(currentScale);
        if (matchStatus === 'LOSS') {
          setScale(currentScale);
          setPlayerBoard(currPBoard);
          setEnemyBoard(currEBoard);
          setPhase('GAME_OVER');
          const lossQuotes = [
            "Nice Job.",
            "You didn't think that through.",
            "Really?",
            "I've never seen someone lose that badly before.",
            "↑ ↑ ↓ ↓ ← → ← → B A",
            "One last explosion marks your fate as your ship is torn apart.",
            "Player is out of useable Creatures! Player whited out!",
            "SNAKE IS DEAD",
            "Snake? Snake! SNAAAAKE!",
            "This Planet has killed you.",
            "So, how are things?",
            "Hyperion wishes to remind you that heroes die many deaths; cowards taste but one. Or something.",
            "Continue?",
            "What is wrong with you?",
            "Misplay.",
            "Whats the matter? Bad at video games?",
            "Sure bud, keep telling yourself that.",
            "Oh! Well Bless your heart, sweetie.",
            "That wasn't your fault, it never is.",
            "Try Again?",
            "Okay, now for real this time.",
            "This loss is gonna bother you for a while.",
            "You can always lower the difficulty in the settings.",
            "Maybe one of these is the secret password?",
            "Did you see where you misplayed now?",
            "Ouch.",
            "Are you feeling well?",
            "You've played Inscryption before right?",
            "ur ded lol.",
            "That never gets old.",
            "Just one more run, then to bed with you.",
            "Were you expecting a taunt?",
            "Too bad.",
          ];
          setLossQuote(lossQuotes[Math.floor(Math.random() * lossQuotes.length)]);
          setIsHeavyRecoil(true);
          setIsLossSequenceActive(true);
          triggerSfx('defeat');
          if (audioEnabled && ChiptuneAudio.currentTrack !== 'gameover') {
            ChiptuneAudio.playGameOver?.(1.6);
          }
          await sleep(420);
          setIsHeavyRecoil(false);
          await sleep(2800);
          setIsLossSequenceActive(false);
          handleLossMatch();
          return;
        }
      }
      await sleep(150);
    }

    setActiveAttacker(null);
    setActiveDefendingLane(null);

    // End of enemy attack turn: Brittle destruction
    for (let lane = 0; lane < 4; lane++) {
      const card = currEBoard[lane];
      if (card && card.sigils.includes('Brittle') && card.hasAttackedThisTurn) {
        await animateCardDestroy(false, lane);
        currEBoard[lane] = null;
        addLog(`Enemy ${getCardDisplayName(card.name)} perished from Brittle.`);
      } else if (card) {
        card.hasAttackedThisTurn = false;
      }
    }
    setEnemyBoard([...currEBoard]);

    currEBoard = await resolveMovements(false, currEBoard);
    setEnemyBoard([...currEBoard]);
    await sleep(250);

    currEBoard = await resolveEvolutions(false, currEBoard);
    setEnemyBoard([...currEBoard]);
    await sleep(250);

    // Wave / Reinforcement Placement with Boss-specific rules
    let canSpawn = false;
    if (isBossMatch) {
      if (bossState.type === 'BoneLord') {
        if (bossPhase === 1) {
          canSpawn = bossState.phase1CardsPlayed < 9;
        } else if (bossPhase === 2) {
          canSpawn = true;
        } else {
          canSpawn = false;
        }
      } else {
        canSpawn = enemyWavesLeft > 0;
      }
    } else {
      canSpawn = enemyCardsPlayedRef.current < enemyMaxDuelCards;
    }

    if (canSpawn) {
      const emptySlots = [0, 1, 2, 3].filter(i => !currEQueue[i]);
      if (emptySlots.length > 0) {
        if (isBossMatch) {
          let maxToSpawn = Math.min(emptySlots.length, 1 + Math.floor(duelRngRef.current() * 2));
          if (bossState.type === 'BoneLord' && bossPhase === 1) {
            maxToSpawn = Math.min(maxToSpawn, Math.max(0, 9 - bossState.phase1CardsPlayed));
          }

          // Tactical Boss AI: prioritize empty threat lanes or open player lines
          const lanePriority = emptySlots.map(slot => {
            const pCard = currPBoard[slot];
            const eFront = currEBoard[slot];
            let priority = 0;

            if (pCard && !eFront) {
              const pAtk = getCardAttack(pCard, slot, true, currPBoard, currEBoard);
              priority += pAtk * 10; // High threat: drop a wall immediately
              if (pCard.sigils.some(s => ['Touch of Death', 'Double Strike', 'Bifurcated Strike'].includes(s))) {
                priority += 20;
              }
            } else if (!pCard && !eFront) {
              priority += 12; // Uncontested lane: push direct face damage
            } else if (pCard && pCard.health <= 2) {
              priority += 8; // Vulnerable creature: pick off quickly
            }
            return { slot, priority };
          }).sort((a, b) => b.priority - a.priority);

          // 1. Calculate true incoming threat per lane (Direct, Airborne evasion, Diagonals)
          const incomingThreatByLane = [0, 1, 2, 3].map(targetLane => {
            let directThreat = 0;
            let lethalAngle = false;

            for (let pLane = 0; pLane < 4; pLane++) {
              const pCard = currPBoard[pLane];
              if (!pCard) continue;

              const targets = pCard.sigils.includes('Omnistrike')
                ? (() => {
                    const occ = [0, 1, 2, 3].filter(l => currEBoard[l] !== null && !currEBoard[l]!.sigils.includes('Waterborne'));
                    return occ.length > 0 ? occ : [pLane];
                  })()
                : buildStrikeTargets(pLane, pCard.sigils);
              if (targets.includes(targetLane)) {
                const atk = getCardAttack(pCard, pLane, true, currPBoard, currEBoard);
                const isAirborne = pCard.sigils.includes('Airborne');
                const eCard = currEBoard[targetLane];
                const blocksAirborne = eCard && eCard.sigils.includes('Mighty Leap');

                if (!eCard || (isAirborne && !blocksAirborne)) {
                  directThreat += atk * 12;
                } else {
                  directThreat += atk * 4;
                }

                if (pCard.sigils.includes('Touch of Death')) directThreat += 15;
                if (pCard.sigils.includes('Double Strike')) directThreat += atk * 6;
              }
            }

            // Unopposed player line: push lethal scale damage
            if (!currPBoard[targetLane] && !currEBoard[targetLane]) {
              directThreat += 10;
              lethalAngle = true;
            }

            return { lane: targetLane, threat: directThreat, isLethalAngle: lethalAngle };
          });

          // Sort empty queue slots by calculated threat priority
          const sortedSlots = emptySlots.sort((a, b) => {
            const threatA = incomingThreatByLane[a]?.threat || 0;
            const threatB = incomingThreatByLane[b]?.threat || 0;
            return threatB - threatA;
          });

          let spawnedThisWave = 0;
          for (let i = 0; i < maxToSpawn; i++) {
            const targetSlot = sortedSlots[i];
            const pCard = currPBoard[targetSlot];
            const threatProfile = incomingThreatByLane[targetSlot];

            // 2. Tactical counter-pick based on lane situation
            let candidate: CardDef;

            if (threatProfile && threatProfile.threat >= 20 && pCard) {
              const defensivePool = ENEMY_MAIN_DECK_POOL.filter(c => 
                c.sigils.includes('Touch of Death') || 
                c.sigils.includes('Sharp Quills') || 
                c.sigils.includes('Mighty Leap') ||
                (c.health || 0) >= 4
              );
              const pick = defensivePool.length > 0 ? defensivePool : ENEMY_MAIN_DECK_POOL;
              candidate = cloneCard(pick[Math.floor(duelRngRef.current() * pick.length)], 0);
            } else if (threatProfile?.isLethalAngle) {
              const aggressivePool = ENEMY_MAIN_DECK_POOL.filter(c => 
                (c.attack || 0) >= 2 || 
                c.sigils.includes('Airborne') || 
                c.sigils.includes('Bifurcated Strike')
              );
              const pick = aggressivePool.length > 0 ? aggressivePool : ENEMY_MAIN_DECK_POOL;
              candidate = cloneCard(pick[Math.floor(duelRngRef.current() * pick.length)], 0);
            } else {
              candidate = cloneCard(getRandomEnemyCard(), 0);
            }

            // 3. Boss-specific augmentations
            if (bossState.type === 'Zealot' && bossPhase === 1 && candidate.name !== 'Stone Wall') {
              const bonusSigils = ['Airborne', 'Burrower', 'Double Strike', 'Bifurcated Strike', 'Mighty Leap', 'Touch of Death', 'Stinky', 'Sharp Quills'];
              const available = bonusSigils.filter(s => !candidate.sigils.includes(s));
              if (available.length > 0) {
                candidate.sigils = [...candidate.sigils, available[Math.floor(duelRngRef.current() * available.length)]];
              }
            } else if (bossState.type === 'The Begotten' || (bossState.type as any) === 'Goobert') {
              const stamped = applyBegottenStamp(candidate, duelRngRef.current);
              candidate.attack = stamped.attack;
              candidate.health = stamped.health;
              candidate.sigils = stamped.sigils;
              (candidate as any).isGoobertClone = true;
            }

            currEQueue[targetSlot] = candidate;
            spawnedThisWave++;
          }

          if (bossState.type === 'BoneLord' && bossPhase === 1) {
            setBossState(prev => ({
              ...prev,
              phase1CardsPlayed: prev.phase1CardsPlayed + spawnedThisWave,
            }));
          }

          if (bossState.type !== 'BoneLord' || bossPhase === 1) {
            setEnemyWavesLeft(w => Math.max(0, w - 1));
          }

          setEnemyQueue([...currEQueue]);
          await sleep(300);
          
        } else {
          // --- Scaled Turn Reinforcement Rules ---
          let maxAllowedTotalCards: number;
          let maxSpawnsThisTurn: number;
          let maxCardThreat: number;

          if (duelsCompleted === 0) {
            maxAllowedTotalCards = 2; // Strict 2-card cap across front + back combined
            maxSpawnsThisTurn = 1;    // Max 1 card queued per turn
            maxCardThreat = 2;        // Multi-strikers & lethal cards banned
          } else if (duelsCompleted === 1) {
            maxAllowedTotalCards = 3;
            maxSpawnsThisTurn = 1;
            maxCardThreat = 3;
          } else {
            maxAllowedTotalCards = 4;
            maxSpawnsThisTurn = duelRngRef.current() < 0.5 ? 1 : 2;
            maxCardThreat = 4;
          }

          const currentTotalEnemyCards = currEBoard.filter(c => c !== null).length + currEQueue.filter(c => c !== null).length;
          const remainingQuota = enemyMaxDuelCards - enemyCardsPlayedRef.current;

          if (currentTotalEnemyCards >= maxAllowedTotalCards) {
            addLog(`Opponent board is at capacity (${currentTotalEnemyCards}/${maxAllowedTotalCards} cards). No reinforcements queued.`);
          } else if (remainingQuota > 0) {
            const getThreat = (c: CardDef): number => {
              let strikeMultiplier = 1;
              if (c.sigils?.includes('Trifurcated Strike')) strikeMultiplier = 3;
              else if (c.sigils?.includes('Bifurcated Strike') || c.sigils?.includes('Double Strike')) strikeMultiplier = 2;

              const rawAtk = (c.attack || 0) * strikeMultiplier;
              const wallTax = (c.attack || 0) === 0 ? Math.max(1, Math.ceil((c.health || 1) / 2)) : 0;
              const touchOfDeathTax = c.sigils?.includes('Touch of Death') ? 2 : 0;

              return rawAtk + wallTax + touchOfDeathTax;
            };

            const slotsAvailable = maxAllowedTotalCards - currentTotalEnemyCards;
            const spawnCount = Math.min(emptySlots.length, maxSpawnsThisTurn, remainingQuota, slotsAvailable);
            let newlySpawned = 0;

            // 1. Avoid slots trapped behind permanent frontline obstacles (Felled Trees, Stone Walls)
            const viableSlots = emptySlots.filter(s => !currEBoard[s]?.unsacrificable);
            const poolToUse = viableSlots.length > 0 ? viableSlots : emptySlots;

            // 2. Shuffle candidates to eliminate the 0 -> 1 bias, then prioritize lanes facing player threats
            const targetSlots = seededShuffle(poolToUse, duelRngRef.current)
              .sort((a, b) => {
                const aFacesThreat = currPBoard[a] !== null ? 1 : 0;
                const bFacesThreat = currPBoard[b] !== null ? 1 : 0;
                return bFacesThreat - aFacesThreat; // Threat-facing lanes first; ties stay randomized
              });

            // Calculate true effective damage (including Fledgling evolutions and multi-strikes)
            const getEffectiveAtk = (c: CardDef | null): number => {
              if (!c) return 0;
              let atk = c.attack || 0;
              const sigs = (c.sigils || []).map((s: any) => typeof s === 'string' ? s : s?.name || '');
              if (sigs.includes('Fledgling') || c.name === 'Dire Wolf Pup') {
                if (c.name === 'Dire Wolf Pup' || c.evolvesInto === 'Dire Wolf') {
                  atk = 2;
                  if (!sigs.includes('Double Strike')) sigs.push('Double Strike');
                } else {
                  atk += 1;
                }
              }
              let mult = 1;
              if (sigs.includes('Trifurcated Strike')) mult = 3;
              else if (sigs.includes('Bifurcated Strike') || sigs.includes('Double Strike')) mult = 2;
              return atk * mult;
            };

            const encNum = typeof encounter !== 'undefined' ? encounter : 1;
            // Strict ceiling on total attack across field + queue to protect the 5-point scale
            const maxAllowedTotalFieldAtk = encNum <= 1 ? 3 : encNum <= 2 ? 4 : encNum <= 3 ? 5 : 7;
            const activeFrontlineAtk = currEBoard.reduce((acc, c) => acc + getEffectiveAtk(c), 0);
            let currentQueueAtk = currEQueue.reduce((acc, c) => acc + getEffectiveAtk(c), 0);
            let queuedZeroAtkCount = currEQueue.filter(c => c && (c.attack || 0) === 0).length;

            for (let i = 0; i < spawnCount; i++) {
              const targetSlot = targetSlots[i];
              const totalAtkNow = activeFrontlineAtk + currentQueueAtk;
              const remainingAtkBudget = Math.max(0, maxAllowedTotalFieldAtk - totalAtkNow);

              const validPool = ENEMY_MAIN_DECK_POOL.filter(c => {
                if (getThreat(c) > maxCardThreat) return false;
                const effAtk = getEffectiveAtk(c);
                // Hard-stop if card exceeds remaining stage attack budget
                if (effAtk > remainingAtkBudget) return false;
                // Disallow spamming 0-power cards when a wall/egg is already in queue
                if (effAtk === 0 && queuedZeroAtkCount >= 1) return false;
                // Never queue heavy single-card nukes into early encounters mid-turn
                if (encNum <= 2 && effAtk >= 4) return false;
                return true;
              });

              if (validPool.length === 0) break;

              // Prioritize combatants over 0-atk walls whenever damage budget remains
              const combatants = validPool.filter(c => getEffectiveAtk(c) > 0);
              let poolToUse = (remainingAtkBudget > 0 && combatants.length > 0) ? combatants : validPool;

              // If this encounter wields a poppet/totem, strongly favor cards matching its tribe
              if (bossTotem && duelRngRef.current() < 0.8) {
                const tribalPool = poolToUse.filter(
                  c => cardMatchesTribe(c, bossTotem.class)
                );
                const fallbackTribal = validPool.filter(
                  c => cardMatchesTribe(c, bossTotem.class)
                );
                if (tribalPool.length > 0) poolToUse = tribalPool;
                else if (fallbackTribal.length > 0) poolToUse = fallbackTribal;
              }

              const candidate = transformAmorphous(cloneCard(poolToUse[Math.floor(duelRngRef.current() * poolToUse.length)], 0), duelRngRef.current);
              if (
                bossTotem &&
                cardMatchesTribe(candidate, bossTotem.class) &&
                !candidate.sigils.includes(bossTotem.sigil)
              ) {
                candidate.sigils.push(bossTotem.sigil);
              }
              currEQueue[targetSlot] = candidate;
              currentQueueAtk += getEffectiveAtk(candidate);
              if (getEffectiveAtk(candidate) === 0) queuedZeroAtkCount++;
              newlySpawned++;
            }

            if (newlySpawned > 0) {
              enemyCardsPlayedRef.current += newlySpawned;
              setEnemyCardsPlayed(enemyCardsPlayedRef.current);
              setEnemyQueue([...currEQueue]);
              await sleep(300);
            }
          }
        }
      }
    }
    setPlayerBoard(currPBoard);
    setEnemyBoard(currEBoard);
    setEnemyQueue(currEQueue);
    if (flockBoneDrainRef.current && currBones > 0) {
      const lost = Math.min(2, currBones);
      currBones = Math.max(0, currBones - 2);
      addLog(`The Zealot's curse drains ${lost} Bone${lost === 1 ? '' : 's'} at turn's end.`);
    }
    setScale(currentScale);
    setBones(currBones);
    if (handAdditions.length > 0) {
      setHand(prev => [...prev, ...handAdditions]);
    }

    setTurnNumber(prev => prev + 1);
    setPhase('DRAW');
    addLog("Your turn begins. Draw from your Deck or Sacrifice Squirrels.");

    // Tutorial Sequence: Enemy Back Row Queue -> Turn 2 Draw Pile Callout
    if (isTutorialDuel && turnNumber === 1) {
      const enemyHasQueued = currEQueue.some(slot => slot !== null);
      if (enemyHasQueued && !tutorialQueueTriggered) {
        setTutorialQueueTriggered(true);
        setTutorialTurn2Triggered(true);
        setDialogueTotalSteps(2);
        setBossState(prev => ({
          ...prev,
          activeDialogue: "Enemy cards will move in for the kill on their turn.",
        }));
        setDialogueQueue(["Draw from only one deck each turn."]);
      } else if (!tutorialTurn2Triggered) {
        setTutorialTurn2Triggered(true);
        setDialogueTotalSteps(1);
        setBossState(prev => ({
          ...prev,
          activeDialogue: "Draw from only one deck each turn.",
        }));
        setDialogueQueue([]);
      }
    }
  };

  const getRandomEnemyCard = (): CardDef => {
    if (isBossMatch) {
      if (bossState.type === 'Zealot') {
        const reptilePool = MAIN_DECK_POOL.filter(
          c => c.class === 'Reptile' || c.name === 'Amalgam' || isCardNamed(c.name, 'Hodag')
        );
        const base = reptilePool[Math.floor(duelRngRef.current() * reptilePool.length)] || ALL_CARD_LOOKUP['Bullfrog'];
        const card = cloneCard(base, 0);

        if (bossPhase === 1 && card.name !== 'Stone Wall') {
          const extraSigilOptions = [
            'Airborne', 'Burrower', 'Double Strike', 'Bifurcated Strike',
            'Mighty Leap', 'Touch of Death', 'Stinky', 'Sharp Quills', 'Fledgling'
          ];
          const available = extraSigilOptions.filter(s => !card.sigils.includes(s));
          if (available.length > 0) {
            const extra = available[Math.floor(duelRngRef.current() * available.length)];
            card.sigils = [...card.sigils, extra];
          }
        }
        return card;
      }

      if (bossState.type === 'The Begotten' || (bossState.type as any) === 'Goobert') {
        const uniqueCardsMap = new Map<string, CardDef>();
        masterDeck.forEach(c => {
          if (!uniqueCardsMap.has(c.name) || duelRngRef.current() > 0.5) {
            uniqueCardsMap.set(c.name, c);
          }
        });

        const goobertCardCopies = Array.from(uniqueCardsMap.values()).map(c => {
          const clone = cloneCard(c, 0);
          clone.isGoobertClone = true;
          if (duelRngRef.current() > 0.5) {
            clone.attack = Math.max(0, clone.attack + (duelRngRef.current() > 0.5 ? 1 : -1));
          } else {
            clone.health = Math.max(1, clone.health + (duelRngRef.current() > 0.5 ? 1 : -1));
          }
          return clone;
        });

        const amoebaCard = ALL_CARD_LOOKUP['Amoeba'];
        const pool: CardDef[] = [
          ...Array(5).fill(null).map(() => transformAmorphous(cloneCard(amoebaCard, 0), duelRngRef.current)),
          ...goobertCardCopies.map(c => transformAmorphous(c, duelRngRef.current))
        ];

        return pool[Math.floor(duelRngRef.current() * pool.length)] || transformAmorphous(cloneCard(amoebaCard, 0), duelRngRef.current);
      }

      if (bossState.type === 'BoneLord') {
        const boneLordPoolNames = [
          'Skeleton',
          'Geist',
          'Demon Elk',
          'Skeleton Canine',
          'Exoskeleton',
          'Tortoise Shell',
          'Anubis',
          'Reaper',
          'Demon Elk',
        ];
        const chosenName = boneLordPoolNames[Math.floor(duelRngRef.current() * boneLordPoolNames.length)];
        const base = ALL_CARD_LOOKUP[chosenName] || ALL_CARD_LOOKUP['Skeleton'];
        return cloneCard(base, 0);
      }
    }

    let pool = ENEMY_MAIN_DECK_POOL;
    if (bossTotem && duelRngRef.current() < 0.75) {
      const tribalPool = ENEMY_MAIN_DECK_POOL.filter(
        c => cardMatchesTribe(c, bossTotem.class)
      );
      if (tribalPool.length > 0) pool = tribalPool;
    }
    const card = cloneCard(pool[Math.floor(duelRngRef.current() * pool.length)], 0);
    if (bossTotem && cardMatchesTribe(card, bossTotem.class)) {
      if (!card.sigils.includes(bossTotem.sigil)) {
        card.sigils.push(bossTotem.sigil);
      }
    }
    return card;
  };

  const handleContinueRitual = () => {
    setBossState({
      type: null,
      phase: 1,
      phase1CardsPlayed: 0,
      skipNextPlayerTurn: false,
      activeDialogue: null,
      bgHex: '#18181b',
      bgTransitionDuration: 0,
      isRitualComplete: false,
      ritualEndedVoluntarily: false,
    });
    setDuelsCompleted(0);
    setStage(1);
    setLevel(1);
    setScreen('DUEL');
    startNextDuel(false);
  };

  const handleEndRitual = () => {
    if (audioEnabled && ChiptuneAudio.currentTrack !== 'victory') {
      ChiptuneAudio.playVictory?.(1.4);
    }
    try {
      localStorage.removeItem(RUN_SAVE_KEY);
    } catch (_) {}
    setBossState(prev => ({
      ...prev,
      isRitualComplete: false,
      ritualEndedVoluntarily: true,
      ritualSurrendered: false,
    }));
    setScreen('GAME_OVER');
  };

  const TUTORIAL_WIN_TIPS = [
    "Win too fast, too often, and the dark will notice.",
    "Bones left by the fallen are yours to spend. Do not waste them.",
    "The road between duels holds more than fights: campfires, altars, stranger things.",
    "Creatures that survive a duel carry their scars and blessings into the next.",
    "A boss waits at the end of every stage. Arrive with your best.",
  ];
  const TUTORIAL_LOSS_TIPS = [
    "Squirrels are free only for a while. Draw too many and the price is blood.",
    "Sacrifice is a tool, not a toll. Do not bleed your board dry for one big creature.",
    "Open lanes are open to them as well. Guard yours, or lose the runnel.",
    "Watch their back row. What is queued will move in on their turn.",
    "Here, a loss costs you nothing. Out there, it ends the run.",
  ];
  const pickTutorialTip = (pool: string[]) => pool[Math.floor(Math.random() * pool.length)];

  const endTutorialDuel = () => {
    setTutorialOutro(null);
    setBossState(prev => ({ ...prev, activeDialogue: null }));
    setDialogueQueue([]);
    setIsTutorialGlitching(true);
    try {
      localStorage.setItem('sacrificial_scales_tutorial_done', 'true');
    } catch (_) {}
    setHasCompletedTutorial(true);
    setTimeout(() => {
      setIsTutorialDuel(false);
      setPlayerBoard([null, null, null, null]);
      setEnemyBoard([null, null, null, null]);
      setEnemyQueue([null, null, null, null]);
      setHand([]);
      setScreen('SPLASH');
    }, 550);
    setTimeout(() => {
      setIsTutorialGlitching(false);
    }, 1300);
  };

  const handleWinMatch = () => {
    if (isTutorialDuel) {
      setEnemyBoard(prev => prev.map(c => (c ? { ...c, isDying: true } : null)));
      setEnemyQueue(prev => prev.map(c => (c ? { ...c, isDying: true } : null)));
      setTimeout(() => {
        setEnemyBoard([null, null, null, null]);
        setEnemyQueue([null, null, null, null]);
        setTutorialOutro({ won: true, tip: pickTutorialTip(TUTORIAL_WIN_TIPS) });
      }, 450);
      return;
    }
    if (isTutorialDuel) {
      setIsTutorialGlitching(true);
      try {
        localStorage.setItem('sacrificial_scales_tutorial_done', 'true');
      } catch (_) {}
      setHasCompletedTutorial(true);

      // Cut to title screen mid-tear
      setTimeout(() => {
        setIsTutorialDuel(false);
        setPlayerBoard([null, null, null, null]);
        setEnemyBoard([null, null, null, null]);
        setEnemyQueue([null, null, null, null]);
        setHand([]);
        setScreen('SPLASH');
      }, 550);

      // Settle distortion after landing on title screen
      setTimeout(() => {
        setIsTutorialGlitching(false);
      }, 1300);
      return;
    }

    setBossState(prev => ({
      ...prev,
      bgHex: '#0b0f19',
      bgTransitionDuration: 1.5,
    }));

    preDuelMapRef.current = null;
    const nextDuels = duelsCompleted + 1;
    setDuelsCompleted(nextDuels);

    // Resolve multi-battle evolutions for the Red series
    setMasterDeck(prev => prev.map(card => {
      if (!card.wasPlayedThisDuel) return card;

      const battles = ((card as any).battlesPlayed || 0) + 1;
      const RED_EVOLUTION_CHAIN: Record<string, string> = {
        "Red Stray": "Red Hound",
        "Red Hound": "Red Behemoth",
        "Red Behemoth": "Red Colossus"
      };

      const nextForm = RED_EVOLUTION_CHAIN[card.name];
      const requiredBattles = card.name === "Red Stray" ? 2 : 3;
      if (battles >= requiredBattles && nextForm) {
        const template = ALL_CARD_LOOKUP[nextForm] || MAIN_DECK_POOL.find(p => p.name === nextForm);
        if (template) {
          const evolved = cloneCard(template);
          evolved.id = card.id;

          // Preserve campfire stat buffs
          const prevTemplate = ALL_CARD_LOOKUP[card.name] || MAIN_DECK_POOL.find(p => p.name === card.name);
          const bonusAtk = Math.max(0, (card.attack || 0) - (prevTemplate?.attack || 0));
          const bonusHp = Math.max(0, (card.health || 0) - (prevTemplate?.health || 0));
          evolved.attack = (evolved.attack || 0) + bonusAtk;
          evolved.health = (evolved.health || 0) + bonusHp;

          // Preserve transferred sigils (e.g. from Altar sacrifice)
          const prevBaseSigils = prevTemplate?.sigils || [];
          const transferredSigils = (card.sigils || []).filter((s: any) => !prevBaseSigils.includes(s));
          evolved.sigils = Array.from(new Set([...(template.sigils || []), ...transferredSigils]));

          evolved.wasPlayedThisDuel = false;
          (evolved as any).battlesPlayed = 0;
          addLog(`The carnage transformed your ${getCardDisplayName(card.name)} into ${getCardDisplayName(nextForm)}!`);
          return evolved;
        }
      }

      return {
        ...card,
        wasPlayedThisDuel: false,
        battlesPlayed: battles
      };
    }));
    const newStage = Math.floor(nextDuels / 2) + 1;
    const newLevel = (nextDuels % 2) + 1;

    // Stages strictly increment by +1 ONLY after a boss is felled
    const wasForcedDevBoss = isForcedDevBossRef.current;
    isForcedDevBossRef.current = false;

    if (isBossMatch) {
      if (!wasForcedDevBoss) {
        setArchive(prev => recordBossVictory(prev, bossState.type));
        setStage(prev => prev + 1);
        setLevel(1);
      }
    } else {
      // Within a stage, level/depth advances with each regular encounter
      setLevel(prev => prev + 1);
    }

    // Run trackers update (skip Dev Sandbox forced bosses so Endless thresholds never trigger accidentally)
    if (!wasForcedDevBoss) {
      setRunStats(prev => ({
        ...prev,
        clearedStages: prev.clearedStages + 1,
        bossesDefeated: isBossMatch ? prev.bossesDefeated + 1 : prev.bossesDefeated,
        finalBossesDefeated: (isBossMatch && bossState.type === 'BoneLord') ? prev.finalBossesDefeated + 1 : prev.finalBossesDefeated,
        grizzlyWallsSurvived: grizzlyWallActiveInDuel ? prev.grizzlyWallsSurvived + 1 : prev.grizzlyWallsSurvived,
      }));
    }

    // Anti-OTK resolution and streak tracking
    if (grizzlyWallActiveInDuel) {
      setConsecutiveOneTurnWins(0);
      setOtkCooldown(2);
      setPermanentScaleDebuff(prev => Math.min(4, prev + 1));
      setGrizzlyWallActiveInDuel(false);
      addLog("Surviving the Grizzly Wall granted a reprieve. Anti-OTK paused for 2 duels. Runnel penalty increased.");
    } else if (otkCooldown > 0) {
      setOtkCooldown(prev => prev - 1);
      setConsecutiveOneTurnWins(0);
    } else if (turnNumber === 1) {
      setConsecutiveOneTurnWins(prev => prev + 1);
    } else {
      setConsecutiveOneTurnWins(0);
    }

    // Final Boss Victory triggers the Ritual Completion Screen (skipped in Dev Sandbox)
    if (isBossMatch && bossState.type === 'BoneLord' && !wasForcedDevBoss) {
      setBossState(prev => ({ ...prev, isRitualComplete: true }));
      return;
    }

    let winMessage = "Your Creatures struck true, thy Foe lays in ruin.";
    if (isBossMatch) {
      if (bossState.type === 'Zealot') {
        winMessage = "The Zealot suddenly retreats with a shriek. A savage scampering back to his Steeple to screech Gospel.";
      } else if (bossState.type === 'The Begotten' || (bossState.type as any) === 'Goobert') {
        winMessage = "The Begotten wriggles and writhes in the dirt, crying a woeful wail as he wallows.";
      } else if (bossState.type === 'The Weaver' || (bossState.type as any) === 'Woodcarver') {
        winMessage = "The Weaver gravely grasped her poppet, violently rending it usunder before vanishing.";
        setHasDefeatedWeaver(true);
      }
    }

    const felledAlert = {
      title: "Enemy Felled",
      message: winMessage,
      isWin: true,
      btnText: "Press Forward",
      onAction: () => {
        setModalAlert(null);
        if (isBossMatch && !wasForcedDevBoss) {
          setActMap(prev => {
            const updated = prev ? { ...prev, completedBoss: true } : prev;
            actMapRef.current = updated;
            return updated;
          });
          initCardChoice(true);
        } else {
          if (wasForcedDevBoss) {
            addLog("[DEV] Sandbox boss cleared — Act map & Ledger preserved.");
          }
          returnToMap();
        }
      }
    };
    setEnemyBoard(prev => prev.map(c => (c ? { ...c, isDying: true } : null)));
    setEnemyQueue(prev => prev.map(c => (c ? { ...c, isDying: true } : null)));
    setTimeout(() => {
      setEnemyBoard([null, null, null, null]);
      setEnemyQueue([null, null, null, null]);
      setBattleWonIsBoss(isBossMatch);
      setBattleWonAction(() => () => {
        setBattleWonAction(null);
    setBattleWonIsBoss(false);
    setZealotParalyzedBanner(false);
        setBattleWonIsBoss(false);
        felledAlert.onAction();
      });
    }, 450);
  };

  const handleLossMatch = () => {
    if (isTutorialDuel) {
      setTutorialOutro({ won: false, tip: pickTutorialTip(TUTORIAL_LOSS_TIPS) });
      return;
    }
    isForcedDevBossRef.current = false;
    clearRunSave();
    setModalAlert(null);
    setBossState(prev => ({
      ...prev,
      isRitualComplete: false,
      ritualEndedVoluntarily: false,
      ritualSurrendered: false,
    }));
    setScreen('GAME_OVER');
  };

  const handleContinueRun = () => {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) {
        setShowContinueModal(false);
        setScreen('DECK_SELECT');
        return;
      }

      const data: RunSaveData = JSON.parse(raw);
      const restoredDuels = data.duelsCompleted ?? 0;
      const restoredStage = data.stage ?? 1;
      setIsCampfireSafe(Boolean(data.isCampfireSafe));
      setFlockUsedOptions((data.flockUsedOptions as any) || []);
      setFlockDisappearingRelics(Boolean(data.flockDisappearingRelics));
      flockDisappearingRelicsRef.current = Boolean(data.flockDisappearingRelics);
      setFlockBoneDrain(Boolean(data.flockBoneDrain));
      flockBoneDrainRef.current = Boolean(data.flockBoneDrain);
      setFlockScaleDebtBattles(data.flockScaleDebtBattles ?? 0);
      flockScaleDebtBattlesRef.current = data.flockScaleDebtBattles ?? 0;
      setFlockExtraSquirrel(Boolean(data.flockExtraSquirrel));
      flockExtraSquirrelRef.current = Boolean(data.flockExtraSquirrel);
      setFlockNoSquirrelTurns(Boolean(data.flockNoSquirrelTurns));
      flockNoSquirrelTurnsRef.current = Boolean(data.flockNoSquirrelTurns);
      setFlockStartingScaleBonus(Boolean(data.flockStartingScaleBonus));
      flockStartingScaleBonusRef.current = Boolean(data.flockStartingScaleBonus);
      setFlockHandPenalty(Boolean(data.flockHandPenalty));
      flockHandPenaltyRef.current = Boolean(data.flockHandPenalty);
      setFlockSquirrelHealthBonus(data.flockSquirrelHealthBonus ?? 0);
      flockSquirrelHealthBonusRef.current = data.flockSquirrelHealthBonus ?? 0;
      setFlockExtraOpeningCard(Boolean(data.flockExtraOpeningCard));
      flockExtraOpeningCardRef.current = Boolean(data.flockExtraOpeningCard);
      setFlockStartingScalePenalty(Boolean(data.flockStartingScalePenalty));
      flockStartingScalePenaltyRef.current = Boolean(data.flockStartingScalePenalty);
      setFlockWorthySquirrels(Boolean(data.flockWorthySquirrels));
      flockWorthySquirrelsRef.current = Boolean(data.flockWorthySquirrels);
      setFlockNoStartingSquirrel(Boolean(data.flockNoStartingSquirrel));
      flockNoStartingSquirrelRef.current = Boolean(data.flockNoStartingSquirrel);
      const inferredBossesDefeated = data.runStats?.bossesDefeated ?? Math.max(0, restoredStage - 1);

      setMasterDeck(data.masterDeck);
      if (typeof masterDeckRef !== 'undefined' && masterDeckRef?.current) {
        masterDeckRef.current = data.masterDeck;
      }
      setItems(data.items);
      setTotalOverkillDamage(data.totalOverkillDamage ?? 0);
      setHighestOverkill(data.highestOverkill ?? 0);
      const restoredJarTier = Math.min(3, Math.max(1, Math.round(data.jarTier ?? 1))) as 1 | 2 | 3;
      pendingJarTierRef.current = restoredJarTier;
      setJarTier(restoredJarTier);
      setStage(restoredStage);
      setLevel(data.level ?? 1);
      setDuelsCompleted(restoredDuels);
      setTotemPieces(data.totemPieces ?? []);
      setActiveTotem(data.activeTotem ?? { head: null, body: null });
      if (data.currentStageName) {
        setCurrentStageName(data.currentStageName);
      }
      const restoredBones = data.startingBones ?? 0;
      setStartingBones(restoredBones);
      if (typeof startingBonesRef !== 'undefined') {
        startingBonesRef.current = restoredBones;
      }
      if (data.ouroborosBuffs !== undefined) {
        setOuroborosBuffs(data.ouroborosBuffs);
      }
      if (data.catSacrifices !== undefined) {
        setCatSacrifices(data.catSacrifices);
      }
      const restoredStats: RunStats = {
        bossesDefeated: data.runStats?.bossesDefeated ?? inferredBossesDefeated,
        scaleDamageDealt: data.runStats?.scaleDamageDealt ?? 0,
        scaleDamageTaken: data.runStats?.scaleDamageTaken ?? 0,
        cardsSacrificed: data.runStats?.cardsSacrificed ?? 0,
        enemyCardsDestroyed: data.runStats?.enemyCardsDestroyed ?? 0,
        grizzlyWallsSurvived: data.runStats?.grizzlyWallsSurvived ?? 0,
        clearedStages: data.runStats?.clearedStages ?? restoredDuels,
        finalBossesDefeated: data.runStats?.finalBossesDefeated ?? 0,
      };
      setRunStats(restoredStats);
      runStatsRef.current = restoredStats;
      if (data.standardBossOrder) {
        (window as any).__standardBossOrder = data.standardBossOrder;
      }
      if (data.hasDefeatedWeaver !== undefined) {
        setHasDefeatedWeaver(Boolean(data.hasDefeatedWeaver));
      }
      if (data.permanentScaleDebuff !== undefined) {
        setPermanentScaleDebuff(data.permanentScaleDebuff);
      }
      if (data.consecutiveOneTurnWins !== undefined) {
        setConsecutiveOneTurnWins(data.consecutiveOneTurnWins);
      }
      if (data.otkCooldown !== undefined) {
        setOtkCooldown(data.otkCooldown);
      }

      const restoredSeed = data.runSeed || data.actMap?.seed || '';
      const restoredVows: VowId[] = Array.isArray(data.activeVows) ? data.activeVows : [];
      setRunSeed(restoredSeed);
      runSeedRef.current = restoredSeed;
      setActiveVows(restoredVows);
      activeVowsRef.current = restoredVows;

      const restoredAct = Math.max(1, Math.min(4, data.stage ?? 1));
      const restoredMapOpts = {
        seed: restoredSeed || undefined,
        allEliteRow2: restoredVows.includes('all_elite_row2'),
        forcedHand: restoredVows.includes('forced_hand'),
      };
      const rawRestoredMap =
        data.actMap ||
        generateActMap(restoredAct, getBossForAct(restoredAct, restoredSeed), data.masterDeck?.length, restoredMapOpts);
      preDuelMapRef.current = null;
      const restoredMap = rawRestoredMap.completedBoss
        ? generateActMap(
            Math.min(4, rawRestoredMap.act + 1),
            getBossForAct(Math.min(4, rawRestoredMap.act + 1), restoredMapOpts.seed),
            data.masterDeck?.length || 5,
            restoredMapOpts
          )
        : recoverStrandedMap(rawRestoredMap, data.masterDeck?.length || 5, restoredMapOpts);
      setActMap(restoredMap);
      actMapRef.current = restoredMap;
      setCurrentStageName(restoredMap.actTitle);

      setShowContinueModal(false);
      triggerSfx('play');
      addLog("Expedition restored from the occult seal.");
      setScreen('EVENT_CROSSROADS');
    } catch (err) {
      console.error("Failed to load save file:", err);
      clearRunSave();
      setShowContinueModal(false);
      setScreen('DECK_SELECT');
    }
  };

  // --- Duel Initialization ---
  const startNextDuel = async (
    forcedBoss?: boolean | 'Zealot' | 'The Begotten' | 'BoneLord' | 'The Weaver' | 'Goobert' | 'Woodcarver',
    deckOverride?: CardDef[],
    totemOverride?: Totem | null,
    progressOverride?: { duelsCompleted?: number; bossesDefeated?: number; forceEnemyTotem?: boolean; isDevSandboxBoss?: boolean }
  ) => {
    // When advancing directly from an active duel, close curtains before swapping the board
    isForcedDevBossRef.current = Boolean(progressOverride?.isDevSandboxBoss);
    if (prevScreenRef.current === 'DUEL') {
      triggerBattleWipe();
      await new Promise(res => setTimeout(res, 320));
    }

    const effectiveDuelsCompleted = progressOverride?.duelsCompleted ?? duelsCompleted;
    const effectiveBossesDefeated = progressOverride?.bossesDefeated ?? runStats.bossesDefeated;
    const activeSeed = runSeedRef.current || runSeed || 'UNSEEDED';
    const duelRng = createSeededRng(`${activeSeed}:duel:${effectiveDuelsCompleted}:${stage}:${level}:${forcedBoss || 'std'}`);
    duelRngRef.current = duelRng;

    const vowScaleDebt = activeVowsRef.current.includes('heavier_scale_debt') ? 1 : 0;
    const flockDebtThisDuel = flockScaleDebtBattlesRef.current > 0 ? 2 : 0;
    if (flockDebtThisDuel > 0) {
      const nextDebtBattles = Math.max(0, flockScaleDebtBattlesRef.current - 1);
      flockScaleDebtBattlesRef.current = nextDebtBattles;
      setFlockScaleDebtBattles(nextDebtBattles);
      addLog(
        `The Zealot's debt drags the Blood Gauge down by -2 (${nextDebtBattles} battle${nextDebtBattles === 1 ? '' : 's'} remaining).`
      );
    }
    const flockBonusThisDuel = (flockStartingScaleBonusRef.current ? 2 : 0) - (flockStartingScalePenaltyRef.current ? 2 : 0);
    setScale(-permanentScaleDebuff - vowScaleDebt - flockDebtThisDuel + flockBonusThisDuel);
    setFlockSquirrelLockDraws(flockNoSquirrelTurnsRef.current ? 2 : 0);
    setBattleWonAction(null);
    // Jar upgrades apply between battles only, never mid-fight
    setJarTier(pendingJarTierRef.current);

    // Duel-specific item state resets
    setCrucifixUsedThisDuel(false);
    setIsAcornActive(false);
    setItemTargetMode(null);
    setItemTargetSourceSlot(null);
    setDieModal(null);

    setPhase('PLAY');

    // Roll the new stage name ONLY when the first battle of a new stage begins (after Duels 6, 14, and 24)
    const isNewStageFirstDuel = (effectiveDuelsCompleted === 6 || effectiveDuelsCompleted === 14 || effectiveDuelsCompleted === 24);
    if (isNewStageFirstDuel && !forcedBoss) {
      setCurrentStageName(getRandomStageName());
    }
    setBlood(0);
    setBones(startingBonesRef.current !== undefined ? startingBonesRef.current : startingBones);
    setHand([]);
    setSelectedHandIndex(null);
    setSacrificedUnkillableCardIds([]);
    setPlayerBoard([null, null, null, null]);
    setEnemyBoard([null, null, null, null]);
    setEnemyQueue([null, null, null, null]);
    setMorselStats({ attack: 0, health: 0 });
    setBackupState(null);
    setBossTotem(null);

    // Double check and verify player decklist for any changes from the most recent event
    let activeDeck = deckOverride || (masterDeckRef.current && masterDeckRef.current.length > 0 ? masterDeckRef.current : masterDeck);
    if (activeDeck.length === 0) {
      activeDeck = [
        cloneCard(ALL_CARD_LOOKUP["Stoat"]),
        cloneCard(ALL_CARD_LOOKUP["Bullfrog"]),
        cloneCard(ALL_CARD_LOOKUP["Wolf"]),
        cloneCard(ALL_CARD_LOOKUP["Cat"]),
        cloneCard(TOKEN_PELT),
        cloneCard(TOKEN_PELT),
      ];
    }
    setMasterDeck(activeDeck);
    masterDeckRef.current = activeDeck;

    const currentTotem = totemOverride !== undefined ? totemOverride : activeTotem;

    const shuffledDeck = seededShuffle(
      activeDeck.map(c => {
        const cloned = currentTotem ? applyPlayerTotem(cloneCard(c, ouroborosBuffs), currentTotem) : cloneCard(c, ouroborosBuffs);
        (cloned as any).masterId = (c as any).masterId || c.id;
        return cloned;
      }),
      duelRng
    );

    setDeck(shuffledDeck);

    // Consecutive-battle curtain wipe already triggered prior to board reset

    // Full 36-duel campaign cadence: Bosses at 6, 14, 24, and 36
    const duelNum = (effectiveDuelsCompleted % 36) + 1;
    const isBoss = typeof forcedBoss === 'string' ? true : (forcedBoss !== undefined ? forcedBoss : (duelNum === 6 || duelNum === 14 || duelNum === 24 || duelNum === 36));
    setIsBossMatch(isBoss);
    setBossPhase(1);
    setBossTotem(null);
    let activeEncounterTotem: { class: Tribe; sigil: string } | null = null;
    if (!isBoss) {
      setBossState({
        type: null,
        phase: 1,
        phase1CardsPlayed: 0,
        skipNextPlayerTurn: false,
        activeDialogue: null,
        bgHex: '#18181b',
        bgTransitionDuration: 0,
        isRitualComplete: false,
        ritualEndedVoluntarily: false,
        ritualSurrendered: false,
      });

      // 35% chance for a standard encounter to field a random totem once The Weaver has been defeated
      if (progressOverride?.forceEnemyTotem || activeVowsRef.current.includes('all_elite_row2') || (hasDefeatedWeaver && duelRng() < 0.35)) {
        const tribes: Tribe[] = ["Canine", "Avian", "Reptile", "Insect", "Hooved", "Vermin"];
        const randomTotemSigils: string[] = [
          'Airborne',
          'Burrower',
          'Fledgling',
          'Hefty',
          'Sharp Quills',
          'Waterborne',
          'Mighty Leap',
          'Sprinter',
          'Stinky',
          'Bone King',
        ];
        const chosenTribe = tribes[Math.floor(duelRng() * tribes.length)];
        const chosenSigil = randomTotemSigils[Math.floor(duelRng() * randomTotemSigils.length)];
        activeEncounterTotem = { class: chosenTribe, sigil: chosenSigil };
      }
      setBossTotem(activeEncounterTotem);
    }

    let bossType: 'Zealot' | 'The Begotten' | 'BoneLord' | 'The Weaver' | null = null;
    if (typeof forcedBoss === 'string') {
      bossType = forcedBoss === 'Goobert'
        ? 'The Begotten'
        : (forcedBoss === 'Woodcarver' || forcedBoss === 'The Weaver')
          ? 'The Weaver'
          : forcedBoss as any;
    } else if (isBoss) {
      // Boss #4 (Duel 36 or 3 standard bosses defeated in current cycle) is locked to The Bone Lord
      const standardBossesInCycle = effectiveBossesDefeated % 4;
      if (duelNum === 36 || standardBossesInCycle === 3) {
        bossType = 'BoneLord';
      } else {
        // Bosses 1, 2, and 3 (Duels 6, 14, 24): Shuffle the standard trio so each appears exactly once
        if (!(window as any).__standardBossOrder || duelNum === 6 || standardBossesInCycle === 0) {
          const pool: ('Zealot' | 'The Begotten' | 'The Weaver')[] = ['Zealot', 'The Begotten', 'The Weaver'];
          const bossOrderRng = createSeededRng(`${activeSeed}:bossOrder:${Math.floor(effectiveDuelsCompleted / 36)}`);
          (window as any).__standardBossOrder = seededShuffle(pool, bossOrderRng);
        }

        const order: ('Zealot' | 'The Begotten' | 'The Weaver')[] = (window as any).__standardBossOrder;
        const bossIdx = duelNum === 6 ? 0 : duelNum === 14 ? 1 : 2;
        bossType = order[bossIdx] || order[0];
      }
    }

    const initBoard: (CardDef | null)[] = [null, null, null, null];
    const initQueue: (CardDef | null)[] = [null, null, null, null];

    if (isBoss && bossType) {
      if (typeof ChiptuneAudio !== 'undefined') {
        if (bossType === 'BoneLord') {
          ChiptuneAudio.playFinalBoss?.(2.0);
        } else if (bossType === 'Zealot') {
          ChiptuneAudio.playTheZealot?.(1.5);
        } else if (bossType === 'The Begotten') {
          ChiptuneAudio.playTheBegotten?.(1.8);
        } else if (bossType === 'The Weaver') {
          ChiptuneAudio.playTheWeaver?.(1.5);
        } else {
          ChiptuneAudio.playBattle?.(1.4);
        }
      }


      if (bossType === 'Zealot') {
        const playerStoneCol = Math.floor(duelRngRef.current() * 4);
        for (let i = 0; i < 4; i++) {
          if (i !== playerStoneCol) {
            initBoard[i] = cloneCard(ALL_CARD_LOOKUP['Stone Wall'], 0);
          }
        }

        setPlayerBoard(prev => {
          const next = [...prev];
          next[playerStoneCol] = cloneCard(ALL_CARD_LOOKUP['Stone Wall'], 0);
          return next;
        });

        const bossAlpha = cloneCard(ALL_CARD_LOOKUP['Alpha'], 0);
        bossAlpha.sigils = ['Leader', 'Fledgling'];
        initQueue[playerStoneCol] = bossAlpha;

        setBossTotem(null);
        setBossState({
          type: 'Zealot',
          phase: 1,
          phase1CardsPlayed: 0,
          skipNextPlayerTurn: false,
          activeDialogue: null,
          bgHex: '#251c19',
          bgTransitionDuration: 3,
          isRitualComplete: false,
          ritualEndedVoluntarily: false,
        });

        triggerBossIntroBanner('Zealot');
        addLog('=== BOSS BATTLE: The Zealot awakens in the cave! ===');
      } else if (bossType === 'The Begotten') {
        // Lane 0: Shifting Living Slime
        const primeAmoeba = transformAmorphous(cloneCard(ALL_CARD_LOOKUP['Amoeba'], 0), duelRng);
        primeAmoeba.attack = 1;
        primeAmoeba.health = 3;
        (primeAmoeba as any).isGoobertClone = true;
        initBoard[0] = primeAmoeba;

        // Lanes 1 & 2: Stamped caricatures mockingly pulled from player's deck (same Press odds as player Stamp)
        const playerPool = masterDeck.filter(c => !c.unsacrificable && !c.isSacrifice && !(c as any).isTerrain);
        const sourceDeck = playerPool.length > 0 ? playerPool : MAIN_DECK_POOL;

        [1, 2].forEach(col => {
          const raw = sourceDeck[Math.floor(duelRng() * sourceDeck.length)];
          const paintedMockery = applyBegottenStamp(raw, duelRng);
          paintedMockery.id = `goobert-p1-${col}-${Date.now()}`;
          initBoard[col] = paintedMockery;
        });

        setBossTotem(null);
        setBossState({
          type: 'The Begotten',
          phase: 1,
          phase1CardsPlayed: 0,
          skipNextPlayerTurn: false,
          activeDialogue: null,
          bgHex: '#082613',
          bgTransitionDuration: 2.5,
          isRitualComplete: false,
          ritualEndedVoluntarily: false,
        });

        triggerBossIntroBanner('The Begotten');
        addLog('=== BOSS BATTLE: The Begotten prepares its canvas with living caricatures! ===');
      } else if (bossType === 'BoneLord') {
        initBoard[0] = cloneCard(ALL_CARD_LOOKUP['Geist'], 0);
        const validPairs = [
          ['Skeleton Canine', 'Skeleton Canine'],
          ['Demon Elk', 'Skeleton'],
          ['Anubis', 'Demon Elk'],
          ['Skeleton Canine', 'Skeleton'],
        ];
        const pair = validPairs[Math.floor(duelRng() * validPairs.length)];
        initBoard[1] = cloneCard(ALL_CARD_LOOKUP[pair[0]], 0);
        initBoard[2] = cloneCard(ALL_CARD_LOOKUP[pair[1]], 0);

        setBossTotem(null);
        setBossState({
          type: 'BoneLord',
          phase: 1,
          phase1CardsPlayed: 3,
          skipNextPlayerTurn: false,
          activeDialogue: null,
          bgHex: '#300207',
          bgTransitionDuration: 3,
          isRitualComplete: false,
          ritualEndedVoluntarily: false,
        });

        if (typeof ChiptuneAudio !== 'undefined' && ChiptuneAudio.playFinalBoss) {
          ChiptuneAudio.playFinalBoss(1.8);
        }

        triggerBossIntroBanner('BoneLord');
        addLog('=== BOSS BATTLE: The Bone Lord rises! ===');
      } else if (bossType === 'The Weaver') {
        const tribes: Tribe[] = ["Canine", "Avian", "Reptile", "Insect", "Hooved", "Vermin"];
        const shuffledTribes = seededShuffle(tribes, duelRng);
        const bossTribe = shuffledTribes[0];
        setWoodcarverClasses([bossTribe, shuffledTribes[1]]);

        const phase1SafeSigils = WOODCARVER_BOSS_TOTEM_SIGILS.filter(
          s => !['Trifurcated Strike', 'Bifurcated Strike', 'Double Strike', 'Touch of Death'].includes(s)
        );
        const chosenSigil = phase1SafeSigils.length > 0
          ? phase1SafeSigils[Math.floor(duelRng() * phase1SafeSigils.length)]
          : WOODCARVER_BOSS_TOTEM_SIGILS[0];

        setBossTotem({ class: bossTribe, sigil: chosenSigil });
        triggerBossIntroBanner('The Weaver');
        setBossState({
          type: 'The Weaver',
          phase: 1,
          phase1CardsPlayed: 0,
          skipNextPlayerTurn: false,
          activeDialogue: null,
          bgHex: '#24080e',
          bgTransitionDuration: 2,
          isRitualComplete: false,
          ritualEndedVoluntarily: false,
        });

        const tribePool = ENEMY_MAIN_DECK_POOL.filter(c => cardMatchesTribe(c, bossTribe));
        const validPool = tribePool.length > 0 ? tribePool : ENEMY_MAIN_DECK_POOL;
        const lowTierPool = validPool.filter(c => (c.attack || 0) <= 1);
        const frontPool = lowTierPool.length > 0 ? lowTierPool : validPool;

        const makeFrontlineBeast = () => {
          const beast = cloneCard(frontPool[Math.floor(duelRng() * frontPool.length)], 0);
          if (!beast.sigils.includes(chosenSigil)) {
            beast.sigils.push(chosenSigil);
          }
          return beast;
        };

        initBoard[1] = makeFrontlineBeast();
        initBoard[2] = makeFrontlineBeast();
        initQueue[duelRng() < 0.5 ? 0 : 3] = makeFrontlineBeast();
        addLog(`=== BOSS BATTLE: The Weaver appears wielding [${bossTribe}] + [${chosenSigil}]! ===`);
      }

      if (activeVowsRef.current.includes('all_elite_row2') && bossType !== 'The Weaver') {
        const vowTribes: Tribe[] = ['Canine', 'Avian', 'Reptile', 'Insect', 'Hooved', 'Vermin'];
        const vowSigils = ['Airborne', 'Burrower', 'Fledgling', 'Hefty', 'Sharp Quills', 'Mighty Leap', 'Sprinter', 'Stinky'];
        const vTribe = vowTribes[Math.floor(duelRng() * vowTribes.length)];
        const vSigil = vowSigils[Math.floor(duelRng() * vowSigils.length)];
        setBossTotem({ class: vTribe, sigil: vSigil });
        addLog(`[BLOODIED VANGUARD] ${bossType} wields a cursed [${vTribe} + ${vSigil}] Effigy!`);
      }
      setEnemyWavesLeft(2);
      triggerSfx('bell');
    } else {
      if (typeof ChiptuneAudio !== 'undefined' && ChiptuneAudio.playBattle) {
        ChiptuneAudio.playBattle(1.5);
      }

      // --- Tiered Encounter Scaling (Increases once per stage, halfway through each) ---
      // Tier 1: Stage 1, Battles 1-4 (Basic encounters)
      // Tier 2: Stage 1 Battle 5 (Pre-Boss 1) & Stage 2 first half (Battles 1-2)
      // Tier 3: Stage 2 second half (Battles 3+) & Stage 3 first half (Battles 1-2)
      // Tier 4: Stage 3 second half (Battles 3+)
      // Tier 5: Stage 4 first half (Battles 1-2, directly after Boss 3)
      // Tier 6: Stage 4 second half (Battles 3+, Final Difficulty) & post-boss endless runs
      const getEnemyDifficultyTier = (): number => {
        // Runs continued past final boss lock at max difficulty
        if (stage >= 5) return 6;

        if (stage === 1) {
          // Persist Tier 1 for the first 4 battles; jump to Tier 2 on battle 5
          return (level <= 4 && duelsCompleted < 4) ? 1 : 2;
        }
        if (stage === 2) {
          // Halfway through Stage 2 bumps to Tier 3
          return level <= 2 ? 2 : 3;
        }
        if (stage === 3) {
          // Halfway through Stage 3 bumps to Tier 4
          return level <= 2 ? 3 : 4;
        }
        if (stage === 4) {
          // Tier 5 begins after 3rd boss; bumps to Tier 6 halfway through Stage 4
          return level <= 2 ? 5 : 6;
        }
        return 6;
      };

      const difficultyTier = getEnemyDifficultyTier();

      let maxRegularCards: number;
      let initialCount: number;
      let maxOpeningThreat: number;

      switch (difficultyTier) {
        case 1:
          // Tier 1: 3 cards total, 1 opening card, threat capped at 2 (no multi-strikers or heavy hitters)
          maxRegularCards = 3;
          initialCount = 1;
          maxOpeningThreat = 2;
          break;
        case 2:
          // Tier 2: 4 cards total, 1 opening card, threat capped at 2.5
          maxRegularCards = 4;
          initialCount = 1;
          maxOpeningThreat = 2.5;
          break;
        case 3:
          // Tier 3: 4 cards total, 1-2 opening cards, threat capped at 3
          maxRegularCards = 4;
          initialCount = duelRng() < 0.6 ? 1 : 2;
          maxOpeningThreat = 3;
          break;
        case 4:
          // Tier 4: 5 cards total, 2 opening cards, threat capped at 3.5
          maxRegularCards = 5;
          initialCount = 2;
          maxOpeningThreat = 3.5;
          break;
        case 5:
          // Tier 5: 5 cards total, 2 opening cards, threat capped at 4
          maxRegularCards = 5;
          initialCount = 2;
          maxOpeningThreat = 4;
          break;
        case 6:
        default:
          // Tier 6: Final Difficulty - 6 cards total, 2 opening cards, threat capped at 4.5
          maxRegularCards = 6;
          initialCount = 2;
          maxOpeningThreat = 4.5;
          break;
      }

      if (activeVowsRef.current.includes('swarming_dark')) {
        maxRegularCards += 1;
        initialCount = Math.min(4, initialCount + 1);
      }
      setEnemyMaxDuelCards(maxRegularCards);
      enemyCardsPlayedRef.current = 0;

      // Threat calculator: accounts for multi-strikers and damage-soaking walls
      const getThreat = (c: CardDef): number => {
        // Resolve true combat potency for Fledgling cards
        let effectiveBaseAtk = c.attack || 0;
        let effectiveHealth = c.health || 1;
        let sigils = c.sigils || [];

        if (sigils.includes('Fledgling') || c.name === 'Dire Wolf Pup') {
          if (c.name === 'Dire Wolf Pup' || c.evolvesInto === 'Dire Wolf') {
            effectiveBaseAtk = 2;
            effectiveHealth = 5;
            sigils = [...sigils, 'Double Strike'];
          } else {
            effectiveBaseAtk += 1;
            effectiveHealth += 2;
          }
        }

        let strikeMultiplier = 1;
        if (sigils.includes('Trifurcated Strike')) strikeMultiplier = 3;
        else if (sigils.includes('Bifurcated Strike') || sigils.includes('Double Strike')) strikeMultiplier = 2;

        const rawAtk = effectiveBaseAtk * strikeMultiplier;
        const wallTax = rawAtk === 0 ? Math.max(2, Math.ceil(effectiveHealth / 2)) : 0;
        const airborneTax = sigils.includes('Airborne') && rawAtk > 0 ? 1.5 : 0;
        const touchOfDeathTax = sigils.includes('Touch of Death') ? 2 : 0;

        return rawAtk + wallTax + airborneTax + touchOfDeathTax;
      };

      // 1. Obstacle generation runs FIRST so the AI can perceive board blockages
      const nextPlayerBoard: (CardDef | null)[] = [null, null, null, null];
      let playerObstacleTarget = 0;
      let enemyObstacleTarget = 0;

      // Obstacles are an occasional encounter condition (30% chance in regular battles), not a constant
      const rollsTerrainEncounter = !isBoss && duelRng() < 0.30;
      if (rollsTerrainEncounter) {
        // Flat 50/50 split between player flank and enemy frontline
        if (duelRng() < 0.50) {
          playerObstacleTarget = 1;
          const pLane = Math.floor(duelRng() * 4);
          const terrainCard = duelRng() < 0.6 ? CARD_FELLED_TREE : CARD_STONE_WALL;
          nextPlayerBoard[pLane] = {
            ...cloneCard(terrainCard),
            id: `terrain-player-${Date.now()}-${pLane}`
          };
        } else {
          enemyObstacleTarget = 1;
          const eLane = Math.floor(duelRng() * 4);
          const terrainCard = duelRng() < 0.6 ? CARD_FELLED_TREE : CARD_STONE_WALL;
          initBoard[eLane] = {
            ...cloneCard(terrainCard),
            id: `terrain-enemy-${Date.now()}-${eLane}`
          };
        }

        const summary = playerObstacleTarget > 0 ? '1 on your side' : "1 on opponent's side";
        addLog(`The wilderness encroaches: an obstacle has formed (${summary}).`);
      }

      if (!isBoss) {
        setPlayerBoard(nextPlayerBoard);
      } else if (bossType !== 'Zealot') {
        setPlayerBoard([null, null, null, null]);
      }

      // 2. Intelligent Backrow Lane Selection:
      // - NEVER queue a creature behind an enemy frontline obstacle
      // - Prioritize open attack lanes over lanes directly facing a player tree/wall
      // - Shuffle available lanes FIRST to eliminate the column 0/1 bias
      const openFrontlineLanes = [0, 1, 2, 3]
        .filter(l => initBoard[l] === null)
        .sort(() => duelRng() - 0.5);

      const prioritizedLanes = openFrontlineLanes.sort((a, b) => {
        const aBlocked = nextPlayerBoard[a] !== null ? 1 : 0;
        const bBlocked = nextPlayerBoard[b] !== null ? 1 : 0;
        return aBlocked - bBlocked; // Unblocked player lanes come first; ties retain random order
      });

      // Encounter-scaled damage ceilings to prevent early turn-1/turn-2 OTKs
      const maxTotalOpeningAtk = encounter <= 1 ? 2 : encounter <= 2 ? 3 : encounter <= 3 ? 4 : 5;
      const maxSingleCardAtk = encounter <= 1 ? 2 : encounter <= 2 ? 2 : encounter <= 3 ? 3 : 4;
      const maxZeroAtkCards = encounter <= 1 ? 0 : 1; // Zero-attack meat shields banned in stage 1, max 1 later

      let currentBackRowThreat = 0;
      let currentBackRowAtk = 0;
      let zeroAtkCount = 0;
      let playedCount = 0;

      for (let i = 0; i < Math.min(initialCount, prioritizedLanes.length); i++) {
        if (playedCount >= maxRegularCards) break;
        if (currentBackRowAtk >= maxTotalOpeningAtk) break;

        const lane = prioritizedLanes[i];
        const threatRemaining = maxOpeningThreat - currentBackRowThreat;
        const atkBudgetRemaining = maxTotalOpeningAtk - currentBackRowAtk;
        if (threatRemaining <= 0 || atkBudgetRemaining <= 0) break;

        const validCandidates = ENEMY_MAIN_DECK_POOL.filter(c => {
          const atk = c.attack || 0;
          let strikeMult = 1;
          if (c.sigils?.includes('Trifurcated Strike')) strikeMult = 3;
          else if (c.sigils?.includes('Bifurcated Strike') || c.sigils?.includes('Double Strike')) strikeMult = 2;
          const effectiveAtk = atk * strikeMult;

          if (getThreat(c) > threatRemaining) return false;
          if (atk === 0 && zeroAtkCount >= maxZeroAtkCards) return false;
          if (atk > maxSingleCardAtk) return false;
          if (effectiveAtk > atkBudgetRemaining) return false;
          if (encounter <= 1 && c.sigils?.includes('Airborne') && atk > 1) return false;

          return true;
        });

        if (validCandidates.length > 0) {
          // Prefer active combatants over 0-atk walls when budget permits
          const activeCombatants = validCandidates.filter(c => (c.attack || 0) > 0);
          let poolToDraw = (zeroAtkCount === 0 && activeCombatants.length > 0) ? activeCombatants : validCandidates;

          // If this encounter wields a poppet/totem, strongly favor cards that actually benefit from its tribe
          if (activeEncounterTotem && duelRng() < 0.8) {
            const tribalPool = poolToDraw.filter(
              c => cardMatchesTribe(c, activeEncounterTotem.class)
            );
            const fallbackTribal = validCandidates.filter(
              c => cardMatchesTribe(c, activeEncounterTotem.class)
            );
            if (tribalPool.length > 0) poolToDraw = tribalPool;
            else if (fallbackTribal.length > 0) poolToDraw = fallbackTribal;
          }

          const chosen = transformAmorphous(cloneCard(poolToDraw[Math.floor(duelRng() * poolToDraw.length)], 0), duelRng);
          if (
            activeEncounterTotem &&
            cardMatchesTribe(chosen, activeEncounterTotem.class) &&
            !chosen.sigils.includes(activeEncounterTotem.sigil)
          ) {
            chosen.sigils.push(activeEncounterTotem.sigil);
          }
          initQueue[lane] = chosen;

          let chosenMult = 1;
          if (chosen.sigils?.includes('Trifurcated Strike')) chosenMult = 3;
          else if (chosen.sigils?.includes('Bifurcated Strike') || chosen.sigils?.includes('Double Strike')) chosenMult = 2;

          currentBackRowThreat += getThreat(chosen);
          currentBackRowAtk += (chosen.attack || 0) * chosenMult;
          if ((chosen.attack || 0) === 0) zeroAtkCount++;
          playedCount++;
        }
      }

      enemyCardsPlayedRef.current = playedCount;
      setEnemyCardsPlayed(playedCount);
      setEnemyWavesLeft(2);
      addLog(`Encounter ${encounter} started [Tier ${difficultyTier}] (Enemy card quota: ${maxRegularCards}). Prepare your defenses.`);
      if (activeEncounterTotem) {
        addLog(`Cursed Battle! The adversary wields a [${activeEncounterTotem.class}] + [${getSigilDisplayName(activeEncounterTotem.sigil)}] totem.`);
      }
    }

    setEnemyBoard(initBoard);
    setEnemyQueue(initQueue);
    // Fair Hand Draw: Prioritize honest foundation cards before multi-strike sweepers (1-blood or 0-cost)
    const makeDuelSquirrel = () => {
      const sq = currentTotem
        ? applyPlayerTotem(cloneCard(TOKEN_SQUIRREL, ouroborosBuffs), currentTotem)
        : cloneCard(TOKEN_SQUIRREL, ouroborosBuffs);
      if (flockSquirrelHealthBonusRef.current > 0) {
        sq.health = (sq.health || 1) + flockSquirrelHealthBonusRef.current;
      }
      if (flockWorthySquirrelsRef.current) {
        const sigs = [...(sq.sigils || [])];
        if (!sigs.includes('Worthy Sacrifice')) sigs.push('Worthy Sacrifice');
        sq.sigils = sigs;
      }
      return sq;
    };
    const initialHand: CardDef[] = flockNoStartingSquirrelRef.current ? [] : [makeDuelSquirrel()];
    if (flockExtraSquirrelRef.current) {
      initialHand.push(makeDuelSquirrel());
    }
    const nukeSigils = ['Bifurcated Strike', 'Trifurcated Strike', 'Double Strike'];
    const isStarterCost = (c: CardDef) =>
      c.cost === 1 || ((c.cost === 0 || c.cost === undefined) && (!c.boneCost || c.boneCost === 0));

    let starterIdx = shuffledDeck.findIndex(c => {
      if (!isStarterCost(c)) return false;
      const sigs = (c.sigils || []).map((s: any) => typeof s === 'string' ? s : s?.name || '');
      return !sigs.some(s => nukeSigils.includes(s)) && (c.attack ?? 0) < 3;
    });

    // Fallback if the deck only contains nukes or higher costs
    if (starterIdx === -1) {
      starterIdx = shuffledDeck.findIndex(c => isStarterCost(c));
    }

    if (starterIdx !== -1) {
      const drawnStarter = transformAmorphous(shuffledDeck.splice(starterIdx, 1)[0], duelRng);
      initialHand.push(drawnStarter);
      addLog(`Fair Hand dealt a ${drawnStarter.cost === 1 ? '1-blood' : 'free'} creature.`);
    }

    const targetOpeningHandSize = Math.max(
      1,
      4 + (flockExtraSquirrelRef.current ? 1 : 0) + (flockExtraOpeningCardRef.current ? 1 : 0) - (flockHandPenaltyRef.current ? 1 : 0) - (flockNoStartingSquirrelRef.current ? 1 : 0)
    );
    while (initialHand.length < targetOpeningHandSize && shuffledDeck.length > 0) {
      initialHand.push(transformAmorphous(shuffledDeck.pop()!, duelRng));
    }

    setHand(initialHand);
    setDeck(shuffledDeck);
    setEnemyBoard(initBoard);
    setEnemyQueue(initQueue);
    addLog("Turn 1 begins: Your opening hand is dealt. Play creatures or make sacrifices.");
// Reset duel-specific item states
    setCrucifixUsedThisDuel(false);
    setIsAcornActive(false);
    setItemTargetMode(null);
    setItemTargetSourceSlot(null);
    setDieModal(null);

    setTurnNumber(1);
    resetArterialShunt();
    setScreen('DUEL');
  };

  // --- Starting Lineages & Draft ---
  const startTutorialDuel = () => {
    setIsTutorialDuel(true);
    setIsBossMatch(false);
    setBossPhase(1);
    setScale(0);
    setBlood(0);
    setBones(0);
    setStage(1);
    setLevel(1);
    setDuelsCompleted(0);
    setTurnNumber(1);
    resetArterialShunt();

    // Curated starter tutorial deck
    const tutorialCards = [
      cloneCard(ALL_CARD_LOOKUP['Stoat'] || MAIN_DECK_POOL[1], 0),
      cloneCard(ALL_CARD_LOOKUP['Bullfrog'] || MAIN_DECK_POOL[2], 0),
      cloneCard(ALL_CARD_LOOKUP['Wolf'] || MAIN_DECK_POOL[10], 0),
      cloneCard(ALL_CARD_LOOKUP['Sparrow'] || MAIN_DECK_POOL[4], 0),
    ];

    setMasterDeck(tutorialCards);
    masterDeckRef.current = tutorialCards;

    // Draw opening hand: 3 main deck cards + 1 Squirrel
    const shuffled = [...tutorialCards].sort(() => Math.random() - 0.5);
    const openingHand = [
      shuffled[0],
      shuffled[1],
      shuffled[2],
      cloneCard(ALL_CARD_LOOKUP['Squirrel'] || MAIN_DECK_POOL[0], 0)
    ];

    setHand(openingHand);
    setDeck(shuffled.slice(3));

    // Opponent starts with a single Coyote in lane 2, nothing in queue
    const initBoard: (CardDef | null)[] = [
      null,
      cloneCard(ALL_CARD_LOOKUP['Coyote'] || MAIN_DECK_POOL[29], 0),
      null,
      null
    ];
    setEnemyBoard(initBoard);
    setEnemyQueue([null, null, null, null]);
    setPlayerBoard([null, null, null, null]);

    // Route tutorial rules directly into the in-game dialogue overlay
    const tutorialScript = [
      "Squirrels are free. They exist to bleed.",
      "Sacrifice cards in play to summon greater Creatures.",
      "Blood is paid by sacrifice. A creature's cost is how many you must offer.",
      "Opposed cards clash. Open lanes strike true.",
      "Take blood from your opponent... without losing all of yours.",
      "Fill the runnel far enough your way and the duel is won."
    ];

    setTutorialSacrificeTriggered(false);
    setTutorialQueueTriggered(false);
    setTutorialTurn2Triggered(false);
    setDialogueTotalSteps(tutorialScript.length);

    setBossState(prev => ({
      ...prev,
      activeDialogue: tutorialScript[0],
    }));
    setDialogueQueue(tutorialScript.slice(1));

    setPhase('PLAY');
    setScreen('DUEL');
  };

  // Restrict pre-run draft to foundational creatures; sweeps and combo engines are earned later

  const handleSelectLineage = (lineageId: string, customStarters?: string[]) => {
    triggerSfx('draw');
    setSelectedLineage(lineageId);
    setStartingBones(0);
    setCatSacrifices(0);
    startingBonesRef.current = 0;
    setBones(0);
    let starters: string[] = [];
    let isRandomizer = false;

    if (lineageId === 'vanilla') starters = ["Stoat", "Bullfrog", "Wolf"];
    else if (lineageId === 'witchcraft') starters = ["Black Goat", "Moose Buck", "Mole"];
    else if (lineageId === 'eldritch') starters = ["Cat", "Tadpole", "Raven"];
    else if (lineageId === 'skeleton') starters = ["Warren", "Red Stray", "Dire Wolf Pup"];
    else if (lineageId === 'infestation') starters = ["Silkworm", "Ant Queen", "Flying Ant"];
    else if (lineageId === 'paleozoic') starters = ["Hyphae", "Iguana", "Mud Turtle"];
    else if (lineageId === 'ossuary') starters = ["Rat King", "Cockroach", "Arachnid"];
    else if (lineageId === 'randomizer') {
      starters = ["Geck", "Trade Pelt", "Trade Pelt"];
      isRandomizer = true;
    } else if (lineageId === 'forbidden') {
      starters = Array.isArray(customStarters) && customStarters.length === 3
        ? customStarters
        : ["Wolf", "Black Goat", "Mantis God"];
    }

    const ALL_LINEAGE_IDS = ['witchcraft', 'infestation', 'skeleton', 'eldritch', 'paleozoic', 'ossuary', 'randomizer'];
    const seedsUnlocked = ALL_LINEAGE_IDS.every(id => (archive.clearedLineages || []).includes(id));
    const resolvedSeed = (seedsUnlocked && normalizeSeed(runSeedInput)) || generateRandomSeed();
    setRunSeed(resolvedSeed);
    runSeedRef.current = resolvedSeed;
    delete (window as any).__standardBossOrder;
    delete (window as any).__standardBossOrderSeed;

    const draftRng = createSeededRng(`${resolvedSeed}:draft:${lineageId}`);
    const isThinnerDraft = activeVowsRef.current.includes('thinner_draft');

    const pDeck = starters.map(name => cloneCard(ALL_CARD_LOOKUP[name] || MAIN_DECK_POOL[0]));
    pDeck.push(cloneCard(TOKEN_PELT));
    if (!isThinnerDraft) {
      pDeck.push(cloneCard(TOKEN_PELT));
    }

    const poolTarget = isThinnerDraft ? 5 : 8;
    const pool: CardDef[] = [];
    const seen = new Set<string>();
    const eligiblePool = MAIN_DECK_POOL.filter(isStarterDraftEligible);
    let boneCostCount = 0;
    let threeBloodCount = 0;
    let attempts = 0;

    while (pool.length < poolTarget && attempts < 500) {
      attempts++;
      const c = cloneCard(eligiblePool[Math.floor(draftRng() * eligiblePool.length)]);
      if (seen.has(c.name)) continue;

      const isBoneCard = (c.boneCost ?? 0) > 0;
      const isThreeBlood = c.cost === 3;

      if (isBoneCard && boneCostCount >= 3) continue;
      if (isThreeBlood && threeBloodCount >= 1) continue;

      seen.add(c.name);
      if (isBoneCard) boneCostCount++;
      if (isThreeBlood) threeBloodCount++;
      pool.push(c);
    }

    isRandomizerDraftRef.current = isRandomizer;
    setDraftPlayerDeck(pDeck);
    setDraftTradePool(pool);
    setDraftTradesLeft(isRandomizer ? (isThinnerDraft ? 3 : 4) : (isThinnerDraft ? 1 : 2));
    setDraftSelectedDeckIdx(null);
    setDraftSelectedTradeIdx(null);
    setDraftRevealedIndices(Array.from({ length: pool.length }, (_, idx) => idx));
    setDraftFlippingDown(false);
    setDraftFlippingUp(false);
    setScreen('DRAFT');
  };

  const executeDraftTrade = () => {
    if (
      draftSelectedDeckIdx === null ||
      draftSelectedTradeIdx === null ||
      draftTradesLeft <= 0 ||
      draftFlippingDown ||
      draftFlippingUp
    )
      return;

    const pCard = draftPlayerDeck[draftSelectedDeckIdx];
    const tCard = draftTradePool[draftSelectedTradeIdx];
    if (!tCard) return;

    // A Trade Pelt cannot trade for another Trade Pelt
    if (pCard.name === "Trade Pelt" && tCard.name === "Trade Pelt") return;

    const nextP = [...draftPlayerDeck];
    const nextT = [...draftTradePool];
    const takenIdx = draftSelectedTradeIdx;

    nextP[draftSelectedDeckIdx] = tCard;
    // Strip the taken card but keep the spacing slot intact
    nextT[takenIdx] = null;

    const remainingTrades = draftTradesLeft - 1;

    setDraftPlayerDeck(nextP);
    setDraftTradePool(nextT);
    setDraftTradesLeft(remainingTrades);
    setDraftSelectedDeckIdx(null);
    setDraftSelectedTradeIdx(null);
    triggerSfx('play');

    const hasPeltsRemaining = nextP.some(c => c.name === "Trade Pelt");

    // If another trade is queued, trigger the cascade flip-down ritual and reveal 4 random cards
    if (remainingTrades > 0 && hasPeltsRemaining) {
      setDraftFlippingDown(true);
      setDraftRevealedIndices([]);

      setTimeout(() => {
        // Collect surviving non-null slots
        const validIndices = nextT
          .map((card, i) => (card !== null ? i : -1))
          .filter(i => i !== -1);

        // Deterministically roll 4 choices from the survivors
        const flipRng = createSeededRng(`${runSeedRef.current || runSeed || 'DRAFT'}:draftFlip:${remainingTrades}`);
        const shuffled = seededShuffle(validIndices, flipRng);
        const chosenFour = shuffled.slice(0, 4);

        // Randomizer special condition: reroll the 4 flipped cards fresh from the draft pool each time
        if (isRandomizerDraftRef.current && chosenFour.length > 0) {
          const eligiblePool = MAIN_DECK_POOL.filter(isStarterDraftEligible);
          const rerolledPool = [...nextT];
          const pickedNames = new Set<string>();
          for (const slotIdx of chosenFour) {
            let candidate: CardDef | null = null;
            for (let attempt = 0; attempt < 60; attempt++) {
              const raw = eligiblePool[Math.floor(flipRng() * eligiblePool.length)];
              if (raw && !pickedNames.has(raw.name)) {
                candidate = cloneCard(raw);
                pickedNames.add(raw.name);
                break;
              }
            }
            if (candidate) {
              rerolledPool[slotIdx] = candidate;
            }
          }
          setDraftTradePool(rerolledPool);
        }

        setDraftFlippingDown(false);
        setDraftFlippingUp(true);
        chosenFour.forEach((slotIdx, stepIdx) => {
          setTimeout(() => {
            setDraftRevealedIndices(prev => (prev.includes(slotIdx) ? prev : [...prev, slotIdx]));
            triggerSfx('flip');
          }, stepIdx * 45);
        });

        setTimeout(() => {
          setDraftFlippingUp(false);
        }, 300);
      }, 350);
    } else {
      // No trades or pelts left: flip all remaining shop cards face-down
      setDraftFlippingDown(true);
      setDraftRevealedIndices([]);

      setTimeout(() => {
        setDraftFlippingDown(false);
      }, 350);
    }
  };

  const finalizeDraft = () => {
    const hasRemainingPelts = draftPlayerDeck.some(c => c.name === "Trade Pelt") || draftTradesLeft > 0;
    if (hasRemainingPelts) {
      addLog("You must trade all of your Pelts before entering the woods.");
      return;
    }
    setMasterDeck(draftPlayerDeck.map(c => cloneCard(c)));
    setEncounter(1);
    setDuelsCompleted(0);
    setStage(1);
    setLevel(1);
    setCurrentStageName(getRandomStageName());
    setTotemPieces([]);
    setActiveTotem({ head: null, body: null });
    setBossTotem(null);
    setHasDefeatedWeaver(false);
    delete (window as any).__standardBossOrder;
    setRunStats({
      bossesDefeated: 0,
      scaleDamageDealt: 0,
      scaleDamageTaken: 0,
      cardsSacrificed: 0,
      enemyCardsDestroyed: 0,
      grizzlyWallsSurvived: 0,
      clearedStages: 0,
      finalBossesDefeated: 0,
    });

    // Initialize shuffled boss order and Act I parchment map (Row 1 preserves Altar / Campfire / Bone Lord fork)
    const seedForRun = runSeedRef.current || generateRandomSeed();
    if (!runSeedRef.current) {
      setRunSeed(seedForRun);
      runSeedRef.current = seedForRun;
    }
    const bossOrder = getOrInitBossOrder(seedForRun);
    const firstActMap = generateActMap(1, bossOrder[0], draftPlayerDeck.length, {
      seed: seedForRun,
      allEliteRow2: activeVowsRef.current.includes('all_elite_row2'),
      forcedHand: activeVowsRef.current.includes('forced_hand'),
    });
    setActMap(firstActMap);
    preDuelMapRef.current = null;
    actMapRef.current = firstActMap;
    setCurrentStageName(firstActMap.actTitle);
    setActCutscene(1);
    setScreen('EVENT_CROSSROADS');
  };

  // --- Return to Branching Parchment Map ---
  const returnToMap = (deckOverride?: CardDef[], totemOverride?: Totem | null) => {
    preDuelMapRef.current = null;
    clearEventTimers();
    setCampfireHolding(false);
    setGoobertStamping(false);
    if (deckOverride) {
      setMasterDeck(deckOverride);
      masterDeckRef.current = deckOverride;
    }
    if (totemOverride !== undefined && totemOverride !== null) {
      setActiveTotem(totemOverride);
    }

    const currentDeckSize = deckOverride ? deckOverride.length : (masterDeckRef.current.length || masterDeck.length);
    const currMap = actMapRef.current;
    const mapOpts = {
      seed: runSeedRef.current || undefined,
      allEliteRow2: activeVowsRef.current.includes('all_elite_row2'),
      forcedHand: activeVowsRef.current.includes('forced_hand'),
    };
    if (!currMap) {
      const fallbackAct = Math.max(1, Math.min(4, stage));
      const fresh = generateActMap(fallbackAct, getBossForAct(fallbackAct, mapOpts.seed), currentDeckSize, mapOpts);
      setActMap(fresh);
      actMapRef.current = fresh;
      setCurrentStageName(fresh.actTitle);
      setScreen('EVENT_CROSSROADS');
      return;
    }

    if (currMap.completedBoss) {
      const nextAct = Math.min(4, currMap.act + 1);
      const nextMap = generateActMap(nextAct, getBossForAct(nextAct, mapOpts.seed), currentDeckSize, mapOpts);
      setActMap(nextMap);
      actMapRef.current = nextMap;
      setCurrentStageName(nextMap.actTitle);
      triggerSfx('draw');
      addLog(`Unrolled parchment for ${nextMap.actSubtitle}: ${nextMap.actTitle}.`);
      setActCutscene(nextAct);
      setScreen('EVENT_CROSSROADS');
      return;
    }

    const safeMap = recoverStrandedMap(currMap, currentDeckSize, mapOpts);
    if (safeMap !== currMap) {
      setActMap(safeMap);
      actMapRef.current = safeMap;
      setCurrentStageName(safeMap.actTitle);
    }
    setScreen('EVENT_CROSSROADS');
  };

  // --- Advance Figurine Along Selected Map Node ---
  const handleSelectMapNode = (node: MapNode) => {
    const currMap = actMapRef.current;
    if (!currMap) return;
    const currNode = currMap.nodes.find(n => n.id === currMap.currentNodeId);
    if (!currNode || !currNode.nextIds.includes(node.id)) return;

    const updatedMap: ActMapData = {
      ...currMap,
      currentNodeId: node.id,
      visitedNodeIds: currMap.visitedNodeIds.includes(node.id)
        ? currMap.visitedNodeIds
        : [...currMap.visitedNodeIds, node.id],
    };
    // Lock save state to pre-node map until the battle or event completes
    preDuelMapRef.current = currMap;
    setActMap(updatedMap);
    actMapRef.current = updatedMap;

    if (node.type === 'combat') {
      triggerSfx('stone_move');
      startNextDuel(false);
    } else if (node.type === 'elite_combat') {
      triggerSfx('stone_move');
      startNextDuel(false, undefined, undefined, { forceEnemyTotem: true });
    } else if (node.type === 'boss') {
      triggerSfx('stone_move');
      startNextDuel(node.bossType || updatedMap.bossType);
    } else {
      triggerSfx('stone_move');
      if (node.type === 'items') startItemEvent();
      else if (node.type === 'campfire') initCampfire();
      else if (node.type === 'altar') initAltar();
    else if (node.type === 'anvil') initAnvil();
    else if (node.type === 'flock') initFlock();
      else if (node.type === 'carving') initTotemCarving();
      else if (node.type === 'cost') initCostBargain();
      else if (node.type === 'bonelord') initBoneLord();
      else if (node.type === 'mycologist') initMycologists();
      else if (node.type === 'goobert') initGoobert();
      else if (node.type === 'cave') initCaveTrial();
      else if (node.type === 'choice') initCardChoice();
      else if (node.type === 'totem') initBuildTotem();
    }
  };

  // --- Campfire Event ---
  const initCampfire = () => {
    clearEventTimers();
    setIsEventBusy(false);
    setCampfireHolding(false);
    setCampfireAnimState('idle');
    setCampfireCardIdx(null);
    setCampfireBuffType(getEventRng('campfire:type')() < 0.5 ? 'attack' : 'health');
    setCampfireStage(0);
    setScreen('EVENT_CAMPFIRE');
  };

  const applyCampfireWarm = () => {
    if (isEventBusy || campfireCardIdx === null) return;
    setIsEventBusy(true);

    const selectedIdx = campfireCardIdx;
    const nextDeck = masterDeck.map((c, i) => (i === selectedIdx ? { ...c } : c));
    const targetCard = nextDeck[selectedIdx];
    if (!targetCard) {
      setIsEventBusy(false);
      return;
    }

    const noSafeCampfire = activeVowsRef.current.includes('no_safe_campfire');
    if (noSafeCampfire && campfireStage > 0) {
      setIsEventBusy(false);
      return;
    }
    const isPerilousFirstDip = false;
    const isSecondDip = campfireStage > 0;
    const buffType = campfireBuffType;
    const safe = isCampfireSafe;

    const devourChance = isPerilousFirstDip ? 0.35 : isSecondDip && !safe ? 0.50 : 0;
    const willDevour = devourChance > 0 && getEventRng(`campfire:devour:${campfireStage}`)() < devourChance;

    setCampfireHolding(true);
    setCampfireAnimState(willDevour ? 'drowning' : 'dipping');
    triggerSfx('cauldron_boil');

    scheduleEventTimer(() => {
      setCampfireHolding(false);

      if (willDevour) {
        const poisonedSurvivors = Boolean(targetCard.sigils?.includes('Touch of Death'));
        if (poisonedSurvivors) setIsCampfireSafe(true);
        nextDeck.splice(selectedIdx, 1);
        setCampfireCardIdx(null);
        setMasterDeck(nextDeck);
        masterDeckRef.current = nextDeck;
        triggerSfx('cauldron_devour');

        scheduleEventTimer(() => {
          setCampfireAnimState('idle');
          setModalAlert({
            title: "DROWNED BY THE ZEALOT",
            message: isPerilousFirstDip
              ? (poisonedSurvivors
                  ? `Under the Vow of Boiling Zeal, the Zealot plunged ${getCardDisplayName(targetCard.name)} into the font on the first dip—yet its Unholy Crest poisoned the flock!`
                  : `Under the Vow of Boiling Zeal, the Zealot snatched ${getCardDisplayName(targetCard.name)} into the boiling blood on the very first dip!`)
              : (poisonedSurvivors
                  ? `The Zealot plunged the ${getCardDisplayName(targetCard.name)} into the boiling blood! In its demise, its Unholy Crest cursed the Zealot's flock.`
                  : `The Zealot plunged the ${getCardDisplayName(targetCard.name)} into the boiling blood! You watch helplessly...`),
            isWin: false,
            btnText: "Flee the Chapel",
            onAction: () => {
              setModalAlert(null);
              setIsEventBusy(false);
              returnToMap(nextDeck);
            }
          });
        }, 420);
        return;
      }

      if (buffType === 'attack') targetCard.attack = (targetCard.attack || 0) + 1;
      else targetCard.health = (targetCard.health || 0) + 2;
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      setCampfireAnimState('blessed');

      if (!isSecondDip) {
        setCampfireStage(1);
        triggerSfx('play');
        addLog(isPerilousFirstDip ? `${getCardDisplayName(targetCard.name)} survived the perilous first baptism.` : `Warmed ${getCardDisplayName(targetCard.name)} safely.`);
        scheduleEventTimer(() => {
          setCampfireAnimState('idle');
          setIsEventBusy(false);
        }, 480);
      } else {
        setArchive(prev => recordArchiveMilestone(prev, { hadCampfireDouble: true }));
        triggerSfx('victory');
        scheduleEventTimer(() => {
          setCampfireAnimState('idle');
          setModalAlert({
            title: "BATHED AGAIN",
            message: `${getCardDisplayName(targetCard.name)} absorbs the blood blessing, you shudder at its abnormal growth...`,
            isWin: true,
            btnText: "Leave the Chapel",
            onAction: () => {
              setModalAlert(null);
              setIsEventBusy(false);
              returnToMap(nextDeck);
            }
          });
        }, 750);
      }
    }, 780);
  };

  // --- Altar (Sigil Transfer) Event ---


  const initAltar = () => {
    setIsEventBusy(false);
    setAltarHostId(null);
    setAltarSacrificeId(null);
    setAltarAnimPhase('idle');
    setAltarStageCards(null);

    // Detect if the deck has ANY valid (Host, Sacrifice) pair under Altar rules
    const hasValidPair = masterDeck.some(host => {
      if (hasMoreSigilsThanOriginal(host)) return false;
      const hostSigils = host.sigils || [];
      return masterDeck.some(sac => {
        if (sac.id === host.id) return false;
        if (!sac.sigils || sac.sigils.length === 0) return false;
        const merged = new Set([...hostSigils, ...sac.sigils]);
        return merged.size < 5;
      });
    });

    if (!hasValidPair) {
      setModalAlert({
        title: "ALTAR DORMANT",
        message: "The Altar remains cold and rejects your Creatures. You carry your unholy beasts beyond the wretched temple.",
        isWin: true,
        btnText: "Depart Altar",
        onAction: () => {
          setModalAlert(null);
          setIsEventBusy(false);
          returnToMap();
        }
      });
      return;
    }

    setScreen('EVENT_ALTAR');
  };

  const applyAltarTransfer = () => {
    if (isEventBusy || !altarHostId || !altarSacrificeId || altarHostId === altarSacrificeId) return;
    setIsEventBusy(true);

    const host = masterDeck.find(c => c.id === altarHostId);
    const sacrifice = masterDeck.find(c => c.id === altarSacrificeId);
    if (!host || !sacrifice) {
      setIsEventBusy(false);
      return;
    }

    if (hasMoreSigilsThanOriginal(host)) {
      addLog(`Cannot perform ritual: ${getCardDisplayName(host.name)} already has more crests than it originally should.`);
      setIsEventBusy(false);
      return;
    }

    const mergedSigils = [...(host.sigils || [])];
    sacrifice.sigils.forEach(s => {
      if (!mergedSigils.includes(s)) mergedSigils.push(s);
    });

    if (mergedSigils.length >= 5) {
      addLog(`Cannot perform ritual: ${getCardDisplayName(host.name)} would have 5 or more crests.`);
      setIsEventBusy(false);
      return;
    }

    const mergedHost: CardDef = { ...host, sigils: mergedSigils };
    const nextDeck = masterDeck.filter(c => c.id !== sacrifice.id).map(c => {
      if (c.id === host.id) {
        return mergedHost;
      }
      return c;
    });

    setAltarStageCards({ host, sacrifice, mergedHost });
    setAltarAnimPhase('sacrificing');
    triggerSfx('sacrifice');

    // Beat 1 (0 -> 850ms): Sacrifice dissolves on the stone altar
    scheduleEventTimer(() => {
      setAltarAnimPhase('descending');
      triggerSfx('bell');
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
    }, 850);

    // Beat 2 (850 -> 2350ms): Host descends onto the stone slab in its place, pausing so the player sees the result
    scheduleEventTimer(() => {
      setAltarAnimPhase('done');
      setModalAlert({
        title: "RITUAL COMPLETE",
        message: `${getCardDisplayName(sacrifice.name)} was surrendered to the Maker. Its essence now empowers ${getCardDisplayName(host.name)}.`,
        isWin: true,
        btnText: "Leave Altar",
        onAction: () => {
          setModalAlert(null);
          setAltarHostId(null);
          setAltarSacrificeId(null);
          setAltarAnimPhase('idle');
          setAltarStageCards(null);
          setIsEventBusy(false);
          returnToMap(nextDeck);
        }
      });
    }, 2350);
  };

  // --- Transmutation Table (Anvil) Event ---
  const initAnvil = () => {
    setIsEventBusy(false);
    setAnvilSelectedId(null);
    setAnvilStrikeAnim('idle');
    setScreen('EVENT_ANVIL');
  };




  const applyAnvilStrike = (mode: 'hammer' | 'forceps') => {
    if (isEventBusy || !anvilSelectedId) return;
    const target = masterDeck.find(c => c.id === anvilSelectedId);
    if (!target) return;
    if (mode === 'hammer' && !canAnvilBloodToBone(target)) return;
    if (mode === 'forceps' && !canAnvilHollow(target)) return;

    setIsEventBusy(true);
    setAnvilStrikeAnim(mode);
    triggerSfx(mode === 'hammer' ? 'hit' : 'bone');

    const updated = cloneCard(target);
    updated.id = target.id;
    let outcomeMsg = '';

    if (mode === 'hammer') {
      const oldBlood = updated.cost || 0;
      const oldBones = updated.boneCost || 0;
      if (oldBlood > 0) {
        const newBones = getBloodToBoneCost(oldBlood);
        updated.cost = 0;
        updated.boneCost = newBones;
        outcomeMsg = `The hammer fell. ${getCardDisplayName(updated.name)}'s ${oldBlood} Blood cost shattered into ${newBones} Bones.`;
      } else if (oldBones > 0) {
        const newBlood = getBoneToBloodCost(oldBones);
        updated.boneCost = 0;
        updated.cost = newBlood;
        outcomeMsg = `The hammer fell. ${getCardDisplayName(updated.name)}'s ${oldBones} Bone cost condensed into ${newBlood} Blood.`;
      } else {
        updated.cost = 1;
        updated.boneCost = 0;
        updated.attack = (updated.attack || 0) + 2;
        updated.health = (updated.health || 1) + 2;
        outcomeMsg = `${getCardDisplayName(updated.name)} was forged in blood: now costs 1 Blood and gained +2 Attack / +2 Health.`;
      }
    } else {
      const oldBlood = updated.cost || 0;
      const oldBones = updated.boneCost || 0;
      if (oldBlood === 0 && oldBones === 0) {
        if (!updated.sigils.includes('Many Lives')) updated.sigils = [...updated.sigils, 'Many Lives'];
        if (!updated.sigils.includes('Brittle')) updated.sigils = [...updated.sigils, 'Brittle'];
        outcomeMsg = `The forceps hollowed ${getCardDisplayName(updated.name)}'s empty frame. Gained ${getSigilDisplayName('Many Lives')} and ${getSigilDisplayName('Brittle')}.`;
      } else if ((oldBlood === 1 && oldBones === 0) || (oldBlood === 0 && oldBones === 1)) {
        updated.cost = 0;
        updated.boneCost = 0;
        updated.health = 1;
        if (!updated.sigils.includes('Brittle')) updated.sigils = [...updated.sigils, 'Brittle'];
        outcomeMsg = `${getCardDisplayName(updated.name)} was hollowed to nothing. It now costs 0, reduced to 1 Health and ${getSigilDisplayName('Brittle')}.`;
      } else {
        let shavedText = 'its summoning cost fell by 1';
        if (oldBlood >= 2) {
          updated.cost = Math.max(1, oldBlood - 1);
          shavedText = `its Blood cost fell to ${updated.cost}`;
        } else if (oldBones >= 2) {
          updated.boneCost = Math.max(1, oldBones - 2);
          shavedText = `its Bone cost fell to ${updated.boneCost}`;
        }
        if ((updated.health || 1) > 1) {
          updated.health = Math.max(1, Math.floor((updated.health || 1) / 2));
          outcomeMsg = `${getCardDisplayName(updated.name)} was hollowed out: ${shavedText}, at the price of half its Health.`;
        } else {
          if (!updated.sigils.includes('Brittle')) updated.sigils = [...updated.sigils, 'Brittle'];
          outcomeMsg = `${getCardDisplayName(updated.name)} was hollowed to the bone: ${shavedText}, leaving it ${getSigilDisplayName('Brittle')}.`;
        }
      }
    }

    const nextDeck = masterDeck.map(c => (c.id === target.id ? updated : c));
    setMasterDeck(nextDeck);
    masterDeckRef.current = nextDeck;

    scheduleEventTimer(() => {
      setAnvilStrikeAnim('idle');
      triggerSfx('play');
      setModalAlert({
        title: mode === 'hammer' ? 'TRANSMUTED' : 'HOLLOWED',
        message: outcomeMsg,
        isWin: true,
        btnText: 'Leave Table',
        onAction: () => {
          setModalAlert(null);
          setAnvilSelectedId(null);
          setIsEventBusy(false);
          returnToMap(nextDeck);
        },
      });
    }, 900);
  };

  // --- The Zealot's Flock Event ---
  const initFlock = () => {
    setIsEventBusy(false);
    setFlockSelectedSheepId(null);
    setFlockRepicksUsed(0);
    setFlockPendingRemovals(0);
    setFlockRemovalSelectedIds([]);

    const allBlackIds: FlockOptionId[] = [
      'stat_boost_disappearing_relics',
      'bones_drain',
      'thin_deck_scale_debt',
      'touch_of_death_brittle',
      'two_squirrels_locked_draw',
      'blood_gauge_hand_penalty',
      'airborne_waterborne',
      'glass_cannon',
      'goaded_bulk',
      'extra_draw_scale_penalty',
      'unkillable_strip_relics',
      'worthy_squirrels_no_free_squirrel',
      'mild_starting_bones',
      'mild_hardy_squirrels',
      'mild_sharpen_claws',
      'mild_thick_hide',
      'mild_barbed_pact',
      'mild_digger_tithe',
    ];
    const remainingBlack = allBlackIds.filter(id => !flockUsedOptions.includes(id));
    const useGreySheep = isCampfireSafe || remainingBlack.length === 0;

    const activeSeed = runSeedRef.current || runSeed || 'FLOCK';
    const rng = createSeededRng(`${activeSeed}:flock:${duelsCompleted}:${flockUsedOptions.length}:${stage}`);

    if (useGreySheep) {
      setFlockSheepList([
        {
          id: 0,
          x: 50,
          y: 52,
          optionId: 'grey_sheep_squirrels',
          isGrey: true,
          flip: false,
          wanderAnim: 'sheepWanderA',
          duration: 11,
          delay: 0,
        },
      ]);
    } else {
      const shuffledOptions = seededShuffle(remainingBlack, rng);
      const slots: { x: number; y: number }[] = [
        { x: 20, y: 36 }, { x: 43, y: 30 }, { x: 58, y: 29 }, { x: 74, y: 34 },
        { x: 18, y: 52 }, { x: 35, y: 49 }, { x: 51, y: 51 }, { x: 67, y: 49 }, { x: 81, y: 52 },
        { x: 24, y: 69 }, { x: 42, y: 70 }, { x: 59, y: 69 }, { x: 75, y: 68 },
      ];
      const sheep: FlockSheepEntity[] = slots.map((pos, idx) => ({
        id: idx,
        x: Math.max(16, Math.min(83, Math.round(pos.x + (rng() - 0.5) * 5))),
        y: Math.max(28, Math.min(73, Math.round(pos.y + (rng() - 0.5) * 6))),
        optionId: shuffledOptions[idx % shuffledOptions.length],
        isGrey: false,
        flip: rng() < 0.5,
        wanderAnim: idx % 2 === 0 ? 'sheepWanderA' : 'sheepWanderB',
        duration: Number((7.5 + rng() * 5.5).toFixed(2)),
        delay: Number((-rng() * 8).toFixed(2)),
      }));
      setFlockSheepList(sheep);
    }

    setScreen('EVENT_FLOCK');
  };

  const handleFlockRepick = () => {
    if (flockRepicksUsed >= 1 || flockSelectedSheepId === null) return;
    const picked = flockSheepList.find(s => s.id === flockSelectedSheepId);
    if (!picked || picked.isGrey) return;

    triggerSfx('draw');
    setFlockRepicksUsed(1);
    setFlockSelectedSheepId(null);
    setFlockSheepList(prev =>
      prev.map(s => (s.id === picked.id ? { ...s, dismissed: true } : s))
    );
  };

  const applyFlockOption = (optId: FlockOptionId) => {
    if (isEventBusy) return;
    setIsEventBusy(true);

    if (optId === 'grey_sheep_squirrels') {
      const nextBonus = flockSquirrelHealthBonusRef.current + 3;
      flockSquirrelHealthBonusRef.current = nextBonus;
      setFlockSquirrelHealthBonus(nextBonus);
      triggerSfx('victory');
      setModalAlert({
        title: 'THE LONE GREY SHEEP',
        message: 'Its wool parts quietly. All Squirrels gain +3 Health for the rest of the ritual.',
        isWin: true,
        btnText: 'Leave the Pen',
        onAction: () => {
          setModalAlert(null);
          setIsEventBusy(false);
          returnToMap();
        },
      });
      return;
    }

    setFlockUsedOptions(prev => (prev.includes(optId) ? prev : [...prev, optId]));

    if (optId === 'thin_deck_scale_debt') {
      const nextDebt = flockScaleDebtBattlesRef.current + 2;
      flockScaleDebtBattlesRef.current = nextDebt;
      setFlockScaleDebtBattles(nextDebt);
      const removableCount = Math.min(2, Math.max(0, masterDeck.length - 1));
      if (removableCount === 0) {
        triggerSfx('sacrifice');
        setModalAlert({
          title: 'THE FLOCK FED',
          message: 'Your deck is too bare to thin further, yet the next 2 battles still begin at -2 on the Blood Gauge.',
          isWin: true,
          btnText: 'Leave the Pen',
          onAction: () => {
            setModalAlert(null);
            setIsEventBusy(false);
            returnToMap();
          },
        });
      } else {
        triggerSfx('sacrifice');
        setFlockPendingRemovals(removableCount);
        setFlockRemovalSelectedIds([]);
        setIsEventBusy(false);
      }
      return;
    }

    let nextDeck = masterDeck;
    let msg = '';

    if (optId === 'stat_boost_disappearing_relics') {
      nextDeck = masterDeck.map(c => ({
        ...c,
        attack: (c.attack || 0) + 1,
        health: (c.health || 1) + 1,
      }));
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      flockDisappearingRelicsRef.current = true;
      setFlockDisappearingRelics(true);
      msg = 'Your creatures swell with +1 Attack and +1 Health. Your relic slots will vanish after each use.';
    } else if (optId === 'bones_drain') {
      const nextBones = (startingBonesRef.current ?? startingBones) + 5;
      startingBonesRef.current = nextBones;
      setStartingBones(nextBones);
      flockBoneDrainRef.current = true;
      setFlockBoneDrain(true);
      msg = 'You gain +5 starting Bones every battle, but lose 2 Bones at the end of each turn.';
    } else if (optId === 'touch_of_death_brittle') {
      nextDeck = masterDeck.map(c => {
        const sigs = [...(c.sigils || [])];
        if (!sigs.includes('Touch of Death')) sigs.push('Touch of Death');
        if (!sigs.includes('Brittle')) sigs.push('Brittle');
        return { ...c, sigils: sigs };
      });
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      msg = 'Every creature in your deck now bears Touch of Death—and turns Brittle.';
    } else if (optId === 'two_squirrels_locked_draw') {
      flockExtraSquirrelRef.current = true;
      setFlockExtraSquirrel(true);
      flockNoSquirrelTurnsRef.current = true;
      setFlockNoSquirrelTurns(true);
      msg = 'Each battle begins with 2 Squirrels in hand, but you cannot draw Squirrels for the first 2 turns.';
    } else if (optId === 'blood_gauge_hand_penalty') {
      flockStartingScaleBonusRef.current = true;
      setFlockStartingScaleBonus(true);
      flockHandPenaltyRef.current = true;
      setFlockHandPenalty(true);
      msg = 'Each battle begins at +2 on the Blood Gauge, but your starting hand is reduced by 1.';
    } else if (optId === 'airborne_waterborne') {
      nextDeck = masterDeck.map(c => {
        const sigs = [...(c.sigils || [])];
        if (!sigs.includes('Airborne')) sigs.push('Airborne');
        if (!sigs.includes('Waterborne')) sigs.push('Waterborne');
        return { ...c, sigils: sigs };
      });
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      msg = 'Every creature in your deck takes wing with Airborne—and slips beneath the surface with Waterborne.';
    } else if (optId === 'glass_cannon') {
      nextDeck = masterDeck.map(c => ({
        ...c,
        attack: (c.attack || 0) + 2,
        health: Math.max(1, (c.health || 1) - 2),
      }));
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      msg = 'Every creature in your deck sharpens by +2 Attack, but loses 2 Health (minimum 1).';
    } else if (optId === 'goaded_bulk') {
      const peltTemplate = (Object.values(MAIN_DECK_POOL) as CardDef[]).find(c => c.name === 'Trade Pelt');
      const boosted = masterDeck.map(c => ({
        ...c,
        attack: (c.attack || 0) + 1,
        health: (c.health || 1) + 2,
      }));
      const pelts = peltTemplate
        ? [cloneCard(peltTemplate, ouroborosBuffs), cloneCard(peltTemplate, ouroborosBuffs)]
        : [];
      nextDeck = [...boosted, ...pelts];
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      msg = 'Your creatures gain +1 Attack and +2 Health, while 2 Trade Pelts weigh down your deck.';
    } else if (optId === 'extra_draw_scale_penalty') {
      flockExtraOpeningCardRef.current = true;
      setFlockExtraOpeningCard(true);
      flockStartingScalePenaltyRef.current = true;
      setFlockStartingScalePenalty(true);
      msg = 'Each battle begins with +1 extra card in hand, but the Blood Gauge starts at -2.';
    } else if (optId === 'unkillable_strip_relics') {
      const eligibleIndices = masterDeck.map((c, idx) => ((c.sigils || []).includes('Unkillable') ? -1 : idx)).filter(idx => idx >= 0);
      const poolIndices = eligibleIndices.length > 0 ? eligibleIndices : masterDeck.map((_, idx) => idx);
      const chosen = new Set<number>();
      const working = [...poolIndices];
      while (chosen.size < Math.min(2, working.length)) {
        const pickIdx = Math.floor(Math.random() * working.length);
        chosen.add(working.splice(pickIdx, 1)[0]);
      }
      nextDeck = masterDeck.map((c, idx) => {
        if (!chosen.has(idx)) return c;
        const sigs = [...(c.sigils || [])];
        if (!sigs.includes('Unkillable')) sigs.push('Unkillable');
        return { ...c, sigils: sigs };
      });
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      setItems([null, null, null]);
      setTotalOverkillDamage(0);
      msg = 'Two creatures in your deck become Unkillable, but your Relics shatter and your Overkill Blood drains dry.';
    } else if (optId === 'worthy_squirrels_no_free_squirrel') {
      flockWorthySquirrelsRef.current = true;
      setFlockWorthySquirrels(true);
      flockNoStartingSquirrelRef.current = true;
      setFlockNoStartingSquirrel(true);
      msg = 'Your Squirrels now bear Worthy Sacrifice, but you no longer start battles with a free Squirrel in hand.';
    } else if (optId === 'mild_starting_bones') {
      const nextBones = (startingBonesRef.current ?? startingBones) + 2;
      startingBonesRef.current = nextBones;
      setStartingBones(nextBones);
      const nextDebt = flockScaleDebtBattlesRef.current + 1;
      flockScaleDebtBattlesRef.current = nextDebt;
      setFlockScaleDebtBattles(nextDebt);
      msg = 'You gain +2 starting Bones, but your next battle begins at -2 on the Blood Gauge.';
    } else if (optId === 'mild_hardy_squirrels') {
      const nextBonus = flockSquirrelHealthBonusRef.current + 1;
      flockSquirrelHealthBonusRef.current = nextBonus;
      setFlockSquirrelHealthBonus(nextBonus);
      const lostBlood = totalOverkillDamage || 0;
      setTotalOverkillDamage(0);
      msg = `Your Squirrels gain +1 Health for the rest of the run${lostBlood > 0 ? `, draining all ${lostBlood} oz of your Overkill Blood.` : '.'}`;
    } else if (optId === 'mild_sharpen_claws') {
      const pickRandomIndices = (count: number) => {
        const pool = masterDeck.map((_, idx) => idx);
        const out = new Set<number>();
        while (out.size < Math.min(count, pool.length)) {
          out.add(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        }
        return out;
      };
      const buffed = pickRandomIndices(2);
      const drained = pickRandomIndices(2);
      nextDeck = masterDeck.map((c, idx) => ({
        ...c,
        attack: (c.attack || 0) + (buffed.has(idx) ? 1 : 0),
        health: drained.has(idx) ? Math.max(1, (c.health || 1) - 1) : (c.health || 1),
      }));
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      msg = 'Two creatures in your deck gain +1 Attack, while two lose 1 Health (min 1).';
    } else if (optId === 'mild_thick_hide') {
      const poolA = masterDeck.map((_, idx) => idx);
      const buffed = new Set<number>();
      while (buffed.size < Math.min(2, poolA.length)) {
        buffed.add(poolA.splice(Math.floor(Math.random() * poolA.length), 1)[0]);
      }
      const attackPool = masterDeck.map((c, idx) => ((c.attack || 0) > 0 ? idx : -1)).filter(idx => idx >= 0);
      const dulledIdx = attackPool.length > 0 ? attackPool[Math.floor(Math.random() * attackPool.length)] : -1;
      nextDeck = masterDeck.map((c, idx) => ({
        ...c,
        health: (c.health || 1) + (buffed.has(idx) ? 2 : 0),
        attack: idx === dulledIdx ? Math.max(0, (c.attack || 0) - 1) : (c.attack || 0),
      }));
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      msg = 'Two creatures in your deck gain +2 Health, while one loses 1 Attack (min 0).';
    } else if (optId === 'mild_barbed_pact') {
      const eligible = masterDeck.map((c, idx) => (!(c.sigils || []).includes('Sharp Quills') ? idx : -1)).filter(idx => idx >= 0);
      const pool = eligible.length > 0 ? [...eligible] : masterDeck.map((_, idx) => idx);
      const chosen = new Set<number>();
      while (chosen.size < Math.min(2, pool.length)) {
        chosen.add(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      }
      nextDeck = masterDeck.map((c, idx) => {
        if (!chosen.has(idx)) return c;
        const sigs = [...(c.sigils || [])];
        if (!sigs.includes('Sharp Quills')) sigs.push('Sharp Quills');
        return { ...c, health: Math.max(1, (c.health || 1) - 1), sigils: sigs };
      });
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      msg = 'Two creatures in your deck gain Barbed Hide, each paying 1 Health (min 1).';
    } else if (optId === 'mild_digger_tithe') {
      const eligible = masterDeck.map((c, idx) => (!(c.sigils || []).includes('Bone Digger') ? idx : -1)).filter(idx => idx >= 0);
      const pool = eligible.length > 0 ? [...eligible] : masterDeck.map((_, idx) => idx);
      const chosen = new Set<number>();
      while (chosen.size < Math.min(2, pool.length)) {
        chosen.add(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      }
      nextDeck = masterDeck.map((c, idx) => {
        if (!chosen.has(idx)) return c;
        const sigs = [...(c.sigils || [])];
        if (!sigs.includes('Bone Digger')) sigs.push('Bone Digger');
        return { ...c, sigils: sigs };
      });
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      const heldSlots = items.map((it, idx) => (it ? idx : -1)).filter(idx => idx >= 0);
      let lostRelic = false;
      if (heldSlots.length > 0) {
        const dropSlot = heldSlots[Math.floor(Math.random() * heldSlots.length)];
        setItems(prev => prev.map((it, idx) => (idx === dropSlot ? null : it)));
        lostRelic = true;
      }
      msg = `Two creatures in your deck gain Grave Digger${lostRelic ? ', and one of your Relics crumbles to dust.' : '.'}`;
    }

    triggerSfx('sacrifice');
    setModalAlert({
      title: 'THE FLOCK FED',
      message: msg,
      isWin: true,
      btnText: 'Leave the Pen',
      onAction: () => {
        setModalAlert(null);
        setIsEventBusy(false);
        returnToMap(nextDeck);
      },
    });
  };

  const confirmFlockDeckRemovals = () => {
    if (flockRemovalSelectedIds.length !== flockPendingRemovals) return;
    setIsEventBusy(true);
    const removeSet = new Set(flockRemovalSelectedIds);
    const nextDeck = masterDeck.filter(c => !c.id || !removeSet.has(c.id));
    setMasterDeck(nextDeck);
    masterDeckRef.current = nextDeck;
    setFlockPendingRemovals(0);
    setFlockRemovalSelectedIds([]);
    triggerSfx('sacrifice');
    setModalAlert({
      title: 'OFFERING ACCEPTED',
      message: `${removeSet.size} creature${removeSet.size === 1 ? '' : 's'} culled from your deck. Your next 2 battles begin at -2 on the Blood Gauge.`,
      isWin: true,
      btnText: 'Leave the Pen',
      onAction: () => {
        setModalAlert(null);
        setIsEventBusy(false);
        returnToMap(nextDeck);
      },
    });
  };

  // --- Totem Carvings Event ---
  const initTotemCarving = () => {
    clearEventTimers();
    setIsEventBusy(false);
    setCarvingPickedTribe(null);
    setCarvingSummonedCard(null);
    const allTribes: Tribe[] = ["Reptile", "Insect", "Avian", "Canine", "Hooved", "Vermin"];
    const shuffled = seededShuffle(allTribes, getEventRng('carving:tribes'));
    setCarvingTribes(shuffled.slice(0, 3));
    setScreen('EVENT_TOTEM_CARVING');
  };

  const claimCarvingTribe = (tribe: Tribe) => {
    if (isEventBusy) return;
    setIsEventBusy(true);
    setCarvingPickedTribe(tribe);
    setCarvingSummonedCard(null);

    const pool = EVENT_CARD_POOL.filter(c => cardMatchesTribe(c, tribe));
    const carvingRng = getEventRng(`carving:pick:${tribe}`);
    const chosen = applyBloodFamineIfActive(cloneCard(pool[Math.floor(carvingRng() * pool.length)]));
    const nextDeck = [...masterDeck, chosen];
    triggerSfx('needle_stitch');

    // Beat 1 (480ms): Summoned creature materializes beneath the chosen hanging patch
    scheduleEventTimer(() => {
      setCarvingSummonedCard(chosen);
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      triggerSfx('play');
    }, 480);

    // Beat 2 (3200ms): Pause so player sees the thread draw and woven creature before modal opens
    scheduleEventTimer(() => {
      setModalAlert({
        title: "THREAD WOVEN",
        eyebrow: "◆ Sinew & Spool ◆",
        previewCard: chosen,
        message: `The stitched ${tribe} crest summoned ${getCardDisplayName(chosen.name)}${chosen.sigils?.length ? ` (${chosen.sigils.map(getSigilDisplayName).join(', ')})` : ''} to join your deck.`,
        isWin: true,
        btnText: "Proceed",
        onAction: () => {
          setModalAlert(null);
          setCarvingPickedTribe(null);
          setCarvingSummonedCard(null);
          setIsEventBusy(false);
          returnToMap(nextDeck);
        }
      });
    }, 3200);
  };

  // --- Costly Bargain Event ---
  const initCostBargain = () => {
    clearEventTimers();
    setIsEventBusy(false);
    setCostBargainPickedType(null);
    setCostBargainRevealedCard(null);
    const allCosts: Array<'1 Blood' | '2 Blood' | '3 Blood' | 'Bones'> = ['1 Blood', '2 Blood', '3 Blood', 'Bones'];
    const shuffled = seededShuffle(allCosts, getEventRng('cost:types'));
    setCostChoices(shuffled.slice(0, 3));
    setScreen('EVENT_COST_BARGAIN');
  };

  const claimCostBargain = (type: '1 Blood' | '2 Blood' | '3 Blood' | 'Bones') => {
    if (isEventBusy) return;
    setIsEventBusy(true);
    setCostBargainPickedType(type);
    setCostBargainRevealedCard(null);

    let pool = EVENT_CARD_POOL;
    if (type === '1 Blood') pool = EVENT_CARD_POOL.filter(c => c.cost === 1);
    else if (type === '2 Blood') pool = EVENT_CARD_POOL.filter(c => c.cost === 2);
    else if (type === '3 Blood') pool = EVENT_CARD_POOL.filter(c => c.cost === 3);
    else if (type === 'Bones') pool = EVENT_CARD_POOL.filter(c => (c.boneCost || 0) > 0);

    const costRng = getEventRng(`cost:pick:${type}`);
    const card = applyBloodFamineIfActive(cloneCard(pool[Math.floor(costRng() * pool.length)]));
    const nextDeck = [...masterDeck, card];
    triggerSfx('draw');

    // Beat 1 (420ms): Wax seal cracks and card flips face-up on the counter
    scheduleEventTimer(() => {
      setCostBargainRevealedCard(card);
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      triggerSfx('play');
    }, 420);

    // Beat 2 (1900ms): Pause so player sees the pilfered creature before modal opens
    scheduleEventTimer(() => {
      setModalAlert({
        title: "BARGAIN SEALED",
        message: `The Merchant stirs but does not wake. You pocketed a ${getCardDisplayName(card.name)}.`,
        isWin: true,
        btnText: "Proceed",
        onAction: () => {
          setModalAlert(null);
          setCostBargainPickedType(null);
          setCostBargainRevealedCard(null);
          setIsEventBusy(false);
          returnToMap(nextDeck);
        }
      });
    }, 1900);
  };

  // --- Bone Lord Event ---
  const initBoneLord = () => {
    clearEventTimers();
    setIsEventBusy(false);
    setBoneLordSelectedIdx(null);
    setBoneLordAnimPhase('idle');
    setBoneLordStageData(null);
    setScreen('EVENT_BONE_LORD');
  };

  const confirmBoneLordOffering = () => {
    if (isEventBusy || boneLordSelectedIdx === null) return;
    setIsEventBusy(true);

    const targetIdx = boneLordSelectedIdx;
    const card = masterDeck[targetIdx];
    if (!card) {
      setIsEventBusy(false);
      return;
    }
    const isGoat = card.name === "Black Goat";
    const bonus = isGoat ? 3 : 1;

    const nextDeck = masterDeck.filter((_, idx) => idx !== targetIdx);
    const newStartingBones = (startingBonesRef.current !== undefined ? startingBonesRef.current : startingBones) + bonus;

    setBoneLordStageData({ card, bonus });
    setBoneLordAnimPhase('offering');
    triggerSfx('sacrifice');

    // Beat 1 (880ms): Offering turns to ash and bone tokens rise from the ossuary jaws
    scheduleEventTimer(() => {
      setBoneLordAnimPhase('blessed');
      setStartingBones(newStartingBones);
      startingBonesRef.current = newStartingBones;
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      triggerSfx('bone');
    }, 880);

    // Beat 2 (2200ms): Pause on the glowing Bone Boon medallion before modal opens
    scheduleEventTimer(() => {
      setModalAlert({
        title: "THE BONE LORD REJOICES",
        message: isGoat
          ? "The Lord of Bones greedily accepts the Black Goat, bestowing a Miracle (+3 Starting Bones permanently)."
          : `The Bone Lord accepts ${getCardDisplayName(card.name)}, bestowing a Blessing (+1 Starting Bone permanently).`,
        isWin: true,
        btnText: "Accept Favor",
        onAction: () => {
          setModalAlert(null);
          setBoneLordSelectedIdx(null);
          setBoneLordAnimPhase('idle');
          setBoneLordStageData(null);
          setIsEventBusy(false);
          returnToMap(nextDeck);
        }
      });
    }, 2200);
  };

  // --- Mycologists Event ---
  const initMycologists = () => {
    clearEventTimers();
    setIsEventBusy(false);
    setMycoSelectedIndices([]);
    setMycoAnimPhase('idle');
    setMycoStageCards(null);

    const counts: Record<string, number> = {};
    masterDeck.forEach(c => {
      counts[c.name] = (counts[c.name] || 0) + 1;
    });

    const hasDuplicates = Object.values(counts).some(cnt => cnt >= 2);
    setMycoHasDuplicates(hasDuplicates);

    if (!hasDuplicates && masterDeck.length > 0) {
      // Find player's highest power card currently in decklist
      const highestPowerCard = masterDeck.reduce((best, c) => {
        const cPow = c.attack || 0;
        const bestPow = best.attack || 0;
        if (cPow > bestPow) return c;
        if (cPow === bestPow && (c.health || 0) > (best.health || 0)) return c;
        return best;
      }, masterDeck[0]);

      // The duplicate card given by the Mycologist always clones the original stats/sigils of the card, not current stats/sigils
      const originalTemplate = ALL_CARD_LOOKUP[highestPowerCard.name] || MAIN_DECK_POOL.find(p => p.name === highestPowerCard.name) || highestPowerCard;
      setMycoOfferedCard(cloneCard(originalTemplate));
    } else {
      setMycoOfferedCard(null);
    }

    setScreen('EVENT_MYCOLOGIST');
  };

  const startMycologistEvent = initMycologists;

  const claimMycologistDuplicate = () => {
    if (isEventBusy || !mycoOfferedCard) return;
    setIsEventBusy(true);

    const offered = mycoOfferedCard;
    const originalTemplate = ALL_CARD_LOOKUP[offered.name] || MAIN_DECK_POOL.find(p => p.name === offered.name) || offered;
    const clone = cloneCard(originalTemplate);
    const nextDeck = [...masterDeck, clone];
    setMasterDeck(nextDeck);
    masterDeckRef.current = nextDeck;
    triggerSfx('play');

    setModalAlert({
      title: "TWIN CREATURE ADDED",
      message: `The Weaver stuffed a twin of ${getCardDisplayName(offered.name)} into your deck!`,
      isWin: true,
      btnText: "Venture Onwards",
      onAction: () => {
        setModalAlert(null);
        setIsEventBusy(false);
        setMycoOfferedCard(null);
        returnToMap(nextDeck);
      }
    });
  };

  const confirmMycologistCombine = () => {
    if (isEventBusy || mycoSelectedIndices.length !== 2) return;
    setIsEventBusy(true);

    const card1 = masterDeck[mycoSelectedIndices[0]];
    const card2 = masterDeck[mycoSelectedIndices[1]];
    if (!card1 || !card2 || card1.name !== card2.name) {
      setIsEventBusy(false);
      return;
    }

    const targets = [...mycoSelectedIndices];

    const fused = cloneCard(card1);
    fused.attack = (card1.attack || 0) + (card2.attack || 0);
    fused.health = card1.health + card2.health;
    const sigils = [...card1.sigils];
    card2.sigils.forEach(s => { if (!sigils.includes(s)) sigils.push(s); });
    fused.sigils = sigils;
    fused.isMycologistCombined = true;

    const nextDeck = masterDeck.filter((_, idx) => !targets.includes(idx));
    nextDeck.push(fused);

    setMycoStageCards({ twin1: card1, twin2: card2, fused });
    setMycoAnimPhase('sewing');
    triggerSfx('weaver_stitch');

    // Beat 1 (0 -> 2050ms): Guide threads hook Twin I & II, bisecting shear slices down the center,
    // ornate bone needle whip-stitches 5 arterial sutures, and final knot cinches the fused vessel shut
    scheduleEventTimer(() => {
      setMycoAnimPhase('woven');
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      triggerSfx('bell');
    }, 2050);

    // Beat 2 (2050 -> 3450ms): Fused abomination pulses with its glowing suture scar on the loom before modal appears
    scheduleEventTimer(() => {
      setModalAlert({
        title: "FUSED IN SANGUINE WEB",
        message: `The Weaver bound ${getCardDisplayName(card1.name)} and ${getCardDisplayName(card2.name)} into an abomination of exceptional might!`,
        isWin: true,
        btnText: "Leave Weaver",
        onAction: () => {
          setModalAlert(null);
          setMycoSelectedIndices([]);
          setMycoAnimPhase('idle');
          setMycoStageCards(null);
          setIsEventBusy(false);
          returnToMap(nextDeck);
        }
      });
    }, 3450);
  };

  const initGoobert = () => {
    clearEventTimers();
    setIsEventBusy(false);
    setGoobertStamping(false);
    setGoobertSelectedIdx(null);
    setGoobertStampedCard(null);
    setGoobertOriginalSnapshot(null);
    setScreen('EVENT_GOOBERT');
  };

  const confirmGoobertClone = () => {
    if (isEventBusy || goobertSelectedIdx === null) return;
    setIsEventBusy(true);

    const original = masterDeck[goobertSelectedIdx];
    if (!original) {
      setIsEventBusy(false);
      return;
    }

    setGoobertOriginalSnapshot(original);
    setGoobertStampedCard(null);
    setGoobertStamping(true);
    triggerSfx('stamp_press');

    const clone = applyBloodFamineIfActive(cloneCard(original));
    clone.isGoobertClone = true;
    clone.id = `goobert-${Date.now()}`;

    const goobertRng = getEventRng(`goobert:stamp:${original.name}`);
    const mutated = goobertRng() < 0.5;
    let desc = `The Press did indeed Stamp a pristine ${getCardDisplayName(original.name)}!`;

    if (mutated) {
      if (goobertRng() < 0.5) {
        const delta = goobertRng() < 0.5 ? 1 : -1;
        clone.attack = Math.max(0, (clone.attack || 0) + delta);
        desc = `The Begotten slammed the Press shut. The Stamped ${getCardDisplayName(original.name)}'s attack shifted by ${delta > 0 ? '+1' : '-1'}.`;
      } else {
        const pool = Object.keys(SIGIL_MAPPING).filter(s => s !== 'Amorphous');
        clone.sigils = [pool[Math.floor(goobertRng() * pool.length)]];
        desc = `The Begotten's carelessness cut ${getCardDisplayName(original.name)}'s crest in the Press, he Stamped it with ${clone.sigils[0]} to "compensate!"`;
      }
    }

    const nextDeck = [...masterDeck, clone];

    // Beat 1 (860ms): Swap blank plate for stamped clone mid-clamp (keep masterDeck untouched until reveal)
    scheduleEventTimer(() => {
      setGoobertStampedCard(clone);
      triggerSfx('play');
    }, 860);

    // Beat 2 (1860ms): Platen finishes lifting after 1s hold, cards unsquish into view
    scheduleEventTimer(() => {
      setGoobertStamping(false);
    }, 1860);

    // Beat 3 (3150ms): Commit stamped clone to masterDeck only once the reveal modal opens
    scheduleEventTimer(() => {
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      setModalAlert({
        title: "THE BEGOTTEN SNEERS",
        message: desc,
        isWin: true,
        btnText: "VENTURE ONWARD",
        onAction: () => {
          setModalAlert(null);
          setGoobertSelectedIdx(null);
          setGoobertStampedCard(null);
          setGoobertOriginalSnapshot(null);
          setIsEventBusy(false);
          returnToMap(nextDeck);
        }
      });
    }, 3150);
  };

  // --- Cave Trials Event ---
    const initCaveTrial = () => {
      clearEventTimers();
      setIsEventBusy(false);
      const trialTypes = ['Trial of Bones', 'Trial of Blood', 'Trial of Power', 'Trial of Health', 'Trial of Wisdom', 'Trial of Kin'];
      const chosen = seededShuffle(trialTypes, getEventRng('cave:trials')).slice(0, 3);
      setCaveTrials(chosen);
      setCaveSelectedTrial(null);
      setCaveDrawnCards([]);
      setCaveRevealCount(0);
      setCaveVerdictReady(false);
      setCaveShowRewards(false);
      setCavePassed(false);
      setCaveRewardCards([]);
      setCaveSelectedRewardIdx(null);
      setScreen('EVENT_CAVE_TRIAL');
    };

  const CAVE_TRIAL_RULES: Record<
    string,
    { requirement: string; evaluate: (drawn: CardDef[]) => { passed: boolean; detail: string } }
  > = {
    'Trial of Bones': {
      requirement: 'Combined Bone Cost ≥ 5',
      evaluate: (drawn) => {
        const total = drawn.reduce((acc, c) => acc + (c.boneCost || 0), 0);
        return { passed: total >= 5, detail: `Total Bone Cost: ${total} / 5` };
      },
    },
    'Trial of Blood': {
      requirement: 'Combined Blood Cost ≥ 4',
      evaluate: (drawn) => {
        const total = drawn.reduce((acc, c) => acc + (c.cost || 0), 0);
        return { passed: total >= 4, detail: `Total Blood Cost: ${total} / 4` };
      },
    },
    'Trial of Power': {
      requirement: 'Combined Attack ≥ 4',
      evaluate: (drawn) => {
        const total = drawn.reduce((acc, c) => acc + (c.attack || 0), 0);
        return { passed: total >= 4, detail: `Total Attack: ${total} / 4` };
      },
    },
    'Trial of Health': {
      requirement: 'Combined Health ≥ 6',
      evaluate: (drawn) => {
        const total = drawn.reduce((acc, c) => acc + (c.health || 0), 0);
        return { passed: total >= 6, detail: `Total Health: ${total} / 6` };
      },
    },
    'Trial of Wisdom': {
      requirement: 'Combined Sigils ≥ 3',
      evaluate: (drawn) => {
        const total = drawn.reduce((acc, c) => acc + (c.sigils?.length || 0), 0);
        return { passed: total >= 3, detail: `Total Sigils: ${total} / 3` };
      },
    },
    'Trial of Kin': {
      requirement: '2+ Drawn Cards Share a Tribe',
      evaluate: (drawn) => {
        const tribes = drawn.map(c => c.class).filter(cl => cl !== 'No Class' && cl !== 'ALL Classes');
        const counts = new Map<string, number>();
        tribes.forEach(cl => counts.set(cl, (counts.get(cl) || 0) + 1));
        const matched = Array.from(counts.entries()).find(([, n]) => n >= 2);
        return {
          passed: Boolean(matched),
          detail: matched ? `Matched Tribe: ${matched[0]} (${matched[1]})` : 'No Matching Tribe',
        };
      },
    },
  };

  const evaluateCaveTrial = (trialName: string) => {
    if (isEventBusy || caveSelectedTrial) return;
    clearEventTimers();
    setIsEventBusy(true);
    setCaveSelectedTrial(trialName);
    const caveRng = getEventRng(`cave:eval:${trialName}`);
    const shuffled = seededShuffle(masterDeck, caveRng);
    const drawn = shuffled.slice(0, 3);
    setCaveDrawnCards(drawn);
    setCaveRevealCount(0);
    setCaveVerdictReady(false);
    setCaveShowRewards(false);
    setCaveRewardCards([]);
    setCaveSelectedRewardIdx(null);

    const rule = CAVE_TRIAL_RULES[trialName];
    const passed = rule ? rule.evaluate(drawn).passed : false;
    setCavePassed(passed);

    const rewards: CardDef[] = [];
    if (passed) {
      const sigilPool = Object.keys(SIGIL_MAPPING).filter(s => s !== 'Amorphous');
      while (rewards.length < 3) {
        const base = cloneCard(EVENT_CARD_POOL[Math.floor(caveRng() * EVENT_CARD_POOL.length)]);
        const extraSigil = sigilPool[Math.floor(caveRng() * sigilPool.length)];
        if (!base.sigils.includes(extraSigil)) base.sigils.push(extraSigil);
        rewards.push(base);
      }
    }

    // Stagger each witness card draw with cardstock foley
    drawn.forEach((_, idx) => {
      scheduleEventTimer(() => {
        setCaveRevealCount(idx + 1);
        triggerSfx('draw');
      }, 180 + idx * 240);
    });

    // Slam verdict + rewards after the final card lands
    const verdictDelay = 180 + Math.max(1, drawn.length) * 240 + 260;
    scheduleEventTimer(() => {
      setCaveVerdictReady(true);
      if (passed) {
        setCaveRewardCards(rewards);
        triggerSfx('victory');
        // Let the player clearly see their 3 winning witnesses before revealing the 3 blessed rewards
        scheduleEventTimer(() => {
          setCaveShowRewards(true);
          triggerSfx('draw');
        }, 1450);
      } else {
        triggerSfx('defeat');
      }
    }, verdictDelay);
  };

  // --- Card Choice Event ---
  const initCardChoice = (isRare: boolean = false) => {
    const pool = isRare && RARE_CARD_POOL.length >= 3 ? RARE_CARD_POOL : EVENT_CARD_POOL;
    const choiceRng = getEventRng(`choice:${isRare ? 'rare' : 'std'}`);
    const picks: CardDef[] = [];
    const used = new Set<string>();
    while (picks.length < 3) {
      const c = cloneCard(pool[Math.floor(choiceRng() * pool.length)]);
      if (!used.has(c.name)) {
        used.add(c.name);
        picks.push(c);
      }
    }
    setChoiceIsRare(isRare);
    setChoiceCards(picks);
    setChoiceSelectedIdx(null);
    setChoiceRerollsLeft(1);
    setChoiceDealGen(prev => prev + 1);
    setScreen('EVENT_CARD_CHOICE');
  };

  const rerollCardChoice = () => {
    if (choiceRerollsLeft <= 0) return;
    setChoiceRerollsLeft(prev => prev - 1);
    const pool = choiceIsRare && RARE_CARD_POOL.length >= 3 ? RARE_CARD_POOL : EVENT_CARD_POOL;
    const rerollRng = getEventRng(`choice:reroll:${choiceIsRare ? 'rare' : 'std'}:${choiceDealGen}`);
    const picks: CardDef[] = [];
    const used = new Set<string>();
    while (picks.length < 3) {
      const c = cloneCard(pool[Math.floor(rerollRng() * pool.length)]);
      if (!used.has(c.name)) {
        used.add(c.name);
        picks.push(c);
      }
    }
    setChoiceCards(picks);
    setChoiceSelectedIdx(null);
    setChoiceDealGen(prev => prev + 1);
    triggerSfx('play');
  };

  // --- Woodcarver Totem Event ---
  const initBuildTotem = () => {
    clearEventTimers();
    setIsEventBusy(false);
    setEffigyStitchingAnim(false);
    setIsTotemFadingOut(false);
    setTotemChoicesHidden(false);
    setTotemStage('REWARD');
    setSelectedTotemRewardIdx(null);
    setHoveredTotemRewardIdx(null);
    setAssemblyHeadIdx(null);
    setAssemblyBodyIdx(null);

    const tribes: Tribe[] = ["Reptile", "Insect", "Avian", "Canine", "Hooved", "Vermin"];
    const BANNED_TOTEM_SIGILS = new Set([
      'Amorphous',
      'Omnistrike',
      'Shadow',
      'Tidal Lock',
      'Made of Stone',
      'Blood Moon'
    ]);
    const sigils = Object.keys(SIGIL_MAPPING).filter(s => !BANNED_TOTEM_SIGILS.has(s));

    const totemRng = getEventRng('totem:pieces');
    const choices: Array<{ type: 'head' | 'body'; value: string }> = [];
    while (choices.length < 3) {
      const isHead = totemRng() < 0.5;
      const val = isHead ? tribes[Math.floor(totemRng() * tribes.length)] : sigils[Math.floor(totemRng() * sigils.length)];
      if (!choices.some(c => c.type === (isHead ? 'head' : 'body') && c.value === val)) {
        choices.push({ type: isHead ? 'head' : 'body', value: val });
      }
    }
    setTotemRewardChoices(choices);
    setScreen('EVENT_BUILD_TOTEM');
  };

  // --- Dev Console Actions ---
  const handleDevForce = (type: string) => {
    let devDeckOverride: CardDef[] | undefined;
    if (masterDeck.length === 0) {
      const fromDraft = draftPlayerDeck.filter(c => c.name !== 'Trade Pelt');
      const seeded = fromDraft.length > 0
        ? fromDraft.map(c => cloneCard(c, ouroborosBuffs))
        : [
            cloneCard(ALL_CARD_LOOKUP['Stoat']),
            cloneCard(ALL_CARD_LOOKUP['Bullfrog']),
            cloneCard(ALL_CARD_LOOKUP['Wolf']),
            cloneCard(ALL_CARD_LOOKUP['Cat']),
            cloneCard(ALL_CARD_LOOKUP['Warren']),
          ];
      setMasterDeck(seeded);
      masterDeckRef.current = seeded;
      devDeckOverride = seeded;
    }

    setScreen('DUEL');
    addLog(`[DEV] Overriding sequence -> ${type.toUpperCase()}`);
    if (type === 'combat') {
      startNextDuel(false, devDeckOverride);
    } else if (type === 'boss' || type === 'boss-zealot') {
      startNextDuel('Zealot', devDeckOverride, undefined, { isDevSandboxBoss: true });
    } else if (type === 'boss-goobert') {
      startNextDuel('The Begotten', devDeckOverride, undefined, { isDevSandboxBoss: true });
    } else if (type === 'boss-bonelord') {
      startNextDuel('BoneLord', devDeckOverride, undefined, { isDevSandboxBoss: true });
    } else if (type === 'boss-woodcarver') {
      startNextDuel('The Weaver', devDeckOverride, undefined, { isDevSandboxBoss: true });
    }
    else if (type === 'items') startItemEvent();
    else if (type === 'campfire') initCampfire();
    else if (type === 'altar') initAltar();
    else if (type === 'anvil') initAnvil();
    else if (type === 'flock') initFlock();
    else if (type === 'carving') initTotemCarving();
    else if (type === 'cost') initCostBargain();
    else if (type === 'choice') initCardChoice();
    else if (type === 'bonelord') initBoneLord();
    else if (type === 'mycologist') initMycologists();
    else if (type === 'goobert') initGoobert();
    else if (type === 'cave') initCaveTrial();
    else if (type === 'totem') initBuildTotem();
  };

  const handleDevJumpAct = (targetAct: 1 | 2 | 3 | 4) => {
    const mapOpts = {
      seed: runSeedRef.current || undefined,
      allEliteRow2: activeVowsRef.current.includes('all_elite_row2'),
      forcedHand: activeVowsRef.current.includes('forced_hand'),
    };
    const currentDeckSize = masterDeckRef.current.length || masterDeck.length;
    const nextMap = generateActMap(targetAct, getBossForAct(targetAct, mapOpts.seed), currentDeckSize, mapOpts);
    setStage(targetAct);
    setActMap(nextMap);
    actMapRef.current = nextMap;
    setCurrentStageName(nextMap.actTitle);
    triggerSfx('draw');
    addLog(`[DEV] Jumped to Act ${targetAct}: ${nextMap.actTitle}.`);
    setActCutscene(targetAct);
    setScreen('EVENT_CROSSROADS');
  };

  const handleDevNewHand = () => {
    let sourcePool = masterDeck;
    if (sourcePool.length === 0) {
      sourcePool = [
        cloneCard(ALL_CARD_LOOKUP["Stoat"]),
        cloneCard(ALL_CARD_LOOKUP["Bullfrog"]),
        cloneCard(ALL_CARD_LOOKUP["Wolf"]),
        cloneCard(ALL_CARD_LOOKUP["Cat"]),
        cloneCard(ALL_CARD_LOOKUP["Warren"]),
      ];
      setMasterDeck(sourcePool);
    }

    const shuffled = sourcePool
      .map(c => applyPlayerTotem(cloneCard(c, ouroborosBuffs), activeTotem))
      .sort(() => Math.random() - 0.5);

    const newHand: CardDef[] = [applyPlayerTotem(cloneCard(TOKEN_SQUIRREL, ouroborosBuffs), activeTotem)];
    const oneBloodIdx = shuffled.findIndex(c => c.cost === 1);
    if (oneBloodIdx !== -1) {
      newHand.push(transformAmorphous(shuffled.splice(oneBloodIdx, 1)[0]));
    }
    while (newHand.length < 4 && shuffled.length > 0) {
      newHand.push(transformAmorphous(shuffled.pop()!));
    }

    setHand(newHand);
    setDeck(shuffled);
    setSelectedHandIndex(null);
    setBackupState(null);
    setPhase('PLAY');
    triggerSfx('draw');
    addLog("[DEV] Hand flushed: fresh full 4-card hand dealt from Master Deck.");
  };

  // --- Card Renderer with Full Animations ---
  const renderCard = (card: CardDef | null, options?: RenderCardOptions) => {
    const laneIdx = options?.laneIndex;
    const isPlayerCard = !options?.isOpponent;
    const evolveMatch =
      laneIdx !== undefined
        ? evolvingCards.find(e => e.isPlayer === isPlayerCard && e.lane === laneIdx)
        : undefined;
    return (
      <CardView
        card={card}
        options={options}
        screen={screen}
        phase={phase}
        activeTotem={activeTotem}
        bossTotem={bossTotem}
        playerBoard={playerBoard}
        enemyBoard={enemyBoard}
        evolvingCards={evolvingCards}
        lateralMovements={lateralMovements}
        summonedCardIds={summonedCardIds}
        evolvePhase={evolveMatch?.phase ?? null}
        isSummoningFlag={card?.id ? summonedCardIds.has(card.id) : false}
        lateralDeltaVal={card?.id ? lateralMovements[card.id] : undefined}
        BASE={BASE}
        getCardAttack={getCardAttack}
        hasMoreSigilsThanOriginal={hasMoreSigilsThanOriginal}
        isCardNamed={isCardNamed}
        isLeftFacingCard={isLeftFacingCard}
        setSigilDetailModal={setSigilDetailModal}
      />
    );
  };

    return (
      <div
        id="game-viewport"
        style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        overflow: 'hidden',
        backgroundColor: '#000',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
        <style>{`* { scrollbar-width: none !important; -ms-overflow-style: none !important; } *::-webkit-scrollbar { display: none !important; }`}</style>
        {/* Secret 5-Tap Trigger */}
        <div
          onClick={handleSecretDevTap}
          className="fixed top-0 left-0 w-14 h-14 z-[9999] cursor-default select-none pointer-events-auto"
        />
        <div
          id="game-container"
          ref={gameContainerRef}
        style={{
          width: 1280,
          height: 720,
          transform: `scale(${canvasScale})`,
          transformOrigin: 'center center',
          flexShrink: 0,
          overflow: 'hidden',
          position: 'relative',
          backgroundColor: '#140e0a',
          visibility: actCutscene !== null ? 'hidden' : 'visible',
        }}
      >
        <style>{`
            /* Occult Billowing Smoke: Multi-Tiered Organic Cloud Motion */
            @keyframes smokeBankRollInLeft {
              0% { transform: translateX(-100%) scale(0.92); opacity: 0; }
              35% { opacity: 0.95; }
              100% { transform: translateX(0%) scale(1); opacity: 1; }
            }
            @keyframes smokeBankRollInRight {
              0% { transform: translateX(100%) scale(0.92); opacity: 0; }
              35% { opacity: 0.95; }
              100% { transform: translateX(0%) scale(1); opacity: 1; }
            }
            @keyframes smokePuffSwirlIn {
              0% { transform: scale(0.4) rotate(-30deg); opacity: 0; }
              60% { opacity: 0.9; }
              100% { transform: scale(1) rotate(0deg); opacity: 1; }
            }

            @keyframes smokeBankDisperseLeft {
              0% { transform: translateX(0%) scale(1) translateY(0); opacity: 1; }
              50% { opacity: 0.85; }
              100% { transform: translateX(-90%) scale(1.15) translateY(-30px); opacity: 0; }
            }
            @keyframes smokeBankDisperseRight {
              0% { transform: translateX(0%) scale(1) translateY(0); opacity: 1; }
              50% { opacity: 0.85; }
              100% { transform: translateX(90%) scale(1.15) translateY(-30px); opacity: 0; }
            }
            @keyframes smokePuffSwirlOut {
              0% { transform: scale(1) rotate(0deg); opacity: 1; }
              100% { transform: scale(1.4) rotate(45deg) translateY(-40px); opacity: 0; }
            }

            @keyframes smokeSootVeilIn {
              0% { opacity: 0; }
              60% { opacity: 0.6; }
              100% { opacity: 0.98; }
            }
            @keyframes smokeSootVeilOut {
              0% { opacity: 0.98; }
              40% { opacity: 0.6; }
              100% { opacity: 0; }
            }

            @keyframes smokeEmberDrift {
              0% { transform: translateY(20px) scale(0.8); opacity: 0; }
              30% { opacity: 1; }
              100% { transform: translateY(-40px) scale(1.2); opacity: 0; }
            }
          @keyframes deckDrawBreathing {
            0%, 100% {
              filter: drop-shadow(0 0 1px rgba(244, 198, 108, 0.9)) drop-shadow(0 0 6px rgba(217, 149, 52, 0.65)) drop-shadow(0 0 14px rgba(180, 83, 9, 0.4));
            }
            50% {
              filter: drop-shadow(0 0 1.5px rgba(254, 232, 168, 1)) drop-shadow(0 0 10px rgba(245, 188, 86, 0.9)) drop-shadow(0 0 22px rgba(196, 98, 22, 0.62));
            }
          }
          .animate-deck-glow {
            animation: deckDrawBreathing 3.4s ease-in-out infinite;
          }
          @keyframes menuFadeIn {
            0% { opacity: 0; }
            100% { opacity: 1; }
          }
          @keyframes menuFadeOut {
              0% { opacity: 1; }
              100% { opacity: 0; }
            }
            .animate-menu-fade-in {
              animation: menuFadeIn 0.2s ease-out forwards;
            }
            .animate-menu-fade-out {
              animation: menuFadeOut 0.2s ease-in forwards;
              pointer-events: none;
            }
          @keyframes splashOccultPulse {
          0%, 100% {
            opacity: 0.78;
          }
          50% {
            opacity: 1;
          }
        }
        @keyframes splashPentagramRotate {
          0%, 100% { transform: rotate(0deg) scale(1); opacity: 0.28; }
          50% { transform: rotate(5deg) scale(1.03); opacity: 0.42; }
        }
        @keyframes splashCandleBreath {
          0%, 100% { transform: scale(1); opacity: 0.4; }
          50% { transform: scale(1.06); opacity: 0.65; }
        }
        .animate-occult-pulse {
          text-shadow: 0 0 14px rgba(239, 68, 68, 0.75), 0 0 28px rgba(185, 28, 28, 0.5);
          will-change: opacity;
          animation: splashOccultPulse 4.5s ease-in-out infinite;
        }
        .animate-candle-breath {
          animation: splashCandleBreath 6s ease-in-out infinite;
        }
        .animate-pentagram-rotate {
          animation: splashPentagramRotate 16s ease-in-out infinite;
        }
      }
        `}</style>

        {/* Volumetric Occult Smoke Cloud & Consecutive Battle Transition Overlays */}
        <SmokeTransitionOverlay phase={smokePhase} />
        <BattleTransitionOverlay phase={battleWipePhase} />

        {/* Active Stage Screen Container */}
        <div
          ref={screenStageRef}
          data-archive-open={archiveModalTab ? 'true' : undefined}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            zIndex: 20,
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
          }}
          className={`flex flex-col text-slate-200 overflow-hidden font-sans select-none ${getStageBgClass(stage, isBossMatch)} ${isTutorialGlitching ? 'animate-tutorial-glitch' : ''}`}
        >
        {/* =========================================================================
            SPLASH SCREEN
           ========================================================================= */}
        {screen === 'SPLASH' && (
        <React.Suspense fallback={null}>
          <SplashScreen
            discordGif={discordGif}
            clearRunSave={clearRunSave}
            discordError={discordError}
            discordInput={discordInput}
            getScreenBgStyle={getScreenBgStyle}
            handleAttemptUnlock={handleAttemptUnlock}
            handleContinueRun={handleContinueRun}
            handleDiscordClick={handleDiscordClick}
            isRitualReady={isRitualReady}
            ritualReadyProgress={ritualReadyProgress}
            savedRunExists={savedRunExists}
            setArchiveModalTab={setArchiveModalTab}
            setAudioEnabled={setAudioEnabled}
            setDiscordError={setDiscordError}
            setDiscordInput={setDiscordInput}
            setScreen={setScreen}
            setShowContinueModal={setShowContinueModal}
            setShowDiscordPrompt={setShowDiscordPrompt}
            showContinueModal={showContinueModal}
            showDiscordPrompt={showDiscordPrompt}
            unlockedDiscordUrl={unlockedDiscordUrl}
            startTutorialDuel={startTutorialDuel}
            hasCompletedTutorial={hasCompletedTutorial}
            isAscended={isAscendedArchive(archive)}
          />
        </React.Suspense>
      )}

      {/* =========================================================================
          STARTER DECK SELECTION SCREEN
         ========================================================================= */}
      {screen === 'DECK_SELECT' && (
        <React.Suspense fallback={null}>
          <DeckSelectScreen
            normalizeSeed={normalizeSeed}
            generateRandomSeed={generateRandomSeed}
            RITUAL_VOWS={RITUAL_VOWS}
            activeVows={activeVows}
            archive={archive}
            getScreenBgStyle={getScreenBgStyle}
            handleSelectLineage={handleSelectLineage}
            renderCard={renderCard}
            runSeedInput={runSeedInput}
            setRunSeedInput={setRunSeedInput}
            toggleRitualVow={toggleRitualVow}
            triggerSfx={triggerSfx}
            showDevTools={showDevTools}
            openDevMenu={openDevMenu}
          />
        </React.Suspense>
      )}

      {/* =========================================================================
          GENERIC GAME OVER SCREEN
         ========================================================================= */}
      {screen === 'GAME_OVER' && (
        <React.Suspense fallback={null}>
          <GameOverScreen
            RITUAL_VOW_MAP={RITUAL_VOW_MAP}
            activeVows={activeVows}
            bossState={bossState}
            calculateGrade={calculateGrade}
            copiedEndSeed={copiedEndSeed}
            getScreenBgStyle={getScreenBgStyle}
            handleRestartRun={handleRestartRun}
            items={items}
            masterDeck={masterDeck}
            renderCard={renderCard}
            runSeed={runSeed}
            runStats={runStats}
            seedsUnlocked={['witchcraft', 'infestation', 'skeleton', 'eldritch', 'paleozoic', 'ossuary', 'randomizer'].every((id: string) => (archive.clearedLineages || []).includes(id))}
            highestScore={archive.highestScore}
            highestRank={archive.highestRank}
            highestRankColor={archive.highestRankColor}
            setCopiedEndSeed={setCopiedEndSeed}
          />
        </React.Suspense>
      )}

      {/* =========================================================================
          GENERIC PAUSE / SETTINGS MENU MODAL
         ========================================================================= */}
      {archiveModalTab && (
        <ArchiveModal
          initialTab={archiveModalTab}
          archive={archive}
          onClose={() => setArchiveModalTab(null)}
        />
      )}

      {showPauseMenu && (
        <div
          onClick={() => setShowPauseMenu(false)}
          className="fixed inset-0 bg-black/84 z-[120] flex items-center justify-center p-4 backdrop-blur-[3px] select-none"
          role="dialog"
          aria-modal="true"
          aria-label="The Sanctuary Pause Menu"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="animate-sigil-modal-in max-w-[392px] w-full text-center"
          >
            <div className="px-7 pt-7 pb-6">
              {/* Engraved Crown Eyebrow & Title */}
              <div
                className="text-[9.5px] font-['Cinzel',_serif] font-bold text-[#c49a5c]/90 tracking-[0.3em] uppercase mb-1"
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
                      <div className="font-['Cinzel',_serif] text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#e6d2b1]">
                        Lite Mode
                      </div>
                      <div className="text-[9.5px] font-mono text-[#9d8b74] leading-tight mt-0.5">
                        {liteMode ? 'Reduced weather & ambient FX' : 'Full storm & ember FX'}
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
                      className={`shrink-0 flex items-center gap-2 px-2.5 py-1 rounded-[2px] border font-['Cinzel',_serif] text-[9.5px] font-bold uppercase tracking-[0.18em] transition-all cursor-pointer ${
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
                    onClick={() => {
                      setShowPauseMenu(false);
                      setArchiveModalTab('COMPENDIUM');
                    }}
                    label="Compendium"
                    block
                  />
                  <RitualSlateButton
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
                <RitualSlateButton onClick={() => setShowPauseMenu(false)} label="Resume Ritual" block />

                {/* Postpone Ritual (Save & Return to Title) */}
                <RitualSlateButton
                  onClick={() => {
                    if (masterDeck && masterDeck.length > 0) {
                      const isMidDuel = preDuelMapRef.current !== null;
                      if (!isMidDuel || !localStorage.getItem(RUN_SAVE_KEY)) {
                        try {
                          localStorage.setItem(RUN_SAVE_KEY, JSON.stringify({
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
                            savedAt: Date.now(),
                          }));
                          setSavedRunExists(true);
                        } catch (e) {
                          console.warn("Postpone save failed:", e);
                        }
                      }
                    }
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
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* =========================================================================
          DRAFT SCREEN (PELT TRADING)
         ========================================================================= */}
      {((['DRAFT', 'EVENT_CROSSROADS', 'EVENT_ITEMS', 'EVENT_CAMPFIRE', 'EVENT_ALTAR', 'EVENT_ANVIL', 'EVENT_FLOCK', 'EVENT_TOTEM_CARVING', 'EVENT_COST_BARGAIN', 'EVENT_BONE_LORD', 'EVENT_MYCOLOGIST', 'EVENT_GOOBERT', 'EVENT_CAVE_TRIAL', 'EVENT_BUILD_TOTEM', 'EVENT_CARD_CHOICE', 'EVENT_HOARDER_SEARCH'].includes(screen) ) || showViewDeck) && (
        <React.Suspense fallback={null}>
          <EventScreens
            ctx={{
              BASE,
              getScreenBgStyle: getEventScreenBgStyle,
              TRIBE_EMBROIDERY,
              cloneCard,
              applyPlayerTotem,
              transformAmorphous,
              CAVE_TRIAL_RULES,
              FLOCK_OPTIONS,
              ITEM_COSTS,
              actMap,
              activeTotem,
              activeVows,
              addLog,
              altarAnimPhase,
              altarHostId,
              altarSacrificeId,
              altarStageCards,
              anvilSelectedId,
              anvilStrikeAnim,
              applyAltarTransfer,
              applyAnvilStrike,
              applyCampfireWarm,
              applyFlockOption,
              assemblyBodyIdx,
              assemblyHeadIdx,
              blood,
              boneLordAnimPhase,
              boneLordSelectedIdx,
              boneLordStageData,
              cacheConsolationCard,
              campfireAnimState,
              campfireBuffType,
              campfireCardIdx,
              campfireHolding,
              campfireStage,
              canAnvilBloodToBone,
              canAnvilHollow,
              carvingPickedTribe,
              carvingSummonedCard,
              carvingTribes,
              caveDrawnCards,
              cavePassed,
              caveRevealCount,
              caveRewardCards,
              caveSelectedRewardIdx,
              caveSelectedTrial,
              caveShowRewards,
              caveTrials,
              caveVerdictReady,
              choiceCards,
              choiceDealGen,
              choiceRerollsLeft,
              choiceSelectedIdx,
              claimCarvingTribe,
              claimCostBargain,
              claimMycologistDuplicate,
              confirmBoneLordOffering,
              confirmFlockDeckRemovals,
              confirmGoobertClone,
              confirmMycologistCombine,
              costBargainPickedType,
              costBargainRevealedCard,
              costChoices,
              deck,
              draftFlippingDown,
              draftFlippingUp,
              draftPlayerDeck,
              draftRevealedIndices,
              draftSelectedDeckIdx,
              draftSelectedTradeIdx,
              draftTradePool,
              draftTradesLeft,
              effigyStitchingAnim,
              evaluateCaveTrial,
              executeDraftTrade,
              finalizeDraft,
              flockPendingRemovals,
              flockUsedOptions,
              flockSquirrelHealthBonus,
              flockScaleDebtBattles,
              flockRemovalSelectedIds,
              flockRepicksUsed,
              flockSelectedSheepId,
              flockSheepList,
              goobertOriginalSnapshot,
              goobertSelectedIdx,
              goobertStampedCard,
              goobertStamping,
              handleConfirmConsolation,
              handleFlockRepick,
              handleLeaveCache,
              handleSelectItem,
              handleSelectMapNode,
              hasMoreSigilsThanOriginal,
              hoarderSelectedIdx,
              hoveredTotemRewardIdx,
              isCampfireSafe,
              isEventBusy,
              isTotemFadingOut,
              itemChoices,
              items,
              liteMode,
              masterDeck,
              masterDeckRef,
              menuFadingOut,
              mycoAnimPhase,
              mycoHasDuplicates,
              mycoOfferedCard,
              mycoSelectedIndices,
              mycoStageCards,
              openDevMenu,
              openViewDeck,
              previousScreen,
              renderActWeather,
              renderCard,
              rerollCardChoice,
              returnToMap,
              runSeed,
              scale,
              scheduleEventTimer,
              screen,
              selectedDeckCardDetail,
              selectedTotemRewardIdx,
              setActiveTotem,
              setAltarHostId,
              setAltarSacrificeId,
              setAnvilSelectedId,
              setAssemblyBodyIdx,
              setAssemblyHeadIdx,
              setBoneLordSelectedIdx,
              setCampfireCardIdx,
              setCaveSelectedRewardIdx,
              setChoiceSelectedIdx,
              setDeck,
              setDraftSelectedDeckIdx,
              setShowPauseMenu,
              setDraftSelectedTradeIdx,
              setEffigyStitchingAnim,
              setFlockRemovalSelectedIds,
              setFlockSelectedSheepId,
              setGoobertSelectedIdx,
              setHand,
              setHoarderSelectedIdx,
              setHoveredTotemRewardIdx,
              setIsEventBusy,
              setIsTotemFadingOut,
              setMasterDeck,
              setMycoSelectedIndices,
              setScreen,
              setSelectedDeckCardDetail,
              setSelectedTotemRewardIdx,
              setShowViewDeck,
              setTotemChoicesHidden,
              setTotemPieces,
              setTotemStage,
              showDevTools,
              showViewDeck,
              stage,
              startingBones,
              totalOverkillDamage,
              totemChoicesHidden,
              totemPieces,
              totemRewardChoices,
              totemStage,
              triggerSfx
            }}
          />
        </React.Suspense>
      )}

      {/* =========================================================================
          DEV TOOLS SCREEN MODAL (FULL ORIGINAL FEATURES RESTORED)
         ========================================================================= */}
      {screen === 'DEV_MENU' && (
        <React.Suspense fallback={null}>
          <DevMenuScreen
            addLog={addLog}
            archive={archive}
            bossPhase={bossPhase}
            bossState={bossState}
            cloneCard={cloneCard}
            devAlterCard={devAlterCard}
            devCardSearch={devCardSearch}
            devCardsFilter={devCardsFilter}
            devConfirmWipeArchive={devConfirmWipeArchive}
            devForceSubmenuOpen={devForceSubmenuOpen}
            devInspectCard={devInspectCard}
            devTab={devTab}
            displayStage={displayStage}
            encounter={encounter}
            enemyBoard={enemyBoard}
            enemyCardsPlayed={enemyCardsPlayed}
            enemyMaxDuelCards={enemyMaxDuelCards}
            enemyQueue={enemyQueue}
            getCardAttack={getCardAttack}
            getRequiredScaleWinDamage={getRequiredScaleWinDamage}
            handleDevForce={handleDevForce}
            handleDevJumpAct={handleDevJumpAct}
            handleDevNewHand={handleDevNewHand}
            handleWinMatch={handleWinMatch}
            isBossMatch={isBossMatch}
            masterDeck={masterDeck}
            menuFadingOut={menuFadingOut}
            ouroborosBuffs={ouroborosBuffs}
            phase={phase}
            playerBoard={playerBoard}
            previousScreen={previousScreen}
            renderCard={renderCard}
            scale={scale}
            setActiveVows={setActiveVows}
            setArchive={setArchive}
            setBones={setBones}
            setBossPhase={setBossPhase}
            setBossState={setBossState}
            setDevAlterCard={setDevAlterCard}
            setDevCardSearch={setDevCardSearch}
            setDevCardsFilter={setDevCardsFilter}
            setDevConfirmWipeArchive={setDevConfirmWipeArchive}
            setDevForceSubmenuOpen={setDevForceSubmenuOpen}
            setDevInspectCard={setDevInspectCard}
            setDevTab={setDevTab}
            setEnemyBoard={setEnemyBoard}
            setEnemyQueue={setEnemyQueue}
            setIsBloodMoonDropping={setIsBloodMoonDropping}
            setIsBoardRumbling={setIsBoardRumbling}
            setIsPhaseTransition={setIsPhaseTransition}
            setMasterDeck={setMasterDeck}
            setPhase={setPhase}
            setPlayerBoard={setPlayerBoard}
            setScale={setScale}
            setScreen={setScreen}
            setSigilDetailModal={setSigilDetailModal}
            setStartingBones={setStartingBones}
            setTotalOverkillDamage={setTotalOverkillDamage}
            setTurnNumber={setTurnNumber}
            startingBonesRef={startingBonesRef}
            transformAmorphous={transformAmorphous}
            triggerSfx={triggerSfx}
            turnNumber={turnNumber}
          />
        </React.Suspense>
      )}
      {/* =========================================================================
          DUEL BATTLEFIELD SCREEN (WITH AUTHENTIC LAYOUT & BOTTOM CONTROLS)
         ========================================================================= */}
      {(screen === 'DUEL' || screen === 'EVENT_HOARDER_SEARCH') && (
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
            transition: bossState.bgTransitionDuration > 0 ? `background-color ${bossState.bgTransitionDuration}s ease-in-out` : 'background-color 1.5s ease-in-out',
          }}
          className={`flex-1 flex flex-col justify-between p-2 sm:p-4 relative overflow-hidden transition-colors duration-700 ${
            isGrizzlyShaking ? 'animate-grizzly-shake' : ''
          }`}
        >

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
          {bossIntroBanner && (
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
                      className={`font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.34em] ${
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
                              alt={bossIntroBanner.type}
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
                  <div className="mt-2.5 text-[9px] font-mono uppercase tracking-[0.28em] text-[#9b8265]/75">
                    Click or press Space to face the altar
                  </div>
                </div>
              </div>
            </div>
          )}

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
          {isPhaseTransition && isBossMatch && (() => {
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
                  : 'Power and flesh invert beneath the Bone Lord’s gaze.')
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
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.34em] text-red-400">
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
                  <div className="mt-3 text-[9px] font-mono uppercase tracking-[0.28em] text-[#9b8265]/80">
                    Click or press Space to continue
                  </div>
                </div>
              </div>
            );
          })()}
          {/* Zealot Phase 2 Diegetic Turn-Skip Banner */}
          {zealotParalyzedBanner && (
            <div
              onClick={() => {
                setZealotParalyzedBanner(false);
                handleEndTurn(true);
              }}
              className="fixed inset-0 z-[59] pointer-events-auto cursor-pointer bg-black/45 flex items-center justify-center select-none"
            >
              <div className="edge-band edge-band--full edge-band--red w-full relative py-6 px-6 text-center animate-menu-fade-in">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.34em] text-red-400 mb-1">
                  ✦ The Zealot&rsquo;s Grace ✦
                </div>
                <div className="font-['Cinzel',_serif] font-black text-xl sm:text-3xl uppercase tracking-[0.22em] text-[#f5e6cc] drop-shadow-[0_2px_16px_rgba(220,38,38,0.8)]">
                  Turn Seized
                </div>
                <p className="mt-1 font-['Cinzel',_serif] italic text-xs sm:text-sm tracking-[0.08em] text-stone-300/90">
                  Paralyzed in stone — the serpent strikes unopposed.
                </p>
                <div className="mt-3 text-[9px] font-mono uppercase tracking-[0.28em] text-[#9b8265]/80">
                  Click or press Space to continue
                </div>
              </div>
            </div>
          )}

          {tutorialOutro && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 pointer-events-auto select-none animate-menu-fade-in">
              <div className="w-[92%] max-w-md p-5 rounded-[3px] border border-[#8c6747]/80 bg-[#120c08]/95 shadow-[0_8px_25px_rgba(0,0,0,0.95)] flex flex-col items-center text-center font-mono">
                <div className="text-[10px] tracking-[0.26em] uppercase mb-2 font-bold text-amber-700/80">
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
          {bossState.activeDialogue && (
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
                <div className={`text-[10px] tracking-[0.26em] uppercase mb-2 font-bold ${
                  bossState.type === 'BoneLord' && !isTutorialDuel
                    ? 'text-red-400/95'
                    : 'text-amber-700/80'
                }`}>
                  {isTutorialDuel
                    ? `+-- THEMS THE RULES (${dialogueTotalSteps - dialogueQueue.length}/${dialogueTotalSteps}) --+`
                    : bossState.type === 'BoneLord'
                      ? '✦ THE BONE LORD ✦'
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
        )}

          {/* Post-Bone-Lord Triumph Overlay */}
          {bossState.isRitualComplete && (
            <div className="fixed inset-0 z-[65] flex items-center justify-center bg-black/88 backdrop-blur-sm p-4 font-mono select-none animate-menu-fade-in">
              <div className="relative max-w-lg w-full text-center rounded-[3px] border border-[#c89d4c]/85 bg-[radial-gradient(ellipse_at_top,#26160b_0%,#110a07_58%,#090605_100%)] p-7 sm:p-9 shadow-[0_28px_70px_rgba(0,0,0,0.98),0_0_60px_rgba(212,175,55,0.22)] overflow-hidden">
                <span className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-[#e5c16b]/85" />
                <span className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-[#e5c16b]/85" />
                <span className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-[#e5c16b]/85" />
                <span className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-[#e5c16b]/85" />

                <div className="flex items-center justify-center gap-3 mb-2">
                  <span className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent to-[#d4af37]/85" />
                  <span className="text-[10px] font-mono font-bold uppercase tracking-[0.32em] text-[#e5c16b]">
                    Sanctuary Seal Broken
                  </span>
                  <span className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent to-[#d4af37]/85" />
                </div>

                <h2 className="font-['Cinzel',_serif] text-2xl sm:text-3xl font-black uppercase tracking-[0.2em] text-[#fae7b8] drop-shadow-[0_2px_18px_rgba(234,179,8,0.45)] mb-2">
                  The Bone Lord Lies Bound
                </h2>
                <p className="font-['Cinzel',_serif] italic text-xs sm:text-sm text-[#d4bea0]/90 mb-7 leading-relaxed">
                  The sacred ritual has been completed. Will you seal the archive, or descend further into madness?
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
                    Continue the Ritual · Endless Descent
                  </button>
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
                                ? "The Bone Lord"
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
                                    {TRIBE_EMBROIDERY[tribeName as Tribe] || <span className="text-[10px]">✦</span>}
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
                        className={`text-[5px] leading-[4.5px] whitespace-pre select-none pointer-events-none origin-top mt-2 -mb-3 transition-all duration-200 text-center ${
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
                    <div className="absolute left-1/2 -translate-x-1/2 -top-[79px] w-[500px] sm:w-[512px] max-w-full z-10 origin-top scale-[1.02]">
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
                                       isAttackingThisLane ? 'z-50' : isMovingThisLane ? movingLaneZ : card ? 'z-20' : 'z-0'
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
                                       <span className="absolute text-[10px] font-mono text-amber-900/30 select-none pointer-events-none">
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
                                      {sigilBadges
                                        .filter(b => b.isPlayer === false && b.lane === idx)
                                        .map((b, bIdx) => (
                                          <div
                                            key={b.id}
                                            style={{ top: `${6 - bIdx * 18}px` }}
                                            className={`pointer-events-none absolute left-1/2 z-[60] px-2 py-0.5 rounded-[2px] border font-mono font-bold text-[9px] uppercase tracking-[0.16em] whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.92)] animate-sigil-badge ${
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
                                   <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.38em] text-[#f3cf7a] drop-shadow-[0_0_10px_rgba(234,179,8,0.75)] whitespace-nowrap">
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
                      <div className="relative w-full mt-0.5 mb-0 overflow-visible z-30">
                        {showSelectionBanner && activeSelectedCard && (
                          <div
                            className={`absolute -top-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-2.5 py-0.5 rounded-[2px] border backdrop-blur-sm shadow-[0_4px_14px_rgba(0,0,0,0.75)] whitespace-nowrap font-mono text-[10px] tracking-[0.14em] uppercase ${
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
                                  isAttackingThisLane ? 'z-50' : isMovingThisLane ? movingLaneZ : card ? 'z-20' : 'z-0'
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
                                        ? 'text-[10px] text-amber-300/90 tracking-[0.18em] animate-pulse font-bold'
                                        : 'text-[11px] text-amber-900/40 tracking-widest'
                                    }`}
                                  >
                                    {canPlaceHere ? (isDropHovered ? 'DROP' : 'PLACE') : '+'}
                                  </span>
                                )}
                                {card ? (
                                  renderCard(card, {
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
                                  })
                                ) : null}
                                {isMarkedForDragSacrifice && card && (
                                  <>
                                    <div className="pointer-events-none absolute inset-0 z-30 rounded-[2px] bg-red-950/45 border-2 border-red-400/90 flex items-center justify-center">
                                      <span className="px-1.5 py-0.5 rounded-[2px] bg-[#2a0505]/95 border border-red-400/90 text-[#fecaca] font-mono text-[9px] font-bold tracking-[0.15em] uppercase shadow-[0_0_12px_rgba(239,68,68,0.9)]">
                                        {isDropHovered && willVacateOnDrop ? '† SUMMON HERE' : `† MARKED ${markedIdx + 1}`}
                                      </span>
                                    </div>
                                  </>
                                )}
                                {canSacrificeThis && card && !isMarkedForDragSacrifice && (
                                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-1.5 py-0.5 rounded-[2px] bg-[#240606]/95 border border-red-400/80 text-red-100 font-mono text-[8px] sm:text-[9px] tracking-[0.14em] uppercase whitespace-nowrap shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                                    {card.sigils.includes('Worthy Sacrifice') ? '† +3 BLOOD' : '† SACRIFICE'}
                                  </div>
                                )}
                                      {tribeStrikeVfx
                                        .filter(v => v.targetIsPlayer === true && v.targetLane === idx)
                                        .map(v => (
                                          <TribeAttackVfx key={v.id} styleType={v.style} direction={v.direction} />
                                        ))}
                                      {sigilBadges
                                        .filter(b => b.isPlayer === true && b.lane === idx)
                                        .map((b, bIdx) => (
                                          <div
                                            key={b.id}
                                            style={{ top: `${6 - bIdx * 18}px` }}
                                            className={`pointer-events-none absolute left-1/2 z-[60] px-2 py-0.5 rounded-[2px] border font-mono font-bold text-[9px] uppercase tracking-[0.16em] whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.92)] animate-sigil-badge ${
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
                                   animationDelay: `${idx * 40}ms`,
                                   ...(isCinematic
                                     ? { transformStyle: 'preserve-3d' }
                                     : { backfaceVisibility: 'hidden', transform: 'translateZ(0)' }),
                                 }}
                                 className={`relative origin-top animate-card-draw group-hover/handcard:transition-delay-[0ms] ${
                                   isHoldingThis
                                     ? 'z-40 card-hold-charging'
                                     : isSelected
                                       ? 'z-40 -translate-y-1.5 scale-[1.03]'
                                       : 'group-hover/handcard:z-30 group-hover/handcard:-translate-y-2 group-hover/handcard:scale-[1.04]'
                                 }`}
                               >
                          {renderCard(card, {
                            isSelected,
                            isClickable: phase === 'PLAY',
                            disableHoverScale: true,
                          })}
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
    />

  {/* 2. TURN (ROMAN) & RELICS BANNER + BLOOD/BONES COLUMN (Right of Runnel) */}
  <div className="flex flex-col items-center gap-2 w-[84px] sm:w-[90px] h-full overflow-visible">
    <DuelTelemetryBanner
      turnNumber={turnNumber}
      stage={stage}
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
    <div className="w-[88px] sm:w-[94px]">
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
          flockNoSquirrelTurns && flockSquirrelLockDraws > 0
            ? `Sealed by The Zealot's Flock (${flockSquirrelLockDraws} turn${flockSquirrelLockDraws === 1 ? '' : 's'} left)`
            : squirrelsDrawnThisDuel >= SQUIRREL_FREE_LIMIT
              ? 'BLOOD DEBT: Squirrel pile bled dry! Every Squirrel drawn costs -1 Blood on the Runnel (lethal at -5).'
              : `Draw Squirrel (${SQUIRREL_FREE_LIMIT - squirrelsDrawnThisDuel} remaining before Blood Debt)`
        }
        cardCount={
          squirrelsDrawnThisDuel >= SQUIRREL_FREE_LIMIT
            ? 3
            : Math.max(2, SQUIRREL_FREE_LIMIT - squirrelsDrawnThisDuel)
        }
        isSealed={Boolean(flockNoSquirrelTurns && flockSquirrelLockDraws > 0)}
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
      )}
      </div>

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
              className={`relative z-10 text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.28em] mb-1.5 ${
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
              <span className={`text-[9px] ${modalAlert.isWin ? 'text-[#d4af37]' : 'text-red-400'}`}>❖</span>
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
      </div>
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
            <div className="text-[8px] font-mono uppercase tracking-[0.2em] text-[#f4dfb6] text-center leading-none">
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
                className={`mb-1.5 px-2 py-0.5 rounded-[2px] border font-mono text-[9px] font-bold uppercase tracking-[0.14em] whitespace-nowrap flex items-center gap-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.95)] ${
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

    {/* Mobile Orientation Blocker */}
      <div className="fixed inset-0 z-[9999] bg-[#04060a] flex flex-col items-center justify-center text-amber-100 p-6 text-center portrait:flex landscape:hidden select-none pointer-events-auto">
        <div className="text-4xl mb-4 font-mono animate-pulse">⤹ 📱</div>
        <p className="font-serif text-sm tracking-[0.2em] uppercase text-stone-300 mb-2">
          Ritual Requires Landscape
        </p>
        <p className="font-mono text-[10px] tracking-widest uppercase text-stone-500">
          Rotate your device to begin your ritual
        </p>
      </div>

    </div>
  );
}