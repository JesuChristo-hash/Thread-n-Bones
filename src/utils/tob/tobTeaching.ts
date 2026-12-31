/**
 * Water-ritual teaching (Phase 2 quirk, batch 4). Pure: no engine import at runtime, no RNG.
 *
 * A water-sib teaches what their kind knows, not anything at all: each faction has its skill trees and its
 * taste in schematics, and townsfolk teach by trade. Masters (elders, legendaries, water-priests and
 * tinkers) teach the third tier of a tree and the finest schematics; everyone else stops short of both.
 * Which schematics a teacher knows is a hash of the seed and their id, so the same person always knows the
 * same ones. Lessons are paid for in standing, so a feud won or lore shared becomes a skill.
 */
import { inferWeaponClass } from './tobCombat';
import type { NonPlayerFactionId } from './tobFactions';
import type { BitTier } from './tobArtifacts';
import type { SkillTree } from './tobSkills';

export type TeachTree = SkillTree;

export interface TeachSkill {
  id: string;
  name: string;
  tree: TeachTree;
  cost: number;
  requires?: string;
}

export interface TeachSchematic {
  name: string;
  kind: 'weapon' | 'armor';
  slot?: string;
  weaponClass?: 'long_blade' | 'axe' | 'short_blade' | 'cudgel';
  isRanged?: boolean;
  tier: BitTier;
}

export interface Teacher {
  id: string;
  faction: NonPlayerFactionId;
  isElder?: boolean;
  isLegendary?: boolean;
  /** Water-priest or tinker. */
  service?: string;
  specialty?: string;
}

type Taste = (s: TeachSchematic) => boolean;
const weaponOf = (...classes: string[]): Taste => (s) => s.kind === 'weapon' && !s.isRanged && classes.includes(inferWeaponClass(s));
const ranged: Taste = (s) => s.kind === 'weapon' && Boolean(s.isRanged);
const armourOn = (...slots: string[]): Taste => (s) => s.kind === 'armor' && slots.includes(s.slot ?? '');
const anyOf = (...t: Taste[]): Taste => (s) => t.some((f) => f(s));

/** What each kind knows. Creatures that make nothing teach no schematics. */
export const FACTION_CURRICULA: Record<NonPlayerFactionId, { trees: TeachTree[]; taste?: Taste; line: string }> = {
  merchants: { trees: ['wayfaring', 'persuasion', 'survival'], taste: armourOn('body', 'feet', 'back', 'head'), line: 'teaches what keeps a caravan alive on the road' },
  beasts: { trees: ['survival'], line: 'shows you how a thing lives through the salt' },
  insects: { trees: ['acrobatics'], line: 'moves, and lets you watch how it moves' },
  hive: { trees: ['tactics', 'resolve'], line: 'shares the hive’s patience' },
  oozes: { trees: ['survival', 'resolve'], line: 'teaches by enduring' },
  apes: { trees: ['cudgel', 'acrobatics'], line: 'swings, and you learn the swing' },
  undead: { trees: ['axe', 'survival'], line: 'remembers the killing trade it had in life' },
  zealots: { trees: ['long_blade', 'resolve', 'archery'], taste: anyOf(weaponOf('long_blade'), armourOn('head', 'face')), line: 'drills you as the Zealots drill' },
  robots: { trees: ['archery', 'tinkering'], taste: anyOf(ranged, armourOn('face')), line: 'transmits schematics in a dry machine voice' },
  chrome_zealots: { trees: ['long_blade', 'tactics'], taste: anyOf(weaponOf('long_blade'), armourOn('body', 'arm', 'hand')), line: 'teaches the chrome discipline' },
  newly_sentient: { trees: ['tinkering', 'archery'], taste: anyOf(ranged, armourOn('arm')), line: 'explains, at length, how it works' },
  cult_1: { trees: ['short_blade', 'archery', 'persuasion'], taste: anyOf(weaponOf('short_blade'), ranged), line: 'teaches the First Reign’s quiet arts' },
  cult_2: { trees: ['axe', 'cudgel'], taste: weaponOf('axe', 'cudgel'), line: 'teaches the Second Reign’s heavy rites' },
  cult_3: { trees: ['short_blade', 'acrobatics'], taste: anyOf(weaponOf('short_blade'), armourOn('back')), line: 'teaches the Third Reign’s ways of going unseen' },
};

/** Townsfolk teach by trade, on top of their kind's curriculum. */
const TRADE_CURRICULA: Record<string, { trees: TeachTree[]; taste?: Taste }> = {
  arms: { trees: ['long_blade', 'axe'], taste: (s) => s.kind === 'weapon' },
  armor: { trees: ['tactics'], taste: (s) => s.kind === 'armor' },
  tinker: { trees: ['tinkering', 'archery'], taste: (s) => s.kind === 'weapon' || s.kind === 'armor' },
  apothecary: { trees: ['physic', 'survival'] },
  provisions: { trees: ['cooking', 'wayfaring', 'survival'] },
  produce: { trees: ['cooking', 'wayfaring'] },
  purgation: { trees: ['physic', 'resolve'] },
};

/** Schematics never taught: one of a kind, or the stuff of endings. */
const NEVER_TAUGHT = new Set(['Ontological Anchor']);

const TIER_ORDER: BitTier[] = ['A', 'B', 'C', 'D'];

export function isMasterTeacher(t: Teacher): boolean {
  return Boolean(t.isElder || t.isLegendary || t.service);
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h ^ (h >>> 15)) >>> 0;
}

function tradeOf(t: Teacher) {
  return [t.service ? TRADE_CURRICULA[t.service] : undefined, t.specialty ? TRADE_CURRICULA[t.specialty] : undefined].filter(
    (c): c is { trees: TeachTree[]; taste?: Taste } => Boolean(c)
  );
}

/** The skill trees this teacher draws on. Elders also teach survival and tactics. */
export function getTeachTrees(t: Teacher): TeachTree[] {
  const trees = new Set<TeachTree>(FACTION_CURRICULA[t.faction]?.trees ?? []);
  for (const c of tradeOf(t)) for (const tree of c.trees) trees.add(tree);
  if (t.isElder) {
    trees.add('survival');
    trees.add('tactics');
  }
  return [...trees];
}

/** How a teacher's lessons are described. */
export function getTeachLine(t: Teacher): string {
  return FACTION_CURRICULA[t.faction]?.line ?? 'teaches what they know';
}

/** The schematics this teacher knows: two (three for a master), stable for this seed and person. */
export function getKnownSchematics(seed: string, t: Teacher, all: readonly TeachSchematic[]): TeachSchematic[] {
  const tastes = [FACTION_CURRICULA[t.faction]?.taste, ...tradeOf(t).map((c) => c.taste)].filter((f): f is Taste => Boolean(f));
  if (tastes.length === 0) return [];
  const master = isMasterTeacher(t);
  const maxTier = master ? 3 : 2;
  const pool = all
    .filter((s) => !NEVER_TAUGHT.has(s.name) && TIER_ORDER.indexOf(s.tier) <= maxTier && tastes.some((f) => f(s)))
    .sort((a, b) => hash(`${seed}|${t.id}|${a.name}`) - hash(`${seed}|${t.id}|${b.name}`));
  return pool.slice(0, master ? 3 : 2);
}

/** Standing a lesson costs. */
export function getSkillLessonPrice(cost: number): number {
  return 20 + 40 * cost;
}
export function getSchematicLessonPrice(tier: BitTier): number {
  return 40 + 20 * TIER_ORDER.indexOf(tier);
}

export interface Lesson {
  kind: 'skill' | 'schematic' | 'recipe';
  /** Skill id, schematic (template) name, or the exotic ingredient a recipe is for. */
  id: string;
  name: string;
  price: number;
}

/**
 * What this teacher can teach this pilgrim now, at most six lessons: skills they can take next (the third
 * tier only from a master), then schematics not yet known. Recipes they know come after those (at most two).
 */
export function getCurriculum(
  seed: string,
  t: Teacher,
  skills: readonly TeachSkill[],
  knownSkills: readonly string[],
  schematics: readonly TeachSchematic[],
  knownSchematics: readonly string[],
  recipes: readonly Lesson[] = []
): Lesson[] {
  const trees = getTeachTrees(t);
  const master = isMasterTeacher(t);
  const has = new Set(knownSkills);
  const skillLessons: Lesson[] = skills
    .filter((s) => trees.includes(s.tree) && !has.has(s.id) && (!s.requires || has.has(s.requires)) && (master || s.cost < 3))
    // A master is worth finding for the deep end of a tree, so that comes first; anyone else starts you at the root.
    .sort((a, b) => (master ? b.cost - a.cost : a.cost - b.cost) || trees.indexOf(a.tree) - trees.indexOf(b.tree))
    .slice(0, 4)
    .map((s) => ({ kind: 'skill', id: s.id, name: s.name, price: getSkillLessonPrice(s.cost) }));
  const knownBp = new Set(knownSchematics);
  const bpLessons: Lesson[] = getKnownSchematics(seed, t, schematics)
    .filter((s) => !knownBp.has(s.name))
    .map((s) => ({ kind: 'schematic', id: s.name, name: s.name, price: getSchematicLessonPrice(s.tier) }));
  return [...[...skillLessons, ...bpLessons].slice(0, 6), ...recipes];
}
