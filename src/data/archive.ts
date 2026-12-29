import { ALL_CARD_LOOKUP, SIGIL_DESCRIPTIONS, type CardDef, type RunStats } from './gameData';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP, type AchievementDef } from './achievements';

export const ARCHIVE_STORAGE_KEY = 'sacrificial_scales_archive_v1';

export interface PersistentArchive {
  seenCards: string[];
  seenSigils: string[];
  defeatedBosses: string[];
  /** Most act bosses felled in a single run: this is what opens the starting decks. */
  furthestBoss: number;
  /** Most Ossifex kills in a single run: 2 completes New Game +, 3 New Game ++. */
  mostRitualLoops: number;
  clearedLineages: string[];
  runsStarted: number;
  runsWon: number;
  totalScaleDealt: number;
  totalScaleTaken: number;
  totalSacrifices: number;
  totalEnemyKills: number;
  totalBossesDefeated: number;
  totalStagesCleared: number;
  highestOverkill: number;
  highestScore: number;
  highestRank: string;
  highestRankColor: string;
  highestScoreSeed: string;
  unlockedAchievements: string[];
  achievementTimestamps: Record<string, number>;
  maxVowsCleared: number;
  hadDuelWin: boolean;
  hadMycoFuse: boolean;
  hadCampfireDouble: boolean;
  hadTotemForged: boolean;
  hadAnvilForge: boolean;
  hadOuroboros5: boolean;
}

const DEFAULT_ARCHIVE: PersistentArchive = {
  seenCards: [],
  seenSigils: [],
  defeatedBosses: [],
  furthestBoss: 0,
  mostRitualLoops: 0,
  clearedLineages: [],
  runsStarted: 0,
  runsWon: 0,
  totalScaleDealt: 0,
  totalScaleTaken: 0,
  totalSacrifices: 0,
  totalEnemyKills: 0,
  totalBossesDefeated: 0,
  totalStagesCleared: 0,
  highestOverkill: 0,
  highestScore: 0,
  highestRank: '—',
  highestRankColor: 'text-stone-400',
  highestScoreSeed: '',
  unlockedAchievements: [],
  achievementTimestamps: {},
  maxVowsCleared: 0,
  hadDuelWin: false,
  hadMycoFuse: false,
  hadCampfireDouble: false,
  hadTotemForged: false,
  hadAnvilForge: false,
  hadOuroboros5: false,
};

export function evaluateArchiveAchievements(
  archive: PersistentArchive
): { next: PersistentArchive; newlyUnlocked: AchievementDef[] } {
  const existing = new Set(
    (Array.isArray(archive.unlockedAchievements) ? archive.unlockedAchievements : []).filter((id) =>
      Boolean(ACHIEVEMENT_MAP[id])
    )
  );
  const newlyUnlocked: AchievementDef[] = [];
  const nextTimestamps: Record<string, number> = { ...(archive.achievementTimestamps || {}) };
  const now = Date.now();

  for (const def of ACHIEVEMENTS) {
    if (!existing.has(def.id) && def.check(archive)) {
      existing.add(def.id);
      nextTimestamps[def.id] = now;
      newlyUnlocked.push(def);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { next: archive, newlyUnlocked: [] };
  }

  const next: PersistentArchive = {
    ...archive,
    unlockedAchievements: Array.from(existing),
    achievementTimestamps: nextTimestamps,
  };
  saveArchive(next);
  return { next, newlyUnlocked };
}

/**
 * Archives from before `furthestBoss` existed opened five decks at the first boss kill, so anyone
 * who had felled one keeps them all.
 */
function inferFurthestBoss(parsed: Partial<PersistentArchive>): number {
  if (typeof parsed.furthestBoss === 'number') return parsed.furthestBoss;
  const felledAny =
    (parsed.totalBossesDefeated || 0) > 0 || (parsed.defeatedBosses || []).length > 0 || (parsed.runsWon || 0) > 0;
  return felledAny ? 3 : 0;
}

/** Older archives never counted loops, but only a second or third Ossifex kill grades S+ or S++. */
function inferRitualLoops(parsed: Partial<PersistentArchive>): number {
  if (typeof parsed.mostRitualLoops === 'number') return parsed.mostRitualLoops;
  const rank = parsed.highestRank || '';
  if (rank.endsWith('++')) return 3;
  if (rank.endsWith('+')) return 2;
  return (parsed.runsWon || 0) > 0 ? 1 : 0;
}

export function loadArchive(): PersistentArchive {
  try {
    const raw = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ARCHIVE };
    const parsed = JSON.parse(raw);
    const hydrated: PersistentArchive = {
      ...DEFAULT_ARCHIVE,
      ...parsed,
      seenCards: Array.isArray(parsed.seenCards) ? parsed.seenCards : [],
      seenSigils: Array.isArray(parsed.seenSigils) ? parsed.seenSigils : [],
      defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
      furthestBoss: inferFurthestBoss(parsed),
      mostRitualLoops: inferRitualLoops(parsed),
      clearedLineages: Array.isArray(parsed.clearedLineages) ? parsed.clearedLineages : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      achievementTimestamps:
        parsed.achievementTimestamps && typeof parsed.achievementTimestamps === 'object'
          ? parsed.achievementTimestamps
          : {},
    };
    // Retroactively grant achievements already satisfied by existing save stats without spamming toasts on boot
    return evaluateArchiveAchievements(hydrated).next;
  } catch {
    return { ...DEFAULT_ARCHIVE };
  }
}

export function saveArchive(archive: PersistentArchive): void {
  try {
    localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(archive));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeArchiveCardName(name: string): string {
  const clean = (name || '').trim();
  if (clean === 'God Dam') return 'God Dam';
  const stripped = clean.replace(/^(Elder|Greater)\s+/i, '').trim();
  if (ALL_CARD_LOOKUP[stripped]) return stripped;
  return ALL_CARD_LOOKUP[clean] ? clean : '';
}

export function recordDiscoveredCards(
  prev: PersistentArchive,
  cards: CardDef[]
): PersistentArchive {
  if (!cards || cards.length === 0) return prev;
  const cardSet = new Set(prev.seenCards);
  const sigilSet = new Set(prev.seenSigils);
  let changed = false;

  for (const c of cards) {
    if (!c) continue;
    const baseName = normalizeArchiveCardName(c.name);
    if (baseName && !cardSet.has(baseName)) {
      cardSet.add(baseName);
      changed = true;
    }
    if (Array.isArray(c.sigils)) {
      for (const s of c.sigils) {
        if (s && SIGIL_DESCRIPTIONS[s] && !sigilSet.has(s)) {
          sigilSet.add(s);
          changed = true;
        }
      }
    }
  }

  if (!changed) return prev;
  const next: PersistentArchive = {
    ...prev,
    seenCards: Array.from(cardSet),
    seenSigils: Array.from(sigilSet),
  };
  saveArchive(next);
  return next;
}

export function normalizeBossArchiveId(rawBoss: string | null | undefined): string {
  if (!rawBoss) return '';
  if (rawBoss === 'Goobert') return 'The Begotten';
  if (rawBoss === 'Woodcarver') return 'The Weaver';
  return rawBoss;
}

export function recordBossVictory(
  prev: PersistentArchive,
  rawBoss: string | null | undefined,
  bossesThisRun: number
): PersistentArchive {
  const id = normalizeBossArchiveId(rawBoss);
  const furthestBoss = Math.max(prev.furthestBoss || 0, bossesThisRun || 0);
  if (!id || (prev.defeatedBosses.includes(id) && furthestBoss === prev.furthestBoss)) return prev;
  const next: PersistentArchive = {
    ...prev,
    defeatedBosses: prev.defeatedBosses.includes(id) ? prev.defeatedBosses : [...prev.defeatedBosses, id],
    furthestBoss,
  };
  saveArchive(next);
  return next;
}

/**
 * Credits the deck and its vows the moment the Ossifex falls, so the clear survives whatever
 * happens next (a severed New Game +, say). Run totals still wait for the run's end.
 */
export function recordFinalClear(
  prev: PersistentArchive,
  lineageId: string | null | undefined,
  activeVowCount: number,
  finalBossesThisRun: number
): PersistentArchive {
  const next: PersistentArchive = {
    ...prev,
    clearedLineages: lineageId ? Array.from(new Set([...prev.clearedLineages, lineageId])) : prev.clearedLineages,
    maxVowsCleared: Math.max(prev.maxVowsCleared || 0, activeVowCount || 0),
    mostRitualLoops: Math.max(prev.mostRitualLoops || 0, finalBossesThisRun || 0),
  };
  saveArchive(next);
  return next;
}

export function recordArchiveMilestone(
  prev: PersistentArchive,
  patch: Partial<
    Pick<
      PersistentArchive,
      | 'highestOverkill'
      | 'maxVowsCleared'
      | 'hadDuelWin'
      | 'hadMycoFuse'
      | 'hadCampfireDouble'
      | 'hadTotemForged'
      | 'hadAnvilForge'
      | 'hadOuroboros5'
      | 'totalSacrifices'
      | 'totalEnemyKills'
    >
  >
): PersistentArchive {
  const next: PersistentArchive = {
    ...prev,
    highestOverkill: Math.max(prev.highestOverkill || 0, patch.highestOverkill || 0),
    maxVowsCleared: Math.max(prev.maxVowsCleared || 0, patch.maxVowsCleared || 0),
    hadDuelWin: prev.hadDuelWin || Boolean(patch.hadDuelWin),
    hadMycoFuse: prev.hadMycoFuse || Boolean(patch.hadMycoFuse),
    hadCampfireDouble: prev.hadCampfireDouble || Boolean(patch.hadCampfireDouble),
    hadTotemForged: prev.hadTotemForged || Boolean(patch.hadTotemForged),
    hadAnvilForge: prev.hadAnvilForge || Boolean(patch.hadAnvilForge),
    hadOuroboros5: prev.hadOuroboros5 || Boolean(patch.hadOuroboros5),
    totalSacrifices: patch.totalSacrifices !== undefined ? Math.max(prev.totalSacrifices, patch.totalSacrifices) : prev.totalSacrifices,
    totalEnemyKills: patch.totalEnemyKills !== undefined ? Math.max(prev.totalEnemyKills, patch.totalEnemyKills) : prev.totalEnemyKills,
  };
  saveArchive(next);
  return next;
}

export function recordRunCompletion(
  prev: PersistentArchive,
  stats: RunStats,
  highestOverkillInRun: number,
  won: boolean,
  lineageId?: string | null,
  runScore?: number,
  runRank?: string,
  runRankColor?: string,
  runSeed?: string | null,
  activeVowCount = 0
): PersistentArchive {
  const lineageSet = new Set(prev.clearedLineages);
  if (won && lineageId) {
    lineageSet.add(lineageId);
  }
  const scoreVal = typeof runScore === 'number' ? runScore : 0;
  const isNewBest =
    (runRank && prev.highestRank === '—') ||
    scoreVal > (prev.highestScore || 0);

  const next: PersistentArchive = {
    ...prev,
    clearedLineages: Array.from(lineageSet),
    runsStarted: prev.runsStarted + 1,
    runsWon: prev.runsWon + (won ? 1 : 0),
    totalScaleDealt: prev.totalScaleDealt + (stats.scaleDamageDealt || 0),
    totalScaleTaken: prev.totalScaleTaken + (stats.scaleDamageTaken || 0),
    totalSacrifices: prev.totalSacrifices + (stats.cardsSacrificed || 0),
    totalEnemyKills: prev.totalEnemyKills + (stats.enemyCardsDestroyed || 0),
    totalBossesDefeated: prev.totalBossesDefeated + (stats.bossesDefeated || 0),
    totalStagesCleared: prev.totalStagesCleared + (stats.clearedStages || 0),
    highestOverkill: Math.max(prev.highestOverkill, highestOverkillInRun || 0),
    highestScore: isNewBest ? scoreVal : (prev.highestScore || 0),
    highestRank: isNewBest && runRank ? runRank : (prev.highestRank || '—'),
    highestRankColor: isNewBest && runRankColor ? runRankColor : (prev.highestRankColor || 'text-stone-400'),
    highestScoreSeed: isNewBest ? (runSeed || '') : (prev.highestScoreSeed || ''),
    maxVowsCleared: won ? Math.max(prev.maxVowsCleared || 0, activeVowCount || 0) : (prev.maxVowsCleared || 0),
  };
  saveArchive(next);
  return next;
}

export function resetArchive(): PersistentArchive {
  try {
    localStorage.removeItem(ARCHIVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return {
    ...DEFAULT_ARCHIVE,
    seenCards: [],
    seenSigils: [],
    defeatedBosses: [],
    clearedLineages: [],
    unlockedAchievements: [],
    achievementTimestamps: {},
  };
}


export const EXCLUDED_COMPENDIUM_CARDS = new Set([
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

export function getAllCompendiumCardNames(): string[] {
  const names = Object.values(ALL_CARD_LOOKUP)
    .filter((c: any) => c && c.name && !EXCLUDED_COMPENDIUM_CARDS.has(c.name))
    .map((c: any) => c.name as string);
  if (!names.includes('God Dam')) names.push('God Dam');
  return Array.from(new Set(names));
}

export function getAllCompendiumSigilNames(): string[] {
  return Object.keys(SIGIL_DESCRIPTIONS);
}

/** Has the player ever finished a run by felling the Ossifex? */
export function hasBeatenFinalBoss(archive: PersistentArchive | any): boolean {
  return (archive?.runsWon || 0) > 0 || (archive?.clearedLineages || []).length > 0 || (archive?.defeatedBosses || []).includes('BoneLord');
}

export function isCompendiumComplete(archive: PersistentArchive | any): boolean {
  if (!archive) return false;
  const seenCards = new Set<string>(Array.isArray(archive.seenCards) ? archive.seenCards : []);
  const seenSigils = new Set<string>(Array.isArray(archive.seenSigils) ? archive.seenSigils : []);
  const allCards = getAllCompendiumCardNames();
  const allSigils = getAllCompendiumSigilNames();
  return (
    allCards.length > 0 &&
    allSigils.length > 0 &&
    allCards.every((name) => seenCards.has(name)) &&
    allSigils.every((sig) => seenSigils.has(sig))
  );
}
