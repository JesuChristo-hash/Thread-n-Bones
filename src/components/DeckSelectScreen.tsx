import React from 'react';
import { Lock, Search, X } from 'lucide-react';
import { ALL_CARD_LOOKUP, MAIN_DECK_POOL, cardMatchesTribe, getCardDisplayName } from '../data/gameData';
import { RitualSlateButton, RitualReliquaryShell } from './BattleFlankUI';
import { getUnlockedVowCount, getRequiredClearsForVow } from '../utils/seededRng';
import { STANDARD_LINEAGE_IDS, hasMasteredLineages } from '../data/achievements';
import { LINEAGE_GIFTS } from '../data/lineages';
import { MenuFade, useSettled } from './MenuFade';
import { CardBack, RisingLight } from './event/ArrivalScenery';
import { useEventArrival } from './event/useEventArrival';

export interface DeckSelectScreenProps {
  normalizeSeed: any;
  generateRandomSeed: any;
  RITUAL_VOWS: any[];
  activeVows: any[];
  archive: any;
  getScreenBgStyle: any;
  handleSelectLineage: any;
  renderCard: any;
  runSeedInput: any;
  setRunSeedInput: any;
  toggleRitualVow: any;
  triggerSfx: any;
  showDevTools?: boolean;
  openDevMenu?: () => void;
  isScreenCovered: boolean;
  liteMode: boolean;
}

export default function DeckSelectScreen({
  normalizeSeed,
  generateRandomSeed,
  RITUAL_VOWS,
  activeVows,
  archive,
  getScreenBgStyle,
  handleSelectLineage,
  renderCard,
  runSeedInput,
  setRunSeedInput,
  toggleRitualVow,
  triggerSfx,
  showDevTools,
  openDevMenu,
  isScreenCovered,
  liteMode,
}: DeckSelectScreenProps) {
  const { arriving, arrived, scenery } = useEventArrival({ screen: 'DECK_SELECT', covered: isScreenCovered, lite: liteMode, triggerSfx });
  const [showVowsModal, setShowVowsModal] = React.useState(false);
  const [showForbiddenModal, setShowForbiddenModal] = React.useState(false);
  const [forbiddenPicks, setForbiddenPicks] = React.useState<string[]>([]);
  const [forbiddenSearch, setForbiddenSearch] = React.useState('');
  const [forbiddenTribe, setForbiddenTribe] = React.useState('ALL');
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [slideDir, setSlideDir] = React.useState<'next' | 'prev' | null>(null);

  const navigateLineage = React.useCallback(
    (nextIdx: number, dir?: 'next' | 'prev') => {
      setSelectedIdx((prev) => {
        if (nextIdx === prev) return prev;
        setSlideDir(dir ?? (nextIdx > prev ? 'next' : 'prev'));
        return nextIdx;
      });
    },
    []
  );

  const BASE = import.meta.env.BASE_URL || './';
  const woodBg = `url("${BASE}assets/text/wood.jpg")`;
  const slateBg = `url("${BASE}assets/text/slate.jpg")`;
  const clothBg = `url("${BASE}assets/text/cloth.jpg")`;

  const lineages = [
    {
      id: 'witchcraft',
      name: 'Taiga',
      desc: 'Reliable',
      unlockTier: 'default' as const,
      cards: ['Elk Fawn', 'Moose Buck', 'Black Goat'],
    },
    {
      id: 'infestation',
      name: 'Colony',
      desc: 'Wretched',
      unlockTier: 'act1' as const,
      cards: ['Silkworm', 'Ant Queen', 'Flying Ant'],
    },
    {
      id: 'skeleton',
      name: 'Scavengers',
      desc: 'Ravenous',
      unlockTier: 'act1' as const,
      cards: ['Warren', 'Red Stray', 'Dire Wolf Pup'],
    },
    {
      id: 'eldritch',
      name: 'Eldritch',
      desc: 'Ordained',
      unlockTier: 'act2' as const,
      cards: ['Tadpole', 'Raven', 'Cat'],
    },
    {
      id: 'ossuary',
      name: 'Ossuary',
      desc: 'Skeletal',
      unlockTier: 'act2' as const,
      cards: ['Cockroach', 'Rat King', 'Arachnid'],
    },
    {
      id: 'paleozoic',
      name: 'Paleozoic',
      desc: 'Deceitful',
      unlockTier: 'act3' as const,
      cards: ['Hyphae', 'Mud Turtle', 'Iguana'],
    },
    {
      id: 'randomizer',
      name: 'Unformed',
      desc: 'Masochistic',
      unlockTier: 'final' as const,
      cards: ['Trade Pelt', 'Geck', 'Trade Pelt'],
    },
    {
      id: 'forbidden',
      name: 'Forbidden',
      desc: 'Omniscient',
      unlockTier: 'mastered' as const,
      cards: [] as string[],
    },
  ];

  const ALL_LINEAGE_IDS = STANDARD_LINEAGE_IDS;
  const clearedCount = ALL_LINEAGE_IDS.filter((id) => (archive.clearedLineages || []).includes(id)).length;
  const seedsUnlocked = clearedCount >= ALL_LINEAGE_IDS.length;
  const lineagesMastered = hasMasteredLineages(archive);

  const FORBIDDEN_EXCLUDED = React.useMemo(
    () =>
      new Set([
        'Void',
        'BLOOD MOON',
        'Felled Tree',
        'Boulder',
        'Stone Wall',
        'Gold Nugget',
        'Flaming Skeleton',
        'Reaper',
        'Skeleton Canine',
        'Squirrel',
        'Trade Pelt',
        'Chime',
        'Dam',
        'God Dam',
        'Pelt',
      ]),
    []
  );

  const forbiddenPool = React.useMemo(() => {
    const q = forbiddenSearch.trim().toLowerCase();
    return Object.values(ALL_CARD_LOOKUP)
      .filter((c) => {
        if (!c || !c.name || FORBIDDEN_EXCLUDED.has(c.name)) return false;
        if ((c as any).isTerrain) return false;
        if (forbiddenTribe !== 'ALL' && !cardMatchesTribe(c, forbiddenTribe)) return false;
        if (!q) return true;
        return (
          getCardDisplayName(c.name).toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          (c.sigils || []).some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => getCardDisplayName(a.name).localeCompare(getCardDisplayName(b.name)));
  }, [forbiddenSearch, forbiddenTribe, FORBIDDEN_EXCLUDED]);

  const finalBossDefeated =
    clearedCount > 0 ||
    (archive.runsWon || 0) > 0 ||
    (archive.defeatedBosses || []).includes('BoneLord');
  // An Ossifex kill implies the three bosses before him
  const bossDepth = finalBossDefeated ? 3 : archive.furthestBoss || 0;
  const effectiveDeckClears = Math.max(clearedCount, finalBossDefeated ? 1 : 0);
  const unlockedVowCount = getUnlockedVowCount(effectiveDeckClears);
  const vowsUnlocked = unlockedVowCount > 0;
  const vowsSettled = useSettled(showVowsModal && vowsUnlocked);
  const unlockedVowIdSet = new Set(RITUAL_VOWS.slice(0, unlockedVowCount).map((v: any) => v.id));
  const activeUnlockedVows = activeVows.filter((id: string) => unlockedVowIdSet.has(id));

  const isLineageUnlocked = (tier: 'default' | 'act1' | 'act2' | 'act3' | 'final' | 'mastered') => {
    if (tier === 'default') return true;
    if (tier === 'act1') return bossDepth >= 1;
    if (tier === 'act2') return bossDepth >= 2;
    if (tier === 'act3') return bossDepth >= 3;
    if (tier === 'final') return finalBossDefeated;
    return lineagesMastered;
  };

  const getLockHint = (tier: 'default' | 'act1' | 'act2' | 'act3' | 'final' | 'mastered') => {
    if (tier === 'act1') return 'Defeat the Act I Boss to unseal this lineage.';
    if (tier === 'act2') return 'Defeat the Act II Boss to unseal this lineage.';
    if (tier === 'act3') return 'Defeat the Act III Boss to unseal this lineage.';
    if (tier === 'final') return 'Defeat the Ossifex to unseal this lineage.';
    if (tier === 'mastered') {
      return `Defeat the Ossifex with every other Lineage to unseal this one (${clearedCount}/${ALL_LINEAGE_IDS.length}).`;
    }
    return '';
  };

  const totalScoreBonus = RITUAL_VOWS.reduce(
    (sum: number, v: any) => (activeUnlockedVows.includes(v.id) ? sum + (v.scoreBonus || 0) : sum),
    0
  );

  const threatRank =
    activeVows.length === 0
      ? { label: 'UNBOUND', cls: 'text-stone-400' }
      : activeVows.length === 1
        ? { label: 'TEMPERED', cls: 'text-[#e5c16b]' }
        : activeVows.length === 2
          ? { label: 'BLOOD-SWORN', cls: 'text-amber-300' }
          : activeVows.length === 3
            ? { label: 'HARROWED', cls: 'text-red-300' }
            : { label: 'DAMNED', cls: 'text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.65)]' };

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (arriving) return; // a key only skips the entrance
      if (showForbiddenModal) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setShowForbiddenModal(false);
        }
        return;
      }
      if (showVowsModal) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          setShowVowsModal(false);
        }
        return;
      }
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerSfx('draw');
        setSlideDir('prev');
        setSelectedIdx((prev) => (prev - 1 + lineages.length) % lineages.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerSfx('draw');
        setSlideDir('next');
        setSelectedIdx((prev) => (prev + 1) % lineages.length);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [arriving, showVowsModal, showForbiddenModal, lineages.length, triggerSfx]);

  const knob =
    'radial-gradient(circle at 46% 42%, #d4af6a 0 1.8px, #876128 2.4px, #36220f 4.4px, #110904 5.4px, transparent 6.5px)';
  const vowModalFrameStyle: React.CSSProperties = {
    position: 'relative',
    borderStyle: 'solid',
    borderColor: 'transparent',
    borderWidth: '16px 12px 12px 12px',
    boxShadow:
      '0 0 0 1px #190e08, 0 0 0 2px #52361c, 0 28px 70px rgba(0,0,0,0.97), inset 0 1px 0 rgba(224,184,120,0.2)',
    backgroundColor: '#24160e',
    backgroundImage: [
      knob,
      knob,
      knob,
      knob,
      'radial-gradient(ellipse at 50% 0%, #5e0d10 0%, #3a0709 54%, #180304 100%)',
      'linear-gradient(to bottom, rgba(56,37,23,0.62), rgba(28,17,11,0.76), rgba(14,8,5,0.9))',
      woodBg,
    ].join(', '),
    backgroundSize: ['24px 16px', '24px 16px', '24px 12px', '24px 12px', 'auto', 'auto', '140px 140px'].join(', '),
    backgroundPosition: 'left top, right top, left bottom, right bottom, 0 0, 0 0, center',
    backgroundRepeat: ['no-repeat', 'no-repeat', 'no-repeat', 'no-repeat', 'no-repeat', 'no-repeat', 'repeat'].join(', '),
    backgroundOrigin: 'border-box, border-box, border-box, border-box, padding-box, border-box, border-box',
    backgroundClip: 'border-box, border-box, border-box, border-box, padding-box, border-box, border-box',
  };

  const renderVowSigil = (vowId: string, active: boolean) => {
    const stroke = active ? '#fde68a' : '#a88458';
    const accent = active ? 'rgba(220, 38, 38, 0.35)' : 'rgba(120, 53, 15, 0.16)';
    switch (vowId) {
      case 'weathered_tablet':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 8 H28 L31 12 V32 H9 V10 Z" fill={accent} />
            <path d="M17 16 C17 13.5, 23 13.5, 23 16.5 C23 19, 20 19.5, 20 22" />
            <circle cx="20" cy="26" r="1" fill={stroke} />
          </svg>
        );
      case 'no_safe_campfire':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 6 C23 12, 28 15, 27 22 C26 27, 22 30, 20 30 C17 30, 13 26, 14 21 C15 17, 18 14, 17 11 C19 12, 20 9, 20 6 Z" fill={accent} />
            <path d="M11 33 L29 29 M11 29 L29 33" />
          </svg>
        );
      case 'forced_hand':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="20" cy="31" r="2.5" fill={accent} />
            <circle cx="20" cy="20" r="2.5" fill={accent} />
            <circle cx="20" cy="9" r="2.5" fill={accent} />
            <path d="M20 28.5 V22.5 M20 17.5 V11.5" />
            <path d="M10 25 L14 21 M14 25 L10 21 M26 15 L30 11 M30 15 L26 11" stroke="#ef4444" strokeWidth="1.4" />
          </svg>
        );
      case 'thinner_draft':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="11" y="7" width="18" height="26" rx="1.5" fill={accent} />
            <path d="M10 15 L30 25 M26 11 L14 29" stroke="#ef4444" strokeWidth="1.6" />
          </svg>
        );
      case 'heavier_scale_debt':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 7 V33 M14 33 H26" />
            <path d="M9 17 L31 12" />
            <path d="M9 17 L6 24 H12 Z" fill={accent} />
            <path d="M31 12 L28 19 H34 Z" />
          </svg>
        );
      case 'empty_satchel':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16 H28 L30 31 H10 Z" fill={accent} />
            <path d="M15 16 V12 C15 9.5, 25 9.5, 25 12 V16" />
            <path d="M15 21 L25 27 M25 21 L15 27" stroke="#ef4444" strokeWidth="1.5" />
          </svg>
        );
      case 'swarming_dark':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="14" cy="17" r="2.2" fill={stroke} />
            <circle cx="26" cy="17" r="2.2" fill={stroke} />
            <circle cx="20" cy="23" r="2.4" fill="#ef4444" stroke="#ef4444" />
            <path d="M9 12 L15 14 M31 12 L25 14 M15 28 L25 28" />
          </svg>
        );
      case 'blood_famine':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 8 C25 16, 28 20, 28 24.5 C28 29, 24.4 32, 20 32 C15.6 32, 12 29, 12 24.5 C12 20, 15 16, 20 8 Z" fill={accent} />
            <path d="M16 18 L22 23 L18 28" stroke="#ef4444" strokeWidth="1.6" />
          </svg>
        );
      case 'dry_marrow':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12.4 24.4 L24.4 12.4 A3.7 3.7 0 1 1 29.6 10.4 A3.7 3.7 0 1 1 27.6 15.6 L15.6 27.6 A3.7 3.7 0 1 1 10.4 29.6 A3.7 3.7 0 1 1 12.4 24.4 Z" fill={accent} />
            <path d="M17 17 L20 20 L18.5 22.5 L23 23" stroke="#ef4444" strokeWidth="1.8" />
          </svg>
        );
      case 'open_veins':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 14 C13 9, 27 9, 33 14 C27 20, 13 20, 7 14 Z" fill={accent} />
            <path d="M12 9.5 L13.5 12 M20 7.5 V10.5 M28 9.5 L26.5 12" />
            <path d="M15 18.5 V25 M20 19 V32 M25 18.5 V27" stroke="#ef4444" strokeWidth="1.8" />
          </svg>
        );
      case 'too_fast_too_soon':
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 11 L13 29 M17 10 L19 30 M24 10 L22 30 M30 11 L27 29" stroke="#ef4444" strokeWidth="2" />
            <path d="M8 18 L32 22" />
          </svg>
        );
      case 'all_elite_row2':
      default:
        return (
          <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 10 C10 14, 12 18, 15 19 M28 10 C30 14, 28 18, 25 19" />
            <circle cx="20" cy="21" r="7" fill={accent} />
            <circle cx="17.5" cy="20" r="1.1" fill={stroke} />
            <circle cx="22.5" cy="20" r="1.1" fill={stroke} />
            <path d="M17 28 V32 M20 28 V33 M23 28 V32" />
          </svg>
        );
    }
  };

  const activeLineage = lineages[selectedIdx] || lineages[0];
  const activeUnlocked = isLineageUnlocked(activeLineage.unlockTier);
  const activeCleared = (archive.clearedLineages || []).includes(activeLineage.id);

  return (
    <div
      data-event-root="deck"
      data-arriving={arriving || undefined}
      data-arrived={arrived || undefined}
      data-vows-open={vowsSettled ? 'true' : undefined}
      className="absolute inset-0 z-50 flex flex-col items-center justify-between px-4 sm:px-8 py-4 overflow-hidden animate-fade-up font-mono select-none bg-[#090304]"
      style={getScreenBgStyle('deck-selection.jpg')}
    >
      <style>{`
        @keyframes deckSlideInFromRight {
          0% { opacity: 0; transform: translateX(46px) scale(0.97); }
          100% { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes deckSlideInFromLeft {
          0% { opacity: 0; transform: translateX(-46px) scale(0.97); }
          100% { opacity: 1; transform: translateX(0) scale(1); }
        }
        .animate-deck-next {
          animation: deckSlideInFromRight 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .animate-deck-prev {
          animation: deckSlideInFromLeft 260ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes deckCardFlourish {
          0% {
            opacity: 0;
            transform: translateY(34px) scale(0.84) rotate(var(--flourish-tilt, 0deg));
          }
          62% {
            opacity: 1;
            transform: translateY(-6px) scale(1.03) rotate(0deg);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1) rotate(0deg);
          }
        }
        .animate-card-flourish {
          animation: deckCardFlourish 440ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      {/* Measured Vignette — preserves deck-selection.jpg atmosphere around the central altar */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,3,4,0.06)_0%,rgba(6,2,3,0.48)_100%)] pointer-events-none z-0" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(127,29,29,0.16)_0%,transparent_54%)] pointer-events-none z-0" />

      {scenery && <RisingLight />}

      {/* Hidden 5-Tap Dev Menu Button on Starter Deck Selection */}
      {showDevTools && openDevMenu && (
        <div className="fixed top-2 right-2.5 sm:top-3 sm:right-4 z-[60] flex items-center select-none scale-[0.82] sm:scale-100 origin-top-right">
          <RitualSlateButton onClick={openDevMenu} label="DEV TOOLS" title="Development Tools" variant="dev" />
        </div>
      )}

      {/* Engraved Ritual Header */}
      <div className="relative z-10 flex flex-col items-center text-center shrink-0 w-full max-w-[1160px]">
        <div className="flex items-center gap-4">
          <div data-arrive="rule-l" className="h-px w-14 sm:w-28 bg-gradient-to-r from-transparent via-[#7f1d1d]/80 to-[#dc2626]/70" />
          <h1
            data-arrive="head"
            className="text-xl sm:text-2xl font-['Cinzel',_serif] font-black uppercase tracking-[0.3em] text-[#ede3d2]"
            style={{ textShadow: '0 2px 14px rgba(0,0,0,0.98), 0 0 18px rgba(153,27,27,0.5)' }}
          >
            Choose Your Lineage
          </h1>
          <div data-arrive="rule-r" className="h-px w-14 sm:w-28 bg-gradient-to-l from-transparent via-[#7f1d1d]/80 to-[#dc2626]/70" />
        </div>

        {/* Carved Slate Seed & Ritual Vows Trigger Bar */}
        <div
          data-arrive="status"
          className="relative mt-2 flex flex-wrap items-center justify-center gap-3 px-4 py-1.5 rounded-[2px] border border-[#3a1617] shadow-[0_12px_28px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.04)] overflow-hidden"
          style={{ backgroundColor: 'rgba(18, 7, 8, 0.88)' }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-20 mix-blend-multiply bg-cover bg-center"
            style={{ backgroundImage: slateBg }}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3">
            {seedsUnlocked ? (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] uppercase tracking-[0.24em] text-red-400/90 font-bold">Seed</span>
                <input
                  type="text"
                  value={runSeedInput}
                  onChange={(e) => setRunSeedInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14))}
                  onBlur={(e) => setRunSeedInput(normalizeSeed(e.target.value))}
                  placeholder="RANDOM"
                  maxLength={14}
                  aria-label="Run Seed"
                  className="w-28 px-2 py-0.5 rounded-[1px] bg-[#0b0405] border border-[#4a1a1c] focus:border-red-500 outline-none text-[11.5px] font-mono font-bold uppercase tracking-[0.16em] text-[#f3e8d8] placeholder:text-stone-600"
                />
                <button
                  type="button"
                  onClick={() => {
                    setRunSeedInput(generateRandomSeed());
                    triggerSfx('draw');
                  }}
                  title="Roll a fresh deterministic seed"
                  className="px-2 py-0.5 rounded-[1px] bg-[#1a090a] hover:bg-[#2c0e10] border border-[#5c1f22] hover:border-red-500/80 text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-[#e7d6c1] hover:text-white cursor-pointer transition-colors"
                >
                  Roll
                </button>
                {runSeedInput && (
                  <button
                    type="button"
                    onClick={() => setRunSeedInput('')}
                    title="Clear custom seed"
                    className="px-1.5 py-0.5 text-[11px] text-stone-500 hover:text-red-300 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            ) : (
              <span
                title={`Seal the Ossifex with all ${ALL_LINEAGE_IDS.length} Lineages to unlock custom Run Seeds.`}
                className="text-[11px] font-mono uppercase tracking-[0.18em] text-stone-400"
              >
                Seeds Locked ({clearedCount}/{ALL_LINEAGE_IDS.length})
              </span>
            )}

            <div className="hidden sm:block h-3.5 w-px bg-[#3a1617]" />

            {vowsUnlocked ? (
              <button
                type="button"
                onClick={() => {
                  triggerSfx('draw');
                  setShowVowsModal(true);
                }}
                className={`group flex items-center gap-2 px-3 py-0.5 rounded-[2px] border transition-all cursor-pointer ${
                  activeUnlockedVows.length > 0
                    ? 'bg-gradient-to-r from-[#2e090c] via-[#410c10] to-[#2e090c] border-[#c99649]/85 hover:border-[#f3d184] text-[#f7e7c8] shadow-[0_0_16px_rgba(220,38,38,0.35)]'
                    : 'bg-[#19090a] hover:bg-[#280d10] border-[#5c2324] hover:border-[#b88b46] text-[#dfd0bc] hover:text-white'
                }`}
              >
                <span className="font-['Cinzel',_serif] font-bold text-[11.5px] uppercase tracking-[0.22em]">
                  Ritual Vows
                </span>
                <span className="flex items-center gap-1">
                  {RITUAL_VOWS.map((v: any, idx: number) => {
                    const isUnlocked = idx < unlockedVowCount;
                    const sworn = isUnlocked && activeUnlockedVows.includes(v.id);
                    return (
                      <span
                        key={v.id}
                        className={`w-1.5 h-1.5 rotate-45 border transition-all ${
                          sworn
                            ? 'bg-red-500 border-[#f4d78b] shadow-[0_0_6px_rgba(239,68,68,0.9)]'
                            : isUnlocked
                              ? 'bg-transparent border-[#b8925a]/85'
                              : 'bg-transparent border-stone-700/45 opacity-45'
                        }`}
                      />
                    );
                  })}
                </span>
                {activeUnlockedVows.length > 0 ? (
                  <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-[#f4d78b]">
                    {activeUnlockedVows.length}/{unlockedVowCount} · +{totalScoreBonus} PTS
                  </span>
                ) : (
                  <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-stone-400 group-hover:text-[#e5cfa8]">
                    {unlockedVowCount}/{RITUAL_VOWS.length} Unsealed
                  </span>
                )}
              </button>
            ) : (
              <span
                title="Complete a run with any Starter Deck to unseal the Ritual Vows."
                className="text-[11px] font-mono uppercase tracking-[0.18em] text-stone-400"
              >
                Vows Sealed
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Central Featured Altar Showcase (with Flanking Gallery Arrows) */}
      <div data-arrive="stage" className="relative z-10 flex-1 min-h-0 flex items-center justify-center gap-3 sm:gap-5 w-full max-w-[820px] my-2">
        <button
          type="button"
          aria-label="Previous lineage"
          data-arrive="arrow-l"
          onClick={() => {
            triggerSfx('draw');
            setSlideDir('prev');
            setSelectedIdx((prev) => (prev - 1 + lineages.length) % lineages.length);
          }}
          className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-[2px] bg-[#140708]/85 hover:bg-[#240b0d]/95 border border-[#4a1c1d] hover:border-red-500/80 text-[#dfd0bc] hover:text-white flex items-center justify-center text-lg font-bold shadow-[0_8px_20px_rgba(0,0,0,0.85)] cursor-pointer transition-all"
        >
          ‹
        </button>

        <div
          data-arrive="slab"
          onClick={() => {
            if (!activeUnlocked) return;
            if (activeLineage.id === 'forbidden') {
              triggerSfx('draw');
              setShowForbiddenModal(true);
            } else {
              handleSelectLineage(activeLineage.id);
            }
          }}
          className={`relative w-full max-w-[630px] h-full max-h-[395px] p-[5px] rounded-[2px] group select-none shadow-[0_22px_54px_rgba(0,0,0,0.92)] transition-all duration-300 ${
            activeUnlocked ? 'cursor-pointer' : 'cursor-default'
          }`}
          style={{
            backgroundImage: woodBg,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div
            className={`pointer-events-none absolute inset-0 rounded-[2px] bg-[#0b0605]/50 border transition-colors duration-300 ${
              activeUnlocked
                ? activeLineage.id === 'forbidden'
                  ? 'border-[#8f6626] group-hover:border-[#f5cf76]'
                  : 'border-[#331817] group-hover:border-red-700/85'
                : 'border-[#291a19]'
            }`}
          />

          {/* Inner Crimson Cloth Well — lighter transparency so background breathes */}
          <div
            className={`relative w-full h-full flex flex-col items-center justify-between px-4 pt-3 pb-3.5 rounded-[1px] overflow-hidden border backdrop-blur-[1.5px] transition-colors duration-300 ${
              activeUnlocked
                ? activeLineage.id === 'forbidden'
                  ? 'border-[#7a541d] group-hover:border-[#f0c56b]'
                  : 'border-[#381416] group-hover:border-red-800/80'
                : 'border-[#2a1717]'
            }`}
            style={{
              background:
                activeLineage.id === 'forbidden' && activeUnlocked
                  ? 'radial-gradient(ellipse at 50% 40%, rgba(74,40,12,0.58) 0%, rgba(28,12,6,0.72) 60%, rgba(12,6,4,0.82) 100%)'
                  : 'radial-gradient(ellipse at 50% 40%, rgba(34,7,9,0.54) 0%, rgba(16,4,5,0.64) 60%, rgba(9,3,4,0.74) 100%)',
            }}
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-20 mix-blend-multiply bg-cover bg-center"
              style={{ backgroundImage: clothBg }}
            />

            {/* Recessed Corner Hairlines */}
            <span className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t border-l border-[#6e2428]/75 group-hover:border-red-500/90 transition-colors" />
            <span className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t border-r border-[#6e2428]/75 group-hover:border-red-500/90 transition-colors" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b border-l border-[#6e2428]/75 group-hover:border-red-500/90 transition-colors" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b border-r border-[#6e2428]/75 group-hover:border-red-500/90 transition-colors" />

            {/* Full-bleed feathered Crimson Hover Halo (never clips against box edges) */}
            {activeUnlocked && (
              <div
                className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{
                  background:
                    activeLineage.id === 'forbidden'
                      ? 'radial-gradient(ellipse 62% 54% at 50% 44%, rgba(245,185,66,0.28) 0%, rgba(185,42,24,0.12) 48%, transparent 78%)'
                      : 'radial-gradient(ellipse 62% 54% at 50% 44%, rgba(185,28,28,0.30) 0%, rgba(127,29,29,0.11) 48%, transparent 78%)',
                }}
              />
            )}

            {/* Index & Sealed Status */}
            <div data-arrive="words" className="relative z-20 w-full flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.2em]">
              <span className="text-stone-400/80">
                Lineage {selectedIdx + 1} / {lineages.length}
              </span>
              {activeCleared ? (
                <span
                  title="Lineage Sealed"
                  className="font-bold text-red-400/95 drop-shadow-[0_0_6px_rgba(239,68,68,0.75)]"
                >
                  ✦ SEALED
                </span>
              ) : !activeUnlocked ? (
                <span className="font-bold text-amber-500/85">LOCKED</span>
              ) : activeLineage.id === 'forbidden' ? (
                <span className="font-bold text-[#fde68a]">◆ MASTERED</span>
              ) : (
                <span className="text-stone-500">UNSEALED</span>
              )}
            </div>

            {/* Sliding Stage: 3-Card Handheld Spread + Title */}
            <div
              key={activeLineage.id}
              className={`relative z-10 flex-1 min-h-0 w-full flex flex-col items-center justify-between ${
                slideDir === 'next'
                  ? 'animate-deck-next'
                  : slideDir === 'prev'
                    ? 'animate-deck-prev'
                    : ''
              }`}
            >
              {/* 3-Card Handheld Spread */}
              <div
                className={`relative z-10 flex-1 min-h-0 flex items-center justify-center w-full transition-all duration-300 ${
                  activeUnlocked ? '' : 'grayscale opacity-35 brightness-75'
                }`}
              >
                {activeLineage.id === 'forbidden' ? (
                  ['I', 'II', 'III'].map((numeral, cIdx) => {
                    const fanTransforms = [
                      'rotate-[-6deg] -translate-x-[148px] group-hover:-translate-x-[158px] group-hover:rotate-[-7.5deg] z-0',
                      'rotate-[0deg] -translate-y-1.5 group-hover:-translate-y-2.5 z-10',
                      'rotate-[6deg] translate-x-[148px] group-hover:translate-x-[158px] group-hover:rotate-[7.5deg] z-20',
                    ];
                    const pickedName = forbiddenPicks[cIdx];
                    const pickedCard = pickedName ? ALL_CARD_LOOKUP[pickedName] : null;
                    return (
                      <div
                        key={`forbidden-vessel-${numeral}`}
                        className={`absolute transition-all duration-300 ease-out drop-shadow-[0_18px_26px_rgba(0,0,0,0.94)] ${fanTransforms[cIdx]}`}
                      >
                        {pickedCard && activeUnlocked ? (
                          <div className="transform scale-[1.34] origin-center">
                            {renderCard(pickedCard, { showCost: true })}
                          </div>
                        ) : (
                          <div className="w-[140px] h-[200px] bg-gradient-to-b from-[#23140b] via-[#130a07] to-[#080404] border-2 border-[#c49a5c]/80 flex flex-col items-center justify-center p-3 text-center shadow-[inset_0_0_24px_rgba(245,185,66,0.16)]">
                            <span className="font-['Cinzel',_serif] text-2xl font-black text-[#f5cf76] mb-2">
                              {numeral}
                            </span>
                            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#d6be96]">
                              {activeUnlocked ? 'Custom Vessel' : 'Forbidden Seal'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  activeLineage.cards.map((cName, cIdx) => {
                    const fanTransforms = [
                      'rotate-[-5deg] -translate-x-[156px] group-hover:-translate-x-[166px] group-hover:rotate-[-6.5deg] z-0',
                      'rotate-[0deg] -translate-y-1.5 group-hover:-translate-y-2.5 z-10',
                      'rotate-[5deg] translate-x-[156px] group-hover:translate-x-[166px] group-hover:rotate-[6.5deg] z-20',
                    ];
                    const flourishTilts = ['-10deg', '0deg', '10deg'];
                    return (
                      <div
                        key={`${activeLineage.id}-${cName}-${cIdx}`}
                        data-arrive="fan"
                        className={`absolute transform scale-[1.34] origin-center transition-all duration-300 ease-out ${
                          activeUnlocked ? 'group-hover:scale-[1.38]' : ''
                        } drop-shadow-[0_18px_26px_rgba(0,0,0,0.94)] ${fanTransforms[cIdx] || ''}`}
                      >
                        {scenery && <CardBack />}
                        <div
                          data-arrive="face"
                          className={arrived && slideDir === null ? undefined : 'animate-card-flourish'}
                          style={
                            {
                              animationDelay: `${cIdx * 70}ms`,
                              '--flourish-tilt': flourishTilts[cIdx] || '0deg',
                            } as React.CSSProperties
                          }
                        >
                          {renderCard(ALL_CARD_LOOKUP[cName] || MAIN_DECK_POOL[0], { showCost: true })}
                        </div>
                      </div>
                    );
                  })
                )}

                {!activeUnlocked && (
                  <div className="relative z-30 px-4 py-2 rounded-[2px] bg-[#0d0506]/92 border border-[#5c2324] shadow-[0_10px_28px_rgba(0,0,0,0.92)] text-center">
                    <div className="font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.24em] text-[#e5cfa8]">
                      Lineage Sealed
                    </div>
                    <div className="mt-1 text-[11.5px] font-mono text-stone-400">
                      {getLockHint(activeLineage.unlockTier)}
                    </div>
                  </div>
                )}
              </div>

              {/* Engraved Crimson Divider */}
              <div data-arrive="divider" className="relative z-10 shrink-0 w-4/5 h-px bg-gradient-to-r from-transparent via-[#6b1417]/80 to-transparent group-hover:via-red-500/85 transition-colors my-1.5" />

              {/* Lineage Title & Diegetic Prompt */}
              <div data-arrive="name" className="relative z-10 shrink-0 flex flex-col items-center text-center w-full">
                <div className="flex items-baseline gap-3">
                  <h2 className={`text-lg sm:text-xl font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] transition-colors drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] ${activeLineage.id === 'forbidden' && activeUnlocked ? 'text-[#fef0c7] group-hover:text-white' : 'text-[#efe5d5] group-hover:text-white'}`}>
                    {activeLineage.name}
                  </h2>
                  <span className={`text-[11.5px] font-mono tracking-[0.22em] uppercase transition-colors ${activeLineage.id === 'forbidden' && activeUnlocked ? 'text-[#f5cf76]' : 'text-red-400/80 group-hover:text-red-300'}`}>
                    {activeLineage.desc}
                  </span>
                </div>
                {LINEAGE_GIFTS[activeLineage.id] && (
                  <div className="mt-1 text-[11.5px] font-mono text-stone-400">
                    <span className="font-bold uppercase tracking-[0.16em] text-[#d4af6a]">{LINEAGE_GIFTS[activeLineage.id].name}</span>
                    {' · '}
                    {LINEAGE_GIFTS[activeLineage.id].text}
                  </div>
                )}
                {activeUnlocked ? (
                  <div className={`mt-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.28em] transition-all duration-200 ${activeLineage.id === 'forbidden' ? 'text-[#f5cf76] group-hover:text-[#fef08a]' : 'text-stone-300 group-hover:text-red-400 group-hover:drop-shadow-[0_0_8px_rgba(239,68,68,0.75)]'}`}>
                    {activeLineage.id === 'forbidden' ? '[ CHOOSE 3 STARTING VESSELS ]' : '[ BEGIN ]'}
                  </div>
                ) : (
                  <div className="mt-1.5 text-[11.5px] font-mono uppercase tracking-[0.22em] text-stone-500">
                    [ SEALED ]
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          aria-label="Next lineage"
          data-arrive="arrow-r"
          onClick={() => {
            triggerSfx('draw');
            setSlideDir('next');
            setSelectedIdx((prev) => (prev + 1) % lineages.length);
          }}
          className="shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-[2px] bg-[#140708]/85 hover:bg-[#240b0d]/95 border border-[#4a1c1d] hover:border-red-500/80 text-[#dfd0bc] hover:text-white flex items-center justify-center text-lg font-bold shadow-[0_8px_20px_rgba(0,0,0,0.85)] cursor-pointer transition-all"
        >
          ›
        </button>
      </div>

      {/* 8-Lineage Bottom Gallery Strip */}
      <div className="relative z-10 shrink-0 grid grid-cols-4 sm:grid-cols-8 gap-1.5 w-full max-w-[1140px] pb-1">
        {lineages.map((d, idx) => {
          const unlocked = isLineageUnlocked(d.unlockTier);
          const cleared = (archive.clearedLineages || []).includes(d.id);
          const isSelected = idx === selectedIdx;
          const isForbidden = d.id === 'forbidden';
          return (
            <button
              key={d.id}
              data-arrive="tile"
              type="button"
              onClick={() => {
                if (idx === selectedIdx) return;
                triggerSfx('draw');
                navigateLineage(idx);
              }}
              className={`relative flex flex-col items-center justify-center px-1.5 py-2 rounded-[2px] border transition-all duration-200 cursor-pointer ${
                isSelected
                  ? isForbidden && unlocked
                    ? 'bg-[#2a1709]/95 border-[#f0c56b] shadow-[0_0_18px_rgba(245,196,81,0.35)] -translate-y-0.5'
                    : 'bg-[#26090b]/92 border-red-500/90 shadow-[0_0_18px_rgba(185,28,28,0.35),inset_0_1px_0_rgba(255,220,180,0.1)] -translate-y-0.5'
                  : unlocked
                    ? isForbidden
                      ? 'bg-[#1b0f07]/85 hover:bg-[#29170b]/92 border-[#8c6428]/85 hover:border-[#f0c56b]'
                      : 'bg-[#120607]/78 hover:bg-[#1d090b]/88 border-[#3d191b]/85 hover:border-[#8f3236]'
                    : 'bg-[#0c0506]/72 hover:bg-[#150809]/82 border-[#291516]/80 opacity-70'
              }`}
            >
              <div className="flex items-center gap-1">
                {!unlocked && (
                  <span className="text-[11px] text-amber-500/80" title={getLockHint(d.unlockTier)}>
                    ⊘
                  </span>
                )}
                <span
                  className={`font-['Cinzel',_serif] text-[11.5px] sm:text-[11.5px] font-bold uppercase tracking-[0.12em] truncate ${
                    isSelected
                      ? 'text-[#fff1d6]'
                      : unlocked
                        ? isForbidden
                          ? 'text-[#f5cf76]'
                          : 'text-[#dfd1bc]'
                        : 'text-stone-500'
                  }`}
                >
                  {d.name}
                </span>
              </div>
              <span
                className={`mt-0.5 text-[10.5px] font-mono uppercase tracking-[0.16em] ${
                  cleared
                    ? 'text-red-400/90'
                    : unlocked
                      ? isForbidden
                        ? 'text-[#e5b84b]'
                        : 'text-stone-400'
                      : 'text-stone-600'
                }`}
              >
                {cleared ? '✦ Sealed' : unlocked ? d.desc : 'Locked'}
              </span>
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          RITUAL VOWS MODAL — COMPENDIUM-GRADE RELIQUARY SHELL (60 FPS SCROLL)
         ========================================================================= */}
      <MenuFade data-vows-modal="true">{showVowsModal && vowsUnlocked && (
        <div
          data-vows-modal="true"
          onClick={() => setShowVowsModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Ritual Vows"
          className="absolute inset-0 z-[140] bg-[#050304] flex items-center justify-center p-4 font-mono select-none"
          style={{
            contain: 'strict',
            backgroundImage: 'radial-gradient(ellipse at 50% 30%, rgba(76,14,16,0.36) 0%, #050304 72%)',
          }}
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="animate-sigil-modal-in w-full max-w-4xl h-[676px] max-h-[94%] flex flex-col"
          >
            {/* Top Engraved Header (Fixed — matches Compendium & Ledger) */}
            <div className="relative z-10 flex items-center justify-between gap-3 px-6 sm:px-8 pt-5 pb-3.5 border-b border-[#543a27]/70 bg-[#110808]/65 shrink-0">
              <div className="text-left min-w-0">
                <div className="text-[11px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.28em] text-[#c79d5a]">
                  ◆ Covenant of Pain ◆
                </div>
                <div className="flex items-baseline gap-3 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-[#f3dfb8]">
                    Ritual Vows
                  </h2>
                  <span className="text-[11.5px] font-mono uppercase tracking-[0.18em] text-[#b89f7e]">
                    {unlockedVowCount}/{RITUAL_VOWS.length} Unsealed · {Math.min(effectiveDeckClears, 6)}/6 Decks Cleared
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {/* Live Oath Stakes Plaque */}
                <div className="hidden sm:flex items-center gap-3 px-3.5 py-1.5 bg-[#0c0606] border border-[#5a3d26]/80">
                  <div className="text-left">
                    <div className="text-[10.5px] uppercase tracking-[0.22em] text-[#8d7a66]">Oath State</div>
                    <div className={`font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.16em] ${threatRank.cls}`}>
                      {threatRank.label} ({activeUnlockedVows.length}/{unlockedVowCount})
                    </div>
                  </div>
                  <div className="h-6 w-px bg-[#3f281c]" />
                  <div className="text-right">
                    <div className="text-[10.5px] uppercase tracking-[0.22em] text-[#8d7a66]">Stakes</div>
                    <div className="font-['Cinzel',_serif] text-xs font-black tracking-[0.12em] text-[#f3d184]">
                      +{totalScoreBonus} PTS
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowVowsModal(false)}
                  aria-label="Close Ritual Vows"
                  className="relative w-8 h-8 flex items-center justify-center border bg-[#140b09] border-[#5a412d]/85 text-[#cbb698] hover:text-[#fff1d6] hover:border-[#c49a5c] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Sub-bar: Guidance & Unlock Progression Strip */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-6 sm:px-8 py-2.5 bg-[#0a0606]/75 border-b border-[#4a3524]/65 shrink-0">
              <p className="text-[11.5px] font-mono text-[#cbb89e]/88">
                Bind curses to your descent to elevate final ledger judgment.
              </p>
              {unlockedVowCount < RITUAL_VOWS.length ? (
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#d4ad6a]">
                  Clear additional Starter Decks to unseal remaining vows
                </span>
              ) : (
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-emerald-300/90">
                  ◆ All Vows Unsealed
                </span>
              )}
            </div>

            {/* GPU-Composited Scrollable Vow Grid */}
            <div
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 sm:px-8 py-5"
              style={{ contain: 'strict', willChange: 'scroll-position' }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {RITUAL_VOWS.map((vow: any, idx: number) => {
                  const isUnlocked = idx < unlockedVowCount;
                  const reqClears = getRequiredClearsForVow(idx);
                  const isActive = isUnlocked && activeUnlockedVows.includes(vow.id);
                  return (
                    <button
                      key={vow.id}
                      type="button"
                      disabled={!isUnlocked}
                      data-vow-id={vow.id}
                      data-vow-unlocked={isUnlocked ? 'true' : 'false'}
                      onClick={() => {
                        if (!isUnlocked) return;
                        toggleRitualVow(vow.id);
                      }}
                      style={{ contain: 'layout style paint' }}
                      className={`group relative flex items-start gap-3.5 p-3.5 border text-left ${
                        !isUnlocked
                          ? 'bg-[#090707] border-[#28201d]/80 opacity-60 cursor-not-allowed'
                          : isActive
                            ? 'bg-[#1c0809] border-[#d4af37]/90 cursor-pointer'
                            : 'bg-[#0e0a09] hover:bg-[#170b0a] border-[#4a3524]/85 hover:border-[#9e7740]/85 cursor-pointer'
                      }`}
                    >
                      {/* Engraved Brass Corner Ticks (matches Compendium tiles) */}
                      {isUnlocked && (
                        <>
                          <span className={`pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l ${isActive ? 'border-[#e5c16b]/85' : 'border-[#9f773d]/45'}`} />
                          <span className={`pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r ${isActive ? 'border-[#e5c16b]/85' : 'border-[#9f773d]/45'}`} />
                          <span className={`pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l ${isActive ? 'border-[#e5c16b]/85' : 'border-[#9f773d]/45'}`} />
                          <span className={`pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r ${isActive ? 'border-[#e5c16b]/85' : 'border-[#9f773d]/45'}`} />
                        </>
                      )}

                      {/* Occult Sigil Medallion (or Sealed Lock Emblem) */}
                      <div
                        className={`relative z-10 shrink-0 w-11 h-11 rounded-full border flex items-center justify-center ${
                          !isUnlocked
                            ? 'bg-[#0b0808] border-[#332722]'
                            : isActive
                              ? 'bg-[#2a0a0c] border-[#e5c16b]/90'
                              : 'bg-[#140c09] border-[#785732]/85 group-hover:border-[#b58a4c]'
                        }`}
                      >
                        {isUnlocked ? (
                          renderVowSigil(vow.id, isActive)
                        ) : (
                          <Lock className="w-4 h-4 text-[#6d5c4e]" />
                        )}
                      </div>

                      {/* Vow Copy & Stakes */}
                      <div className="relative z-10 flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`text-[11px] font-['Cinzel',_serif] font-bold ${isUnlocked ? 'text-[#c79d5a]' : 'text-[#615247]'}`}>
                              {vow.numeral}.
                            </span>
                            <span
                              className={`font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.14em] truncate ${
                                !isUnlocked
                                  ? 'text-[#7c6d60]'
                                  : isActive
                                    ? 'text-[#fff1d0]'
                                    : 'text-[#f0ddc0] group-hover:text-white'
                              }`}
                            >
                              {vow.name}
                            </span>
                          </div>

                          <span
                            className={`shrink-0 px-1.5 py-0.5 border text-[11px] font-mono font-bold uppercase tracking-[0.12em] ${
                              !isUnlocked
                                ? 'bg-[#100c0b] border-[#2e241f] text-[#6d5e52]'
                                : isActive
                                  ? 'bg-[#361d09] border-[#e5c16b] text-[#fde68a]'
                                  : 'bg-[#160e0b] border-[#543c29]/80 text-[#d8b77e]'
                            }`}
                          >
                            +{vow.scoreBonus} PTS
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-2">
                          {isUnlocked ? (
                            <>
                              <span
                                className={`text-[10.5px] font-mono font-bold uppercase tracking-[0.18em] ${
                                  isActive ? 'text-red-400' : 'text-red-400/75'
                                }`}
                              >
                                {vow.shortTag}
                              </span>
                              <span className="text-stone-600">•</span>
                              <span
                                className={`text-[10.5px] font-mono font-bold uppercase tracking-[0.18em] ${
                                  isActive ? 'text-emerald-300' : 'text-[#7e6f60]'
                                }`}
                              >
                                {isActive ? '◆ SWORN' : 'UNSWORN'}
                              </span>
                            </>
                          ) : (
                            <span className="text-[10.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-[#8a755c]">
                              Sealed · Clear {reqClears} {reqClears === 1 ? 'Deck' : 'Decks'}
                            </span>
                          )}
                        </div>

                        <p className={`mt-1.5 text-[11px] leading-relaxed ${isUnlocked ? 'text-[#d6c6ae]/88' : 'text-[#736459]'}`}>
                          {isUnlocked
                            ? vow.desc
                            : `Complete a run with ${reqClears} distinct Starter ${reqClears === 1 ? 'Deck' : 'Decks'} to unseal this vow.`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Fixed Action Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 py-3.5 border-t border-[#543a27]/70 bg-[#0d0707]/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={activeUnlockedVows.length === 0}
                  onClick={() => {
                    RITUAL_VOWS.slice(0, unlockedVowCount).forEach((v: any) => {
                      if (activeUnlockedVows.includes(v.id)) toggleRitualVow(v.id);
                    });
                  }}
                  className="px-3.5 py-1.5 bg-[#160708] hover:bg-[#240b0d] disabled:opacity-35 border border-[#5a2420] hover:border-red-700/85 text-[11.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-red-300/90 cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  Sever All
                </button>
                <button
                  type="button"
                  disabled={activeUnlockedVows.length >= unlockedVowCount}
                  onClick={() => {
                    RITUAL_VOWS.slice(0, unlockedVowCount).forEach((v: any) => {
                      if (!activeUnlockedVows.includes(v.id)) toggleRitualVow(v.id);
                    });
                  }}
                  className="px-3.5 py-1.5 bg-[#1a0d08] hover:bg-[#2a160c] disabled:opacity-35 border border-[#6e4b28] hover:border-[#d4af37] text-[11.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-[#e5cfa8] cursor-pointer disabled:cursor-not-allowed transition-colors"
                >
                  Swear All Unsealed
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerSfx('draw');
                  setShowVowsModal(false);
                }}
                className="px-6 py-1.5 bg-[#240b0d] hover:bg-[#331013] active:translate-y-[1px] border border-[#c49a5c]/90 hover:border-[#f4d78b] font-['Cinzel',_serif] font-bold text-xs uppercase tracking-[0.22em] text-[#f5e3c3] hover:text-white cursor-pointer transition-all"
              >
                Seal Oaths
              </button>
            </div>
          </RitualReliquaryShell>
        </div>
      )}</MenuFade>

      {/* 8th Forbidden Lineage: Custom 3-Card Starter Picker Modal */}
      <MenuFade>{showForbiddenModal && lineagesMastered && (
        <div
          data-forbidden-picker="true"
          onClick={() => setShowForbiddenModal(false)}
          className="fixed inset-0 z-[130] bg-black/84 flex items-center justify-center p-4 font-mono select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Forge Forbidden Lineage"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="animate-sigil-modal-in w-full max-w-4xl h-[650px] max-h-[94%] flex flex-col"
          >
            {/* Header */}
            <div className="relative z-10 flex items-center justify-between px-6 sm:px-8 pt-4 pb-3 border-b border-[#8c6428]/75 bg-[#160b07]/75 shrink-0">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#f5cf76]">
                  ◆ Every Lineage Mastered · 8th Lineage ◆
                </div>
                <h2 className="font-['Cinzel',_serif] text-base sm:text-lg font-black uppercase tracking-[0.2em] text-[#fef0c7]">
                  Forge Your Forbidden Lineage
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowForbiddenModal(false)}
                aria-label="Close Forbidden Picker"
                className="w-8 h-8 flex items-center justify-center bg-[#180c08] border border-[#7c5a2a]/85 text-[#e6cfa8] hover:text-white hover:border-[#f5cf76] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Selected 3 Starting Vessels Bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 py-2.5 bg-[#100706]/85 border-b border-[#543a24]/70 shrink-0">
              <div className="flex items-center gap-2.5">
                {[0, 1, 2].map((slotIdx) => {
                  const pickedName = forbiddenPicks[slotIdx];
                  const pickedCard = pickedName ? ALL_CARD_LOOKUP[pickedName] : null;
                  return (
                    <button
                      key={`forb-slot-${slotIdx}`}
                      type="button"
                      disabled={!pickedCard}
                      onClick={() => {
                        if (!pickedCard) return;
                        triggerSfx('draw');
                        setForbiddenPicks((prev) => prev.filter((_, i) => i !== slotIdx));
                      }}
                      title={pickedCard ? `Remove ${getCardDisplayName(pickedCard.name)}` : `Empty Vessel Slot ${slotIdx + 1}`}
                      className={`px-3 py-1.5 border text-left transition-colors min-w-[120px] ${
                        pickedCard
                          ? 'bg-[#25130a]/95 border-[#e5b84b]/85 hover:border-red-400 text-[#fef0c7] cursor-pointer'
                          : 'bg-[#090606]/85 border-[#3a281d] border-dashed text-[#786555] cursor-default'
                      }`}
                    >
                      <div className="text-[10.5px] uppercase tracking-[0.2em] text-[#c49a5c]">
                        Vessel {slotIdx + 1}
                      </div>
                      <div className="text-[11px] font-['Cinzel',_serif] font-bold truncate">
                        {pickedCard ? getCardDisplayName(pickedCard.name) : '— Select —'}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {forbiddenPicks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerSfx('draw');
                      setForbiddenPicks([]);
                    }}
                    className="px-3 py-1.5 bg-[#160808] hover:bg-[#240c0c] border border-[#5a2420] text-[11.5px] font-mono uppercase tracking-[0.16em] text-red-300 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  disabled={forbiddenPicks.length !== 3}
                  onClick={() => {
                    if (forbiddenPicks.length !== 3) return;
                    setShowForbiddenModal(false);
                    handleSelectLineage('forbidden', forbiddenPicks);
                  }}
                  className="px-5 py-1.5 bg-gradient-to-b from-[#45240b] to-[#261106] hover:from-[#5c300f] hover:to-[#331708] disabled:opacity-35 border border-[#f0c56b] font-['Cinzel',_serif] font-black text-xs uppercase tracking-[0.2em] text-[#fef0c7] cursor-pointer disabled:cursor-not-allowed transition-all"
                >
                  Enter Draft ({forbiddenPicks.length}/3)
                </button>
              </div>
            </div>

            {/* Search & Tribe Filter */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5 px-6 sm:px-8 py-2 bg-[#0b0606]/75 border-b border-[#3f2b1e]/70 shrink-0">
              <div className="text-[11.5px] font-mono text-[#c5b092] uppercase tracking-[0.16em]">
                Pick any 3 starting vessels ({forbiddenPool.length} available)
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={forbiddenTribe}
                  onChange={(e) => setForbiddenTribe(e.target.value)}
                  aria-label="Filter forbidden cards by tribe"
                  className="bg-[#0e0908] border border-[#4a3524]/85 text-[#e6d5bc] text-[11px] px-2.5 py-1 uppercase tracking-wider focus:outline-none focus:border-[#e5b84b] cursor-pointer"
                >
                  <option value="ALL">All Tribes</option>
                  <option value="Canine">Canine</option>
                  <option value="Avian">Avian</option>
                  <option value="Reptile">Reptile</option>
                  <option value="Insect">Insect</option>
                  <option value="Hooved">Hooved</option>
                  <option value="Vermin">Vermin</option>
                  <option value="No Class">No Class</option>
                </select>
                <div className="relative w-44 sm:w-52">
                  <Search className="w-3.5 h-3.5 text-[#9a8670] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={forbiddenSearch}
                    onChange={(e) => setForbiddenSearch(e.target.value)}
                    placeholder="Search vessel or crest..."
                    className="w-full bg-[#0e0908] border border-[#4a3524]/85 pl-8 pr-3 py-1 text-[11px] text-[#f3dfb8] placeholder-[#736252] focus:outline-none focus:border-[#e5b84b]"
                  />
                </div>
              </div>
            </div>

            {/* Card Picker Grid */}
            <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-5 sm:px-7 py-3">
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 justify-items-center pb-2">
                {forbiddenPool.map((card) => {
                  const countSelected = forbiddenPicks.filter((n) => n === card.name).length;
                  const canAdd = forbiddenPicks.length < 3;
                  return (
                    <button
                      key={`forb-pick-${card.name}`}
                      type="button"
                      data-forbidden-card={card.name}
                      onClick={() => {
                        if (!canAdd) return;
                        triggerSfx('draw');
                        setForbiddenPicks((prev) => (prev.length < 3 ? [...prev, card.name] : prev));
                      }}
                      className={`relative flex flex-col items-center p-1.5 border transition-all ${
                        countSelected > 0
                          ? 'bg-[#2b1709]/85 border-[#f0c56b] shadow-[0_0_14px_rgba(245,196,81,0.3)]'
                          : canAdd
                            ? 'bg-[#100a09]/80 border-[#38271d]/80 hover:border-[#c49a5c] cursor-pointer'
                            : 'bg-[#0b0707]/60 border-[#261a14] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      {countSelected > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 z-20 px-1.5 py-0.5 text-[11px] font-mono font-bold bg-[#b45309] border border-[#fde68a] text-white">
                          ×{countSelected}
                        </span>
                      )}
                      <div className="pointer-events-none transform scale-[0.86] origin-center -my-2">
                        {renderCard(card, { showCost: true, isClickable: false, disableHoverScale: true })}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}</MenuFade>
    </div>
  );
}
