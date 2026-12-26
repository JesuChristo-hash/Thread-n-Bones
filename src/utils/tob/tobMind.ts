import type { AnimateMaterial, AnimatedBody } from './tobAnimate';

export interface DominationLink {
  originalBodyId: string;
  turnsLeft: number;
  /** Original body's HP when the mind left it; losing enough of it snaps the mind home. */
  bodyHpStart?: number;
  /** Host's own XP at takeover. Anything above this was earned by the pilot and goes home with them. */
  hostXpStart?: number;
  /** Step 7: piloting Tob's Golem cockpit (no psychic tether countdown). */
  golemPilot?: boolean;
}

/** Psychic Glimmer that draws hunters, and the level below which none come. */
export const GLIMMER_HUNTER_MIN_GLIMMER = 20;
export const GLIMMER_HUNTER_MIN_LEVEL = 6;

/** Odds that a new stratum holds a Glimmer hunter: 12% at level 6, 9% more each level, 48% from level 10. */
export function getGlimmerHunterChance(glimmer: number, level: number): number {
  if (glimmer < GLIMMER_HUNTER_MIN_GLIMMER || level < GLIMMER_HUNTER_MIN_LEVEL) return 0;
  return Math.min(0.48, 0.12 + (level - GLIMMER_HUNTER_MIN_LEVEL) * 0.09);
}

/**
 * Quirk batch 8: a thing woken by Spray-a-Brain (tobAnimate's body), as an actor of its own: a Newly Sentient
 * Being, nobody's follower. `animated` marks it (material for fire, rooted, a risen corpse's last turn).
 */
export function buildAnimatedActor(
  id: string,
  x: number,
  y: number,
  body: AnimatedBody,
  animated: { material: AnimateMaterial; rooted?: boolean; crumblesAt?: number }
): any {
  return {
    id,
    name: body.name,
    glyph: body.glyph,
    color: body.color,
    x,
    y,
    isPlayer: false,
    isFollower: false,
    faction: 'newly_sentient',
    hp: body.hp,
    maxHp: body.hp,
    baseAV: body.av,
    baseDV: body.dv,
    quickness: body.quickness,
    naturalWeapon: { ...body.weapon },
    cybernetic: null,
    abilities: [],
    bodyParts: [],
    bleedTurns: 0,
    thirst: 0,
    ammo: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
    level: body.level,
    xp: 0,
    xpReward: 4 * body.level,
    attrs: { ...body.attrs },
    energy: 0,
    mutations: [],
    mutationRanks: {},
    inventory: [],
    waterDrams: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    aiRole: 'melee',
    animated,
  };
}

/**
 * Swaps consciousness between `player` and `target` inside `enemies`.
 * Both actors are updated in place, so references already held by the running turn (the
 * initiative queue, a blast's victim list) keep pointing at live actors. Callers must pass
 * actors that belong to the state being built, never to a previous one.
 */
export function swapActorBodies<T extends { id: string; isPlayer: boolean; isFollower?: boolean; isDormantBody?: boolean; faction: any }>(
  currentPlayer: T,
  targetHost: T,
  enemies: T[],
  markCurrentDormant: boolean
): { nextPlayer: T; nextEnemies: T[] } {
  currentPlayer.isPlayer = false;
  currentPlayer.isFollower = false;
  currentPlayer.isDormantBody = markCurrentDormant;
  targetHost.isPlayer = true;
  targetHost.isFollower = false;
  targetHost.isDormantBody = false;
  return {
    nextPlayer: targetHost,
    nextEnemies: enemies.filter((e) => e.id !== targetHost.id).concat(currentPlayer),
  };
}
