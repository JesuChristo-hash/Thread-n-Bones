import { stripItemQoLFlags } from './tobItemMeta';

export interface SpaceTimeVortex {
  id: string;
  x: number;
  y: number;
  turnsLeft: number;
  targetDepth: number;
}

export interface Phase8ChronoTemplate {
  name: string;
  kind: 'consumable' | 'armor';
  slot?: 'floating';
  glyph: string;
  color: string;
  av?: number;
  dv?: number;
  grenadeKind?: 'normality' | 'vortex';
  isOntologicalAnchor?: boolean;
  isCloningDraught?: boolean;
  isMetamorphicPolygel?: boolean;
  valueDrams: number;
  minDepth: number;
  description: string;
}

export const PHASE8_CHRONO_ITEMS: Phase8ChronoTemplate[] = [
  {
    name: 'Normality Gas Grenade',
    kind: 'consumable',
    glyph: '*',
    color: '#94a3b8',
    grenadeKind: 'normality',
    valueDrams: 55,
    minDepth: 2,
    description:
      'Releases heavy ontological normality vapor (3x3) that collapses vortices, strips forcefields and phasing, and blocks astral powers.',
  },
  {
    name: 'Space-Time Vortex Grenade',
    kind: 'consumable',
    glyph: '@',
    color: '#c084fc',
    grenadeKind: 'vortex',
    valueDrams: 110,
    minDepth: 4,
    description:
      'Rips open a roaming space-time singularity that drags loose gear and unanchored creatures into deeper strata.',
  },
  {
    name: 'Ontological Anchor',
    kind: 'armor',
    slot: 'floating',
    glyph: '&',
    color: '#cbd5e1',
    av: 0,
    dv: 0,
    isOntologicalAnchor: true,
    valueDrams: 140,
    minDepth: 3,
    description:
      'Dense lead-quartz plumb that floats at your shoulder and pins you to baseline reality: immune to vortices and forced blinks, but suppresses your own astral powers. Worn in the Floating slot, so it leaves your arms free.',
  },
  {
    name: 'Cloning Draught Phial',
    kind: 'consumable',
    glyph: '!',
    color: '#f472b6',
    isCloningDraught: true,
    valueDrams: 195,
    minDepth: 4,
    description:
      'Iridescent pink bio-serum. Clones an adjacent creature (stripped of merchant stock), or spawns a loyal doppelganger if poured alone.',
  },
  {
    name: 'Metamorphic Polygel',
    kind: 'consumable',
    glyph: '!',
    color: '#38bdf8',
    isMetamorphicPolygel: true,
    valueDrams: 240,
    minDepth: 5,
    description:
      'Programmable chrome-gel that replicates your highest-value pack item—or primary equipped relic—mods and engravings intact.',
  },
];

export interface ChronoItemLike {
  id: string;
  name: string;
  kind: string;
  valueDrams: number;
  mods?: string[];
  isOntologicalAnchor?: boolean;
  isMetamorphicPolygel?: boolean;
  isCloningDraught?: boolean;
  isFungus?: boolean;
  questId?: string;
  sultanIdx?: number;
  isRepWrit?: boolean;
  exoticIngredient?: string;
  recipeLeaf?: string;
  /** Bound to its bearer (the Fugitive's shard): never copied into another's keeping. */
  bound?: string;
  locked?: boolean;
  important?: boolean;
  note?: string;
  x?: number;
  y?: number;
}

export interface ChronoBodyPartLike<TItem extends ChronoItemLike = ChronoItemLike> {
  id: string;
  severed: boolean;
  equipped: TItem | null;
}

export interface ChronoActorLike<
  TItem extends ChronoItemLike = ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem> = ChronoBodyPartLike<TItem>
> {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  isPlayer: boolean;
  isFollower?: boolean;
  isMerchant?: boolean;
  isBoss?: boolean;
  isTemporalClone?: boolean;
  temporalTurnsLeft?: number;
  attrs?: object;
  mutations?: string[];
  mutationRanks?: object;
  mutationSurges?: object;
  installedCybernetics?: string[];
  skills?: string[];
  abilities?: Array<{ id: string; cooldownLeft: number }>;
  mealBuff?: object | null;
  forceBubbleTurns?: number;
  phaseTurns?: number;
  mentalMirrorTurns?: number;
  shadeTurns: number;
  xpReward: number;
  faction: string;
  bodyParts: TPart[];
  inventory: TItem[];
  shopStock?: TItem[];
}

export interface ChronoTileLike {
  kind: string;
  material?: string;
  normalityTurns?: number;
}

export function isActorNormalityAnchored<
  TItem extends ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem>
>(actor: Pick<ChronoActorLike<TItem, TPart>, 'bodyParts'>): boolean {
  return actor.bodyParts.some((bp) => !bp.severed && Boolean(bp.equipped?.isOntologicalAnchor));
}

export function isActorUnderNormality<
  TItem extends ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem>
>(tile: ChronoTileLike | undefined, actor: Pick<ChronoActorLike<TItem, TPart>, 'bodyParts'>): boolean {
  return (tile?.normalityTurns ?? 0) > 0 || isActorNormalityAnchored(actor);
}

export function suppressAstralEffects(
  actor: Pick<ChronoActorLike, 'forceBubbleTurns' | 'phaseTurns' | 'shadeTurns' | 'mentalMirrorTurns'>
): string[] {
  const stripped: string[] = [];
  if ((actor.forceBubbleTurns ?? 0) > 0) {
    actor.forceBubbleTurns = 0;
    stripped.push('Force Bubble');
  }
  if ((actor.phaseTurns ?? 0) > 0) {
    actor.phaseTurns = 0;
    stripped.push('Phasing');
  }
  if ((actor.mentalMirrorTurns ?? 0) > 0) {
    actor.mentalMirrorTurns = 0;
    stripped.push('Mental Mirror');
  }
  if ((actor.shadeTurns ?? 0) > 0) {
    actor.shadeTurns = 0;
    stripped.push('Phase-Shield');
  }
  return stripped;
}

export function cloneItemDeep<TItem extends ChronoItemLike>(item: TItem, nextIdFn: () => number): TItem {
  return stripItemQoLFlags({
    ...item,
    id: `clone-item-${nextIdFn()}`,
    mods: item.mods ? [...item.mods] : undefined,
    x: undefined,
    y: undefined,
  });
}

/** One of a kind: quest goods, a Sultan's relic, a bound mark, the duplicators themselves. No copy is ever made of these. */
export function isOneOfAKind(it: ChronoItemLike): boolean {
  return (
    Boolean(it.isMetamorphicPolygel) ||
    Boolean(it.isCloningDraught) ||
    Boolean(it.questId) ||
    Boolean(it.bound) ||
    Boolean(it.isRepWrit) ||
    Boolean(it.recipeLeaf) ||
    it.exoticIngredient === 'nectar_drop' ||
    it.sultanIdx !== undefined
  );
}

export function pickPolygelTarget<
  TItem extends ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem>
>(actor: Pick<ChronoActorLike<TItem, TPart>, 'inventory' | 'bodyParts'>, polygelId: string): TItem | null {
  const isBlocked = (it: TItem) =>
    it.id === polygelId || isOneOfAKind(it) || Boolean(it.isFungus);

  const packCandidates = actor.inventory
    .filter((it) => !isBlocked(it) && it.kind !== 'ammo')
    .sort((a, b) => (b.valueDrams ?? 0) - (a.valueDrams ?? 0));
  if (packCandidates.length > 0) return packCandidates[0];

  const equippedCandidates = actor.bodyParts
    .filter((bp) => !bp.severed && bp.equipped && !isBlocked(bp.equipped))
    .map((bp) => bp.equipped as TItem)
    .sort((a, b) => (b.valueDrams ?? 0) - (a.valueDrams ?? 0));
  return equippedCandidates[0] ?? null;
}

/** Abilities an echo must not inherit: they spawn actors, move minds, or spend the caster's own life. */
const FUGUE_BLOCKED_ABILITIES = new Set([
  'temporal_fugue',
  'domination',
  'beguiling',
  'borrowed_years',
  'clairvoyance',
  'force_wall',
  'mental_mirror',
]);

/**
 * Builds one Temporal Fugue echo: same body, gear (fresh item ids), mutations and ready powers,
 * but none of the caster's ailments, pack, water, or nested object references.
 */
export function buildTemporalCloneActor<
  TItem extends ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem>,
  TActor extends ChronoActorLike<TItem, TPart>
>(
  player: TActor,
  x: number,
  y: number,
  duration: number,
  cloneIndex: number,
  nextIdFn: () => number
): TActor {
  const clonedParts = player.bodyParts.map((bp) => ({
    ...bp,
    equipped: bp.equipped ? cloneItemDeep(bp.equipped, nextIdFn) : null,
  })) as TPart[];

  return {
    ...player,
    id: `fugue-${nextIdFn()}`,
    name: `${player.name} [Fugue #${cloneIndex}]`,
    x,
    y,
    hp: Math.max(12, Math.round(player.maxHp * 0.7)),
    maxHp: Math.max(12, Math.round(player.maxHp * 0.7)),
    isPlayer: false,
    isFollower: true,
    isMerchant: false,
    isTemporalClone: true,
    temporalTurnsLeft: duration,
    faction: 'player',
    xpReward: 0,
    bodyParts: clonedParts,
    inventory: [],
    shopStock: undefined,
    attrs: player.attrs ? { ...player.attrs } : player.attrs,
    mutations: player.mutations ? [...player.mutations] : player.mutations,
    mutationRanks: player.mutationRanks ? { ...player.mutationRanks } : player.mutationRanks,
    mutationSurges: player.mutationSurges ? { ...player.mutationSurges } : player.mutationSurges,
    installedCybernetics: player.installedCybernetics ? [...player.installedCybernetics] : player.installedCybernetics,
    skills: player.skills ? [...player.skills] : player.skills,
    abilities: (player.abilities ?? [])
      .filter((ab) => !FUGUE_BLOCKED_ABILITIES.has(ab.id))
      .map((ab) => ({ ...ab, cooldownLeft: 0 })),
    mealBuff: player.mealBuff ? { ...player.mealBuff } : null,
    customMeal: null,
    combatCooldowns: undefined,
    skillCooldowns: undefined,
    skillTurns: undefined,
    flasks: undefined,
    waterDrams: 0,
    thirst: 0,
    ammo: 0,
    ammoPool: undefined,
    energy: 0,
    temp: 25,
    bleedTurns: 0,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    stunTurns: 0,
    phaseTurns: 0,
    forceBubbleTurns: 0,
    mentalMirrorTurns: 0,
    maPenalty: 0,
    maPenaltyTurns: 0,
    shadeTurns: 0,
    sprintTurns: 0,
    salveTurns: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
}

export function buildCloningDraughtActor<
  TItem extends ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem>,
  TActor extends ChronoActorLike<TItem, TPart>
>(source: TActor, x: number, y: number, nextIdFn: () => number): TActor {
  const clonedParts = source.bodyParts.map((bp) => ({
    ...bp,
    equipped: bp.equipped && !isOneOfAKind(bp.equipped) ? cloneItemDeep(bp.equipped, nextIdFn) : null,
  })) as TPart[];

  return {
    ...source,
    id: `clone-${nextIdFn()}`,
    name: source.name.startsWith('Clone of ') ? source.name : `Clone of ${source.name}`,
    x,
    y,
    hp: source.maxHp,
    isPlayer: false,
    isFollower: source.isPlayer ? true : !source.isMerchant,
    isMerchant: false,
    isTemporalClone: false,
    temporalTurnsLeft: undefined,
    faction: source.isMerchant ? source.faction : 'player',
    xpReward: 0,
    bodyParts: clonedParts,
    inventory: [],
    shopStock: undefined,
    attrs: source.attrs ? { ...source.attrs } : source.attrs,
    mutations: source.mutations ? [...source.mutations] : source.mutations,
    mutationRanks: source.mutationRanks ? { ...source.mutationRanks } : source.mutationRanks,
    mutationSurges: source.mutationSurges ? { ...source.mutationSurges } : source.mutationSurges,
    installedCybernetics: source.installedCybernetics ? [...source.installedCybernetics] : source.installedCybernetics,
    skills: source.skills ? [...source.skills] : source.skills,
    abilities: (source.abilities ?? []).map((ab) => ({ ...ab, cooldownLeft: 0 })),
    mealBuff: source.mealBuff ? { ...source.mealBuff } : null,
    customMeal: null,
    combatCooldowns: undefined,
    skillCooldowns: undefined,
    skillTurns: undefined,
    flasks: undefined,
    ammoPool: undefined,
    energy: 0,
  };
}

export interface VortexTickContext<
  TItem extends ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem>,
  TActor extends ChronoActorLike<TItem, TPart>,
  TTile extends ChronoTileLike
> {
  vortices: SpaceTimeVortex[];
  tiles: TTile[];
  mapW: number;
  mapH: number;
  player: TActor;
  enemies: TActor[];
  groundItems: TItem[];
  randInt: (min: number, max: number) => number;
  isWalkable: (kind: TTile['kind']) => boolean;
  /** Fixed in place: a vortex neither pulls nor swallows it, and snaps shut on reaching it. */
  isAnchored?: (actor: TActor) => boolean;
  onLog: (msg: string, tone: 'mutation' | 'crit' | 'info' | 'system') => void;
  onPopup: (x: number, y: number, text: string, color: string) => void;
}

export interface VortexTickResult<TActor> {
  survivingVortices: SpaceTimeVortex[];
  swallowedEnemyIds: Set<string>;
  playerWarpDepth: number | null;
  removedItemIds: Set<string>;
}

export function stepSpaceTimeVortices<
  TItem extends ChronoItemLike,
  TPart extends ChronoBodyPartLike<TItem>,
  TActor extends ChronoActorLike<TItem, TPart>,
  TTile extends ChronoTileLike
>(ctx: VortexTickContext<TItem, TPart, TActor, TTile>): VortexTickResult<TActor> {
  const survivingVortices: SpaceTimeVortex[] = [];
  const swallowedEnemyIds = new Set<string>();
  const removedItemIds = new Set<string>();
  let playerWarpDepth: number | null = null;

  const idxOf = (x: number, y: number) => y * ctx.mapW + x;

  for (const v of ctx.vortices) {
    v.turnsLeft -= 1;
    if (v.turnsLeft <= 0) {
      ctx.onPopup(v.x, v.y, 'FIZZLE', '#a855f7');
      ctx.onLog('A space-time vortex pinches shut with a dry pop.', 'info');
      continue;
    }

    const curTile = ctx.tiles[idxOf(v.x, v.y)];
    if ((curTile?.normalityTurns ?? 0) > 0) {
      ctx.onPopup(v.x, v.y, 'COLLAPSED!', '#cbd5e1');
      ctx.onLog('Normality gas snuffs out a roaring space-time vortex!', 'mutation');
      continue;
    }

    // Drift 1 tile randomly inside interior bounds
    const dx = ctx.randInt(-1, 1);
    const dy = ctx.randInt(-1, 1);
    const nx = Math.max(1, Math.min(ctx.mapW - 2, v.x + dx));
    const ny = Math.max(1, Math.min(ctx.mapH - 2, v.y + dy));
    const nextTile = ctx.tiles[idxOf(nx, ny)];

    if ((nextTile?.normalityTurns ?? 0) > 0) {
      ctx.onPopup(nx, ny, 'COLLAPSED!', '#cbd5e1');
      ctx.onLog('A space-time vortex hits normality vapor and collapses!', 'mutation');
      continue;
    }

    if (nextTile && nextTile.kind === 'wall' && nextTile.material !== 'chrome') {
      nextTile.kind = 'rubble';
    }
    v.x = nx;
    v.y = ny;

    // Pull & swallow nearby loose items
    for (const item of ctx.groundItems) {
      if (item.x === undefined || item.y === undefined || removedItemIds.has(item.id)) continue;
      const dist = Math.max(Math.abs(item.x - v.x), Math.abs(item.y - v.y));
      if (dist === 0) {
        removedItemIds.add(item.id);
      } else if (dist <= 2) {
        item.x += Math.sign(v.x - item.x);
        item.y += Math.sign(v.y - item.y);
        if (item.x === v.x && item.y === v.y) {
          removedItemIds.add(item.id);
        }
      }
    }

    const anchor = ctx.enemies.find((e) => e.hp > 0 && Math.max(Math.abs(e.x - v.x), Math.abs(e.y - v.y)) <= 1 && ctx.isAnchored?.(e));
    if (anchor) {
      ctx.onPopup(v.x, v.y, 'HOLDS', '#c084fc');
      ctx.onLog(`The space-time vortex closes on ${anchor.name}, finds a whole basin’s plumbing bolted to it, and snaps shut.`, 'crit');
      continue;
    }

    // Pull & swallow non-anchored enemies
    for (const enemy of ctx.enemies) {
      if (enemy.hp <= 0 || swallowedEnemyIds.has(enemy.id) || ctx.isAnchored?.(enemy)) continue;
      const eTile = ctx.tiles[idxOf(enemy.x, enemy.y)];
      if (isActorUnderNormality(eTile, enemy)) continue;
      const dist = Math.max(Math.abs(enemy.x - v.x), Math.abs(enemy.y - v.y));
      if (dist <= 2 && dist > 0) {
        const px = enemy.x + Math.sign(v.x - enemy.x);
        const py = enemy.y + Math.sign(v.y - enemy.y);
        if (ctx.isWalkable(ctx.tiles[idxOf(px, py)].kind)) {
          enemy.x = px;
          enemy.y = py;
        }
      }
      if (enemy.x === v.x && enemy.y === v.y) {
        swallowedEnemyIds.add(enemy.id);
        ctx.onPopup(v.x, v.y, 'VORTEXED!', '#c084fc');
        ctx.onLog(`${enemy.name} is yanked into the space-time vortex and vanishes!`, 'crit');
      }
    }

    // Pull & swallow non-anchored player
    if (playerWarpDepth === null) {
      const pTile = ctx.tiles[idxOf(ctx.player.x, ctx.player.y)];
      if (!isActorUnderNormality(pTile, ctx.player)) {
        const pDist = Math.max(Math.abs(ctx.player.x - v.x), Math.abs(ctx.player.y - v.y));
        if (pDist <= 2 && pDist > 0) {
          const px = ctx.player.x + Math.sign(v.x - ctx.player.x);
          const py = ctx.player.y + Math.sign(v.y - ctx.player.y);
          if (ctx.isWalkable(ctx.tiles[idxOf(px, py)].kind)) {
            ctx.player.x = px;
            ctx.player.y = py;
            ctx.onPopup(px, py, 'GRAV PULL', '#d8b4fe');
          }
        }
        if (ctx.player.x === v.x && ctx.player.y === v.y) {
          playerWarpDepth = v.targetDepth;
        }
      }
    }

    survivingVortices.push(v);
  }

  return { survivingVortices, swallowedEnemyIds, playerWarpDepth, removedItemIds };
}
