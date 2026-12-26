/**
 * Pass C: Dynamic 2D anatomical paper-doll layout & sculpted diagnostic silhouettes.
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

export type PaperDollZone = 'crown' | 'center' | 'leftLimbs' | 'rightLimbs' | 'feet';

export interface PaperDollSegment {
  zone: PaperDollZone;
  /** Closed SVG path in a 100x120 viewBox. */
  d: string;
}

export interface PaperDollJoint {
  x: number;
  y: number;
  r?: number;
  zone: PaperDollZone;
}

export interface PaperDollSilhouette {
  id: BodyPlanId;
  label: string;
  caption: string;
  /** Primary SVG path strings in a 100x120 viewBox (kept populated for gate/test compatibility). */
  svgPaths: readonly string[];
  /** Region-tagged volumetric silhouette segments for reactive zone shading. */
  segments: readonly PaperDollSegment[];
  /** Fine etched interior anatomical/mechanical linework. */
  details: readonly string[];
  /** Surgical/schematic anchor joints tied to anatomical zones. */
  joints: readonly PaperDollJoint[];
}

function makeSilhouette(spec: {
  id: BodyPlanId;
  label: string;
  caption: string;
  segments: readonly PaperDollSegment[];
  details: readonly string[];
  joints: readonly PaperDollJoint[];
}): PaperDollSilhouette {
  return {
    ...spec,
    svgPaths: spec.segments.map((s) => s.d),
  };
}

export const PAPER_DOLL_SILHOUETTES: Record<BodyPlanId, PaperDollSilhouette> = {
  humanoid: makeSilhouette({
    id: 'humanoid',
    label: 'Humanoid',
    caption: 'Bipedal frame',
    segments: [
      {
        zone: 'crown',
        d: 'M50 8 C56 8 60 12 60 18 C60 22 57.5 26 54.5 27.5 L54 31 L46 31 L45.5 27.5 C42.5 26 40 22 40 18 C40 12 44 8 50 8 Z',
      },
      {
        zone: 'center',
        d: 'M45 31 L34 34 C31 35 30 37 31 40 L37 56 L36 68 L41 73 L59 73 L64 68 L63 56 L69 40 C70 37 69 35 66 34 L55 31 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M31 36 L23 41 L17 55 L14 67 L17 72 L21 71 L21 66 L25 57 L32 45 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M69 36 L77 41 L83 55 L86 67 L83 72 L79 71 L79 66 L75 57 L68 45 Z',
      },
      {
        zone: 'feet',
        d: 'M39 73 L35 90 L33 107 L26 112 L27 115 L39 115 L41 108 L45 90 L48 75 Z',
      },
      {
        zone: 'feet',
        d: 'M61 73 L65 90 L67 107 L74 112 L73 115 L61 115 L59 108 L55 90 L52 75 Z',
      },
    ],
    details: [
      'M44 18 L48 19 M56 18 L52 19',
      'M36 37 L50 40 L64 37 M50 32 L50 67',
      'M41 45 Q50 48 59 45 M42 51 Q50 54 58 51 M43 57 Q50 59 57 57',
      'M37 66 L63 66',
      'M36 91 L43 91 M57 91 L64 91',
    ],
    joints: [
      { x: 50, y: 17, r: 1.4, zone: 'crown' },
      { x: 50, y: 47, r: 1.6, zone: 'center' },
      { x: 25, y: 45, r: 1.4, zone: 'leftLimbs' },
      { x: 18, y: 66, r: 1.2, zone: 'leftLimbs' },
      { x: 75, y: 45, r: 1.4, zone: 'rightLimbs' },
      { x: 82, y: 66, r: 1.2, zone: 'rightLimbs' },
      { x: 39, y: 91, r: 1.3, zone: 'feet' },
      { x: 61, y: 91, r: 1.3, zone: 'feet' },
    ],
  }),

  quadruped: makeSilhouette({
    id: 'quadruped',
    label: 'Quadruped',
    caption: 'Four-limbed hull',
    segments: [
      {
        zone: 'crown',
        d: 'M11 43 L19 36 L24 27 L29 34 L35 36 L34 48 L22 50 L13 48 Z',
      },
      {
        zone: 'center',
        d: 'M33 38 C44 35 60 36 74 39 C80 41 83 47 81 55 C78 63 72 67 62 66 L44 67 C35 67 30 61 30 52 Z',
      },
      {
        zone: 'center',
        d: 'M80 44 C87 38 92 31 90 25 C88 29 84 35 77 41 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M33 61 L29 82 L27 104 L21 108 L29 109 L34 104 L37 83 L41 65 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M43 65 L42 84 L41 103 L37 106 L44 106 L47 84 L48 66 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M66 63 L73 78 L69 93 L71 106 L65 109 L75 109 L77 93 L82 77 L77 58 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M58 65 L62 81 L59 95 L60 105 L56 107 L64 107 L66 94 L67 80 L65 65 Z',
      },
      {
        zone: 'feet',
        d: 'M20 106 L31 106 L30 111 L20 110 Z M36 104 L45 104 L45 108 L36 108 Z M55 105 L65 105 L65 109 L55 109 Z M65 106 L76 106 L76 111 L65 110 Z',
      },
    ],
    details: [
      'M19 41 L23 41',
      'M35 42 C48 40 62 41 75 44',
      'M42 46 Q41 55 44 62 M50 45 Q49 55 52 62 M58 46 Q57 54 60 61',
      'M34 49 Q38 56 36 63 M71 48 Q75 55 72 62',
    ],
    joints: [
      { x: 23, y: 41, r: 1.4, zone: 'crown' },
      { x: 54, y: 50, r: 1.6, zone: 'center' },
      { x: 34, y: 78, r: 1.3, zone: 'leftLimbs' },
      { x: 75, y: 78, r: 1.3, zone: 'rightLimbs' },
      { x: 26, y: 108, r: 1.2, zone: 'feet' },
      { x: 71, y: 108, r: 1.2, zone: 'feet' },
    ],
  }),

  insect: makeSilhouette({
    id: 'insect',
    label: 'Insect',
    caption: 'Segmented carapace',
    segments: [
      {
        zone: 'crown',
        d: 'M50 12 C56 12 60 16 59 22 L54 27 L46 27 L41 22 C40 16 44 12 50 12 Z',
      },
      {
        zone: 'crown',
        d: 'M45 14 L41 7 L46 11 Z M55 14 L59 7 L54 11 Z',
      },
      {
        zone: 'center',
        d: 'M44 28 L35 34 L37 52 L44 55 L56 55 L63 52 L65 34 L56 28 Z',
      },
      {
        zone: 'center',
        d: 'M42 57 L35 68 C34 83 41 98 50 108 C59 98 66 83 65 68 L58 57 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M36 36 L22 25 L10 38 L13 40 L23 30 L36 40 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M36 46 L18 46 L9 64 L13 66 L21 51 L37 50 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M38 64 L19 76 L13 102 L17 103 L23 80 L39 69 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M64 36 L78 25 L90 38 L87 40 L77 30 L64 40 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M64 46 L82 46 L91 64 L87 66 L79 51 L63 50 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M62 64 L81 76 L87 102 L83 103 L77 80 L61 69 Z',
      },
      {
        zone: 'feet',
        d: 'M44 103 L40 113 L46 108 Z M56 103 L60 113 L54 108 Z',
      },
    ],
    details: [
      'M45 14 C38 8 31 6 24 9 M55 14 C62 8 69 6 76 9',
      'M42 18 A2 3 0 0 1 44 22 M58 18 A2 3 0 0 0 56 22',
      'M50 30 L50 53',
      'M37 68 Q50 72 63 68 M37 78 Q50 82 63 78 M40 88 Q50 92 60 88 M44 97 Q50 100 56 97',
    ],
    joints: [
      { x: 50, y: 19, r: 1.4, zone: 'crown' },
      { x: 50, y: 41, r: 1.5, zone: 'center' },
      { x: 50, y: 78, r: 1.5, zone: 'center' },
      { x: 20, y: 48, r: 1.3, zone: 'leftLimbs' },
      { x: 80, y: 48, r: 1.3, zone: 'rightLimbs' },
      { x: 50, y: 107, r: 1.2, zone: 'feet' },
    ],
  }),

  avian: makeSilhouette({
    id: 'avian',
    label: 'Avian',
    caption: 'Winged frame',
    segments: [
      {
        zone: 'crown',
        d: 'M44 12 C49 9 56 11 58 16 L67 19 L59 23 C58 26 55 28 53 30 L45 30 L43 24 C40 20 40 15 44 12 Z',
      },
      {
        zone: 'center',
        d: 'M44 30 L37 37 C35 50 39 64 45 73 L55 73 C61 64 65 50 63 37 L56 30 Z',
      },
      {
        zone: 'center',
        d: 'M45 73 L38 96 L46 93 L50 99 L54 93 L62 96 L55 73 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M38 35 L20 22 L7 25 L13 35 L9 43 L16 48 L14 56 L24 56 L37 52 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M62 35 L80 22 L93 25 L87 35 L91 43 L84 48 L86 56 L76 56 L63 52 Z',
      },
      {
        zone: 'feet',
        d: 'M43 74 L41 97 L34 108 L37 109 L42 103 L42 112 L45 112 L45 103 L48 108 L46 97 L47 74 Z',
      },
      {
        zone: 'feet',
        d: 'M57 74 L59 97 L66 108 L63 109 L58 103 L58 112 L55 112 L55 103 L52 108 L54 97 L53 74 Z',
      },
    ],
    details: [
      'M44 12 L37 9 L41 15 M52 17 L55 17',
      'M50 33 L50 68 M41 44 Q50 48 59 44',
      'M37 39 L14 31 M37 44 L15 42 M37 48 L19 52',
      'M63 39 L86 31 M63 44 L85 42 M63 48 L81 52',
    ],
    joints: [
      { x: 51, y: 18, r: 1.4, zone: 'crown' },
      { x: 50, y: 50, r: 1.5, zone: 'center' },
      { x: 24, y: 38, r: 1.4, zone: 'leftLimbs' },
      { x: 76, y: 38, r: 1.4, zone: 'rightLimbs' },
      { x: 43, y: 101, r: 1.2, zone: 'feet' },
      { x: 57, y: 101, r: 1.2, zone: 'feet' },
    ],
  }),

  serpent: makeSilhouette({
    id: 'serpent',
    label: 'Serpent',
    caption: 'Coiled spine',
    segments: [
      {
        zone: 'crown',
        d: 'M50 9 L58 16 L55 24 L45 24 L42 16 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M44 23 C33 25 30 33 35 40 L44 37 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M56 23 C67 25 70 33 65 40 L56 37 Z',
      },
      {
        zone: 'center',
        d: 'M44 24 L56 24 C58 34 74 39 74 52 C74 64 52 67 42 72 C35 75 36 80 46 83 C61 87 74 92 71 102 C68 110 52 113 30 108 C46 106 59 105 60 99 C61 94 48 92 34 88 C21 84 20 70 33 64 C45 58 61 57 61 51 C61 44 45 38 44 24 Z',
      },
      {
        zone: 'feet',
        d: 'M30 108 L23 105 L21 109 L25 113 L32 112 Z',
      },
    ],
    details: [
      'M50 9 L50 4 M50 5 L47 2 M50 5 L53 2',
      'M46 16 L48 18 M54 16 L52 18',
      'M50 28 L53 33 M64 46 L68 51 M62 59 L56 62 M34 69 L29 74 M35 83 L42 85 M64 95 L66 101',
    ],
    joints: [
      { x: 50, y: 17, r: 1.4, zone: 'crown' },
      { x: 67, y: 52, r: 1.5, zone: 'center' },
      { x: 30, y: 76, r: 1.5, zone: 'center' },
      { x: 26, y: 109, r: 1.2, zone: 'feet' },
    ],
  }),

  ooze: makeSilhouette({
    id: 'ooze',
    label: 'Ooze',
    caption: 'Amorphous mass',
    segments: [
      {
        zone: 'crown',
        d: 'M34 38 C36 22 64 22 66 38 C60 44 40 44 34 38 Z',
      },
      {
        zone: 'center',
        d: 'M22 92 C14 76 18 46 34 38 C44 33 56 33 66 38 C82 46 86 76 78 92 C70 103 30 103 22 92 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M23 58 C14 55 10 47 13 41 C16 37 22 42 20 48 C19 52 24 53 28 52 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M77 62 C86 58 91 50 87 44 C84 40 79 45 80 51 C81 55 76 57 72 56 Z',
      },
      {
        zone: 'feet',
        d: 'M18 96 C26 106 42 108 50 106 C58 108 74 106 82 96 C88 102 84 111 72 111 C61 111 56 108 50 111 C44 108 39 111 28 111 C16 111 12 102 18 96 Z',
      },
    ],
    details: [
      'M38 56 A5 5 0 1 1 48 56 A5 5 0 1 1 38 56 Z',
      'M55 68 A7 6 0 1 1 69 68 A7 6 0 1 1 55 68 Z',
      'M44 82 A3 3 0 1 1 50 82 A3 3 0 1 1 44 82 Z',
      'M34 74 L43 71 M58 49 A2.5 2.5 0 1 1 63 49 A2.5 2.5 0 1 1 58 49 Z',
    ],
    joints: [
      { x: 50, y: 31, r: 1.4, zone: 'crown' },
      { x: 43, y: 56, r: 1.6, zone: 'center' },
      { x: 62, y: 68, r: 1.6, zone: 'center' },
      { x: 16, y: 47, r: 1.2, zone: 'leftLimbs' },
      { x: 84, y: 50, r: 1.2, zone: 'rightLimbs' },
      { x: 50, y: 106, r: 1.3, zone: 'feet' },
    ],
  }),

  flora: makeSilhouette({
    id: 'flora',
    label: 'Flora',
    caption: 'Rooted stalk',
    segments: [
      {
        zone: 'crown',
        d: 'M18 40 C20 14 80 14 82 40 C70 46 30 46 18 40 Z',
      },
      {
        zone: 'center',
        d: 'M42 43 L58 43 C57 59 59 75 61 90 L39 90 C41 75 43 59 42 43 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M42 58 C31 54 22 46 14 52 C19 59 29 63 41 64 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M58 64 C69 60 78 52 86 58 C81 65 71 69 59 70 Z',
      },
      {
        zone: 'feet',
        d: 'M39 90 L22 103 L17 112 L25 109 L36 99 L42 113 L47 113 L48 97 L52 97 L53 113 L58 113 L64 99 L75 109 L83 112 L78 103 L61 90 Z',
      },
    ],
    details: [
      'M26 40 Q36 33 44 43 M74 40 Q64 33 56 43',
      'M50 22 A3 2 0 1 1 56 22 A3 2 0 1 1 50 22 Z M33 29 A2.5 2 0 1 1 38 29 A2.5 2 0 1 1 33 29 Z M64 28 A2 1.5 0 1 1 68 28 A2 1.5 0 1 1 64 28 Z',
      'M47 48 C46 62 48 75 46 86 M53 50 C54 64 52 76 54 86',
    ],
    joints: [
      { x: 50, y: 29, r: 1.5, zone: 'crown' },
      { x: 50, y: 66, r: 1.5, zone: 'center' },
      { x: 25, y: 55, r: 1.3, zone: 'leftLimbs' },
      { x: 75, y: 61, r: 1.3, zone: 'rightLimbs' },
      { x: 50, y: 98, r: 1.4, zone: 'feet' },
    ],
  }),

  construct: makeSilhouette({
    id: 'construct',
    label: 'Construct',
    caption: 'Chassis frame',
    segments: [
      {
        zone: 'crown',
        d: 'M38 14 L62 14 L66 24 L34 24 Z',
      },
      {
        zone: 'center',
        d: 'M28 26 L72 26 L76 34 L70 72 L30 72 L24 34 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M25 32 L14 36 L11 58 L14 70 L20 70 L18 60 L22 57 L24 44 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M75 32 L86 36 L89 58 L86 70 L80 70 L82 60 L78 57 L76 44 Z',
      },
      {
        zone: 'feet',
        d: 'M31 73 L24 109 L42 109 L44 73 Z',
      },
      {
        zone: 'feet',
        d: 'M69 73 L76 109 L58 109 L56 73 Z',
      },
    ],
    details: [
      'M41 19 L59 19',
      'M50 36 L60 47 L50 58 L40 47 Z M45 47 L55 47 M34 64 L66 64',
      'M28 84 L43 84 M27 94 L42 94 M25 103 L42 103',
      'M57 84 L72 84 M58 94 L73 94 M58 103 L75 103',
    ],
    joints: [
      { x: 50, y: 19, r: 1.4, zone: 'crown' },
      { x: 50, y: 47, r: 1.8, zone: 'center' },
      { x: 18, y: 44, r: 1.4, zone: 'leftLimbs' },
      { x: 82, y: 44, r: 1.4, zone: 'rightLimbs' },
      { x: 35, y: 92, r: 1.3, zone: 'feet' },
      { x: 65, y: 92, r: 1.3, zone: 'feet' },
    ],
  }),

  turret: makeSilhouette({
    id: 'turret',
    label: 'Turret',
    caption: 'Fixed emitter',
    segments: [
      {
        zone: 'crown',
        d: 'M38 22 C41 15 59 15 62 22 L62 29 L38 29 Z',
      },
      {
        zone: 'center',
        d: 'M26 30 L68 30 L72 37 L72 54 L68 60 L26 60 L22 54 L22 37 Z',
      },
      {
        zone: 'center',
        d: 'M42 60 L58 60 L60 76 L40 76 Z',
      },
      {
        zone: 'leftLimbs',
        d: 'M10 36 L22 36 L22 54 L10 54 L8 45 Z',
      },
      {
        zone: 'rightLimbs',
        d: 'M72 39 L93 39 L95 42 L95 49 L93 52 L72 52 Z',
      },
      {
        zone: 'feet',
        d: 'M40 76 L19 109 L27 111 L44 82 L47 82 L47 112 L53 112 L53 82 L56 82 L73 111 L81 109 L60 76 Z',
      },
    ],
    details: [
      'M47 22 A3 3 0 1 1 53 22 A3 3 0 1 1 47 22 Z',
      'M30 38 L58 38 M30 45 L58 45 M30 52 L58 52',
      'M80 39 L80 52 M87 39 L87 52 M41 68 L59 68',
    ],
    joints: [
      { x: 50, y: 22, r: 1.4, zone: 'crown' },
      { x: 47, y: 45, r: 1.6, zone: 'center' },
      { x: 15, y: 45, r: 1.3, zone: 'leftLimbs' },
      { x: 84, y: 45, r: 1.3, zone: 'rightLimbs' },
      { x: 50, y: 80, r: 1.4, zone: 'feet' },
    ],
  }),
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
