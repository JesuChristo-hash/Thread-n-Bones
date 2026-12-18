export interface DominationLink {
  originalBodyId: string;
  turnsLeft: number;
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
    av: isVault ? 9 : 6,
    dv: 2,
    naturalAV: isVault ? 9 : 6,
    level: isVault ? 6 : 4,
    xp: 0,
    xpValue: 0,
    attrs: { str: isVault ? 24 : 20, agi: 10, tou: 24, int: 12, wil: 16, ego: 14 },
    speed: 85,
    energy: 0,
    mutations: [],
    mutationRanks: {},
    cooldowns: {},
    inventory: [],
    equipment: {},
    limbs: [],
    waterDrams: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    ai: 'melee',
  };
}

/**
 * Swaps consciousness between `player` and `target` inside `enemies`.
 * Returns the new player actor and updated enemies array.
 */
export function swapActorBodies<T extends { id: string; isPlayer: boolean; isFollower?: boolean; isDormantBody?: boolean; faction: any }>(
  currentPlayer: T,
  targetHost: T,
  enemies: T[],
  markCurrentDormant: boolean
): { nextPlayer: T; nextEnemies: T[] } {
  const vacated: T = {
    ...currentPlayer,
    isPlayer: false,
    isFollower: false,
    isDormantBody: markCurrentDormant,
  };
  const nextPlayer: T = {
    ...targetHost,
    isPlayer: true,
    isFollower: false,
    isDormantBody: false,
  };
  const nextEnemies = enemies
    .filter((e) => e.id !== targetHost.id)
    .concat(vacated);
  return { nextPlayer, nextEnemies };
}
