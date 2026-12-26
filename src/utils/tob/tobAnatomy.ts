import { buildAnatomyParts, type DynamicBodyPartLike } from './tobBuilds';

/**
 * Step 3A: Creature Symmetry — real anatomical body plans, species stat profiles,
 * and slot-based hand checks (pure, no runtime engine imports, no RNG).
 */
export type BodyPlanId =
  | 'humanoid'
  | 'quadruped'
  | 'insect'
  | 'avian'
  | 'serpent'
  | 'ooze'
  | 'flora'
  | 'construct'
  | 'turret';

export const ALL_BODY_PLAN_IDS: readonly BodyPlanId[] = [
  'humanoid',
  'quadruped',
  'insect',
  'avian',
  'serpent',
  'ooze',
  'flora',
  'construct',
  'turret',
];

const PLURAL_LIMB_WORDS = new Set([
  'feet',
  'antennae',
  'teeth',
  'hooves',
  'forepaws',
  'forelegs',
  'midlegs',
  'hindlegs',
  'hindpaws',
  'paws',
  'legs',
  'hands',
  'arms',
  'pincers',
  'treads',
  'wings',
  'talons',
  'claws',
  'eyes',
  'mandibles',
  'tentacles',
  'tendrils',
  'fins',
]);

const SINGULAR_S_LIMB_WORDS = new Set([
  'chassis',
  'mass',
  'harness',
  'carapace',
  'thorax',
  'pelvis',
  'proboscis',
  'iris',
  'dermis',
  'epidermis',
  'nexus',
  'focus',
  'apparatus',
  'plexus',
  'lens',
]);

/** True when an anatomical slot label names a paired/plural limb (e.g. Feet, Pincers, Treads, Forelegs). */
export function isPluralLimbLabel(label: string): boolean {
  const words = label.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const head = words[words.length - 1] ?? '';
  if (!head) return false;
  if (PLURAL_LIMB_WORDS.has(head)) return true;
  if (SINGULAR_S_LIMB_WORDS.has(head)) return false;
  return head.endsWith('s') && !/(?:ss|us|is|os)$/.test(head);
}

/** Selects the proper English indefinite article ("a" or "an") for a singular noun phrase. */
export function selectIndefiniteArticle(phrase: string): 'a' | 'an' {
  const first = phrase.trim().toLowerCase().split(/\s+/)[0] ?? '';
  if (!first) return 'a';
  if (/^(?:hour|honest|honor|heir)/.test(first)) return 'an';
  if (/^(?:uni|use|user|utensil|euro|one|once|utility)/.test(first)) return 'a';
  return /^[aeiou]/.test(first) ? 'an' : 'a';
}

/**
 * Formats a severed-limb loot description with correct plurality and article agreement:
 * - Paired/plural slots drop the article: "Freshly severed feet still slick with blood."
 * - Singular slots pick "A" or "An" based on the leading word: "A freshly severed right hand...", "An arm..."
 */
export function describeSeveredLimb(
  label: string,
  opts?: { adjective?: string; suffix?: string }
): string {
  const noun = label.trim().toLowerCase() || 'limb';
  const adj = (opts?.adjective ?? 'freshly severed').trim();
  const suffix = opts?.suffix ?? 'still slick with blood.';
  const body = adj ? `${adj} ${noun}` : noun;
  const lead = isPluralLimbLabel(label)
    ? body.charAt(0).toUpperCase() + body.slice(1)
    : (() => {
        const art = selectIndefiniteArticle(body);
        return `${art.charAt(0).toUpperCase() + art.slice(1)} ${body}`;
      })();
  return suffix ? `${lead} ${suffix}` : lead;
}

function part(
  id: string,
  label: string,
  slot: string,
  severable: boolean
): DynamicBodyPartLike<any> {
  return { id, label, slot, severable, severed: false, regrowTurns: 0, equipped: null };
}

/** Builds the anatomical slot list for a creature's body plan plus any dynamic mutations. */
export function buildBodyPlanParts(
  plan: BodyPlanId,
  mutations: readonly string[] = [],
  cybernetics: readonly string[] = []
): DynamicBodyPartLike<any>[] {
  if (plan === 'humanoid') {
    return buildAnatomyParts(mutations, cybernetics);
  }

  const parts: DynamicBodyPartLike<any>[] = [];
  switch (plan) {
    case 'quadruped':
      parts.push(
        part('head', 'Head', 'head', false),
        part('face', 'Face', 'face', true),
        part('body', 'Body', 'body', false),
        part('back', 'Back', 'back', false),
        part('feet', 'Forepaws', 'feet', true),
        part('feet_hind', 'Hind Paws', 'feet', true),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
    case 'insect':
      parts.push(
        part('head', 'Head', 'head', false),
        part('body', 'Body', 'body', false),
        part('back', 'Back', 'back', false),
        part('feet', 'Forelegs', 'feet', true),
        part('feet_mid', 'Midlegs', 'feet', true),
        part('feet_hind', 'Hindlegs', 'feet', true),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
    case 'avian':
      parts.push(
        part('head', 'Head', 'head', false),
        part('face', 'Face', 'face', true),
        part('body', 'Body', 'body', false),
        part('back', 'Back', 'back', false),
        part('feet', 'Talons', 'feet', true),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
    case 'serpent':
      parts.push(
        part('head', 'Head', 'head', false),
        part('face', 'Face', 'face', true),
        part('body', 'Body', 'body', false),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
    case 'ooze':
      parts.push(
        part('body', 'Gelatinous Mass', 'body', false),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
    case 'flora':
      parts.push(
        part('head', 'Crown', 'head', false),
        part('body', 'Stalk', 'body', false),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
    case 'construct':
      parts.push(
        part('body', 'Chassis', 'body', false),
        part('missile', 'Weapon Mount', 'missile', false),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
    case 'turret':
      parts.push(
        part('body', 'Mount', 'body', false),
        part('missile', 'Emitter Mount', 'missile', false),
        part('floating', 'Floating Nearby', 'floating', false)
      );
      break;
  }

  if (mutations.includes('multiple_arms')) {
    parts.push(
      part('r_arm_2', 'Lower Right Arm', 'arm', true),
      part('l_arm_2', 'Lower Left Arm', 'arm', true),
      part('r_hand_2', 'Lower Right Hand', 'hand', true),
      part('l_hand_2', 'Lower Left Hand', 'hand', true)
    );
  }
  if (mutations.includes('two_headed')) {
    parts.push(
      part('head_2', 'Second Head', 'head', true),
      part('face_2', 'Second Face', 'face', true)
    );
  }
  if (mutations.includes('multiple_legs')) {
    parts.push(part('feet_2', 'Hind Feet', 'feet', true));
  }

  return parts;
}

/** Infers a creature's anatomical body plan from its name, faction, and AI role. */
export function inferBodyPlan(name: string, faction?: string, aiRole?: string): BodyPlanId {
  if (aiRole === 'turret' || /turret/i.test(name)) return 'turret';
  if (/ooze|jelly|amalgam|oxblood/i.test(name) || faction === 'oozes') return 'ooze';
  if (/spore|plantain|mycelial|banana/i.test(name) || faction === 'fungi' || faction === 'hive') return 'flora';
  if (/\bant\b|worker ant|scorpion|mantis|beetle|crab|skitter|tick|crawler/i.test(name) || faction === 'insects') {
    return 'insect';
  }
  if (/vulture|heron/i.test(name)) return 'avian';
  if (/adder/i.test(name)) return 'serpent';
  if (/\brat\b|coyote|hound|marrowgrin|red stray|scree ram/i.test(name)) return 'quadruped';
  if (/drone|pyramid|tile-sweeper|animated |sentient chrome vault door|cistern-mind/i.test(name)) return 'construct';
  return 'humanoid';
}

/** True when the actor currently has at least one unsevered hand slot (falls back to body-plan inference). */
export function actorHasHands(actor: {
  name: string;
  bodyParts?: readonly { slot: string; severed?: boolean }[];
}): boolean {
  if (actor.bodyParts && actor.bodyParts.length > 0) {
    return actor.bodyParts.some((bp) => bp.slot === 'hand' && !bp.severed);
  }
  return inferBodyPlan(actor.name) === 'humanoid';
}

/** Default species genotype and mental/toughness attributes for template creatures. */
export function inferSpeciesProfile(
  _name: string,
  faction?: string,
  _isBoss?: boolean
): { genotype: 'mutant' | 'truekin'; tou: number; int: number; wil: number; ego: number } {
  const genotype: 'mutant' | 'truekin' =
    faction === 'robots' || faction === 'chrome_zealots' ? 'truekin' : 'mutant';

  switch (faction) {
    case 'insects':
      return { genotype, tou: 16, int: 6, wil: 10, ego: 6 };
    case 'oozes':
      return { genotype, tou: 18, int: 5, wil: 10, ego: 5 };
    case 'beasts':
      return { genotype, tou: 16, int: 8, wil: 12, ego: 8 };
    case 'fungi':
    case 'hive':
      return { genotype, tou: 17, int: 8, wil: 13, ego: 9 };
    case 'undead':
      return { genotype, tou: 16, int: 9, wil: 12, ego: 8 };
    case 'apes':
      return { genotype, tou: 18, int: 11, wil: 13, ego: 11 };
    case 'robots':
      return { genotype, tou: 18, int: 15, wil: 16, ego: 10 };
    default:
      return { genotype, tou: 16, int: 13, wil: 15, ego: 14 };
  }
}
