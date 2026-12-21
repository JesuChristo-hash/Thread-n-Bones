/**
 * Blood Pacts: the Peddler's under-the-counter bargains. Each can be struck once in a whole run and
 * lasts to its end. They are the late sink for the Blood Bank, so prices sit far above relics.
 */
export type BloodPactId =
  | 'clotted_vein'
  | 'cauterized_heart'
  | 'standing_tithe'
  | 'marrow_font'
  | 'red_litany'
  | 'willing_vessel';

export interface BloodPactDef {
  id: BloodPactId;
  name: string;
  cost: number;
  description: string;
}

export const BLOOD_PACTS: Record<BloodPactId, BloodPactDef> = {
  clotted_vein: {
    id: 'clotted_vein',
    name: 'Clotted Vein',
    cost: 60,
    description: 'Your wounds seep slowly. While you Bleed Out, the leak worsens only every other turn.',
  },
  cauterized_heart: {
    id: 'cauterized_heart',
    name: 'Cauterized Heart',
    cost: 90,
    description: 'The first turn you lose Blood in each duel opens no wound.',
  },
  standing_tithe: {
    id: 'standing_tithe',
    name: 'Standing Tithe',
    cost: 50,
    description: 'Begin every duel at +1 on the Blood Gauge.',
  },
  marrow_font: {
    id: 'marrow_font',
    name: 'Marrow Font',
    cost: 40,
    description: 'Begin every duel with +2 Bones.',
  },
  red_litany: {
    id: 'red_litany',
    name: 'The Red Litany',
    cost: 80,
    description: 'Every creature now in your deck gains +1 Health.',
  },
  willing_vessel: {
    id: 'willing_vessel',
    name: 'A Willing Vessel',
    cost: 100,
    description: 'A rare creature climbs out of the jar and joins your deck.',
  },
};

export const ALL_BLOOD_PACT_IDS = Object.keys(BLOOD_PACTS) as BloodPactId[];

/** The Peddler lifts the counter in the last act, and everywhere from New Game + on. */
export const arePactsOffered = (act: number, finalBossesDefeated: number): boolean =>
  act >= 4 || finalBossesDefeated >= 1;

/** Drops anything a hand-edited or newer save holds that this build does not know. */
export const sanitizeBloodPacts = (raw: unknown): BloodPactId[] =>
  Array.isArray(raw) ? ALL_BLOOD_PACT_IDS.filter(id => raw.includes(id)) : [];

export interface BleedState {
  /** Ounces the next leak takes; 0 while there is no wound. */
  next: number;
  openedTurn: number;
  /** Clotted Vein: this size of leak has been paid once already. */
  repeated: boolean;
}

export const NO_BLEED: BleedState = { next: 0, openedTurn: 0, repeated: false };

/** The wound after one leak: an ounce worse, or every second leak with the Clotted Vein. */
export const advanceBleed = (bleed: BleedState, clotted: boolean): BleedState =>
  clotted && !bleed.repeated
    ? { ...bleed, repeated: true }
    : { ...bleed, next: bleed.next + 1, repeated: false };
