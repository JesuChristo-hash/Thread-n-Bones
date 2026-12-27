import type React from 'react';
import type { FlockOptionId, FlockSheepEntity } from '../App';
import { isCardNamed, getStageBgClass, applyBegottenStamp, buildStrikeTargets, isLeftFacingCard, calculateGrade, isStarterDraftEligible, getBaseSigilCount, hasMoreSigilsThanOriginal, getBloodToBoneCost, getBoneToBloodCost, canAnvilBloodToBone, canAnvilHollow } from '../engine/gameRules';
import {
  RITUAL_VOWS,
  RITUAL_VOW_MAP,
  createSeededRng,
  generateRandomSeed,
  normalizeSeed,
  type VowId,
} from '../utils/seededRng';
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
, getCardDisplayName, getSigilDisplayName , cardMatchesTribe , ITEM_ART_FILES } from '../data/gameData';
import {
  evaluateArchiveAchievements,
  loadArchive,
  recordArchiveMilestone,
  recordBossVictory,
  recordDiscoveredCards,
  recordRunCompletion,
  resetArchive,
  type PersistentArchive,
} from '../data/archive';

interface EventHandlersCtx {
  masterDeck: CardDef[];
  items: (ItemId | null)[];
  flockSheepList: FlockSheepEntity[];
  seededShuffle: <T>(arr: T[], rng: () => number) => T[];
  setArchive: (updater: (prev: any) => any) => void;
  setItems: React.Dispatch<React.SetStateAction<(ItemId | null)[]>>;
  setFlockSheepList: React.Dispatch<React.SetStateAction<FlockSheepEntity[]>>;
  setFlockUsedOptions: React.Dispatch<React.SetStateAction<FlockOptionId[]>>;
  setChoiceDealGen: React.Dispatch<React.SetStateAction<number>>;
  setChoiceRerollsLeft: React.Dispatch<React.SetStateAction<number>>;
  [key: string]: any;
}

export function useEventHandlers(ctx: EventHandlersCtx) {
  const {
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
  } = ctx;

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

    // Vow of Boiling Zeal: no second bath, so no creature can be drowned to thin the deck,
    // poison the flock (which makes every later bath safe) or bring out the grey sheep.
    if (campfireStage > 0 && activeVowsRef.current.includes('no_safe_campfire')) {
      setIsEventBusy(false);
      return;
    }
    const isSecondDip = campfireStage > 0;
    const buffType = campfireBuffType;
    const safe = isCampfireSafe;

    const devourChance = isSecondDip && !safe ? 0.50 : 0;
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
            message: poisonedSurvivors
                  ? `The Zealot plunged the ${getCardDisplayName(targetCard.name)} into the boiling blood! In its demise, its Unholy Crest cursed the Zealot's flock.`
                  : `The Zealot plunged the ${getCardDisplayName(targetCard.name)} into the boiling blood! You watch helplessly...`,
            isWin: false,
            btnText: "Flee the Chapel",
            onAction: () => {
              setModalAlert(null);
              returnToMap(nextDeck, undefined, () => {
                setIsEventBusy(false);
              });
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
        addLog(`Warmed ${getCardDisplayName(targetCard.name)} safely.`);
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
              returnToMap(nextDeck, undefined, () => {
                setIsEventBusy(false);
              });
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
          returnToMap(undefined, undefined, () => {
            setIsEventBusy(false);
          });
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
          returnToMap(nextDeck, undefined, () => {
            setAltarHostId(null);
            setAltarSacrificeId(null);
            setAltarAnimPhase('idle');
            setAltarStageCards(null);
            setIsEventBusy(false);
          });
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
          returnToMap(nextDeck, undefined, () => {
            setAnvilSelectedId(null);
            setIsEventBusy(false);
          });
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
          returnToMap(undefined, undefined, () => {
            setIsEventBusy(false);
          });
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
            returnToMap(undefined, undefined, () => {
              setIsEventBusy(false);
            });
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
      msg = 'Every creature in your deck now bears Fatal Venom—and turns Fragile.';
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
      msg = 'Every creature in your deck takes wing with Soaring—and slips beneath the surface with Submerged.';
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
      msg = 'Two creatures in your deck become Undying, but your Relics shatter and your Overkill Blood drains dry.';
    } else if (optId === 'worthy_squirrels_no_free_squirrel') {
      flockWorthySquirrelsRef.current = true;
      setFlockWorthySquirrels(true);
      flockNoStartingSquirrelRef.current = true;
      setFlockNoStartingSquirrel(true);
      msg = 'Your Squirrels now bear High Offering, but you no longer start battles with a free Squirrel in hand.';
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
        returnToMap(nextDeck, undefined, () => {
          setIsEventBusy(false);
        });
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
        returnToMap(nextDeck, undefined, () => {
          setIsEventBusy(false);
        });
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
          returnToMap(nextDeck, undefined, () => {
            setCarvingPickedTribe(null);
            setCarvingSummonedCard(null);
            setIsEventBusy(false);
          });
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
          returnToMap(nextDeck, undefined, () => {
            setCostBargainPickedType(null);
            setCostBargainRevealedCard(null);
            setIsEventBusy(false);
          });
        }
      });
    }, 1900);
  };

  // --- Ossifex Event ---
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
        title: "THE OSSIFEX REJOICES",
        message: isGoat
          ? "The Lord of Bones greedily accepts Judas, bestowing a Miracle (+3 Starting Bones permanently)."
          : `The Ossifex accepts ${getCardDisplayName(card.name)}, bestowing a Blessing (+1 Starting Bone permanently).`,
        isWin: true,
        btnText: "Accept Favor",
        onAction: () => {
          setModalAlert(null);
          returnToMap(nextDeck, undefined, () => {
            setBoneLordSelectedIdx(null);
            setBoneLordAnimPhase('idle');
            setBoneLordStageData(null);
            setIsEventBusy(false);
          });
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
        returnToMap(nextDeck, undefined, () => {
          setIsEventBusy(false);
          setMycoOfferedCard(null);
        });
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
          returnToMap(nextDeck, undefined, () => {
            setMycoSelectedIndices([]);
            setMycoAnimPhase('idle');
            setMycoStageCards(null);
            setIsEventBusy(false);
          });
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
          returnToMap(nextDeck, undefined, () => {
            setGoobertSelectedIdx(null);
            setGoobertStampedCard(null);
            setGoobertOriginalSnapshot(null);
            setIsEventBusy(false);
          });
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
      requirement: 'Combined Crests ≥ 3',
      evaluate: (drawn) => {
        const total = drawn.reduce((acc, c) => acc + (c.sigils?.length || 0), 0);
        return { passed: total >= 3, detail: `Total Crests: ${total} / 3` };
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
  return {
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
  };
}
