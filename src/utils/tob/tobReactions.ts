/**
 * Quirk batch 7: how people answer the pilgrim's body and mind. Pure and hash-only: no engine import,
 * no RNG, no `nextId`, so every helper here is safe to call on every render.
 *
 * - Marks: what a stranger sees of the body. A worn disguise hides what cloth hides (horns, a carapace,
 *   glowing skin, a tail, gills), never a second head, extra arms, wings, extra legs or visible chrome.
 * - Social standing: Chrome Templars sneer at visible mutation and warm to True Kin and chrome; machines
 *   warm to chrome. It counts where people choose how to deal with you (trade terms, whether they will
 *   sell the Fourth Name, whether a master will set a trial), never in whether they attack on sight.
 * - Remarks: one line on the talk card when something about you is worth a remark.
 * - Mind and tongue: the telepath's trade nudge and Will contest, the Ego talk-down, the slate read on
 *   the spot by a sharp enough mind or an implant.
 */

export type BodyMark =
  | 'second_head'
  | 'extra_arms'
  | 'wings'
  | 'extra_legs'
  | 'chrome'
  | 'lantern_eyes'
  | 'horns'
  | 'carapace'
  | 'glowing_skin'
  | 'tail'
  | 'gills';

/** Marks a cloak, mask or tabard covers. Everything else shows whatever you wear. */
export const CLOTH_HIDES: ReadonlySet<BodyMark> = new Set<BodyMark>(['horns', 'carapace', 'glowing_skin', 'tail', 'gills']);

const MUTATION_MARKS: Record<string, BodyMark> = {
  two_headed: 'second_head',
  multiple_arms: 'extra_arms',
  wings: 'wings',
  multiple_legs: 'extra_legs',
  lantern_eyes: 'lantern_eyes',
  horns: 'horns',
  carapace: 'carapace',
  photosynthetic_skin: 'glowing_skin',
  prehensile_tail: 'tail',
  brine_gills: 'gills',
};

/** Implants that sit outside the skin. A coprocessor or hand-bones do not show. */
const VISIBLE_IMPLANTS: ReadonlySet<string> = new Set([
  'equipment_rack',
  'hydraulic_treads',
  'stabilizer_arm_locks',
  'optical_bioscanner',
  'night_vision',
  'nocturnal_thermograph',
]);

export interface BodyLike {
  mutations: readonly string[];
  implants: readonly string[];
  /** Wearing any faction disguise. */
  disguised: boolean;
  trueKin: boolean;
}

/** What a stranger sees of this body, in a fixed order. */
export function getVisibleMarks(body: BodyLike): BodyMark[] {
  const marks = new Set<BodyMark>();
  for (const m of body.mutations) {
    const mark = MUTATION_MARKS[m];
    if (mark && !(body.disguised && CLOTH_HIDES.has(mark))) marks.add(mark);
  }
  if (body.implants.some((c) => VISIBLE_IMPLANTS.has(c))) marks.add('chrome');
  const order: BodyMark[] = ['second_head', 'extra_arms', 'wings', 'extra_legs', 'chrome', 'lantern_eyes', 'horns', 'carapace', 'glowing_skin', 'tail', 'gills'];
  return order.filter((m) => marks.has(m));
}

export function isMutationMark(mark: BodyMark): boolean {
  return mark !== 'chrome';
}

/** Templar scorn per visible mutation, and its floor. */
export const TEMPLAR_SNEER_PER_MARK = 30;
export const TEMPLAR_SNEER_CAP = 90;
/** Templar warmth for True Kin, and for chrome worn openly. */
export const TEMPLAR_TRUEKIN_WARMTH = 40;
export const CHROME_WARMTH = 20;

/** How a faction's standing bends, in their eyes, for this body. Zero for most. */
export function getBodyStanding(faction: string, marks: readonly BodyMark[], trueKin: boolean): number {
  const chrome = marks.includes('chrome');
  if (faction === 'chrome_zealots') {
    const mutant = marks.filter(isMutationMark).length;
    return -Math.min(TEMPLAR_SNEER_CAP, mutant * TEMPLAR_SNEER_PER_MARK) + (trueKin ? TEMPLAR_TRUEKIN_WARMTH : 0) + (chrome ? CHROME_WARMTH : 0);
  }
  if (faction === 'robots') return chrome ? CHROME_WARMTH : 0;
  return 0;
}

export function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const TEMPLAR_SNEERS = [
  'Cover that, if you mean to stand in a clean place.',
  'The flesh wanders when the mind is idle. Yours has wandered far.',
  'We fitted chrome so we would never have to look like you.',
];
const TEMPLAR_WARM = [
  'Clean lines. Kin of the old make, or near enough.',
  'You keep your shape. That is rarer than water out here.',
];
const TEMPLAR_CHROME = ['Chrome on you, and honestly worn. Speak.'];

const FLINCH: Partial<Record<BodyMark, string[]>> = {
  second_head: ['Which of you do I answer?', 'Your other head is staring at my stock.', 'Two mouths. I hope only one of them drinks.'],
  extra_arms: ['Keep the extra hands where I can count them.', 'Four hands. My shelves are watching all of them.'],
  wings: ['Fold those in, please. The awning is old.', 'Mind the wings. Last flier through here took the lamp.'],
  extra_legs: ['You came in on more legs than you need.'],
};

/**
 * A remark on the pilgrim's body, or null. Picked by hash of the seed and the speaker, so the same
 * person always says the same thing. Templars speak to mutation and kinship; anyone else may flinch
 * at what no cloth hides.
 */
export function getBodyRemark(seed: string, speaker: { name: string; faction: string }, marks: readonly BodyMark[], trueKin: boolean): string | null {
  const h = hashText(`${seed}|remark|${speaker.name}`);
  if (speaker.faction === 'chrome_zealots') {
    if (marks.some(isMutationMark)) return TEMPLAR_SNEERS[h % TEMPLAR_SNEERS.length];
    if (trueKin) return TEMPLAR_WARM[h % TEMPLAR_WARM.length];
    if (marks.includes('chrome')) return TEMPLAR_CHROME[0];
    return null;
  }
  if (speaker.faction === 'merchants') {
    const striking = marks.find((m) => FLINCH[m]);
    if (!striking) return null;
    // Not everyone remarks on it: about two in three.
    if (h % 3 === 0) return null;
    const lines = FLINCH[striking]!;
    return lines[(h >>> 3) % lines.length];
  }
  return null;
}

/** Mental mutations that let the pilgrim hear what someone is thinking. */
export const MIND_READING: ReadonlySet<string> = new Set(['beguiling', 'domination', 'sunder_mind', 'clairvoyance', 'mental_mirror']);

export function readsMinds(mutations: readonly string[]): boolean {
  return mutations.some((m) => MIND_READING.has(m));
}

/** A telepath hears the merchant's real floor: terms move this far their way (inside the usual clamps). */
export const MIND_TRADE_NUDGE = 0.05;

/** Odds that a Will contest pulls a thought out of someone. */
export function getMindPullChance(wil: number, theirWil: number, level: number, theirLevel: number): number {
  const p = 0.45 + (wil - theirWil) * 0.03 + (level - theirLevel) * 0.02;
  return Math.max(0.05, Math.min(0.9, p));
}

/** Odds that Ego talks down someone who has turned on you. */
export function getTalkDownChance(ego: number, theirWil: number, level: number, theirLevel: number): number {
  const p = 0.4 + (ego - theirWil) * 0.04 + (level - theirLevel) * 0.02;
  return Math.max(0.05, Math.min(0.9, p));
}

/** Effective Intelligence that reads the Fourth-Reign Slate with no Sultan's presence to wake it. */
export const SLATE_DECODE_INT = 24;
/** Intelligence that sees how close it came. */
export const SLATE_NOTE_INT = 18;
/** Implants that read the slate's cipher outright. */
export const SLATE_READING_IMPLANTS: ReadonlySet<string> = new Set(['neural_coprocessor', 'optical_bioscanner']);

export function canDecodeSlateAnywhere(int: number, implants: readonly string[]): boolean {
  return int >= SLATE_DECODE_INT || implants.some((c) => SLATE_READING_IMPLANTS.has(c));
}
