import React, { useCallback } from 'react';
import type { BossAftermath, RunSaveData } from '../App';
import type { FlockOptionId } from '../App';
import { sanitizeBloodPacts, type BloodPactId } from '../data/bloodPacts';
import { applyBegottenStamp, getBleedRule, getEnemyAttackCaps, getLapName, getWinTargetForLap, isStarterDraftEligible } from '../engine/gameRules';
import type { NachtCoopConfig } from '../utils/nachtCoop';
import { ActMapData, generateActMap, getBossForAct, getOrInitBossOrder } from '../data/mapGenerator';
import type { ActBossType } from '../data/mapGenerator';
import { RITUAL_VOW_MAP, createSeededRng, deriveNextRunSeed, generateRandomSeed, normalizeSeed, type VowId } from '../utils/seededRng';
import { Tribe, CardDef, Totem, GamePhase, ScreenState, RunStats, BossCombatState, TOKEN_SQUIRREL, TOKEN_PELT, CARD_STONE_WALL, CARD_FELLED_TREE, MAIN_DECK_POOL, ALL_CARD_LOOKUP, ItemId, WOODCARVER_BOSS_TOTEM_SIGILS, ENEMY_MAIN_DECK_POOL, cloneCard, transformAmorphous, applyPlayerTotem, getSigilDisplayName, cardMatchesTribe } from '../data/gameData';
import { LINEAGE_STARTERS, PACK_HUNGER_COLOSSUS_COST, inferLineageFromDeck } from '../data/lineages';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { readMegastructureLockSync } from '../utils/megastructureLock';
import { type PersistentArchive } from '../data/archive';

export interface RunProgressionCtx {
  activeTotem: Totem;
  activeVows: VowId[];
  activeVowsRef: React.MutableRefObject<VowId[]>;
  actMap: ActMapData | null;
  actMapRef: React.MutableRefObject<ActMapData | null>;
  archive: PersistentArchive;
  blood: number;
  catSacrifices: number;
  consecutiveOneTurnWins: number;
  currentStageName: string;
  deck: CardDef[];
  draftFlippingDown: boolean;
  draftFlippingUp: boolean;
  draftPlayerDeck: CardDef[];
  draftSelectedDeckIdx: number | null;
  draftSelectedTradeIdx: number | null;
  draftTradePool: (CardDef | null)[];
  draftTradesLeft: number;
  duelRngRef: React.MutableRefObject<() => number>;
  duelsCompleted: number;
  enemyCardsPlayedRef: React.MutableRefObject<number>;
  flockBoneDrain: boolean;
  flockBoneDrainRef: React.MutableRefObject<boolean>;
  flockDisappearingRelics: boolean;
  flockDisappearingRelicsRef: React.MutableRefObject<boolean>;
  flockExtraOpeningCard: boolean;
  flockExtraOpeningCardRef: React.MutableRefObject<boolean>;
  flockExtraSquirrel: boolean;
  flockExtraSquirrelRef: React.MutableRefObject<boolean>;
  flockHandPenalty: boolean;
  flockHandPenaltyRef: React.MutableRefObject<boolean>;
  flockNoSquirrelTurns: boolean;
  flockNoSquirrelTurnsRef: React.MutableRefObject<boolean>;
  flockNoStartingSquirrel: boolean;
  flockNoStartingSquirrelRef: React.MutableRefObject<boolean>;
  applyBloodPacts: (next: BloodPactId[]) => void;
  openBleed: (openedTurn: number, atDuelStart?: boolean) => void;
  bloodPactsRef: React.MutableRefObject<BloodPactId[]>;
  selectedLineageRef: React.MutableRefObject<string | null>;
  flockScaleDebtBattles: number;
  flockScaleDebtBattlesRef: React.MutableRefObject<number>;
  flockSquirrelHealthBonus: number;
  flockSquirrelHealthBonusRef: React.MutableRefObject<number>;
  flockStartingScaleBonus: boolean;
  flockStartingScaleBonusRef: React.MutableRefObject<boolean>;
  flockStartingScalePenalty: boolean;
  flockStartingScalePenaltyRef: React.MutableRefObject<boolean>;
  flockUsedOptions: FlockOptionId[];
  flockWorthySquirrels: boolean;
  flockWorthySquirrelsRef: React.MutableRefObject<boolean>;
  hand: CardDef[];
  hasDefeatedWeaver: boolean;
  highestOverkill: number;
  isCampfireSafe: boolean;
  isForcedDevBossRef: React.MutableRefObject<boolean>;
  isRandomizerDraftRef: React.MutableRefObject<boolean>;
  items: (ItemId | null)[];
  jarTier: 1 | 2 | 3;
  level: number;
  masterDeck: CardDef[];
  masterDeckRef: React.MutableRefObject<CardDef[]>;
  megaLockDepth: number | null;
  otkCooldown: number;
  ouroborosBuffs: number;
  pendingJarTierRef: React.MutableRefObject<1 | 2 | 3>;
  permanentScaleDebuff: number;
  phase: GamePhase;
  postBossTimersRef: React.MutableRefObject<number[]>;
  preDuelMapRef: React.MutableRefObject<ActMapData | null>;
  prevScreenRef: React.MutableRefObject<ScreenState>;
  runLiveRef: React.MutableRefObject<boolean>;
  bossAftermathRef: React.MutableRefObject<BossAftermath | null>;
  postBossShrinesRef: React.MutableRefObject<string[]>;
  resumeBossReward: (reward?: RunSaveData['aftermathReward']) => void;
  runSeed: string;
  runSeedInput: string;
  runSeedRef: React.MutableRefObject<string>;
  runStats: RunStats;
  runStatsRef: React.MutableRefObject<RunStats>;
  seededShuffle: <T>(arr: T[], rng: () => number) => T[];
  setActCutscene: React.Dispatch<React.SetStateAction<number | null>>;
  setActiveTotem: React.Dispatch<React.SetStateAction<Totem>>;
  setActiveVows: React.Dispatch<React.SetStateAction<VowId[]>>;
  setActMap: React.Dispatch<React.SetStateAction<ActMapData | null>>;
  setBackupState: React.Dispatch<React.SetStateAction<{ playerBoard: (CardDef | null)[]; blood: number; bones: number; hand: CardDef[]; morselStats: { attack: number; health: number }; } | null>>;
  setBattleWonAction: React.Dispatch<React.SetStateAction<(() => void) | null>>;
  setBlood: React.Dispatch<React.SetStateAction<number>>;
  setBones: React.Dispatch<React.SetStateAction<number>>;
  setBossPhase: React.Dispatch<React.SetStateAction<number>>;
  setBossState: React.Dispatch<React.SetStateAction<BossCombatState>>;
  setBossTotem: React.Dispatch<React.SetStateAction<{ class: Tribe; sigil: string } | null>>;
  setCampfireHolding: React.Dispatch<React.SetStateAction<boolean>>;
  setCatSacrifices: React.Dispatch<React.SetStateAction<number>>;
  setConsecutiveOneTurnWins: React.Dispatch<React.SetStateAction<number>>;
  setCrucifixUsedThisDuel: React.Dispatch<React.SetStateAction<boolean>>;
  setCurrentStageName: React.Dispatch<React.SetStateAction<string>>;
  setDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setDialogueQueue: React.Dispatch<React.SetStateAction<string[]>>;
  setDialogueTotalSteps: React.Dispatch<React.SetStateAction<number>>;
  setDieModal: React.Dispatch<React.SetStateAction<{ roll: number; count: number } | null>>;
  setDraftFlippingDown: React.Dispatch<React.SetStateAction<boolean>>;
  setDraftFlippingUp: React.Dispatch<React.SetStateAction<boolean>>;
  setDraftPlayerDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setDraftRevealedIndices: React.Dispatch<React.SetStateAction<number[]>>;
  setDraftSelectedDeckIdx: React.Dispatch<React.SetStateAction<number | null>>;
  setDraftSelectedTradeIdx: React.Dispatch<React.SetStateAction<number | null>>;
  setDraftTradePool: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setDraftTradesLeft: React.Dispatch<React.SetStateAction<number>>;
  setDuelsCompleted: React.Dispatch<React.SetStateAction<number>>;
  setDungeonSession: React.Dispatch<React.SetStateAction<{ mode: 'POST_BOSS' | 'NODE_MAZE' | 'SANDBOX'; bossKey?: ActBossType; seedKey?: string; act?: number; pendingNextAct?: number; pendingNextMap?: ActMapData; initialMegaDepth?: number; initialCombatRange?: boolean; initialNacht?: boolean; nachtCoop?: NachtCoopConfig | null; } | null>>;
  setEnemyBoard: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setEnemyCardsPlayed: React.Dispatch<React.SetStateAction<number>>;
  setEnemyMaxDuelCards: React.Dispatch<React.SetStateAction<number>>;
  setEnemyQueue: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setEnemyWavesLeft: React.Dispatch<React.SetStateAction<number>>;
  setFlockBoneDrain: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockDisappearingRelics: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockExtraOpeningCard: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockExtraSquirrel: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockHandPenalty: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockNoSquirrelTurns: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockNoStartingSquirrel: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockScaleDebtBattles: React.Dispatch<React.SetStateAction<number>>;
  setFlockSquirrelHealthBonus: React.Dispatch<React.SetStateAction<number>>;
  setFlockSquirrelLockDraws: React.Dispatch<React.SetStateAction<number>>;
  setFlockStartingScaleBonus: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockStartingScalePenalty: React.Dispatch<React.SetStateAction<boolean>>;
  setFlockUsedOptions: React.Dispatch<React.SetStateAction<FlockOptionId[]>>;
  setFlockWorthySquirrels: React.Dispatch<React.SetStateAction<boolean>>;
  setGoobertStamping: React.Dispatch<React.SetStateAction<boolean>>;
  setHand: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setHasDefeatedWeaver: React.Dispatch<React.SetStateAction<boolean>>;
  setHighestOverkill: React.Dispatch<React.SetStateAction<number>>;
  setIsAcornActive: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBossMatch: React.Dispatch<React.SetStateAction<boolean>>;
  setIsCampfireSafe: React.Dispatch<React.SetStateAction<boolean>>;
  setIsTutorialDuel: React.Dispatch<React.SetStateAction<boolean>>;
  setItems: React.Dispatch<React.SetStateAction<(ItemId | null)[]>>;
  setItemTargetMode: React.Dispatch<React.SetStateAction<ItemId | null>>;
  setItemTargetSourceSlot: React.Dispatch<React.SetStateAction<number | null>>;
  setJarTier: React.Dispatch<React.SetStateAction<1 | 2 | 3>>;
  setLevel: React.Dispatch<React.SetStateAction<number>>;
  setMasterDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setMorselStats: React.Dispatch<React.SetStateAction<{ attack: number; health: number }>>;
  setOtkCooldown: React.Dispatch<React.SetStateAction<number>>;
  setOuroborosBuffs: React.Dispatch<React.SetStateAction<number>>;
  setPermanentScaleDebuff: React.Dispatch<React.SetStateAction<number>>;
  setPhase: React.Dispatch<React.SetStateAction<GamePhase>>;
  setPlayerBoard: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setPostBossReveal: React.Dispatch<React.SetStateAction<{ bossKey: 'The Weaver' | 'Zealot' | 'The Begotten' | 'BoneLord'; mapSnapshot: ActMapData; phase: 'WIPE' | 'GLYPH' | 'SLIDE' | 'ENTER'; } | null>>;
  setRunSeed: React.Dispatch<React.SetStateAction<string>>;
  setRunStats: React.Dispatch<React.SetStateAction<RunStats>>;
  setSacrificedUnkillableCardIds: React.Dispatch<React.SetStateAction<string[]>>;
  setScale: React.Dispatch<React.SetStateAction<number>>;
  setScreenRaw: React.Dispatch<React.SetStateAction<ScreenState>>;
  setSelectedHandIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setSelectedLineage: React.Dispatch<React.SetStateAction<string | null>>;
  setShowContinueModal: React.Dispatch<React.SetStateAction<boolean>>;
  setSmokePhase: React.Dispatch<React.SetStateAction<'IDLE' | 'IN' | 'OUT'>>;
  setStage: React.Dispatch<React.SetStateAction<number>>;
  setStartingBones: React.Dispatch<React.SetStateAction<number>>;
  setTotalOverkillDamage: React.Dispatch<React.SetStateAction<number>>;
  setTotemPieces: React.Dispatch<React.SetStateAction<Array<{ type: 'head' | 'body'; value: string }>>>;
  setTurnNumber: React.Dispatch<React.SetStateAction<number>>;
  setTutorialQueueTriggered: React.Dispatch<React.SetStateAction<boolean>>;
  setTutorialSacrificeTriggered: React.Dispatch<React.SetStateAction<boolean>>;
  setTutorialTurn2Triggered: React.Dispatch<React.SetStateAction<boolean>>;
  setWoodcarverClasses: React.Dispatch<React.SetStateAction<Tribe[]>>;
  stage: number;
  startingBones: number;
  startingBonesRef: React.MutableRefObject<number>;
  totalOverkillDamage: number;
  totemPieces: Array<{ type: 'head' | 'body'; value: string }>;
  [key: string]: any;
}

export function useRunProgression(ctx: RunProgressionCtx) {
  const {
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
    flockNoStartingSquirrelRef,
    applyBloodPacts,
    bloodPactsRef,
    openBleed,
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
    setDialogueTotalSteps,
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
    setScreenRaw,
    setSelectedHandIndex,
    setSelectedLineage,
    setShowContinueModal,
    setSmokePhase,
    setStage,
    setStartingBones,
    setTotalOverkillDamage,
    setTotemPieces,
    setTurnNumber,
    setTutorialQueueTriggered,
    setTutorialSacrificeTriggered,
    setTutorialTurn2Triggered,
    setWoodcarverClasses,
    stage,
    startingBones,
    startingBonesRef,
    totalOverkillDamage,
    totemPieces,
    triggerBattleWipe,
    triggerBossIntroBanner,
    triggerSfx,
  } = ctx;

  const applySavedRunData = (data: RunSaveData, intoMegastructure = false) => {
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
      applyBloodPacts(sanitizeBloodPacts(data.bloodPacts));
      const inferredBossesDefeated = data.runStats?.bossesDefeated ?? Math.max(0, restoredStage - 1);

      // The win is credited to this deck, so it must come back with the run
      setSelectedLineage(data.lineage ?? inferLineageFromDeck(data.masterDeck));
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
      const restoredVows: VowId[] = Array.isArray(data.activeVows)
        ? data.activeVows.filter(id => RITUAL_VOW_MAP[id]) // drops vows that no longer exist
        : [];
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
      // A felled boss still owes its reward, its room, or the final choice; the map stays on that boss
      // until they are done. Saves from before these were recorded go to the room.
      const owed: BossAftermath | null =
        data.aftermath === 'RITUAL'
          ? 'RITUAL'
          : rawRestoredMap.completedBoss && rawRestoredMap.act < 4 && rawRestoredMap.bossType !== 'BoneLord'
            ? (data.aftermath === 'REWARD' ? 'REWARD' : 'ROOM')
            : null;
      bossAftermathRef.current = intoMegastructure ? null : owed;
      postBossShrinesRef.current = Array.isArray(data.aftermathShrines) ? data.aftermathShrines : [];
      const restoredMap = owed
        ? rawRestoredMap
        : rawRestoredMap.completedBoss
        ? generateActMap(
            Math.min(4, rawRestoredMap.act + 1),
            getBossForAct(Math.min(4, rawRestoredMap.act + 1), restoredMapOpts.seed),
            data.masterDeck?.length || 5,
            restoredMapOpts
          )
        : recoverStrandedMap(rawRestoredMap, data.masterDeck?.length || 5, restoredMapOpts);
      runLiveRef.current = true;
      setActMap(restoredMap);
      actMapRef.current = restoredMap;
      setCurrentStageName(restoredMap.actTitle);
  };

  // The room behind a felled boss, holding the next act's map until the player walks out
  const openPostBossRoom = (bossMap: ActMapData) => {
    const nextAct = Math.min(4, bossMap.act + 1);
    const seed = runSeedRef.current || undefined;
    bossAftermathRef.current = 'ROOM';
    setDungeonSession({
      mode: 'POST_BOSS',
      bossKey: bossMap.bossType,
      act: bossMap.act,
      pendingNextAct: nextAct,
      pendingNextMap: generateActMap(nextAct, getBossForAct(nextAct, seed), masterDeckRef.current.length || masterDeck.length, {
        seed,
        allEliteRow2: activeVowsRef.current.includes('all_elite_row2'),
        forcedHand: activeVowsRef.current.includes('forced_hand'),
      }),
    });
  };

  // Back to the choice after the Ossifex's fall: claim the victory or carry on
  const openRitualChoice = () => {
    setPlayerBoard([null, null, null, null]);
    setEnemyBoard([null, null, null, null]);
    setEnemyQueue([null, null, null, null]);
    setHand([]);
    setScale(0);
    setPhase('PLAY');
    setDialogueQueue([]);
    setBattleWonAction(null);
    setIsBossMatch(true);
    setBossPhase(3);
    setBossState({
      type: 'BoneLord',
      phase: 3,
      phase1CardsPlayed: 0,
      skipNextPlayerTurn: false,
      activeDialogue: null,
      bgHex: '#0b0f19',
      bgTransitionDuration: 0,
      isRitualComplete: true,
      ritualEndedVoluntarily: false,
      ritualSurrendered: false,
    });
    setScreen('DUEL');
  };

  const handleContinueRun = () => {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) {
        if (megaLockDepth !== null || readMegastructureLockSync() !== null) {
          setShowContinueModal(false);
          enterMegastructure(megaLockDepth ?? readMegastructureLockSync() ?? 0);
          return;
        }
        setShowContinueModal(false);
        setScreen('DECK_SELECT');
        return;
      }

      const data: RunSaveData = JSON.parse(raw);
      const intoMegastructure = Boolean(data.inMegastructure) || megaLockDepth !== null || readMegastructureLockSync() !== null;
      applySavedRunData(data, intoMegastructure);

      if (intoMegastructure) {
        const targetDepth = megaLockDepth ?? readMegastructureLockSync() ?? data.megaDepth ?? 0;
        setShowContinueModal(false);
        enterMegastructure(targetDepth);
        return;
      }

      setShowContinueModal(false);
      triggerSfx('play');
      addLog("Expedition restored from the occult seal.");
      if (bossAftermathRef.current === 'REWARD') {
        resumeBossReward(data.aftermathReward);
      } else if (bossAftermathRef.current === 'ROOM' && actMapRef.current) {
        openPostBossRoom(actMapRef.current);
        setScreen('FIRST_PERSON_TEST');
      } else if (bossAftermathRef.current === 'RITUAL') {
        openRitualChoice();
      } else {
        setScreen('EVENT_CROSSROADS');
      }
    } catch (err) {
      console.error("Failed to load save file:", err);
      clearRunSave();
      setShowContinueModal(false);
      if (megaLockDepth !== null || readMegastructureLockSync() !== null) {
        enterMegastructure(megaLockDepth ?? readMegastructureLockSync() ?? 0);
        return;
      }
      setScreen('DECK_SELECT');
    }
  };

  const handleResumeMegastructure = useCallback(() => {
    const locked = megaLockDepth ?? readMegastructureLockSync() ?? 0;
    let resumeDepth = locked;
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (raw) {
        const data: RunSaveData = JSON.parse(raw);
        applySavedRunData(data, true);
        if (typeof data.megaDepth === 'number' && megaLockDepth === null) {
          resumeDepth = data.megaDepth;
        }
      }
    } catch (err) {
      console.warn('Megastructure saved run rehydration skipped:', err);
    }
    setShowContinueModal(false);
    enterMegastructure(resumeDepth);
  }, [enterMegastructure, megaLockDepth]);

  // --- Duel Initialization ---
  const startNextDuel = async (
    forcedBoss?: boolean | 'Zealot' | 'The Begotten' | 'BoneLord' | 'The Weaver' | 'Goobert' | 'Woodcarver',
    deckOverride?: CardDef[],
    totemOverride?: Totem | null,
    progressOverride?: { duelsCompleted?: number; bossesDefeated?: number; forceEnemyTotem?: boolean; isDevSandboxBoss?: boolean }
  ) => {
    // When advancing directly from an active duel, close curtains before swapping the board
    isForcedDevBossRef.current = Boolean(progressOverride?.isDevSandboxBoss);
    bossAftermathRef.current = null;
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
    const pactTithe = bloodPactsRef.current.includes('standing_tithe') ? 1 : 0;
    const lineage = selectedLineageRef.current;
    const favoredRite = lineage === 'eldritch' ? 1 : 0;
    setScale(-permanentScaleDebuff - vowScaleDebt - flockDebtThisDuel + flockBonusThisDuel + pactTithe + favoredRite);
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
    setBones(
      (startingBonesRef.current ?? startingBones) +
        (bloodPactsRef.current.includes('marrow_font') ? 2 : 0) +
        (lineage === 'ossuary' ? 3 : 0)
    );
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
        // Thick Hide: lasts only for this duel's copy, never the master deck
        if (lineage === 'witchcraft' && cardMatchesTribe(cloned, 'Hooved')) cloned.health = (cloned.health || 1) + 1;
        // Pack Hunger, for a Colossus that reached the deck some other way
        if (lineage === 'skeleton' && cloned.name === 'Red Colossus') cloned.cost = Math.min(cloned.cost ?? 4, PACK_HUNGER_COLOSSUS_COST);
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
      // Boss #4 (Duel 36 or 3 standard bosses defeated in current cycle) is locked to The Ossifex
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
        addLog('=== BOSS BATTLE: The Ossifex rises! ===');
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
        addLog(`=== BOSS BATTLE: The Weaver appears wielding [${bossTribe}] + [${getSigilDisplayName(chosenSigil)}]! ===`);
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
      const isNewGamePlus = runStatsRef.current.finalBossesDefeated >= 1;
      const attackCaps = getEnemyAttackCaps(stage, level, runStatsRef.current.finalBossesDefeated);
      const getEnemyDifficultyTier = (): number => {
        // New Game + and beyond stay locked at max difficulty, even back in Act I
        if (isNewGamePlus || stage >= 5) return 6;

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

      // Act-scaled damage ceilings to prevent early turn-1/turn-2 OTKs
      const maxTotalOpeningAtk = attackCaps.openingTotal;
      const maxSingleCardAtk = attackCaps.openingSingle;
      const maxZeroAtkCards = attackCaps.openingWalls; // Zero-attack meat shields banned in stage 1, max 1 later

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
          if (c.sigils?.includes('Airborne') && atk > attackCaps.openingAirborne) return false;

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
      addLog(`Encounter ${effectiveDuelsCompleted + 1} started [Tier ${difficultyTier}] (Enemy card quota: ${maxRegularCards}). Prepare your defenses.`);
      if (activeEncounterTotem) {
        addLog(`Cursed Battle! The adversary wields a [${activeEncounterTotem.class}] + [${getSigilDisplayName(activeEncounterTotem.sigil)}] effigy.`);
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
    const swarmAnt = lineage === 'infestation' && ALL_CARD_LOOKUP['Worker Ant'] ? cloneCard(ALL_CARD_LOOKUP['Worker Ant']) : null;
    if (swarmAnt) {
      (swarmAnt as any).isSwarmGift = true; // the colony is seen arriving on this card
      initialHand.push(swarmAnt);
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
      4 + (swarmAnt ? 1 : 0) + (flockExtraSquirrelRef.current ? 1 : 0) + (flockExtraOpeningCardRef.current ? 1 : 0) - (flockHandPenaltyRef.current ? 1 : 0) - (flockNoStartingSquirrelRef.current ? 1 : 0)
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
    openBleed(1, true); // New Game ++ begins every duel with the wound open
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
    else if (LINEAGE_STARTERS[lineageId]) starters = [...LINEAGE_STARTERS[lineageId]];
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
    if (lineageId === 'randomizer') pDeck.push(cloneCard(TOKEN_PELT)); // Spare Hide

    const poolTarget = (isThinnerDraft ? 5 : 8) + (lineageId === 'paleozoic' ? 2 : 0); // Deep Time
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
    setDraftTradesLeft(isRandomizer ? (isThinnerDraft ? 3 : 4) + 1 : (isThinnerDraft ? 1 : 2)); // +1: Spare Hide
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
    setDuelsCompleted(0);
    setStage(1);
    setLevel(1);
    setCurrentStageName(getRandomStageName());
    setTotemPieces([]);
    setActiveTotem({ head: null, body: null });
    setBossTotem(null);
    setHasDefeatedWeaver(false);
    delete (window as any).__standardBossOrder;
    // Nothing from the tutorial or an abandoned run may carry over; also applies Empty Satchel
    resetRunModifiers();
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

    // Initialize shuffled boss order and Act I parchment map (Row 1 preserves Altar / Campfire / Ossifex fork)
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
    runLiveRef.current = true;
    bossAftermathRef.current = null;
    setActMap(firstActMap);
    preDuelMapRef.current = null;
    actMapRef.current = firstActMap;
    setCurrentStageName(firstActMap.actTitle);
    setActCutscene(1);
    setScreen('EVENT_CROSSROADS');
  };

  // --- New Game + ---
  // The Ossifex is beaten and the pilgrim walks on: back to Act I of a fresh seed with a new
  // boss order. Deck, relics, effigy, blood, bones, bargains, vows and run stats all carry over;
  // finalBossesDefeated alone raises the win target and pins enemy difficulty at its peak.
  const startNewGamePlus = () => {
    const lap = runStatsRef.current.finalBossesDefeated;
    bossAftermathRef.current = null;
    const nextSeed = deriveNextRunSeed(runSeedRef.current || runSeed, lap);
    preDuelMapRef.current = null;
    clearEventTimers();
    setRunSeed(nextSeed);
    runSeedRef.current = nextSeed;
    setDuelsCompleted(0);
    setStage(1);
    setLevel(1);

    const actOneMap = generateActMap(
      1,
      getBossForAct(1, nextSeed),
      masterDeckRef.current.length || masterDeck.length,
      {
        seed: nextSeed,
        allEliteRow2: activeVowsRef.current.includes('all_elite_row2'),
        forcedHand: activeVowsRef.current.includes('forced_hand'),
      }
    );
    setActMap(actOneMap);
    actMapRef.current = actOneMap;
    setCurrentStageName(actOneMap.actTitle);
    addLog(`=== ${getLapName(lap).toUpperCase()} === A new world opens on seed ${nextSeed}. Every foe now takes ${getWinTargetForLap(lap)} Blood to fell.`);
    addLog(
      getBleedRule(lap, activeVowsRef.current) === 'open'
        ? "Your wounds no longer close. You will begin every duel already Bleeding Out."
        : "Your wounds no longer close on their own. Lose Blood in a duel and you will Bleed Out."
    );
    setActCutscene(1);
    setScreen('EVENT_CROSSROADS');
  };

  // --- Return to Branching Parchment Map ---
  const returnToMap = (deckOverride?: CardDef[], totemOverride?: Totem | null) => {
    runLiveRef.current = true;
    bossAftermathRef.current = null;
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

    if (currMap.completedBoss && currMap.act >= 4) {
      startNewGamePlus();
      return;
    }

    if (currMap.completedBoss) {
      const nextAct = Math.min(4, currMap.act + 1);
      const nextMap = generateActMap(nextAct, getBossForAct(nextAct, mapOpts.seed), currentDeckSize, mapOpts);
      if (currMap.act < 4 && currMap.bossType !== 'BoneLord') {
        const portalBoss = currMap.bossType;
        postBossShrinesRef.current = [];
        openPostBossRoom(currMap);
        setSmokePhase('IDLE');
        postBossTimersRef.current.forEach((id) => window.clearTimeout(id));
        postBossTimersRef.current = [];
        setPostBossReveal({
          bossKey: portalBoss,
          mapSnapshot: currMap,
          phase: 'WIPE',
        });
        prevScreenRef.current = 'FIRST_PERSON_TEST';
        setScreenRaw('FIRST_PERSON_TEST');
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
        return;
      }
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

  return {
    handleContinueRun,
    handleResumeMegastructure,
    startNextDuel,
    startTutorialDuel,
    handleSelectLineage,
    executeDraftTrade,
    finalizeDraft,
    startNewGamePlus,
    returnToMap,
  };
}
