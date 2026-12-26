/**
 * Quirk batch 8: Spray-a-Brain. What each piece of the world becomes when the slurry gives it a mind, or why it
 * will not take one. Pure: no engine import at runtime, no RNG.
 *
 * Every tile kind and every scenery feature has exactly one row (the tables are Records, so a new kind or
 * feature fails `tsc` until someone decides what it does here). A row either wakes, with a material and a
 * shape, or refuses with a line. Nothing comes alive by accident.
 *
 * What wakes is never the pilgrim's: it is a Newly Sentient Being, minding its own business at whatever the
 * pilgrim's standing with them is, and is won over the usual ways (water, beguiling, domination).
 */
import type { TileFeature, TileKind } from '../tobEngine';
import type { CorpseInfo } from './tobCorpses';

export type AnimateMaterial = 'stone' | 'salt' | 'wood' | 'metal' | 'clay' | 'growth' | 'flame' | 'flesh';
/** walker: walks; rooted: has a mind but no feet; chest: walks and keeps what it held; door: quick and slight. */
export type AnimateShape = 'walker' | 'rooted' | 'chest' | 'door';

export interface AnimateWake {
  wakes: true;
  /** What it was, for its new name ("Animated Fence"). */
  noun: string;
  material: AnimateMaterial;
  shape: AnimateShape;
}
export interface AnimateRefusal {
  wakes: false;
  why: string;
}
export type AnimateRule = AnimateWake | AnimateRefusal;

const wake = (noun: string, material: AnimateMaterial, shape: AnimateShape = 'walker'): AnimateWake => ({
  wakes: true,
  noun,
  material,
  shape,
});
const refuse = (why: string): AnimateRefusal => ({ wakes: false, why });

const NOTHING_THERE = 'There is nothing standing there to hold a mind.';

/** Set dressing. Read first: a fence is a wall tile with a fence on it, and wakes as a fence. */
export const FEATURE_ANIMATION: Record<TileFeature, AnimateRule> = {
  hedge: wake('Hedge', 'growth', 'rooted'),
  hut_wall: wake('Hut Wall', 'wood'),
  hut_floor: refuse(NOTHING_THERE),
  hut_door: wake('Door', 'wood', 'door'),
  fence: wake('Fence', 'wood'),
  path: refuse(NOTHING_THERE),
  crop: refuse('The slurry soaks into the furrow. A row of crops is too many small minds to make one.'),
  furrow: refuse(NOTHING_THERE),
  bed: wake('Bed', 'wood'),
  table: wake('Table', 'wood'),
  shelf: wake('Shelf', 'wood', 'chest'),
  hearth: wake('Hearth', 'stone'),
  workbench: wake('Workbench', 'wood'),
  stall: wake('Stall', 'wood'),
  torch: wake('Torch', 'flame'),
  standing_stone: wake('Standing Stone', 'stone'),
  witchwood_tree: wake('Witchwood', 'growth', 'rooted'),
  glowcap_patch: refuse('The glow-caps drink it and pulse a little brighter, and that is all.'),
  brine_crust: refuse('Salt crust: nothing in it for the slurry to take hold of.'),
  old_cistern: refuse('A cistern is a hole, not a thing. The slurry runs down into the dark.'),
  chest: wake('Chest', 'wood', 'chest'),
  locker: wake('Locker', 'metal', 'chest'),
  scav_pack: wake('Scavenger Pack', 'wood', 'chest'),
  urn: wake('Urn', 'clay', 'chest'),
  conduit: refuse('The conduit is already full of something older than slurry.'),
  // Act III: the Deep Sump's collar. The gate refuses like any chrome; the stone beside it does not.
  flotsam: refuse('Reed and rag and driftwood: a hundred small things, not one.'),
  bio_plug: refuse('The plug is alive already, after its fashion. It closes round the slurry and goes on growing.'),
  lease_stone: refuse('The lease-stone answers to a signature, not to slurry. The panels stay blank.'),
  pressure_gate: refuse('Chrome bulkhead: the slurry beads on it and runs off. The stone either side is another matter.'),
  // Act III: the strata under the Sump.
  heat_vent: refuse('The slurry hisses on the grille and cooks to a crust before it can take hold.'),
  rust_vent: refuse('The vent breathes the slurry back out as orange mist.'),
  manifold_governor: refuse('The Governor already thinks, in its narrow way, about heat. It has no room for anything else.'),
  verdict_console: refuse('The console answers to a signature, not to slurry: it reads the spray as a malformed request and ignores it.'),
  // Pass B: lived-in room props.
  chair: wake('Chair', 'wood'),
  brazier: wake('Brazier', 'flame'),
  altar: wake('Altar', 'stone'),
  curio_harp: wake('Harp', 'wood'),
  tombstone: wake('Tombstone', 'stone'),
};

/** Bare tiles, read when the tile carries no feature. */
export const KIND_ANIMATION: Record<TileKind, AnimateRule> = {
  wall: wake('Wall', 'stone'),
  floor: refuse(NOTHING_THERE),
  rubble: refuse('Rubble is too many pieces to make one mind.'),
  pillar: wake('Pillar', 'stone'),
  door: wake('Door', 'wood', 'door'),
  vault_door: refuse('The chrome drinks the slurry and stays asleep.'),
  stairs_down: refuse('The stairs go on being stairs. Some things are load-bearing.'),
  stairs_up: refuse('The stairs go on being stairs. Some things are load-bearing.'),
  shrine: refuse('The shrine is spoken for already.'),
  furniture: wake('Furniture', 'wood'),
};

export const CHROME_REFUSAL = 'The chrome drinks the slurry and stays asleep.';
export const EDGE_REFUSAL = 'That is the edge of the world here, not a wall. It will not wake.';
export const TOWN_WALL_REFUSAL = 'The town wall is mortared with old Guild salt; the slurry beads up and runs off.';
export const OCCUPIED_REFUSAL = 'Something already has a mind there.';

export interface AnimateTile {
  kind: TileKind;
  feature?: TileFeature;
  material?: string;
}

/**
 * The rule for a tile. `edge` is the map's border; `townWall` a settlement's own wall (a plain wall tile in a
 * town). A salt wall wakes as salt, a chrome wall refuses like a vault door.
 */
export function getAnimateRule(tile: AnimateTile, edge: boolean, townWall: boolean): AnimateRule {
  if (edge) return refuse(EDGE_REFUSAL);
  if (tile.feature) return FEATURE_ANIMATION[tile.feature];
  if (tile.kind === 'wall' || tile.kind === 'pillar') {
    if (tile.material === 'chrome') return refuse(CHROME_REFUSAL);
    if (townWall) return refuse(TOWN_WALL_REFUSAL);
    if (tile.material === 'salt') return wake(tile.kind === 'wall' ? 'Salt Wall' : 'Salt Pillar', 'salt');
  }
  return KIND_ANIMATION[tile.kind];
}

/** Wood, growth and the like catch fire; a woken torch sets alight what it walks off. */
export function isFlammableMaterial(m: AnimateMaterial): boolean {
  return m === 'wood' || m === 'growth' || m === 'flesh';
}

export interface AnimatedWeapon {
  name: string;
  diceCount: number;
  diceSides: number;
  basePV: number;
  maxPV: number;
}

export interface AnimatedBody {
  name: string;
  glyph: string;
  color: string;
  hp: number;
  av: number;
  dv: number;
  quickness: number;
  level: number;
  weapon: AnimatedWeapon;
  attrs: { str: number; agi: number; tou: number; int: number; wil: number; ego: number };
  rooted: boolean;
}

const MATERIAL_LOOK: Record<AnimateMaterial, { glyph: string; color: string }> = {
  stone: { glyph: '#', color: '#a8a29e' },
  salt: { glyph: '#', color: '#e2e8f0' },
  wood: { glyph: '&', color: '#b45309' },
  metal: { glyph: '&', color: '#94a3b8' },
  clay: { glyph: '&', color: '#c2410c' },
  growth: { glyph: '♣', color: '#4ade80' },
  flame: { glyph: '!', color: '#fbbf24' },
  flesh: { glyph: '%', color: '#a3a380' },
};

/**
 * What a woken thing is made into at this depth (0 = surface). Strength grows with depth, so a wall woken on
 * Stratum 6 is worth waking there.
 */
export function getAnimatedBody(rule: AnimateWake, depth: number): AnimatedBody {
  const d = Math.max(0, depth);
  const look = MATERIAL_LOOK[rule.material];
  const name = `Animated ${rule.noun}`;
  const attrs = (str: number, agi: number, tou: number) => ({ str: str + d, agi, tou: tou + d, int: 8, wil: 12 + d, ego: 10 });
  if (rule.shape === 'door') {
    return {
      name, glyph: '+', color: look.color, hp: 16 + 4 * d, av: 2 + Math.floor(d / 2), dv: 8, quickness: 120, level: 3 + 2 * d, rooted: false,
      weapon: { name: 'slamming swing', diceCount: 1, diceSides: 6, basePV: 5, maxPV: 8 },
      attrs: attrs(16, 18, 14),
    };
  }
  if (rule.shape === 'rooted') {
    return {
      name, glyph: look.glyph, color: look.color, hp: 30 + 6 * d, av: 3 + Math.floor(d / 2), dv: 0, quickness: 100, level: 4 + 2 * d, rooted: true,
      weapon: { name: rule.noun === 'Witchwood' ? 'lashing boughs' : 'lashing thorns', diceCount: 1, diceSides: 8, basePV: 6, maxPV: 9 },
      attrs: attrs(18, 10, 20),
    };
  }
  switch (rule.material) {
    case 'stone':
    case 'salt': {
      const salt = rule.material === 'salt';
      return {
        name, glyph: look.glyph, color: look.color, hp: (salt ? 26 : 40) + (salt ? 6 : 8) * d, av: (salt ? 4 : 6) + Math.floor(d / 2), dv: 2,
        quickness: 80, level: 4 + 2 * d, rooted: false,
        weapon: { name: salt ? 'salt-crust slam' : 'stone slam', diceCount: 2, diceSides: 4, basePV: 6 + Math.floor(d / 2), maxPV: 9 + Math.floor(d / 2) },
        attrs: attrs(20, 8, 24),
      };
    }
    case 'flame':
      return {
        name, glyph: look.glyph, color: look.color, hp: 8 + 2 * d, av: 0, dv: 10, quickness: 130, level: 2 + 2 * d, rooted: false,
        weapon: { name: 'searing touch', diceCount: 1, diceSides: 4, basePV: 5, maxPV: 8 },
        attrs: attrs(10, 20, 8),
      };
    default: {
      const tough = rule.material === 'metal' ? 2 : 0;
      return {
        name, glyph: look.glyph, color: look.color, hp: 22 + 5 * d, av: 3 + tough + Math.floor(d / 2), dv: 5, quickness: 100, level: 3 + 2 * d, rooted: false,
        weapon: { name: 'splintering swat', diceCount: 1, diceSides: 6, basePV: 5, maxPV: 8 },
        attrs: attrs(16, 12, 16),
      };
    }
  }
}

/** A corpse stood back up: half its health, its own bite, slower, and only for a while. */
export function getRisenBody(corpse: CorpseInfo): AnimatedBody {
  return {
    name: `Risen ${corpse.base}`,
    glyph: corpse.glyph,
    color: MATERIAL_LOOK.flesh.color,
    hp: Math.max(6, Math.round(corpse.maxHp / 2)),
    av: corpse.av,
    dv: Math.max(0, corpse.dv - 2),
    quickness: Math.max(60, corpse.quickness - 15),
    level: corpse.level,
    weapon: { ...corpse.weapon },
    attrs: { str: 16, agi: 8, tou: 16, int: 4, wil: 10, ego: 6 },
    rooted: false,
  };
}
