/**
 * What the pilgrim bot builds toward: one vow, an attribute spread and a skill order, picked from the body it
 * starts in. PILGRIM_BUILD=0 plays the same body with none of it (no vow, no skill points, strength and
 * toughness in turn), which is how a pilgrim who never builds anything is measured.
 */
import * as E from "../src/utils/tobEngine";
import type { VowId } from "../src/utils/tob/tobVows";

export interface BuildPlan {
  vow: VowId;
  /** Attribute points go round this list. */
  attrs: ReadonlyArray<keyof E.Attributes>;
  /** Bought in order, each as soon as it can be paid for. */
  skills: readonly E.SkillId[];
}

const WEAPON_TREES: Record<E.WeaponClass, E.SkillId[]> = {
  long_blade: ["long_blade_stance", "lb_discipline", "lb_parry", "lb_master"],
  axe: ["axe_cleave", "axe_hew", "axe_berserk", "axe_headsman"],
  short_blade: ["short_blade_flurry", "sb_quick_hands", "sb_backstab", "sb_rapid_jab"],
  cudgel: ["cudgel_slam", "cg_bonecrusher", "cg_concussive", "cg_shatterer"],
};
const ARCHERY: E.SkillId[] = ["ar_steady_aim", "ar_deep_draw", "ar_sharpshooter", "ar_kill_shot"];
const GUARD: E.SkillId[] = ["tac_steel_skin", "tac_veteran", "tac_trip"];
const GRIT: E.SkillId[] = ["sv_hardy", "sv_salt_tough", "sv_last_stand"];
const FEET: E.SkillId[] = ["tac_footwork", "ac_slip", "ac_blur"];
const WILL: E.SkillId[] = ["rs_centre", "rs_weight", "rs_unbroken"];
const MAKER: E.SkillId[] = ["tk_strip", "tk_tinker_1", "tk_overload", "tk_tinker_2", "ph_dressing", "tk_turret", "tk_tinker_3"];

const PLANS: Record<VowId, Omit<BuildPlan, "vow" | "skills"> & { skills: (weapon: E.SkillId[]) => E.SkillId[] }> = {
  iron: { attrs: ["str", "tou"], skills: (w) => [...GUARD, ...GRIT, ...w, ...FEET] },
  wind: { attrs: ["agi", "agi", "tou"], skills: (w) => [...FEET.slice(0, 1), ...w, ...FEET, ...GUARD, ...GRIT] },
  mind: { attrs: ["ego", "ego", "tou"], skills: (w) => [...GUARD, ...GRIT, ...FEET, ...w] },
  eye: { attrs: ["agi", "agi", "tou"], skills: (w) => [...ARCHERY.slice(0, 2), ...FEET, ...GUARD, ...GRIT, ...ARCHERY.slice(2), ...w] },
  maker: { attrs: ["int", "tou", "str"], skills: (w) => [...MAKER, ...GUARD, ...GRIT, ...w, ...FEET] },
  flesh: { attrs: ["tou", "str"], skills: (w) => [...GRIT, ...GUARD, ...w, ...FEET] },
};

/** The vow a body leans to: its best attribute, a gun in hand making agility the marksman's. PILGRIM_VOW forces one. */
export function pickBuildPlan(p: E.TobActor): BuildPlan {
  const best = (["str", "tou", "agi", "int", "ego", "wil"] as const).reduce((a, b) => (p.attrs[b] > p.attrs[a] ? b : a));
  const forced = process.env.PILGRIM_VOW as VowId | undefined;
  const vow: VowId =
    forced ||
    (best === "str" ? "iron" : best === "tou" ? "flesh" : best === "int" ? "maker" : best === "agi" ? (E.getPlayerMissileWeapon(p) ? "eye" : "wind") : "mind");
  const held = p.bodyParts.find((bp) => bp.slot === "hand" && bp.equipped?.kind === "weapon")?.equipped;
  const cls = held ? E.inferWeaponClass(held) : undefined;
  // The Still Mind can be sworn by will as well as by presence: then it is Resolve, not the blade.
  if (vow === "mind" && p.attrs.wil > p.attrs.ego)
    return { vow, attrs: ["wil", "wil", "tou"], skills: ["rs_open_hand", ...WILL, ...GRIT, ...GUARD, ...FEET] };
  const plan = PLANS[vow];
  const skills = plan.skills(cls ? WEAPON_TREES[cls] : []);
  // One who starts out able to Parley (a Consul) learns to bring them along as well, before anything else.
  const envoy = p.skills?.includes("ps_parley") && process.env.PILGRIM_PARLEY !== "0";
  return { vow, attrs: plan.attrs, skills: envoy ? ["ps_convert", ...skills, "ps_rally"] : skills };
}
