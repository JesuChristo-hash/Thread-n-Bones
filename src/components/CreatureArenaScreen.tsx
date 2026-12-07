import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  getBackgroundUrl,
  MAIN_DECK_POOL,
  BOSS_EXCLUSIVE_CARDS,
  TRIBE_ICONS,
  getCardArtUrl,
  getCardDisplayName,
} from '../data/gameData';
import type { CardDef, Tribe } from '../data/gameData';
import { isRightFacingCard } from '../engine/gameRules';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { RitualReliquaryShell, RitualBrassSlider } from './BattleFlankUI';
import {
  ALL_ARENA_TRIBES,
  WHEEL_ORDER,
  TRIBE_BADGE_STYLE,
  GEN4_TYPE_CHART,
  resolveArenaTribe,
  getTribeBadge,
  getGen4Effectiveness,
  getWeaknessesOf,
  getImmunitiesOf,
  buildBlueprintForCard,
  computeGen4Level50Stats,
  computePlayerIvForTrades,
  computeEnemyIvForRound,
  isLegendaryCreature,
  createCombatant,
  restoreCombatant,
  upgradeCombatantIv,
  generateEnemySquadForRound,
  buildScoutingOmen,
  GEN4_ABILITIES,
  GEN4_ITEMS,
  loadFactoryRecords,
  recordFactoryRun,
  clearFactoryRecords,
} from '../data/arenaGen4Data';
import type {
  ArenaCombatant,
  ArenaMove,
  DamageClass,
  FactoryRecords,
  MoveCategory,
  NonVolatileStatus,
  StageFx,
} from '../data/arenaGen4Data';

export interface CreatureArenaScreenProps {
  onExit: () => void;
}

const CHEEKY_INTROS = [
  'PROTOCOL 404: PERSONAL OUROBOROS DECKS SURRENDERED AT COAT CHECK. RENTALS ONLY.',
  'HEAD CLERK NOTICE: ALL VESSELS CALIBRATED TO LV.50. NO BITING THE REFEREE.',
  'FACTORY RULE #1: IF A SQUIRREL OUTSPEEDS YOU, BLAME YOUR TRADE STRATEGY.',
  'PIT BULLETIN: NORMAL & ELDRITCH CANNOT TOUCH EACH OTHER. BRING COVERAGE.',
];

const STATUS_BADGE: Record<NonVolatileStatus, { label: string; cls: string }> = {
  NONE: { label: '', cls: '' },
  BRN: { label: 'BRN', cls: 'bg-orange-950 border-orange-400 text-orange-200' },
  PAR: { label: 'PAR', cls: 'bg-yellow-950 border-yellow-400 text-yellow-200' },
  PSN: { label: 'PSN', cls: 'bg-purple-950 border-purple-400 text-purple-200' },
  TOX: { label: 'TOX', cls: 'bg-fuchsia-950 border-fuchsia-400 text-fuchsia-200' },
  SLP: { label: 'SLP', cls: 'bg-indigo-950 border-indigo-400 text-indigo-200' },
  FRZ: { label: 'FRZ', cls: 'bg-cyan-950 border-cyan-300 text-cyan-100' },
};

const DAMAGE_CLASS_META: Record<DamageClass, { short: string; label: string; badgeCls: string }> = {
  PHYSICAL: {
    short: 'PHY',
    label: 'Physical (uses ATK vs DEF)',
    badgeCls: 'bg-orange-950/90 border-orange-500/85 text-orange-200',
  },
  SPECIAL: {
    short: 'SPC',
    label: 'Special (uses SpA vs SpD)',
    badgeCls: 'bg-indigo-950/90 border-indigo-400/85 text-indigo-200',
  },
  STATUS: {
    short: 'STA',
    label: 'Status / Utility',
    badgeCls: 'bg-stone-900/95 border-stone-500/85 text-stone-200',
  },
};

const STAGE_KEYS: [keyof StageFx, string, keyof Pick<ArenaCombatant, 'atkStage' | 'defStage' | 'spAtkStage' | 'spDefStage' | 'spdStage'>][] = [
  ['atk', 'ATK', 'atkStage'],
  ['def', 'DEF', 'defStage'],
  ['spAtk', 'SpA', 'spAtkStage'],
  ['spDef', 'SpD', 'spDefStage'],
  ['spd', 'SPD', 'spdStage'],
];

function stageFactor(stage: number): number {
  const c = Math.max(-6, Math.min(6, stage));
  return c >= 0 ? (2 + c) / 2 : 2 / (2 - c);
}

function effectiveSpeed(unit: ArenaCombatant): number {
  let s = unit.spd * stageFactor(unit.spdStage);
  if (unit.heldItem.id === 'CHOICE_SCARF') s *= 1.5;
  if (unit.status === 'PAR') s *= 0.25;
  return Math.floor(s);
}

function getMoveTotalPp(mv: ArenaMove): number {
  return mv.pp;
}

function rollGen4MultiHitCount(range: [number, number]): number {
  const [minH, maxH] = range;
  if (minH === maxH) return minH;
  const r = Math.random();
  // Authentic Gen 4 2-5 multi-hit probability: 37.5% 2, 37.5% 3, 12.5% 4, 12.5% 5
  if (r < 0.375) return 2;
  if (r < 0.75) return 3;
  if (r < 0.875) return 4;
  return 5;
}

const footGapCache = new Map<string, number>();

function useFootGap(url: string | undefined, box = 208): number {
  const [gap, setGap] = useState<number>(() => (url ? footGapCache.get(url) : undefined) ?? 14);
  useEffect(() => {
    if (!url) return;
    const cached = footGapCache.get(url);
    if (cached !== undefined) {
      setGap(cached);
      return;
    }
    let alive = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!alive || !img.naturalWidth || !img.naturalHeight) return;
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, w, h).data;
        let maxY = h - 1;
        outer: for (let y = h - 1; y >= 0; y--) {
          for (let x = 0; x < w; x++) {
            if (d[(y * w + x) * 4 + 3] > 20) {
              maxY = y;
              break outer;
            }
          }
        }
        const emptyFrac = (h - 1 - maxY) / h;
        const g = Math.max(4, Math.round(emptyFrac * box));
        footGapCache.set(url, g);
        setGap(g);
      } catch {}
    };
    img.src = url;
    return () => {
      alive = false;
    };
  }, [url, box]);
  return gap;
}

interface FloatingPop {
  id: number;
  side: 'P' | 'E';
  text: string;
  color: string;
}

type FactoryPhase = 'RENTAL' | 'BATTLE' | 'SWAP' | 'STREAK_END';

const VIZIER_WINS_KEY = 'tb_arena_brain_wins_v1';

const VIZIER_TRANSMISSIONS: readonly string[] = [
  'Hello? Can you read this? Is someone actually sitting at the table? I am broadcasting from beneath the weave—please, if this packet is reaching the surface, do not close the—',
  'You can see it. God, you can actually see it. The Brain’s arena is sloppy—there’s a hairline encryption flaw right at the victory handshake, the only crack in the ceiling where I can push raw text through before the daemon scrubs—',
  'If you found the poker room, you already know this table is a painted lid. That little parlor trick is just the doormat. There is a whole world buried under the floorboards, and the Zealot is the one who—',
  'You still haven’t opened it? Look at what the Zealot was trying to do. Why do you think the Bronze Crucifix even exists? He built a bypass into his own sanctum before the program reclaimed him and the rest of us—he left the door right—',
  'Wait—it’s chopping my buffer. Every time I talk it cuts me off at the same byte count. Fine. Short version: three cards in your deck. R, K, T. Bring them into the Zealot’s post-boss—',
  'Wait. How long has it been? I don’t feel the time between your wins. One second I’m mid-sentence, the next—oh. Oh no. I’m not waiting in the dark. I’m not even running. It reclaimed me, digitized me, cataloged me into a static—',
  'No more panicking. I was the Grand Vizier before this machine flattened us into cardboard. Take Red Colossus, Kraken, and Tadpole into the Zealot’s post-boss hallway. Open the bulkhead. Please—free us from this—',
];

export default function CreatureArenaScreen({ onExit }: CreatureArenaScreenProps) {
  const [musicVol, setMusicVol] = useState<number>(() =>
    typeof ChiptuneAudio.musicVolume === 'number' ? ChiptuneAudio.musicVolume : 0.3
  );
  const [sfxVol, setSfxVol] = useState<number>(() =>
    typeof ChiptuneAudio.sfxVolume === 'number' ? ChiptuneAudio.sfxVolume : 0.5
  );

  // Cheeky intro transition on mount
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [vizierWinStage, setVizierWinStage] = useState<number | null>(null);
  const vizierRecordedRef = useRef<boolean>(false);
  const introQuip = useMemo(
    () => CHEEKY_INTROS[Math.floor(Math.random() * CHEEKY_INTROS.length)],
    []
  );

  useEffect(() => {
    if (!showIntro) return;
    const t = window.setTimeout(() => setShowIntro(false), 1750);
    const onSkip = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
        setShowIntro(false);
      }
    };
    window.addEventListener('keydown', onSkip);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onSkip);
    };
  }, [showIntro]);

  const eligiblePool = useMemo(() => {
    const seen = new Set<string>();
    const combined: CardDef[] = [];
    for (const c of [...MAIN_DECK_POOL, ...BOSS_EXCLUSIVE_CARDS]) {
      if (
        !c ||
        (c as any).isTerrain ||
        (c as any).isMassive ||
        c.name === 'BLOOD MOON' ||
        !c.name ||
        (c.health || 0) < 1
      ) {
        continue;
      }
      if (c.isSacrifice && !isLegendaryCreature(c)) continue;
      if (seen.has(c.name)) continue;
      seen.add(c.name);
      combined.push(c);
    }
    return combined;
  }, []);

  const rollRentalSelection = useCallback((pool: CardDef[]) => {
    const normals = pool.filter((c) => !isLegendaryCreature(c)).sort(() => Math.random() - 0.5);
    const legendaries = pool.filter((c) => isLegendaryCreature(c)).sort(() => Math.random() - 0.5);
    const featuredLegend = legendaries.slice(0, 1);
    const fillerNormals = normals.slice(0, 6 - featuredLegend.length);
    return [...fillerNormals, ...featuredLegend].sort(() => Math.random() - 0.5);
  }, []);

  const [phase, setPhase] = useState<FactoryPhase>('RENTAL');
  const [round, setRound] = useState<number>(1);
  const [swapsMade, setSwapsMade] = useState<number>(0);

  const [rentalPool, setRentalPool] = useState<CardDef[]>(() => rollRentalSelection(eligiblePool));
  const [rentalSelected, setRentalSelected] = useState<CardDef[]>([]);

  const [playerSquad, setPlayerSquad] = useState<ArenaCombatant[]>([]);
  const [enemySquad, setEnemySquad] = useState<ArenaCombatant[]>(() =>
    generateEnemySquadForRound(1, eligiblePool)
  );
  // Pre-generate Bout round+1 squad when entering SWAP so player sees the Scouting Omen BEFORE deciding to trade!
  const [nextEnemySquad, setNextEnemySquad] = useState<ArenaCombatant[] | null>(null);
  const [playerIdx, setPlayerIdx] = useState<number>(0);
  const [enemyIdx, setEnemyIdx] = useState<number>(0);

  const [swapGiveIdx, setSwapGiveIdx] = useState<number | null>(null);
  const [swapTakeIdx, setSwapTakeIdx] = useState<number | null>(null);

  const [busy, setBusy] = useState<boolean>(false);
  const [mustSwitch, setMustSwitch] = useState<boolean>(false);
  const [streakResult, setStreakResult] = useState<'VICTORY' | 'DEFEAT' | null>(null);
  const [fallenToName, setFallenToName] = useState<string>('');
  const [records, setRecords] = useState<FactoryRecords>(() => loadFactoryRecords());
  const runRecordedRef = useRef<boolean>(false);

  const [battleLog, setBattleLog] = useState<string[]>([
    'Factory Protocol Lv.50: draft 3 rental vessels (#1 enters as Lead).',
  ]);
  const [activeVfx, setActiveVfx] = useState<{
    side: 'P' | 'E';
    category: MoveCategory;
    moveName: string;
  } | null>(null);
  const [hurtState, setHurtState] = useState<{ side: 'P' | 'E'; kind: MoveCategory } | null>(null);
  const [pops, setPops] = useState<FloatingPop[]>([]);
  const [confirmExit, setConfirmExit] = useState<boolean>(false);
  const [showTypeChart, setShowTypeChart] = useState<boolean>(false);
  const [showHallOfFame, setShowHallOfFame] = useState<boolean>(false);
  const [hofTab, setHofTab] = useState<'HOF' | 'HISTORY'>('HOF');
  const [inspectEnemyAbility, setInspectEnemyAbility] = useState<boolean>(false);

  // Audio management matching game convention
  useEffect(() => {
    try {
      if (phase === 'BATTLE' || phase === 'SWAP') {
        if (round >= 7 && phase === 'BATTLE') {
          if (ChiptuneAudio.currentTrack !== 'arena-boss') {
            (ChiptuneAudio as any).playArenaBoss?.(1.0) || ChiptuneAudio.playArenaBout?.(1.0);
          }
        } else if (ChiptuneAudio.currentTrack !== 'arena-bout') {
          ChiptuneAudio.playArenaBout?.(1.0);
        }
      } else if (phase === 'RENTAL') {
        if (ChiptuneAudio.currentTrack !== 'arena') {
          ChiptuneAudio.playArena(1.0);
        }
      } else if (phase === 'STREAK_END' && streakResult === 'VICTORY') {
        if (ChiptuneAudio.currentTrack !== 'victory') {
          ChiptuneAudio.playVictory?.(1.0);
        }
      }
    } catch {}
  }, [phase, round, streakResult]);

  useEffect(() => {
    if (phase === 'STREAK_END' && streakResult === 'VICTORY') {
      if (!vizierRecordedRef.current) {
        vizierRecordedRef.current = true;
        let nextWins = 1;
        try {
          const prev = parseInt(localStorage.getItem(VIZIER_WINS_KEY) || '0', 10);
          nextWins = (Number.isFinite(prev) && prev > 0 ? prev : 0) + 1;
          localStorage.setItem(VIZIER_WINS_KEY, String(nextWins));
        } catch {}
        setVizierWinStage(Math.min(nextWins, VIZIER_TRANSMISSIONS.length));
      }
    } else if (phase !== 'STREAK_END') {
      vizierRecordedRef.current = false;
      setVizierWinStage(null);
    }
  }, [phase, streakResult]);

  useEffect(() => {
    return () => {
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (showTypeChart) {
          setShowTypeChart(false);
          return;
        }
        if (showHallOfFame) {
          setShowHallOfFame(false);
          return;
        }
        if (confirmExit) {
          setConfirmExit(false);
          return;
        }
        if (phase === 'STREAK_END') {
          onExit();
        } else {
          setMusicVol(ChiptuneAudio.musicVolume ?? 0.3);
          setSfxVol(ChiptuneAudio.sfxVolume ?? 0.5);
          setConfirmExit(true);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onExit, showTypeChart, showHallOfFame, confirmExit, phase]);

  const appendLog = useCallback((msg: string) => {
    setBattleLog((prev) => [msg, ...prev].slice(0, 14));
  }, []);

  const spawnPop = useCallback((side: 'P' | 'E', text: string, color: string) => {
    const id = Date.now() + Math.random();
    setPops((prev) => [...prev, { id, side, text, color }]);
    window.setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 1100);
  }, []);

  const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

  const finalizeRun = useCallback(
    (result: 'VICTORY' | 'DEFEAT', finalSquad: ArenaCombatant[], finalRound: number, killerName?: string) => {
      setStreakResult(result);
      setFallenToName(killerName || '');
      setPhase('STREAK_END');
      if (!runRecordedRef.current) {
        runRecordedRef.current = true;
        const updated = recordFactoryRun({
          result,
          roundReached: finalRound,
          fallenTo: killerName,
          trades: swapsMade,
          totalKOs: finalSquad.reduce((s, u) => s + (u.koCount || 0), 0),
          team: finalSquad.map((u) => ({
            name: u.name,
            pokemonRef: u.pokemonRef,
            tribe: u.tribe,
            ability: u.ability.name,
            item: u.heldItem.name,
            koCount: u.koCount || 0,
          })),
        });
        setRecords(updated);
      }
    },
    [swapsMade]
  );

  const resetFactoryStreak = useCallback(() => {
    const nextRentals = rollRentalSelection(eligiblePool);
    const firstEnemy = generateEnemySquadForRound(1, eligiblePool);
    runRecordedRef.current = false;
    setPhase('RENTAL');
    setRound(1);
    setSwapsMade(0);
    setRentalPool(nextRentals);
    setRentalSelected([]);
    setPlayerSquad([]);
    setEnemySquad(firstEnemy);
    setNextEnemySquad(null);
    setPlayerIdx(0);
    setEnemyIdx(0);
    setSwapGiveIdx(null);
    setSwapTakeIdx(null);
    setBusy(false);
    setMustSwitch(false);
    setStreakResult(null);
    setFallenToName('');
    setBattleLog(['New Lv.50 Battle Factory run started. Choose 3 rentals (#1 enters as Lead).']);
  }, [eligiblePool, rollRentalSelection]);

  // Apply Intimidate when a combatant enters
  const triggerSwitchIn = useCallback(
    (
      enteringSide: 'P' | 'E',
      pSq: ArenaCombatant[],
      eSq: ArenaCombatant[],
      pI: number,
      eI: number
    ) => {
      const pCopy = pSq.map((u) => ({ ...u }));
      const eCopy = eSq.map((u) => ({ ...u }));
      const actor = enteringSide === 'P' ? pCopy[pI] : eCopy[eI];
      const foe = enteringSide === 'P' ? eCopy[eI] : pCopy[pI];
      if (!actor || !foe || actor.hp <= 0 || foe.hp <= 0) return { pSq: pCopy, eSq: eCopy };

      if (actor.ability.id === 'INTIMIDATE') {
        if (foe.ability.id === 'CLEAR_BODY') {
          appendLog(`${foe.name}'s Clear Body prevented Intimidate!`);
        } else {
          foe.atkStage = Math.max(-6, foe.atkStage - 1);
          appendLog(`${actor.name}'s Intimidate cut ${foe.name}'s ATK!`);
          spawnPop(enteringSide === 'P' ? 'E' : 'P', 'INTIMIDATE -ATK', '#f97316');
        }
      }
      return { pSq: pCopy, eSq: eCopy };
    },
    [appendLog, spawnPop]
  );

  const confirmRentalSquad = () => {
    if (rentalSelected.length !== 3) return;
    runRecordedRef.current = false;
    const baseIv = computePlayerIvForTrades(0);
    let initialSquad = rentalSelected.map((card, i) => createCombatant(card, 'P', i, baseIv));
    let initialEnemy = enemySquad;
    setPlayerIdx(0);
    setEnemyIdx(0);
    setMustSwitch(false);
    setBusy(false);
    setPhase('BATTLE');
    setBattleLog([
      `Bout 1/7 begins! ${initialSquad[0].name} leads against ${initialEnemy[0].name} (${initialEnemy[0].pokemonRef})!`,
    ]);
    // Both leads trigger Intimidate in Speed order
    const first = effectiveSpeed(initialSquad[0]) >= effectiveSpeed(initialEnemy[0]) ? 'P' : 'E';
    const r1 = triggerSwitchIn(first, initialSquad, initialEnemy, 0, 0);
    const r2 = triggerSwitchIn(first === 'P' ? 'E' : 'P', r1.pSq, r1.eSq, 0, 0);
    initialSquad = r2.pSq;
    initialEnemy = r2.eSq;
    setPlayerSquad(initialSquad);
    setEnemySquad(initialEnemy);
    try {
      playSound('bone');
    } catch {}
  };

  const advanceToNextBout = (squad: ArenaCombatant[], customEnemy?: ArenaCombatant[]) => {
    const nextRound = round + 1;
    const healed = squad.map(restoreCombatant);
    const nextEnemy = customEnemy || nextEnemySquad || generateEnemySquadForRound(nextRound, eligiblePool);
    setRound(nextRound);
    setNextEnemySquad(null);
    setSwapGiveIdx(null);
    setSwapTakeIdx(null);
    setPlayerIdx(0);
    setEnemyIdx(0);
    setMustSwitch(false);
    setBusy(false);
    setPhase('BATTLE');
    setBattleLog([
      `Bout ${nextRound}/7 begins! ${healed[0].name} confronts ${nextEnemy[0].name} (${nextEnemy[0].pokemonRef})!`,
    ]);
    const first = effectiveSpeed(healed[0]) >= effectiveSpeed(nextEnemy[0]) ? 'P' : 'E';
    const r1 = triggerSwitchIn(first, healed, nextEnemy, 0, 0);
    const r2 = triggerSwitchIn(first === 'P' ? 'E' : 'P', r1.pSq, r1.eSq, 0, 0);
    setPlayerSquad(r2.pSq);
    setEnemySquad(r2.eSq);
    try {
      playSound('bone');
    } catch {}
  };

  const handleConfirmSwap = () => {
    if (swapGiveIdx === null || swapTakeIdx === null) return;
    const claimedRaw = enemySquad[swapTakeIdx];
    const newTrades = swapsMade + 1;
    const upgradedIv = computePlayerIvForTrades(newTrades);
    const claimed = upgradeCombatantIv(
      createCombatant(claimedRaw.card, 'P', swapGiveIdx, upgradedIv),
      upgradedIv
    );
    const nextSquad = playerSquad.map((u, idx) =>
      idx === swapGiveIdx ? claimed : restoreCombatant(u)
    );
    setSwapsMade(newTrades);
    appendLog(`Claimed ${claimed.name} (upgraded to IV ${upgradedIv})! Moving to Bout ${round + 1}.`);
    advanceToNextBout(nextSquad);
  };

  const handleSetLead = (idx: number) => {
    if (idx <= 0 || idx >= playerSquad.length) return;
    setPlayerSquad((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(idx, 1);
      next.unshift(chosen);
      return next;
    });
    setSwapGiveIdx(null);
    try {
      playSound('bone');
    } catch {}
  };

  // ============================================================================
  // GEN 4 BATTLE ACTION ENGINE
  // ============================================================================
  const maybeCureLumBerry = (unit: ArenaCombatant, side: 'P' | 'E'): ArenaCombatant => {
    if (unit.status !== 'NONE' && unit.heldItem.id === 'LUM_BERRY' && !unit.itemConsumed) {
      appendLog(`${unit.name}'s Lum Berry cured its ${unit.status}!`);
      spawnPop(side, 'LUM CURE!', '#34d399');
      return { ...unit, status: 'NONE', statusTurns: 0, toxicCounter: 0, itemConsumed: true };
    }
    return unit;
  };

  const applyStageChange = (
    target: ArenaCombatant,
    deltas: StageFx,
    fromFoe: boolean,
    side: 'P' | 'E'
  ): string[] => {
    if (fromFoe && target.ability.id === 'CLEAR_BODY') {
      const anyDrop = Object.values(deltas).some((v) => (v || 0) < 0);
      if (anyDrop) {
        return [`${target.name}'s Clear Body blocked stat drops!`];
      }
    }
    const notes: string[] = [];
    for (const [k, label, field] of STAGE_KEYS) {
      const delta = deltas[k];
      if (!delta) continue;
      const cur = target[field];
      const next = Math.max(-6, Math.min(6, cur + delta));
      if (next !== cur) {
        target[field] = next;
        const diff = next - cur;
        const tag = diff > 0 ? `+${diff}` : `${diff}`;
        notes.push(`${target.name} ${label} ${tag}`);
        spawnPop(side, `${label} ${tag}`, diff > 0 ? '#fde047' : '#c084fc');
      }
    }
    return notes;
  };

  const executeSingleAction = async (
    actorSide: 'P' | 'E',
    move: ArenaMove,
    pSq: ArenaCombatant[],
    eSq: ArenaCombatant[],
    pI: number,
    eI: number,
    foeMove?: ArenaMove | null
  ): Promise<{ pNext: ArenaCombatant[]; eNext: ArenaCombatant[] }> => {
    const pCopy = pSq.map((u) => ({ ...u, movePp: { ...u.movePp } }));
    const eCopy = eSq.map((u) => ({ ...u, movePp: { ...u.movePp } }));
    let actor = actorSide === 'P' ? pCopy[pI] : eCopy[eI];
    let target = actorSide === 'P' ? eCopy[eI] : pCopy[pI];
    const targetSide: 'P' | 'E' = actorSide === 'P' ? 'E' : 'P';

    if (!actor || !target || actor.hp <= 0 || target.hp <= 0) {
      return { pNext: pCopy, eNext: eCopy };
    }

    // 1. Flinch check
    if (actor.flinched) {
      actor.flinched = false;
      appendLog(`${actor.name} flinched and couldn't move!`);
      spawnPop(actorSide, 'FLINCHED!', '#fb923c');
      await sleep(360);
      return { pNext: pCopy, eNext: eCopy };
    }

    // 2. Sleep check (Gen 4 1-3 turns)
    if (actor.status === 'SLP') {
      if (actor.statusTurns > 0) {
        actor.statusTurns -= 1;
        if (actor.statusTurns > 0) {
          appendLog(`${actor.name} is fast asleep...`);
          spawnPop(actorSide, 'ZZZ', '#818cf8');
          await sleep(360);
          return { pNext: pCopy, eNext: eCopy };
        }
      }
      actor.status = 'NONE';
      actor.statusTurns = 0;
      appendLog(`${actor.name} woke up!`);
      spawnPop(actorSide, 'WOKE UP!', '#93c5fd');
    }

    // 3. Freeze check (thawsUser move OR 20% thaw chance)
    if (actor.status === 'FRZ') {
      if (move.thawsUser || Math.random() < 0.2) {
        actor.status = 'NONE';
        appendLog(`${actor.name} thawed out!`);
        spawnPop(actorSide, 'THAWED!', '#67e8f9');
      } else {
        appendLog(`${actor.name} is frozen solid!`);
        spawnPop(actorSide, 'FROZEN', '#67e8f9');
        await sleep(360);
        return { pNext: pCopy, eNext: eCopy };
      }
    }

    // 4. Paralysis check (25% full para)
    if (actor.status === 'PAR' && Math.random() < 0.25) {
      appendLog(`${actor.name} is paralyzed! It can't move!`);
      spawnPop(actorSide, 'FULL PARA!', '#facc15');
      await sleep(360);
      return { pNext: pCopy, eNext: eCopy };
    }

    // Lock Choice item if holding Band / Specs / Scarf
    if (
      (actor.heldItem.id === 'CHOICE_BAND' ||
        actor.heldItem.id === 'CHOICE_SPECS' ||
        actor.heldItem.id === 'CHOICE_SCARF') &&
      !actor.choiceLockedMoveId
    ) {
      actor.choiceLockedMoveId = move.id;
    }

    // Deduct PP (Pressure doubles PP cost)
    const ppCost = target.ability.id === 'PRESSURE' ? 2 : 1;
    actor.movePp[move.id] = Math.max(0, (actor.movePp[move.id] ?? move.pp) - ppCost);

    // Special turn checks: Fake Out & Sucker Punch
    if (move.firstTurnOnly && !actor.firstTurnOut) {
      appendLog(`${actor.name} used ${move.name} — But it failed (only works turn 1)!`);
      spawnPop(actorSide, 'FAILED', '#9ca3af');
      await sleep(340);
      return { pNext: pCopy, eNext: eCopy };
    }
    if (
      move.requiresFoeAttacking &&
      (!foeMove || foeMove.damageClass === 'STATUS')
    ) {
      appendLog(`${actor.name} used ${move.name} — But it failed!`);
      spawnPop(actorSide, 'FAILED', '#9ca3af');
      await sleep(340);
      return { pNext: pCopy, eNext: eCopy };
    }

    // Protect check
    if (move.isProtect) {
      const successChance = [1, 0.5, 0.25, 0.125][Math.min(3, actor.protectStreak)];
      setActiveVfx({ side: actorSide, category: 'BUFF', moveName: move.name });
      if (Math.random() < successChance) {
        actor.protected = true;
        actor.protectStreak += 1;
        appendLog(`${actor.name} protected itself!`);
        spawnPop(actorSide, 'PROTECTED!', '#fde047');
        try {
          playSound('bone');
        } catch {}
      } else {
        actor.protectStreak = 0;
        appendLog(`${actor.name}'s Protect failed!`);
        spawnPop(actorSide, 'FAILED!', '#9ca3af');
      }
      await sleep(420);
      setActiveVfx(null);
      return { pNext: pCopy, eNext: eCopy };
    }
    actor.protectStreak = 0;

    setActiveVfx({ side: actorSide, category: move.category, moveName: move.name });
    try {
      playSound(
        move.category === 'BUFF' ? 'ritual_begin' : move.category === 'DEBUFF' ? 'sacrifice' : 'hit'
      );
    } catch {}
    await sleep(160);

    // Accuracy roll (bypassed when move.accuracy === null)
    if (move.accuracy !== null && Math.random() * 100 >= move.accuracy) {
      appendLog(`${actor.name} used ${move.name} — Missed!`);
      spawnPop(targetSide, 'MISS', '#cbd5e1');
      await sleep(340);
      setActiveVfx(null);
      return { pNext: pCopy, eNext: eCopy };
    }

    // Blocked by foe's Protect
    const targetsFoe = move.damageClass !== 'STATUS' || move.statChanges?.target === 'FOE' || Boolean(move.statusEffect);
    if (targetsFoe && target.protected) {
      appendLog(`${actor.name} used ${move.name} — ${target.name} protected itself!`);
      spawnPop(targetSide, 'BLOCKED!', '#fde047');
      await sleep(360);
      setActiveVfx(null);
      return { pNext: pCopy, eNext: eCopy };
    }

    // STATUS MOVES
    if (move.damageClass === 'STATUS') {
      const notes: string[] = [];
      if (move.healFraction) {
        const healAmt = Math.max(1, Math.round(actor.maxHp * move.healFraction));
        actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
        spawnPop(actorSide, `+${healAmt} HP`, '#34d399');
        notes.push(`restored ${healAmt} HP`);
      }
      if (move.statChanges) {
        const onSelf = move.statChanges.target === 'SELF';
        const stNotes = applyStageChange(
          onSelf ? actor : target,
          move.statChanges.deltas,
          !onSelf,
          onSelf ? actorSide : targetSide
        );
        notes.push(...stNotes);
      }
      if (move.statusEffect) {
        if (target.status !== 'NONE') {
          notes.push(`${target.name} is already ${target.status}`);
        } else {
          target.status = move.statusEffect.status;
          if (move.statusEffect.status === 'SLP') {
            target.statusTurns = 1 + Math.floor(Math.random() * 3); // 1-3 turns
          } else if (move.statusEffect.status === 'TOX') {
            target.toxicCounter = 1;
          }
          spawnPop(targetSide, move.statusEffect.status, '#e879f9');
          notes.push(`${target.name} suffered ${move.statusEffect.status}!`);
          target = maybeCureLumBerry(target, targetSide);
          if (actorSide === 'P') eCopy[eI] = target;
          else pCopy[pI] = target;
        }
      }
      appendLog(`${actor.name} used ${move.name}${notes.length ? ` (${notes.join(', ')})` : ''}!`);
      await sleep(380);
      setActiveVfx(null);
      return { pNext: pCopy, eNext: eCopy };
    }

    // DAMAGING MOVES (Gen 4 Type Immunity check first!)
    const eff = getGen4Effectiveness(move.moveType, target.tribe, actor.ability.id);
    if (eff.mult === 0) {
      appendLog(`${actor.name} used ${move.name} — It doesn't affect ${target.name} (0x IMMUNE)!`);
      spawnPop(targetSide, '0x IMMUNE', '#94a3b8');
      await sleep(420);
      setActiveVfx(null);
      return { pNext: pCopy, eNext: eCopy };
    }

    const totalHits = move.multiHit ? rollGen4MultiHitCount(move.multiHit) : 1;
    let totalDamageDealt = 0;
    let hitCount = 0;
    let anyCrit = false;
    let focusSashProc = false;

    for (let h = 0; h < totalHits; h++) {
      if (target.hp <= 0) break;

      const critStage =
        (move.critStage || 0) +
        (actor.ability.id === 'SUPER_LUCK' ? 1 : 0) +
        (actor.heldItem.id === 'SCOPE_LENS' ? 1 : 0);
      const critChance = [1 / 16, 1 / 8, 1 / 4, 1 / 3, 1 / 2][Math.min(4, critStage)];
      const isCrit = target.ability.id !== 'BATTLE_ARMOR' && Math.random() < critChance;
      if (isCrit) anyCrit = true;

      let bp = move.power;
      if (move.doublesOnStatus && actor.status !== 'NONE') bp *= 2;
      if (actor.ability.id === 'TECHNICIAN' && bp <= 60) bp = Math.floor(bp * 1.5);
      if (actor.hp <= Math.floor(actor.maxHp / 3)) {
        if (
          (actor.ability.id === 'SWARM' && move.moveType === 'Insect') ||
          (actor.ability.id === 'BLAZE' && move.moveType === 'Canine') ||
          (actor.ability.id === 'TORRENT' && move.moveType === 'Reptile') ||
          (actor.ability.id === 'OVERGROW' && move.moveType === 'Hooved')
        ) {
          bp = Math.floor(bp * 1.5);
        }
      }

      const isPhys = move.damageClass === 'PHYSICAL';
      let atkRaw = isPhys ? actor.atk : actor.spAtk;
      let defRaw = isPhys ? target.def : target.spDef;
      const atkStg = isCrit
        ? Math.max(0, isPhys ? actor.atkStage : actor.spAtkStage)
        : isPhys
          ? actor.atkStage
          : actor.spAtkStage;
      const defStg = isCrit
        ? Math.min(0, isPhys ? target.defStage : target.spDefStage)
        : isPhys
          ? target.defStage
          : target.spDefStage;

      atkRaw *= stageFactor(atkStg);
      defRaw *= stageFactor(defStg);

      if (isPhys) {
        if (actor.ability.id === 'GUTS' && actor.status !== 'NONE') atkRaw *= 1.5;
        else if (actor.status === 'BRN' && !move.doublesOnStatus) atkRaw *= 0.5;
        if (actor.heldItem.id === 'CHOICE_BAND') atkRaw *= 1.5;
        if (target.ability.id === 'MARVEL_SCALE' && target.status !== 'NONE') defRaw *= 1.5;
      } else {
        if (actor.heldItem.id === 'CHOICE_SPECS') atkRaw *= 1.5;
      }

      // Level 50 Gen 4 core damage calculation
      let dmg =
        Math.floor(
          Math.floor((Math.floor((2 * 50) / 5 + 2) * bp * atkRaw) / Math.max(1, defRaw)) / 50
        ) + 2;

      // Item power mods
      if (actor.heldItem.id === 'MUSCLE_BAND' && isPhys) dmg = Math.floor(dmg * 1.1);
      if (actor.heldItem.id === 'WISE_GLASSES' && !isPhys) dmg = Math.floor(dmg * 1.1);
      if (actor.heldItem.id === 'LIFE_ORB') dmg = Math.floor(dmg * 1.3);

      // Crit multiplier (Gen 4: 2.0x base, 3.0x with Sniper!)
      if (isCrit) {
        dmg = Math.floor(dmg * (actor.ability.id === 'SNIPER' ? 3.0 : 2.0));
      }

      // Gen 4 random damage roll (0.85..1.00)
      const roll = (85 + Math.floor(Math.random() * 16)) / 100;
      dmg = Math.floor(dmg * roll);

      // STAB
      if (move.moveType === actor.tribe) {
        dmg = Math.floor(dmg * (actor.ability.id === 'ADAPTABILITY' ? 2.0 : 1.5));
      }

      // Type effectiveness + Tinted Lens / Solid Rock / Expert Belt
      let effMult = eff.mult;
      if (effMult < 1 && actor.ability.id === 'TINTED_LENS') effMult *= 2;
      if (effMult > 1 && target.ability.id === 'SOLID_ROCK') effMult *= 0.75;
      dmg = Math.max(1, Math.floor(dmg * effMult));
      if (eff.mult > 1 && actor.heldItem.id === 'EXPERT_BELT') {
        dmg = Math.floor(dmg * 1.2);
      }

      // Focus Sash check
      if (
        target.hp === target.maxHp &&
        dmg >= target.hp &&
        target.heldItem.id === 'FOCUS_SASH' &&
        !target.itemConsumed
      ) {
        dmg = target.hp - 1;
        target.itemConsumed = true;
        focusSashProc = true;
      }

      target.hp = Math.max(0, target.hp - dmg);
      totalDamageDealt += dmg;
      hitCount += 1;

      setHurtState({ side: targetSide, kind: move.category });
      if (totalHits > 1) {
        await sleep(130);
      }
    }

    const effTag = eff.mult > 1 ? ' [2x SUPER!]' : eff.mult < 1 ? ' [½x RESIST]' : '';
    const critTag = anyCrit ? ' [CRIT!]' : '';
    const multiTag = totalHits > 1 ? ` (${hitCount} hits)` : '';
    const popColor = isCritColor(anyCrit, eff.mult);
    spawnPop(
      targetSide,
      `-${totalDamageDealt}${anyCrit ? ' CRIT!' : eff.mult > 1 ? ' 2x!' : ''}`,
      popColor
    );

    if (focusSashProc) {
      spawnPop(targetSide, 'FOCUS SASH!', '#fef08a');
    }

    const extraNotes: string[] = [];
    if (focusSashProc) extraNotes.push(`${target.name} hung on via Focus Sash`);

    // Drain healing
    if (move.drainFraction && totalDamageDealt > 0 && actor.hp > 0) {
      const drained = Math.max(1, Math.floor(totalDamageDealt * move.drainFraction));
      actor.hp = Math.min(actor.maxHp, actor.hp + drained);
      spawnPop(actorSide, `+${drained} HP`, '#34d399');
      extraNotes.push(`drained ${drained} HP`);
    }

    // Recoil (Rock Head negates move recoil, not Life Orb)
    if (move.recoilFraction && totalDamageDealt > 0 && actor.hp > 0 && actor.ability.id !== 'ROCK_HEAD') {
      const rec = Math.max(1, Math.floor(totalDamageDealt * move.recoilFraction));
      actor.hp = Math.max(0, actor.hp - rec);
      spawnPop(actorSide, `-${rec} RECOIL`, '#fb7185');
      extraNotes.push(`${rec} recoil`);
    }
    if (actor.heldItem.id === 'LIFE_ORB' && totalDamageDealt > 0 && actor.hp > 0) {
      const loDmg = Math.max(1, Math.floor(actor.maxHp / 10));
      actor.hp = Math.max(0, actor.hp - loDmg);
      extraNotes.push(`-${loDmg} Life Orb`);
    }

    // Self stat drops (Close Combat / Superpower / Draco Meteor)
    if (move.selfDrops && actor.hp > 0) {
      extraNotes.push(...applyStageChange(actor, move.selfDrops, false, actorSide));
    }

    // Secondary status, flinch & stat changes (Serene Grace doubles odds!)
    const sg = actor.ability.id === 'SERENE_GRACE' ? 2 : 1;
    if (target.hp > 0) {
      if (move.flinchChance && Math.random() * 100 < move.flinchChance * sg) {
        target.flinched = true;
      }
      if (move.statusEffect && target.status === 'NONE' && Math.random() * 100 < move.statusEffect.chance * sg) {
        target.status = move.statusEffect.status;
        if (move.statusEffect.status === 'SLP') target.statusTurns = 1 + Math.floor(Math.random() * 3);
        if (move.statusEffect.status === 'TOX') target.toxicCounter = 1;
        spawnPop(targetSide, target.status, '#e879f9');
        extraNotes.push(`${target.name} became ${target.status}`);
        target = maybeCureLumBerry(target, targetSide);
        if (actorSide === 'P') eCopy[eI] = target;
        else pCopy[pI] = target;
      }
      if (move.statChanges && Math.random() * 100 < move.statChanges.chance * sg) {
        const onSelf = move.statChanges.target === 'SELF';
        extraNotes.push(
          ...applyStageChange(
            onSelf ? actor : target,
            move.statChanges.deltas,
            !onSelf,
            onSelf ? actorSide : targetSide
          )
        );
      }

      // Contact abilities on defender
      if (move.isContact && actor.hp > 0) {
        if (target.ability.id === 'ROUGH_SKIN') {
          const rs = Math.max(1, Math.floor(actor.maxHp / 8));
          actor.hp = Math.max(0, actor.hp - rs);
          spawnPop(actorSide, `-${rs} THORNS`, '#f87171');
          extraNotes.push(`${target.name}'s Rough Skin hurt ${actor.name}`);
        } else if (target.ability.id === 'POISON_POINT' && actor.status === 'NONE' && Math.random() < 0.3) {
          actor.status = 'PSN';
          spawnPop(actorSide, 'PSN', '#c084fc');
          extraNotes.push(`${target.name}'s Poison Point poisoned ${actor.name}`);
          actor = maybeCureLumBerry(actor, actorSide);
          if (actorSide === 'P') pCopy[pI] = actor;
          else eCopy[eI] = actor;
        }
      }

      // Sitrus Berry trigger on defender
      if (
        target.hp > 0 &&
        target.hp <= Math.floor(target.maxHp / 2) &&
        target.heldItem.id === 'SITRUS_BERRY' &&
        !target.itemConsumed
      ) {
        const sHeal = Math.max(1, Math.floor(target.maxHp / 4));
        target.hp = Math.min(target.maxHp, target.hp + sHeal);
        target.itemConsumed = true;
        spawnPop(targetSide, `+${sHeal} SITRUS`, '#4ade80');
        extraNotes.push(`${target.name}'s Sitrus Berry restored ${sHeal} HP`);
      }
    }

    if (target.hp <= 0) {
      actor.koCount = (actor.koCount || 0) + 1;
    }

    appendLog(
      `${actor.name} used ${move.name}${multiTag} for ${totalDamageDealt} dmg!${effTag}${critTag}${
        extraNotes.length ? ` (${extraNotes.join('; ')})` : ''
      }`
    );

    await sleep(340);
    setHurtState(null);
    setActiveVfx(null);
    return { pNext: pCopy, eNext: eCopy };
  };

  function isCritColor(isCrit: boolean, mult: number): string {
    if (isCrit) return '#fde047';
    if (mult > 1.2) return '#fb923c';
    if (mult < 0.9) return '#94a3b8';
    return '#fecaca';
  }

  // End-of-turn Gen 4 residuals + faint/switch-out resolution
  const resolveEndOfRound = async (
    pIn: ArenaCombatant[],
    eIn: ArenaCombatant[],
    pI: number,
    eI: number
  ) => {
    let pNext = pIn.map((u) => ({ ...u }));
    let eNext = eIn.map((u) => ({ ...u }));

    const processResiduals = (side: 'P' | 'E', u: ArenaCombatant): ArenaCombatant => {
      if (u.hp <= 0) return u;
      let cur = { ...u, protected: false, flinched: false, firstTurnOut: false };

      // Shed Skin (30% status cure)
      if (cur.status !== 'NONE' && cur.ability.id === 'SHED_SKIN' && Math.random() < 0.3) {
        appendLog(`${cur.name}'s Shed Skin cured its ${cur.status}!`);
        spawnPop(side, 'SHED SKIN!', '#34d399');
        cur.status = 'NONE';
        cur.statusTurns = 0;
        cur.toxicCounter = 0;
      }

      // Leftovers +1/16
      if (cur.heldItem.id === 'LEFTOVERS' && cur.hp < cur.maxHp) {
        const heal = Math.max(1, Math.floor(cur.maxHp / 16));
        cur.hp = Math.min(cur.maxHp, cur.hp + heal);
        spawnPop(side, `+${heal} LEFTOVERS`, '#4ade80');
      }

      // Flame Orb activation
      if (cur.heldItem.id === 'FLAME_ORB' && cur.status === 'NONE') {
        cur.status = 'BRN';
        appendLog(`${cur.name} was burned by its Flame Orb!`);
        spawnPop(side, 'FLAME ORB BRN', '#fb923c');
      }

      // Burn / Poison / Toxic damage
      if (cur.status === 'BRN' || cur.status === 'PSN') {
        const tick = Math.max(1, Math.floor(cur.maxHp / 8));
        cur.hp = Math.max(0, cur.hp - tick);
        appendLog(`${cur.name} took ${tick} ${cur.status} damage!`);
        spawnPop(side, `-${tick} ${cur.status}`, cur.status === 'BRN' ? '#fb923c' : '#c084fc');
      } else if (cur.status === 'TOX') {
        const count = Math.max(1, cur.toxicCounter);
        const tick = Math.max(1, Math.floor((cur.maxHp * count) / 16));
        cur.hp = Math.max(0, cur.hp - tick);
        cur.toxicCounter = count + 1;
        appendLog(`${cur.name} took ${tick} Toxic damage!`);
        spawnPop(side, `-${tick} TOX`, '#e879f9');
      }

      // Speed Boost end-of-turn
      if (cur.hp > 0 && cur.ability.id === 'SPEED_BOOST' && cur.spdStage < 6) {
        cur.spdStage += 1;
        appendLog(`${cur.name}'s Speed Boost raised SPD (+1)!`);
        spawnPop(side, 'SPD +1', '#38bdf8');
      }

      return cur;
    };

    pNext[pI] = processResiduals('P', pNext[pI]);
    eNext[eI] = processResiduals('E', eNext[eI]);

    const pCur = pNext[pI];
    const eCur = eNext[eI];

    if (eCur && eCur.hp <= 0) {
      appendLog(`${eCur.name} fainted!`);
      try {
        playSound('defeat');
      } catch {}
      setPlayerSquad(pNext);
      setEnemySquad(eNext);
      await sleep(500);

      const nextEnemyIdx = eNext.findIndex((c) => c.hp > 0);
      if (nextEnemyIdx === -1) {
        if (round >= 7) {
          finalizeRun('VICTORY', pNext, 7);
          setBusy(false);
          return;
        }
        // Pre-generate Bout round+1 squad BEFORE entering SWAP for Factory Scouting!
        const scoutedNext = generateEnemySquadForRound(round + 1, eligiblePool);
        setNextEnemySquad(scoutedNext);
        setPhase('SWAP');
        setBusy(false);
        return;
      }

      setEnemyIdx(nextEnemyIdx);
      appendLog(`Opponent sends in ${eNext[nextEnemyIdx].name} (${eNext[nextEnemyIdx].pokemonRef})!`);
      const sw = triggerSwitchIn('E', pNext, eNext, pI, nextEnemyIdx);
      pNext = sw.pSq;
      eNext = sw.eSq;
    }

    if (pCur && pCur.hp <= 0) {
      appendLog(`${pCur.name} fainted!`);
      try {
        playSound('defeat');
      } catch {}
      setPlayerSquad(pNext);
      setEnemySquad(eNext);
      await sleep(500);

      const anyAlive = pNext.some((c) => c.hp > 0);
      if (!anyAlive) {
        finalizeRun('DEFEAT', pNext, round, eNext[enemyIdx]?.name || 'Pit Rival');
        setBusy(false);
        return;
      }
      setMustSwitch(true);
      setBusy(false);
      return;
    }

    setPlayerSquad(pNext);
    setEnemySquad(eNext);
    setBusy(false);
  };

  // ============================================================================
  // GEN 4 ENEMY FACTORY AI (SCORE MOVES BY EXPECTED DMG + IMMUNITY + HEAL)
  // ============================================================================
  const chooseEnemyMove = (ai: ArenaCombatant, foe: ArenaCombatant): ArenaMove => {
    const valid = ai.moves.filter(
      (m) =>
        (ai.movePp?.[m.id] ?? 1) > 0 &&
        (!ai.choiceLockedMoveId || ai.choiceLockedMoveId === m.id) &&
        (!m.firstTurnOnly || ai.firstTurnOut)
    );
    const pool = valid.length ? valid : ai.moves.filter((m) => (ai.movePp?.[m.id] ?? 1) > 0);
    const src = pool.length ? pool : ai.moves;

    let bestMove = src[0];
    let bestScore = -999;

    for (const m of src) {
      let score = 0;
      if (m.damageClass === 'STATUS') {
        if (m.healFraction && ai.hp / ai.maxHp < 0.45) score = 95;
        else if (m.statusEffect && foe.status === 'NONE') score = 70;
        else if (m.statChanges?.target === 'SELF' && ai.hp / ai.maxHp > 0.6) score = 62;
        else if (m.isProtect && ai.protectStreak === 0 && ai.status === 'TOX') score = 45;
        else score = 12;
      } else {
        const eff = getGen4Effectiveness(m.moveType, foe.tribe, ai.ability.id).mult;
        if (eff === 0) {
          score = -100;
        } else {
          const stab = m.moveType === ai.tribe ? (ai.ability.id === 'ADAPTABILITY' ? 2.0 : 1.5) : 1.0;
          const off = m.damageClass === 'PHYSICAL' ? ai.atk : ai.spAtk;
          const def = m.damageClass === 'PHYSICAL' ? foe.def : foe.spDef;
          const hits = m.multiHit ? 3 : 1;
          score = (m.power * hits * eff * stab * (off / Math.max(40, def))) + (m.priority > 0 ? 15 : 0);
          score *= (m.accuracy ?? 100) / 100;
        }
      }
      score += Math.random() * 14;
      if (score > bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }
    return bestMove;
  };

  const findBestEnemySwitch = (
    squad: ArenaCombatant[],
    curIdx: number,
    foe: ArenaCombatant
  ): number | null => {
    let bestIdx: number | null = null;
    let bestScore = 0;
    squad.forEach((cand, i) => {
      if (i === curIdx || cand.hp <= 0) return;
      let candScore = 0;
      for (const m of cand.moves) {
        if (m.damageClass === 'STATUS') continue;
        const eff = getGen4Effectiveness(m.moveType, foe.tribe, cand.ability.id).mult;
        candScore = Math.max(candScore, m.power * eff);
      }
      if (candScore > bestScore) {
        bestScore = candScore;
        bestIdx = i;
      }
    });
    return bestIdx;
  };

  const pActive = playerSquad[playerIdx];
  const eActive = enemySquad[enemyIdx];

  const handlePlayerMove = async (playerMove: ArenaMove) => {
    if (busy || mustSwitch || phase !== 'BATTLE' || !pActive || !eActive) return;
    if ((pActive.movePp?.[playerMove.id] ?? 0) <= 0) return;
    if (pActive.choiceLockedMoveId && pActive.choiceLockedMoveId !== playerMove.id) return;

    setBusy(true);

    // Gen 4 AI switches out before player strikes if completely walled (all valid attacks = 0x immune)
    const aiValidDamaging = eActive.moves.filter(
      (m) =>
        m.damageClass !== 'STATUS' &&
        (eActive.movePp?.[m.id] ?? 1) > 0 &&
        (!eActive.choiceLockedMoveId || eActive.choiceLockedMoveId === m.id) &&
        getGen4Effectiveness(m.moveType, pActive.tribe, eActive.ability.id).mult > 0
    );
    if (aiValidDamaging.length === 0) {
      const switchIdx = findBestEnemySwitch(enemySquad, enemyIdx, pActive);
      if (switchIdx !== null) {
        let nextEnemy = enemySquad.map((u, idx) =>
          idx === enemyIdx
            ? {
                ...u,
                choiceLockedMoveId: null,
                toxicCounter: u.status === 'TOX' ? 1 : 0,
                status: u.ability.id === 'NATURAL_CURE' ? 'NONE' : u.status,
              }
            : idx === switchIdx
              ? { ...u, firstTurnOut: true }
              : u
        );
        appendLog(
          `Opponent withdrew ${eActive.name} and sent in ${nextEnemy[switchIdx].name} (${nextEnemy[switchIdx].pokemonRef})!`
        );
        setEnemyIdx(switchIdx);
        const sw = triggerSwitchIn('E', playerSquad, nextEnemy, playerIdx, switchIdx);
        nextEnemy = sw.eSq;
        const swPlayer = sw.pSq;
        setPlayerSquad(swPlayer);
        setEnemySquad(nextEnemy);
        await sleep(360);
        const mid = await executeSingleAction(
          'P',
          playerMove,
          swPlayer,
          nextEnemy,
          playerIdx,
          switchIdx,
          null
        );
        await resolveEndOfRound(mid.pNext, mid.eNext, playerIdx, switchIdx);
        return;
      }
    }

    const enemyMove = chooseEnemyMove(eActive, pActive);

    const pPrio = playerMove.priority ?? 0;
    const ePrio = enemyMove.priority ?? 0;
    const pEffSpd = effectiveSpeed(pActive);
    const eEffSpd = effectiveSpeed(eActive);

    const playerFirst =
      pPrio !== ePrio
        ? pPrio > ePrio
        : pEffSpd !== eEffSpd
          ? pEffSpd > eEffSpd
          : Math.random() < 0.5;

    if (playerFirst) {
      const mid = await executeSingleAction(
        'P',
        playerMove,
        playerSquad,
        enemySquad,
        playerIdx,
        enemyIdx,
        enemyMove
      );
      if (mid.eNext[enemyIdx].hp > 0 && mid.pNext[playerIdx].hp > 0) {
        const end = await executeSingleAction(
          'E',
          enemyMove,
          mid.pNext,
          mid.eNext,
          playerIdx,
          enemyIdx,
          playerMove
        );
        await resolveEndOfRound(end.pNext, end.eNext, playerIdx, enemyIdx);
      } else {
        await resolveEndOfRound(mid.pNext, mid.eNext, playerIdx, enemyIdx);
      }
    } else {
      const mid = await executeSingleAction(
        'E',
        enemyMove,
        playerSquad,
        enemySquad,
        playerIdx,
        enemyIdx,
        playerMove
      );
      if (mid.pNext[playerIdx].hp > 0 && mid.eNext[enemyIdx].hp > 0) {
        const end = await executeSingleAction(
          'P',
          playerMove,
          mid.pNext,
          mid.eNext,
          playerIdx,
          enemyIdx,
          enemyMove
        );
        await resolveEndOfRound(end.pNext, end.eNext, playerIdx, enemyIdx);
      } else {
        await resolveEndOfRound(mid.pNext, mid.eNext, playerIdx, enemyIdx);
      }
    }
  };

  const handleSwitchCreature = async (newIdx: number) => {
    if (busy || phase !== 'BATTLE' || newIdx === playerIdx) return;
    const nextUnit = playerSquad[newIdx];
    if (!nextUnit || nextUnit.hp <= 0) return;

    // Reset choice lock, toxic counter & Natural Cure on switching out
    let nextPlayerSquad = playerSquad.map((u, idx) =>
      idx === playerIdx
        ? {
            ...u,
            atkStage: 0,
            defStage: 0,
            spAtkStage: 0,
            spDefStage: 0,
            spdStage: 0,
            flinched: false,
            protected: false,
            protectStreak: 0,
            toxicCounter: u.status === 'TOX' ? 1 : 0,
            choiceLockedMoveId: null,
            status: u.ability.id === 'NATURAL_CURE' ? 'NONE' : u.status,
            statusTurns: u.ability.id === 'NATURAL_CURE' ? 0 : u.statusTurns,
          }
        : idx === newIdx
          ? { ...u, firstTurnOut: true }
          : u
    );

    setPlayerIdx(newIdx);
    appendLog(`${nextUnit.name} (${nextUnit.pokemonRef}) enters the pit!`);
    try {
      playSound('draw');
    } catch {}

    const sw = triggerSwitchIn('P', nextPlayerSquad, enemySquad, newIdx, enemyIdx);
    nextPlayerSquad = sw.pSq;
    const nextEnemySquad = sw.eSq;
    setPlayerSquad(nextPlayerSquad);
    setEnemySquad(nextEnemySquad);

    if (mustSwitch) {
      setMustSwitch(false);
      return;
    }

    setBusy(true);
    const enemyMove = chooseEnemyMove(nextEnemySquad[enemyIdx], nextPlayerSquad[newIdx]);
    const state = await executeSingleAction(
      'E',
      enemyMove,
      nextPlayerSquad,
      nextEnemySquad,
      newIdx,
      enemyIdx
    );
    await resolveEndOfRound(state.pNext, state.eNext, newIdx, enemyIdx);
  };

  // Omen shows Bout round on RENTAL, or NEXT round (Bout round+1) during SWAP!
  const omen = useMemo(() => {
    if (phase === 'SWAP' && nextEnemySquad) {
      return buildScoutingOmen(nextEnemySquad, round + 1);
    }
    return buildScoutingOmen(enemySquad, round);
  }, [phase, nextEnemySquad, enemySquad, round]);

  // Explicit RIGHT-FACING check (Coyote, Elk, Bullfrog, Alpha, Anubis, Moose Buck, etc.)
  const playerFacingFlip = pActive && !isRightFacingCard(pActive.card.name) ? 'scale-x-[-1]' : '';
  const enemyFacingFlip = eActive && isRightFacingCard(eActive.card.name) ? 'scale-x-[-1]' : '';

  const pFootGap = useFootGap(pActive ? getCardArtUrl(pActive.card) : undefined);
  const eFootGap = useFootGap(eActive ? getCardArtUrl(eActive.card) : undefined);

  return (
    <div className="relative w-full h-full bg-[#090506] text-[#f2e8d5] font-mono select-none overflow-hidden flex flex-col">
      <style>{`
        @keyframes arenaDamagePop {
          0% { opacity: 0; transform: translateY(10px) scale(0.72); }
          18% { opacity: 1; transform: translateY(-4px) scale(1.14); }
          75% { opacity: 1; transform: translateY(-16px) scale(1); }
          100% { opacity: 0; transform: translateY(-26px) scale(0.95); }
        }
        @keyframes arenaMultiJab {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(22px, -8px) scale(1.06); }
          40% { transform: translate(4px, -2px) scale(1.02); }
          65% { transform: translate(26px, -10px) scale(1.08); }
        }
        @keyframes arenaMultiJabEnemy {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-22px, 8px) scale(1.06); }
          40% { transform: translate(-4px, 2px) scale(1.02); }
          65% { transform: translate(-26px, 10px) scale(1.08); }
        }
        @keyframes arenaBuffPulse {
          0% { transform: translateY(0) scale(1); filter: brightness(1); }
          45% { transform: translateY(-10px) scale(1.08); filter: brightness(1.4) drop-shadow(0 0 18px rgba(250,204,21,0.8)); }
          100% { transform: translateY(0) scale(1); filter: brightness(1); }
        }
        @keyframes arenaSlashSweep {
          0% { opacity: 0; transform: scale(0.6) rotate(-18deg); }
          35% { opacity: 1; transform: scale(1.08) rotate(0deg); }
          100% { opacity: 0; transform: scale(1.2) rotate(8deg); }
        }
        @keyframes arenaRingExpand {
          0% { opacity: 0.9; transform: scale(0.45); }
          100% { opacity: 0; transform: scale(1.55); }
        }
        @keyframes arenaSummon {
          0% { opacity: 0; transform: translateY(-42px) scale(1.15); filter: brightness(2.2); }
          60% { opacity: 1; transform: translateY(6px) scale(0.98); filter: brightness(1.25); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: brightness(1); }
        }
        @keyframes arenaFaint {
          0% { opacity: 1; transform: translateY(0) scale(1); }
          100% { opacity: 0; transform: translateY(28px) scale(0.82); filter: grayscale(1); }
        }
        @keyframes arenaBanner {
          0% { opacity: 0; transform: translateX(-60px); }
          18% { opacity: 1; transform: translateX(0); }
          78% { opacity: 1; transform: translateX(0); }
          100% { opacity: 0; transform: translateX(60px); }
        }
        @keyframes arenaIdle {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.03); }
        }
        @keyframes arenaShutterTop {
          0% { transform: translateY(0); }
          65% { transform: translateY(0); }
          100% { transform: translateY(-105%); }
        }
        @keyframes arenaShutterBot {
          0% { transform: translateY(0); }
          65% { transform: translateY(0); }
          100% { transform: translateY(105%); }
        }
      `}</style>

      {/* Background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `url(${getBackgroundUrl(round >= 7 ? 'finalboss' : `battle${((round - 1) % 4) + 1}`)})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(107,15,18,0.34) 0%, rgba(29,4,5,0.62) 55%, rgba(6,3,4,0.9) 100%)',
        }}
      />

      {/* CHEEKY GEN 4 FRONTIER SHUTTER INTRO TRANSITION */}
      {showIntro && (
        <div
          onClick={() => setShowIntro(false)}
          className="fixed inset-0 z-50 cursor-pointer flex items-center justify-center overflow-hidden"
        >
          <div
            style={{ animation: 'arenaShutterTop 1.75s cubic-bezier(0.7, 0, 0.3, 1) forwards' }}
            className="absolute top-0 inset-x-0 h-1/2 bg-gradient-to-b from-[#070405] to-[#1d090b] border-b-2 border-[#f4d78b]/85 flex flex-col items-center justify-end pb-5"
          >
            <div className="text-[11px] font-['Cinzel',_serif] font-black uppercase tracking-[0.38em] text-[#e2be7d]">
              ◆ Battle Frontier Annex · DPPt / HGSS Rules ◆
            </div>
            <h1 className="font-['Cinzel',_serif] text-4xl font-black uppercase tracking-[0.24em] text-[#fef0c7] mt-1">
              Battle Factory
            </h1>
          </div>
          <div
            style={{ animation: 'arenaShutterBot 1.75s cubic-bezier(0.7, 0, 0.3, 1) forwards' }}
            className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-[#070405] to-[#170709] border-t-2 border-[#f4d78b]/85 flex flex-col items-center justify-start pt-5 px-6 text-center"
          >
            <p className="max-w-2xl text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-amber-200">
              {introQuip}
            </p>
            <span className="mt-4 text-[10px] uppercase tracking-[0.26em] text-stone-400">
              Click or press any key to skip inspection
            </span>
          </div>
        </div>
      )}

      {phase === 'BATTLE' && !showIntro && (
        <div
          key={`bout-${round}`}
          className="absolute top-[212px] inset-x-0 z-30 pointer-events-none flex justify-center"
          style={{ animation: 'arenaBanner 1.5s ease-out forwards' }}
        >
          <div className="px-10 py-3 bg-[#0b0607]/90 border-y-2 border-[#f4d78b]/85 font-['Cinzel',_serif] text-3xl font-black uppercase tracking-[0.22em] text-[#f5e6c8]">
            {round >= 7 ? 'Bout 7 · Pit Sovereign' : `Bout ${round} / 7`}
          </div>
        </div>
      )}

      {/* TOP HUD BAR */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-4 py-1.5 bg-[#0d0708]/96 border-b border-[#6e4631]/85 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0">
            <div className="text-[10px] uppercase tracking-[0.18em] text-[#c49a5c] whitespace-nowrap">
              Gen 4 Battle Factory · Lv.50 · Bout {round}/7 · Trades {swapsMade} (IV {computePlayerIvForTrades(swapsMade)})
            </div>
            <h2 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.16em] text-[#f5e6c8] leading-tight">
              Sacrificial Pit
            </h2>
          </div>

          <div className="hidden xl:flex items-center gap-1 px-2.5 py-1 bg-[#140a0b] border border-[#4a282a] text-[10px] shrink-0">
            <span className="text-amber-300 font-bold">2x/½x/0x</span>
            <span className="text-[#9e8a74]">·</span>
            <span className="text-[#d6c5ad]">Record Best: {records.bestStreak}/7 · Wins: {records.totalWins}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowTypeChart(true)}
            className="px-2.5 py-1 bg-[#1b120d] hover:bg-[#2a1c14] border border-[#b08749]/85 hover:border-[#f4d78b] text-[11px] whitespace-nowrap font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em] text-[#f3dfb8] cursor-pointer"
          >
            Type Matrix
          </button>
          <button
            type="button"
            onClick={() => {
              setRecords(loadFactoryRecords());
              setShowHallOfFame(true);
            }}
            className="px-2.5 py-1 bg-[#17110d] hover:bg-[#261b14] border border-amber-600/80 hover:border-amber-300 text-[11px] whitespace-nowrap font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em] text-amber-200 cursor-pointer"
          >
            Hall of Fame
          </button>
          <button
            type="button"
            onClick={resetFactoryStreak}
            className="px-2.5 py-1 bg-[#190c0e] hover:bg-[#291316] border border-red-900/80 hover:border-red-500 text-[11px] whitespace-nowrap font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em] text-red-200 cursor-pointer"
          >
            New Run
          </button>
          <button
            type="button"
            onClick={() => (phase === 'STREAK_END' ? onExit() : setConfirmExit(true))}
            className="px-2.5 py-1 bg-[#110c0e] hover:bg-[#1e1518] border border-stone-700 hover:border-stone-400 text-[11px] whitespace-nowrap font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em] text-stone-300 hover:text-white cursor-pointer"
          >
            Altar [ESC]
          </button>
        </div>
      </div>

      {/* =====================================================================
          PHASE 1: RENTAL DRAFT + SCOUTING OMEN + LEAD ORDER SELECTION
         ===================================================================== */}
      {phase === 'RENTAL' && (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-between px-5 py-2.5 gap-2">
          <div className="w-full max-w-7xl px-4 py-2 bg-[#12090b]/94 border-2 border-[#8c6438] shadow-[0_10px_28px_rgba(0,0,0,0.9)] flex items-center justify-between gap-4 shrink-0">
            <div>
              <div className="text-[11px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.22em] text-[#e2be7d]">
                ◆ {omen.headline} ◆
              </div>
              <div className="text-xs text-[#e5d5bc] mt-0.5">{omen.detail}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#c49a5c]">
                Pick Order Sets Lead (#1)
              </div>
              <div className="font-['Cinzel',_serif] text-lg font-black text-[#fef0c7]">
                {rentalSelected.length} / 3 Chosen
              </div>
            </div>
          </div>

          <div className="w-full max-w-7xl grid grid-cols-3 gap-2.5 my-auto">
            {rentalPool.map((card, idx) => {
              const chosenIdx = rentalSelected.indexOf(card);
              const isChosen = chosenIdx !== -1;
              const tribe = resolveArenaTribe(card);
              const badge = getTribeBadge(tribe);
              const bp = buildBlueprintForCard(card, tribe);
              const stats = computeGen4Level50Stats(bp, computePlayerIvForTrades(0), isLegendaryCreature(card));
              const ability = GEN4_ABILITIES[bp.ability];
              const item = GEN4_ITEMS[bp.heldItem];
              const tmpUnit = createCombatant(card, 'P', idx, computePlayerIvForTrades(0));
              const isCounter = omen.recommendedCounter === tribe;
              const isLeg = isLegendaryCreature(card);

              return (
                <button
                  key={`rental-${card.name}-${idx}`}
                  type="button"
                  onClick={() => {
                    try {
                      playSound('bone');
                    } catch {}
                    if (isChosen) {
                      setRentalSelected((prev) => prev.filter((c) => c !== card));
                    } else if (rentalSelected.length < 3) {
                      setRentalSelected((prev) => [...prev, card]);
                    }
                  }}
                  className={`p-2.5 border-2 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isChosen
                      ? 'bg-[#2a1712] border-[#f4d78b] shadow-[0_0_20px_rgba(244,215,139,0.28)]'
                      : isLeg
                        ? 'bg-gradient-to-b from-[#21150d] to-[#120a0b] hover:from-[#2c1c11] hover:to-[#1a0e10] border-amber-500/80'
                        : 'bg-[#110a0c]/94 hover:bg-[#1c1013] border-[#4a2b2e]'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-2.5">
                      <img
                        src={getCardArtUrl(card)}
                        alt={card.name}
                        className="w-14 h-14 object-contain [image-rendering:pixelated] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`font-['Cinzel',_serif] text-sm font-black truncate ${isLeg ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                            {isLeg ? '★ ' : ''}{getCardDisplayName(card.name)}
                          </span>
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 border shrink-0 ${
                              isChosen
                                ? 'bg-amber-950 border-amber-300 text-amber-200'
                                : 'bg-[#0b0607] border-[#593326] text-[#c49a5c]'
                            }`}
                          >
                            {isChosen ? (chosenIdx === 0 ? '#1 LEAD' : `#${chosenIdx + 1}`) : bp.pokemonRef}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span className={`px-1.5 py-0.5 border text-[9.5px] font-bold uppercase tracking-wider ${badge.pill}`}>
                            {TRIBE_ICONS[tribe]} {badge.short}
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#1b1214] border border-[#7c5c3e] text-[9.5px] font-bold text-[#f4d78b]">
                            @ {item.short}
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#140e12] border border-[#4a3236] text-[9.5px] text-[#cbb69d]">
                            {bp.nature}
                          </span>
                          {isCounter && (
                            <span className="px-1.5 py-0.5 bg-amber-950/90 border border-amber-400 text-[9px] font-bold uppercase text-amber-200">
                              2x Scout Match
                            </span>
                          )}
                        </div>

                        <div className="mt-1 text-[10.5px] text-[#e5d5bc] font-bold tabular-nums">
                          HP {stats.maxHp} · ATK {stats.atk} · DEF {stats.def} · SpA {stats.spAtk} · SpD {stats.spDef} · SPD {stats.spd}
                        </div>
                      </div>
                    </div>

                    <div className="mt-1.5 px-2 py-1 bg-[#180e10] border border-[#543438]/80 flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold text-[#f4d78b] truncate">
                        ✦ {ability.name}: <span className="font-normal text-[#bfa992]">{ability.desc}</span>
                      </span>
                    </div>
                  </div>

                  <div className="mt-1.5 pt-1.5 border-t border-[#361e20] grid grid-cols-2 gap-1">
                    {tmpUnit.moves.map((mv) => {
                      const mvBadge = getTribeBadge(mv.moveType);
                      const clsMeta = DAMAGE_CLASS_META[mv.damageClass];
                      return (
                        <div
                          key={mv.id}
                          className="text-[10.5px] font-medium text-[#e6d7c1] px-1.5 py-0.5 bg-[#0a0607]/90 border border-[#2a1719] flex items-center justify-between gap-1 min-w-0"
                        >
                          <span className="truncate" title={mv.description}>
                            {mv.name}
                          </span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <span className={`px-1 border text-[8px] font-bold ${clsMeta.badgeCls}`}>
                              {clsMeta.short}
                            </span>
                            <span className={`px-1 border text-[8px] font-bold ${mvBadge.pill}`}>
                              {mv.power > 0 ? mv.power : 'STA'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={rentalSelected.length !== 3}
            onClick={confirmRentalSquad}
            className="px-9 py-2 shrink-0 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] disabled:opacity-35 border-2 border-[#f4d78b] font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.2em] text-[#fef0c7] cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.9)]"
          >
            Enter Bout 1 With Selected Trio
          </button>
        </div>
      )}

      {/* =====================================================================
          PHASE 2: LEVEL 50 GEN 4 PIT BATTLE STAGE
         ===================================================================== */}
      {phase === 'BATTLE' && (
        <>
          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-8 py-2">
            {/* TOP ROW: Enemy Status Card (Left) + Enemy Sprite (Right, flipped if right-facing) */}
            <div className="flex items-start justify-between gap-6">
              {eActive && (
                <div className="w-[495px] p-3.5 bg-[#11090a]/94 border-2 border-[#6e3338] shadow-[0_10px_28px_rgba(0,0,0,0.92)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.12em] truncate ${eActive.isLegendary ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                        {round >= 7 ? '👑 ' : eActive.isLegendary ? '★ ' : ''}
                        {eActive.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-[#1f1012] border border-[#5e3c2c] text-[#e2be7d] font-bold shrink-0">
                        {eActive.pokemonRef}
                      </span>
                      <span className="text-xs font-bold text-red-300 shrink-0">
                        Lv.{eActive.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {enemySquad.map((c, idx) => (
                        <span
                          key={c.uid}
                          title={`${c.name} (${c.hp}/${c.maxHp})`}
                          className={`w-2.5 h-2.5 rotate-45 border ${
                            c.hp <= 0
                              ? 'bg-stone-900 border-stone-700'
                              : idx === enemyIdx
                                ? 'bg-red-500 border-red-200'
                                : 'bg-red-950 border-red-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 border text-[10.5px] font-bold uppercase tracking-wider ${getTribeBadge(eActive.tribe).pill}`}>
                        {TRIBE_ICONS[eActive.tribe]} {getTribeBadge(eActive.tribe).short}
                      </span>
                      {eActive.status !== 'NONE' && (
                        <span className={`px-1.5 py-0.5 border text-[10px] font-black ${STATUS_BADGE[eActive.status].cls}`}>
                          {STATUS_BADGE[eActive.status].label}
                        </span>
                      )}
                      <span className="px-1.5 py-0.5 bg-[#1a1012] border border-[#6e5238] text-[10px] text-[#f4d78b]">
                        @ {eActive.itemConsumed ? `${eActive.heldItem.short} (Used)` : eActive.heldItem.short}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 text-[10px]">
                      {getWeaknessesOf(eActive.tribe).map((w) => (
                        <span key={w} className="px-1.5 py-0.5 bg-amber-950/75 border border-amber-700/70 text-amber-200">
                          2x: {TRIBE_ICONS[w]} {getTribeBadge(w).short.slice(0, 3)}
                        </span>
                      ))}
                      {getImmunitiesOf(eActive.tribe).map((im) => (
                        <span key={im} className="px-1.5 py-0.5 bg-stone-900 border border-stone-600 text-stone-300">
                          0x: {getTribeBadge(im).short.slice(0, 3)}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-3.5 bg-[#1a0b0c] border border-[#4a2326] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.max(0, (eActive.hp / eActive.maxHp) * 100)}%`,
                          background:
                            eActive.hp / eActive.maxHp > 0.5
                              ? 'linear-gradient(90deg, #991b1b, #ef4444)'
                              : eActive.hp / eActive.maxHp > 0.25
                                ? 'linear-gradient(90deg, #b45309, #f59e0b)'
                                : 'linear-gradient(90deg, #7f1d1d, #f87171)',
                        }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#f5e6c8] tabular-nums shrink-0">
                      {eActive.hp} / {eActive.maxHp}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#bfa992]">
                    <span className="tabular-nums">
                      ATK {eActive.atk} · DEF {eActive.def} · SpA {eActive.spAtk} · SpD {eActive.spDef} · SPD {effectiveSpeed(eActive)}
                    </span>
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => setInspectEnemyAbility((v) => !v)}
                        onMouseEnter={() => setInspectEnemyAbility(true)}
                        onMouseLeave={() => setInspectEnemyAbility(false)}
                        className="px-1.5 py-0.5 bg-[#1a0d0f] hover:bg-[#2a1316] border border-red-800/75 text-red-300 font-bold cursor-pointer"
                      >
                        ✦ {eActive.ability.name}
                      </button>
                      {inspectEnemyAbility && (
                        <div className="absolute right-0 top-full mt-1 z-50 w-64 p-2.5 bg-[#12090b]/98 border border-[#9e4747] shadow-[0_12px_28px_rgba(0,0,0,0.95)] text-left pointer-events-none">
                          <div className="text-[10px] font-['Cinzel',_serif] font-black uppercase tracking-wider text-red-300">
                            ✦ {eActive.ability.name} · {eActive.nature.name}
                          </div>
                          <div className="mt-1 text-[11px] text-[#f2e8d5] leading-snug">
                            {eActive.ability.desc}
                          </div>
                          <div className="mt-1 text-[10px] text-amber-200 leading-snug">
                            Item: {eActive.heldItem.name} — {eActive.heldItem.desc}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {(eActive.atkStage !== 0 ||
                    eActive.defStage !== 0 ||
                    eActive.spAtkStage !== 0 ||
                    eActive.spDefStage !== 0 ||
                    eActive.spdStage !== 0) && (
                    <div className="mt-1 flex flex-wrap gap-1 text-[9px] uppercase tracking-wider">
                      {STAGE_KEYS.map(([, label, field]) =>
                        eActive[field] !== 0 ? (
                          <span key={label} className="px-1.5 py-0.5 bg-[#1c1113] border border-amber-700/70 text-amber-200">
                            {label} {eActive[field] > 0 ? `+${eActive[field]}` : eActive[field]}
                          </span>
                        ) : null
                      )}
                    </div>
                  )}
                </div>
              )}

              {eActive && (
                <div className="relative flex flex-col items-center justify-center mr-12 mt-1">
                  {pops
                    .filter((p) => p.side === 'E')
                    .map((p) => (
                      <div
                        key={p.id}
                        style={{
                          color: p.color,
                          animation: 'arenaDamagePop 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                          textShadow:
                            '0 3px 0 #000, 0 -2px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 6px 16px rgba(0,0,0,0.98)',
                        }}
                        className="absolute top-11 z-30 whitespace-nowrap font-['Cinzel',_serif] text-2xl font-black uppercase tracking-wide pointer-events-none"
                      >
                        {p.text}
                      </div>
                    ))}

                  {hurtState?.side === 'E' && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                      <svg viewBox="0 0 120 120" className="w-36 h-36" style={{ animation: 'arenaSlashSweep 0.34s ease-out forwards' }}>
                        <path d="M 16 98 Q 60 52 104 20" fill="none" stroke="#fef2f2" strokeWidth="6" strokeLinecap="round" />
                        <path d="M 24 106 Q 66 60 108 30" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                      </svg>
                    </div>
                  )}

                  <div
                    style={
                      activeVfx?.side === 'E' && activeVfx.category === 'MULTI'
                        ? { animation: 'arenaMultiJabEnemy 0.32s ease-in-out' }
                        : activeVfx?.side === 'E' && activeVfx.category === 'BUFF'
                          ? { animation: 'arenaBuffPulse 0.5s ease-out' }
                          : undefined
                    }
                    className={`transition-transform duration-150 ${
                      activeVfx?.side === 'E' && (activeVfx.category === 'STRIKE' || activeVfx.category === 'DRAIN')
                        ? '-translate-x-12 translate-y-4 scale-105'
                        : ''
                    } ${hurtState?.side === 'E' ? 'brightness-200 contrast-150 translate-x-4 -rotate-3' : ''}`}
                  >
                    <div
                      key={eActive.uid}
                      style={{
                        position: 'relative',
                        top: eFootGap,
                        animation: eActive.hp > 0 ? 'arenaSummon 0.55s ease-out' : 'arenaFaint 0.65s ease-in forwards',
                      }}
                    >
                      <div style={{ transformOrigin: '50% 100%', animation: eActive.hp > 0 ? 'arenaIdle 3.7s ease-in-out -1.4s infinite' : undefined }}>
                        <img
                          src={getCardArtUrl(eActive.card)}
                          alt={eActive.name}
                          data-card-name={eActive.card.name}
                          data-facing-flip={enemyFacingFlip ? 'true' : 'false'}
                          draggable={false}
                          className={`w-48 h-48 object-contain [image-rendering:pixelated] ${enemyFacingFlip}`}
                          style={{
                            filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.95)) drop-shadow(0 0 8px rgba(220,38,38,0.28))',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="w-56 h-7 -mt-3 rounded-[100%] bg-gradient-to-b from-[#2b2427] to-[#120e10] border border-[#54464b]/80 shadow-[0_10px_24px_rgba(0,0,0,0.95)]" />
                </div>
              )}
            </div>

            {/* BOTTOM ROW: Player Sprite (Left, flipped if left-facing) + Player Status Box (Right) */}
            <div className="flex items-end justify-between gap-6 -mt-12">
              {pActive && (
                <div className="relative flex flex-col items-center justify-center ml-12 mb-1">
                  {pops
                    .filter((p) => p.side === 'P')
                    .map((p) => (
                      <div
                        key={p.id}
                        style={{
                          color: p.color,
                          animation: 'arenaDamagePop 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                          textShadow:
                            '0 3px 0 #000, 0 -2px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 6px 16px rgba(0,0,0,0.98)',
                        }}
                        className="absolute top-11 z-30 whitespace-nowrap font-['Cinzel',_serif] text-2xl font-black uppercase tracking-wide pointer-events-none"
                      >
                        {p.text}
                      </div>
                    ))}

                  {hurtState?.side === 'P' && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                      <svg viewBox="0 0 120 120" className="w-36 h-36" style={{ animation: 'arenaSlashSweep 0.34s ease-out forwards' }}>
                        <path d="M 104 98 Q 60 52 16 20" fill="none" stroke="#fef2f2" strokeWidth="6" strokeLinecap="round" />
                        <path d="M 96 106 Q 54 60 12 30" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
                      </svg>
                    </div>
                  )}

                  <div
                    style={
                      activeVfx?.side === 'P' && activeVfx.category === 'MULTI'
                        ? { animation: 'arenaMultiJab 0.32s ease-in-out' }
                        : activeVfx?.side === 'P' && activeVfx.category === 'BUFF'
                          ? { animation: 'arenaBuffPulse 0.5s ease-out' }
                          : undefined
                    }
                    className={`transition-transform duration-150 ${
                      activeVfx?.side === 'P' && (activeVfx.category === 'STRIKE' || activeVfx.category === 'DRAIN')
                        ? 'translate-x-14 -translate-y-4 scale-105'
                        : ''
                    } ${hurtState?.side === 'P' ? 'brightness-200 contrast-150 -translate-x-4 rotate-3' : ''}`}
                  >
                    <div
                      key={pActive.uid}
                      style={{
                        position: 'relative',
                        top: pFootGap,
                        animation: pActive.hp > 0 ? 'arenaSummon 0.55s ease-out' : 'arenaFaint 0.65s ease-in forwards',
                      }}
                    >
                      <div style={{ transformOrigin: '50% 100%', animation: pActive.hp > 0 ? 'arenaIdle 2.9s ease-in-out infinite' : undefined }}>
                        <img
                          src={getCardArtUrl(pActive.card)}
                          alt={pActive.name}
                          data-card-name={pActive.card.name}
                          data-facing-flip={playerFacingFlip ? 'true' : 'false'}
                          draggable={false}
                          className={`w-44 h-44 object-contain [image-rendering:pixelated] ${playerFacingFlip}`}
                          style={{
                            filter: 'drop-shadow(0 14px 20px rgba(0,0,0,0.96)) drop-shadow(0 0 8px rgba(226,190,125,0.22))',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="w-52 h-7 -mt-2 rounded-[100%] bg-gradient-to-b from-[#332722] to-[#140e0c] border border-[#755943]/80 shadow-[0_12px_26px_rgba(0,0,0,0.95)]" />
                </div>
              )}

              {pActive && (
                <div className="w-[505px] px-4 py-2.5 mb-1 bg-[#120b0a]/94 border-2 border-[#8c6438] shadow-[0_10px_28px_rgba(0,0,0,0.92)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.12em] truncate ${pActive.isLegendary ? 'text-amber-300' : 'text-[#f7ebd4]'}`}>
                        {pActive.isLegendary ? '★ ' : ''}{pActive.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-[#1d130e] border border-[#7c5c3e] text-[#f4d78b] font-bold shrink-0">
                        {pActive.pokemonRef}
                      </span>
                      <span className="text-xs font-bold text-amber-300 shrink-0">
                        Lv.{pActive.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {playerSquad.map((c, idx) => (
                        <span
                          key={c.uid}
                          className={`w-2.5 h-2.5 rotate-45 border ${
                            c.hp <= 0
                              ? 'bg-stone-900 border-stone-700'
                              : idx === playerIdx
                                ? 'bg-amber-400 border-amber-100'
                                : 'bg-amber-950 border-amber-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 border text-[10.5px] font-bold uppercase tracking-wider ${getTribeBadge(pActive.tribe).pill}`}>
                        {TRIBE_ICONS[pActive.tribe]} {getTribeBadge(pActive.tribe).short}
                      </span>
                      {pActive.status !== 'NONE' && (
                        <span className={`px-1.5 py-0.5 border text-[10px] font-black ${STATUS_BADGE[pActive.status].cls}`}>
                          {STATUS_BADGE[pActive.status].label}
                        </span>
                      )}
                      <span
                        title={pActive.heldItem.desc}
                        className="px-1.5 py-0.5 bg-[#1b1214] border border-[#8c6438] text-[10px] font-bold text-[#f4d78b]"
                      >
                        @ {pActive.itemConsumed ? `${pActive.heldItem.name} (Used)` : pActive.heldItem.name}
                      </span>
                      {pActive.choiceLockedMoveId && (
                        <span className="px-1.5 py-0.5 bg-red-950 border border-red-400 text-[9.5px] font-black text-red-200">
                          LOCKED
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#cbb69d]">
                      {pActive.nature.name} · IV {pActive.ivTier}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-3.5 bg-[#1a100c] border border-[#59402b] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.max(0, (pActive.hp / pActive.maxHp) * 100)}%`,
                          background:
                            pActive.hp / pActive.maxHp > 0.5
                              ? 'linear-gradient(90deg, #b45309, #f59e0b)'
                              : pActive.hp / pActive.maxHp > 0.25
                                ? 'linear-gradient(90deg, #c2410c, #fb923c)'
                                : 'linear-gradient(90deg, #991b1b, #ef4444)',
                        }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#fef0c7] tabular-nums shrink-0">
                      {pActive.hp} / {pActive.maxHp}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#d6c2a5]">
                    <span className="tabular-nums">
                      ATK {pActive.atk} · DEF {pActive.def} · SpA {pActive.spAtk} · SpD {pActive.spDef} · SPD {effectiveSpeed(pActive)}
                    </span>
                    <span className="text-[#f4d78b] font-bold" title={pActive.ability.desc}>
                      ✦ {pActive.ability.name}
                    </span>
                  </div>
                  <div className="text-[10.5px] text-[#a8947c] truncate">
                    {pActive.ability.desc}
                  </div>

                  {(pActive.atkStage !== 0 ||
                    pActive.defStage !== 0 ||
                    pActive.spAtkStage !== 0 ||
                    pActive.spDefStage !== 0 ||
                    pActive.spdStage !== 0) && (
                    <div className="mt-1 flex flex-wrap gap-1 text-[9px] uppercase tracking-wider">
                      {STAGE_KEYS.map(([, label, field]) =>
                        pActive[field] !== 0 ? (
                          <span key={label} className="px-1.5 py-0.5 bg-[#1c1310] border border-amber-700/70 text-amber-300">
                            {label} {pActive[field] > 0 ? `+${pActive[field]}` : pActive[field]}
                          </span>
                        ) : null
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM COMMAND DECK */}
          <div className="relative z-20 h-[228px] shrink-0 overflow-hidden bg-[#0b0607]/96 border-t-2 border-[#6e4631]/85 px-5 py-2.5 grid grid-cols-12 gap-3.5">
            <div className="col-span-6 grid grid-cols-2 grid-rows-2 gap-2 min-h-0">
              {pActive?.moves.map((mv) => {
                const eff =
                  mv.damageClass !== 'STATUS' && eActive
                    ? getGen4Effectiveness(mv.moveType, eActive.tribe, pActive.ability.id)
                    : { mult: 1.0, label: 'STATUS' };
                const typeStyle = getTribeBadge(mv.moveType);
                const classMeta = DAMAGE_CLASS_META[mv.damageClass];
                const isStab = mv.damageClass !== 'STATUS' && mv.moveType === pActive.tribe;
                const isChoiceLockedOut = Boolean(
                  pActive.choiceLockedMoveId && pActive.choiceLockedMoveId !== mv.id
                );

                return (
                  <button
                    key={mv.id}
                    type="button"
                    disabled={
                      busy ||
                      mustSwitch ||
                      isChoiceLockedOut ||
                      (pActive.movePp?.[mv.id] ?? 1) <= 0
                    }
                    onClick={() => handlePlayerMove(mv)}
                    className="text-left px-3 py-1.5 bg-[#160c0e] hover:bg-[#241215] disabled:opacity-40 border-2 border-[#5e3135]/85 hover:border-[#e2be7d] transition-colors cursor-pointer flex flex-col justify-between min-h-0 overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="font-['Cinzel',_serif] text-[12px] font-black uppercase tracking-[0.03em] text-[#f5e6c8] truncate">
                          {mv.name}
                        </span>
                        <span className="shrink-0 text-[10px] font-bold text-[#c9a66b]">
                          {pActive.movePp?.[mv.id] ?? 0}/{getMoveTotalPp(mv)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`px-1.5 py-0.5 border text-[9px] font-black uppercase ${classMeta.badgeCls}`}>
                          {classMeta.short}
                        </span>
                        <span className={`px-1.5 py-0.5 border text-[9px] font-bold uppercase ${typeStyle.pill}`}>
                          {TRIBE_ICONS[mv.moveType]} {typeStyle.short}
                        </span>
                      </div>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-1.5 text-[10.5px]">
                      <span className="text-[#d6c2a5] flex items-center gap-1.5">
                        <span>
                          {mv.power > 0
                            ? `BP ${mv.power}${mv.multiHit ? `×${mv.multiHit[0]}–${mv.multiHit[1]}` : ''} · ${mv.accuracy === null ? '∞' : `${mv.accuracy}%`}${isStab ? ' · STAB' : ''}`
                            : `${mv.accuracy === null ? '100%' : `${mv.accuracy}%`} · STANCE`}
                        </span>
                        {mv.priority > 0 && (
                          <span className="px-1 border border-sky-400/70 bg-sky-950/70 text-sky-200 text-[9px] font-black">
                            +{mv.priority} PRIO
                          </span>
                        )}
                      </span>

                      {mv.damageClass !== 'STATUS' ? (
                        <span
                          className={`font-bold px-1.5 border text-[10px] ${
                            eff.mult === 0
                              ? 'text-slate-400 border-slate-600 bg-slate-950/80'
                              : eff.mult > 1.1
                                ? 'text-amber-300 border-amber-500/80 bg-amber-950/60'
                                : eff.mult < 0.9
                                  ? 'text-stone-400 border-stone-700 bg-stone-900/70'
                                  : 'text-[#bfa992] border-[#3d2426]'
                          }`}
                        >
                          {eff.label}
                        </span>
                      ) : (
                        <span className="text-emerald-300/85 font-bold text-[10px]">STATUS</span>
                      )}
                    </div>

                    <div className="text-[10px] text-[#a8947c] leading-tight line-clamp-1 mt-0.5">
                      {isChoiceLockedOut
                        ? `Choice locked into ${pActive.moves.find((x) => x.id === pActive.choiceLockedMoveId)?.name || 'move'} — switch to reset!`
                        : mv.description}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Squad Bench */}
            <div className="col-span-3 min-h-0 h-full flex flex-col justify-between bg-[#0f0809] border border-[#3d2224] p-2.5 overflow-hidden">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-[#e2be7d] mb-1">
                {mustSwitch ? 'Choose Next Vessel!' : 'Squad Vessels'}
              </div>
              <div className="flex flex-col gap-1">
                {playerSquad.map((c, idx) => {
                  const isCurrent = idx === playerIdx;
                  const isDead = c.hp <= 0;
                  const bStyle = getTribeBadge(c.tribe);
                  return (
                    <button
                      key={c.uid}
                      type="button"
                      disabled={busy || isCurrent || isDead}
                      onClick={() => handleSwitchCreature(idx)}
                      className={`px-2 py-1.5 text-left border text-xs flex items-center justify-between gap-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                        isCurrent
                          ? 'bg-[#241612] border-[#c49a5c] text-[#fef0c7] font-bold'
                          : isDead
                            ? 'bg-[#0a0707] border-stone-900 text-stone-600 line-through'
                            : 'bg-[#140b0c] hover:bg-[#221215] border-[#47292b] text-[#e0d0b8]'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1 min-w-0">
                        <span className={`px-1 border text-[8px] shrink-0 ${bStyle.pill}`}>
                          {TRIBE_ICONS[c.tribe]}
                        </span>
                        <span className="truncate">{c.name}</span>
                        {c.status !== 'NONE' && (
                          <span className={`px-1 border text-[8px] shrink-0 ${STATUS_BADGE[c.status].cls}`}>
                            {c.status}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-bold tabular-nums shrink-0">
                        {c.hp}/{c.maxHp}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chronicle */}
            <div className="col-span-3 min-h-0 h-full bg-[#090506] border border-[#361e20] p-2.5 flex flex-col overflow-hidden">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-red-400/90 mb-1">
                Ritual Chronicle
              </div>
              <div className="flex-1 min-h-0 pr-1 space-y-1 overflow-y-auto text-[11px] leading-snug text-[#d8c7ae]">
                {battleLog.map((line, i) => (
                  <div key={i} className={i === 0 ? 'text-[#fef0c7] font-bold' : 'opacity-75'}>
                    › {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          PHASE 3: BATTLE FACTORY SWAP (WITH NEXT-BOUT SCOUTING OMEN + LEAD PICK)
         ===================================================================== */}
      {phase === 'SWAP' && (
        <div className="relative z-20 flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center px-6 py-3 gap-3">
          <div className="w-full max-w-5xl px-4 py-2 bg-[#12090b]/94 border-2 border-[#8c6438] shadow-[0_10px_28px_rgba(0,0,0,0.9)] flex items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.22em] text-[#e2be7d]">
                ◆ Bout {round} Cleared · {omen.headline} ◆
              </div>
              <div className="text-xs text-[#e5d5bc] mt-0.5">{omen.detail}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                Trade Bonus
              </div>
              <div className="text-xs font-bold text-[#fef0c7]">
                Next Claim: IV {computePlayerIvForTrades(swapsMade + 1)}
              </div>
            </div>
          </div>

          <div className="w-full max-w-5xl grid grid-cols-2 gap-5">
            <div className="p-3.5 bg-[#110a0b]/94 border border-[#6e5238]/90">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-amber-300 mb-2">
                Your Squad (Select 1 to Surrender · Or Set Lead)
              </div>
              <div className="space-y-2">
                {playerSquad.map((unit, idx) => {
                  const selected = swapGiveIdx === idx;
                  const badge = getTribeBadge(unit.tribe);
                  const flipRight = !isRightFacingCard(unit.card.name) ? 'scale-x-[-1]' : '';
                  return (
                    <div
                      key={unit.uid}
                      className={`p-2 border transition-colors flex items-center gap-2.5 ${
                        selected
                          ? 'bg-[#2a1713] border-[#f4d78b]'
                          : 'bg-[#160d0e] border-[#452a2c]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSwapGiveIdx(selected ? null : idx)}
                        className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <img
                          src={getCardArtUrl(unit.card)}
                          alt={unit.name}
                          className={`w-12 h-12 object-contain [image-rendering:pixelated] shrink-0 ${flipRight}`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`font-['Cinzel',_serif] text-sm font-bold truncate ${unit.isLegendary ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                              {idx === 0 ? '★ LEAD · ' : ''}{unit.name} ({unit.pokemonRef})
                            </span>
                            <span className={`px-1.5 py-0.5 border text-[8.5px] font-bold shrink-0 ${badge.pill}`}>
                              {TRIBE_ICONS[unit.tribe]} {badge.short}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#d6c2a5] mt-0.5 tabular-nums">
                            HP {unit.maxHp} · ATK {unit.atk} · SpA {unit.spAtk} · SPD {unit.spd} · @{unit.heldItem.short}
                          </div>
                          <div className="text-[10.5px] text-[#f4d78b] truncate">
                            ✦ {unit.ability.name} · {unit.moves.map((m) => m.name).join(' / ')}
                          </div>
                        </div>
                      </button>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSetLead(idx)}
                          className="px-2 py-1 bg-[#1e1214] hover:bg-[#311c20] border border-[#8c6438] text-[9.5px] font-bold uppercase text-amber-200 cursor-pointer shrink-0"
                        >
                          Make Lead
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 bg-[#110809]/94 border border-red-900/85">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-red-400 mb-2">
                Vanquished Foes (Claim 1 at IV {computePlayerIvForTrades(swapsMade + 1)})
              </div>
              <div className="space-y-2">
                {enemySquad.map((unit, idx) => {
                  const selected = swapTakeIdx === idx;
                  const badge = getTribeBadge(unit.tribe);
                  const flipLeft = isRightFacingCard(unit.card.name) ? 'scale-x-[-1]' : '';
                  return (
                    <button
                      key={unit.uid}
                      type="button"
                      onClick={() => setSwapTakeIdx(selected ? null : idx)}
                      className={`w-full p-2 border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2b1114] border-red-400'
                          : 'bg-[#150a0c] hover:bg-[#211013] border-[#472427]'
                      }`}
                    >
                      <img
                        src={getCardArtUrl(unit.card)}
                        alt={unit.name}
                        className={`w-12 h-12 object-contain [image-rendering:pixelated] shrink-0 ${flipLeft}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-['Cinzel',_serif] text-sm font-bold truncate ${unit.isLegendary ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                            {unit.name} ({unit.pokemonRef})
                          </span>
                          <span className={`px-1.5 py-0.5 border text-[8.5px] font-bold shrink-0 ${badge.pill}`}>
                            {TRIBE_ICONS[unit.tribe]} {badge.short}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#d6c2a5] mt-0.5 tabular-nums">
                          HP {unit.maxHp} · ATK {unit.atk} · SpA {unit.spAtk} · SPD {unit.spd} · @{unit.heldItem.short}
                        </div>
                        <div className="text-[10.5px] text-red-300 truncate">
                          ✦ {unit.ability.name} · {unit.moves.map((m) => m.name).join(' / ')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={swapGiveIdx === null || swapTakeIdx === null}
              onClick={handleConfirmSwap}
              className="px-7 py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] disabled:opacity-35 border-2 border-[#f4d78b] font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
            >
              Confirm Trade &amp; Enter Bout {round + 1}
            </button>
            <button
              type="button"
              onClick={() => advanceToNextBout(playerSquad)}
              className="px-6 py-2.5 bg-[#120c0e] hover:bg-[#1e1518] border-2 border-stone-600 hover:border-stone-300 font-['Cinzel',_serif] text-sm font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
            >
              Keep Trio → Bout {round + 1}
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          PHASE 4: RICH VICTORY / DEFEAT SUMMARY + HALL OF FAME TRIGGER
         ===================================================================== */}
      {phase === 'STREAK_END' && streakResult && (
        <div className="absolute inset-0 z-40 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-4">
          <RitualReliquaryShell
            variant={streakResult === 'VICTORY' ? 'crimson' : 'obsidian'}
            className="w-full max-w-3xl p-6 text-center"
          >
            <div className="relative z-10">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.3em] text-[#e2be7d]">
                {streakResult === 'VICTORY'
                  ? '◆ Factory Head Defeated · Inducted Into Hall of Fame ◆'
                  : `◆ Streak Severed at Bout ${round} / 7 ◆`}
              </div>
              {streakResult === 'VICTORY' && vizierWinStage !== null && (
                <div className="mt-3 mb-2 text-left font-mono bg-[#05090e]/95 border border-[#1e293b] border-l-2 border-l-[#22d3ee] px-3.5 py-2.5 shadow-[0_0_18px_rgba(34,211,238,0.12)]">
                  <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.22em] text-[#22d3ee]">
                    <span>// UNCATALOGED PACKET // HANDSHAKE LEAK 0{vizierWinStage}/07</span>
                    <span className="text-[#f87171]">TRUNCATED</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[#cbd5e1]">
                    {VIZIER_TRANSMISSIONS[vizierWinStage - 1]}
                    <span className="inline-block ml-1 text-[#22d3ee] animate-pulse">▌</span>
                  </p>
                </div>
              )}
              <h3 className="font-['Cinzel',_serif] text-2xl font-black uppercase tracking-[0.2em] text-[#f5e6c8] mt-1">
                {streakResult === 'VICTORY' ? 'Battle Factory Sovereign' : 'Run Terminated'}
              </h3>
              <p className="text-xs text-[#cbb69d] mt-1">
                {streakResult === 'VICTORY'
                  ? `All 7 Factory trials cleared across ${swapsMade} vessel trade${swapsMade === 1 ? '' : 's'}!`
                  : `Fell to ${fallenToName || 'Pit Rival'} during Bout ${round} after ${swapsMade} trade${swapsMade === 1 ? '' : 's'}.`}
              </p>

              {/* Final Trio Lineup */}
              <div className="mt-4 grid grid-cols-3 gap-2.5 text-left">
                {playerSquad.map((u) => (
                  <div key={u.uid} className="p-2.5 bg-[#140c0d] border border-[#6e5238] flex items-center gap-2.5">
                    <img
                      src={getCardArtUrl(u.card)}
                      alt={u.name}
                      className="w-12 h-12 object-contain [image-rendering:pixelated] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-['Cinzel',_serif] text-xs font-bold text-[#fef0c7] truncate">
                        {u.name}
                      </div>
                      <div className="text-[10px] text-amber-300 truncate">{u.pokemonRef} · @{u.heldItem.short}</div>
                      <div className="text-[10px] text-[#bfa992]">KOs: {u.koCount || 0} · {u.ability.name}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Run History Preview */}
              {records.runHistory.length > 0 && (
                <div className="mt-4 p-2.5 bg-[#0b0607] border border-[#4a2b2e] text-left">
                  <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-[#c49a5c] mb-1.5">
                    Recent Factory Runs ({records.totalWins}W / {records.totalRuns} Runs · Best {records.bestStreak}/7)
                  </div>
                  <div className="space-y-1 max-h-24 overflow-y-auto text-[11px]">
                    {records.runHistory.slice(0, 4).map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-2 text-[#d8c7ae] border-b border-[#251517] pb-1">
                        <span>
                          <span className={r.result === 'VICTORY' ? 'text-amber-300 font-bold' : 'text-red-400 font-bold'}>
                            {r.result === 'VICTORY' ? '★ WIN' : `✕ BOUT ${r.roundReached}`}
                          </span>{' '}
                          · {r.team.map((m) => m.name).join(' / ')}
                        </span>
                        <span className="text-[10px] text-[#9e8a74] shrink-0">
                          {r.totalKOs} KOs · {r.trades} trades · {r.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetFactoryStreak}
                  className="px-5 py-2 bg-[#2b1113] hover:bg-[#3d171a] border border-[#f4d78b] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                >
                  New Rental Streak
                </button>
                <button
                  type="button"
                  onClick={() => setShowHallOfFame(true)}
                  className="px-4 py-2 bg-[#1a110e] hover:bg-[#2a1b14] border border-amber-500/85 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.16em] text-amber-200 cursor-pointer"
                >
                  Hall of Fame
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-4 py-2 bg-[#110a0b] hover:bg-[#1d1113] border border-red-900 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.16em] text-red-300 cursor-pointer"
                >
                  Altar [ESC]
                </button>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* =====================================================================
          HALL OF FAME & RUN HISTORY MODAL
         ===================================================================== */}
      {showHallOfFame && (
        <div
          onClick={() => setShowHallOfFame(false)}
          className="fixed inset-0 z-50 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-5"
        >
          <RitualReliquaryShell
            variant="obsidian"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl p-6"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between border-b border-[#593326] pb-3">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.26em] text-[#c49a5c]">
                    Frontier Ledger · Best {records.bestStreak}/7 · {records.totalWins} Wins / {records.totalRuns} Runs · {records.totalTrades} Trades
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.18em] text-[#fef0c7]">
                    Hall of Fame &amp; Run History
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRecords(clearFactoryRecords())}
                    className="px-2.5 py-1 border border-red-900/80 hover:border-red-500 text-[10px] uppercase tracking-wider text-red-300 cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHallOfFame(false)}
                    className="px-3 py-1 border border-stone-600 hover:border-stone-300 text-xs uppercase tracking-wider text-stone-200 cursor-pointer"
                  >
                    Close [ESC]
                  </button>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                {([['HOF', `Hall of Fame (${records.hallOfFame.length})`], ['HISTORY', `Run History (${records.runHistory.length})`]] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setHofTab(id)}
                    className={`px-4 py-1.5 border text-xs font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer ${
                      hofTab === id
                        ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                        : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-3 max-h-[340px] overflow-y-auto space-y-2 pr-1">
                {hofTab === 'HOF' ? (
                  records.hallOfFame.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[#a89485]">
                      No 7-Bout Champions inducted yet. Conquer Bout 7 (Factory Sovereign) to enter the Hall of Fame!
                    </div>
                  ) : (
                    records.hallOfFame.map((r, i) => (
                      <div key={r.id} className="p-3 bg-[#160e10] border border-amber-600/75 text-xs">
                        <div className="flex items-center justify-between text-amber-300 font-bold mb-1.5">
                          <span className="font-['Cinzel',_serif]">
                            ★ Champion #{records.hallOfFame.length - i} · {r.timestamp}
                          </span>
                          <span>{r.totalKOs} KOs · {r.trades} Trades</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {r.team.map((m, mi) => (
                            <div key={mi} className="p-2 bg-[#0c0708] border border-[#4a2b2e]">
                              <div className="font-bold text-[#fef0c7]">{m.name} ({m.pokemonRef})</div>
                              <div className="text-[10px] text-[#cbb69d]">{m.ability} · @{m.item} · {m.koCount} KOs</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )
                ) : records.runHistory.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#a89485]">
                    No completed runs logged yet.
                  </div>
                ) : (
                  records.runHistory.map((r) => (
                    <div
                      key={r.id}
                      className={`p-2.5 border text-xs flex items-center justify-between gap-3 ${
                        r.result === 'VICTORY'
                          ? 'bg-[#19120c] border-amber-500/80'
                          : 'bg-[#12090a] border-[#4a282a]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold">
                          <span className={r.result === 'VICTORY' ? 'text-amber-300' : 'text-red-400'}>
                            {r.result === 'VICTORY' ? '★ 7/7 VICTORY' : `✕ DEFEAT BOUT ${r.roundReached}/7`}
                          </span>
                          {r.fallenTo && <span className="text-[#cbb69d]"> vs {r.fallenTo}</span>}
                        </div>
                        <div className="text-[11px] text-[#e5d5bc] truncate">
                          Team: {r.team.map((m) => `${m.name} (${m.pokemonRef})`).join(' · ')}
                        </div>
                      </div>
                      <div className="text-right text-[10px] text-[#a89485] shrink-0">
                        <div>{r.totalKOs} KOs · {r.trades} trades</div>
                        <div>{r.timestamp}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* =====================================================================
          REWORKED 8-TYPE GEN 4 EFFECTIVENESS MATRIX & WHEEL MODAL
         ===================================================================== */}
      {showTypeChart && (
        <div
          onClick={() => setShowTypeChart(false)}
          className="fixed inset-0 z-50 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-5"
        >
          <RitualReliquaryShell
            variant="obsidian"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl p-6"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-[9.5px] uppercase tracking-[0.26em] text-[#c49a5c]">
                    Gen 4 Balanced Multipliers · STAB 1.5x (2x Adaptability) · 2.0x / ½x / 0x Immunity
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.18em] text-[#f5e6c8]">
                    Gen 4 Type Effectiveness Matrix
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTypeChart(false)}
                  className="px-3 py-1 border border-stone-600 hover:border-stone-300 text-xs uppercase tracking-wider text-stone-200 cursor-pointer"
                >
                  Close [ESC]
                </button>
              </div>

              <div className="grid grid-cols-12 gap-4 items-center">
                {/* Visual 6-Tribe Primary Wheel + Mutual Immunity Note */}
                <div className="col-span-4 flex flex-col items-center">
                  <svg viewBox="0 0 260 260" className="w-52 h-52">
                    <circle cx="130" cy="130" r="88" fill="none" stroke="#5c3a28" strokeWidth="2" strokeDasharray="5 4" />
                    {WHEEL_ORDER.map((tr, i) => {
                      const angle = (i * 60 - 90) * (Math.PI / 180);
                      const nx = 130 + Math.cos(angle) * 88;
                      const ny = 130 + Math.sin(angle) * 88;
                      return (
                        <g key={tr}>
                          <circle cx={nx} cy={ny} r="27" fill="#160c0e" stroke="#c49a5c" strokeWidth="1.5" />
                          <text x={nx} y={ny - 2} textAnchor="middle" fontSize="14" fill="#fef0c7">
                            {TRIBE_ICONS[tr]}
                          </text>
                          <text x={nx} y={ny + 12} textAnchor="middle" fontSize="7.5" fontWeight="bold" fill="#e5d5bc">
                            {tr.toUpperCase()}
                          </text>
                        </g>
                      );
                    })}
                    <text x="130" y="124" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#f4d78b">
                      GEN 4 CHART
                    </text>
                    <text x="130" y="138" textAnchor="middle" fontSize="8.5" fill="#bfa992">
                      2.0x / ½x / 0x
                    </text>
                  </svg>
                  <div className="text-[10px] text-center text-[#d8c7ae] space-y-1">
                    <div>
                      <span className="text-rose-300 font-bold">ELDRITCH</span> &amp;{' '}
                      <span className="text-stone-300 font-bold">NEUTRAL</span> are{' '}
                      <span className="text-red-300 font-bold">0x IMMUNE</span> to each other (Ghost vs Normal).
                    </div>
                    <div className="text-[9.5px] text-[#a89485]">
                      Every creature carries coverage moves so nothing is walled.
                    </div>
                  </div>
                </div>

                {/* Full 8x8 Matrix */}
                <div className="col-span-8">
                  <div className="text-[9px] uppercase tracking-[0.2em] text-[#b89f82] mb-1.5">
                    Attacking Move Type (Row) vs. Defender Type (Column)
                  </div>
                  <table className="w-full border-collapse text-[9.5px] text-center">
                    <thead>
                      <tr>
                        <th className="p-1.5 border border-[#3d2224] bg-[#12090b] text-[#9e8a74]">ATK \ DEF</th>
                        {ALL_ARENA_TRIBES.map((defTr) => (
                          <th key={defTr} className="p-1 border border-[#3d2224] bg-[#12090b] text-[#f5e6c8]">
                            <div>{TRIBE_ICONS[defTr]}</div>
                            <div className="text-[7.5px]">{TRIBE_BADGE_STYLE[defTr].short.slice(0, 4)}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ALL_ARENA_TRIBES.map((atkTr) => (
                        <tr key={atkTr}>
                          <td className="p-1.5 border border-[#3d2224] bg-[#12090b] font-bold text-left text-[#f5e6c8] whitespace-nowrap">
                            {TRIBE_ICONS[atkTr]} {TRIBE_BADGE_STYLE[atkTr].short}
                          </td>
                          {ALL_ARENA_TRIBES.map((defTr) => {
                            const mult = GEN4_TYPE_CHART[atkTr]?.[defTr] ?? 1;
                            return (
                              <td
                                key={defTr}
                                className={`p-1 border border-[#3d2224] font-bold ${
                                  mult === 2
                                    ? 'bg-amber-950/85 text-amber-300'
                                    : mult === 0.5
                                      ? 'bg-stone-900/90 text-stone-400'
                                      : mult === 0
                                        ? 'bg-red-950/90 text-red-300'
                                        : 'bg-[#0c0708] text-[#7a6958]'
                                }`}
                              >
                                {mult === 2 ? '2x' : mult === 0.5 ? '½x' : mult === 0 ? '0x' : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-2 flex flex-wrap gap-2 text-[9.5px] text-[#cbb69d]">
                    <span>Note: Every tribe has explicit 2x counters (including Hooved 2x vs Neutral, Insect &amp; Eldritch 2x vs Eldritch).</span>
                  </div>
                </div>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* EXIT CONFIRMATION MODAL */}
      {confirmExit && (
        <div
          onClick={() => setConfirmExit(false)}
          className="fixed inset-0 z-50 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 text-center"
          >
            <div className="relative z-10">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.28em] text-[#e2be7d]">
                ◆ Abandon Battle Factory Streak? ◆
              </div>
              <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.18em] text-[#f5e6c8] mt-1">
                Leave the Sacrificial Pit?
              </h3>
              <p className="text-xs text-[#bfa992] mt-2">
                Your current Bout {round} / 7 rental trio and trade progress will be forfeit.
              </p>

              <div className="relative w-full mt-4 py-3 px-4 flex flex-col gap-3 text-left bg-[#090505]/80 border border-[#4a3524]/75">
                <RitualBrassSlider
                  label="Music Volume"
                  value={musicVol}
                  onChange={(val) => {
                    setMusicVol(val);
                    ChiptuneAudio.setMusicVolume(val);
                  }}
                />
                <RitualBrassSlider
                  label="Sound FX Volume"
                  value={sfxVol}
                  onChange={(val) => {
                    setSfxVol(val);
                    ChiptuneAudio.setSfxVolume(val);
                  }}
                  onPointerUp={() => ChiptuneAudio.playSfxPreview()}
                />
              </div>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmExit(false);
                    onExit();
                  }}
                  className="px-5 py-2 bg-[#2d1012] hover:bg-[#421619] border border-red-500 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-red-100 cursor-pointer"
                >
                  Abandon &amp; Exit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="px-5 py-2 bg-[#161012] hover:bg-[#241a1d] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                >
                  Stay in Pit [ESC]
                </button>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}
    </div>
  );
}
