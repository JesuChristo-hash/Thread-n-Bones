import React, { useEffect, useCallback, useRef } from 'react';
import { getSacrificeBones, isCardNamed } from '../engine/gameRules';
import type { VowId } from '../utils/seededRng';
import { CardDef, Totem, GamePhase, ScreenState, RunStats, BossCombatState, TOKEN_SQUIRREL, TOKEN_RABBIT, TOKEN_CHIME, TOKEN_DAM, ALL_CARD_LOOKUP, CARD_FLAMING_SKELETON, ItemId, ALL_ITEMS, cloneCard, transformAmorphous, applyPlayerTotem, getCardDisplayName, getSigilDisplayName, cardMatchesTribe } from '../data/gameData';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { captureHandCard, fromLane, noteOrigin, PLAY_FLIGHT_MS } from '../utils/cardFlights';

export interface DuelInteractionCtx {
  activeTotem: Totem;
  activeVowsRef: React.MutableRefObject<VowId[]>;
  audioEnabled: boolean;
  backupState: { playerBoard: (CardDef | null)[]; blood: number; bones: number; hand: CardDef[]; morselStats: { attack: number; health: number }; } | null;
  battleDragRef: React.MutableRefObject<{ pointerId: number; cardIndex: number; card: CardDef; x: number; y: number; isTouch: boolean; hoveredLane: number | null; markedLanes: number[]; } | null>;
  battleDragSnapshotRef: React.MutableRefObject<{ playerBoard: (CardDef | null)[]; blood: number; bones: number; sacrificedUnkillableCardIds: string[]; }>;
  blood: number;
  bones: number;
  bossIntroBanner: { type: 'BoneLord' | 'The Weaver' | 'Zealot' | 'The Begotten'; eyebrow: string; subtitle: string; img: string; silhouette: string; accent: 'crimson' | 'violet' | 'amber' | 'emerald'; } | null;
  bossIntroTimerRef: React.MutableRefObject<number | null>;
  bossPhase: number;
  bossState: BossCombatState;
  catSacrifices: number;
  crucifixUsedThisDuel: boolean;
  currentScaleRef: React.MutableRefObject<number>;
  deck: CardDef[];
  duelRngRef: React.MutableRefObject<() => number>;
  enemyBoard: (CardDef | null)[];
  executeCombatPhase: (forceSkipPlayerStrikes?: boolean) => Promise<void>;
  flockDisappearingRelicsRef: React.MutableRefObject<boolean>;
  flockNoSquirrelTurnsRef: React.MutableRefObject<boolean>;
  flockSquirrelHealthBonusRef: React.MutableRefObject<number>;
  flockSquirrelLockDraws: number;
  flockWorthySquirrelsRef: React.MutableRefObject<boolean>;
  getCardAttack: (card: CardDef | null, laneIndex?: number, isPlayer?: boolean, customPBoard?: (CardDef | null)[], customEBoard?: (CardDef | null)[], isQueue?: boolean) => number;
  hand: CardDef[];
  handleBatchDragSacrificeRef: React.MutableRefObject<(cardIndex: number, markedLanes: number[], dropLane: number, summonAfter: boolean) => void>;
  handlePlayerSlotClickRef: React.MutableRefObject<(laneIndex: number, specificHandIndex?: number) => void>;
  isAcornActive: boolean;
  isBossMatch: boolean;
  isLossSequenceActive: boolean;
  isTalismanPricked: boolean;
  isTutorialDuel: boolean;
  items: (ItemId | null)[];
  itemTargetMode: ItemId | null;
  itemTargetSourceSlot: number | null;
  masterDeck: CardDef[];
  modalAlert: { title: string; message: string; eyebrow?: string; previewCard?: CardDef | null; isWin?: boolean; btnText: string; onAction: () => void; } | null;
  morselStats: { attack: number; health: number };
  ouroborosBuffs: number;
  phase: GamePhase;
  playerBoard: (CardDef | null)[];
  sacrificedUnkillableCardIds: string[];
  sacrificingLane: number | null;
  sacrificingLanes: number[];
  scale: number;
  screen: ScreenState;
  selectedHandIndex: number | null;
  setBackupState: React.Dispatch<React.SetStateAction<{ playerBoard: (CardDef | null)[]; blood: number; bones: number; hand: CardDef[]; morselStats: { attack: number; health: number }; } | null>>;
  setBattleDrag: React.Dispatch<React.SetStateAction<{ pointerId: number; cardIndex: number; card: CardDef; x: number; y: number; isTouch: boolean; hoveredLane: number | null; markedLanes: number[]; } | null>>;
  setBattleHold: React.Dispatch<React.SetStateAction<{ cardIndex: number; x: number; y: number; isTouch: boolean; } | null>>;
  setBlood: React.Dispatch<React.SetStateAction<number>>;
  setBones: React.Dispatch<React.SetStateAction<number>>;
  setBossIntroBanner: React.Dispatch<React.SetStateAction<{ type: 'BoneLord' | 'The Weaver' | 'Zealot' | 'The Begotten'; eyebrow: string; subtitle: string; img: string; silhouette: string; accent: 'crimson' | 'violet' | 'amber' | 'emerald'; } | null>>;
  setBossPhase: React.Dispatch<React.SetStateAction<number>>;
  setBossPhaseBreaking: React.Dispatch<React.SetStateAction<number | null>>;
  setBossState: React.Dispatch<React.SetStateAction<BossCombatState>>;
  setCatSacrifices: React.Dispatch<React.SetStateAction<number>>;
  setCrucifixUsedThisDuel: React.Dispatch<React.SetStateAction<boolean>>;
  setDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setDialogueQueue: React.Dispatch<React.SetStateAction<string[]>>;
  setDialogueTotalSteps: React.Dispatch<React.SetStateAction<number>>;
  setDieModal: React.Dispatch<React.SetStateAction<{ roll: number; count: number } | null>>;
  setEnemyBoard: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setEnemyQueue: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setFlockSquirrelLockDraws: React.Dispatch<React.SetStateAction<number>>;
  setHand: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setIncineratingLane: React.Dispatch<React.SetStateAction<number | null>>;
  setIsAcornActive: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBloodMoonDropping: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBoardRumbling: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBoardShaking: React.Dispatch<React.SetStateAction<boolean>>;
  setIsHeavyRecoil: React.Dispatch<React.SetStateAction<boolean>>;
  setIsLossSequenceActive: React.Dispatch<React.SetStateAction<boolean>>;
  setIsTalismanPricked: React.Dispatch<React.SetStateAction<boolean>>;
  setItems: React.Dispatch<React.SetStateAction<(ItemId | null)[]>>;
  setItemTargetMode: React.Dispatch<React.SetStateAction<ItemId | null>>;
  setItemTargetSourceSlot: React.Dispatch<React.SetStateAction<number | null>>;
  setLossQuote: React.Dispatch<React.SetStateAction<string>>;
  setMasterDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setModalAlert: React.Dispatch<React.SetStateAction<{ title: string; message: string; eyebrow?: string; previewCard?: CardDef | null; isWin?: boolean; btnText: string; onAction: () => void; } | null>>;
  setMorselStats: React.Dispatch<React.SetStateAction<{ attack: number; health: number }>>;
  setOuroborosBuffs: React.Dispatch<React.SetStateAction<number>>;
  setPhase: React.Dispatch<React.SetStateAction<GamePhase>>;
  setPlayerBoard: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setRunStats: React.Dispatch<React.SetStateAction<RunStats>>;
  setSacrificedUnkillableCardIds: React.Dispatch<React.SetStateAction<string[]>>;
  setSacrificingLane: React.Dispatch<React.SetStateAction<number | null>>;
  setSacrificingLanes: React.Dispatch<React.SetStateAction<number[]>>;
  setScale: React.Dispatch<React.SetStateAction<number>>;
  setSelectedHandIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setShowAudioSettings: React.Dispatch<React.SetStateAction<boolean>>;
  setShowPauseMenu: React.Dispatch<React.SetStateAction<boolean>>;
  setShowViewDeck: React.Dispatch<React.SetStateAction<boolean>>;
  setSigilDetailModal: React.Dispatch<React.SetStateAction<{ name: string; desc: string } | null>>;
  setSquirrelsDrawnThisDuel: React.Dispatch<React.SetStateAction<number>>;
  setTutorialSacrificeTriggered: React.Dispatch<React.SetStateAction<boolean>>;
  setZealotParalyzedBanner: React.Dispatch<React.SetStateAction<boolean>>;
  showAudioSettings: boolean;
  showPauseMenu: boolean;
  showViewDeck: boolean;
  sigilDetailModal: { name: string; desc: string } | null;
  openBleed: (openedTurn: number) => void;
  staunchBleed: () => void;
  bleedNext: number;
  turnNumber: number;
  squirrelsDrawnRef: React.MutableRefObject<number>;
  suppressBattleClickRef: React.MutableRefObject<boolean>;
  tutorialSacrificeTriggered: boolean;
  [key: string]: any;
}

export function useDuelInteraction(ctx: DuelInteractionCtx) {
  const {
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
    bossIntroTimerRef,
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
    setDialogueTotalSteps,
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
    setTutorialSacrificeTriggered,
    setZealotParalyzedBanner,
    showAudioSettings,
    showPauseMenu,
    showViewDeck,
    sigilDetailModal,
    spawnSigilBadge,
    SQUIRREL_FREE_LIMIT,
    openBleed,
    staunchBleed,
    bleedNext,
    turnNumber,
    squirrelsDrawnRef,
    suppressBattleClickRef,
    triggerBoneShake,
    triggerItemVfx,
    triggerLateralMove,
    triggerSfx,
    triggerSummonWipe,
    tutorialSacrificeTriggered,
  } = ctx;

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
      handleLossMatch(); // takes the overlay down itself, out of sight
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
      openBleed(turnNumber);
    }
    return false;
  };

  // --- Draw Mechanics ---
  const handleDraw = (type: 'sacrifice' | 'main') => {
    if (phase !== 'DRAW' || isLossSequenceActive) return;
    if (type === 'sacrifice' && flockNoSquirrelTurnsRef.current && flockSquirrelLockDraws > 0) {
      if (deck.length > 0) {
        triggerSfx('hit');
        addLog(`The Zealot's curse seals your Squirrel pile (${flockSquirrelLockDraws} turn${flockSquirrelLockDraws === 1 ? '' : 's'} remaining).`);
        return;
      }
      addLog("Your Creature deck is empty — the Zealot's seal fractures, allowing a desperation Squirrel draw.");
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
        addLog(`${getCardDisplayName(existingCard.name)} (Undying) has already been sacrificed for this summon attempt.`);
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
          addLog("Jörmungandr was sacrificed! Its eternal form grows stronger (+1/+1).");
        }

        if (existingCard.sigils.includes('Morsel')) {
          setMorselStats(prev => ({
            attack: prev.attack + (existingCard.attack || 0),
            health: prev.health + (existingCard.health || 0)
          }));
          addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}! Nourishing buffs (+${existingCard.attack || 0}/+${existingCard.health || 0}) ready for next creature.`);
        }

        const bloodYield = existingCard.sigils.includes('Worthy Sacrifice') ? 3 : 1;
        const boneYield = getSacrificeBones(existingCard, activeVowsRef.current);

        setBlood(b => b + bloodYield);
        setBones(b => b + boneYield);
        setRunStats(prev => ({
          ...prev,
          cardsSacrificed: prev.cardsSacrificed + 1,
        }));
        addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}. Gained ${bloodYield} Blood${boneYield > 0 ? ` and ${boneYield} Bone(s)` : ', and its marrow is dry'}.`);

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
                addLog("Felis's nine lives are spent—it ascends into Anubis and remains Ninefold!");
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
                  ? `${getCardDisplayName(existingCard.name)} convulses under the knife—sprouting wings (+2 ATK, Soaring)!`
                  : `${getCardDisplayName(existingCard.name)} collapses back into its docile form (-2 ATK, lost Soaring).`
              );
            } else {
              addLog(`${getCardDisplayName(existingCard.name)} was sacrificed but remains on the board thanks to Ninefold!`);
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
            fromLane(returned, laneIndex);
            setHand(prev => [...prev, applyPlayerTotem(transformAmorphous(returned, duelRngRef.current), activeTotem)]);
            addLog(`${getCardDisplayName(existingCard.name)} returned to hand (Undying)!`);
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
      noteOrigin(playedCard.id, captureHandCard(activeHandIndex));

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
        addLog(`${getCardDisplayName(playedCard.name)} consumed the offering, gaining +${morselStats.attack}/+${morselStats.health}!`);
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
      window.setTimeout(() => triggerSfx('play'), PLAY_FLIGHT_MS - 10);
      addLog(`Played ${getCardDisplayName(playedCard.name)} in lane ${laneIndex + 1}.`);

      // On-play sigil triggers
      if (playedCard.sigils.includes('Fecundity')) {
        const fecundityCopy = cloneCard(playedCard, ouroborosBuffs);
        fecundityCopy.sigils = fecundityCopy.sigils.filter(s => s !== 'Fecundity');
        fromLane(fecundityCopy, laneIndex, PLAY_FLIGHT_MS);
        setHand(prev => [...prev, applyPlayerTotem(fecundityCopy, activeTotem)]);
        addLog(`${getCardDisplayName(playedCard.name)} duplicated into your hand!`);
      }
      if (playedCard.sigils.includes('Rabbit Hole')) {
        const extraSigils = playedCard.sigils.filter(s => s !== 'Rabbit Hole');
        const rabbit = cloneCard(TOKEN_RABBIT);
        extraSigils.forEach(s => {
          if (!rabbit.sigils.includes(s)) rabbit.sigils.push(s);
        });
        fromLane(rabbit, laneIndex, PLAY_FLIGHT_MS);
        setHand(prev => [...prev, applyPlayerTotem(rabbit, activeTotem)]);
        addLog(`A Rabbit emerged from the Coneygree into your hand!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
      }
      if (playedCard.sigils.includes('Ant Spawner')) {
        const ant = cloneCard(ALL_CARD_LOOKUP['Worker Ant']);
        fromLane(ant, laneIndex, PLAY_FLIGHT_MS);
        setHand(prev => [...prev, applyPlayerTotem(ant, activeTotem)]);
        addLog("A Drone Ant scurried into your hand!");
      }
      if (playedCard.sigils.includes('Demon Spawn')) {
        const extraSigils = playedCard.sigils.filter(s => s !== 'Demon Spawn');
        setPlayerBoard(prev => {
          const nextBoard = [...prev];
          const createChime = (variant: 1 | 2) => {
            const chime = cloneCard(TOKEN_CHIME);
        chime.artUrl = `${import.meta.env.BASE_URL || './'}assets/cardart/chime${variant}.webp`;
            chime.id = `chime-${Date.now()}-${Math.random()}`;
            extraSigils.forEach(s => {
              if (!chime.sigils.includes(s)) chime.sigils.push(s);
            });
            fromLane(chime, laneIndex, PLAY_FLIGHT_MS);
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
        addLog(`Imps cackled, materializing in adjacent spaces!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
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
            fromLane(dam, laneIndex, PLAY_FLIGHT_MS);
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

    // The dragged card is gone by the time the sacrifices are paid, so remember where it was let go
    const takeOff = captureHandCard(cardIndex);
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
        addLog("Jörmungandr was sacrificed! Its eternal form grows stronger (+1/+1).");
      }

      if (existingCard.sigils.includes('Morsel')) {
        batchMorselAtk += existingCard.attack || 0;
        batchMorselHp += existingCard.health || 0;
        addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}! Nourishing buffs (+${existingCard.attack || 0}/+${existingCard.health || 0}) ready for next creature.`);
      }

      const bloodYield = existingCard.sigils.includes('Worthy Sacrifice') ? 3 : 1;
      const boneYield = getSacrificeBones(existingCard, activeVowsRef.current);
      gainedBlood += bloodYield;
      gainedBones += boneYield;
      addLog(`Sacrificed ${getCardDisplayName(existingCard.name)}. Gained ${bloodYield} Blood${boneYield > 0 ? ` and ${boneYield} Bone(s)` : ', and its marrow is dry'}.`);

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
            addLog("Felis's nine lives are spent—it ascends into Anubis and remains Ninefold!");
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
              ? `${getCardDisplayName(existingCard.name)} convulses under the knife—sprouting wings (+2 ATK, Soaring)!`
              : `${getCardDisplayName(existingCard.name)} collapses back into its docile form (-2 ATK, lost Soaring).`
          );
        } else {
          addLog(`${getCardDisplayName(existingCard.name)} was sacrificed but remains on the board thanks to Ninefold!`);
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
        fromLane(returned, laneIdx);
        returnedToHand.push(applyPlayerTotem(transformAmorphous(returned, duelRngRef.current), activeTotem));
        addLog(`${getCardDisplayName(existingCard.name)} returned to hand (Undying)!`);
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
    noteOrigin(playedCard.id, takeOff);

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
      addLog(`${getCardDisplayName(playedCard.name)} consumed the offering, gaining +${totalMorselAtk}/+${totalMorselHp}!`);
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
        chime.artUrl = `${import.meta.env.BASE_URL || './'}assets/cardart/chime${variant}.webp`;
        chime.id = `chime-${Date.now()}-${Math.random()}`;
        extraSigils.forEach(s => { if (!chime.sigils.includes(s)) chime.sigils.push(s); });
        fromLane(chime, dropLane, PLAY_FLIGHT_MS);
        return applyPlayerTotem(chime, activeTotem);
      };
      if (dropLane > 0 && !updatedBoard[dropLane - 1]) updatedBoard[dropLane - 1] = createChime(2);
      if (dropLane < 3 && !updatedBoard[dropLane + 1]) updatedBoard[dropLane + 1] = createChime(1);
      addLog(`Imps cackled, materializing in adjacent spaces!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
    }
    if (playedCard.sigils.includes('Dam Builder')) {
      const extraSigils = playedCard.sigils.filter(s => s !== 'Dam Builder');
      const createDam = () => {
        const dam = cloneCard(TOKEN_DAM);
        dam.id = `dam-${Date.now()}-${Math.random()}`;
        extraSigils.forEach(s => { if (!dam.sigils.includes(s)) dam.sigils.push(s); });
        fromLane(dam, dropLane, PLAY_FLIGHT_MS);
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
      extraHandAdds.push(applyPlayerTotem(fromLane(fecundityCopy, dropLane, PLAY_FLIGHT_MS), activeTotem));
      addLog(`${getCardDisplayName(playedCard.name)} duplicated into your hand!`);
    }
    if (playedCard.sigils.includes('Rabbit Hole')) {
      const extraSigils = playedCard.sigils.filter(s => s !== 'Rabbit Hole');
      const rabbit = cloneCard(TOKEN_RABBIT);
      extraSigils.forEach(s => { if (!rabbit.sigils.includes(s)) rabbit.sigils.push(s); });
      extraHandAdds.push(applyPlayerTotem(fromLane(rabbit, dropLane, PLAY_FLIGHT_MS), activeTotem));
      addLog(`A Rabbit emerged from the Coneygree into your hand!${extraSigils.length > 0 ? ` (Inherited [${extraSigils.map(getSigilDisplayName).join(', ')}])` : ''}`);
    }
    if (playedCard.sigils.includes('Ant Spawner')) {
      const ant = cloneCard(ALL_CARD_LOOKUP['Worker Ant']);
      extraHandAdds.push(applyPlayerTotem(fromLane(ant, dropLane, PLAY_FLIGHT_MS), activeTotem));
      addLog("A Drone Ant scurried into your hand!");
    }

    setHand(prev => [...prev.filter((_, idx) => idx !== cardIndex), ...extraHandAdds]);
    setSelectedHandIndex(null);
    setBackupState(null);
    setSacrificedUnkillableCardIds([]);
    window.setTimeout(() => triggerSfx('play'), PLAY_FLIGHT_MS - 10);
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
          noteOrigin(rab.id, null);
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
              addLog(`The Magical Hat manifests a Boulder in lane ${lane + 1}.`);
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
          staunchBleed();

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
          addLog("=== THE OSSIFEX: PHASE 2 INITIALIZED ===");
          addLog("Shadow envelops your creatures! Power and health inverted!");
        } else if (bossPhase === 2) {
          triggerItemVfx('bronze_crucifix_sever', undefined, 980);
          setBossPhaseBreaking(2);
          window.setTimeout(() => setBossPhaseBreaking(null), 900);
          addLog("The Bronze Crucifix radiates blinding radiance! Phase 2 is severed.");
          setScale(0);
          staunchBleed();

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
          addLog("=== THE OSSIFEX: PHASE 3 - THE BLOOD MOON DESCENDS ===");
        } else if (bossPhase === 3) {
          triggerItemVfx('bronze_crucifix_eclipse', undefined, 1020);
          setEnemyBoard([null, null, null, null]);
          setEnemyQueue([null, null, null, null]);
          setBossState(prev => ({ ...prev, isBloodMoonDarkened: true }));
          addLog("...the moon turns dark...");
          setModalAlert({
            title: 'The Ossifex Speaks',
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
            rabbits.forEach(r => noteOrigin(r.id, null));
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

      case 'wax_tourniquet': {
        if (bleedNext <= 0) {
          addLog("You have no open wound to bind.");
          return;
        }
        nextItems[slotIndex] = null;
        triggerItemVfx('wax_tourniquet', undefined, 940);
        staunchBleed();
        addLog("The Wax Tourniquet binds your wound. You stop Bleeding Out until you next lose Blood.");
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
      addLog(`The Joker Stamp brands enemy ${getCardDisplayName(targetCard.name)} with Submerged, reducing it to 0/1.`);
    } else if (mode === 'large_matchbook') {
      const affectedCols = [laneIndex - 1, laneIndex, laneIndex + 1].filter(c => c >= 0 && c <= 3);
      if (targetCard.name === 'Stone Wall') {
        triggerItemVfx('large_matchbook', { lane: laneIndex, lanes: affectedCols, variant: 'stone_deflect' }, 860);
        setIsBoardShaking(true);
        setTimeout(() => setIsBoardShaking(false), 500);
        addLog("The Boulder remains unscathed by the matchbook's flame!");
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
    let lastPointerLockExit = 0;
    const onPointerLockChange = () => {
      if (!document.pointerLockElement) {
        lastPointerLockExit = performance.now();
      }
    };
    document.addEventListener('pointerlockchange', onPointerLockChange);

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
      // The Compendium / Ledger covers the table and closes itself on Escape
      if (document.querySelector('[data-archive-modal]')) return;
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
        if (s.sigilDetailModal) {
          e.preventDefault();
          s.setSigilDetailModal(null);
          return;
        }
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
          if (s.screen === 'FIRST_PERSON_TEST') {
            try {
              const fpsEl = document.querySelector('canvas[data-fps-canvas="1"]') as HTMLCanvasElement | null;
              const p = fpsEl?.requestPointerLock?.() as unknown as Promise<void> | undefined;
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch {}
          }
          return;
        }
        if (s.screen === 'DUEL' && s.phase === 'PLAY' && s.selectedHandIndex !== null) {
          e.preventDefault();
          s.cancelHandSelection();
          return;
        }
        if (s.screen === 'FIRST_PERSON_TEST' && performance.now() - lastPointerLockExit < 220) {
          e.preventDefault();
          return;
        }
        if (s.screen !== 'SPLASH' && s.screen !== 'GAME_OVER' && s.screen !== 'CREATURE_ARENA' &&
          s.screen !== 'CAVERNS_OF_TOB' && s.screen !== 'BONE_STUD' && s.screen !== 'NACHT_COOP' && s.screen !== 'OCCULT_RTS' && s.screen !== 'SCRABBLE' && s.screen !== 'HOWDAH') {
          e.preventDefault();
          s.setShowPauseMenu(true);
        }
        return;
      }

      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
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
          s.screen !== 'CREATURE_ARENA' &&
          s.screen !== 'CAVERNS_OF_TOB' &&
          s.screen !== 'SCRABBLE' &&
          s.screen !== 'HOWDAH' &&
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
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('contextmenu', onContextMenu);
    };
  }, []);

  return {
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
  };
}
