import type { PersistentArchive } from './archive';
import { RITUAL_VOWS } from '../utils/seededRng';

export type AchievementCategory = 'RITUAL' | 'CARNAGE' | 'HORRORS' | 'CRAFT' | 'ARCHIVE';

export type AchievementIconKey =
  | 'flame'
  | 'crown'
  | 'droplet'
  | 'skull'
  | 'swords'
  | 'shield'
  | 'sparkles'
  | 'scissors'
  | 'hammer'
  | 'infinity'
  | 'book'
  | 'eye'
  | 'award'
  | 'star'
  | 'zap'
  | 'compass';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  icon: AchievementIconKey;
  check: (archive: PersistentArchive) => boolean;
  progress?: (archive: PersistentArchive) => { current: number; target: number };
}

export const STANDARD_LINEAGE_IDS = [
  'witchcraft',
  'infestation',
  'skeleton',
  'eldritch',
  'paleozoic',
  'ossuary',
  'randomizer',
] as const;

const ALL_FOUR_BOSSES = ['The Weaver', 'Zealot', 'The Begotten', 'BoneLord'] as const;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_blood',
    title: 'First Blood',
    description: 'Claim victory in your first duel upon the bloodied board.',
    category: 'RITUAL',
    icon: 'swords',
    check: (a) => Boolean(a.hadDuelWin) || a.totalStagesCleared > 0 || a.runsWon > 0 || a.totalEnemyKills > 0,
  },
  {
    id: 'first_clear',
    title: 'Threadbound',
    description: 'Shatter the Bone Lord and conclude a complete ritual.',
    category: 'RITUAL',
    icon: 'crown',
    check: (a) => (a.runsWon || 0) >= 1 || (a.defeatedBosses || []).includes('BoneLord'),
  },
  {
    id: 'overkill_10',
    title: 'Bloodletting',
    description: 'Extract 10 or more oz of overkill blood in a single turn.',
    category: 'CARNAGE',
    icon: 'droplet',
    check: (a) => (a.highestOverkill || 0) >= 10,
    progress: (a) => ({ current: Math.min(10, a.highestOverkill || 0), target: 10 }),
  },
  {
    id: 'overkill_25',
    title: 'Crimson Deluge',
    description: 'Extract 25 or more oz of overkill blood in a single turn.',
    category: 'CARNAGE',
    icon: 'zap',
    check: (a) => (a.highestOverkill || 0) >= 25,
    progress: (a) => ({ current: Math.min(25, a.highestOverkill || 0), target: 25 }),
  },
  {
    id: 'bosses_all',
    title: "The Loom's Witness",
    description: 'Vanquish all four Horrors: The Weaver, The Zealot, The Begotten, and the Bone Lord.',
    category: 'HORRORS',
    icon: 'skull',
    check: (a) => ALL_FOUR_BOSSES.every((b) => (a.defeatedBosses || []).includes(b)),
    progress: (a) => ({
      current: ALL_FOUR_BOSSES.filter((b) => (a.defeatedBosses || []).includes(b)).length,
      target: ALL_FOUR_BOSSES.length,
    }),
  },
  {
    id: 'all_lineages',
    title: 'Master of Lineages',
    description: 'Fell the Bone Lord with all 7 standard Lineages. Unseals the Forbidden Lineage.',
    category: 'RITUAL',
    icon: 'compass',
    check: (a) => STANDARD_LINEAGE_IDS.every((id) => (a.clearedLineages || []).includes(id)),
    progress: (a) => ({
      current: STANDARD_LINEAGE_IDS.filter((id) => (a.clearedLineages || []).includes(id)).length,
      target: STANDARD_LINEAGE_IDS.length,
    }),
  },
  {
    id: 'rank_s',
    title: 'Perfected Offering',
    description: 'Conclude a ritual earning Rank S or higher.',
    category: 'RITUAL',
    icon: 'star',
    check: (a) => /^S/i.test((a.highestRank || '').trim()),
  },
  {
    id: 'vow_clear',
    title: 'Oathsworn',
    description: 'Conclude a full ritual with at least 1 Ritual Vow active.',
    category: 'HORRORS',
    icon: 'shield',
    check: (a) => (a.maxVowsCleared || 0) >= 1,
  },
  {
    id: 'vow_3_clear',
    title: 'Damned Ascent',
    description: 'Conclude a full ritual bearing 3 or more Ritual Vows at once.',
    category: 'HORRORS',
    icon: 'award',
    check: (a) => (a.maxVowsCleared || 0) >= 3,
    progress: (a) => ({ current: Math.min(3, a.maxVowsCleared || 0), target: 3 }),
  },
  {
    id: 'vow_6_clear',
    title: 'Sworn in Blood',
    description: 'Conclude a full ritual bearing 6 or more Ritual Vows at once.',
    category: 'HORRORS',
    icon: 'swords',
    check: (a) => (a.maxVowsCleared || 0) >= 6,
    progress: (a) => ({ current: Math.min(6, a.maxVowsCleared || 0), target: 6 }),
  },
  {
    id: 'vow_all_clear',
    title: 'Every Oath Kept',
    description: 'Conclude a full ritual with every Ritual Vow sworn at once.',
    category: 'HORRORS',
    icon: 'flame',
    check: (a) => (a.maxVowsCleared || 0) >= RITUAL_VOWS.length,
    progress: (a) => ({
      current: Math.min(RITUAL_VOWS.length, a.maxVowsCleared || 0),
      target: RITUAL_VOWS.length,
    }),
  },
  {
    id: 'ng_plus_clear',
    title: 'The Thread Unbroken',
    description: 'Fell the Bone Lord twice in one run, completing New Game +.',
    category: 'RITUAL',
    icon: 'infinity',
    check: (a) => (a.mostRitualLoops || 0) >= 2,
    progress: (a) => ({ current: Math.min(2, a.mostRitualLoops || 0), target: 2 }),
  },
  {
    id: 'ng_plus_plus_clear',
    title: 'Loom Without End',
    description: 'Fell the Bone Lord three times in one run, completing New Game ++.',
    category: 'RITUAL',
    icon: 'eye',
    check: (a) => (a.mostRitualLoops || 0) >= 3,
    progress: (a) => ({ current: Math.min(3, a.mostRitualLoops || 0), target: 3 }),
  },
  {
    id: 'sacrifices_50',
    title: 'Sacrificial Harvest',
    description: 'Offer 50 allies in total upon the blood altar.',
    category: 'CARNAGE',
    icon: 'droplet',
    check: (a) => (a.totalSacrifices || 0) >= 50,
    progress: (a) => ({ current: Math.min(50, a.totalSacrifices || 0), target: 50 }),
  },
  {
    id: 'kills_100',
    title: 'Reaper of Hollows',
    description: 'Fell 100 opposing creatures across your expeditions.',
    category: 'CARNAGE',
    icon: 'skull',
    check: (a) => (a.totalEnemyKills || 0) >= 100,
    progress: (a) => ({ current: Math.min(100, a.totalEnemyKills || 0), target: 100 }),
  },
  {
    id: 'mycologist_fuse',
    title: 'Stitched Abomination',
    description: 'Stitch two twin creatures into one at the Weaver’s Stitching.',
    category: 'CRAFT',
    icon: 'scissors',
    check: (a) => Boolean(a.hadMycoFuse),
  },
  {
    id: 'campfire_double',
    title: 'Tempting the Embers',
    description: 'Push a creature twice at the same Campfire and escape intact.',
    category: 'CRAFT',
    icon: 'flame',
    check: (a) => Boolean(a.hadCampfireDouble),
  },
  {
    id: 'totem_forged',
    title: 'Effigy Artisan',
    description: 'Bind both a Patch and Crest to assemble a complete Effigy.',
    category: 'CRAFT',
    icon: 'sparkles',
    check: (a) => Boolean(a.hadTotemForged),
  },
  {
    id: 'anvil_forge',
    title: 'Iron Transmuter',
    description: 'Reforge a vessel upon the Transmutation Anvil.',
    category: 'CRAFT',
    icon: 'hammer',
    check: (a) => Boolean(a.hadAnvilForge),
  },
  {
    id: 'ouroboros_power',
    title: 'Eternal Coil',
    description: 'Temper Jörmungandr to 5 or more Attack within a ritual.',
    category: 'CARNAGE',
    icon: 'infinity',
    check: (a) => Boolean(a.hadOuroboros5),
  },
  {
    id: 'compendium_40',
    title: 'Beast Scholar',
    description: 'Chronicle at least 40 unique Beasts in the Compendium.',
    category: 'ARCHIVE',
    icon: 'book',
    check: (a) => (a.seenCards || []).length >= 40,
    progress: (a) => ({ current: Math.min(40, (a.seenCards || []).length), target: 40 }),
  },
  {
    id: 'sigils_25',
    title: 'Crest Keeper',
    description: 'Uncover at least 25 unique Crests in the Compendium.',
    category: 'ARCHIVE',
    icon: 'eye',
    check: (a) => (a.seenSigils || []).length >= 25,
    progress: (a) => ({ current: Math.min(25, (a.seenSigils || []).length), target: 25 }),
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a])
);

export function getUnlockedAchievementIds(archive: PersistentArchive): string[] {
  const existing = Array.isArray(archive.unlockedAchievements) ? archive.unlockedAchievements : [];
  const validSet = new Set(existing.filter((id) => Boolean(ACHIEVEMENT_MAP[id])));
  return ACHIEVEMENTS.filter((def) => validSet.has(def.id)).map((def) => def.id);
}

/** Every standard Lineage has felled the Bone Lord: this is what unseals the Forbidden Lineage. */
export function hasMasteredLineages(archive: PersistentArchive): boolean {
  return getUnlockedAchievementIds(archive).includes('all_lineages') ||
    STANDARD_LINEAGE_IDS.every((id) => (archive.clearedLineages || []).includes(id));
}

export function isAscendedArchive(archive: PersistentArchive): boolean {
  return getUnlockedAchievementIds(archive).length >= ACHIEVEMENTS.length;
}
