/**
 * Step 7: Big Set Pieces & Tob's Golem — pure assembly specs, stat calculation,
 * and pilotable construct helpers (no runtime engine imports, no RNG).
 */
import type { BodyPlanId } from './tobAnatomy';
import type { LiquidKind } from './tobLiquids';

export type GolemFrameId = Extract<BodyPlanId, 'construct' | 'insect' | 'quadruped'>;
export type GolemCatalystId = Extract<LiquidKind, 'water' | 'oil' | 'acid' | 'lava'>;
export type GolemTrophyId = 'carapace' | 'fangs' | 'servo';
export type GolemArmamentId = 'hammer' | 'blade' | 'emitter';

export interface GolemSpec {
  frame: GolemFrameId;
  catalyst: GolemCatalystId;
  trophy: GolemTrophyId;
  armament: GolemArmamentId;
}

export const GOLEM_ID = 'companion-tob-golem';
export const GOLEM_MIN_DRAMS = 40;

export const GOLEM_FRAME_LABELS: Record<GolemFrameId, string> = {
  construct: 'Chrome Chassis',
  insect: 'Chitinous Frame',
  quadruped: 'Quadruped Siege-Frame',
};

export const GOLEM_CATALYST_LABELS: Record<GolemCatalystId, string> = {
  water: 'Pure Aquifer Catalyst',
  oil: 'Refined Hydraulic Oil',
  acid: 'Etched Caustic Core',
  lava: 'Thermal Magma Heart',
};

export const GOLEM_TROPHY_LABELS: Record<GolemTrophyId, string> = {
  carapace: 'Saltback Carapace (+4 AV)',
  fangs: 'Hound Fangs (+4 Base PV)',
  servo: 'Automaton Servo (+4 STR, +4 TOU)',
};

export const GOLEM_ARMAMENT_LABELS: Record<GolemArmamentId, string> = {
  hammer: 'Siege Ram-Hammer',
  blade: 'Crysteel Cleaver-Prow',
  emitter: 'Arc-Lance Emitter',
};

export function isGolemActor(actor: { id?: string; isGolem?: boolean }): boolean {
  return Boolean(actor.isGolem || actor.id === GOLEM_ID);
}

/** Computes the assembled Golem's stats and natural weapon from its 4 chosen components. */
export function buildGolemStats(spec: GolemSpec) {
  const hp = 160 + (spec.catalyst === 'water' ? 30 : 0) + (spec.trophy === 'servo' ? 25 : 0);
  const av = 12 + (spec.trophy === 'carapace' ? 4 : 0) + (spec.catalyst === 'lava' ? 2 : 0);
  const dv = spec.frame === 'insect' ? 8 : 5;
  const quickness = 100 + (spec.catalyst === 'oil' ? 20 : 0);
  const str = 22 + (spec.trophy === 'servo' ? 4 : 0);
  const tou = 22 + (spec.trophy === 'servo' ? 4 : 0);

  const weaponMap: Record<
    GolemArmamentId,
    { name: string; diceCount: number; diceSides: number; basePV: number; maxPV: number }
  > = {
    hammer: { name: 'Siege Ram-Hammer', diceCount: 2, diceSides: 10, basePV: 9, maxPV: 14 },
    blade: { name: 'Crysteel Cleaver-Prow', diceCount: 2, diceSides: 8, basePV: 10, maxPV: 15 },
    emitter: { name: 'Arc-Lance Emitter', diceCount: 3, diceSides: 6, basePV: 9, maxPV: 14 },
  };
  const baseWpn = weaponMap[spec.armament];
  const pvBonus = (spec.catalyst === 'acid' ? 3 : 0) + (spec.trophy === 'fangs' ? 4 : 0);

  return {
    hp,
    av,
    dv,
    quickness,
    str,
    tou,
    naturalWeapon: {
      ...baseWpn,
      basePV: baseWpn.basePV + pvBonus,
      maxPV: baseWpn.maxPV + pvBonus,
    },
  };
}
