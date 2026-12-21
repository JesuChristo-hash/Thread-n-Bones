export interface DominationLink {
  originalBodyId: string;
  turnsLeft: number;
  /** Original body's HP when the mind left it; losing enough of it snaps the mind home. */
  bodyHpStart?: number;
  /** Host's own XP at takeover. Anything above this was earned by the pilot and goes home with them. */
  hostXpStart?: number;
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
 * Promotes a wall, pillar, or vault door tile into a sentient, high-AV follower.
 */
export function buildSentientWallActor(
  id: string,
  x: number,
  y: number,
  tileKind: string,
  wallHp?: number
): any {
  const isVault = tileKind === 'vault_door';
  const maxHp = Math.max(35, wallHp ?? (isVault ? 85 : 55));
  return {
    id,
    name: isVault ? 'Sentient Chrome Vault Door' : 'Animated Basalt Wall',
    glyph: isVault ? '+' : '#',
    color: isVault ? '#5eead4' : '#a8a29e',
    x,
    y,
    isPlayer: false,
    isFollower: true,
    faction: 'newly_sentient',
    hp: maxHp,
    maxHp,
    baseAV: 0,
    baseDV: 4,
    quickness: 85,
    naturalWeapon: {
      name: isVault ? 'bolt-studded slam' : 'basalt slam',
      diceCount: 2,
      diceSides: isVault ? 6 : 4,
      basePV: isVault ? 8 : 6,
      maxPV: isVault ? 12 : 9,
    },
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
    naturalAV: isVault ? 9 : 6,
    level: isVault ? 6 : 4,
    xp: 0,
    xpReward: 0,
    attrs: { str: isVault ? 24 : 20, agi: 10, tou: 24, int: 12, wil: 16, ego: 14 },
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
