import type React from 'react';
import { spawnEnemyAdjacentTokens, isCardNamed, applyBegottenStamp, buildStrikeTargets, getEnemyAttackCaps, getMoveDir, planLaneMove, MOVEMENT_CRESTS } from '../engine/gameRules';
import { type VowId } from '../utils/seededRng';
import { Tribe, CardDef, Totem, GamePhase, RunStats, BossCombatState, TOKEN_TAIL, TOKEN_VERTIBRAE, TOKEN_BEE, CARD_GRIZZLY, ALL_CARD_LOOKUP, EVOLUTION_MAP, ENEMY_MAIN_DECK_POOL, cloneCard, transformAmorphous, applyPlayerTotem, getCardDisplayName, getSigilDisplayName, cardMatchesTribe } from '../data/gameData';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { fromLane } from '../utils/cardFlights';

// How long each beat of a fight lasts, in ms
const BEAT_MS = 90;        // breath between two blows
const LANE_GAP_MS = 40;    // on top of a beat, between one attacker and the next
const BLOOD_TICK_MS = 55;  // one ounce moving on the gauge
const TURN_MS = 140;       // a mover swinging round (matches CardView's turn)
const LAND_MS = 70;        // a mover settling into its new lane
const SHATTER_MS = 260;    // a Fragile card cracking, before its pieces fall

export interface CombatEngineCtx {
  activeTotem: Totem;
  activeVowsRef: React.MutableRefObject<VowId[]>;
  audioEnabled: boolean;
  blood: number;
  bones: number;
  bossPhase: number;
  bossState: BossCombatState;
  bossTotem: { class: Tribe; sigil: string } | null;
  currentScale: number;
  deck: CardDef[];
  duelRngRef: React.MutableRefObject<() => number>;
  duelsCompleted: number;
  enemyBoard: (CardDef | null)[];
  enemyCardsPlayedRef: React.MutableRefObject<number>;
  enemyMaxDuelCards: number;
  enemyQueue: (CardDef | null)[];
  enemyWavesLeft: number;
  flockBoneDrainRef: React.MutableRefObject<boolean>;
  hand: CardDef[];
  isBossMatch: boolean;
  isTutorialDuel: boolean;
  masterDeck: CardDef[];
  masterDeckRef: React.MutableRefObject<CardDef[]>;
  ouroborosBuffs: number;
  pendingBossGrizzlyWall: boolean;
  permanentScaleDebuff: number;
  phase: GamePhase;
  phaseTransitionResolveRef: React.MutableRefObject<(() => void) | null>;
  playerBoard: (CardDef | null)[];
  scale: number;
  setActiveAttacker: React.Dispatch<React.SetStateAction<{ isPlayer: boolean; lane: number; targetLane: number; isAirborne: boolean; isDirect: boolean; direction: 'left' | 'right' | 'straight'; } | null>>;
  setActiveDefendingLane: React.Dispatch<React.SetStateAction<{ isPlayer: boolean; lane: number } | null>>;
  setBones: React.Dispatch<React.SetStateAction<number>>;
  setBossPhase: React.Dispatch<React.SetStateAction<number>>;
  setBossPhaseBreaking: React.Dispatch<React.SetStateAction<number | null>>;
  setBossState: React.Dispatch<React.SetStateAction<BossCombatState>>;
  setBossTotem: React.Dispatch<React.SetStateAction<{ class: Tribe; sigil: string } | null>>;
  setConsecutiveOneTurnWins: React.Dispatch<React.SetStateAction<number>>;
  setDamagedQueueLane: React.Dispatch<React.SetStateAction<number | null>>;
  setDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setDialogueQueue: React.Dispatch<React.SetStateAction<string[]>>;
  setDialogueTotalSteps: React.Dispatch<React.SetStateAction<number>>;
  setDroppingQueueLane: React.Dispatch<React.SetStateAction<number | null>>;
  setEnemyBoard: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setEnemyCardsPlayed: React.Dispatch<React.SetStateAction<number>>;
  setEnemyQueue: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setEnemyWavesLeft: React.Dispatch<React.SetStateAction<number>>;
  setEvolvingCards: React.Dispatch<React.SetStateAction<Array<{ isPlayer: boolean; lane: number; phase: 'up' | 'down' }>>>;
  setGrizzlyWallActiveInDuel: React.Dispatch<React.SetStateAction<boolean>>;
  setHand: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setHighestOverkill: React.Dispatch<React.SetStateAction<number>>;
  setIsBloodMoonDropping: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBoardRumbling: React.Dispatch<React.SetStateAction<boolean>>;
  setIsEnemyRetracting: React.Dispatch<React.SetStateAction<boolean>>;
  setIsGrizzlyShaking: React.Dispatch<React.SetStateAction<boolean>>;
  openBleed: (openedTurn: number) => void;
  staunchBleed: () => void;
  takeBleedLeak: (turn: number) => { oz: number; next: number };
  setIsHeavyRecoil: React.Dispatch<React.SetStateAction<boolean>>;
  setIsLossSequenceActive: React.Dispatch<React.SetStateAction<boolean>>;
  setIsOverkill: React.Dispatch<React.SetStateAction<boolean>>;
  setIsPhaseTransition: React.Dispatch<React.SetStateAction<boolean>>;
  setLossQuote: React.Dispatch<React.SetStateAction<string>>;
  setMasterDeck: React.Dispatch<React.SetStateAction<CardDef[]>>;
  setOtkCooldown: React.Dispatch<React.SetStateAction<number>>;
  setOuroborosBuffs: React.Dispatch<React.SetStateAction<number>>;
  setPendingBossGrizzlyWall: React.Dispatch<React.SetStateAction<boolean>>;
  setPhase: React.Dispatch<React.SetStateAction<GamePhase>>;
  setPlayerBoard: React.Dispatch<React.SetStateAction<(CardDef | null)[]>>;
  setRunStats: React.Dispatch<React.SetStateAction<RunStats>>;
  setScale: React.Dispatch<React.SetStateAction<number>>;
  setTotalOverkillDamage: React.Dispatch<React.SetStateAction<number>>;
  setTurnNumber: React.Dispatch<React.SetStateAction<number>>;
  setTutorialQueueTriggered: React.Dispatch<React.SetStateAction<boolean>>;
  setTutorialTurn2Triggered: React.Dispatch<React.SetStateAction<boolean>>;
  stage: number;
  level: number;
  turnNumber: number;
  tutorialQueueTriggered: boolean;
  tutorialTurn2Triggered: boolean;
  woodcarverClasses: Tribe[];
  seededShuffle: <T>(arr: T[], rng: any) => T[];
  [key: string]: any;
}

const LOSS_QUOTES = [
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

const BLEED_OUT_QUOTES = [
  "You had one more turn. You did not have the blood for it.",
  "No beast struck the final blow. You simply ran out.",
  "The wound was small. You let it stay open.",
  "Drop by drop, the runnel forgets you.",
];

export function useCombatEngine(ctx: CombatEngineCtx) {
  const {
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
    setDialogueTotalSteps,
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
    openBleed,
    staunchBleed,
    takeBleedLeak,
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
    setTutorialQueueTriggered,
    setTutorialTurn2Triggered,
    spawnSigilBadge,
    spawnTribeStrikeVfx,
    stage,
    level,
    triggerArterialShunt,
    triggerHpFlash,
    triggerLateralMove,
    triggerScaleHeavySlam,
    triggerSfx,
    triggerSigilJitter,
    triggerSummonWipe,
    turnNumber,
    tutorialQueueTriggered,
    tutorialTurn2Triggered,
    woodcarverClasses,
  } = ctx;

  const resolveMovements = async (isPlayer: boolean, board: (CardDef | null)[]): Promise<(CardDef | null)[]> => {
    const nextBoard = [...board];
    const whose = isPlayer ? 'Your' : 'Enemy';
    const pause = (ms: number) => new Promise(res => setTimeout(res, ms));
    const showBoard = () => (isPlayer ? setPlayerBoard([...nextBoard]) : setEnemyBoard([...nextBoard]));

    const isMover = (c: CardDef | null): c is CardDef => Boolean(c?.id && c.sigils.some(s => MOVEMENT_CRESTS.includes(s)));

    // Each mover goes once, left to right, from wherever an earlier one has pushed it
    for (const card of nextBoard.filter(isMover)) {
      const i = nextBoard.indexOf(card);
      if (i === -1 || !card.id) continue;

      const facing = getMoveDir(card, i);
      const move = planLaneMove(nextBoard, i);
      if (!move) {
        card.sprintDir = facing;
        addLog(`${whose} ${getCardDisplayName(card.name)} was hemmed in and held its ground.`);
        continue;
      }
      const { dir, to, gap } = move;

      // 1. Turn: the creature and its crest swing round before a single step is taken
      card.sprintDir = dir;
      if (dir !== facing) {
        showBoard();
        await pause(TURN_MS);
      }

      // 2. Go: Stampede swaps places, Juggernaut shoves the line along, Strider takes the open lane
      if (card.sigils.includes('Rampager')) {
        const swapped = nextBoard[to];
        await Promise.all([
          triggerLateralMove(card.id, dir),
          swapped?.id ? triggerLateralMove(swapped.id, -dir) : Promise.resolve(),
        ]);
        nextBoard[to] = card;
        nextBoard[i] = swapped;
        addLog(`${whose} ${getCardDisplayName(card.name)} rampaged, displacing ${swapped ? getCardDisplayName(swapped.name) : 'empty space'}.`);
      } else {
        const lastOpen = gap ?? to;
        const slides: Promise<void>[] = [];
        for (let j = lastOpen; j !== i; j -= dir) {
          const pushed = nextBoard[j - dir];
          if (pushed?.id) slides.push(triggerLateralMove(pushed.id, dir));
        }
        await Promise.all(slides);
        for (let j = lastOpen; j !== i; j -= dir) {
          nextBoard[j] = nextBoard[j - dir];
        }
        if (isCardNamed(card.name, "Demon Elk")) {
          nextBoard[i] = isPlayer ? applyPlayerTotem(cloneCard(TOKEN_VERTIBRAE), activeTotem) : cloneCard(TOKEN_VERTIBRAE);
        } else {
          nextBoard[i] = null;
        }
        addLog(
          lastOpen === to
            ? `${whose} ${getCardDisplayName(card.name)} stepped into lane ${to + 1}.`
            : `${whose} ${getCardDisplayName(card.name)} shoved the line toward lane ${lastOpen + 1}.`
        );
      }
      showBoard();
      await pause(LAND_MS);

      // 3. Settle: any mover now facing off the table's edge turns back inward, pushed there or not
      let turned = false;
      nextBoard.forEach((c, lane) => {
        if (!isMover(c)) return;
        const next = lane + getMoveDir(c, lane);
        if (next >= 0 && next <= 3) return;
        c.sprintDir = lane === 0 ? 1 : -1;
        turned = true;
      });
      if (turned) showBoard();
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
            evolved.sprintDir = card.sprintDir;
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

  const playLossSequence = async (quotes: string[]) => {
    const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));
    setPhase('GAME_OVER');
    setLossQuote(quotes[Math.floor(Math.random() * quotes.length)]);
    setIsHeavyRecoil(true);
    setIsLossSequenceActive(true);
    triggerSfx('defeat');
    if (audioEnabled && ChiptuneAudio.currentTrack !== 'gameover') {
      ChiptuneAudio.playGameOver?.(1.6);
    }
    await sleep(420);
    setIsHeavyRecoil(false);
    await sleep(2800);
    handleLossMatch(); // takes the overlay down itself, out of sight
  };

  // --- Complete Combat Execution with Visual Pacing (beats are named at the top of the file) ---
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

    /** One of the player's own attackers, killed by what it struck */
    const buryStriker = async (card: CardDef, lane: number, killer: string) => {
      await animateCardDestroy(true, lane);
      const bYield = card.sigils.includes('Bone King') ? 4 : 1;
      currBones += bYield;
      setBones(currBones);
      addLog(`Your ${getCardDisplayName(card.name)} perished from ${killer}. (+${bYield} Bones)`);

      if (isCardNamed(card.name, "Ouroboros")) {
        setOuroborosBuffs(prev => prev + 1);
        setMasterDeck(prev => prev.map(c => isCardNamed(c.name, "Ouroboros") ? { ...c, attack: (c.attack || 0) + 1, health: (c.health || 0) + 1 } : c));
      }

      if (card.sigils.includes('Unkillable')) {
        const m = masterDeck.find(c => c.id === card.id);
        handAdditions.push(applyPlayerTotem(fromLane(cloneCard(m || card, ouroborosBuffs), lane), activeTotem));
      }

      currPBoard[lane] = null;
      setPlayerBoard([...currPBoard]);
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
        await sleep(BEAT_MS);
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

      for (const tLaneRaw of targets) {
        if (!currPBoard[lane] || currPBoard[lane]!.health <= 0) break;

        // Tidal Lock: every strike is forced into the first living bearer on the defending side
        const tidalLaneP = currEBoard.findIndex(c => !!c && c.health > 0 && !c.isMassive && c.sigils.includes('Tidal Lock'));
        const tidalRedirected = tidalLaneP !== -1;
        const tLane = tidalRedirected ? tidalLaneP : tLaneRaw;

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
            await sleep(BEAT_MS);
          }
        }

        // Re-evaluate effective attack after Burrower / board shifts (e.g. Stinky + Burrower dropping attack to 0)
        pAtk = getCardAttack(pCard, lane, true, currPBoard, currEBoard);
        if (pAtk <= 0) {
          await animateZeroPowerAttack(true, lane);
          if (eCard?.sigils.includes('Stinky')) {
            addLog(`${getCardDisplayName(pCard.name)}'s attack was reduced to 0 by ${getCardDisplayName(eCard.name)}'s Miasma!`);
          }
          await sleep(BEAT_MS);
          break;
        }

        const blocksAirborne = eCard && eCard.sigils.includes('Mighty Leap');
        const isSubmerged = eCard && eCard.sigils.includes('Waterborne');
        const hitsDirectly = !tidalRedirected && ((isAirborne && !blocksAirborne) || isSubmerged || !eCard);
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
                await sleep(BEAT_MS);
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
              addLog(`Fatal Venom! Enemy ${getCardDisplayName(eCard.name)} perishes instantly.`);
            } else {
              eCard.health -= pAtk;
              addLog(`${getCardDisplayName(pCard.name)} dealt ${pAtk} damage to enemy ${getCardDisplayName(eCard.name)}.`);
            }

            // Leech: Steals the slain target's total health on kill
            const eMaxHp = Math.max(prevEHealth, (eCard as any).maxHealth || 0, (ALL_CARD_LOOKUP[String(eCard.name).replace(/^Elder /, '')]?.health) || 0);
            const stolenHealth = Math.max(0, eMaxHp);
            if (pCard.sigils.includes('Leech') && eCard.health <= 0 && stolenHealth > 0 && pCard.health > 0) {
              await triggerSigilJitter(true, lane);
              pCard.health += stolenHealth;
              spawnSigilBadge(true, lane, `LEECH +${stolenHealth} HP`, 'emerald');
              triggerHpFlash(true, lane);

              // Caiman hidden ability: permanently gains half of all health drained via Leech
              if (isCardNamed(pCard.name, 'Caiman') || String(pCard.name).includes('Caiman')) {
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
                      (c.id === targetMasterId || (c as any).masterId === targetMasterId)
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
                      (c.id === targetMasterId || (c as any).masterId === targetMasterId) ? ({ ...c, caimanLeechRemainder: nextRem } as any) : c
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

            // The Daus Retribution, enemy side: whoever hurts one of its Imps is struck back
            if (isCardNamed(eCard.name, 'Chime')) {
              const dausIdx = currEBoard.findIndex(c => !!c && c.health > 0 && isCardNamed(c.name, 'The Daus'));
              const dausAtk = dausIdx === -1 ? 0 : getCardAttack(currEBoard[dausIdx]!, dausIdx, false, currPBoard, currEBoard);
              if (dausAtk > 0) {
                const dausDir: 'left' | 'right' | 'straight' = lane < dausIdx ? 'left' : lane > dausIdx ? 'right' : 'straight';
                await triggerSigilJitter(false, dausIdx);
                await animateAttackLunge({
                  isPlayer: false,
                  lane: dausIdx,
                  targetLane: lane,
                  isAirborne: false,
                  isDirect: false,
                  direction: dausDir,
                });
                spawnTribeStrikeVfx(true, lane, currEBoard[dausIdx], dausDir, false);
                await animateCardDamage(true, lane, dausAtk, pCard.health - dausAtk <= 0);
                pCard.health -= dausAtk;
                triggerHpFlash(true, lane);
                setPlayerBoard([...currPBoard]);
                addLog(`Enemy ${getCardDisplayName('The Daus')} avenged the ${getCardDisplayName('Chime')}, striking your ${getCardDisplayName(pCard.name)} for ${dausAtk}!`);
                if (pCard.sigils.includes('Bees Within')) {
                  await triggerSigilJitter(true, lane);
                  handAdditions.push(applyPlayerTotem(fromLane(cloneCard(TOKEN_BEE), lane), activeTotem));
                  addLog(`Your ${getCardDisplayName(pCard.name)}'s Swarm Host stirred a ${getCardDisplayName('Bee')} into hand!`);
                }
                if (pCard.health <= 0) await buryStriker(pCard, lane, `${getCardDisplayName('The Daus')}'s vengeance`);
                await sleep(BEAT_MS);
              }
            }

            // Sharp Quills counterattack from enemy
            if (eCard.sigils.includes('Sharp Quills') && pCard.health > 0) {
              await triggerSigilJitter(false, effectiveEnemyLane);
              spawnSigilBadge(false, effectiveEnemyLane, 'QUILLS', 'blood');
              await animateCardDamage(true, lane, 1, false);
              pCard.health -= 1;
              triggerHpFlash(true, lane);
              setPlayerBoard([...currPBoard]);
              addLog(`Enemy ${getCardDisplayName(eCard.name)}'s Barbed Hide dealt 1 damage back to ${getCardDisplayName(pCard.name)}!`);

              if (pCard.sigils.includes('Bees Within')) {
                await triggerSigilJitter(true, lane);
                handAdditions.push(applyPlayerTotem(fromLane(cloneCard(TOKEN_BEE), lane), activeTotem));
                addLog(`Your ${getCardDisplayName(pCard.name)}'s Swarm Host stirred a ${getCardDisplayName('Bee')} into hand!`);
              }

              if (pCard.health <= 0) {
                await buryStriker(pCard, lane, 'Barbed Hide');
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
                  addLog(`Bonepicker gained 1 Bone from the slaughter.`);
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
                addLog(`${getCardDisplayName(pCard.name)}'s Sanguine Thirst surged (+1 ATK)!`);
              }

              // Rule 1: Excess / Trample Damage
              if (pAtk > prevEHealth && prevEHealth > 0) {
                const excess = pAtk - prevEHealth;
                const backRowCard = currEQueue[effectiveEnemyLane];

                if (pCard.sigils.includes('Trample')) {
                  await triggerSigilJitter(true, lane);
                  await animateDirectDamageRumble(excess, currentScale + excess >= 5, false, lane);
                  let trampleVented = 0;
                  for (let pt = 0; pt < excess; pt++) {
                    if (turnNumber === 1 && currentScale >= 4) {
                      turnBloodDealt += 1;
                      trampleVented += 1;
                      setTotalOverkillDamage(prev => (prev || 0) + 1);
                      triggerArterialShunt(1, trampleVented === 1);
                      await sleep(BLOOD_TICK_MS);
                    } else {
                      currentScale += 1;
                      setScale(currentScale);
                      triggerSfx('blood_fill');
                      await sleep(BLOOD_TICK_MS);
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
                          addLog(`Bonepicker gained 1 Bone from the slaughter.`);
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
          await animateDirectDamageRumble(pAtk, currentScale + pAtk >= 5, false, lane);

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
              await sleep(BLOOD_TICK_MS);
            } else {
              currentScale += 1;
              setScale(currentScale);
              triggerSfx('blood_fill');
              await sleep(BLOOD_TICK_MS);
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
        await sleep(BEAT_MS);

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
          staunchBleed(); // each boss phase is won on a fresh gauge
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
            addLog("TOO FAST. TOO SOON. The Kodiak Wall floods the boss arena!");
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
            addLog(`The Weaver stitches a deadly effigy: [${p2Tribe}] denizens gain [${getSigilDisplayName(chosenLethalSigil)}]!`);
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
            addLog("The battlefield is cleansed! Boulders encase your field, and a Komodo coils in the queue!");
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
            addLog(`The Press slams down: Mirror Print in lane ${targetCol + 1} and Stamped Chimeras flank the board!`);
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

              addLog("=== THE OSSIFEX: PHASE 2 INITIALIZED ===");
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

              addLog("=== THE OSSIFEX: PHASE 3 - THE BLOOD MOON DESCENDS ===");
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
      await sleep(LANE_GAP_MS);
    }

    setActiveAttacker(null);
    setActiveDefendingLane(null);
    if (turnBloodDealt > 0) {
      setHighestOverkill(prev => Math.max(prev, turnBloodDealt));
    }

    // End of player attack turn: Bone Digger generation and Brittle destruction
    let bonesDug = 0;
    let shattered = 0;
    for (let c = 0; c < 4; c++) {
      const card = currPBoard[c];
      if (card && card.sigils.includes('Bone Digger')) {
        bonesDug += 1;
        currBones += 1;
        spawnSigilBadge(true, c, '+1 BONE', 'bone');
        addLog(`${getCardDisplayName(card.name)}'s Grave Digger unearthed 1 Bone.`);
      }
      if (card && card.sigils.includes('Brittle') && card.hasAttackedThisTurn) {
        const brittleYield = (card.sigils.includes('Bone King') ? 4 : 1) + 1;
        currBones += brittleYield;
        currPBoard[c] = null;
        shattered += 1;
        shatterCard(true, c, card);
        spawnSigilBadge(true, c, `+${brittleYield} BONES`, 'bone');
        if (isCardNamed(card.name, 'Arachnid')) {
          const m = masterDeck.find(mc => mc.id === card.id);
          const shed = fromLane(cloneCard(m || card, ouroborosBuffs), c);
          setHand(prev => [...prev, applyPlayerTotem(shed, activeTotem)]);
          addLog(`Your ${getCardDisplayName(card.name)} shed its brittle husk and returned to your hand (+${brittleYield} Bones)!`);
        } else {
          addLog(`Your ${getCardDisplayName(card.name)} perished, Fragile to the last (+${brittleYield} Bones).`);
        }
      } else if (card) {
        card.hasAttackedThisTurn = false;
      }
    }

    if (bonesDug > 0 || shattered > 0) {
      triggerSfx('bone');
    }

    setBones(currBones);
    setPlayerBoard([...currPBoard]);
    if (shattered > 0) await new Promise(res => setTimeout(res, SHATTER_MS));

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

      await sleep(250);
      handleWinMatch();
      return;
    }

    currPBoard = await resolveMovements(true, currPBoard);
    setPlayerBoard([...currPBoard]);
    await sleep(BEAT_MS);

    currPBoard = await resolveEvolutions(true, currPBoard);
    setPlayerBoard([...currPBoard]);
    await sleep(BEAT_MS);

    // 2. ENEMY COUNTERATTACK WITH PACING
    setPhase('ENEMY');
    addLog("=== COMBAT: Opponent Counter-Attack ===");
    await sleep(220);

    // Tidal Lock: Purges Squirrels and Rabbits on the player's side
    const enemyHasTidalLock = [...currEBoard, ...currEQueue].some(c => c?.sigils.includes('Tidal Lock') && c?.isMassive);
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
        addLog("Undertow pulled the tides! All Squirrels and Rabbits on your field were consumed.");
        await sleep(400);
      }
    }

    // Advance Queued Opponents to Frontline step by step with translation animations
    for (let i = 0; i < 4; i++) {
      if (!currEBoard[i] && currEQueue[i]) {
        // Animate visual translation from queue slot to destination slot before re-parenting
        setDroppingQueueLane(i);
        await sleep(210);

        currEBoard[i] = currEQueue[i];
        currEQueue[i] = null;
        setDroppingQueueLane(null);

        addLog(`Enemy ${getCardDisplayName(currEBoard[i]?.name)} advanced to lane ${i + 1}.`);
        triggerSfx('play');
        setEnemyBoard([...currEBoard]);
        setEnemyQueue([...currEQueue]);
        await sleep(BEAT_MS);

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
            await sleep(BEAT_MS);
          }
        }
      }
    }

    // Enemy Demon Spawn / Dam Builder: spawn once the queue has landed, so an Imp or Dam
    // never takes the lane of a foe that was about to step into it.
    const enemySpawns = spawnEnemyAdjacentTokens(currEBoard);
    if (enemySpawns.length > 0) {
      enemySpawns.forEach(({ lane, token }) => {
        triggerSummonWipe(token.id);
        currEBoard[lane] = token;
      });
      setEnemyBoard([...currEBoard]);
      triggerSfx('play');
      if (enemySpawns.some(({ token }) => token.name === 'Chime')) {
        addLog("Imps cackled, materializing at the enemy's side!");
      }
      if (enemySpawns.some(({ token }) => token.name === 'Dam')) {
        addLog("The enemy raised Dams in the empty spaces beside it!");
      }
      await sleep(220);
    }

    // Enemy Frontline Strikes
    let massiveHasStruck = false;
    for (let lane = 0; lane < 4; lane++) {
      const eCard = currEBoard[lane];
      if (!eCard) continue;
      // A massive card spans the whole frontline but only gets one attack pass per turn
      if (eCard.isMassive) {
        if (massiveHasStruck) continue;
        massiveHasStruck = true;
      }

      let eAtk = getCardAttack(eCard, lane, false, currPBoard, currEBoard);
      if (eAtk <= 0) {
        // Cards with 0 power apply a shake animation in place of an attack, as they can not deal damage
        await animateZeroPowerAttack(false, lane);
        await sleep(BEAT_MS);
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

      for (const tLaneRaw of targets) {
        if (!currEBoard[lane] || currEBoard[lane]!.health <= 0) break;

        // Tidal Lock: every strike is forced into the first living bearer on the defending side
        const tidalLaneE = currPBoard.findIndex(c => !!c && c.health > 0 && !c.isMassive && c.sigils.includes('Tidal Lock'));
        const tidalRedirected = tidalLaneE !== -1;
        const tLane = tidalRedirected ? tidalLaneE : tLaneRaw;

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
            await sleep(BEAT_MS);
          }
        }

        // Re-evaluate effective attack after Burrower / board shifts (e.g. Stinky + Burrower dropping attack to 0)
        eAtk = getCardAttack(eCard, lane, false, currPBoard, currEBoard);
        if (eAtk <= 0) {
          await animateZeroPowerAttack(false, lane);
          if (pCard?.sigils.includes('Stinky')) {
            addLog(`Enemy ${getCardDisplayName(eCard.name)}'s attack was reduced to 0 by ${getCardDisplayName(pCard.name)}'s Miasma!`);
          }
          await sleep(BEAT_MS);
          break;
        }

        const blocksAirborne = pCard && pCard.sigils.includes('Mighty Leap');
        const isSubmerged = pCard && pCard.sigils.includes('Waterborne');
        const hitsDirectly = !tidalRedirected && ((isAirborne && !blocksAirborne) || isSubmerged || !pCard);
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
              await sleep(BEAT_MS);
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
              addLog(`Enemy ${getCardDisplayName(eCard.name)} struck with Fatal Venom! Your ${getCardDisplayName(pCard.name)} perished.`);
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
                await sleep(BEAT_MS);
              }
            }

            // Player Sharp Quills
            if (pCard.sigils.includes('Sharp Quills')) {
              await triggerSigilJitter(true, effectivePlayerLane);
              await animateCardDamage(false, lane);
              eCard.health -= 1;
              triggerHpFlash(false, lane);
              addLog(`Your ${getCardDisplayName(pCard.name)}'s Barbed Hide dealt 1 damage back to enemy ${getCardDisplayName(eCard.name)}!`);
              if (eCard.health <= 0) {
                await animateCardDestroy(false, lane);
                currEBoard[lane] = null;
                setRunStats(s => ({ ...s, enemyCardsDestroyed: s.enemyCardsDestroyed + 1 }));
              }
              setEnemyBoard([...currEBoard]);
            }

            if (pCard.sigils.includes('Bees Within')) {
              await triggerSigilJitter(true, effectivePlayerLane);
              handAdditions.push(applyPlayerTotem(fromLane(cloneCard(TOKEN_BEE), effectivePlayerLane), activeTotem));
              addLog(`Your ${getCardDisplayName(pCard.name)}'s Swarm Host yielded a ${getCardDisplayName('Bee')} to hand!`);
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

                handAdditions.push(applyPlayerTotem(fromLane(restoredDef, effectivePlayerLane), activeTotem));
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
                  addLog(`Carrion Feeder triggered! ${getCardDisplayName(ceCard.name)} leaped into the fray!`);
                } else {
                  currPBoard[effectivePlayerLane] = null;
                }
                setPlayerBoard([...currPBoard]);

              if (eCard.sigils.includes('Trample') && eAtk > prevPHealth && prevPHealth > 0) {
                const excess = eAtk - prevPHealth;
                await triggerSigilJitter(false, lane);
                await animateDirectDamageRumble(excess, currentScale - excess <= -5, true, lane);
                for (let pt = 0; pt < excess; pt++) {
                  currentScale -= 1;
                  setScale(currentScale);
                  triggerSfx('blood_drain');
                  await sleep(BLOOD_TICK_MS);
                }
                setRunStats(s => ({ ...s, scaleDamageTaken: s.scaleDamageTaken + excess }));
                addLog(`Enemy ${getCardDisplayName(eCard.name)}'s Trample drove ${excess} excess damage directly into your runnel!`);
                openBleed(turnNumber);
              }
            }
          }
        } else {
          // Direct Enemy Damage with scaled hitstop & blood-runnel weight
          await animateDirectDamageRumble(eAtk, currentScale - eAtk <= -5, true, tLane);
          for (let pt = 0; pt < eAtk; pt++) {
            currentScale -= 1;
            setScale(currentScale);
            triggerSfx('blood_drain');
            await sleep(BLOOD_TICK_MS);
          }
          setRunStats(s => ({ ...s, scaleDamageTaken: s.scaleDamageTaken + eAtk }));
          addLog(`Enemy ${getCardDisplayName(eCard.name)} struck you directly for ${eAtk}!`);
          openBleed(turnNumber);
        }

        // Sequential async pause between each hit
        await sleep(BEAT_MS);

        const matchStatus = checkScaleMatch(currentScale);
        if (matchStatus === 'LOSS') {
          setScale(currentScale);
          setPlayerBoard(currPBoard);
          setEnemyBoard(currEBoard);
          await playLossSequence(LOSS_QUOTES);
          return;
        }
      }
      await sleep(LANE_GAP_MS);
    }

    setActiveAttacker(null);
    setActiveDefendingLane(null);

    // End of enemy attack turn: Brittle destruction
    let enemyShattered = false;
    for (let lane = 0; lane < 4; lane++) {
      const card = currEBoard[lane];
      if (card && card.sigils.includes('Brittle') && card.hasAttackedThisTurn) {
        enemyShattered = true;
        shatterCard(false, lane, card);
        currEBoard[lane] = null;
        addLog(`Enemy ${getCardDisplayName(card.name)} perished, Fragile to the last.`);
      } else if (card) {
        card.hasAttackedThisTurn = false;
      }
    }
    setEnemyBoard([...currEBoard]);
    if (enemyShattered) {
      triggerSfx('bone');
      await new Promise(res => setTimeout(res, SHATTER_MS));
    }

    currEBoard = await resolveMovements(false, currEBoard);
    setEnemyBoard([...currEBoard]);
    await sleep(BEAT_MS);

    currEBoard = await resolveEvolutions(false, currEBoard);
    setEnemyBoard([...currEBoard]);
    await sleep(BEAT_MS);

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
          await sleep(220);
          
        } else {
          // --- Scaled Turn Reinforcement Rules ---
          let maxAllowedTotalCards: number;
          let maxSpawnsThisTurn: number;
          let maxCardThreat: number;

          // New Game + never softens: it opens at the hardest reinforcement rules
          const isNewGamePlus = getRequiredScaleWinDamage() > 5;
          if (duelsCompleted === 0 && !isNewGamePlus) {
            maxAllowedTotalCards = 2; // Strict 2-card cap across front + back combined
            maxSpawnsThisTurn = 1;    // Max 1 card queued per turn
            maxCardThreat = 2;        // Multi-strikers & lethal cards banned
          } else if (duelsCompleted === 1 && !isNewGamePlus) {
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

            const attackCaps = getEnemyAttackCaps(stage, level, isNewGamePlus ? 1 : 0);
            // Strict ceiling on total attack across field + queue to protect the 5-point scale
            const maxAllowedTotalFieldAtk = attackCaps.fieldTotal;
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
                if (effAtk >= attackCaps.bannedSingle) return false;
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
              await sleep(220);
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

    // Bleed Out: an open wound drains the runnel at turn's end, worsening as it goes
    const { oz: leakedOz, next: nextLeakOz } = takeBleedLeak(turnNumber);
    if (leakedOz > 0) {
      addLog(`You are Bleeding Out! The runnel leaks -${leakedOz} Blood (next turn: -${nextLeakOz}).`);
      for (let oz = 0; oz < leakedOz && currentScale > -5; oz++) {
        currentScale -= 1;
        setScale(currentScale);
        triggerSfx('blood_drain');
        await sleep(80);
      }
      await sleep(220);
      if (checkScaleMatch(currentScale) === 'LOSS') {
        addLog("Your Blood Runnel ran dry. You bled out.");
        await playLossSequence(BLEED_OUT_QUOTES);
        return;
      }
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

  return {
    resolveMovements,
    resolveEvolutions,
    executeCombatPhase,
  };
}
