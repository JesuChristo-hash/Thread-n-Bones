/**
 * Howdah: the 12 double-edged organ grafts. Each takes a BeastDef and returns a new one.
 */
import { WEAPONS } from './howdahDefs';
import type { BeastDef, OrganId } from './howdahDefs';

export type GraftId =
  | 'bile_bladder'
  | 'ossified_hide'
  | 'spine_sac'
  | 'stalk_eyes'
  | 'parasite_twin'
  | 'twin_heart'
  | 'brood_sac'
  | 'rotting_furnace'
  | 'tallow_gland'
  | 'black_maw'
  | 'blood_crop'
  | 'needle_eye';

export interface GraftDef {
  id: GraftId;
  name: string;
  benefit: string;
  cost: string;
  apply: (def: BeastDef) => void;
}

const room = (def: BeastDef, id: OrganId) => {
  const r = def.rooms.find((k) => k.id === id);
  if (!r) throw new Error(`${def.name} has no ${id}`);
  return r;
};
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function cloneBeastDef(def: BeastDef): BeastDef {
  return {
    ...def,
    rooms: def.rooms.map((r) => ({ ...r })),
    crew: def.crew.map((c) => ({ ...c })),
    weapons: [...def.weapons],
    weaponsOn: [...def.weaponsOn],
    want: { ...def.want },
    crewStart: [...def.crewStart],
    mods: def.mods ? { ...def.mods } : undefined,
    grafts: def.grafts ? [...def.grafts] : [],
  };
}

export const GRAFTS: Record<GraftId, GraftDef> = {
  bile_bladder: {
    id: 'bile_bladder',
    name: 'Bile-Bladder',
    benefit: 'Replaces slot W with Scald Jet (2 shots, rot + wound) and adds +2 lungs HP.',
    cost: '-2 Carapace HP (max 1 armor layer) and Scald Jet demands 2 Weapons power.',
    apply: (b) => {
      b.weapons[1] = 'scald_jet';
      room(b, 'lungs').hp = clamp(room(b, 'lungs').hp + 2, 1, 5);
      room(b, 'scab').hp = clamp(room(b, 'scab').hp - 2, 0, 5);
    },
  },
  ossified_hide: {
    id: 'ossified_hide',
    name: 'Ossified Hide',
    benefit: '+1 Carapace HP (buffer over 2 armor layers) and +10 max & current blood.',
    cost: '-2 legs HP (drops leg dodge ceiling by 14%).',
    apply: (b) => {
      room(b, 'scab').hp = clamp(room(b, 'scab').hp + 1, 0, 5);
      b.blood += 10;
      if (b.startBlood !== undefined) b.startBlood += 10;
      room(b, 'legs').hp = clamp(room(b, 'legs').hp - 2, 0, 5);
    },
  },
  spine_sac: {
    id: 'spine_sac',
    name: 'Spine-Sac',
    benefit: 'Replaces slot Q with Spine Flurry (4 fast shots to shred heavy armor).',
    cost: 'Takes 3 Weapons power (crowds out other weapons) and -1 Eye HP.',
    apply: (b) => {
      b.weapons[0] = 'spine_flurry';
      room(b, 'eye').hp = clamp(room(b, 'eye').hp - 1, 1, 5);
    },
  },
  stalk_eyes: {
    id: 'stalk_eyes',
    name: 'Stalk-Eyes',
    benefit: '+2 eye HP and +2 legs HP (+14% dodge ceiling).',
    cost: '-1 Weapons HP (tighter weapon cap, faster Weapons collapse).',
    apply: (b) => {
      room(b, 'eye').hp = clamp(room(b, 'eye').hp + 2, 1, 5);
      room(b, 'legs').hp = clamp(room(b, 'legs').hp + 2, 0, 5);
      room(b, 'gut').hp = clamp(room(b, 'gut').hp - 1, 2, 5);
    },
  },
  parasite_twin: {
    id: 'parasite_twin',
    name: 'Parasite Twin',
    benefit: 'Grows a spare hand (Silt) for boarding, repairs, or maw fuel.',
    cost: '-1 Heart HP (-2 max power) and -8 max blood.',
    apply: (b) => {
      b.crew.push({ name: 'Silt', trade: 'hand' });
      b.crewStart.push('throat');
      room(b, 'heart').hp = clamp(room(b, 'heart').hp - 1, 2, 6);
      b.blood = Math.max(16, b.blood - 8);
    },
  },
  twin_heart: {
    id: 'twin_heart',
    name: 'Twin Heart',
    benefit: '+1 Heart HP (+2 max power).',
    cost: 'Open wounds drain blood twice as fast and take twice as long to staunch.',
    apply: (b) => {
      room(b, 'heart').hp = clamp(room(b, 'heart').hp + 1, 2, 6);
      const m = (b.mods ??= {});
      m.woundDrainMult = (m.woundDrainMult ?? 1) * 2;
      m.staunchRateMult = (m.staunchRateMult ?? 1) * 0.5;
    },
  },
  brood_sac: {
    id: 'brood_sac',
    name: 'Brood Sac',
    benefit: 'Replaces slot E with Tick Pod (1 power, pierces armor, spawns 2 parasites).',
    cost: '35% chance each pod fired hatches 1 parasite inside your own Weapons.',
    apply: (b) => {
      b.weapons[2] = 'tick_pod';
      const m = (b.mods ??= {});
      m.tickSelfChance = Math.min(0.85, (m.tickSelfChance ?? 0) + 0.35);
    },
  },
  rotting_furnace: {
    id: 'rotting_furnace',
    name: 'Rotting Furnace',
    benefit: 'Weapons charge 35% faster while any of your rooms is rotting.',
    cost: 'Rot spreads twice as fast and bites through organs ~35% sooner.',
    apply: (b) => {
      const m = (b.mods ??= {});
      m.rotChargeBonus = (m.rotChargeBonus ?? 0) + 0.35;
      m.rotSpreadMult = (m.rotSpreadMult ?? 1) * 2;
      m.rotBiteMult = (m.rotBiteMult ?? 1) * 0.65;
    },
  },
  tallow_gland: {
    id: 'tallow_gland',
    name: 'Tallow Gland',
    benefit: 'Armor regrows ~36% faster and taking an armor hit no longer resets regrowth.',
    cost: 'Breath drops twice as fast with lungs off, and rot only starves under 15% breath.',
    apply: (b) => {
      const m = (b.mods ??= {});
      m.scabRegrowMult = (m.scabRegrowMult ?? 1) * 0.64;
      m.keepScabGrow = true;
      m.breathLossMult = (m.breathLossMult ?? 1) * 2;
      m.rotStarvesAt = 15;
    },
  },
  black_maw: {
    id: 'black_maw',
    name: 'Black Maw',
    benefit: 'Feeding a crewman grants +16 blood and 24s frenzy (up from +9 and 14s).',
    cost: 'Once fed, the beast bleeds 0.35 blood/s after frenzy ends until fed again.',
    apply: (b) => {
      const m = (b.mods ??= {});
      m.feedBloodBonus = (m.feedBloodBonus ?? 0) + 7;
      m.feedFrenzyBonus = (m.feedFrenzyBonus ?? 0) + 10;
      m.hungerDrain = (m.hungerDrain ?? 0) + 0.35;
    },
  },
  blood_crop: {
    id: 'blood_crop',
    name: 'Blood Crop',
    benefit: 'Med-Sac heals crew 3x as fast.',
    cost: 'Drains 0.5 blood/s from your beast whenever the Med-Sac is actively healing someone.',
    apply: (b) => {
      const m = (b.mods ??= {});
      m.cropHealMult = (m.cropHealMult ?? 1) * 3;
      m.cropBloodDrain = (m.cropBloodDrain ?? 0) + 0.5;
    },
  },
  needle_eye: {
    id: 'needle_eye',
    name: 'Needle Eye',
    benefit: 'Crewed eye grants +25% aim (up from +10%) and +25% wound chance on hits.',
    cost: 'Sets eye HP to 1, and being blinded makes 95% of your shots stray.',
    apply: (b) => {
      room(b, 'eye').hp = 1;
      const m = (b.mods ??= {});
      m.aimCrewBonus = (m.aimCrewBonus ?? 0) + 0.15;
      m.extraWoundChance = (m.extraWoundChance ?? 0) + 0.25;
      m.blindStray = 0.95;
    },
  },
};

export const GRAFT_LIST: GraftDef[] = Object.values(GRAFTS);

/** Thematic graft drops biased by which beast you just butchered. */
export const FOE_GRAFTS: Record<string, GraftId[]> = {
  'The Gaunt': ['spine_sac', 'blood_crop', 'black_maw'],
  'The Hare': ['stalk_eyes', 'needle_eye', 'spine_sac'],
  'The Caulk': ['ossified_hide', 'tallow_gland', 'twin_heart'],
  'The Hive-Sow': ['brood_sac', 'parasite_twin', 'blood_crop'],
  'The Sump': ['rotting_furnace', 'bile_bladder', 'tallow_gland'],
  'The Pale Sovereign': ['twin_heart', 'black_maw', 'needle_eye'],
};

export function applyGraft(def: BeastDef, id: GraftId): BeastDef {
  const next = cloneBeastDef(def);
  GRAFTS[id].apply(next);
  next.grafts = [...(next.grafts ?? []), id];

  // Clamp pulse demands to updated room HPs
  for (const k of ['lungs', 'scab', 'legs', 'crop'] as const) {
    const r = next.rooms.find((x) => x.id === k);
    next.want[k] = r ? Math.min(next.want[k], r.hp) : 0;
  }

  // Keep enabled weapons within gut HP so nothing spawns jammed
  const gutHp = room(next, 'gut').hp;
  let gutNeed = next.weapons.reduce((n, w, i) => n + (next.weaponsOn[i] ? WEAPONS[w].pulse : 0), 0);
  for (let i = next.weapons.length - 1; i >= 0 && gutNeed > gutHp; i--) {
    if (!next.weaponsOn[i]) continue;
    next.weaponsOn[i] = false;
    gutNeed -= WEAPONS[next.weapons[i]].pulse;
  }

  if (next.startBlood !== undefined) {
    next.startBlood = Math.max(1, Math.min(next.blood, next.startBlood));
  }
  return next;
}

export function pickGraftOffers(foeName: string, owned: string[], rng: () => number, count = 3): GraftDef[] {
  const taken = new Set(owned);
  const avail = GRAFT_LIST.filter((g) => !taken.has(g.id));
  const pool = [...avail];
  const shuffle = <T,>(arr: T[]) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  const out: GraftDef[] = [];
  const themed = shuffle((FOE_GRAFTS[foeName] ?? []).filter((id) => !taken.has(id)).map((id) => GRAFTS[id]));
  if (themed.length) {
    out.push(themed[0]);
    const idx = pool.findIndex((g) => g.id === themed[0].id);
    if (idx >= 0) pool.splice(idx, 1);
  }
  shuffle(pool);
  while (out.length < count && pool.length) out.push(pool.shift()!);
  return out;
}
