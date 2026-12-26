/**
 * Pass C: Dynamic 2D anatomical paper-doll layout & wireframe silhouettes.
 * Pure LF module, zero runtime engine imports, zero RNG.
 * Never branches on calling/caste name — derives bands strictly from actor.bodyParts slots.
 */
import { type BodyPlanId, inferBodyPlan } from './tobAnatomy';

export const ALL_BODY_PLANS: readonly BodyPlanId[] = [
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

export interface PaperDollSilhouette {
  id: BodyPlanId;
  label: string;
  caption: string;
  /** SVG path strings in a 100x120 viewBox. */
  svgPaths: readonly string[];
}

export const PAPER_DOLL_SILHOUETTES: Record<BodyPlanId, PaperDollSilhouette> = {
  humanoid: {
    id: 'humanoid',
    label: 'Humanoid',
    caption: 'Bipedal frame',
    svgPaths: [
      'M40 16 A10 10 0 1 1 60 16 A10 10 0 1 1 40 16 Z',
      'M46 26 L54 26 L54 32 L46 32 Z',
      'M32 34 L68 34 L62 72 L38 72 Z',
      'M32 36 L18 52 L16 68',
      'M68 36 L82 52 L84 68',
      'M40 72 L36 108 L29 112',
      'M60 72 L64 108 L71 112',
    ],
  },
  quadruped: {
    id: 'quadruped',
    label: 'Quadruped',
    caption: 'Four-limbed hull',
    svgPaths: [
      'M16 42 L30 34 L34 48 L18 52 Z',
      'M32 42 L74 42 L78 66 L30 66 Z',
      'M76 48 L90 36',
      'M34 66 L30 104',
      'M44 66 L44 104',
      'M62 66 L62 104',
      'M72 66 L76 104',
    ],
  },
  insect: {
    id: 'insect',
    label: 'Insect',
    caption: 'Segmented carapace',
    svgPaths: [
      'M42 18 A8 7 0 1 1 58 18 A8 7 0 1 1 42 18 Z',
      'M44 12 L34 4',
      'M56 12 L66 4',
      'M36 32 L64 32 L60 54 L40 54 Z',
      'M38 58 L62 58 L56 92 L44 92 Z',
      'M36 38 L16 30 L10 46',
      'M64 38 L84 30 L90 46',
      'M36 48 L14 54 L10 72',
      'M64 48 L86 54 L90 72',
      'M40 66 L18 82 L14 104',
      'M60 66 L82 82 L86 104',
    ],
  },
  avian: {
    id: 'avian',
    label: 'Avian',
    caption: 'Winged frame',
    svgPaths: [
      'M43 18 A7 7 0 1 1 57 18 A7 7 0 1 1 43 18 Z',
      'M57 18 L66 21 L56 24',
      'M38 30 L62 30 L56 70 L44 70 Z',
      'M38 36 L10 26 L16 58 L38 52',
      'M62 36 L90 26 L84 58 L62 52',
      'M45 70 L42 104 L34 110',
      'M55 70 L58 104 L66 110',
    ],
  },
  serpent: {
    id: 'serpent',
    label: 'Serpent',
    caption: 'Coiled spine',
    svgPaths: [
      'M42 16 L58 16 L56 28 L44 28 Z',
      'M50 28 C28 36, 72 48, 50 62 C26 76, 74 88, 46 106 L34 112',
    ],
  },
  ooze: {
    id: 'ooze',
    label: 'Ooze',
    caption: 'Amorphous mass',
    svgPaths: [
      'M24 92 C14 70, 22 36, 50 32 C78 36, 86 70, 76 92 C66 104, 34 104, 24 92 Z',
      'M36 56 A4 4 0 1 1 44 56 A4 4 0 1 1 36 56 Z',
      'M56 64 A6 6 0 1 1 68 64 A6 6 0 1 1 56 64 Z',
    ],
  },
  flora: {
    id: 'flora',
    label: 'Flora',
    caption: 'Rooted stalk',
    svgPaths: [
      'M24 38 C28 16, 72 16, 76 38 Z',
      'M44 38 L56 38 L58 92 L42 92 Z',
      'M42 62 L24 54',
      'M58 68 L76 58',
      'M42 92 L24 108',
      'M50 92 L50 112',
      'M58 92 L76 108',
    ],
  },
  construct: {
    id: 'construct',
    label: 'Construct',
    caption: 'Chassis frame',
    svgPaths: [
      'M28 24 L72 24 L76 76 L24 76 Z',
      'M38 36 L62 36 L62 56 L38 56 Z',
      'M44 46 L56 46',
      'M30 76 L24 106 L38 106',
      'M70 76 L76 106 L62 106',
    ],
  },
  turret: {
    id: 'turret',
    label: 'Turret',
    caption: 'Fixed emitter',
    svgPaths: [
      'M32 32 L68 32 L68 58 L32 58 Z',
      'M68 41 L92 41 L92 49 L68 49',
      'M44 58 L56 58 L56 78 L44 78 Z',
      'M44 78 L22 108',
      'M56 78 L78 108',
      'M50 78 L50 112',
    ],
  },
};

export interface PaperDollPartLike {
  id: string;
  label: string;
  slot: string;
  severed?: boolean;
  grantedByItemId?: string;
  grantedByCyberneticId?: string;
}

export interface PaperDollNode<P extends PaperDollPartLike = PaperDollPartLike> {
  part: P;
  /** Position in the flat equipRows array so keyboard cursor stays 1:1 with the diagram. */
  flatIndex: number;
  side: 'left' | 'right' | 'center';
  tag?: 'RACK' | 'HH';
}

export interface PaperDollLayout<P extends PaperDollPartLike = PaperDollPartLike> {
  plan: BodyPlanId;
  silhouette: PaperDollSilhouette;
  floating: PaperDollNode<P>[];
  missile: PaperDollNode<P>[];
  crown: PaperDollNode<P>[];
  leftLimbs: PaperDollNode<P>[];
  center: PaperDollNode<P>[];
  rightLimbs: PaperDollNode<P>[];
  feet: PaperDollNode<P>[];
  allNodes: PaperDollNode<P>[];
}

function limbSide(part: PaperDollPartLike, seenCount: number): 'left' | 'right' {
  const id = part.id.toLowerCase();
  const label = part.label.toLowerCase();
  if (id.startsWith('l_') || id.includes('_l_') || label.includes('left')) return 'left';
  if (id.startsWith('r_') || id.includes('_r_') || label.includes('right')) return 'right';
  return seenCount % 2 === 0 ? 'right' : 'left';
}

function nodeTag(part: PaperDollPartLike): 'RACK' | 'HH' | undefined {
  if (part.grantedByCyberneticId) return 'RACK';
  if (part.grantedByItemId) return 'HH';
  return undefined;
}

/**
 * Derives a spatial 2D paper-doll layout purely from actor.bodyParts and body plan.
 * Overflow safety: any unrecognized slot lands in `center` so zero slots are ever dropped.
 */
export function buildPaperDollLayout<P extends PaperDollPartLike>(actor: {
  name: string;
  faction?: string;
  aiRole?: string;
  bodyParts: readonly P[];
}): PaperDollLayout<P> {
  const plan = inferBodyPlan(actor.name, actor.faction, actor.aiRole);
  const silhouette = PAPER_DOLL_SILHOUETTES[plan];
  const floating: PaperDollNode<P>[] = [];
  const missile: PaperDollNode<P>[] = [];
  const crown: PaperDollNode<P>[] = [];
  const leftLimbs: PaperDollNode<P>[] = [];
  const rightLimbs: PaperDollNode<P>[] = [];
  const center: PaperDollNode<P>[] = [];
  const feet: PaperDollNode<P>[] = [];
  const allNodes: PaperDollNode<P>[] = [];

  let limbCount = 0;
  for (let i = 0; i < actor.bodyParts.length; i++) {
    const part = actor.bodyParts[i];
    const tag = nodeTag(part);
    switch (part.slot) {
      case 'floating': {
        const node: PaperDollNode<P> = { part, flatIndex: i, side: 'left', tag };
        floating.push(node);
        allNodes.push(node);
        break;
      }
      case 'missile': {
        const node: PaperDollNode<P> = { part, flatIndex: i, side: 'right', tag };
        missile.push(node);
        allNodes.push(node);
        break;
      }
      case 'head':
      case 'face': {
        const node: PaperDollNode<P> = { part, flatIndex: i, side: 'center', tag };
        crown.push(node);
        allNodes.push(node);
        break;
      }
      case 'arm':
      case 'hand': {
        const side = limbSide(part, limbCount++);
        const node: PaperDollNode<P> = { part, flatIndex: i, side, tag };
        if (side === 'left') leftLimbs.push(node);
        else rightLimbs.push(node);
        allNodes.push(node);
        break;
      }
      case 'feet': {
        const node: PaperDollNode<P> = { part, flatIndex: i, side: 'center', tag };
        feet.push(node);
        allNodes.push(node);
        break;
      }
      case 'body':
      case 'back':
      default: {
        const node: PaperDollNode<P> = { part, flatIndex: i, side: 'center', tag };
        center.push(node);
        allNodes.push(node);
        break;
      }
    }
  }

  // Keep arm + hand paired cleanly on each side in anatomical top-to-bottom order.
  const limbRank = (n: PaperDollNode<P>) => {
    const lower = n.part.id.includes('_2') || n.part.label.toLowerCase().includes('lower') ? 2 : 0;
    const rack = n.part.grantedByCyberneticId ? 4 : n.part.grantedByItemId ? 6 : 0;
    const isHand = n.part.slot === 'hand' ? 1 : 0;
    return rack + lower + isHand;
  };
  leftLimbs.sort((a, b) => limbRank(a) - limbRank(b));
  rightLimbs.sort((a, b) => limbRank(a) - limbRank(b));

  return {
    plan,
    silhouette,
    floating,
    missile,
    crown,
    leftLimbs,
    center,
    rightLimbs,
    feet,
    allNodes,
  };
}

export type CyberneticSlotGroup = 'Head' | 'Face' | 'Body' | 'Back' | 'Arm' | 'Hands' | 'Feet';

export const CYBERNETIC_SLOT_GROUPS: readonly CyberneticSlotGroup[] = [
  'Head',
  'Face',
  'Body',
  'Back',
  'Arm',
  'Hands',
  'Feet',
];
