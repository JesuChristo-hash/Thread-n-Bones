/**
 * The heavy blows of Act II's two guardians: words and numbers. Pure: no engine imports, no RNG.
 *
 * Each is told before it lands (`windup` on the actor, like the Cherub's Gilded Reaping), so it may hurt whatever
 * the pilgrim wears; `runGuardianBlow` (engine/bosses.ts) carries it out. Keyed by actor id, so a guardian in an
 * old save has its blow too.
 */
export interface GuardianBlow {
  /** Shown on the popup over whoever it hits. */
  tag: string;
  /** `tide`: every open tile it can see within `radius` of itself. `leap`: the 3x3 round its mark, and it lands there. */
  shape: 'tide' | 'leap';
  radius: number;
  /** How near its mark must be before it begins, in tiles. */
  from: number;
  within: number;
  /** Turns of the pilgrim's between the warning and the blow. */
  warning: number;
  /** Raw damage, less a share of the victim's AV (MARKED_BLOW_AV), and never under `least`. */
  damage: readonly [number, number];
  least: number;
  /** Its own turns before it can begin again. */
  cooldown: number;
  /** Chance to rust one worn piece of whoever it hits. */
  rust: number;
  /** Bleeding it leaves, in turns. */
  bleed: number;
  warnLine: string;
  landLine: string;
  hurtLine: string;
  epitaph: string;
  death: 'acid' | 'melee';
  /**
   * Teeth beyond its stratum's (tobTeeth), and its health over the plain creature's. Oxblood is slow, so its touch
   * may bite; Marrowgrin is quick, and four more teeth on it killed 15 Consuls in 24. These come on top of the stratum's own (`tobTeeth.ts`): when that rises, lower these.
   */
  teeth: number;
  hpFactor: number;
  hpBonus: number;
}

/** A marked blow lands with its whole weight: worn or grown, only one point of AV in this many counts against it. */
export const MARKED_BLOW_AV = 3;
/** What the Look card says of whoever deals one. */
export const MARKED_BLOW_NOTE = 'the ground before its worst blow. Armour counts for only a third against that one: step off';

export const GUARDIAN_BLOWS: Record<string, GuardianBlow> = {
  'guardian-act2-regulator': {
    tag: 'TIDE',
    shape: 'tide',
    radius: 2,
    from: 1,
    within: 2,
    warning: 2,
    damage: [30, 39],
    least: 8,
    cooldown: 3,
    rust: 0.5,
    bleed: 0,
    warnLine: 'Oxblood heaps itself up like a wave about to break: the ground two steps around it is marked. Get clear!',
    landLine: 'Oxblood falls outward in a red tide!',
    hurtLine: 'The red tide scours you',
    epitaph: 'Drowned in the red tide of Oxblood the Rust-Warden',
    death: 'acid',
    teeth: 1,
    hpFactor: 3.2,
    hpBonus: 150,
  },
  'guardian-act2-filter-heart': {
    tag: 'POUNCE',
    shape: 'leap',
    radius: 1,
    from: 2,
    within: 5,
    warning: 2,
    damage: [27, 37],
    least: 7,
    cooldown: 3,
    rust: 0,
    bleed: 3,
    warnLine: 'Marrowgrin flattens to the floor and fixes on a patch of ground: it is marked. Get clear!',
    landLine: 'Marrowgrin comes down on the marked ground, all teeth!',
    hurtLine: 'Marrowgrin lands on you',
    epitaph: 'Run down in the chutes by Marrowgrin the Chute-Stalker',
    death: 'melee',
    teeth: 0,
    hpFactor: 2.4,
    hpBonus: 40,
  },
};

export function getGuardianBlow(actorId: string): GuardianBlow | undefined {
  return GUARDIAN_BLOWS[actorId];
}
