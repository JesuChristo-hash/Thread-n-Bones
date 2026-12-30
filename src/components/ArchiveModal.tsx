import React, { useState, useMemo, useEffect } from 'react';
import { X, BookOpen, Award, Search } from 'lucide-react';
import {
  ALL_CARD_LOOKUP,
  SIGIL_DESCRIPTIONS,
  SIGIL_MAPPING,
  TRIBE_ICONS,
  getCardArtUrl,
  getSigilArtUrl,
  type Tribe,
  getCardDisplayName,
  getSigilDisplayName,
  cardMatchesTribe,
  getCardTribeLabel,
} from '../data/gameData';
import { type PersistentArchive } from '../data/archive';
import { ACHIEVEMENTS, getUnlockedAchievementIds, hasMasteredLineages, isAscendedArchive } from '../data/achievements';
import { renderAchievementIcon } from './AchievementToast';
import { RitualReliquaryShell } from './BattleFlankUI';
import { SoundtrackPlayer, type SoundtrackEntry } from './SoundtrackPlayer';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';

interface ArchiveModalProps {
  initialTab: 'COMPENDIUM' | 'LEDGER';
  archive: PersistentArchive;
  onClose: () => void;
  isMainMenu?: boolean;
  /** What the title goes back to when the soundtrack player lets go */
  playTitleMusic: (fadeTime?: number) => void;
  canvasScale?: number;
}

const EXCLUDED_COMPENDIUM_CARDS = new Set([
  'Geist',
  'Ghast',
  'Void',
  'BLOOD MOON',
  'Felled Tree',
  'Boulder',
  'Stone Wall',
  'Gold Nugget',
  'Flaming Skeleton',
  'Reaper',
  'Skeleton Canine',
]);

const LINEAGE_LIST = [
  { id: 'witchcraft', label: 'Taiga' },
  { id: 'infestation', label: 'Colony' },
  { id: 'skeleton', label: 'Scavengers' },
  { id: 'eldritch', label: 'Eldritch' },
  { id: 'paleozoic', label: 'Paleozoic' },
  { id: 'ossuary', label: 'Ossuary' },
  { id: 'randomizer', label: 'Unformed' },
];

export const ArchiveModal: React.FC<ArchiveModalProps> = ({
  initialTab,
  archive,
  onClose, canvasScale = 1, isMainMenu = false, playTitleMusic
}) => {
  const [activeTab, setActiveTab] = useState<'COMPENDIUM' | 'LEDGER'>(initialTab);
  const [subTab, setSubTab] = useState<'CARDS' | 'SIGILS'>('CARDS');
  const [ledgerSubTab, setLedgerSubTab] = useState<'CHRONICLE' | 'ACHIEVEMENTS' | 'SOUNDTRACK'>('CHRONICLE');
  const [tribeFilter, setTribeFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedLedgerSeed, setCopiedLedgerSeed] = useState<boolean>(false);

  const unlockedAchievementIds = useMemo(() => getUnlockedAchievementIds(archive), [archive]);
  const unlockedAchievementSet = useMemo(() => new Set(unlockedAchievementIds), [unlockedAchievementIds]);
  const ascendedComplete = useMemo(() => isAscendedArchive(archive), [archive]);
  const lineagesMastered = useMemo(() => hasMasteredLineages(archive), [archive]);
  const canShowSoundtrack = Boolean(isMainMenu && ascendedComplete);

  useEffect(() => {
    if (!canShowSoundtrack && ledgerSubTab === 'SOUNDTRACK') {
      setLedgerSubTab('CHRONICLE');
    }
  }, [canShowSoundtrack, ledgerSubTab]);

  const soundtrackTracks = useMemo<SoundtrackEntry[]>(() => {
    const rawBase = import.meta.env.BASE_URL || './'; const base = rawBase.endsWith('/') ? rawBase : rawBase + '/';
    return [
      { id: 'title', icon: 'bonelord', title: 'The Flooded Tomb', subtitle: 'Main Menu', src: `${base}assets/audio/tomb_ambient.ogg` },
      { id: 'map', icon: 'map', title: 'Ink & Mire', subtitle: 'The Veiled Approach', src: `${base}assets/audio/map_theme.ogg` },
      { id: 'map_2', icon: 'map', title: 'Rainwater & Marrow', subtitle: 'The Weeping Ossuary', src: `${base}assets/audio/map_theme_2.ogg` },
      { id: 'map_3', icon: 'map', title: 'Pipes & Thunder', subtitle: 'The Storm Wracked Chapel', src: `${base}assets/audio/map_theme_3.ogg` },
      { id: 'map_4', icon: 'map', title: 'Ash & Clockwork', subtitle: 'The End of the World', src: `${base}assets/audio/map_theme_4.ogg` },
      { id: 'duel', icon: 'duel', title: 'Scales of Blood', subtitle: 'Ritual Duel', src: `${base}assets/audio/duel_theme.ogg` },
      { id: 'zealot', icon: 'zealot', title: 'Pyre of the Faithful', subtitle: 'The Zealot', src: `${base}assets/audio/boss_zealot.ogg` },
      { id: 'begotten', icon: 'begotten', title: 'Cradle of Hollows', subtitle: 'The Begotten', src: `${base}assets/audio/boss_begotten.ogg` },
      { id: 'weaver', icon: 'weaver', title: 'Loom of Sinew', subtitle: 'The Weaver', src: `${base}assets/audio/boss_weaver.ogg` },
      { id: 'bonelord', icon: 'bonelord', title: 'Ossuary Sovereign', subtitle: 'The Ossifex', src: `${base}assets/audio/boss_bonelord.ogg` },
      { id: 'bloodmoon', icon: 'bloodmoon', title: 'Blood Moon', subtitle: 'Ascended Finale', src: `${base}assets/audio/boss_bloodmoon.ogg` },
      { id: 'parlor', icon: 'parlor', title: 'Velvet & Bone', subtitle: 'The Parlor', src: `${base}assets/audio/parlor_theme.ogg` },
      { id: 'arena', icon: 'arena', title: 'The Iron Ring', subtitle: 'Sacrificial Pit', src: `${base}assets/audio/arena_theme.ogg` },
      { id: 'arena_bout', icon: 'arena_bout', title: 'Tooth and Nail', subtitle: 'Pit Bout', src: `${base}assets/audio/arena_bout_theme.ogg` },
      { id: 'dungeon', icon: 'dungeon', title: 'Cold Corridor', subtitle: 'Megastructure', src: `${base}assets/audio/dungeon_theme.ogg` },
      { id: 'dungeon_postboss', icon: 'dungeon_postboss', title: 'Aftermath', subtitle: 'Post-Boss Corridor', src: `${base}assets/audio/dungeon_postboss_theme.ogg` },
      { id: 'dungeon_secret', icon: 'dungeon_secret', title: 'Error 803', subtitle: 'Hidden Sector', src: `${base}assets/audio/dungeon_secret_theme.ogg` },
      { id: 'tob', icon: 'tob', title: 'Salt & Kiln', subtitle: 'Caverns of Tob', src: `${base}assets/audio/tob_theme.ogg` },
      { id: 'tob_deep', icon: 'tob_deep', title: 'Beneath the Spindle', subtitle: 'Deep Tob', src: `${base}assets/audio/tob_caverns.ogg` },
      { id: 'tob_oasis', icon: 'tob_oasis', title: 'Cistern at Dusk', subtitle: 'Water Guild Oasis', src: `${base}assets/audio/tob_oasis.ogg` },
      { id: 'tob_kiln', icon: 'tob_kiln', title: 'Kiln Mirage', subtitle: 'Kiln Ruins', src: `${base}assets/audio/tob_kiln.ogg` },
      { id: 'tob_jungle', icon: 'tob_jungle', title: 'Bone Canopy', subtitle: 'Bone Jungle', src: `${base}assets/audio/tob_jungle.ogg` },
      { id: 'tob_spindle', icon: 'tob_spindle', title: 'The Spindle Rite', subtitle: 'Spindle Spire', src: `${base}assets/audio/tob_spindle.ogg` },
      { id: 'tob_abyss', icon: 'tob_abyss', title: 'Golgotha Low', subtitle: 'Golgotha & Deep Strata', src: `${base}assets/audio/tob_abyss.ogg` },
      { id: 'nacht_radio', icon: 'nacht_radio', title: 'Spinning Static', subtitle: 'Nacht Radio', src: `${base}assets/audio/nacht_radio.ogg` },
      { id: 'velvet_tide', icon: 'velvet_tide', title: 'Velvet Tide', subtitle: 'B-Side', src: `${base}assets/audio/velvet_tide.ogg` },
    ];
  }, []);

  const seenCardSet = useMemo(() => new Set(archive.seenCards), [archive.seenCards]);
  const seenSigilSet = useMemo(() => new Set(archive.seenSigils), [archive.seenSigils]);

  const allCards = useMemo(() => {
    const list = Object.values(ALL_CARD_LOOKUP).filter(
      (c) => c && c.name && !EXCLUDED_COMPENDIUM_CARDS.has(c.name)
    );
    if (!list.some((c) => c.name === 'God Dam')) {
      list.push({
        name: 'God Dam',
        class: 'No Class',
        attack: 1,
        health: 4,
        emoji: '🏠',
        sigils: [],
      });
    }
    return list.sort((a, b) => getCardDisplayName(a.name).localeCompare(getCardDisplayName(b.name)));
  }, []);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCards.filter((c) => {
      if (tribeFilter !== 'ALL' && !cardMatchesTribe(c, tribeFilter)) return false;
      if (!q) return true;
      const isDiscovered = seenCardSet.has(c.name);
      if (!isDiscovered) return false;
      return (
        getCardDisplayName(c.name).toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.sigils || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [allCards, tribeFilter, searchQuery, seenCardSet]);

  const allSigils = useMemo(() => {
    return Object.keys(SIGIL_DESCRIPTIONS).sort((a, b) => getSigilDisplayName(a).localeCompare(getSigilDisplayName(b)));
  }, []);

  const filteredSigils = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allSigils;
    return allSigils.filter(
      (s) =>
        getSigilDisplayName(s).toLowerCase().includes(q) || s.toLowerCase().includes(q) ||
        (SIGIL_DESCRIPTIONS[s] || '').toLowerCase().includes(q)
    );
  }, [allSigils, searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const discoveredCardCount = allCards.filter((c) => seenCardSet.has(c.name)).length;
  const discoveredSigilCount = allSigils.filter((s) => seenSigilSet.has(s)).length;

  const isLedger = activeTab === 'LEDGER';
  const ledgerPlaqueCls =
    'relative bg-[#09080c]/82 border border-[#463f4d]/70 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92),0_1px_0_rgba(255,255,255,0.03)]';

  const renderCornerTicks = (colorClass = 'border-[#b08749]/55') => (
    <>
      <span className={`pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l ${colorClass}`} />
      <span className={`pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r ${colorClass}`} />
      <span className={`pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l ${colorClass}`} />
      <span className={`pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r ${colorClass}`} />
    </>
  );

  return (
    <div
      data-archive-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-[140] bg-[#050304] flex items-center justify-center overflow-hidden font-mono select-none"
      style={{
        contain: 'strict',
        backgroundImage: isLedger
          ? 'radial-gradient(ellipse at 50% 30%, rgba(42,36,54,0.34) 0%, #050304 72%)'
          : 'radial-gradient(ellipse at 50% 30%, rgba(72,14,16,0.34) 0%, #050304 72%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isLedger ? 'Ritual Ledger' : 'Compendium'}
    >
      <div
        className="relative shrink-0 flex items-center justify-center p-4"
        style={{
          width: 1280,
          height: 720,
          transform: `scale(${canvasScale})`,
          transformOrigin: 'center center',
        }}
      >
      <RitualReliquaryShell
        variant={isLedger ? 'obsidian' : 'crimson'}
        onClick={(e) => e.stopPropagation()}
        className="animate-sigil-modal-in w-[1080px] h-[660px] flex flex-col"
      >
        {/* Top Engraved Navigation Header */}
        <div
          className={`relative z-10 flex items-center justify-between px-6 sm:px-8 pt-5 pb-3.5 border-b ${
            isLedger ? 'border-[#4a4354]/65 bg-[#0c0a10]/55' : 'border-[#543a27]/70 bg-[#110808]/55'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={() => setActiveTab('COMPENDIUM')}
              className={`relative flex items-center gap-2 px-4 py-2 font-['Cinzel',_serif] text-xs uppercase tracking-[0.18em] border transition-all cursor-pointer ${
                activeTab === 'COMPENDIUM'
                  ? 'bg-[#1a0b0b]/90 border-[#c49a5c]/80 text-[#f3dfb8] font-bold shadow-[inset_0_0_14px_rgba(185,28,28,0.28),0_2px_8px_rgba(0,0,0,0.85)]'
                  : 'bg-[#0b080a]/55 border-[#3b312d]/70 text-[#9c8c7c] hover:text-[#dfd0ba] hover:border-[#6e5640]/80'
              }`}
            >
              <BookOpen className={`w-3.5 h-3.5 ${activeTab === 'COMPENDIUM' ? 'text-[#e2be7d]' : ''}`} />
              <span>Compendium</span>
              {activeTab === 'COMPENDIUM' && (
                <span className="pointer-events-none absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-[7px] h-[7px] rotate-45 bg-[#991b1b] border border-[#e2be7d]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('LEDGER')}
              className={`relative flex items-center gap-2 px-4 py-2 font-['Cinzel',_serif] text-xs uppercase tracking-[0.18em] border transition-all cursor-pointer ${
                activeTab === 'LEDGER'
                  ? 'bg-[#17141f]/90 border-[#b2a8be]/75 text-[#f0eaf7] font-bold shadow-[inset_0_0_14px_rgba(130,118,156,0.26),0_2px_8px_rgba(0,0,0,0.85)]'
                  : 'bg-[#0b080a]/55 border-[#3b312d]/70 text-[#9c8c7c] hover:text-[#dfd0ba] hover:border-[#6e5640]/80'
              }`}
            >
              <Award className={`w-3.5 h-3.5 ${activeTab === 'LEDGER' ? 'text-[#d4cde0]' : ''}`} />
              <span>Ritual Ledger</span>
              {activeTab === 'LEDGER' && (
                <span className="pointer-events-none absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-[7px] h-[7px] rotate-45 bg-[#4c4459] border border-[#d4cde0]" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`relative w-8 h-8 flex items-center justify-center border transition-all cursor-pointer ${
              isLedger
                ? 'bg-[#121017] border-[#4e4659]/80 text-[#b7adc4] hover:text-white hover:border-[#b2a8be]'
                : 'bg-[#140b09] border-[#5a412d]/85 text-[#cbb698] hover:text-[#fff1d6] hover:border-[#c49a5c]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* COMPENDIUM TAB */}
        {activeTab === 'COMPENDIUM' && (
          <div className="relative z-10 flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* Sub-navigation & Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 py-3 bg-[#0a0606]/65 border-b border-[#4a3524]/65">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('CARDS')}
                  className={`px-3 py-1.5 font-['Cinzel',_serif] text-[11.5px] uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                    subTab === 'CARDS'
                      ? 'border-[#b91c1c]/85 bg-[#29090b]/85 text-[#fce2d9] font-bold shadow-[inset_0_0_10px_rgba(185,28,28,0.3)]'
                      : 'border-[#3d2d22]/80 bg-[#100a08]/70 text-[#a89682] hover:text-[#e6d5bc] hover:border-[#6e523a]'
                  }`}
                >
                  Beasts ({discoveredCardCount}/{allCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('SIGILS')}
                  className={`px-3 py-1.5 font-['Cinzel',_serif] text-[11.5px] uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                    subTab === 'SIGILS'
                      ? 'border-[#b91c1c]/85 bg-[#29090b]/85 text-[#fce2d9] font-bold shadow-[inset_0_0_10px_rgba(185,28,28,0.3)]'
                      : 'border-[#3d2d22]/80 bg-[#100a08]/70 text-[#a89682] hover:text-[#e6d5bc] hover:border-[#6e523a]'
                  }`}
                >
                  Crests ({discoveredSigilCount}/{allSigils.length})
                </button>
              </div>

              <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
                {subTab === 'CARDS' && (
                  <select
                    value={tribeFilter}
                    onChange={(e) => setTribeFilter(e.target.value)}
                    className="bg-[#0e0908] border border-[#4a3524]/85 text-[#e6d5bc] text-[11px] px-2.5 py-1.5 uppercase tracking-wider focus:outline-none focus:border-[#c49a5c] cursor-pointer"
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
                )}

                <div className="relative flex-1 sm:w-48">
                  <Search className="w-3.5 h-3.5 text-[#9c8266] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter..."
                    className="w-full bg-[#0e0908] border border-[#4a3524]/85 text-[#ece0cc] placeholder-[#7c6956] text-[11px] pl-8 pr-2.5 py-1.5 focus:outline-none focus:border-[#c49a5c]"
                  />
                </div>
              </div>
            </div>

            {/* Scrollable Compendium Body — GPU-composited scroll layer with content-visibility culling */}
            <div
              className="flex-1 overflow-y-auto overscroll-contain px-6 sm:px-8 py-5"
              style={{ contain: 'strict', willChange: 'scroll-position' }}
            >
              {subTab === 'CARDS' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                  {filteredCards.map((card) => {
                    const discovered = seenCardSet.has(card.name);
                    return (
                      <div
                        key={card.name}
                        style={{ contain: 'layout style paint' }}
                        className={`relative border p-3 flex flex-col justify-between ${
                          discovered
                            ? 'bg-[#0e0a09] border-[#4a3524]/85'
                            : 'bg-[#090707] border-[#28201d]/80 opacity-65'
                        }`}
                      >
                        {discovered && renderCornerTicks('border-[#9f773d]/45')}

                        <div>
                          <div className="flex items-start justify-between gap-1 mb-2">
                            <span
                              className={`font-['Cinzel',_serif] text-[11.5px] font-bold tracking-wider truncate ${
                                discovered ? 'text-[#f3dfb8]' : 'text-[#63564c]'
                              }`}
                            >
                              {discovered ? getCardDisplayName(card.name) : '???'}
                            </span>
                            {discovered && (
                              <span className="inline-flex items-center gap-1 text-[11.5px] text-[#e2be7d] shrink-0 font-bold">
                                {card.boneCost ? (
                                  <>
                                    <span>{card.boneCost}</span>
                                    <svg viewBox="0 0 24 14" className="w-[14px] h-[9px] -rotate-[10deg]" aria-hidden="true">
                                      <path
                                        d="M5.2 4.3 C3.4 2.1, 0.9 3.2, 1.5 5.4 C2.0 6.6, 3.1 6.9, 3.1 7.0 C3.1 7.1, 2.0 7.4, 1.5 8.6 C0.9 10.8, 3.4 11.9, 5.2 9.7 C6.1 8.8, 6.8 8.6, 8.2 8.6 L15.8 8.6 C17.2 8.6, 17.9 8.8, 18.8 9.7 C20.6 11.9, 23.1 10.8, 22.5 8.6 C22.0 7.4, 20.9 7.1, 20.9 7.0 C20.9 6.9, 22.0 6.6, 22.5 5.4 C23.1 3.2, 20.6 2.1, 18.8 4.3 C17.9 5.2, 17.2 5.4, 15.8 5.4 L8.2 5.4 C6.8 5.4, 6.1 5.2, 5.2 4.3 Z"
                                        fill="#efe3c9"
                                        stroke="#1c1510"
                                        strokeWidth="1.5"
                                      />
                                    </svg>
                                  </>
                                ) : card.cost ? (
                                  <>
                                    <span>{card.cost}</span>
                                    <svg viewBox="0 0 14 19" className="w-[9px] h-[12px]" aria-hidden="true">
                                      <path
                                        d="M7 1.2 C7 1.2, 12.6 8.3, 12.6 12.2 C12.6 15.5, 10.1 17.8, 7 17.8 C3.9 17.8, 1.4 15.5, 1.4 12.2 C1.4 8.3, 7 1.2, 7 1.2 Z"
                                        fill="#b91c1c"
                                        stroke="#1c0506"
                                        strokeWidth="1.4"
                                      />
                                      <path
                                        d="M5.4 7.4 C4.3 9.2, 3.7 10.9, 4.0 12.5"
                                        fill="none"
                                        stroke="#fecaca"
                                        strokeWidth="1.2"
                                        strokeLinecap="round"
                                      />
                                    </svg>
                                  </>
                                ) : (
                                  'FREE'
                                )}
                              </span>
                            )}
                          </div>

                          <div
                            className="relative h-16 flex items-center justify-center bg-[#070404] border border-[#32231a]/85 mb-2.5 overflow-hidden"
                            style={
                              discovered
                                ? {
                                    backgroundImage:
                                      'radial-gradient(circle at 50% 50%, rgba(165,28,28,0.16) 0%, transparent 72%)',
                                  }
                                : undefined
                            }
                          >
                            {discovered ? (
                              <img
                                src={getCardArtUrl(card)}
                                alt={getCardDisplayName(card.name)}
                                loading="lazy"
                                decoding="async"
                                className="relative h-14 w-14 object-contain"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                                }}
                              />
                            ) : (
                              <span className="font-['Cinzel',_serif] text-[#4a3f38] text-lg font-bold">?</span>
                            )}
                          </div>
                        </div>

                        {discovered ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11.5px] border-t border-[#3b291e]/80 pt-1.5">
                              <span className="text-[#f0c878] font-bold">ATK {card.attack}</span>
                              <span className="text-[#a89682] text-[11px] truncate px-1">
                                {TRIBE_ICONS[card.class as Tribe] || ''} {getCardTribeLabel(card)}
                              </span>
                              <span className="text-[#f28b82] font-bold">HP {card.health}</span>
                            </div>
                            {card.sigils && card.sigils.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {card.sigils.map((s) => (
                                  <span
                                    key={s}
                                    title={SIGIL_DESCRIPTIONS[s] || s}
                                    className="text-[11px] px-1.5 py-0.5 bg-[#160e0b] border border-[#543c29]/80 text-[#e6d5bc] truncate"
                                  >
                                    {getSigilDisplayName(s)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-[11px] font-['Cinzel',_serif] text-[#63564c] uppercase tracking-[0.2em] text-center pt-1">
                            Unseen Specimen
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredSigils.map((sigil) => {
                    const discovered = seenSigilSet.has(sigil);
                    return (
                      <div
                        key={sigil}
                        style={{ contain: 'layout style paint' }}
                        className={`relative border p-3.5 flex items-start gap-3.5 ${
                          discovered
                            ? 'bg-[#0e0a09] border-[#4a3524]/85'
                            : 'bg-[#090707] border-[#28201d]/80 opacity-75'
                        }`}
                      >
                        {discovered && renderCornerTicks('border-[#9f773d]/45')}

                        {/* Sculpted Circular Brass Sigil Medallion (True Un-Inverted Pixel Art) */}
                        <div className="w-11 h-11 shrink-0 rounded-full bg-[#150d0a] border border-[#8f6a38]/85 flex items-center justify-center overflow-hidden">
                          <img
                            src={getSigilArtUrl(sigil)}
                            alt={getSigilDisplayName(sigil)}
                            loading="lazy"
                            decoding="async"
                            className={`w-9 h-9 object-contain [image-rendering:pixelated] ${
                              discovered ? '' : 'opacity-45 grayscale brightness-75'
                            }`}
                            onError={(e) => {
                              const img = e.currentTarget;
                              img.style.display = 'none';
                              const fb = img.nextElementSibling as HTMLElement | null;
                              if (fb) fb.style.display = 'inline';
                            }}
                          />
                          <span className="hidden text-base text-[#e5c185]">
                            {SIGIL_MAPPING[sigil] || '✦'}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-['Cinzel',_serif] text-xs font-bold text-[#f3dfb8] uppercase tracking-[0.14em]">
                              {getSigilDisplayName(sigil)}
                            </span>
                            <span
                              className={`text-[10.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] ${
                                discovered ? 'text-[#d9b46e]' : 'text-[#6c5f55]'
                              }`}
                            >
                              {discovered ? '◆ Witnessed' : 'Unwitnessed'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#d6c6ae]/88 leading-relaxed">
                            {SIGIL_DESCRIPTIONS[sigil]}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* LEDGER (LIFETIME RUN STATS) TAB */}
        {activeTab === 'LEDGER' && (() => {
          const baseUrl = import.meta.env.BASE_URL || './';
          const rawRank = (archive.highestRank || '').trim();
          const baseLetter = rawRank.charAt(0).toUpperCase();
          const suffix = rawRank.slice(1);
          const hasRankGlyph = ['S', 'A', 'B', 'C', 'D', 'F'].includes(baseLetter);
          const gradePalettes: Record<string, { gradient: string; glow: string }> = {
            S: {
              gradient: 'from-[#fff6c4] via-[#e5b84b] to-[#9a6719]',
              glow: 'drop-shadow(0 0 10px rgba(245,196,81,0.58)) drop-shadow(0 3px 6px rgba(0,0,0,0.95))',
            },
            A: {
              gradient: 'from-[#b7f7d8] via-[#34d399] to-[#0f6b4a]',
              glow: 'drop-shadow(0 0 9px rgba(52,211,153,0.48)) drop-shadow(0 3px 6px rgba(0,0,0,0.95))',
            },
            B: {
              gradient: 'from-[#c7e4ff] via-[#60a5fa] to-[#1e40af]',
              glow: 'drop-shadow(0 0 9px rgba(96,165,250,0.48)) drop-shadow(0 3px 6px rgba(0,0,0,0.95))',
            },
            C: {
              gradient: 'from-[#f3e3c3] via-[#c9a36a] to-[#735329]',
              glow: 'drop-shadow(0 0 8px rgba(201,163,106,0.42)) drop-shadow(0 3px 6px rgba(0,0,0,0.95))',
            },
            D: {
              gradient: 'from-[#fed7aa] via-[#ea7b2d] to-[#7c2d12]',
              glow: 'drop-shadow(0 0 8px rgba(234,123,45,0.45)) drop-shadow(0 3px 6px rgba(0,0,0,0.95))',
            },
            F: {
              gradient: 'from-[#fca5a5] via-[#dc2626] to-[#6b1111]',
              glow: 'drop-shadow(0 0 10px rgba(220,38,38,0.6)) drop-shadow(0 3px 6px rgba(0,0,0,0.95))',
            },
          };
          const rankPalette = gradePalettes[baseLetter] || gradePalettes.F;
          const renderLedgerRankGlyph = (src: string, alt: string, heightClass: string, extraClass = '') => (
            <span className={`relative inline-block ${extraClass}`}>
              <img src={src} alt={alt} className={`${heightClass} w-auto object-contain opacity-0`} draggable={false} />
              <span
                aria-hidden="true"
                className={`absolute inset-0 bg-gradient-to-b ${rankPalette.gradient}`}
                style={{
                  WebkitMaskImage: `url("${src}")`,
                  maskImage: `url("${src}")`,
                  WebkitMaskSize: 'contain',
                  maskSize: 'contain',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  WebkitMaskPosition: 'center',
                  maskPosition: 'center',
                }}
              />
            </span>
          );

          const achCount = unlockedAchievementIds.length;
          const achTotal = ACHIEVEMENTS.length;
          const achPct = Math.round((achCount / Math.max(1, achTotal)) * 100);
          const displayLineages = lineagesMastered
            ? [...LINEAGE_LIST, { id: 'forbidden', label: 'Forbidden' }]
            : LINEAGE_LIST;

          return (
          <div className="relative z-10 flex flex-col flex-1 min-h-0 overflow-hidden">
            {/* Ledger Sub-Navigation: Chronicle | Achievements */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 py-2.5 bg-[#0b0910]/70 border-b border-[#433c4d]/65 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLedgerSubTab('CHRONICLE')}
                  className={`px-3 py-1.5 font-['Cinzel',_serif] text-[11.5px] uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                    ledgerSubTab === 'CHRONICLE'
                      ? 'border-[#b2a8be]/80 bg-[#1f1a29]/90 text-[#f3edf9] font-bold shadow-[inset_0_0_10px_rgba(148,136,178,0.28)]'
                      : 'border-[#352f3f]/80 bg-[#0d0b12]/70 text-[#9c92a8] hover:text-[#e5dcf0] hover:border-[#695f7a]'
                  }`}
                >
                  Chronicle
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerSubTab('ACHIEVEMENTS')}
                  className={`px-3 py-1.5 font-['Cinzel',_serif] text-[11.5px] uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                    ledgerSubTab === 'ACHIEVEMENTS'
                      ? ascendedComplete
                        ? 'border-[#f0c56b]/90 bg-[#2b1a09]/90 text-[#fef0c7] font-bold shadow-[inset_0_0_12px_rgba(245,196,81,0.34)]'
                        : 'border-[#b2a8be]/80 bg-[#1f1a29]/90 text-[#f3edf9] font-bold shadow-[inset_0_0_10px_rgba(148,136,178,0.28)]'
                      : 'border-[#352f3f]/80 bg-[#0d0b12]/70 text-[#9c92a8] hover:text-[#e5dcf0] hover:border-[#695f7a]'
                  }`}
                >
                  Achievements ({achCount}/{achTotal})
                </button>
                {canShowSoundtrack && (
                  <button
                    type="button"
                    onClick={() => setLedgerSubTab('SOUNDTRACK')}
                    className={`px-3 py-1.5 font-['Cinzel',_serif] text-[11.5px] uppercase tracking-[0.18em] border transition-colors cursor-pointer ${
                      ledgerSubTab === 'SOUNDTRACK'
                        ? 'border-[#f0c56b]/90 bg-[#2b1a09]/90 text-[#fef0c7] font-bold shadow-[inset_0_0_12px_rgba(245,196,81,0.34)]'
                        : 'border-[#352f3f]/80 bg-[#0d0b12]/70 text-[#9c92a8] hover:text-[#e5dcf0] hover:border-[#695f7a]'
                    }`}
                  >
                    Soundtrack
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11.5px] font-mono uppercase tracking-[0.18em]">
                {ascendedComplete ? (
                  <span className="text-[#f5cf76] font-bold">◆ 100% Ascended ◆</span>
                ) : (
                  <span className="text-[#9e94ad]">{achPct}% Unsealed</span>
                )}
              </div>
            </div>

            {ledgerSubTab === 'SOUNDTRACK' && canShowSoundtrack ? (
            <div className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-8 py-4">
              <div className="max-w-2xl mx-auto">
                <div className="text-center mb-4">
                  <div className="font-['Cinzel',_serif] text-xs uppercase tracking-[0.24em] text-[#f0c56b]">
                    Ascended Reliquary — Soundtrack
                  </div>
                </div>
                <SoundtrackPlayer
                  tracks={soundtrackTracks}
                  initialVolume={Math.max(0.35, ChiptuneAudio.musicVolume)}
                  onTakeoverBgm={() => {
                    ChiptuneAudio.stopAll?.(0.15);
                    ChiptuneAudio.stop(0.15);
                  }}
                  onRestoreBgm={() => playTitleMusic(0.8)}
                />
              </div>
            </div>
            ) : ledgerSubTab === 'CHRONICLE' ? (
            <div className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-8 py-3 flex flex-col justify-center">
            <div className="text-center mb-2.5">
              <div className="flex items-center justify-center gap-3 mb-0.5">
                <div className="h-px w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#9e94ad]/60" />
                <span className="text-[11px] font-['Cinzel',_serif] font-bold text-[#bdb3c9]/90 uppercase tracking-[0.28em]">
                  ◆ A Monument to All Your Sins ◆
                </span>
                <div className="h-px w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#9e94ad]/60" />
              </div>
              <h3
                className="text-lg sm:text-xl font-['Cinzel',_serif] font-bold uppercase tracking-[0.22em] text-[#f2ebf8]"
                style={{ textShadow: '0 2px 8px rgba(0,0,0,0.98)' }}
              >
                Chronicle of Threads &amp; Bone
              </h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-w-2xl w-full mx-auto">
              {/* Peak Ritual Record: Highest Rank Glyph, Score & Seed */}
              <div className={`col-span-2 sm:col-span-3 ${ledgerPlaqueCls} px-4 py-2 flex items-center justify-around text-center`}>
                {renderCornerTicks('border-[#a69cb5]/45')}
                <div className="flex flex-col items-center">
                  <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.2em] mb-0.5">
                    Highest Rank
                  </div>
                  <div className="h-7 flex items-center justify-center">
                    {hasRankGlyph ? (
                      <div
                        className="flex items-start justify-center gap-0.5 select-none"
                        style={{ filter: rankPalette.glow }}
                        aria-label={`Highest Rank ${rawRank}`}
                      >
                        {renderLedgerRankGlyph(`${baseUrl}assets/text/${baseLetter}.png`, baseLetter, 'h-7')}
                        {suffix === '+' &&
                          renderLedgerRankGlyph(`${baseUrl}assets/text/plus.png`, '+', 'h-4', '-ml-0.5 mt-0.5')}
                        {suffix === '++' &&
                          renderLedgerRankGlyph(`${baseUrl}assets/text/plus-plus.png`, '++', 'h-4', '-ml-0.5 mt-0.5')}
                      </div>
                    ) : (
                      <div className={`text-xl font-['Cinzel',_serif] font-black leading-none ${archive.highestRankColor || 'text-stone-400'}`}>
                        {archive.highestRank || '—'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="h-8 w-px bg-gradient-to-b from-transparent via-[#585063] to-transparent" />
                <div>
                  <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.2em] mb-0.5">
                    Highest Score
                  </div>
                  <div className="h-7 flex items-center justify-center text-xl font-bold text-[#f3dfb8]">
                    {archive.highestScore || 0}
                  </div>
                </div>
                <div className="h-8 w-px bg-gradient-to-b from-transparent via-[#585063] to-transparent" />
                <div>
                  <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.2em] mb-0.5">
                    Record Seed
                  </div>
                  <div className="h-7 flex items-center justify-center">
                    {archive.highestScoreSeed ? (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(archive.highestScoreSeed);
                          setCopiedLedgerSeed(true);
                          setTimeout(() => setCopiedLedgerSeed(false), 1600);
                        }}
                        title="Copy record seed"
                        className="text-xs font-mono font-bold tracking-widest text-[#e6d5bc] hover:text-white border border-[#524a5e] hover:border-[#b2a8be] bg-[#14111b] px-2.5 py-0.5 transition-colors cursor-pointer"
                      >
                        {copiedLedgerSeed ? 'COPIED ✓' : archive.highestScoreSeed}
                      </button>
                    ) : (
                      <div className="text-sm font-mono text-[#6a6275]">—</div>
                    )}
                  </div>
                </div>
              </div>

              <div className={`${ledgerPlaqueCls} px-3 py-2 text-center`}>
                {renderCornerTicks('border-[#7c738a]/35')}
                <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.16em] mb-0.5">
                  Rituals Concluded
                </div>
                <div className="text-xl font-bold text-[#f3dfb8]">
                  {archive.runsWon}{' '}
                  <span className="text-xs text-[#7c7388] font-normal">
                    / {archive.runsStarted}
                  </span>
                </div>
              </div>

              <div className={`${ledgerPlaqueCls} px-3 py-2 text-center`}>
                {renderCornerTicks('border-[#8f2e2e]/45')}
                <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.16em] mb-0.5">
                  Peak Blood / Turn
                </div>
                <div className="text-xl font-bold text-[#f27b73]">
                  {archive.highestOverkill} <span className="text-xs font-normal text-[#d98c84]">oz</span>
                </div>
              </div>

              <div className={`${ledgerPlaqueCls} px-3 py-2 text-center`}>
                {renderCornerTicks('border-[#7c738a]/35')}
                <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.16em] mb-0.5">
                  Horrors Slain
                </div>
                <div className="text-xl font-bold text-[#d5c3ee]">
                  {archive.totalBossesDefeated}
                </div>
              </div>

              <div className={`${ledgerPlaqueCls} px-3 py-2 text-center`}>
                {renderCornerTicks('border-[#8f2e2e]/45')}
                <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.16em] mb-0.5">
                  Allies Sacrificed
                </div>
                <div className="text-xl font-bold text-[#efa099]">
                  {archive.totalSacrifices}
                </div>
              </div>

              <div className={`${ledgerPlaqueCls} px-3 py-2 text-center`}>
                {renderCornerTicks('border-[#7c738a]/35')}
                <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.16em] mb-0.5">
                  Creatures Felled
                </div>
                <div className="text-xl font-bold text-[#f0eae0]">
                  {archive.totalEnemyKills}
                </div>
              </div>

              <div className={`${ledgerPlaqueCls} px-3 py-2 text-center`}>
                {renderCornerTicks('border-[#7c738a]/35')}
                <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.16em] mb-0.5">
                  Stages Traversed
                </div>
                <div className="text-xl font-bold text-[#dfd0b8]">
                  {archive.totalStagesCleared}
                </div>
              </div>

              <div className={`col-span-2 sm:col-span-3 ${ledgerPlaqueCls} px-4 py-2 flex items-center justify-around text-center`}>
                {renderCornerTicks('border-[#7c738a]/35')}
                <div>
                  <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.18em] mb-0.5">
                    Blood Extracted
                  </div>
                  <div className="text-lg font-bold text-[#f3dfb8]">
                    {archive.totalScaleDealt}
                  </div>
                </div>
                <div className="h-7 w-px bg-gradient-to-b from-transparent via-[#585063] to-transparent" />
                <div>
                  <div className="text-[11px] font-['Cinzel',_serif] text-[#a69db0] uppercase tracking-[0.18em] mb-0.5">
                    Blood Lost
                  </div>
                  <div className="text-lg font-bold text-[#f27b73]">
                    {archive.totalScaleTaken}
                  </div>
                </div>
              </div>

              {/* Lineages Proven Trophy Shelf */}
              <div className={`col-span-2 sm:col-span-3 ${ledgerPlaqueCls} px-4 py-2`}>
                {renderCornerTicks('border-[#a69cb5]/45')}
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-['Cinzel',_serif] font-bold text-[#cfc3d9] uppercase tracking-[0.22em]">
                    ◆ Lineages Proven
                  </span>
                  <span className="text-[11.5px] font-bold text-[#e2be7d]">
                    {LINEAGE_LIST.filter((l) => archive.clearedLineages.includes(l.id)).length}
                    /{LINEAGE_LIST.length}
                  </span>
                </div>
                <div className={`grid grid-cols-4 ${lineagesMastered ? 'sm:grid-cols-8' : 'sm:grid-cols-7'} gap-1.5`}>
                  {displayLineages.map((lin) => {
                    const proven = archive.clearedLineages.includes(lin.id);
                    const isForbidden = lin.id === 'forbidden';
                    return (
                      <div
                        key={lin.id}
                        className={`px-1 py-1.5 border text-center transition-colors ${
                          proven
                            ? isForbidden
                              ? 'bg-[#251708]/90 border-[#e5b84b]/85 text-[#fef0c7] shadow-[inset_0_1px_0_rgba(254,240,138,0.22)]'
                              : 'bg-[#131d19]/90 border-[#4d8c73]/80 text-[#d8f3e5] shadow-[inset_0_1px_0_rgba(110,231,183,0.18)]'
                            : isForbidden
                              ? 'bg-[#160d07]/90 border-[#7a5422]/70 text-[#d8b46e]'
                              : 'bg-[#07060a]/90 border-[#2b2633]/80 text-[#605969]'
                        }`}
                      >
                        <div className="text-[11px] font-['Cinzel',_serif] font-bold tracking-wide truncate">
                          {lin.label}
                        </div>
                        <div
                          className={`text-[10px] uppercase tracking-[0.14em] mt-0.5 ${
                            proven
                              ? isForbidden
                                ? 'text-[#fde68a]'
                                : 'text-[#7fd9b3]'
                              : isForbidden
                                ? 'text-[#c49a5c]'
                                : 'text-[#554e5e]'
                          }`}
                        >
                          {proven ? 'Ascended' : isForbidden ? 'Unsealed' : 'Unproven'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            </div>
            ) : (
            <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 py-4">
              {/* Completion Progress & 100% Secret Seal Banner */}
              <div
                className={`relative max-w-3xl mx-auto mb-4 px-4 py-3 border ${
                  ascendedComplete
                    ? 'bg-gradient-to-b from-[#241509]/92 to-[#120904]/92 border-[#e5b84b]/85 shadow-[0_8px_24px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,232,163,0.22)]'
                    : 'bg-[#0b0910]/90 border-[#443d50]/75 shadow-[inset_0_2px_10px_rgba(0,0,0,0.88)]'
                }`}
              >
                {renderCornerTicks(ascendedComplete ? 'border-[#fde68a]/75' : 'border-[#a69cb5]/45')}
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <div
                      className={`font-['Cinzel',_serif] text-xs sm:text-sm font-bold uppercase tracking-[0.18em] ${
                        ascendedComplete ? 'text-[#fef0c7]' : 'text-[#ebe3f5]'
                      }`}
                    >
                      {ascendedComplete ? '◆ 100% Ascended · Master of the Loom ◆' : 'Seals of Devotion'}
                    </div>
                    <div className={`text-[11.5px] font-mono mt-0.5 ${ascendedComplete ? 'text-[#e9c881]' : 'text-[#9e94ad]'}`}>
                      {ascendedComplete
                        ? 'The Ascended Altar shines on the Title Screen, and the Soundtrack is unsealed.'
                        : `Unseal all ${achTotal} achievements to ascend the Title Altar and unlock the Soundtrack.`}
                    </div>
                  </div>
                  <div className={`font-mono text-sm font-bold ${ascendedComplete ? 'text-[#fde68a]' : 'text-[#e2be7d]'}`}>
                    {achCount} / {achTotal}
                  </div>
                </div>
                <div className="w-full h-1.5 bg-[#060508] border border-[#3a3346]/80 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      ascendedComplete
                        ? 'bg-gradient-to-r from-[#b45309] via-[#f59e0b] to-[#fef08a]'
                        : 'bg-gradient-to-r from-[#7f1d1d] via-[#b91c1c] to-[#e2be7d]'
                    }`}
                    style={{ width: `${achPct}%` }}
                  />
                </div>
              </div>

              {/* Achievement Plaque Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-3xl mx-auto pb-2">
                {ACHIEVEMENTS.map((ach) => {
                  const unlocked = unlockedAchievementSet.has(ach.id);
                  const prog = !unlocked && ach.progress ? ach.progress(archive) : null;
                  return (
                    <div
                      key={ach.id}
                      data-achievement-card={ach.id}
                      data-achievement-unlocked={unlocked ? 'true' : 'false'}
                      className={`relative px-3.5 py-2.5 border flex items-start gap-3 transition-colors ${
                        unlocked
                          ? 'bg-[#171117]/92 border-[#c49a5c]/75 shadow-[inset_0_1px_0_rgba(244,215,155,0.16),0_4px_14px_rgba(0,0,0,0.75)]'
                          : 'bg-[#09080c]/88 border-[#2b2633]/85 opacity-80'
                      }`}
                    >
                      {renderCornerTicks(unlocked ? 'border-[#d4af6a]/55' : 'border-[#4a4357]/35')}
                      <div
                        className={`shrink-0 w-9 h-9 mt-0.5 flex items-center justify-center border ${
                          unlocked
                            ? 'bg-gradient-to-br from-[#3d1014] to-[#1a0709] border-[#d4af6a]/85 text-[#f6dfb0]'
                            : 'bg-[#0e0c12] border-[#2e2838] text-[#5e566b]'
                        }`}
                      >
                        {renderAchievementIcon(ach.icon, 'w-4 h-4')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.1em] truncate ${
                              unlocked ? 'text-[#f7ebd4]' : 'text-[#9e94ad]'
                            }`}
                          >
                            {ach.title}
                          </div>
                          {unlocked ? (
                            <span className="shrink-0 text-[10.5px] font-mono font-bold uppercase tracking-[0.18em] px-1.5 py-0.5 bg-[#2a190c] border border-[#c49a5c]/65 text-[#f3cf80]">
                              Unsealed
                            </span>
                          ) : prog ? (
                            <span className="shrink-0 text-[11px] font-mono text-[#8e849e]">
                              {prog.current}/{prog.target}
                            </span>
                          ) : (
                            <span className="shrink-0 text-[10.5px] font-mono uppercase tracking-[0.16em] text-[#5e566b]">
                              Sealed
                            </span>
                          )}
                        </div>
                        <div className={`text-[11.5px] font-mono leading-snug mt-1 ${unlocked ? 'text-[#cbbca6]' : 'text-[#736b80]'}`}>
                          {ach.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            )}
          </div>
          );
        })()}
      </RitualReliquaryShell>
      </div>
    </div>
  );
};

