import React, { useEffect, useMemo } from 'react';
import {
  X,
  RotateCcw,
  Swords,
  Layers,
  Eye,
  Archive,
  Search,
  Sparkles,
  Scale,
  Droplet,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { isPerfOverlayEnabled, setPerfOverlayEnabled } from '../utils/perfOverlay';
import {
  ALL_CARD_LOOKUP,
  SIGIL_DESCRIPTIONS,
  getSigilDisplayName,
  SIGIL_MAPPING,
  getCardArtUrl,
  getCardDisplayName,
  getCardTribeLabel,
} from '../data/gameData';
import type { CardDef, CardInstance } from '../data/gameData';
import { resetArchive, isCompendiumComplete, getAllCompendiumCardNames, getAllCompendiumSigilNames } from '../data/archive';
import { ACHIEVEMENTS, getUnlockedAchievementIds, isAscendedArchive } from '../data/achievements';
import { RitualReliquaryShell } from './BattleFlankUI';

export interface DevMenuScreenProps {
  addLog: any;
  devTriggerPostBossReveal?: (bossKey: 'The Weaver' | 'Zealot' | 'The Begotten') => void;
  devTriggerSandbox?: () => void;
  devTriggerCombatRange?: () => void;
  isMegastructureLocked?: boolean;
  onClearMegaLock?: () => void;
  onResetMegaStory?: () => void;
  onResetFullMegaCampaign?: () => void;
  archive: any;
  bossPhase: any;
  bossState: any;
  cloneCard: any;
  devAlterCard: any;
  devCardSearch: any;
  devCardsFilter: any;
  devConfirmWipeArchive: any;
  devForceSubmenuOpen: any;
  devInspectCard: any;
  devTab: 'ACTIONS' | 'ALTER_DECK' | 'CARDS' | 'SIGILS' | 'ARCHIVE' | string;
  displayStage: any;
  encounter: any;
  enemyBoard: any[];
  enemyCardsPlayed: any;
  enemyMaxDuelCards: any;
  enemyQueue: any[];
  getCardAttack: any;
  getRequiredScaleWinDamage: any;
  handleDevForce: any;
  handleDevJumpAct: any;
  handleDevNewHand: any;
  playFirstDuel: () => void;
  /** Both taught duels and every event's note come again, as for a fresh copy */
  resetLessons: () => void;
  handleWinMatch: any;
  staunchBleed: () => void;
  severRun: () => void;
  isBossMatch: any;
  masterDeck: any[];
  menuFadingOut: any;
  ouroborosBuffs: any;
  phase: any;
  playerBoard: any[];
  previousScreen: any;
  renderCard: any;
  scale: any;
  setActiveVows?: React.Dispatch<React.SetStateAction<any[]>>;
  setArchive: React.Dispatch<React.SetStateAction<any>>;
  setBones: React.Dispatch<React.SetStateAction<any>>;
  setBossPhase: React.Dispatch<React.SetStateAction<any>>;
  setBossState: any;
  setDevAlterCard: React.Dispatch<React.SetStateAction<any>>;
  setDevCardSearch: React.Dispatch<React.SetStateAction<any>>;
  setDevCardsFilter: React.Dispatch<React.SetStateAction<any>>;
  setDevConfirmWipeArchive: React.Dispatch<React.SetStateAction<any>>;
  setDevForceSubmenuOpen: React.Dispatch<React.SetStateAction<any>>;
  setDevInspectCard: React.Dispatch<React.SetStateAction<any>>;
  setDevTab: React.Dispatch<React.SetStateAction<any>>;
  setEnemyBoard: React.Dispatch<React.SetStateAction<any[]>>;
  setEnemyQueue: React.Dispatch<React.SetStateAction<any[]>>;
  setIsBloodMoonDropping: React.Dispatch<React.SetStateAction<any>>;
  setIsBoardRumbling: React.Dispatch<React.SetStateAction<any>>;
  setIsPhaseTransition: React.Dispatch<React.SetStateAction<any>>;
  setMasterDeck: React.Dispatch<React.SetStateAction<any[]>>;
  setPhase: React.Dispatch<React.SetStateAction<any>>;
  setPlayerBoard: React.Dispatch<React.SetStateAction<any[]>>;
  setScale: React.Dispatch<React.SetStateAction<any>>;
  setScreen: React.Dispatch<React.SetStateAction<any>>;
  setSigilDetailModal: React.Dispatch<React.SetStateAction<any>>;
  setStartingBones: React.Dispatch<React.SetStateAction<any>>;
  setTotalOverkillDamage: React.Dispatch<React.SetStateAction<number>>;
  setTurnNumber: React.Dispatch<React.SetStateAction<number>>;
  startingBonesRef: any;
  transformAmorphous: any;
  triggerSfx: any;
  turnNumber: any;
}

const EXCLUDED_ALTER_CARDS = new Set([
  'Void',
  'BLOOD MOON',
  'Felled Tree',
  'Boulder',
  'Stone Wall',
  'Gold Nugget',
  'Flaming Skeleton',
  'Reaper',
  'Skeleton Canine',
  'Chime',
  'Dam',
  'God Dam',
  'Pelt',
]);

const BOSS_TRIGGERS = [
  { id: 'boss-woodcarver', label: 'The Weaver', accent: 'text-amber-300 border-amber-800/70 hover:border-amber-500' },
  { id: 'boss-zealot', label: 'The Zealot', accent: 'text-red-300 border-red-900/70 hover:border-red-500' },
  { id: 'boss-goobert', label: 'The Begotten', accent: 'text-[#d3a783] border-[#5f3925]/80 hover:border-[#a86f4a]' },
  { id: 'boss-bonelord', label: 'Ossifex', accent: 'text-stone-200 border-stone-600/80 hover:border-stone-300' },
] as const;

const BOSS_DUNGEON_TRIGGERS = [
  { id: 'dungeon-boss-woodcarver', label: 'Weaver Passage', accent: 'text-amber-300/90 border-amber-800/60 hover:border-amber-400' },
  { id: 'dungeon-boss-zealot', label: 'Zealot Cloister', accent: 'text-red-300/90 border-red-900/60 hover:border-red-400' },
  { id: 'dungeon-boss-goobert', label: 'Begotten Vault', accent: 'text-[#d3a783]/90 border-[#5f3925]/70 hover:border-[#c08a63]' },
] as const;

const EVENT_TRIGGERS = [
  { id: 'campfire', label: 'Campfire' },
  { id: 'altar', label: 'Sigil Altar' },
  { id: 'anvil', label: 'Transmutation' },
  { id: 'flock', label: 'Zealot Flock' },
  { id: 'carving', label: 'Tribe Carving' },
  { id: 'cost', label: 'Cost Bargain' },
  { id: 'choice', label: 'Card Choice' },
  { id: 'bonelord', label: 'Bone Altar' },
  { id: 'mycologist', label: 'Mycologist' },
  { id: 'goobert', label: 'Begotten Event' },
  { id: 'cave', label: 'Cave Trial' },
  { id: 'totem', label: 'Woodcarver' },
  { id: 'items', label: 'Surplus Cache' },
  { id: 'dungeon', label: 'FPS Labyrinth' },
] as const;

const ACT_JUMPS = [
  { act: 1 as const, label: 'Act I', sub: 'Mist', accent: 'text-stone-200 border-stone-700/80 hover:border-stone-400' },
  { act: 2 as const, label: 'Act II', sub: 'Rain', accent: 'text-sky-200 border-sky-900/80 hover:border-sky-400' },
  { act: 3 as const, label: 'Act III', sub: 'Storm', accent: 'text-indigo-200 border-indigo-900/80 hover:border-indigo-400' },
  { act: 4 as const, label: 'Act IV', sub: 'Ember', accent: 'text-orange-200 border-orange-900/80 hover:border-orange-400' },
];

export default function DevMenuScreen({
  addLog,
  devTriggerPostBossReveal,
  devTriggerSandbox,
  devTriggerCombatRange,
  isMegastructureLocked,
  onClearMegaLock,
  onResetMegaStory,
  onResetFullMegaCampaign,
  archive,
  bossPhase,
  bossState,
  cloneCard,
  devAlterCard,
  devCardSearch,
  devCardsFilter,
  devConfirmWipeArchive,
  devInspectCard,
  devTab,
  displayStage,
  encounter,
  enemyBoard,
  enemyCardsPlayed,
  enemyMaxDuelCards,
  enemyQueue,
  getCardAttack,
  getRequiredScaleWinDamage,
  handleDevForce,
  handleDevJumpAct,
  handleDevNewHand,
  playFirstDuel,
  resetLessons,
  handleWinMatch,
  staunchBleed,
  severRun,
  isBossMatch,
  masterDeck,
  menuFadingOut,
  ouroborosBuffs,
  playerBoard,
  previousScreen,
  renderCard,
  setActiveVows,
  setArchive,
  setBones,
  setBossPhase,
  setBossState,
  setDevAlterCard,
  setDevCardSearch,
  setDevCardsFilter,
  setDevConfirmWipeArchive,
  setDevInspectCard,
  setDevTab,
  setEnemyBoard,
  setEnemyQueue,
  setIsBloodMoonDropping,
  setIsBoardRumbling,
  setIsPhaseTransition,
  setMasterDeck,
  setPhase,
  setPlayerBoard,
  setScale,
  setScreen,
  setSigilDetailModal,
  setStartingBones,
  setTotalOverkillDamage,
  setTurnNumber,
  startingBonesRef,
  transformAmorphous,
  triggerSfx,
  turnNumber,
}: DevMenuScreenProps) {
  const [perfOverlayUi, setPerfOverlayUi] = React.useState<boolean>(() => isPerfOverlayEnabled());
  const closeConsole = () => setScreen(previousScreen || 'DUEL');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeConsole();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [previousScreen]);

  const activeNav: 'SANDBOX' | 'DECK' | 'INSPECTOR' | 'ARCHIVE' =
    devTab === 'ALTER_DECK'
      ? 'DECK'
      : devTab === 'CARDS' || devTab === 'SIGILS'
        ? 'INSPECTOR'
        : devTab === 'ARCHIVE'
          ? 'ARCHIVE'
          : 'SANDBOX';

  const inspectorSubTab: 'CARDS' | 'SIGILS' = devTab === 'SIGILS' ? 'SIGILS' : 'CARDS';

  const handleTipScales = () => {
    const targetWin = getRequiredScaleWinDamage();
    const isBoneLordP2 = isBossMatch && bossState.type === 'BoneLord' && bossPhase === 2;

    if (isBossMatch && (bossPhase === 1 || isBoneLordP2)) {
      const nextPhase = bossPhase + 1;
      setScale(0);
      staunchBleed();
      setBossPhase(nextPhase);
      setIsPhaseTransition(true);
      triggerSfx('victory');
      setTimeout(() => setIsPhaseTransition(false), 2500);

      setEnemyBoard([null, null, null, null]);
      setEnemyQueue([null, null, null, null]);

      if (bossState.type === 'Zealot') {
        setPlayerBoard((prev) => prev.map((slot) => (slot === null ? cloneCard(ALL_CARD_LOOKUP['Stone Wall'], 0) : slot)));
        let targetCol = 0;
        let highestPower = -1;
        for (let c = 0; c < 4; c++) {
          const card = playerBoard[c];
          if (card) {
            const power = getCardAttack(card, c, true);
            if (power > highestPower) {
              highestPower = power;
              targetCol = c;
            }
          }
        }
        const cleanQueue: (CardInstance | null)[] = [null, null, null, null];
        cleanQueue[targetCol] = cloneCard(ALL_CARD_LOOKUP['Adder'], 0);
        setEnemyQueue(cleanQueue);
        setBossState((prev: any) => ({
          ...prev,
          phase: 2,
          skipNextPlayerTurn: true,
        }));
        addLog('=== THE ZEALOT: PHASE 2 INITIALIZED ===');
      } else if (bossState.type === 'The Begotten') {
        let targetCol = 0;
        let highestPower = -1;
        for (let c = 0; c < 4; c++) {
          const card = playerBoard[c];
          if (card) {
            const power = getCardAttack(card, c, true);
            if (power > highestPower) {
              highestPower = power;
              targetCol = c;
            }
          }
        }
        setEnemyBoard((prev) => {
          const next = [...prev];
          next[targetCol] = transformAmorphous(cloneCard(ALL_CARD_LOOKUP['Amoeba'], 0));
          return next;
        });
        setBossState((prev: any) => ({ ...prev, phase: 2 }));
        addLog('=== GOOBERT: PHASE 2 INITIALIZED ===');
      } else if (bossState.type === 'BoneLord') {
        if (bossPhase === 1) {
          let targetCol = playerBoard.findIndex((c) => c === null);
          if (targetCol === -1) {
            let maxAttack = -1;
            for (let c = 0; c < 4; c++) {
              const pCard = playerBoard[c];
              if (pCard && pCard.attack > maxAttack) {
                maxAttack = pCard.attack;
                targetCol = c;
              }
            }
          }
          if (targetCol === -1) targetCol = 0;
          setEnemyBoard((prev) => {
            const next = [...prev];
            next[targetCol] = cloneCard(ALL_CARD_LOOKUP['Reaper'], 0);
            return next;
          });
          setEnemyQueue((prev) => {
            const next = [...prev];
            next[0] = cloneCard(ALL_CARD_LOOKUP['Felled Tree'] || ALL_CARD_LOOKUP['Stone Wall'], 0);
            next[1] = cloneCard(ALL_CARD_LOOKUP['Skeleton'], 0);
            return next;
          });
          setPlayerBoard((prev) =>
            prev.map((c, idx) => {
              if (!c) return null;
              const currentEffectiveAttack = getCardAttack(c, idx, true);
              return {
                ...c,
                attack: Math.max(0, c.health || 0),
                health: Math.max(1, currentEffectiveAttack),
                sigils: Array.from(new Set([...c.sigils, 'Shadow'])),
              };
            })
          );
          setBossState((prev: any) => ({ ...prev, phase: 2, activeDialogue: null, bgHex: '#230618', bgTransitionDuration: 4 }));
          addLog('=== THE OSSIFEX: PHASE 2 INITIALIZED ===');
        } else if (bossPhase === 2) {
          setEnemyBoard([null, null, null, null]);
          setEnemyQueue([null, null, null, null]);
          setBossState((prev: any) => ({
            ...prev,
            phase: 3,
            activeDialogue: null,
            bgHex: '#300202',
            bgTransitionDuration: 5,
          }));
          setTimeout(() => {
            const bloodMoonCard = {
              ...cloneCard(ALL_CARD_LOOKUP['BLOOD MOON'], 0),
              id: `blood-moon-${Date.now()}`,
            };
            setEnemyBoard([bloodMoonCard, null, null, null]);
            setIsBoardRumbling(true);
            setIsBloodMoonDropping(true);
            triggerSfx('hit');
            if (typeof ChiptuneAudio !== 'undefined' && (ChiptuneAudio as any).playFinalBossPhase3) {
              (ChiptuneAudio as any).playFinalBossPhase3(0.6);
            }
            setTimeout(() => {
              setIsBoardRumbling(false);
              setIsBloodMoonDropping(false);
            }, 2400);
          }, 1800);
          addLog('=== THE OSSIFEX: PHASE 3 INITIALIZED ===');
        }
      }

      setTurnNumber((prev) => prev + 1);
      setPhase('DRAW');
      setScreen('DUEL');
    } else {
      setScale(targetWin);
      setScreen('DUEL');
      handleWinMatch();
    }
  };

  const [areLessonsReset, setAreLessonsReset] = React.useState(false);

  // Playable card list for Deck Editor (includes both Main Deck Pool & Rare cards)
  const alterCardCandidates = useMemo(() => {
    const q = (devCardSearch || '').trim().toLowerCase();
    return Object.values(ALL_CARD_LOOKUP)
      .filter((c) => {
        if (!c || !c.name || EXCLUDED_ALTER_CARDS.has(c.name) || (c as any).isTerrain) return false;
        if (!q) return true;
        return (
          getCardDisplayName(c.name).toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          getCardTribeLabel(c).toLowerCase().includes(q) ||
          (c.sigils || []).some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => getCardDisplayName(a.name).localeCompare(getCardDisplayName(b.name)));
  }, [devCardSearch]);

  // Card art gallery for Inspector
  const assetBase = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');
  const getCleanAssetPath = (card: CardDef) => {
    if (card.name?.toLowerCase().includes('moon')) {
      return 'public/assets/cardbases/blood_moon.webp';
    }
    const raw = getCardArtUrl(card) || '';
    const file = raw.split('/').pop()?.split('?')[0] || 'missing.png';
    return `public/assets/cardart/${file}`;
  };

  const galleryCards = useMemo<CardDef[]>(() => {
    return Object.values(ALL_CARD_LOOKUP).flatMap((c) => {
      if (c.name === 'Chime') {
        return [
          { ...c, id: 'dev-chime-1', artUrl: `${assetBase}assets/cardart/chime1.webp` },
          { ...c, id: 'dev-chime-2', artUrl: `${assetBase}assets/cardart/chime2.webp` },
        ];
      }
      if (c.name === 'Experiment') {
        const baseSigils = c.sigils || [];
        return [
          { ...c, id: 'dev-experiment-a', isTransformed: false },
          {
            ...c,
            id: 'dev-experiment-b',
            isTransformed: true,
            attack: (c.attack || 0) + 2,
            sigils: baseSigils.includes('Airborne') ? baseSigils : [...baseSigils, 'Airborne'],
          },
        ];
      }
      return [c];
    });
  }, [assetBase]);

  const filteredGalleryCards = useMemo(() => {
    const term = (devCardsFilter || '').trim().toLowerCase();
    return galleryCards
      .filter((c) => {
        if (!term) return true;
        return (
          getCleanAssetPath(c).toLowerCase().includes(term) ||
          getCardDisplayName(c.name).toLowerCase().includes(term) ||
          c.name?.toLowerCase().includes(term) ||
          getCardTribeLabel(c).toLowerCase().includes(term) ||
          (c.sigils || []).some((s) => s?.toLowerCase().includes(term)) ||
          (c.cost !== undefined && String(c.cost) === term) ||
          (c.boneCost !== undefined && String(c.boneCost) === term)
        );
      })
      .sort((a, b) => {
        const nameCmp = getCardDisplayName(a.name).localeCompare(getCardDisplayName(b.name));
        if (nameCmp !== 0) return nameCmp;
        return getCleanAssetPath(a).localeCompare(getCleanAssetPath(b));
      });
  }, [galleryCards, devCardsFilter]);

  const filteredSigils = useMemo(() => {
    const term = (devCardsFilter || '').trim().toLowerCase();
    return Object.entries(SIGIL_MAPPING)
      .filter(([name]) => {
        if (!term) return true;
        return (
          getSigilDisplayName(name).toLowerCase().includes(term) || name.toLowerCase().includes(term) ||
          (SIGIL_DESCRIPTIONS[name] || '').toLowerCase().includes(term)
        );
      })
      .sort(([a], [b]) => getSigilDisplayName(a).localeCompare(getSigilDisplayName(b)));
  }, [devCardsFilter]);

  const vowsUnlocked =
    (archive.clearedLineages || []).length > 0 ||
    (archive.runsWon || 0) > 0 ||
    (archive.defeatedBosses || []).includes('BoneLord');
  const unlockedAchievementCount = getUnlockedAchievementIds(archive).length;
  const ascended = isAscendedArchive(archive);
  const compendiumComplete = isCompendiumComplete(archive);
  const enemyBoardTotal =
    enemyBoard.filter((c) => c !== null).length + enemyQueue.filter((c) => c !== null).length;

  const sectionLabelCls =
    "font-['Cinzel',_serif] text-[10px] font-bold uppercase tracking-[0.22em] text-[#b9abca] mb-2 flex items-center gap-2";
  const panelCls =
    'bg-[#0a080e]/85 border border-[#3e3748]/75 p-3.5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]';

  return (
    <div
      data-dev-console="true"
      onClick={closeConsole}
      className={`absolute inset-0 z-50 bg-[#050406]/92 flex items-center justify-center p-3 sm:p-5 font-mono select-none ${
        menuFadingOut ? 'animate-menu-fade-out' : 'animate-menu-fade-in'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Development Console"
    >
      <RitualReliquaryShell
        variant="obsidian"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-[660px] max-h-[95%] flex flex-col"
      >
        {/* Top Header Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 pt-4 pb-3 border-b border-[#433c4e]/70 bg-[#0d0b12]/70 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div>
              <div className="text-[8.5px] font-mono uppercase tracking-[0.28em] text-[#a596b8]">
                Occult Protocols
              </div>
              <h2 className="font-['Cinzel',_serif] text-base sm:text-lg font-black uppercase tracking-[0.2em] text-[#f2ebf8] leading-tight">
                Dev Console
              </h2>
            </div>

            <div className="hidden md:flex items-center gap-2 px-2.5 py-1 bg-[#08070c]/90 border border-[#383142] text-[10px] text-[#b4a9c4]">
              <span>ENC #{encounter}</span>
              <span className="text-[#4a4256]">·</span>
              <span>ACT {displayStage}</span>
              <span className="text-[#4a4256]">·</span>
              <span>TURN {turnNumber}</span>
              <span className="text-[#4a4256]">·</span>
              <span className="text-[#e2be7d] font-bold">
                {isBossMatch ? 'BOSS' : `FOES ${enemyCardsPlayed}/${enemyMaxDuelCards} · BOARD ${enemyBoardTotal}/6`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStartingBones(0);
                startingBonesRef.current = 0;
                setBones(0);
                severRun();
                setScreen('SPLASH');
                addLog('[DEV] Run restarted.');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#160d0e] hover:bg-[#241214] border border-[#5a2a2e]/85 hover:border-red-500/80 text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-red-300 hover:text-red-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restart Run</span>
            </button>
            <button
              type="button"
              onClick={closeConsole}
              aria-label="Close Dev Console"
              className="w-8 h-8 flex items-center justify-center bg-[#121018] hover:bg-[#1e1a28] border border-[#4e4659]/85 hover:border-[#b2a8be] text-[#c2b8d0] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-Tab Primary Navigation */}
        <div className="relative z-10 flex items-center gap-1.5 px-5 sm:px-7 py-2.5 bg-[#09080d]/80 border-b border-[#383142]/80 shrink-0 overflow-x-auto">
          {([
            { id: 'SANDBOX', target: 'ACTIONS', label: 'Sandbox', icon: <Swords className="w-3.5 h-3.5" /> },
            { id: 'DECK', target: 'ALTER_DECK', label: `Deck (${masterDeck.length})`, icon: <Layers className="w-3.5 h-3.5" /> },
            {
              id: 'INSPECTOR',
              target: devTab === 'SIGILS' ? 'SIGILS' : 'CARDS',
              label: `Inspector (${galleryCards.length})`,
              icon: <Eye className="w-3.5 h-3.5" />,
            },
            {
              id: 'ARCHIVE',
              target: 'ARCHIVE',
              label: `Archive (${unlockedAchievementCount}/${ACHIEVEMENTS.length})`,
              icon: <Archive className="w-3.5 h-3.5" />,
            },
          ] as const).map((tab) => {
            const isActive = activeNav === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDevTab(tab.target)}
                className={`relative flex items-center gap-1.5 px-3.5 py-1.5 font-['Cinzel',_serif] text-[10.5px] uppercase tracking-[0.16em] border transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#1c1826] border-[#c49a5c]/85 text-[#f7ebd4] font-bold shadow-[inset_0_0_12px_rgba(196,154,92,0.18)]'
                    : 'bg-[#0e0c14]/70 border-[#332c3d]/80 text-[#9c92a8] hover:text-[#e5dcf0] hover:border-[#625773]'
                }`}
              >
                <span className={isActive ? 'text-[#e2be7d]' : 'text-[#7c7388]'}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ============================================================
            TAB 1: SANDBOX (Combat Controls, Act Jumps, Bosses & Events)
           ============================================================ */}
        {activeNav === 'SANDBOX' && (
          <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 py-4 space-y-4">
            {/* Row 1: Combat & Resource Controls + Act Jump */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={panelCls}>
                <div className={sectionLabelCls}>
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#c49a5c]" />
                  <span>Combat &amp; Run Actions</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleTipScales}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#19141f] hover:bg-[#251e2e] border border-[#6e5c82]/75 hover:border-[#c49a5c] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#f3dfb8] transition-colors cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5 text-[#e2be7d]" />
                    <span>Tip Runnel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleDevNewHand();
                      setScreen('DUEL');
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#15121c] hover:bg-[#201b29] border border-[#4a4259]/80 hover:border-[#b2a8be] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#e5dcf0] transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5 text-[#bdb3c9]" />
                    <span>New Hand</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTotalOverkillDamage((prev) => prev + 10);
                      addLog('[DEV] Injected +10 oz to Blood Bank.');
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#1b0d0f] hover:bg-[#291316] border border-red-900/75 hover:border-red-500 text-[10.5px] font-bold uppercase tracking-[0.14em] text-red-200 transition-colors cursor-pointer"
                  >
                    <Droplet className="w-3.5 h-3.5 text-red-400" />
                    <span>+10 Blood Oz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDevForce('combat')}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#1b0d0f] hover:bg-[#291316] border border-red-900/75 hover:border-red-500 text-[10.5px] font-bold uppercase tracking-[0.14em] text-red-200 transition-colors cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5 text-red-400" />
                    <span>Force Combat</span>
                  </button>
                  <button
                    type="button"
                    onClick={playFirstDuel}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#15121c] hover:bg-[#201b29] border border-[#4a4259]/80 hover:border-[#b2a8be] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#e5dcf0] transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#bdb3c9]" />
                    <span>Play Tutorial</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetLessons();
                      setAreLessonsReset(true);
                    }}
                    title="Both tutorials and every event's first note, as for a new player. Progress and any saved run stay."
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#15121c] hover:bg-[#201b29] border border-[#4a4259]/80 hover:border-[#b2a8be] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#e5dcf0] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#bdb3c9]" />
                    <span>{areLessonsReset ? 'Tutorials Reset' : 'Reset Tutorials'}</span>
                  </button>
                </div>
              </div>

              <div className={panelCls}>
                <div className={sectionLabelCls}>
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#c49a5c]" />
                  <span>Jump Act &amp; Cutscene</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ACT_JUMPS.map((item) => (
                    <button
                      key={item.act}
                      type="button"
                      onClick={() => handleDevJumpAct(item.act)}
                      className={`py-2 px-2.5 bg-[#110e16] hover:bg-[#1b1623] border text-[10.5px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer flex items-center justify-between ${item.accent}`}
                    >
                      <span>{item.label}</span>
                      <span className="text-[9px] opacity-70 font-normal">{item.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Row 2: Boss Encounters */}
            <div className={panelCls}>
              <div className={sectionLabelCls}>
                <span className="w-1.5 h-1.5 rotate-45 bg-red-500" />
                <span>Horrors (Force Boss Fight)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BOSS_TRIGGERS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleDevForce(b.id)}
                    className={`py-2 px-2.5 bg-[#120e16] hover:bg-[#1e1724] border text-[10.5px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${b.accent}`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              <div className="mt-2 pt-2 border-t border-[#2b2434]/80 grid grid-cols-1 sm:grid-cols-3 gap-2">
                {BOSS_DUNGEON_TRIGGERS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleDevForce(d.id)}
                    className={`py-1.5 px-2.5 bg-[#0e0b12] hover:bg-[#191420] border text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${d.accent}`}
                  >
                    {d.label} (FPS)
                  </button>
                ))}
              </div>
            </div>

            {/* Row 3: Map Events */}
            <div className={panelCls}>
              <div className={sectionLabelCls}>
                <span className="w-1.5 h-1.5 rotate-45 bg-[#9e94ad]" />
                <span>Map Events (Force Node)</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                {EVENT_TRIGGERS.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleDevForce(ev.id)}
                    className="py-1.5 px-2 bg-[#110e16] hover:bg-[#1d1826] border border-[#3a3346]/85 hover:border-[#c49a5c]/80 text-[10px] font-bold uppercase tracking-[0.12em] text-[#dfd5ea] hover:text-[#fef0c7] transition-colors cursor-pointer truncate"
                  >
                    {ev.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 2: DECK EDITOR (Add / Swap / Remove Master Deck Cards)
           ============================================================ */}
        {activeNav === 'DECK' && (
          <div className="relative z-10 flex-1 min-h-0 flex flex-col gap-3 px-5 sm:px-7 py-4 overflow-hidden">
            {/* Search & Add Pool */}
            <div className={`${panelCls} flex flex-col min-h-0 flex-1`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 shrink-0">
                <div className="font-['Cinzel',_serif] text-[10px] font-bold uppercase tracking-[0.22em] text-[#e2be7d]">
                  Vessel Catalog ({alterCardCandidates.length})
                </div>
                <div className="relative w-56 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#8a7f99] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search cards to add or swap..."
                    value={devCardSearch}
                    onChange={(e) => setDevCardSearch(e.target.value)}
                    className="w-full bg-[#07060a] border border-[#433c4e] pl-8 pr-7 py-1 text-[11px] text-[#f3dfb8] placeholder-[#6f657d] focus:outline-none focus:border-[#c49a5c]"
                  />
                  {devCardSearch && (
                    <button
                      type="button"
                      onClick={() => setDevCardSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#8a7f99] hover:text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto flex flex-wrap content-start gap-1.5 pr-1">
                {alterCardCandidates.map((c) => {
                  const selected = devAlterCard?.name === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setDevAlterCard(c)}
                      className={`px-2.5 py-1 text-[10.5px] border transition-colors cursor-pointer flex items-center gap-1.5 ${
                        selected
                          ? 'bg-[#281b10] border-[#e5b84b] text-[#fef0c7] font-bold'
                          : 'bg-[#120f17] border-[#383144] text-[#c7bdd4] hover:border-[#8a7b9e] hover:text-white'
                      }`}
                    >
                      <span>{getCardDisplayName(c.name)}</span>
                      <span className="text-[9px] text-[#8f839e]">
                        {c.attack}/{c.health}
                      </span>
                    </button>
                  );
                })}
              </div>

              {devAlterCard && (
                <div className="mt-3 pt-2.5 border-t border-[#3e3748] flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="text-[11px] text-[#f3dfb8]">
                    Selected: <span className="font-bold">{getCardDisplayName(devAlterCard.name)}</span>{' '}
                    <span className="text-[#9e94ad]">
                      ({devAlterCard.attack}/{devAlterCard.health} · {getCardTribeLabel(devAlterCard)})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMasterDeck((prev) => [...prev, cloneCard(devAlterCard, ouroborosBuffs)]);
                        addLog(`[DEV] Added ${getCardDisplayName(devAlterCard.name)} to Master Deck.`);
                        setDevAlterCard(null);
                      }}
                      className="px-3.5 py-1 bg-[#14251c] hover:bg-[#1b3628] border border-emerald-600/80 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-200 cursor-pointer"
                    >
                      + Add to Deck
                    </button>
                    <button
                      type="button"
                      onClick={() => setDevAlterCard(null)}
                      className="px-2.5 py-1 bg-[#120f17] border border-[#3e3748] text-[10px] uppercase tracking-wider text-[#9e94ad] hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Current Master Decklist */}
            <div className={`${panelCls} shrink-0 max-h-[195px] flex flex-col`}>
              <div className="flex items-center justify-between mb-2 shrink-0">
                <span className="font-['Cinzel',_serif] text-[10px] font-bold uppercase tracking-[0.22em] text-[#b9abca]">
                  Master Deck ({masterDeck.length})
                </span>
                <span className="text-[9.5px] text-[#8f839e]">
                  {devAlterCard
                    ? `Click a card below to swap with ${getCardDisplayName(devAlterCard.name)}`
                    : 'Select a vessel above to add or swap'}
                </span>
              </div>
              <div className="overflow-y-auto flex flex-wrap gap-1.5">
                {masterDeck.length === 0 ? (
                  <span className="text-[11px] text-[#6d647a] italic">No cards in Master Deck yet.</span>
                ) : (
                  masterDeck.map((dCard, dIdx) => (
                    <div
                      key={`deck-${dCard.name}-${dIdx}`}
                      className={`flex items-center border transition-colors ${
                        devAlterCard
                          ? 'bg-[#1a1420] border-[#c49a5c]/70 hover:border-[#f5cf76]'
                          : 'bg-[#120f17] border-[#352e40]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (!devAlterCard) return;
                          const nextDeck = [...masterDeck];
                          nextDeck[dIdx] = cloneCard(devAlterCard, ouroborosBuffs);
                          setMasterDeck(nextDeck);
                          addLog(
                            `[DEV] Swapped ${getCardDisplayName(dCard.name)} with ${getCardDisplayName(devAlterCard.name)} in Master Deck.`
                          );
                          setDevAlterCard(null);
                        }}
                        className={`px-2 py-1 text-[10.5px] flex items-center gap-1 ${
                          devAlterCard ? 'text-[#f3dfb8] cursor-pointer' : 'text-[#cfc4dc] cursor-default'
                        }`}
                        title={
                          devAlterCard
                            ? `Swap ${getCardDisplayName(dCard.name)} → ${getCardDisplayName(devAlterCard.name)}`
                            : getCardDisplayName(dCard.name)
                        }
                      >
                        <span>{getCardDisplayName(dCard.name)}</span>
                        <span className="text-[9px] text-[#847994]">
                          ({dCard.attack}/{dCard.health})
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMasterDeck((prev) => prev.filter((_, idx) => idx !== dIdx));
                          addLog(`[DEV] Removed ${getCardDisplayName(dCard.name)} from Master Deck.`);
                        }}
                        aria-label={`Remove ${getCardDisplayName(dCard.name)}`}
                        className="px-1.5 py-1 text-[10px] text-[#7a6f8a] hover:text-red-400 border-l border-[#2d2738] cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: INSPECTOR (Card Art & Sigil Directories)
           ============================================================ */}
        {activeNav === 'INSPECTOR' && (
          <div className="relative z-10 flex-1 min-h-0 flex flex-col px-5 sm:px-7 py-3.5 overflow-hidden">
            {/* Sub-toggle & Search */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDevTab('CARDS')}
                  className={`px-3 py-1 font-['Cinzel',_serif] text-[10px] uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
                    inspectorSubTab === 'CARDS'
                      ? 'bg-[#1f1929] border-[#c49a5c]/80 text-[#f7ebd4] font-bold'
                      : 'bg-[#0e0c14] border-[#342e3f] text-[#9c92a8] hover:text-white'
                  }`}
                >
                  Beasts ({filteredGalleryCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDevTab('SIGILS')}
                  className={`px-3 py-1 font-['Cinzel',_serif] text-[10px] uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
                    inspectorSubTab === 'SIGILS'
                      ? 'bg-[#1f1929] border-[#c49a5c]/80 text-[#f7ebd4] font-bold'
                      : 'bg-[#0e0c14] border-[#342e3f] text-[#9c92a8] hover:text-white'
                  }`}
                >
                  Crests ({filteredSigils.length})
                </button>
              </div>

              <div className="relative w-56 sm:w-72">
                <Search className="w-3.5 h-3.5 text-[#8a7f99] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder={
                    inspectorSubTab === 'CARDS'
                      ? 'Search name, tribe, cost, sigil...'
                      : 'Search crests by name or effect...'
                  }
                  value={devCardsFilter}
                  onChange={(e) => setDevCardsFilter(e.target.value)}
                  className="w-full bg-[#07060a] border border-[#433c4e] pl-8 pr-7 py-1 text-[11px] text-[#f3dfb8] placeholder-[#6f657d] focus:outline-none focus:border-[#c49a5c]"
                />
                {devCardsFilter && (
                  <button
                    type="button"
                    onClick={() => setDevCardsFilter('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#8a7f99] hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {inspectorSubTab === 'CARDS' ? (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {devInspectCard && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-6 bg-[#120e17] border border-[#c49a5c]/65 px-6 py-6 mb-3 shrink-0">
                    <div className="flex flex-col sm:flex-row items-center gap-8 sm:gap-12">
                      <div className="flex items-center justify-center min-w-[200px] sm:min-w-[250px] min-h-[260px] sm:min-h-[320px]">
                        <div className="transform scale-[1.7] sm:scale-[2.05] origin-center">
                          {renderCard(devInspectCard, { showCost: true })}
                        </div>
                      </div>
                      <div className="text-left space-y-1">
                        <div className="text-sm font-['Cinzel',_serif] font-bold text-[#f7ebd4] uppercase tracking-wider">
                          {getCardDisplayName(devInspectCard.name)}
                          {getCardDisplayName(devInspectCard.name) !== devInspectCard.name && (
                            <span className="ml-2 text-[10px] font-mono text-[#8f839e] normal-case">
                              ({devInspectCard.name})
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-emerald-400">
                          File: <span className="select-all">{getCleanAssetPath(devInspectCard)}</span>
                        </div>
                        <div className="text-[11px] text-[#b4a9c4]">
                          Tribe: {getCardTribeLabel(devInspectCard)} · ATK/HP: {devInspectCard.attack}/{devInspectCard.health} · Sigils:{' '}
                          {devInspectCard.sigils?.map(getSigilDisplayName).join(', ') || 'None'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDevInspectCard(null)}
                      className="self-start sm:self-center px-3 py-1 text-[10px] uppercase tracking-widest bg-[#191421] hover:bg-[#241d30] border border-[#4a4259] text-[#d6cde0] cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 p-2 bg-[#07060a]/80 border border-[#322c3c]">
                  {filteredGalleryCards.map((c) => {
                    const fileName = getCleanAssetPath(c).split('/').pop() || 'missing.png';
                    const cardKey = `${c.name}::${fileName}`;
                    const isInspected =
                      devInspectCard?.name === c.name && getCleanAssetPath(devInspectCard) === getCleanAssetPath(c);

                    return (
                      <div
                        key={cardKey}
                        onClick={() => setDevInspectCard(c)}
                        className={`flex flex-col items-center p-2 border transition-colors cursor-pointer ${
                          isInspected
                            ? 'bg-[#221912] border-[#e5b84b]'
                            : 'bg-[#100d15]/90 border-[#2b2535] hover:border-[#8e7d9f]'
                        }`}
                      >
                        <div className="pointer-events-none">
                          {renderCard(c, { showCost: true })}
                        </div>
                        <span className="mt-1.5 text-[10px] text-[#e6d5bc] truncate max-w-full select-all">
                          {fileName}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 p-2 bg-[#07060a]/80 border border-[#322c3c]">
                {filteredSigils.map(([s, icon]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSigilDetailModal({ name: s, desc: SIGIL_DESCRIPTIONS[s] || 'Ancient sigil.' })}
                    className="p-2.5 bg-[#100d15]/90 hover:bg-[#1c1724] border border-[#322c3c] hover:border-[#c49a5c]/75 text-left transition-colors cursor-pointer flex flex-col gap-1"
                  >
                    <div className="text-[11px] font-bold text-[#f3dfb8] flex items-center justify-between">
                      <span>{getSigilDisplayName(s)}{getSigilDisplayName(s) !== s && <span className="ml-1.5 text-[9px] font-mono text-[#7c7388]">({s})</span>}</span>
                      <span>{icon}</span>
                    </div>
                    <div className="text-[10px] text-[#9c92a8] line-clamp-2 leading-snug">
                      {SIGIL_DESCRIPTIONS[s] || 'Ancient sigil.'}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 4: ARCHIVE & UNLOCKS (Vows, Achievements, Reset)
           ============================================================ */}
        {activeNav === 'ARCHIVE' && (
          <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 py-4 space-y-4">
            {/* Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Beasts Seen', value: archive.seenCards?.length || 0 },
                { label: 'Crests Seen', value: archive.seenSigils?.length || 0 },
                { label: 'Horrors Slain', value: archive.defeatedBosses?.length || 0 },
                { label: 'Achievements', value: `${unlockedAchievementCount}/${ACHIEVEMENTS.length}` },
              ].map((stat) => (
                <div key={stat.label} className={`${panelCls} text-center py-2.5`}>
                  <div className="text-[9px] font-['Cinzel',_serif] uppercase tracking-[0.18em] text-[#9e94ad]">
                    {stat.label}
                  </div>
                  <div className="text-lg font-bold text-[#f3dfb8] mt-0.5">{stat.value}</div>
                </div>
              ))}
            </div>

            {/* Progression Toggles */}
            <div className={`${panelCls} space-y-3`}>
              <div className={sectionLabelCls}>
                <Sparkles className="w-3.5 h-3.5 text-[#e2be7d]" />
                <span>Progression &amp; Secret Unlocks</span>
              </div>

              {/* Compendium 100% & Creature Arena Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#100d15] border border-[#342e40]">
                <div>
                  <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f0eaf7]">
                    Compendium 100% &amp; Creature Arena
                  </div>
                  <div className="text-[10.5px] text-[#9c92a8] mt-0.5">
                    {compendiumComplete
                      ? 'Complete (100%) — Creature Arena unlocked on Title Screen (once the Ossifex has fallen).'
                      : `${archive.seenCards?.length || 0}/${getAllCompendiumCardNames().length} beasts · ${archive.seenSigils?.length || 0}/${getAllCompendiumSigilNames().length} crests — Unlocks Arena at 100%, once the Ossifex has fallen.`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (compendiumComplete) {
                      setArchive((prev: any) => {
                        const next = {
                          ...prev,
                          seenCards: [],
                          seenSigils: [],
                        };
                        try {
                          localStorage.setItem('sacrificial_scales_archive_v1', JSON.stringify(next));
                        } catch {}
                        return next;
                      });
                      triggerSfx('sacrifice');
                      addLog('[DEV] Compendium cleared — Creature Arena re-sealed.');
                    } else {
                      const allCards = getAllCompendiumCardNames();
                      const allSigils = getAllCompendiumSigilNames();
                      setArchive((prev: any) => {
                        const next = {
                          ...prev,
                          seenCards: allCards,
                          seenSigils: allSigils,
                        };
                        try {
                          localStorage.setItem('sacrificial_scales_archive_v1', JSON.stringify(next));
                        } catch {}
                        return next;
                      });
                      triggerSfx('victory');
                      addLog('[DEV] Compendium set to 100% — Creature Arena unlocked.');
                    }
                  }}
                  className={`px-3.5 py-1.5 border text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    compendiumComplete
                      ? 'bg-[#1a140c] hover:bg-[#261d11] border-amber-700/75 text-amber-300'
                      : 'bg-[#1f0b0d] hover:bg-[#2f1013] border-red-800/80 text-red-200'
                  }`}
                >
                  {compendiumComplete ? 'Re-Seal Arena (Clear Compendium)' : 'Unlock Arena (100% Compendium)'}
                </button>
              </div>

              {/* Ritual Vows Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#100d15] border border-[#342e40]">
                <div>
                  <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f0eaf7]">
                    Ritual Vows &amp; Lineages
                  </div>
                  <div className="text-[10.5px] text-[#9c92a8] mt-0.5">
                    {vowsUnlocked
                      ? 'Unbound — Ritual Vows & Lineage unlocks are active.'
                      : 'Sealed — Seed 6 deck clears + Ossifex kill to unseal every vow.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (vowsUnlocked) {
                      setArchive((prev: any) => {
                        const next = {
                          ...prev,
                          runsWon: 0,
                          clearedLineages: [],
                          defeatedBosses: (prev.defeatedBosses || []).filter((b: string) => b !== 'BoneLord'),
                        };
                        try {
                          localStorage.setItem('sacrificial_scales_archive_v1', JSON.stringify(next));
                        } catch {}
                        return next;
                      });
                      setActiveVows?.([]);
                      triggerSfx('sacrifice');
                      addLog('[DEV] Ritual Vows re-sealed.');
                    } else {
                      setArchive((prev: any) => {
                        const bosses = Array.from(new Set([...(prev.defeatedBosses || []), 'BoneLord']));
                        const devCleared = Array.from(
                          new Set([
                            ...(prev.clearedLineages || []),
                            'witchcraft',
                            'infestation',
                            'skeleton',
                            'eldritch',
                            'paleozoic',
                            'ossuary',
                          ])
                        );
                        const next = {
                          ...prev,
                          runsWon: Math.max(6, prev.runsWon || 0),
                          clearedLineages: devCleared,
                          defeatedBosses: bosses,
                        };
                        try {
                          localStorage.setItem('sacrificial_scales_archive_v1', JSON.stringify(next));
                        } catch {}
                        return next;
                      });
                      triggerSfx('victory');
                      addLog('[DEV] All Ritual Vows unbound (6 deck clears seeded).');
                    }
                  }}
                  className={`px-3.5 py-1.5 border text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    vowsUnlocked
                      ? 'bg-[#1a140c] hover:bg-[#261d11] border-amber-700/75 text-amber-300'
                      : 'bg-[#1f0b0d] hover:bg-[#2f1013] border-red-800/80 text-red-200'
                  }`}
                >
                  {vowsUnlocked ? 'Re-Seal Ritual Vows' : 'Unlock Ritual Vows'}
                </button>
              </div>

              {/* 100% Achievements Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#100d15] border border-[#342e40]">
                <div>
                  <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#fef0c7]">
                    Achievements &amp; 100% Secret
                  </div>
                  <div className="text-[10.5px] text-[#9c92a8] mt-0.5">
                    {ascended
                      ? `${ACHIEVEMENTS.length}/${ACHIEVEMENTS.length} Unsealed — Ascended Splash Screen, Soundtrack & Forbidden Lineage active.`
                      : `${unlockedAchievementCount}/${ACHIEVEMENTS.length} unsealed — Ascended Splash & Soundtrack at 100%; the Forbidden Deck comes with Master of Lineages.`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (ascended) {
                      setArchive((prev: any) => {
                        const next = {
                          ...prev,
                          unlockedAchievements: [],
                          achievementTimestamps: {},
                          maxVowsCleared: 0,
                          mostRitualLoops: 0,
                          hadDuelWin: false,
                          hadMycoFuse: false,
                          hadCampfireDouble: false,
                          hadTotemForged: false,
                          hadAnvilForge: false,
                          hadOuroboros5: false,
                        };
                        try {
                          localStorage.setItem('sacrificial_scales_archive_v1', JSON.stringify(next));
                        } catch {}
                        return next;
                      });
                      triggerSfx('sacrifice');
                      addLog('[DEV] Achievements re-sealed.');
                    } else {
                      const now = Date.now();
                      const allIds = ACHIEVEMENTS.map((a) => a.id);
                      const allTs = Object.fromEntries(allIds.map((id) => [id, now]));
                      setArchive((prev: any) => {
                        const next = {
                          ...prev,
                          unlockedAchievements: allIds,
                          achievementTimestamps: allTs,
                        };
                        try {
                          localStorage.setItem('sacrificial_scales_archive_v1', JSON.stringify(next));
                        } catch {}
                        return next;
                      });
                      triggerSfx('victory');
                      addLog(`[DEV] All ${ACHIEVEMENTS.length} Achievements unsealed (100% Ascended).`);
                    }
                  }}
                  className={`px-3.5 py-1.5 border text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    ascended
                      ? 'bg-[#251708] hover:bg-[#36220c] border-[#e5b84b] text-[#fef0c7]'
                      : 'bg-[#1a1008] hover:bg-[#2a1a0c] border-amber-700/80 hover:border-[#f0c56b] text-[#f5cf76]'
                  }`}
                >
                  {ascended ? 'Re-Seal Achievements' : 'Unlock 100% Achievements'}
                </button>
              </div>
            </div>

            {/* Experimental Prototypes */}
            <div className={panelCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-[#38bdf8] shrink-0" />
                  <div>
                    <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#e0f2fe]">
                      Megastructure Substructure
                    </div>
                    <div className="text-[10.5px] text-[#94a3b8]">
                      FPS sector entry, isolated combat test range, AI toggles, and subsurface lock tools.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addLog('[DEV] Entering Megastructure Substructure (Sector 00).');
                      if (devTriggerSandbox) {
                        devTriggerSandbox();
                      } else {
                        setScreen('FIRST_PERSON_TEST');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-[#121216] hover:bg-[#1d1c24] border border-[#7c7388]/80 hover:border-[#E3E3E3] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#E3E3E3] transition-colors cursor-pointer"
                  >
                    Enter Megastructure (S00)
                  </button>
                  {devTriggerCombatRange && (
                    <button
                      type="button"
                      onClick={() => {
                        addLog('[DEV] Launching isolated Combat Test Range (unarmed, debug binds active).');
                        devTriggerCombatRange();
                      }}
                      className="px-3.5 py-1.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#e0f2fe] transition-colors cursor-pointer"
                      title="Launch bright isolated Combat Test Range unarmed (debug keys J/U/K/N auto-enabled)"
                    >
                      Combat Test Range
                    </button>
                  )}
                  {(onResetFullMegaCampaign || onResetMegaStory || onClearMegaLock) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (onResetFullMegaCampaign) {
                          onResetFullMegaCampaign();
                        } else {
                          onResetMegaStory?.();
                          onClearMegaLock?.();
                        }
                        addLog('[DEV] Full Megastructure campaign reset (all story flags, triggers, relays, read logs, endings & subsurface lock cleared).');
                      }}
                      className={`px-3.5 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                        isMegastructureLocked
                          ? 'bg-[#2a1010] border-red-500/85 hover:border-red-300 text-red-100'
                          : 'bg-[#1c140a] border-amber-500/75 hover:border-amber-300 text-amber-200'
                      }`}
                      title="Universally resets all Megastructure story flags, triggers, relays, read logs, endings & all 6 persistent subsurface lock layers"
                    >
                      {isMegastructureLocked ? 'Reset Full Campaign [LOCK ACTIVE]' : 'Reset Full Campaign (Story + Lock)'}
                    </button>
                  )}
                </div>
              </div>
            </div>

         <div className={panelCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-[#c49a5c] shrink-0" />
                  <div>
                    <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f3dfb8]">
                      Experimental Prototypes
                    </div>
                    <div className="text-[10.5px] text-[#9c92a8]">
                      Post-boss slab reveals, perf diagnostics, and side-venture testbeds.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addLog('[DEV] Launching Caverns of Tob roguelike mode.');
                      setScreen('CAVERNS_OF_TOB');
                    }}
                    className="px-3 py-1.5 bg-[#0b171c] hover:bg-[#132a33] border border-[#22d3ee]/75 hover:border-[#67e8f9] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#67e8f9] transition-colors cursor-pointer"
                  >
                    Caverns of Tob
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addLog('[DEV] Launching Bone & Tile (Scrabble).');
                      setScreen('SCRABBLE');
                    }}
                    className="px-3 py-1.5 bg-[#1b140b] hover:bg-[#2d2111] border border-[#d97706]/75 hover:border-[#fbbf24] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#fcd34d] transition-colors cursor-pointer"
                  >
                    Bone &amp; Tile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addLog('[DEV] Launching Howdah (beast fight prototype).');
                      setScreen('HOWDAH');
                    }}
                    className="px-3 py-1.5 bg-[#1f0f0c] hover:bg-[#351a14] border border-[#b3261e]/75 hover:border-[#ff8d7d] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#ffb199] transition-colors cursor-pointer"
                  >
                    Howdah
                  </button>
                  {(['The Weaver', 'Zealot', 'The Begotten'] as const).map((bKey) => (
                    <button
                      key={bKey}
                      type="button"
                      onClick={() => {
                        addLog(`[DEV] Testing Post-Boss Slab Gate → ${bKey}.`);
                        devTriggerPostBossReveal?.(bKey);
                      }}
                      className="px-3 py-1.5 bg-[#1a0d10] hover:bg-[#2a1419] border border-[#b08749]/75 hover:border-[#f4d78b] text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f3dfb8] transition-colors cursor-pointer"
                    >
                      {bKey === 'The Weaver' ? 'Weaver Gate' : bKey === 'Zealot' ? 'Zealot Gate' : 'Begotten Gate'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isPerfOverlayEnabled();
                      setPerfOverlayEnabled(next);
                      setPerfOverlayUi(next);
                      addLog(`[DEV] FPS perf overlay: ${next ? 'ENABLED' : 'DISABLED'} (also via ?perf=1).`);
                    }}
                    className={`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                      perfOverlayUi
                        ? 'bg-[#0a2010] border-[#4ade80] text-[#86efac]'
                        : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                    }`}
                    title="Show frame / JS / raycast / upload / blit / automap timings on the FPS view"
                  >
                    {`Perf Overlay: ${perfOverlayUi ? 'ON' : 'OFF'}`}
                  </button>
                </div>
              </div>
            </div>

            {/* Danger Zone */}
            <div className="bg-[#130809]/85 border border-red-950/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Trash2 className="w-4 h-4 text-red-400 shrink-0" />
                <div>
                  <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-red-200">
                    Wipe Persistent Archive
                  </div>
                  <div className="text-[10.5px] text-red-300/70">
                    Resets Compendium, Ledger stats, Lineages, Vows, and Achievements.
                  </div>
                </div>
              </div>

              {!devConfirmWipeArchive ? (
                <button
                  type="button"
                  onClick={() => setDevConfirmWipeArchive(true)}
                  className="px-3.5 py-1.5 bg-[#1d0b0a] hover:bg-[#2d100e] border border-red-900/80 hover:border-red-500 text-[10px] font-bold uppercase tracking-[0.16em] text-red-300 hover:text-red-100 transition-colors cursor-pointer"
                >
                  Clear Archive
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const wiped = resetArchive();
                      setArchive(wiped);
                      setActiveVows?.([]);
                      setDevConfirmWipeArchive(false);
                      triggerSfx('sacrifice');
                      addLog('[DEV] Compendium, Ledger & Vows wiped clean.');
                    }}
                    className="px-3.5 py-1.5 bg-red-950 hover:bg-red-900 border border-red-500 text-[10px] font-bold uppercase tracking-[0.16em] text-red-100 transition-colors cursor-pointer"
                  >
                    Confirm Wipe
                  </button>
                  <button
                    type="button"
                    onClick={() => setDevConfirmWipeArchive(false)}
                    className="px-2.5 py-1.5 bg-[#120f17] border border-stone-700 hover:border-stone-500 text-[10px] uppercase tracking-wider text-stone-300 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </RitualReliquaryShell>
    </div>
  );
}
