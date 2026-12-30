/** The four act cutscenes, as their player (SceneCutscene) needs them. */
import { ACT_ONE_ART, ACT_ONE_STILLS, ACT_ONE_TITLE } from './actOneArt';
import { SLAM, SOUND_TAIL as ONE_TAIL, STRAIN, TOTAL as ONE_TOTAL } from './actOneTimes';
import { ACT_TWO_ART, ACT_TWO_STILLS, ACT_TWO_TITLE } from './actTwoArt';
import { DARK_AT, DROPS, SOUND_TAIL as TWO_TAIL, TOTAL as TWO_TOTAL } from './actTwoTimes';
import { ACT_THREE_ART, ACT_THREE_STILLS, ACT_THREE_TITLE } from './actThreeArt';
import { DARK_AT as THREE_DARK, SOUND_TAIL as THREE_TAIL, STRIKES, TOTAL as THREE_TOTAL } from './actThreeTimes';
import { ACT_FOUR_ART, ACT_FOUR_STILLS, ACT_FOUR_TITLE } from './actFourArt';
import { DARK_AT as FOUR_DARK, SOUND_TAIL as FOUR_TAIL, SPLIT, TOTAL as FOUR_TOTAL } from './actFourTimes';
import type { CutsceneScene } from './sceneKit';

/** One still of a scene: which moment of it, and from when it stands, so that it keeps time with the same sound */
export interface CutsceneStill {
  file: string;
  moment: number;
  from: number;
}
export interface Cutscene {
  act: number;
  /** In seconds, and how long the sound may ring on after it */
  total: number;
  tail: number;
  /** The way to skip it is shown until then */
  hintUntil: number;
  /** One moment of every kind of painting in it, shown once behind the smoke, or its first time would stall */
  rehearse: number[];
  /** For Lite Mode, reduced motion and machines the scene is too much for */
  stills: CutsceneStill[];
  /** Each still goes dark before the next one stands there, instead of melting into it */
  apart?: boolean;
  /** When the stills go black, and how many seconds that takes */
  dark: number;
  darkens: number;
  open: (canvas: HTMLCanvasElement) => Promise<CutsceneScene>;
  sound: () => Promise<(ctx: BaseAudioContext, out: AudioNode) => () => void>;
  /** What the living scene is painted with */
  art: string[];
}

const CUTSCENES: Record<number, Cutscene> = {
  1: {
    act: 1,
    total: ONE_TOTAL,
    tail: ONE_TAIL,
    hintUntil: STRAIN,
    rehearse: [2, 4.6, 5.4, 6.9, 9.2, 0],
    stills: ACT_ONE_STILLS,
    dark: SLAM,
    darkens: 0,
    open: async (canvas) => (await import('./actOneScene')).createActOne({ canvas, art: ACT_ONE_ART, title: ACT_ONE_TITLE }),
    sound: async () => (await import('./actOneSound')).playActOne,
    art: Object.values(ACT_ONE_ART),
  },
  2: {
    act: 2,
    total: TWO_TOTAL,
    tail: TWO_TAIL,
    hintUntil: DROPS[2].at,
    rehearse: [1.2, 4.4, 7.4, 9.45, 10, 0],
    stills: ACT_TWO_STILLS,
    dark: DARK_AT,
    darkens: 0.55,
    open: async (canvas) => (await import('./actTwoScene')).createActTwo({ canvas, art: ACT_TWO_ART, title: ACT_TWO_TITLE }),
    sound: async () => (await import('./actTwoSound')).playActTwo,
    art: [ACT_TWO_ART.hall, ...ACT_TWO_ART.ribs],
  },
  3: {
    act: 3,
    total: THREE_TOTAL,
    tail: THREE_TAIL,
    hintUntil: STRIKES[1],
    rehearse: [1.4, 4.05, 6.38, 7.5, 9.5, 0],
    stills: ACT_THREE_STILLS,
    apart: true,
    dark: THREE_DARK,
    darkens: 0.5,
    open: async (canvas) => (await import('./actThreeScene')).createActThree({ canvas, art: ACT_THREE_ART, title: ACT_THREE_TITLE }),
    sound: async () => (await import('./actThreeSound')).playActThree,
    art: [ACT_THREE_ART.sky, ACT_THREE_ART.hill, ACT_THREE_ART.near, ACT_THREE_ART.foot, ...ACT_THREE_ART.wrecks],
  },
  4: {
    act: 4,
    total: FOUR_TOTAL,
    tail: FOUR_TAIL,
    hintUntil: SPLIT,
    rehearse: [1, 3.2, 4.2, 5.2, 6.8, 8.6, 9.6, 10.4, 12.2, 0],
    stills: ACT_FOUR_STILLS,
    apart: true,
    dark: FOUR_DARK,
    darkens: 0,
    open: async (canvas) => (await import('./actFourScene')).createActFour({ canvas, art: ACT_FOUR_ART, title: ACT_FOUR_TITLE }),
    sound: async () => (await import('./actFourSound')).playActFour,
    art: [ACT_FOUR_ART.spiral, ACT_FOUR_ART.left, ACT_FOUR_ART.right, ACT_FOUR_ART.bare, ACT_FOUR_ART.face, ...ACT_FOUR_ART.things, ...ACT_FOUR_ART.limbs],
  },
};

export const getCutscene = (act: number): Cutscene => CUTSCENES[Math.min(4, Math.max(1, act))];

/** What the cutscene that opens this act will ask for, to be fetched ahead of it */
export const getCutsceneUrls = (act: number, lite: boolean): string[] => {
  const scene = CUTSCENES[act];
  return !scene ? [] : lite ? scene.stills.map((s) => s.file) : scene.art;
};
