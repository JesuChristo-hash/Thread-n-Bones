/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback, type JSX } from 'react';

import { TalismanEye, ScreenCoverLayer, ScreenLoading } from './components/TransitionOverlays';
import { loadTobTitleArt } from './utils/tob/tobTitleArt';
import { useLingering, useSettled } from './components/MenuFade';
import StageWings from './components/StageWings';
import { usePhoneFullscreen } from './hooks/usePhoneFullscreen';
import { isCardNamed, getStageBgClass, applyBegottenStamp, buildStrikeTargets, isLeftFacingCard, calculateGrade, isStarterDraftEligible, getBleedRule, getWinTargetForLap, getBaseSigilCount, hasMoreSigilsThanOriginal, getBloodToBoneCost, getBoneToBloodCost, canAnvilBloodToBone, canAnvilHollow } from './engine/gameRules';
export { getStageBgClass };
import { getCrestSheetUrls } from './components/CrestSocket';
import { getMerchantUrls } from './components/event/MerchantFigure';
import { getCutsceneUrls } from './components/cutscene/cutscenes';
import { getRoadUrls } from './components/road/roadArt';
import { getBossArtUrls } from './components/boss/BossFigure';
import { makeBossIntro, type BossIntro, type IntroducedBoss } from './components/boss/bossIntros';
import CardView, { getArchBackdropUrl, getArtLook, type RenderCardOptions } from './components/CardView';
import { warmArtLook } from './utils/cardArtLooks';
import ActWeather from './components/ActWeather';
import DuelTelemetryBanner, { BloodBankVessel, BoneOssuaryPlaque } from './components/DuelTelemetryBanner';
import BloodRunnelGauge from './components/BloodRunnelGauge';
import type { ShatterEvent } from './components/BrittleShatter';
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
const FirstPersonTestScreen = React.lazy(() => import('./components/FirstPersonTestScreen'));
const CreatureArenaScreen = React.lazy(() => import('./components/CreatureArenaScreen'));
const BoneStudScreen = React.lazy(() => import('./components/BoneStudScreen'));
const NachtCoopLobby = React.lazy(() => import('./components/NachtCoopLobby'));
// ?howdah is the duel from inside her; the older fights stay at ?howdah&old, ?howdah&race and ?howdah&body
const isOldHowdah = /[?&](old|race|body)\b/.test(window.location.search);
const HowdahScreen = React.lazy<React.ComponentType<{ onExit: () => void }>>(() => isOldHowdah ? import('./components/HowdahScreen') : import('./components/howdah/HowdahDuel'));
const CavernsOfTobScreen = React.lazy(() => {
  void loadTobTitleArt();
  return import('./components/CavernsOfTobScreen');
});
const ScrabbleScreen = React.lazy(() => import('./components/ScrabbleScreen'));
import type { NachtCoopConfig } from './utils/nachtCoop';
import GameOverScreen from './components/GameOverScreen';
import SplashScreen from './components/SplashScreen';
import { titleStill } from './components/title/TitleBackdrop';
import DeckSelectScreen from './components/DeckSelectScreen';
import EventScreens from './components/EventScreens';
import DuelScreen from './components/DuelScreen';
import { TABLE_TEST } from './components/duel/table/tableTest';
import { TableTestPanel } from './components/duel/table/TableTestPanel';
import { getTableArtUrls } from './components/duel/table/tableArt';
import { useTableTest } from './components/duel/table/useTableTest';
import { StageOverlays, ViewportPreFpsOverlays, ViewportPostFpsOverlays } from './components/GlobalOverlays';
import { useEventHandlers } from './hooks/useEventHandlers';
import { useDuelLessons, type FirstBattle } from './hooks/useDuelLessons';
import { LENT_POWER } from './utils/firstBattle';
import { forgetLessons, hasDoneFirstDuel, markFirstBattleDone, markFirstDuelDone } from './utils/lessonFlags';
import { GlitchCut } from './components/GlitchCut';
import { useCombatEngine } from './hooks/useCombatEngine';
import { useDuelInteraction } from './hooks/useDuelInteraction';
import { useRunProgression } from './hooks/useRunProgression';
import { COVER_SOUNDS, useScreenTransition } from './hooks/useScreenTransition';
import { ActMapData, BOSS_DISPLAY_META, MapNode, generateActMap, getBossForAct, getOrInitBossOrder } from './data/mapGenerator';
import type { ActBossType } from './data/mapGenerator';
import {
  RITUAL_VOWS,
  RITUAL_VOW_MAP,
  createSeededRng,
  generateRandomSeed,
  normalizeSeed,
  type VowId,
} from './utils/seededRng';
import { hasDesktopDevKey, hasDevAccess } from './utils/devAccess';
import { isDesktopApp, openInBrowser } from './utils/desktopRuntime';
import {
  ALL_BLOOD_PACT_IDS,
  BLOOD_PACTS,
  NO_BLEED,
  advanceBleed,
  arePactsOffered,
  makeVessel,
  type BleedState,
  type BloodPactId,
} from './data/bloodPacts';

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
  getEventBackgroundFile,
  preloadActAssets,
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


import { forgetDealt } from './utils/cardFlights';
import { getBlowHold, getBlowReel, holdLunge, landDirectBlow, weighBlow } from './utils/directBlow';
import { ChiptuneAudio, playSound, getAudioEngine, type SoundEffectType } from './audio/ChiptuneAudio';
import {
  writeMegastructureLock,
  readMegastructureLockSync,
  rehydrateMegastructureLockAsync,
  clearMegastructureLock,
  resetMegaStoryState,
  resetFullMegastructureCampaign,
} from './utils/megastructureLock';
import {
  evaluateArchiveAchievements,
  loadArchive,
  recordArchiveMilestone,
  recordBossVictory,
  recordFinalClear,
  recordDiscoveredCards,
  recordRunCompletion,
  resetArchive,
  type PersistentArchive,
} from './data/archive';
import { isAscendedArchive } from './data/achievements';
import { LINEAGE_UNLOCK_NOTICES, PACK_HUNGER_COLOSSUS_COST, getDuelGift } from './data/lineages';
import AchievementToast, { toToastPayload, type AchievementToastPayload } from './components/AchievementToast';
import { ArchiveModal } from './components/ArchiveModal';
import { type EvolutionPair } from './components/EvolutionReveal';
const chiptuneAudio = ChiptuneAudio;


// --- Diegetic Talisman Watcher Eye (Tracks Cursor via Direct DOM Transform) ---
export type FlockOptionId =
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

export interface FlockSheepEntity {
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

export interface RunSaveData {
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
  /** The starting deck: a win credits it, so a resumed run has to remember it. */
  lineage?: string | null;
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
  bloodPacts?: BloodPactId[];
  inMegastructure?: boolean;
  megaDepth?: number;
  /** Set between a boss's fall and the next act: which step the player still has to finish. */
  aftermath?: BossAftermath | null;
  /** The rare cards on offer, once dealt, and the rerolls left (so a resume cannot refresh them). */
  aftermathReward?: { cards: CardDef[]; rerollsLeft: number };
  /** Altars already spent in the post-boss room. */
  aftermathShrines?: string[];
  savedAt: number;
}

/** REWARD: boss felled, rare card not yet taken. ROOM: in the post-boss room. RITUAL: Ossifex felled, claim or continue not yet chosen. */
export type BossAftermath = 'REWARD' | 'ROOM' | 'RITUAL';

export default function App() {
  // --- Game Flow & Navigation ---
  const [initialScrabbleRoom, setInitialScrabbleRoom] = useState<string | undefined>(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('tiles')?.trim().toUpperCase();
      return code && code !== 'LOBBY' && code.length >= 4 ? code : undefined;
    } catch {
      return undefined;
    }
  });
  const {
    screen,
    setScreen,
    prevScreenRef,
    previousScreen,
    setPreviousScreen,
    menuFadingOut,
    cover: screenCover,
    onCoverShut,
    onCoverGone,
  } = useScreenTransition({
    initialScreen: () => {
      try {
        const query = new URLSearchParams(window.location.search);
        return query.has('tiles') ? 'SCRABBLE' : query.has('howdah') ? 'HOWDAH' : query.has('factory') ? 'CREATURE_ARENA' : 'SPLASH';
      } catch {
        return 'SPLASH';
      }
    },
    onCoverSound: (kind, moment) => {
      const sound = COVER_SOUNDS[kind][moment];
      try {
        if (sound) triggerSfx(sound);
      } catch {}
    },
  });
  /** For the hand that waits to be dealt and the music that waits to change */
  const isScreenCovered = screenCover?.phase === 'IN';
  const [portraitHoldGlow, setPortraitHoldGlow] = useState(0);
  const portraitHoldStartRef = useRef(null as number | null);
  const portraitHoldRafRef = useRef(null as number | null);
  useEffect(() => {
    return () => {
      if (portraitHoldRafRef.current !== null) {
        window.cancelAnimationFrame(portraitHoldRafRef.current);
        portraitHoldRafRef.current = null;
      }
    };
  }, []);
  const [logs, setLogs] = useState<string[]>(['> System initialized. Awaiting lineage selection...']);
  const [showPauseMenu, setShowPauseMenu] = useState<boolean>(false);
  const [actCutscene, setActCutscene] = useState<number | null>(null);
  const [postBossReveal, setPostBossReveal] = useState<{
    bossKey: 'The Weaver' | 'Zealot' | 'The Begotten' | 'BoneLord';
    mapSnapshot: ActMapData;
    phase: 'WIPE' | 'GLYPH' | 'SLIDE' | 'ENTER';
  } | null>(null);
  const postBossTimersRef = useRef<number[]>([]);
  const [dungeonSession, setDungeonSession] = useState<{
    mode: 'POST_BOSS' | 'NODE_MAZE' | 'SANDBOX';
    bossKey?: ActBossType;
    seedKey?: string;
    act?: number;
    pendingNextAct?: number;
    pendingNextMap?: ActMapData;
    initialMegaDepth?: number;
    initialCombatRange?: boolean;
    initialNacht?: boolean;
    nachtCoop?: NachtCoopConfig | null;
  } | null>(null);
  const [archive, setArchive] = useState<PersistentArchive>(() => loadArchive());
  const isForcedDevBossRef = useRef<boolean>(false);
  const [devConfirmWipeArchive, setDevConfirmWipeArchive] = useState<boolean>(false);
  const [archiveModalTab, setArchiveModalTab] = useState<'COMPENDIUM' | 'LEDGER' | null>(null);
  const archiveSettled = useSettled(archiveModalTab !== null);
  const recordedGameOverRef = useRef<boolean>(false);
  const [selectedLineage, setSelectedLineage] = useState<string | null>(null);
  const selectedLineageRef = useRef<string | null>(null);
  useEffect(() => { selectedLineageRef.current = selectedLineage; }, [selectedLineage]);
  const [showAudioSettings, setShowAudioSettings] = useState<boolean>(false);
  const chiptuneAudio = ChiptuneAudio;
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  // --- Cryptographic Discord Gate State ---
  const [showDiscordPrompt, setShowDiscordPrompt] = useState(false);
  const [discordInput, setDiscordInput] = useState('');
  const [discordError, setDiscordError] = useState(false);
  const [unlockedDiscordUrl, setUnlockedDiscordUrl] = useState<string | null>(() => {
    return sessionStorage.getItem('sacrificial_discord_unlocked');
  });

  const [showDevTools, setShowDevTools] = useState(false);
  const [megaDebugEnabled, setMegaDebugEnabled] = useState<boolean>(false);
  const [megaStalkerEnabled, setMegaStalkerEnabled] = useState<boolean>(true);
  const [megaLockDepth, setMegaLockDepth] = useState<number | null>(() => readMegastructureLockSync());
  const megaDepthRef = useRef<number>(megaLockDepth ?? 0);
  const megaExitingRef = useRef<boolean>(false);

  useEffect(() => {
    let active = true;
    rehydrateMegastructureLockAsync().then((depth) => {
      if (!active || depth === null) return;
      megaDepthRef.current = depth;
      setMegaLockDepth(depth);
    });
    return () => {
      active = false;
    };
  }, []);
  const [devTapCount, setDevTapCount] = useState(0);
  const devTapTimerRef = useRef<number | null>(null);

  // Read once at load so `?dev=1` is remembered even if the menu is not opened on that visit
  const [devAccess, setDevAccess] = useState<boolean>(hasDevAccess);
  useEffect(() => {
    void hasDesktopDevKey().then((has) => has && setDevAccess(true));
  }, []);
  const handleSecretDevTap = () => {
    if (!devAccess) return;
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
    if (unlockedDiscordUrl) {
      if (!isDesktopApp()) return; // the link itself does it
      e.preventDefault();
      openInBrowser(unlockedDiscordUrl);
      return;
    }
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
      openInBrowser(url);
    } else {
      setDiscordError(true);
      setDiscordInput('');
    }
  };

  const screenStageRef = useRef<HTMLDivElement>(null);
  const enterMegastructure = useCallback((initialDepth?: number) => {
    megaExitingRef.current = false;
    bossAftermathRef.current = null;
    postBossTimersRef.current.forEach((id) => window.clearTimeout(id));
    postBossTimersRef.current = [];
    const resolved = writeMegastructureLock(initialDepth ?? megaDepthRef.current ?? 0);
    megaDepthRef.current = resolved;
    setMegaLockDepth(resolved);
    setPostBossReveal(null);
    setDungeonSession({ mode: 'SANDBOX', initialMegaDepth: resolved });
    setScreen('FIRST_PERSON_TEST');
  }, []);

  const handleClearMegaLock = useCallback(() => {
    clearMegastructureLock();
    megaDepthRef.current = 0;
    setMegaLockDepth(null);
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.inMegastructure) {
          parsed.inMegastructure = false;
          delete parsed.megaDepth;
          localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(parsed));
        }
      }
    } catch {}
  }, []);

  const devTriggerSandbox = useCallback(() => {
    enterMegastructure(0);
  }, [enterMegastructure]);

  const handleResetMegaStory = useCallback(() => {
    resetMegaStoryState();
  }, []);

  const handleResetFullMegaCampaign = useCallback(() => {
    resetFullMegastructureCampaign({ keepLockAtSector00: false });
    megaDepthRef.current = 0;
    setMegaLockDepth(null);
  }, []);

  const devTriggerCombatRange = useCallback(() => {
    setDungeonSession({
      mode: 'SANDBOX',
      initialMegaDepth: 0,
      initialCombatRange: true,
    });
    setScreen('FIRST_PERSON_TEST');
  }, []);

  const devTriggerPostBossReveal = useCallback((bossKey: 'The Weaver' | 'Zealot' | 'The Begotten') => {
    const targetAct = bossKey === 'The Weaver' ? 1 : bossKey === 'Zealot' ? 2 : 3;
    const mapOpts = { seed: runSeedRef.current || 'DEV-GATE', activeVows: activeVowsRef.current };
    const snapshot =
      actMapRef.current && actMapRef.current.bossType === bossKey
        ? { ...actMapRef.current, completedBoss: true }
        : {
            ...generateActMap(targetAct, bossKey, Math.max(8, masterDeckRef.current.length), mapOpts),
            completedBoss: true,
          };

    setDungeonSession({
      mode: 'POST_BOSS',
      bossKey,
      act: targetAct,
    });
    postBossTimersRef.current.forEach((id) => window.clearTimeout(id));
    postBossTimersRef.current = [];
    setScreen('FIRST_PERSON_TEST', {
      via: 'smoke',
      onSwap: () => setPostBossReveal({ bossKey, mapSnapshot: snapshot, phase: 'WIPE' }),
    });
  }, []);

  // The felled boss's map opens under the smoke ('WIPE'); its scene plays once the smoke begins to lift
  const revealWaiting = postBossReveal?.phase === 'WIPE' && screenCover?.phase !== 'IN';
  useEffect(() => {
    if (!revealWaiting) return;
    postBossTimersRef.current = [
      window.setTimeout(() => {
        setPostBossReveal((prev) => (prev ? { ...prev, phase: 'GLYPH' } : prev));
      }, 520),
      window.setTimeout(() => {
        setPostBossReveal((prev) => (prev ? { ...prev, phase: 'SLIDE' } : prev));
      }, 2100),
      window.setTimeout(() => {
        setPostBossReveal((prev) => (prev ? { ...prev, phase: 'ENTER' } : prev));
      }, 4420),
      window.setTimeout(() => {
        setPostBossReveal(null);
      }, 5300),
    ];
  }, [revealWaiting]);

  // --- Campaign / Run State ---
  const [hasCompletedTutorial, setHasCompletedTutorial] = useState<boolean>(hasDoneFirstDuel);
  const [isTutorialGlitching, setIsTutorialGlitching] = useState<boolean>(false);
  const [tutorialOutro, setTutorialOutro] = useState<{ won: boolean } | null>(null);
  const [isTutorialDuel, setIsTutorialDuel] = useState<boolean>(false);
  /** The first battle of a first run, while it is being taught (`utils/firstBattle.ts`) */
  const [firstBattle, setFirstBattle] = useState<FirstBattle | null>(null);
  const [isWinOwed, setIsWinOwed] = useState<boolean>(false);
  const [relicsStocked, setRelicsStocked] = useState<number>(0);
  const [dialogueQueue, setDialogueQueue] = useState<string[]>([]);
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

  // Scale damage needed to defeat the opponent: 5, then 10 in New Game +, then 15 in New Game ++
  const getRequiredScaleWinDamage = useCallback(
    (): number => getWinTargetForLap(runStats.finalBossesDefeated),
    [runStats.finalBossesDefeated]
  );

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
  // Bleed Out: the first blood lost in a duel opens a wound. From the following turn the
  // runnel leaks at each turn's end: -1, then -2, -3... `next` is the coming leak (0 = no wound).
  const bleedRef = useRef<BleedState>(NO_BLEED);
  const sparedWoundTurnRef = useRef<number | null>(null); // Cauterized Heart: the turn it held this duel
  const [bloodPacts, setBloodPacts] = useState<BloodPactId[]>([]);
  const bloodPactsRef = useRef<BloodPactId[]>([]);
  const applyBloodPacts = useCallback((next: BloodPactId[]) => {
    bloodPactsRef.current = next;
    setBloodPacts(next);
  }, []);
  const [bleedNext, setBleedNext] = useState<number>(0);
  const [bleedPulse, setBleedPulse] = useState<{ id: number; oz: number }>({ id: 0, oz: 0 });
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
    return !isDesktopApp();
  });
  // The title has its own music. Once Ascended it plays Velvet Tide instead, unless the player has turned that off.
  const [ascendedMusic, setAscendedMusic] = useState<boolean>(() => {
    try { return localStorage.getItem('thread_bones_ascended_music') !== 'false'; } catch { return true; }
  });
  const toggleAscendedMusic = () => {
    const next = !ascendedMusic;
    setAscendedMusic(next);
    try { localStorage.setItem('thread_bones_ascended_music', String(next)); } catch {}
  };
  const titleIsVelvet = ascendedMusic && isAscendedArchive(archive);
  const playTitleMusic = useCallback(
    (fadeTime = 1.4) => (titleIsVelvet ? ChiptuneAudio.playVelvetTide?.(fadeTime) : ChiptuneAudio.playTitle(fadeTime)),
    [titleIsVelvet]
  );
  // The stylesheet's Lite Mode rules hang on this
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-lite', liteMode);
  }, [liteMode]);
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
        wax_tourniquet: 'item_coin_purse',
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
  const [bossIntroBanner, setBossIntroBanner] = useState<BossIntro | null>(null);
  const phaseTransitionResolveRef = useRef<(() => void) | null>(null);

  const dismissPhaseTransition = useCallback(() => {
    setIsPhaseTransition(false);
    if (phaseTransitionResolveRef.current) {
      const resolve = phaseTransitionResolveRef.current;
      phaseTransitionResolveRef.current = null;
      resolve();
    }
  }, []);

  const triggerBossIntroBanner = useCallback((type: IntroducedBoss, always = false) => setBossIntroBanner(makeBossIntro(type, always)), []);
  const [isBloodMoonDropping, setIsBloodMoonDropping] = useState<boolean>(false);
  const [isOverkill, setIsOverkill] = useState<boolean>(false);
  // Non-boss victory: CONTINUE prompt on the board replaces the "Enemy Felled" modal
  const [battleWonAction, setBattleWonAction] = useState<(() => void) | null>(null);
  const [battleWonIsBoss, setBattleWonIsBoss] = useState<boolean>(false);
  // Creatures that grew at the end of the duel just won, waiting for their reveal
  const pendingEvolutionsRef = useRef<EvolutionPair[]>([]);
  const [evolutionReveal, setEvolutionReveal] = useState<{ pairs: EvolutionPair[]; onDone: () => void } | null>(null);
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
      blessing: 'All cards in your current deck gain Fatal Venom',
      curse: 'All cards in your deck also gain Fragile.',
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
      blessing: 'All cards in your current deck gain Soaring',
      curse: 'All cards in your current deck gain Submerged.',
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
      blessing: '2 random cards in your deck gain Undying',
      curse: 'Destroy all Relics and lose all Overkill Blood.',
    },
    worthy_squirrels_no_free_squirrel: {
      id: 'worthy_squirrels_no_free_squirrel',
      blessing: 'Your Squirrels gain High Offering',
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

  // Ossifex Event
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
  const [shatteringCards, setShatteringCards] = useState<ShatterEvent[]>([]);
  const shatterIdRef = useRef<number>(1);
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
      if (newlyUnlocked.some((def) => def.id === 'all_lineages')) {
        toasts.push({
          id: 'forbidden_lineage_unsealed',
          title: 'The Forbidden Lineage',
          label: 'Lineage Unsealed',
          description: 'Every Lineage mastered! An 8th deck awaits: choose any three starting creatures.',
          icon: 'crown',
        });
      }
      if (becameAscended) {
        toasts.push({
          id: 'ascended_100_finale',
          title: 'The Ascended Altar',
          description: '100% Achievements unsealed! The Title Altar has ascended and the Soundtrack is yours.',
          icon: 'crown',
          isAscensionFinale: true,
        });
      }
      enqueueAchievementToasts(toasts);
    } else if (becameAscended) {
      enqueueAchievementToasts([
        {
          id: 'ascended_100_finale',
          title: 'The Ascended Altar',
          description: '100% Achievements unsealed! The Title Altar has ascended and the Soundtrack is yours.',
          icon: 'crown',
          isAscensionFinale: true,
        },
      ]);
    }
  }, [archive, enqueueAchievementToasts]);

  // Felling a boss for the first time opens the next starting decks
  const prevFurthestBossRef = useRef<number>(archive.furthestBoss || 0);
  useEffect(() => {
    const before = prevFurthestBossRef.current;
    const now = archive.furthestBoss || 0;
    prevFurthestBossRef.current = now;
    const opened = [1, 2, 3].filter(n => n > before && n <= now);
    if (opened.length > 0) {
      enqueueAchievementToasts(opened.map(n => ({
        id: `lineages_unsealed_${n}`,
        title: n === 3 ? 'A New Deck Awaits' : 'New Decks Await',
        description: LINEAGE_UNLOCK_NOTICES[n],
        icon: 'compass' as const,
        label: 'Lineage Unsealed',
      })));
    }
  }, [archive.furthestBoss, enqueueAchievementToasts]);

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

  // A duel laid out on the test address (`?table=`) keeps its own save, so a real run is never touched
  const RUN_SAVE_KEY = TABLE_TEST.duel ? 'thread_bones_run_save_table' : 'thread_bones_run_save';

  // True only while a real run is under way: from the end of the draft (or a resume) until it is
  // ended, severed, lost or postponed. Leftover decks from the tutorial or a dead run are not runs.
  const runLiveRef = useRef<boolean>(false);
  const bossAftermathRef = useRef<BossAftermath | null>(null);
  const postBossShrinesRef = useRef<string[]>([]);
  const [savedRunExists, setSavedRunExists] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      const save: RunSaveData | null = raw ? JSON.parse(raw) : null;
      if (!save || !Array.isArray(save.masterDeck) || save.masterDeck.length === 0) return false;
      // A save with no map and nothing fought came from the tutorial, not from a run
      return Boolean(save.actMap || save.inMegastructure || (save.duelsCompleted ?? 0) > 0);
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
    runLiveRef.current = false;
    bossAftermathRef.current = null;
    preDuelMapRef.current = null;
    try {
      localStorage.removeItem(RUN_SAVE_KEY);
      setSavedRunExists(false);
    } catch (e) {
      console.warn("Failed to clear save:", e);
    }
  };

  useEffect(() => {
    if (!runLiveRef.current) return;
    if (screen === 'SPLASH' || screen === 'HOWDAH' || screen === 'CAVERNS_OF_TOB' || screen === 'SCRABBLE' || screen === 'DECK_SELECT' || screen === 'DRAFT' || (screen === 'DUEL' && !bossAftermathRef.current) || screen === 'GAME_OVER' || preDuelMapRef.current !== null) {
      return;
    }
    if (masterDeck && masterDeck.length > 0) {
      try {
        const aftermath = bossAftermathRef.current;
        // The act only turns over when the victory banner is dismissed; a save made before that counts it already
        const bannerUp = aftermath === 'REWARD' && Boolean(actMapRef.current) && !actMapRef.current?.completedBoss;
        const payload: RunSaveData = {
          masterDeck,
          items,
          totalOverkillDamage,
          highestOverkill,
          jarTier: pendingJarTierRef.current,
          stage: bannerUp ? stage + 1 : stage,
          level: bannerUp ? 1 : level,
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
          actMap: bannerUp && actMapRef.current ? { ...actMapRef.current, completedBoss: true } : actMapRef.current,
          runSeed: runSeedRef.current,
          lineage: selectedLineage,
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
          bloodPacts,
          inMegastructure: !megaExitingRef.current && screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX' && !dungeonSession?.initialNacht && !dungeonSession?.nachtCoop && !dungeonSession?.initialCombatRange,
          megaDepth: megaDepthRef.current,
          aftermath,
          aftermathReward: aftermath === 'REWARD' && screen !== 'DUEL' && choiceIsRare && choiceCards.length > 0
            ? { cards: choiceCards, rerollsLeft: choiceRerollsLeft }
            : undefined,
          aftermathShrines: aftermath === 'ROOM' ? postBossShrinesRef.current : undefined,
          savedAt: Date.now(),
        };
        localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(payload));
        setSavedRunExists(true);
      } catch (e) {
        console.warn("Auto-save failed:", e);
      }
    }
  }, [masterDeck, items, totalOverkillDamage, highestOverkill, stage, level, duelsCompleted, totemPieces, activeTotem, currentStageName, startingBones, ouroborosBuffs, catSacrifices, runStats, permanentScaleDebuff, consecutiveOneTurnWins, otkCooldown, actMap, runSeed, selectedLineage, activeVows, isCampfireSafe, flockUsedOptions, flockDisappearingRelics, flockBoneDrain, flockScaleDebtBattles, flockExtraSquirrel, flockNoSquirrelTurns, flockStartingScaleBonus, flockHandPenalty, flockSquirrelHealthBonus, flockExtraOpeningCard, flockStartingScalePenalty, flockWorthySquirrels, flockNoStartingSquirrel, bloodPacts, screen, dungeonSession?.mode, megaLockDepth, choiceCards, choiceRerollsLeft]);

  // --- Item Restock & Blood Bank Pricing ---
  const ITEM_COSTS: Record<ItemId, number> = {
    magical_hat: 4,
    coin_purse: 4,
    bronze_acorn: 6,
    bronze_crucifix: 6,
    bone_lords_horn: 6,
    loaded_die: 6,
    joker_stamp: 8,
    wax_tourniquet: 8,
    large_matchbook: 8,
  };

  const [itemChoices, setItemChoices] = useState<ItemId[]>([]);
  const [pactChoices, setPactChoices] = useState<BloodPactId[]>([]);
  const [pactNotice, setPactNotice] = useState<string | null>(null);
  const [vesselChoices, setVesselChoices] = useState<CardDef[]>([]);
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
    // Nothing that binds a wound is sold in a run where wounds never bleed
    const canBleed = getBleedRule(runStatsRef.current.finalBossesDefeated, activeVowsRef.current) !== 'none';
    if (canBleed) pool.push('wax_tourniquet');
    const shuffled = seededShuffle(pool, getEventRng('items:pool')).slice(0, 3);
    setItemChoices(shuffled);
    const act = actMapRef.current?.act ?? stage;
    const unstruck = ALL_BLOOD_PACT_IDS.filter(
      id => !bloodPactsRef.current.includes(id) && (canBleed || !BLOOD_PACTS[id].needsBleed)
    );
    setPactChoices(
      arePactsOffered(act, runStatsRef.current.finalBossesDefeated)
        ? seededShuffle(unstruck, getEventRng('items:pacts')).slice(0, 3)
        : []
    );
    setPactNotice(null);
    // Free creatures make a poor prize for a pact whose gift is a free creature
    const vesselRng = getEventRng('items:vessel');
    setVesselChoices(
      seededShuffle(RARE_CARD_POOL.filter(c => (c.cost || 0) + (c.boneCost || 0) > 0), vesselRng)
        .slice(0, 3)
        .map(c => makeVessel(applyBloodFamineIfActive(transformAmorphous(cloneCard(c, ouroborosBuffs), vesselRng))))
    );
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

  const handleStrikePact = (id: BloodPactId, vesselIdx = 0) => {
    const pact = BLOOD_PACTS[id];
    if (bloodPactsRef.current.includes(id) || totalOverkillDamage < pact.cost) return;

    let notice = `${pact.name} is struck. It holds until this run ends.`;
    if (id === 'red_litany') {
      const nextDeck = masterDeckRef.current.map(c => ({ ...c, health: (c.health || 1) + 1 }));
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      notice = 'The Red Litany is sung. Every creature in your deck gains +1 Health.';
    } else if (id === 'willing_vessel') {
      const vessel = vesselChoices[vesselIdx];
      if (!vessel) return;
      const nextDeck = [...masterDeckRef.current, vessel];
      setMasterDeck(nextDeck);
      masterDeckRef.current = nextDeck;
      notice = `${getCardDisplayName(vessel.name)} climbs out of the jar and joins your deck.`;
    }

    applyBloodPacts([...bloodPactsRef.current, id]);
    setHasPurchasedItemThisEvent(true);
    setTotalOverkillDamage(prev => Math.max(0, prev - pact.cost));
    setPactChoices(prev => prev.filter(p => p !== id));
    setPactNotice(notice);
    triggerSfx('blood_drain');
    addLog(`Blood Pact (-${pact.cost} oz): ${notice}`);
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
    returnToMap(updatedMasterDeck, undefined, () => setCacheConsolationCard(null));
  };

  useEffect(() => {
    if (phase === 'PLAY') {
      setIsTalismanPricked(false);
    }
  }, [phase]);

  // Combat Animation Async Helpers returning Promises
  // LUNGE_MS and LUNGE_IMPACT_MS follow the lunge keyframes in index.css (0.3s, peak at 62%)
  const LUNGE_MS = 300;
  const LUNGE_IMPACT_MS = 185;
  const lungeTimerRef = useRef<number | undefined>(undefined);
  const endLungeIn = (ms: number) => {
    window.clearTimeout(lungeTimerRef.current);
    lungeTimerRef.current = window.setTimeout(() => setActiveAttacker(null), ms);
  };
  const animateAttackLunge = async (attacker: {
    isPlayer: boolean;
    lane: number;
    targetLane: number;
    isAirborne: boolean;
    isDirect: boolean;
    direction: 'left' | 'right' | 'straight';
    power?: number;
  }) => {
    const { power: _power, ...lungeState } = attacker;
    // Resolves at the moment of impact, so the wound lands with the blow; the recoil plays out under it
    setActiveAttacker(lungeState);
    endLungeIn(LUNGE_MS);
    await new Promise(res => setTimeout(res, LUNGE_IMPACT_MS));
  };

  const animateZeroPowerAttack = async (isPlayer: boolean, lane: number) => {
    setZeroPowerShakingCard({ isPlayer, lane });
    await new Promise(res => setTimeout(res, 230));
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

  /** Break a Fragile card where it stood. The pieces fall on their own, so the lane can be emptied at once. */
  const shatterCard = (isPlayer: boolean, lane: number, card: CardDef) => {
    const id = shatterIdRef.current++;
    setShatteringCards(prev => [...prev, { id, isPlayer, lane, card }]);
    window.setTimeout(() => setShatteringCards(prev => prev.filter(s => s.id !== id)), 740);
  };

  /** A blow that reaches a duelist: it lands, the attacker hangs for an instant, and the table reels */
  const animateDirectDamageRumble = async (dmgAmount: number, isLethalSwing: boolean, onPlayer: boolean, lane: number) => {
    const weight = weighBlow(dmgAmount, isLethalSwing);
    const hold = getBlowHold(weight);
    triggerSfx(weight >= 2 ? 'heavy_hit' : 'hit');
    triggerSfx(onPlayer ? 'gut_punch' : 'drive_home');
    if (holdLunge(LUNGE_IMPACT_MS, hold)) endLungeIn(hold + LUNGE_MS - LUNGE_IMPACT_MS);
    landDirectBlow({ onPlayer, lane, weight, hold });
    await new Promise(res => setTimeout(res, hold));
    if (weight >= 3) triggerScaleHeavySlam();
    // The gauge starts moving while the table is still settling
    await new Promise(res => setTimeout(res, getBlowReel(weight, onPlayer)));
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
    await new Promise(res => setTimeout(res, 200)); // matches .lane-stride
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
        ...(liteMode ? (['title', 'menu'] as const).map((view) => `${BASE}/${titleStill(view, isAscendedArchive(archive))}`) : []),
        `${BASE}/assets/backgrounds/deck-selection.jpg`,
        `${BASE}/assets/text/cloth.jpg`,
        `${BASE}/assets/text/wood.jpg`,
        `${BASE}/assets/text/slate.jpg`,
        `${BASE}/assets/cardbases/card_base_NOCOST.png`,
        `${BASE}/assets/cardbases/card_base_BLOODCOST.png`,
        `${BASE}/assets/cardbases/card_base_BONECOST.png`,
        `${BASE}/assets/cardbases/cardbacks.png`,
        `${BASE}/assets/cardbases/art_bg.webp`,
      ])).filter(Boolean);

      // Stage 2: Background warmup (battle/map/cards/sigils) — streams quietly after boot
      const backgroundUrls = Array.from(new Set<string>([
        ...getTableArtUrls(1, 5),
        ...getCutsceneUrls(1, liteMode),
        ...getRoadUrls(1),
        `${BASE}/assets/text/pentagram.png`,
        `${BASE}/assets/backgrounds/draft.jpg`,
        `${BASE}/assets/props/fullbg1.jpeg`,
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
        `${BASE}/assets/cardart/chime1.webp`,
        `${BASE}/assets/cardart/chime2.webp`,
        // Neither is a card of its own in the lookup: each takes another's place in mid-duel
        getCardArtUrl(CARD_FLAMING_SKELETON),
        getCardArtUrl({ ...ALL_CARD_LOOKUP['Experiment'], isTransformed: true }),
        ...Object.values(ALL_CARD_LOOKUP)
          .filter((c) => c.name !== 'BLOOD MOON' && c.name !== 'Chime')
          .map((c) => getCardArtUrl(c)),
        ...getCrestSheetUrls(BASE),
        ...getMerchantUrls(),
        ...getBossArtUrls(),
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
  // Once a run has a map, stream that act's own art; the other acts' stays on the server
  const preloadAct = actMap?.act;
  const preloadBoss = actMap?.bossType;
  const tableTarget = getWinTargetForLap(runStats.finalBossesDefeated);
  useEffect(() => {
    if (!preloadAct || !isRitualReady) return;
    // ...and what the next act's cutscene and map are made of
    const nextAct = preloadAct + 1;
    return preloadActAssets(preloadAct, preloadBoss, [...getTableArtUrls(preloadAct, tableTarget), ...getRoadUrls(preloadAct, preloadBoss), ...getCutsceneUrls(nextAct, liteMode), ...(nextAct <= 4 ? getRoadUrls(nextAct) : [])]);
  }, [preloadAct, preloadBoss, tableTarget, isRitualReady, liteMode]);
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

  const staunchBleed = useCallback(() => {
    bleedRef.current = NO_BLEED;
    setBleedNext(0);
    setBleedPulse({ id: 0, oz: 0 });
  }, []);

  const openBleed = (openedTurn: number, atDuelStart = false) => {
    if (isTutorialDuel || bleedRef.current.next > 0) return;
    const rule = getBleedRule(runStatsRef.current.finalBossesDefeated, activeVowsRef.current);
    if (rule === 'none' || (atDuelStart && rule !== 'open')) return;
    if (bloodPactsRef.current.includes('cauterized_heart')) {
      if (sparedWoundTurnRef.current === null) {
        sparedWoundTurnRef.current = openedTurn;
        addLog("The Cauterized Heart sears your first wound shut. The next will not close.");
      }
      if (sparedWoundTurnRef.current === openedTurn) return;
    }
    bleedRef.current = { ...NO_BLEED, next: 1, openedTurn };
    setBleedNext(1);
    addLog(
      atDuelStart
        ? "Your old wounds never closed. You begin this duel already Bleeding Out."
        : "First blood is lost and the wound will not close. End this next turn, or begin to Bleed Out."
    );
  };

  // Spends the pending leak and arms the next. Returns the ounces lost and what the next turn will take.
  const takeBleedLeak = (turn: number): { oz: number; next: number } => {
    const { next, openedTurn } = bleedRef.current;
    if (next <= 0 || openedTurn >= turn) return { oz: 0, next: 0 };
    bleedRef.current = advanceBleed(bleedRef.current, bloodPactsRef.current.includes('clotted_vein'));
    setBleedNext(bleedRef.current.next);
    setBleedPulse(prev => ({ id: prev.id + 1, oz: next }));
    return { oz: next, next: bleedRef.current.next };
  };

  const resetArterialShunt = useCallback(() => {
    staunchBleed();
    sparedWoundTurnRef.current = null;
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
  const mapAct = actMap?.act ?? 1;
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
      (isScreenCovered && screen !== 'GAME_OVER')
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
    } else if (screen === 'CREATURE_ARENA') {
      if (
        ChiptuneAudio.currentTrack !== 'arena' &&
        ChiptuneAudio.currentTrack !== 'arena-bout' &&
        ChiptuneAudio.currentTrack !== 'arena-trade' &&
        ChiptuneAudio.currentTrack !== 'cabin' &&
        ChiptuneAudio.currentTrack !== 'victory' &&
        ChiptuneAudio.currentTrack !== 'gameover'
      ) {
        ChiptuneAudio.playCabin?.(1.0);
      }
    } else if (screen === 'BONE_STUD') {
      if (ChiptuneAudio.currentTrack !== 'parlor') {
        ChiptuneAudio.playParlor?.();
      }
    } else if (screen === 'NACHT_COOP') {
      if (ChiptuneAudio.currentTrack !== 'nacht-bunker') {
        ChiptuneAudio.playNachtBunker?.(0.6);
      }
    } else if (screen === 'HOWDAH' && !isOldHowdah) {
      // her heartbeat is the music: the player fires on it
      ChiptuneAudio.stop?.();
    } else if (screen === 'HOWDAH') {
      if (ChiptuneAudio.currentTrack !== 'battle') {
        ChiptuneAudio.playBattle?.(1.0);
      }
    } else if (screen === 'SCRABBLE') {
      // Leave board audio quiet so mobile sessions don't blast dungeon/battle tracks
    } else if (screen === 'CAVERNS_OF_TOB') {
      const tobTracks = ['caverns-of-tob', 'caverns-of-tob-deep', 'caverns-of-tob-oasis', 'caverns-of-tob-kiln', 'caverns-of-tob-jungle', 'caverns-of-tob-spindle', 'caverns-of-tob-abyss'];
      if (!tobTracks.includes(ChiptuneAudio.currentTrack ?? '')) {
        ChiptuneAudio.playCavernsOfTob?.(1.4);
      }
    } else if (screen === 'FIRST_PERSON_TEST') {
      const mode = dungeonSession?.mode;
      if (mode === 'POST_BOSS') {
        if (ChiptuneAudio.currentTrack !== 'dungeon-postboss') {
          ChiptuneAudio.playDungeonPostBoss?.(1.6);
        }
      } else if ((mode as string) === 'SECRET' || mode === 'SANDBOX' || !mode) {
        if (ChiptuneAudio.currentTrack !== 'dungeon-secret') {
          ChiptuneAudio.playDungeonSecret?.(1.8);
        }
      } else if (ChiptuneAudio.currentTrack !== 'dungeon') {
        ChiptuneAudio.playDungeon?.(1.4);
      }
    } else if (screen === 'SPLASH') {
      playTitleMusic();
    } else {
      ChiptuneAudio.playCabin(1.8, mapAct); // stays with the tune already playing
    }
  }, [screen, audioEnabled, playTitleMusic, isBossMatch, bossState.type, bossState.ritualEndedVoluntarily, bossPhase, isScreenCovered, isLossSequenceActive, dungeonSession?.mode, mapAct]);

  // Every duel deals its opening hand afresh; the Seeker's search is only a pause within one
  useEffect(() => {
    if (screen !== 'DUEL' && screen !== 'EVENT_HOARDER_SEARCH') forgetDealt();
  }, [screen]);

  // Wake suspended AudioContext on first user interaction so Main Menu BGM starts cleanly
  useEffect(() => {
    if (!audioEnabled || screen !== 'SPLASH') return;
    const unlockMenuAudio = (ev: Event) => {
      try {
        if (!ChiptuneAudio.ctx) ChiptuneAudio.init();
        if (ChiptuneAudio.ctx?.state === 'suspended') {
          void ChiptuneAudio.ctx.resume();
        }
        if (ev instanceof KeyboardEvent && ev.altKey && ev.shiftKey && ev.key.toLowerCase() === 't') {
          return;
        }
        playTitleMusic();
        ChiptuneAudio.setOverlayDuck?.(titleIsVelvet);
      } catch {}
    };
    window.addEventListener('pointerdown', unlockMenuAudio, { once: true });
    window.addEventListener('keydown', unlockMenuAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockMenuAudio);
      window.removeEventListener('keydown', unlockMenuAudio);
    };
  }, [audioEnabled, screen, playTitleMusic, titleIsVelvet]);

  const [showViewDeck, setShowViewDeck] = useState<boolean>(false);
  const deckOnScreen = useLingering(showViewDeck);

  // Gently sweep music bus low-pass down (~900 Hz) while Pause or Deck overlay is open. The title's own music is made
  // for its place and is heard whole.
  useEffect(() => {
    const shouldDuck = Boolean(showPauseMenu || showViewDeck || screen === 'SPLASH' || screen === 'VIEW_DECK' || screen === 'DEV_MENU' || screen === 'EVENT_HOARDER_SEARCH');
    ChiptuneAudio.setOverlayDuck?.(shouldDuck && (screen !== 'SPLASH' || titleIsVelvet));
    document.documentElement.setAttribute('data-wx-pause', shouldDuck ? '1' : '0');
  }, [showPauseMenu, showViewDeck, screen, titleIsVelvet]);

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
  usePhoneFullscreen(screen === 'SCRABBLE');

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

  // Everything that belongs to one run only: the blood bank, relics, flock bargains and
  // anti-OTK penalties. Called whenever a run ends and again as a new one begins, so a
  // tutorial or an abandoned run can never leak into the next.
  const resetRunModifiers = () => {
    setTotalOverkillDamage(0);
    pendingJarTierRef.current = 1;
    setJarTier(1);
    setHighestOverkill(0);
    setPermanentScaleDebuff(0);
    setConsecutiveOneTurnWins(0);
    setOtkCooldown(0);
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
    applyBloodPacts([]);
    setFlockSheepList([]);
    setFlockSelectedSheepId(null);
    setFlockRepicksUsed(0);
    setFlockPendingRemovals(0);
    setFlockRemovalSelectedIds([]);
    setItems(activeVowsRef.current.includes('empty_satchel') ? [null, null, null] : ['coin_purse', 'magical_hat', 'large_matchbook']);
  };

  const handleRestartRun = (replaySeed?: unknown) => {
    const seedToReplay = typeof replaySeed === 'string' ? normalizeSeed(replaySeed) : '';
    clearRunSave(); // a finished run is never resumable
    setRunSeedInput(seedToReplay);
    setScreen(seedToReplay ? 'DECK_SELECT' : 'SPLASH', { onSwap: resetRunState });
  };

  // Severing from the title: forget the saved run and everything it left in memory
  const severRun = () => {
    clearRunSave();
    resetRunState();
  };

  // Leaving before a run has begun (deck choice, draft, tutorial): no game over, nothing recorded
  const leaveWithoutRun = () => {
    setShowPauseMenu(false);
    setScreen('SPLASH', {
      onSwap: () => {
        setIsTutorialDuel(false);
        setDialogueQueue([]);
        resetRunState();
      },
    });
  };

  const resetRunState = () => {
    isForcedDevBossRef.current = false;
    setScale(0);
    setBlood(0);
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
    resetRunModifiers();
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
  // Duel interaction, drag-and-drop, items, and hotkeys extracted to src/hooks/useDuelInteraction.ts

  // --- Movement Resolution with Lateral Translation Animations ---
  const getEventScreenBgStyle = (filename: string): React.CSSProperties => {
    const currentAct = actMap?.act ?? displayStage;
    return getScreenBgStyle(getEventBackgroundFile(filename, currentAct));
  };

  const renderActWeather = (posClass: string, keyPrefix: string) => (
    <ActWeather act={actMap?.act ?? displayStage} posClass={posClass} keyPrefix={keyPrefix} boss={keyPrefix === 'duel' && isBossMatch} lite={liteMode} />
  );



  // Combat resolution extracted to src/hooks/useCombatEngine.ts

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

  // New Game +: everything won so far is carried into Act I of a new seed
  const handleContinueRitual = () => {
    startNewGamePlus(() => setBossState({
      type: null,
      phase: 1,
      phase1CardsPlayed: 0,
      skipNextPlayerTurn: false,
      activeDialogue: null,
      bgHex: '#18181b',
      bgTransitionDuration: 0,
      isRitualComplete: false,
      ritualEndedVoluntarily: false,
    }));
  };

  // Resuming into the boss reward: the same cards and rerolls as before, or a fresh deal if none had been dealt
  const resumeBossReward = (reward?: RunSaveData['aftermathReward']) => {
    if (!reward || !Array.isArray(reward.cards) || reward.cards.length === 0) {
      initCardChoice(true);
      return;
    }
    setChoiceIsRare(true);
    setChoiceCards(reward.cards);
    setChoiceSelectedIdx(null);
    setChoiceRerollsLeft(reward.rerollsLeft ?? 0);
    setChoiceDealGen(prev => prev + 1);
    setScreen('EVENT_CARD_CHOICE');
  };

  const handleEndRitual = () => {
    if (audioEnabled && ChiptuneAudio.currentTrack !== 'victory') {
      ChiptuneAudio.playVictory?.(1.4);
    }
    clearRunSave();
    setScreen('GAME_OVER', {
      onSwap: () => setBossState(prev => ({
        ...prev,
        isRitualComplete: false,
        ritualEndedVoluntarily: true,
        ritualSurrendered: false,
      })),
    });
  };

  /** The first duel, or the same again: nothing of a run may lie on its table. A saved run is not touched. */
  const startFirstDuel = () => {
    setScreen('DUEL', {
      via: 'curtains',
      onSwap: () => {
        resetRunState();
        setTutorialOutro(null);
        dealFirstDuel();
      },
    });
  };

  const finishFirstDuel = () => {
    markFirstDuelDone();
    setHasCompletedTutorial(true);
  };

  /** Back to the title through the glitch, which has the screen covered when it calls `onCovered` */
  const endTutorialDuel = () => setIsTutorialGlitching(true);
  const leaveTutorialDuel = () => {
    setTutorialOutro(null);
    setIsTutorialDuel(false);
    setScreen('SPLASH', { via: 'cut', onSwap: resetRunState });
  };

  /** What the player's own reading of a line sets going in the first battle */
  const handleLessonLearned = (id: string) => {
    if (!firstBattle) return;
    if (id === 'satchel') {
      firstBattle.stock.forEach((item, slot) => {
        window.setTimeout(() => {
          setRelicsStocked(slot + 1);
          if (item) triggerSfx('draw');
        }, 260 * slot);
      });
    } else if (id === 'lent') {
      setHand((prev) => prev.map((c) => (c.name === firstBattle.lead ? { ...c, attack: (c.attack || 0) + LENT_POWER } : c)));
      triggerSfx('overkill');
    } else if (id === 'blood') {
      markFirstBattleDone();
      setFirstBattle(null);
      setIsWinOwed(true);
    }
  };

  const handleWinMatch = () => {
    staunchBleed(); // victory closes the wound
    if (firstBattle) {
      // The jar is explained while it is still full in view; the win goes on from there (`isWinOwed`)
      setFirstBattle({ ...firstBattle, isWon: true });
      setItems(firstBattle.stock);
      return;
    }
    if (isTutorialDuel) {
      finishFirstDuel();
      setEnemyBoard(prev => prev.map(c => (c ? { ...c, isDying: true } : null)));
      setEnemyQueue(prev => prev.map(c => (c ? { ...c, isDying: true } : null)));
      setTimeout(() => {
        setEnemyBoard([null, null, null, null]);
        setEnemyQueue([null, null, null, null]);
        setTutorialOutro({ won: true });
      }, 450);
      return;
    }
    setBossState(prev => ({
      ...prev,
      bgHex: '#0b0f19',
      bgTransitionDuration: 1.5,
    }));

    preDuelMapRef.current = null;
    if (isBossMatch && !isForcedDevBossRef.current) {
      // From here the kill is saved, and a resume returns to whatever is still owed for it
      bossAftermathRef.current = bossState.type === 'BoneLord' ? 'RITUAL' : 'REWARD';
    }
    const nextDuels = duelsCompleted + 1;
    setDuelsCompleted(nextDuels);

    // Resolve multi-battle evolutions for the Red series
    setMasterDeck(prev => {
      const grown: EvolutionPair[] = [];
      const next = prev.map(card => {
      if (!card.wasPlayedThisDuel) return card;

      const battles = ((card as any).battlesPlayed || 0) + 1;
      const RED_EVOLUTION_CHAIN: Record<string, string> = {
        "Red Stray": "Red Hound",
        "Red Hound": "Red Behemoth",
        "Red Behemoth": "Red Colossus"
      };

      const nextForm = RED_EVOLUTION_CHAIN[card.name];
      // Pack Hunger (Scavengers): every stage comes one duel sooner
      const packHunger = selectedLineageRef.current === 'skeleton';
      const requiredBattles = (card.name === "Red Stray" ? 2 : 3) - (packHunger ? 1 : 0);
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

          if (packHunger && nextForm === 'Red Colossus') evolved.cost = PACK_HUNGER_COLOSSUS_COST;
          evolved.wasPlayedThisDuel = false;
          (evolved as any).battlesPlayed = 0;
          addLog(`The carnage transformed your ${getCardDisplayName(card.name)} into ${getCardDisplayName(nextForm)}!`);
          grown.push({ from: { ...card, sigils: [...card.sigils] }, to: { ...evolved, sigils: [...evolved.sigils] } });
          return evolved;
        }
      }

      return {
        ...card,
        wasPlayedThisDuel: false,
        battlesPlayed: battles
      };
      });
      pendingEvolutionsRef.current = grown;
      return next;
    });
    const newStage = Math.floor(nextDuels / 2) + 1;
    const newLevel = (nextDuels % 2) + 1;

    // Stages strictly increment by +1 ONLY after a boss is felled
    const wasForcedDevBoss = isForcedDevBossRef.current;
    isForcedDevBossRef.current = false;

    if (isBossMatch) {
      if (!wasForcedDevBoss) {
        setArchive(prev => recordBossVictory(prev, bossState.type, (runStatsRef.current?.bossesDefeated || 0) + 1));
        if (bossState.type === 'BoneLord') {
          setArchive(prev => recordFinalClear(
            prev,
            selectedLineage,
            activeVowsRef.current.length,
            (runStatsRef.current?.finalBossesDefeated || 0) + 1
          ));
        }
      }
    }

    // Advance the stage/depth only when the victory is claimed, so the plaque
    // keeps naming the battle that was just won while its banner is showing.
    let stageProgressApplied = false;
    const applyStageProgress = () => {
      if (stageProgressApplied) return;
      stageProgressApplied = true;
      if (!isBossMatch) {
        // Within a stage, level/depth advances with each regular encounter
        setLevel(prev => prev + 1);
      } else if (!wasForcedDevBoss) {
        setStage(prev => prev + 1);
        setLevel(1);
      }
    };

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
      addLog("Surviving the Kodiak Wall granted a reprieve. Anti-OTK paused for 2 duels. Runnel penalty increased.");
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
      applyStageProgress();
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
        winMessage = "The Weaver gravely grasped her poppet, violently rending it asunder before vanishing.";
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
        applyStageProgress();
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
        // Anything that grew in this duel is shown before the road goes on
        const grown = pendingEvolutionsRef.current;
        pendingEvolutionsRef.current = [];
        if (grown.length > 0) {
          setEvolutionReveal({
            pairs: grown,
            onDone: () => {
              setEvolutionReveal(null);
              felledAlert.onAction();
            },
          });
        } else {
          felledAlert.onAction();
        }
      });
    }, 450);
  };

  // The win of the first battle, held back while the jar was explained
  useEffect(() => {
    if (!isWinOwed) return;
    setIsWinOwed(false);
    handleWinMatch();
  }, [isWinOwed]);
  useEffect(() => setRelicsStocked(0), [Boolean(firstBattle)]);

  const handleLossMatch = () => {
    if (isTutorialDuel) {
      setIsLossSequenceActive(false);
      setTutorialOutro({ won: false });
      return;
    }
    isForcedDevBossRef.current = false;
    clearRunSave();
    setModalAlert(null);
    // The defeat overlay stays over the table until the smoke has it covered
    setScreen('GAME_OVER', {
      onSwap: () => {
        setIsLossSequenceActive(false);
        setBossState(prev => ({
          ...prev,
          isRitualComplete: false,
          ritualEndedVoluntarily: false,
          ritualSurrendered: false,
        }));
      },
    });
  };

  const { executeCombatPhase } = useCombatEngine({
    activeTotem,
    activeVowsRef,
    addLog,
    animateAttackLunge,
    animateCardDamage,
    animateCardDestroy,
    shatterCard,
    animateDirectDamageRumble,
    animateZeroPowerAttack,
    audioEnabled,
    blood,
    bones,
    bossPhase,
    bossState,
    bossTotem,
    currentScale,
    deck,
    duelRngRef,
    duelsCompleted,
    enemyBoard,
    enemyCardsPlayedRef,
    enemyMaxDuelCards,
    enemyQueue,
    enemyWavesLeft,
    flockBoneDrainRef,
    getCardAttack,
    getRandomEnemyCard,
    getRequiredScaleWinDamage,
    hand,
    handleLossMatch,
    handleWinMatch,
    isBossMatch,
    isTutorialDuel,
    isFirstBattle: Boolean(firstBattle),
    masterDeck,
    masterDeckRef,
    ouroborosBuffs,
    pendingBossGrizzlyWall,
    permanentScaleDebuff,
    phase,
    phaseTransitionResolveRef,
    playerBoard,
    scale,
    seededShuffle,
    setActiveAttacker,
    setActiveDefendingLane,
    setBones,
    setBossPhase,
    setBossPhaseBreaking,
    setBossState,
    setBossTotem,
    setConsecutiveOneTurnWins,
    setDamagedQueueLane,
    setDeck,
    setDialogueQueue,
    setDroppingQueueLane,
    setEnemyBoard,
    setEnemyCardsPlayed,
    setEnemyQueue,
    setEnemyWavesLeft,
    setEvolvingCards,
    setGrizzlyWallActiveInDuel,
    setHand,
    setHighestOverkill,
    setIsBloodMoonDropping,
    setIsBoardRumbling,
    setIsEnemyRetracting,
    setIsGrizzlyShaking,
    setIsHeavyRecoil,
    setIsLossSequenceActive,
    setIsOverkill,
    setIsPhaseTransition,
    setLossQuote,
    setMasterDeck,
    setOtkCooldown,
    setOuroborosBuffs,
    setPendingBossGrizzlyWall,
    setPhase,
    setPlayerBoard,
    setRunStats,
    setScale,
    setTotalOverkillDamage,
    setTurnNumber,
    spawnSigilBadge,
    spawnTribeStrikeVfx,
    level,
    stage,
    openBleed,
    staunchBleed,
    takeBleedLeak,
    triggerArterialShunt,
    triggerHpFlash,
    triggerLateralMove,
    triggerScaleHeavySlam,
    triggerSfx,
    triggerSigilJitter,
    triggerSummonWipe,
    turnNumber,
    woodcarverClasses,
  });

  const { lessons, mayDoRef } = useDuelLessons({
    isFirstDuel: isTutorialDuel && screen === 'DUEL' && !tutorialOutro,
    firstBattle: screen === 'DUEL' ? firstBattle : null,
    turnNumber,
    phase,
    hand,
    playerBoard,
    blood,
    selectedHandIndex,
    crestOpen: sigilDetailModal?.name ?? null,
    enemyBoard,
    items,
    itemTargetMode,
    ounces: totalOverkillDamage || 0,
    onLearned: handleLessonLearned,
  });

  const {
    applySquirrelDrawCost,
    handleDraw,
    selectHandCard,
    handlePlayerSlotClick,
    getTouchDragLiftPx,
    handleHandCardPointerDown,
    handleUseItem,
    handleItemTargetLane,
    handleEndTurn,
    handleTalismanPrick,
  } = useDuelInteraction({
    mayDoRef,
    activeTotem,
    activeVowsRef,
    addLog,
    animateCardDestroy,
    audioEnabled,
    backupState,
    BATTLE_HOLD_CHARGE_SHOW_MS,
    BATTLE_HOLD_MOVE_TOLERANCE_PX,
    BATTLE_HOLD_TO_DRAG_MS,
    battleDragRef,
    battleDragSnapshotRef,
    blood,
    bones,
    bossIntroBanner,
    bossPhase,
    bossState,
    catSacrifices,
    crucifixUsedThisDuel,
    currentScaleRef,
    deck,
    duelRngRef,
    enemyBoard,
    executeCombatPhase,
    flockDisappearingRelicsRef,
    flockNoSquirrelTurnsRef,
    flockSquirrelHealthBonusRef,
    flockSquirrelLockDraws,
    flockWorthySquirrelsRef,
    getCardAttack,
    hand,
    handleBatchDragSacrificeRef,
    handleLossMatch,
    handlePlayerSlotClickRef,
    handleWinMatch,
    isAcornActive,
    isBossMatch,
    isLossSequenceActive,
    isTalismanPricked,
    isTutorialDuel,
    items,
    itemTargetMode,
    itemTargetSourceSlot,
    masterDeck,
    modalAlert,
    morselStats,
    ouroborosBuffs,
    pendingBattleDragRef,
    phase,
    playerBoard,
    sacrificedUnkillableCardIds,
    sacrificingLane,
    sacrificingLanes,
    scale,
    screen,
    selectedHandIndex,
    setBackupState,
    setBattleDrag,
    setBattleHold,
    setBlood,
    setBones,
    setBossIntroBanner,
    setBossPhase,
    setBossPhaseBreaking,
    setBossState,
    setCatSacrifices,
    setCrucifixUsedThisDuel,
    setDeck,
    setDialogueQueue,
    setDieModal,
    setEnemyBoard,
    setEnemyQueue,
    setFlockSquirrelLockDraws,
    setHand,
    setIncineratingLane,
    setIsAcornActive,
    setIsBloodMoonDropping,
    setIsBoardRumbling,
    setIsBoardShaking,
    setIsHeavyRecoil,
    setIsLossSequenceActive,
    setIsTalismanPricked,
    setItems,
    setItemTargetMode,
    setItemTargetSourceSlot,
    setLossQuote,
    setMasterDeck,
    setModalAlert,
    setMorselStats,
    setOuroborosBuffs,
    setPhase,
    setPlayerBoard,
    setRunStats,
    setSacrificedUnkillableCardIds,
    setSacrificingLane,
    setSacrificingLanes,
    setScale,
    setScreen,
    setSelectedHandIndex,
    setShowAudioSettings,
    setShowPauseMenu,
    setShowViewDeck,
    setSigilDetailModal,
    setSquirrelsDrawnThisDuel,
    setZealotParalyzedBanner,
    showAudioSettings,
    showPauseMenu,
    showViewDeck,
    sigilDetailModal,
    spawnSigilBadge,
    SQUIRREL_FREE_LIMIT,
    openBleed,
    bleedNext,
    staunchBleed,
    turnNumber,
    squirrelsDrawnRef,
    suppressBattleClickRef,
    triggerBoneShake,
    triggerItemVfx,
    triggerLateralMove,
    triggerSfx,
    triggerSummonWipe,
  });

  const {
    handleContinueRun,
    handleResumeMegastructure,
    startNextDuel,
    startNewGamePlus,
    dealFirstDuel,
    handleSelectLineage,
    executeDraftTrade,
    finalizeDraft,
    returnToMap,
  } = useRunProgression({
    activeTotem,
    selectedLineageRef,
    activeVows,
    activeVowsRef,
    actMap,
    actMapRef,
    addLog,
    archive,
    blood,
    catSacrifices,
    clearEventTimers,
    clearRunSave,
    consecutiveOneTurnWins,
    currentStageName,
    deck,
    draftFlippingDown,
    draftFlippingUp,
    draftPlayerDeck,
    draftSelectedDeckIdx,
    draftSelectedTradeIdx,
    draftTradePool,
    draftTradesLeft,
    duelRngRef,
    duelsCompleted,
    enemyCardsPlayedRef,
    enterMegastructure,
    flockBoneDrain,
    flockBoneDrainRef,
    flockDisappearingRelics,
    flockDisappearingRelicsRef,
    flockExtraOpeningCard,
    flockExtraOpeningCardRef,
    flockExtraSquirrel,
    flockExtraSquirrelRef,
    flockHandPenalty,
    flockHandPenaltyRef,
    flockNoSquirrelTurns,
    flockNoSquirrelTurnsRef,
    flockNoStartingSquirrel,
    applyBloodPacts,
    bloodPactsRef,
    openBleed,
    flockNoStartingSquirrelRef,
    flockScaleDebtBattles,
    flockScaleDebtBattlesRef,
    flockSquirrelHealthBonus,
    flockSquirrelHealthBonusRef,
    flockStartingScaleBonus,
    flockStartingScaleBonusRef,
    flockStartingScalePenalty,
    flockStartingScalePenaltyRef,
    flockUsedOptions,
    flockWorthySquirrels,
    flockWorthySquirrelsRef,
    getRandomStageName,
    hand,
    hasDefeatedWeaver,
    highestOverkill,
    isCampfireSafe,
    isForcedDevBossRef,
    isRandomizerDraftRef,
    items,
    jarTier,
    level,
    masterDeck,
    masterDeckRef,
    megaLockDepth,
    otkCooldown,
    ouroborosBuffs,
    pendingJarTierRef,
    permanentScaleDebuff,
    phase,
    postBossTimersRef,
    preDuelMapRef,
    prevScreenRef,
    recoverStrandedMap,
    resetArterialShunt,
    resetRunModifiers,
    RUN_SAVE_KEY,
    runLiveRef,
    bossAftermathRef,
    postBossShrinesRef,
    resumeBossReward,
    runSeed,
    runSeedInput,
    runSeedRef,
    runStats,
    runStatsRef,
    seededShuffle,
    setActCutscene,
    setActiveTotem,
    setActiveVows,
    setActMap,
    setBackupState,
    setBattleWonAction,
    setBlood,
    setBones,
    setBossPhase,
    setBossState,
    setBossTotem,
    setCampfireHolding,
    setCatSacrifices,
    setConsecutiveOneTurnWins,
    setCrucifixUsedThisDuel,
    setCurrentStageName,
    setDeck,
    setDialogueQueue,
    setDieModal,
    setDraftFlippingDown,
    setDraftFlippingUp,
    setDraftPlayerDeck,
    setDraftRevealedIndices,
    setDraftSelectedDeckIdx,
    setDraftSelectedTradeIdx,
    setDraftTradePool,
    setDraftTradesLeft,
    setDuelsCompleted,
    setDungeonSession,
    setEnemyBoard,
    setEnemyCardsPlayed,
    setEnemyMaxDuelCards,
    setEnemyQueue,
    setEnemyWavesLeft,
    setFlockBoneDrain,
    setFlockDisappearingRelics,
    setFlockExtraOpeningCard,
    setFlockExtraSquirrel,
    setFlockHandPenalty,
    setFlockNoSquirrelTurns,
    setFlockNoStartingSquirrel,
    setFlockScaleDebtBattles,
    setFlockSquirrelHealthBonus,
    setFlockSquirrelLockDraws,
    setFlockStartingScaleBonus,
    setFlockStartingScalePenalty,
    setFlockUsedOptions,
    setFlockWorthySquirrels,
    setGoobertStamping,
    setHand,
    setHasDefeatedWeaver,
    setHighestOverkill,
    setIsAcornActive,
    setIsBossMatch,
    setIsCampfireSafe,
    setIsTutorialDuel,
    setFirstBattle,
    setItems,
    setItemTargetMode,
    setItemTargetSourceSlot,
    setJarTier,
    setLevel,
    setMasterDeck,
    setMorselStats,
    setOtkCooldown,
    setOuroborosBuffs,
    setPermanentScaleDebuff,
    setPhase,
    setPlayerBoard,
    setPostBossReveal,
    setRunSeed,
    setRunStats,
    setSacrificedUnkillableCardIds,
    setScale,
    setScreen,
    setSelectedHandIndex,
    setSelectedLineage,
    setStage,
    setStartingBones,
    setTotalOverkillDamage,
    setTotemPieces,
    setTurnNumber,
    setWoodcarverClasses,
    stage,
    startingBones,
    startingBonesRef,
    totalOverkillDamage,
    totemPieces,
    triggerBossIntroBanner,
    triggerSfx,
  });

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
      startNextDuel(false);
    } else if (node.type === 'elite_combat') {
      startNextDuel(false, undefined, undefined, { forceEnemyTotem: true });
    } else if (node.type === 'boss') {
      startNextDuel(node.bossType || updatedMap.bossType);
    } else {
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
      else if (node.type === 'dungeon') {
        const seedKey = `${runSeedRef.current || 'run'}:act${updatedMap.act}:${node.id}`;
        const targetAct = updatedMap.act;
        setScreen('FIRST_PERSON_TEST', {
          via: 'doors',
          onSwap: () => setDungeonSession({
            mode: 'NODE_MAZE',
            seedKey,
            act: targetAct,
          }),
        });
      }
    }
  };

  // --- Campfire Event ---
  const {
    initCampfire,
    applyCampfireWarm,
    initAltar,
    applyAltarTransfer,
    initAnvil,
    applyAnvilStrike,
    initFlock,
    handleFlockRepick,
    applyFlockOption,
    confirmFlockDeckRemovals,
    initTotemCarving,
    claimCarvingTribe,
    initCostBargain,
    claimCostBargain,
    initBoneLord,
    confirmBoneLordOffering,
    initMycologists,
    claimMycologistDuplicate,
    confirmMycologistCombine,
    initGoobert,
    confirmGoobertClone,
    CAVE_TRIAL_RULES,
    evaluateCaveTrial,
    initCaveTrial,
    initCardChoice,
    rerollCardChoice,
    initBuildTotem,
  } = useEventHandlers({
    activeVowsRef,
    addLog,
    altarHostId,
    altarSacrificeId,
    anvilSelectedId,
    applyBloodFamineIfActive,
    blood,
    boneLordSelectedIdx,
    campfireBuffType,
    campfireCardIdx,
    campfireStage,
    caveSelectedTrial,
    choiceDealGen,
    choiceIsRare,
    choiceRerollsLeft,
    clearEventTimers,
    deck,
    duelsCompleted,
    flockBoneDrainRef,
    flockDisappearingRelicsRef,
    flockExtraOpeningCardRef,
    flockExtraSquirrelRef,
    flockHandPenaltyRef,
    flockNoSquirrelTurnsRef,
    flockNoStartingSquirrelRef,
    flockPendingRemovals,
    flockRemovalSelectedIds,
    flockRepicksUsed,
    flockScaleDebtBattlesRef,
    flockSelectedSheepId,
    flockSheepList,
    flockSquirrelHealthBonusRef,
    flockStartingScaleBonusRef,
    flockStartingScalePenaltyRef,
    flockUsedOptions,
    flockWorthySquirrelsRef,
    getEventRng,
    goobertSelectedIdx,
    hand,
    isCampfireSafe,
    isEventBusy,
    items,
    masterDeck,
    masterDeckRef,
    mycoOfferedCard,
    mycoSelectedIndices,
    ouroborosBuffs,
    returnToMap,
    runSeed,
    runSeedRef,
    scheduleEventTimer,
    seededShuffle,
    setAltarAnimPhase,
    setAltarHostId,
    setAltarSacrificeId,
    setAltarStageCards,
    setAnvilSelectedId,
    setAnvilStrikeAnim,
    setArchive,
    setAssemblyBodyIdx,
    setAssemblyHeadIdx,
    setBoneLordAnimPhase,
    setBoneLordSelectedIdx,
    setBoneLordStageData,
    setCampfireAnimState,
    setCampfireBuffType,
    setCampfireCardIdx,
    setCampfireHolding,
    setCampfireStage,
    setCarvingPickedTribe,
    setCarvingSummonedCard,
    setCarvingTribes,
    setCaveDrawnCards,
    setCavePassed,
    setCaveRevealCount,
    setCaveRewardCards,
    setCaveSelectedRewardIdx,
    setCaveSelectedTrial,
    setCaveShowRewards,
    setCaveTrials,
    setCaveVerdictReady,
    setChoiceCards,
    setChoiceDealGen,
    setChoiceIsRare,
    setChoiceRerollsLeft,
    setChoiceSelectedIdx,
    setCostBargainPickedType,
    setCostBargainRevealedCard,
    setCostChoices,
    setEffigyStitchingAnim,
    setFlockBoneDrain,
    setFlockDisappearingRelics,
    setFlockExtraOpeningCard,
    setFlockExtraSquirrel,
    setFlockHandPenalty,
    setFlockNoSquirrelTurns,
    setFlockNoStartingSquirrel,
    setFlockPendingRemovals,
    setFlockRemovalSelectedIds,
    setFlockRepicksUsed,
    setFlockScaleDebtBattles,
    setFlockSelectedSheepId,
    setFlockSheepList,
    setFlockSquirrelHealthBonus,
    setFlockStartingScaleBonus,
    setFlockStartingScalePenalty,
    setFlockUsedOptions,
    setFlockWorthySquirrels,
    setGoobertOriginalSnapshot,
    setGoobertSelectedIdx,
    setGoobertStampedCard,
    setGoobertStamping,
    setHoveredTotemRewardIdx,
    setIsCampfireSafe,
    setIsEventBusy,
    setIsTotemFadingOut,
    setItems,
    setMasterDeck,
    setModalAlert,
    setMycoAnimPhase,
    setMycoHasDuplicates,
    setMycoOfferedCard,
    setMycoSelectedIndices,
    setMycoStageCards,
    setScreen,
    setSelectedTotemRewardIdx,
    setStartingBones,
    setTotalOverkillDamage,
    setTotemChoicesHidden,
    setTotemRewardChoices,
    setTotemStage,
    stage,
    startingBones,
    startingBonesRef,
    totalOverkillDamage,
    triggerSfx,
  });

  const { isNewTable, setIsNewTable } = useTableTest({
    setActMap, actMapRef, setCurrentStageName, setStage, setRunStats, setActiveTotem, setTotalOverkillDamage, pendingJarTierRef, setScale, startNextDuel,
  });

  const handleDevForce = (type: string) => {
    // Forcing the event the menu was opened from is a new visit, not a way back to it
    setPreviousScreen('EVENT_CROSSROADS');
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
    else if (type === 'dungeon') {
      const targetAct = actMap?.act || displayStage || 1;
      setScreen('FIRST_PERSON_TEST', {
        via: 'doors',
        onSwap: () => setDungeonSession({
          mode: 'NODE_MAZE',
          seedKey: `dev:${Date.now()}:act${targetAct}`,
          act: targetAct,
        }),
      });
    } else if (type === 'dungeon-boss-woodcarver') {
      setDungeonSession({ mode: 'POST_BOSS', bossKey: 'The Weaver', act: 1 });
      setScreen('FIRST_PERSON_TEST');
    } else if (type === 'dungeon-boss-zealot') {
      setDungeonSession({ mode: 'POST_BOSS', bossKey: 'Zealot', act: 2 });
      setScreen('FIRST_PERSON_TEST');
    } else if (type === 'dungeon-boss-goobert') {
      setDungeonSession({ mode: 'POST_BOSS', bossKey: 'The Begotten', act: 3 });
      setScreen('FIRST_PERSON_TEST');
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
    bossAftermathRef.current = null;
    const currentDeckSize = masterDeckRef.current.length || masterDeck.length;
    const nextMap = generateActMap(targetAct, getBossForAct(targetAct, mapOpts.seed), currentDeckSize, mapOpts);
    setStage(targetAct);
    setActMap(nextMap);
    actMapRef.current = nextMap;
    setCurrentStageName(nextMap.actTitle);
    triggerSfx('draw');
    addLog(`[DEV] Jumped to Act ${targetAct}: ${nextMap.actTitle}.`);
    setScreen('EVENT_CROSSROADS', { via: 'smoke', onSwap: () => setActCutscene(targetAct) });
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
  // The changed pictures of the deck's cloned, crested and sewn cards are painted before a screen shows them
  useEffect(() => {
    for (const card of masterDeck) {
      const look = getArtLook(card, hasMoreSigilsThanOriginal);
      if (!look) continue;
      void warmArtLook(getArchBackdropUrl(BASE), look);
      void warmArtLook(getCardArtUrl(card), look);
    }
  }, [masterDeck]);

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
        setSigilDetailModal={setSigilDetailModal}
      />
    );
  };

    const cancelPortraitScrabbleHold = () => {
      if (portraitHoldRafRef.current !== null) {
        window.cancelAnimationFrame(portraitHoldRafRef.current);
        portraitHoldRafRef.current = null;
      }
      portraitHoldStartRef.current = null;
      setPortraitHoldGlow(0);
    };

    const startPortraitScrabbleHold = (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (portraitHoldRafRef.current !== null) {
        window.cancelAnimationFrame(portraitHoldRafRef.current);
      }
      portraitHoldStartRef.current = e.timeStamp;
      setPortraitHoldGlow(0);

      const step = (now: number) => {
        if (portraitHoldStartRef.current === null) return;
        if (window.innerWidth > window.innerHeight) {
          cancelPortraitScrabbleHold();
          return;
        }
        const elapsed = now - portraitHoldStartRef.current;
        if (elapsed >= 4000) {
          portraitHoldStartRef.current = null;
          portraitHoldRafRef.current = null;
          setPortraitHoldGlow(0);
          setScreen('SCRABBLE');
          return;
        }
        if (elapsed >= 800) {
          const t = Math.min(1, (elapsed - 800) / 3200);
          setPortraitHoldGlow(t * (0.25 + 0.75 * t));
        }
        portraitHoldRafRef.current = window.requestAnimationFrame(step);
      };
      portraitHoldRafRef.current = window.requestAnimationFrame(step);
    };

    // Judged by when the finger came down and went up: a slow machine may draw no frame in time
    const endPortraitScrabbleHold = (e: React.PointerEvent) => {
      const isDone = portraitHoldStartRef.current !== null && e.timeStamp - portraitHoldStartRef.current >= 4000;
      cancelPortraitScrabbleHold();
      if (isDone) setScreen('SCRABBLE');
    };

    // First child of both roots, so it keeps running while one replaces the other
    const coverLayer = (
      <ScreenCoverLayer cover={screenCover} onShut={onCoverShut} onGone={onCoverGone} lite={liteMode} />
    );

    if (screen === 'SCRABBLE') {
      return (
        <>
        {coverLayer}
        <div
          id="scrabble-viewport"
          className="fixed inset-0 z-[10000] overflow-hidden bg-stone-950 overscroll-none"
        >
          <React.Suspense
            fallback={
              <div className="h-full w-full flex items-center justify-center bg-stone-950 text-amber-200 font-mono text-xs tracking-widest uppercase">
                Loading Bone &amp; Tile...
                <ScreenLoading />
              </div>
            }
          >
            <ScrabbleScreen
              initialRoomCode={initialScrabbleRoom}
              onExit={() => {
                setInitialScrabbleRoom(undefined);
                setScreen('SPLASH');
              }}
            />
          </React.Suspense>
        </div>
        </>
      );
    }

    return (
      <>
      {coverLayer}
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
        {/* Secret 5-Tap Trigger. Not on Caverns of Tob: this unscaled top-centre strip sits over the
            HUD's Limbs button whenever the game is drawn near 1:1 and swallows clicks on its top half. */}
        {screen !== 'CAVERNS_OF_TOB' && screen !== 'HOWDAH' && (
          <div
            onClick={handleSecretDevTap}
            data-needle={screen === 'SPLASH' || undefined}
            className="fixed top-0 left-1/2 -translate-x-1/2 w-24 h-10 z-[9999] cursor-default select-none pointer-events-auto"
          />
        )}
        <StageWings stageRef={gameContainerRef} scale={canvasScale} />
        <div
          id="game-container"
          ref={gameContainerRef}
        style={{
          width: 1280,
          height: 720,
          transform: `scale(${canvasScale})`,
          transformOrigin: 'center center',
          flexShrink: 0,
          // The map runs on beside the stage on wide screens
          overflow: screen === 'EVENT_CROSSROADS' ? 'visible' : 'hidden',
          position: 'relative',
          backgroundColor: (screen === 'FIRST_PERSON_TEST' && deckOnScreen) ? 'transparent' : '#140e0a',
          zIndex: (screen === 'FIRST_PERSON_TEST' && deckOnScreen) ? 60 : undefined,
          // Not hidden behind an act cutscene: showing the map again as it fades froze the fade for most of a second
          visibility: (screen === 'FIRST_PERSON_TEST' && !deckOnScreen) ? 'hidden' : 'visible',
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

        {/* Active Stage Screen Container */}
        <div
          ref={screenStageRef}
          data-archive-open={archiveSettled ? 'true' : undefined}
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            zIndex: 20,
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden',
          }}
          className={`flex flex-col text-slate-200 ${screen === 'EVENT_CROSSROADS' ? '' : 'overflow-hidden'} font-sans select-none ${getStageBgClass(stage, isBossMatch)}`}
        >
        {/* =========================================================================
            SPLASH SCREEN
           ========================================================================= */}
        {screen === 'SPLASH' && (
        <React.Suspense fallback={<ScreenLoading />}>
          <SplashScreen
            discordGif={discordGif}
            severRun={severRun}
            discordError={discordError}
            discordInput={discordInput}
            handleAttemptUnlock={handleAttemptUnlock}
            handleContinueRun={handleContinueRun}
            handleDiscordClick={handleDiscordClick}
            isRitualReady={isRitualReady}
            ritualReadyProgress={ritualReadyProgress}
            savedRunExists={savedRunExists}
            archive={archive}
            setArchiveModalTab={setArchiveModalTab}
            setAudioEnabled={setAudioEnabled}
            setDiscordError={setDiscordError}
            setDiscordInput={setDiscordInput}
            setScreen={setScreen}
            setShowDiscordPrompt={setShowDiscordPrompt}
            showDiscordPrompt={showDiscordPrompt}
            unlockedDiscordUrl={unlockedDiscordUrl}
            startTutorialDuel={startFirstDuel}
            hasCompletedTutorial={hasCompletedTutorial}
            isAscended={isAscendedArchive(archive)}
            liteMode={liteMode}
            toggleLiteMode={toggleLiteMode}
            ascendedMusic={ascendedMusic}
            toggleAscendedMusic={toggleAscendedMusic}
            musicVol={musicVol}
            setMusicVol={setMusicVol}
            sfxVol={sfxVol}
            setSfxVol={setSfxVol}
            isMegastructureLocked={megaLockDepth !== null}
            onResumeMegastructure={handleResumeMegastructure}
          />
        </React.Suspense>
      )}

      {/* =========================================================================
          STARTER DECK SELECTION SCREEN
         ========================================================================= */}
      {screen === 'DECK_SELECT' && (
        <React.Suspense fallback={<ScreenLoading />}>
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
            isScreenCovered={isScreenCovered}
            liteMode={liteMode}
          />
        </React.Suspense>
      )}

      {/* =========================================================================
          GENERIC GAME OVER SCREEN
         ========================================================================= */}
      {screen === 'GAME_OVER' && (
        <React.Suspense fallback={<ScreenLoading />}>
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
      {/* =========================================================================
          DRAFT SCREEN (PELT TRADING)
         ========================================================================= */}
      {((['DRAFT', 'EVENT_CROSSROADS', 'EVENT_ITEMS', 'EVENT_CAMPFIRE', 'EVENT_ALTAR', 'EVENT_ANVIL', 'EVENT_FLOCK', 'EVENT_TOTEM_CARVING', 'EVENT_COST_BARGAIN', 'EVENT_BONE_LORD', 'EVENT_MYCOLOGIST', 'EVENT_GOOBERT', 'EVENT_CAVE_TRIAL', 'EVENT_BUILD_TOTEM', 'EVENT_CARD_CHOICE', 'EVENT_HOARDER_SEARCH'].includes(screen) ) || deckOnScreen) && (
        <React.Suspense fallback={<ScreenLoading />}>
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
              actCutscene,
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
              choiceIsRare,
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
              handleStrikePact,
              pactChoices,
              pactNotice,
              vesselChoices,
              handleSelectMapNode,
              hasMoreSigilsThanOriginal,
              hoarderSelectedIdx,
              hoveredTotemRewardIdx,
              isCampfireSafe,
              isEventBusy,
              isScreenCovered,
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
              selectedLineage,
              renderCard,
              rerollCardChoice,
              returnToMap,
              finalBossesDefeated: runStats.finalBossesDefeated,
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
        <React.Suspense fallback={<ScreenLoading />}>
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
            encounter={duelsCompleted + 1}
            enemyBoard={enemyBoard}
            enemyCardsPlayed={enemyCardsPlayed}
            enemyMaxDuelCards={enemyMaxDuelCards}
            enemyQueue={enemyQueue}
            getCardAttack={getCardAttack}
            getRequiredScaleWinDamage={getRequiredScaleWinDamage}
            handleDevForce={handleDevForce}
            handleDevJumpAct={handleDevJumpAct}
            handleDevNewHand={handleDevNewHand}
            playFirstDuel={startFirstDuel}
            resetLessons={() => {
              forgetLessons();
              setHasCompletedTutorial(false);
              addLog('[DEV] Tutorials and event notes reset.');
            }}
            handleWinMatch={handleWinMatch}
            staunchBleed={staunchBleed}
            severRun={severRun}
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
            devTriggerPostBossReveal={devTriggerPostBossReveal}
            devTriggerSandbox={devTriggerSandbox}
            devTriggerCombatRange={devTriggerCombatRange}
            isMegastructureLocked={megaLockDepth !== null}
            onClearMegaLock={handleClearMegaLock}
            onResetMegaStory={handleResetMegaStory}
            onResetFullMegaCampaign={handleResetFullMegaCampaign}
          />
        </React.Suspense>
      )}

      {screen === 'CREATURE_ARENA' && (
        <React.Suspense fallback={<ScreenLoading />}>
          <CreatureArenaScreen onExit={() => setScreen('SPLASH')} />
        </React.Suspense>
      )}

      {screen === 'BONE_STUD' && (
        <React.Suspense fallback={<ScreenLoading />}>
          <BoneStudScreen onExit={() => setScreen('SPLASH')} />
        </React.Suspense>
      )}

      {screen === 'HOWDAH' && (
        <React.Suspense fallback={<ScreenLoading />}>
          <HowdahScreen onExit={() => setScreen('SPLASH')} />
        </React.Suspense>
      )}

      {screen === 'CAVERNS_OF_TOB' && (
        <React.Suspense fallback={<ScreenLoading />}>
          <CavernsOfTobScreen onExit={() => setScreen('SPLASH')} />
        </React.Suspense>
      )}

      {screen === 'NACHT_COOP' && (
        <React.Suspense fallback={<ScreenLoading />}>
          <NachtCoopLobby
            onExit={() => setScreen('SPLASH')}
            onLaunch={(cfg) => {
              setDungeonSession({
                mode: 'SANDBOX',
                initialMegaDepth: 0,
                initialCombatRange: false,
                initialNacht: true,
                nachtCoop: cfg,
              });
              setScreen('FIRST_PERSON_TEST');
            }}
          />
        </React.Suspense>
      )}

      {/* =========================================================================
          DUEL BATTLEFIELD SCREEN (WITH AUTHENTIC LAYOUT & BOTTOM CONTROLS)
         ========================================================================= */}
      {(screen === 'DUEL' || screen === 'EVENT_HOARDER_SEARCH') && (
        <DuelScreen
          ctx={{
            activeAttacker,
            isScreenCovered,
            activeDefendingLane,
            activeItemVfx,
            activeTotem,
            actMap,
            archive,
            battleDrag,
            battleHold,
            battleWonAction,
            battleWonIsBoss,
            evolutionReveal,
            lineageGift: isTutorialDuel ? null : getDuelGift(selectedLineage),
            blood,
            bones,
            boneShaking,
            bossIntroBanner,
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
            dismissPhaseTransition,
            displayStage,
            droppingQueueLane,
            duelFieldRef,
            duelsCompleted,
            endTutorialDuel,
            isTaught: isTutorialDuel || Boolean(firstBattle),
            isNewTable,
            lessons,
            relicsShown: firstBattle ? relicsStocked : items.length,
            startFirstDuel,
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
            finalBossesDefeated: runStats.finalBossesDefeated,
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
            turnNumber,
            tutorialOutro,
            zealotParalyzedBanner,
            zeroPowerShakingCard,
          }}
        />
      )}
      </div>

      {TABLE_TEST.isOn && <TableTestPanel isNewTable={isNewTable} onLook={setIsNewTable} onPour={(oz) => setTotalOverkillDamage((prev) => prev + oz)} />}

      {isTutorialGlitching && (
        <GlitchCut
          liteMode={liteMode}
          stageRef={screenStageRef}
          playSfx={triggerSfx}
          onCovered={leaveTutorialDuel}
          onDone={() => setIsTutorialGlitching(false)}
        />
      )}

      <StageOverlays
        ctx={{
          activeTotem,
          addLog,
          applySquirrelDrawCost,
          deck,
          dieModal,
          duelRngRef,
          flockSquirrelHealthBonusRef,
          flockWorthySquirrelsRef,
          isAcornActive,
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
        }}
      />
      </div>
    <ViewportPreFpsOverlays
      ctx={{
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
        isScreenCovered,
        items,
        liteMode,
        lossQuote,
        masterDeck,
        phase,
        playerBoard,
        postBossReveal,
        renderCard,
        finalBossesDefeated: runStats.finalBossesDefeated,
        runSeed,
        scale,
        setActCutscene,
        startingBones,
        totalOverkillDamage,
      }}
    />

      {screen === 'FIRST_PERSON_TEST' && (
        <div className="fixed inset-0 z-[50] bg-[#040305] overflow-hidden flex items-center justify-center">
          <div
            data-maze-entry={dungeonSession?.mode === 'NODE_MAZE' ? (isScreenCovered ? 'shut' : 'open') : undefined}
            className="relative shrink-0 overflow-hidden"
            style={{
              width: 1280,
              height: 720,
              transform: `scale(${canvasScale})`,
              transformOrigin: 'center center',
            }}
          >
            {showDevTools && !postBossReveal && (
              <div
                className="absolute top-[160px] right-4 z-[65]"
                onPointerDown={(e) => e.stopPropagation()}
              >
                {dungeonSession?.mode === 'SANDBOX' ? (
                  <button
                    type="button"
                    onClick={openDevMenu}
                    title="Open Dev Menu"
                    className="px-2.5 py-1 bg-[#0a0e13]/90 hover:bg-[#141c26] border border-[#334155] hover:border-[#64748b] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#94a3b8] hover:text-[#cbd5e1] cursor-pointer"
                  >
                    SYS // DEV
                  </button>
                ) : (
                  <RitualSlateButton
                    onClick={openDevMenu}
                    label="DEV MENU"
                    title="Open Dev Menu"
                    variant="dev"
                    compact={true}
                  />
                )}
              </div>
            )}
            <React.Suspense fallback={<ScreenLoading />}>
          <FirstPersonTestScreen
            mode={dungeonSession?.mode || 'SANDBOX'}
            bossKey={dungeonSession?.bossKey}
            seedKey={dungeonSession?.seedKey}
            act={dungeonSession?.act || actMap?.act || 1}
            masterDeck={masterDeck}
            liteMode={liteMode}
            showDevTools={showDevTools}
            openDevMenu={openDevMenu}
            megaDebugEnabled={megaDebugEnabled}
            setMegaDebugEnabled={setMegaDebugEnabled}
            stalkerEnabled={megaStalkerEnabled}
            setStalkerEnabled={setMegaStalkerEnabled}
            initialMegaDepth={dungeonSession?.initialMegaDepth}
            initialCombatRange={dungeonSession?.initialCombatRange}
            initialNacht={dungeonSession?.initialNacht}
            nachtCoop={dungeonSession?.nachtCoop}
            onMegaDepthChange={(depth) => {
              if (megaExitingRef.current || !dungeonSession || dungeonSession.mode !== 'SANDBOX' || dungeonSession.initialNacht || dungeonSession.nachtCoop || dungeonSession.initialCombatRange) return;
              const normalized = writeMegastructureLock(depth);
              megaDepthRef.current = normalized;
              setMegaLockDepth(normalized);
            }}
            isPaused={showPauseMenu || showViewDeck || showAudioSettings}
            onRequestPause={() => setShowPauseMenu(true)}
            onSwapDeckCard={(deckIndex, offeredCard) => {
              const cloned = cloneCard(offeredCard, ouroborosBuffs);
              setMasterDeck((prev) => {
                const next = prev.map((c, idx) => (idx === deckIndex ? cloned : c));
                masterDeckRef.current = next;
                return next;
              });
              addLog(`Traded vessel for ${getCardDisplayName(offeredCard.name)} in the subterranean labyrinth.`);
            }}
            initialUsedShrineIds={dungeonSession?.mode === 'POST_BOSS' && bossAftermathRef.current === 'ROOM' ? postBossShrinesRef.current : undefined}
            onShrineUsed={(id) => {
              if (dungeonSession?.mode !== 'POST_BOSS' || bossAftermathRef.current !== 'ROOM') return;
              if (!postBossShrinesRef.current.includes(id)) postBossShrinesRef.current = [...postBossShrinesRef.current, id];
            }}
            onGrantStartingBones={(amount) => {
              setStartingBones((prev) => prev + amount);
              addLog(`Bone Altar blessed your next duel with +${amount} starting Bones.`);
            }}
            onBestowRandomSigil={(deckIndex, sigil) => {
              setMasterDeck((prev) => {
                const next = prev.map((c, idx) =>
                  idx === deckIndex ? { ...c, sigils: Array.from(new Set([...(c.sigils || []), sigil])) } : c
                );
                masterDeckRef.current = next;
                return next;
              });
              addLog(`Carved [${getSigilDisplayName(sigil)}] onto a vessel at the subterranean Bone Altar.`);
            }}
            onExit={(outcome) => {
              const activeSession = dungeonSession;
              if (outcome === 'ENTER_MEGASTRUCTURE') {
                if (megaLockDepth === null && readMegastructureLockSync() === null) {
                  resetMegaStoryState();
                }
                enterMegastructure(0);
                return;
              }
              const isMegaCampaign = activeSession?.mode === 'SANDBOX' && !activeSession?.initialNacht && !activeSession?.nachtCoop && !activeSession?.initialCombatRange;
              if (isMegaCampaign && (outcome === 'RETURN' || outcome === 'NEXT_ACT')) {
                megaExitingRef.current = true;
                handleClearMegaLock();
                setDungeonSession(null);
              }
              if (activeSession?.mode === 'POST_BOSS' && activeSession.pendingNextMap && activeSession.pendingNextAct) {
                const nextMap = activeSession.pendingNextMap;
                bossAftermathRef.current = null;
                setActMap(nextMap);
                actMapRef.current = nextMap;
                setCurrentStageName(nextMap.actTitle);
                triggerSfx('draw');
                addLog(`Unrolled parchment for ${nextMap.actSubtitle}: ${nextMap.actTitle}.`);
                const nextAct = activeSession.pendingNextAct;
                setScreen('EVENT_CROSSROADS', { onSwap: () => setActCutscene(nextAct) });
              } else if (activeSession?.mode === 'NODE_MAZE') {
                setScreen('EVENT_CROSSROADS', { via: 'doors', onSwap: () => { preDuelMapRef.current = null; } });
              } else if (
                isMegaCampaign &&
                actMapRef.current &&
                (outcome === 'NEXT_ACT' || (outcome === 'RETURN' && actMapRef.current.completedBoss))
              ) {
                const curAct = actMapRef.current?.act || actMap?.act || displayStage || 1;
                const nextAct = Math.min(4, curAct + 1) as 1 | 2 | 3 | 4;
                const mapOpts = {
                  seed: runSeedRef.current || undefined,
                  allEliteRow2: activeVowsRef.current.includes('all_elite_row2'),
                  forcedHand: activeVowsRef.current.includes('forced_hand'),
                };
                const currentDeckSize = Math.max(5, masterDeckRef.current.length || masterDeck.length);
                const nextMap = generateActMap(nextAct, getBossForAct(nextAct, mapOpts.seed), currentDeckSize, mapOpts);
                setStage(nextAct);
                setActMap(nextMap);
                actMapRef.current = nextMap;
                setCurrentStageName(nextMap.actTitle);
                triggerSfx('draw');
                addLog(`Ascended from subterranean substructure -> Act ${nextAct}: ${nextMap.actTitle}.`);
                setScreen('EVENT_CROSSROADS', { onSwap: () => setActCutscene(nextAct) });
              } else if (isMegaCampaign && actMapRef.current && outcome === 'RETURN') {
                setScreen('EVENT_CROSSROADS');
              } else if (activeSession?.initialNacht || activeSession?.nachtCoop?.mode === 'COOP') {
                setScreen('SPLASH', { onSwap: () => setDungeonSession(null) });
              } else if (activeSession?.mode === 'SANDBOX' && (outcome === 'RETURN' || outcome === 'NEXT_ACT')) {
                setScreen(showDevTools ? 'DEV_MENU' : 'SPLASH');
              } else {
                setScreen(showDevTools ? 'DEV_MENU' : actMapRef.current ? 'EVENT_CROSSROADS' : 'SPLASH');
              }
            }}
          />
        </React.Suspense>
          </div>
        </div>
      )}



      <ViewportPostFpsOverlays
        ctx={{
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
          playTitleMusic,
          cancelPortraitScrabbleHold,
          endPortraitScrabbleHold,
          startPortraitScrabbleHold,
        }}
      />

    </div>
      </>
  );
}