import { ALL_CARD_LOOKUP, SIGIL_MAPPING, TOKEN_CHIME, TOKEN_DAM, cloneCard, CardDef, RunStats } from '../data/gameData';
import { RITUAL_VOW_MAP, VowId } from '../utils/seededRng';

export const isCardNamed = (name: string | undefined, target: string): boolean =>
(name || '').replace(/^Elder\s+/i, '').trim().toLowerCase() === target.toLowerCase();

export interface EnemyAttackCaps {
  /** Most attack the opening back row may hold between all its creatures. */
  openingTotal: number;
  /** Most printed attack on any one opening creature. */
  openingSingle: number;
  /** 0-attack walls allowed in the opening back row. */
  openingWalls: number;
  /** Most attack on an Airborne opening creature, which flies past blockers. */
  openingAirborne: number;
  /** Most attack across the enemy's board and queue when reinforcements are added. */
  fieldTotal: number;
  /** Single creatures striking for this much or more are never queued as reinforcements. */
  bannedSingle: number;
}

const ENEMY_ATTACK_CAPS: EnemyAttackCaps[] = [
  { openingTotal: 2, openingSingle: 2, openingWalls: 0, openingAirborne: 1, fieldTotal: 3, bannedSingle: 4 },
  { openingTotal: 3, openingSingle: 2, openingWalls: 1, openingAirborne: Infinity, fieldTotal: 4, bannedSingle: 4 },
  { openingTotal: 4, openingSingle: 3, openingWalls: 1, openingAirborne: Infinity, fieldTotal: 5, bannedSingle: Infinity },
  // Act IV eases in: its first two fights sit halfway, then the full ceiling
  { openingTotal: 4, openingSingle: 4, openingWalls: 1, openingAirborne: Infinity, fieldTotal: 6, bannedSingle: Infinity },
  { openingTotal: 5, openingSingle: 4, openingWalls: 1, openingAirborne: Infinity, fieldTotal: 7, bannedSingle: Infinity },
];

/**
 * Attack ceilings for a regular enemy: they rise with each act, and once more after Act IV's second
 * fight (`level` is the fight within the act, from 1). New Game + keeps the highest.
 */
export const getEnemyAttackCaps = (stage: number, level: number, finalBossesDefeated: number): EnemyAttackCaps => {
  const act = Math.max(1, Math.floor(stage) || 1);
  const step = finalBossesDefeated >= 1 || act >= 5 || (act === 4 && level > 2) ? 5 : act;
  return ENEMY_ATTACK_CAPS[step - 1];
};

export const getStageBgClass = (s: number, isBoss: boolean): string => {
if (isBoss) return 'bg-gradient-to-b from-[#26080e] via-[#150508] to-[#080204]';
const cycle = ((s - 1) % 4) + 1;
switch (cycle) {
  case 1: // Stage 1: Deep Woodland Green
    return 'bg-gradient-to-b from-[#0a1611] via-[#08110d] to-[#050a08]';
  case 2: // Stage 2: Murky Wetlands Cyan/Slate
    return 'bg-gradient-to-b from-[#09171b] via-[#061115] to-[#04090c]';
  case 3: // Stage 3: Frigid Snowline Indigo
    return 'bg-gradient-to-b from-[#0f1322] via-[#0a0d18] to-[#060810]';
  case 4: // Stage 4: Dusk Fire Embers
    return 'bg-gradient-to-b from-[#180e18] via-[#110912] to-[#09040a]';
  default:
    return 'bg-gradient-to-b from-[#0a1611] via-[#08110d] to-[#050a08]';
}
};

export const applyBegottenStamp = (card: CardDef, rng: () => number): CardDef => {
  const stamped = cloneCard(card, 0);
  (stamped as any).isGoobertClone = true;
  if (rng() < 0.5) {
    return stamped; // 50% pristine stamp
  }
  const roll = rng();
  if (roll < 0.34) {
    const delta = rng() < 0.5 ? 1 : -1;
    stamped.attack = Math.max(0, (stamped.attack || 0) + delta);
  } else if (roll < 0.67) {
    const delta = rng() < 0.5 ? 1 : -1;
    stamped.health = Math.max(1, (stamped.health || 1) + delta);
  } else {
    const pool = Object.keys(SIGIL_MAPPING).filter(s => s !== 'Amorphous');
    if (pool.length > 0) {
      stamped.sigils = [pool[Math.floor(rng() * pool.length)]];
    }
  }
  return stamped;
};

/** Bones a sacrifice pays out: Marrow Lord pays 4, and the vow of Dry Marrow pays none at all. */
export const getSacrificeBones = (card: CardDef, activeVows: VowId[] = []): number =>
  activeVows.includes('dry_marrow') ? 0 : card.sigils.includes('Bone King') ? 4 : 1;

/**
 * Enemy side of Demon Spawn (Imps) and Dam Builder (Dams). Finds every bearer on the enemy
 * front line that has not spawned yet, marks it, and returns the tokens for the empty lanes
 * beside it. Tokens inherit the bearer's other crests, exactly as the player's do.
 */
export const spawnEnemyAdjacentTokens = (
  board: (CardDef | null)[]
): { lane: number; token: CardDef }[] => {
  const spawns: { lane: number; token: CardDef }[] = [];
  const isOpen = (lane: number) =>
    lane >= 0 && lane < board.length && !board[lane] && !spawns.some(s => s.lane === lane);
  board.forEach((card, lane) => {
    if (!card || (card as any).hasSpawnedTokens) return;
    const makesImps = card.sigils.includes('Demon Spawn');
    if (!makesImps && !card.sigils.includes('Dam Builder')) return;
    (card as any).hasSpawnedTokens = true;
    const crest = makesImps ? 'Demon Spawn' : 'Dam Builder';
    [lane - 1, lane + 1].filter(isOpen).forEach(target => {
      const token = cloneCard(makesImps ? TOKEN_CHIME : TOKEN_DAM);
      if (makesImps) {
        token.artUrl = `${import.meta.env.BASE_URL || './'}assets/cardart/chime${target < lane ? 2 : 1}.webp`;
      }
      card.sigils.filter(s => s !== crest).forEach(s => {
        if (!token.sigils.includes(s)) token.sigils.push(s);
      });
      spawns.push({ lane: target, token });
    });
  });
  return spawns;
};

export const buildStrikeTargets = (lane: number, sigils: string[]): number[] => {
  const hasBifurcated = sigils.includes('Bifurcated Strike');
  const hasTrifurcated = sigils.includes('Trifurcated Strike');
  const hasDouble = sigils.includes('Double Strike');

  let baseTargets: number[] = [];
  if (hasTrifurcated) {
    baseTargets = [lane - 1, lane, lane + 1];
  } else if (hasBifurcated) {
    baseTargets = [lane - 1, lane + 1];
  } else {
    baseTargets = [lane];
  }

  if (hasDouble) {
    const centerIdx = baseTargets.indexOf(lane);
    if (centerIdx !== -1) {
      baseTargets.splice(centerIdx + 1, 0, lane);
    } else {
      baseTargets.splice(1, 0, lane);
    }
  }

  // Boundary Validation: Discard off-board strikes (e.g. left-diagonal from lane 0 or right-diagonal from lane 3)
  // Completely omits off-board attacks from the animation and damage queue
  return baseTargets.filter(t => t >= 0 && t <= 3);
};

/** Creatures whose art looks right, in lower case. All the present art looks left (an Imp has one of each, see artFacesLeft). */
export const RIGHT_FACING_CARD_NAMES = new Set<string>([]);

export const isRightFacingCard = (name?: string): boolean => {
  if (!name) return false;
  const norm = name.trim().toLowerCase().replace(/^elder\s+/, '');
  const compact = norm.replace(/\s+/g, '');
  return RIGHT_FACING_CARD_NAMES.has(norm) || RIGHT_FACING_CARD_NAMES.has(compact);
};

export const isLeftFacingCard = (name?: string): boolean => {
  if (!name) return false;
  return !isRightFacingCard(name);
};

// --- Movement Crests (Strider, Juggernaut, Stampede) ---
export const MOVEMENT_CRESTS = ['Sprinter', 'Hefty', 'Rampager'];
export type MoveDir = 1 | -1;

/** Which way the sprite was drawn. Imps are drawn both ways, so their art decides, not their name. */
export const artFacesLeft = (card: CardDef): boolean =>
  isCardNamed(card.name, 'Chime') ? !String(card.artUrl || '').includes('chime2') : isLeftFacingCard(card.name);

/**
 * Movers that set off to the right from the middle lanes; the rest go left. This is a rule of the duel, not of the
 * art: CardView turns the picture to match.
 */
const STARTS_RIGHT = new Set(['Elk', 'Elk Fawn', 'Pronghorn', 'Demon Elk', 'Moose Buck']);

/** The way a mover is pointing: 1 is right, -1 is left. One that has not moved yet never points off the table. */
export const getMoveDir = (card: CardDef, lane: number): MoveDir => {
  if (card.sprintDir === 1 || card.sprintDir === -1) return card.sprintDir;
  if (lane <= 0) return 1;
  if (lane >= 3) return -1;
  return STARTS_RIGHT.has(card.name.replace(/^Elder\s+/i, '')) ? 1 : -1;
};

/**
 * One rule for every movement crest: go the way you are pointing; if that way is shut, turn around
 * and go the other way in the same turn; if both are shut, stay put, still pointing the same way.
 * `gap` is the empty lane a Juggernaut's shove closes up. Null means no move.
 */
export const planLaneMove = (
  board: (CardDef | null)[],
  lane: number
): { dir: MoveDir; to: number; gap: number | null } | null => {
  const card = board[lane];
  if (!card) return null;
  const facing = getMoveDir(card, lane);
  for (const dir of [facing, -facing as MoveDir]) {
    const to = lane + dir;
    if (to < 0 || to > 3) continue;
    if (card.sigils.includes('Rampager')) return { dir, to, gap: null };
    if (card.sigils.includes('Hefty')) {
      let gap = to;
      while (gap >= 0 && gap <= 3 && board[gap] !== null) gap += dir;
      if (gap >= 0 && gap <= 3) return { dir, to, gap };
      continue;
    }
    if (board[to] === null) return { dir, to, gap: null };
  }
  return null;
};
// --- New Game + ---
// Blood needed to tip the runnel: 5 in the first run, 10 in New Game +, 15 in New Game ++ and beyond.
// The pilgrim always dies at -5.
export const getWinTargetForLap = (finalBossesDefeated: number): number => {
  if (finalBossesDefeated >= 2) return 15;
  if (finalBossesDefeated === 1) return 10;
  return 5;
};

/**
 * How wounds behave. 'none': a normal run. 'wounds': New Game +, where losing blood starts you
 * Bleeding Out. 'open': New Game ++ and beyond, where every duel begins already bleeding.
 * The Open Veins vow brings each of these on one loop sooner.
 */
export type BleedRule = 'none' | 'wounds' | 'open';
export const getBleedRule = (finalBossesDefeated: number, activeVows: VowId[] = []): BleedRule => {
  const loops = finalBossesDefeated + (activeVows.includes('open_veins') ? 1 : 0);
  if (loops >= 2) return 'open';
  return loops === 1 ? 'wounds' : 'none';
};

export const getLapName = (finalBossesDefeated: number): string => {
  if (finalBossesDefeated >= 2) return 'New Game ++';
  if (finalBossesDefeated === 1) return 'New Game +';
  return '';
};

export const calculateGrade = (
  stats: RunStats,
  activeVows: VowId[] = []
): { letter: string; color: string; score: number; vowBonus: number } => {
  const vowBonus = Array.isArray(activeVows)
    ? activeVows.reduce((sum, id) => sum + (RITUAL_VOW_MAP[id]?.scoreBonus || 0), 0)
    : 0;

  let score =
    Math.round(
      stats.clearedStages * 1.2 +
        stats.bossesDefeated * 16 +
        stats.finalBossesDefeated * 35 +
        stats.enemyCardsDestroyed * 0.25 +
        stats.scaleDamageDealt * 0.12 -
        stats.scaleDamageTaken * 0.75
    ) + vowBonus;

  // Hard rank milestones prior to felling a Final Boss (relaxed slightly per active vow)
  const capRelief = Array.isArray(activeVows) ? activeVows.length * 3 : 0;
  if (stats.finalBossesDefeated === 0) {
    // True God Run condition: cleared all 3 act bosses, took near-zero damage, high overkill
    const isGodRun =
      stats.bossesDefeated >= 3 &&
      stats.scaleDamageTaken <= 3 &&
      stats.scaleDamageDealt >= 60 &&
      score >= 95;

    if (!isGodRun) {
      if (stats.bossesDefeated === 0) {
        score = Math.min(score, 58 + capRelief);
      } else if (stats.bossesDefeated === 1) {
        score = Math.min(score, 74 + capRelief);
      } else {
        // Reached or died at Ossifex without felling him -> Hard capped at high A
        score = Math.min(score, Math.min(94, 89 + capRelief));
      }
    }
  }

  const rawScore = Math.max(0, score);

  let baseGrade = 'F';
  let color = 'text-red-600';

  // A second or third Final Boss always earns S+ / S++, however bloody the road there was
  if (rawScore >= 95 || stats.finalBossesDefeated >= 2) {
    baseGrade = 'S';
    color = 'text-amber-400';
  } else if (rawScore >= 80) {
    baseGrade = 'A';
    color = 'text-emerald-400';
  } else if (rawScore >= 70) {
    baseGrade = 'B';
    color = 'text-blue-400';
  } else if (rawScore >= 50) {
    baseGrade = 'C';
    color = 'text-neutral-100';
  } else if (rawScore >= 20) {
    baseGrade = 'D';
    color = 'text-orange-500';
  }

  // Plus suffixes strictly require consecutive Final Boss clears (looping rituals)
  let suffix = '';
  if (stats.finalBossesDefeated >= 3) {
    suffix = '++';
  } else if (stats.finalBossesDefeated >= 2) {
    suffix = '+';
  }

  return { letter: `${baseGrade}${suffix}`, color, score: rawScore, vowBonus };
};

export const isStarterDraftEligible = (card: CardDef) => {
  if (card.name === "Trade Pelt" || card.unsacrificable || card.isMassive) return false;

  // Explicit exclusions: Red series, Mycelium, Silken Moth, Geck
  const draftBannedNames = ['Red Stray', 'Red Hound', 'Red Behemoth', 'Red Colossus', 'Mycelium', 'Silken Moth', 'Geck'];
  if (draftBannedNames.includes(card.name)) return false;

  // Restrict cards costing more than 3 blood
  if (card.cost && card.cost > 3) return false;

  // Power cap (attack >= 3) applies unless the card costs 2 or 3 blood
  if (card.cost !== 2 && card.cost !== 3 && card.attack >= 3) return false;

  const bannedSigils = [
    'Bifurcated Strike',
    'Trifurcated Strike',
    'Double Strike',
    'Unkillable',
    'Touch of Death',
  ];
  const cardSigils = (card.sigils || []).map((s: any) => typeof s === 'string' ? s : s?.name || '');
  return !cardSigils.some(s => bannedSigils.includes(s));
};

export const getBaseSigilCount = (cardName: string): number => {
  const base = ALL_CARD_LOOKUP[cardName];
  return base?.sigils ? base.sigils.length : 0;
};

export const hasMoreSigilsThanOriginal = (card: CardDef): boolean => {
  return (card.sigils?.length || 0) > getBaseSigilCount(card.name);
};

export const getBloodToBoneCost = (bloodCost: number): number => {
  if (bloodCost <= 1) return 2;
  if (bloodCost === 2) return 4;
  if (bloodCost === 3) return 6;
  return 7;
};

export const getBoneToBloodCost = (boneCost: number): number => {
  if (boneCost <= 2) return 1;
  if (boneCost <= 6) return 2;
  return 3;
};

export const canAnvilBloodToBone = (card: CardDef | null): boolean => {
  return Boolean(card);
};

export const canAnvilHollow = (card: CardDef | null): boolean => {
  return Boolean(card);
};
