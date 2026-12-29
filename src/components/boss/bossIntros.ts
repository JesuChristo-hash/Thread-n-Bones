import { BOSS_DISPLAY_META } from '../../data/mapGenerator';
import { BOSSES_MET_KEY } from '../../utils/lessonFlags';
import type { BossName } from './BossFigure';

export type IntroducedBoss = 'BoneLord' | 'The Weaver' | 'Zealot' | 'The Begotten';

/** A boss about to be faced. While the duel has one, its entrance stands over the board and the hand waits. */
export interface BossIntro {
  type: IntroducedBoss;
  art: BossName;
  eyebrow: string;
  subtitle: string;
  /** Met before, in this or an earlier run: the entrance is over in a moment */
  brief: boolean;
}

const INTROS: Record<IntroducedBoss, { art: BossName; eyebrow: string; subtitle?: string }> = {
  // On the map his sockets are still dark
  BoneLord: { art: 'ossifex', eyebrow: 'Final Reckoning · Act IV', subtitle: 'Embers wake in every socket and turn toward the runnel.' },
  'The Weaver': { art: 'weaver', eyebrow: 'Act Boss · The Loom' },
  Zealot: { art: 'zealot', eyebrow: 'Act Boss · The Steeple' },
  'The Begotten': { art: 'begotten', eyebrow: 'Act Boss · The Rotary Press' },
};

/** Which bosses this copy of the game has met, so that nobody sits through a whole entrance every run */
const readMet = (): string[] => {
  try {
    const met = JSON.parse(window.localStorage.getItem(BOSSES_MET_KEY) ?? '[]');
    return Array.isArray(met) ? met : [];
  } catch {
    return [];
  }
};

/** `always` plays the whole entrance however often it has been seen (the Dev Menu), and does not count as meeting */
export const makeBossIntro = (type: IntroducedBoss, always: boolean): BossIntro => {
  const met = readMet();
  const brief = !always && met.includes(type);
  if (!always && !brief) {
    try {
      window.localStorage.setItem(BOSSES_MET_KEY, JSON.stringify([...met, type]));
    } catch {
      // Nothing can be kept here: the whole entrance plays again next time
    }
  }
  return { type, subtitle: BOSS_DISPLAY_META[type].glimpse, ...INTROS[type], brief };
};
