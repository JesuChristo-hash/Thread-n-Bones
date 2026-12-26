import type { HoardItemKey } from './tobHoard';

export type StartingRoleId =
  | 'marauder'
  | 'gunslinger'
  | 'warden'
  | 'pilgrim'
  | 'tinker'
  | 'nomad'
  | 'apothecary'
  | 'praetorian'
  | 'artifex'
  | 'syzygyrior'
  | 'consul'
  | 'hydrarch';

export type StartingPackEntry =
  | { kind: 'vessel'; vessel: 'waterskin' | 'alloy_canteen' | 'glass_phial'; liquid?: 'water' | 'oil' | 'acid'; drams?: number; label: string }
  | { kind: 'template'; templateName: string; count?: number; label?: string }
  | { kind: 'hoard'; hoardKey: HoardItemKey; label: string }
  | { kind: 'lamp'; label: string }
  | { kind: 'codex'; label: string }
  | { kind: 'ammo'; ammoKind: 'arrow' | 'slug' | 'cell'; count: number; label: string };

/**
 * Declarative starting packs per calling & caste. Universal Waterskin leads every origin;
 * zero live RNG, zero ITEM_TEMPLATES mutations. Warden keeps exactly 4 pack items so
 * legacy start-zone idGen.nextId matches the invariance baseline.
 */
export const STARTING_PACK_DEFS: Record<StartingRoleId, readonly StartingPackEntry[]> = {
  warden: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'hoard', hoardKey: 'silt_anchor_piton', label: 'Silt-Anchor Piton' },
    { kind: 'vessel', vessel: 'glass_phial', liquid: 'oil', drams: 4, label: 'Phial of Lamp Oil' },
  ],
  marauder: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'template', templateName: 'Marrow Clot-Spike' },
    { kind: 'hoard', hoardKey: 'silt_anchor_piton', label: 'Silt-Anchor Piton' },
    { kind: 'template', templateName: 'Thermal Grenade' },
  ],
  gunslinger: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'ammo', ammoKind: 'slug', count: 12, label: 'Box of Lead Slugs (+12)' },
    { kind: 'lamp', label: 'Brinefat Lamp' },
    { kind: 'template', templateName: 'Signal Flare Grenade' },
  ],
  pilgrim: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'template', templateName: 'Cortex Grounding Tonic' },
    { kind: 'template', templateName: 'Vitrified Prism Flare' },
    { kind: 'template', templateName: 'Oakhaven Recoiler' },
    { kind: 'template', templateName: 'Glow-Cap Fungus' },
    { kind: 'codex', label: 'Seeded Sultan Codex' },
  ],
  tinker: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'hoard', hoardKey: 'burned_relay_fuse', label: 'Burned Relay Fuse' },
    { kind: 'template', templateName: 'Data Disk: Survey Goggles' },
    { kind: 'ammo', ammoKind: 'cell', count: 10, label: 'Chem Energy Cell (+10)' },
    { kind: 'template', templateName: 'Freeze Grenade' },
  ],
  nomad: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'vessel', vessel: 'alloy_canteen', label: 'Alloy Canteen' },
    { kind: 'lamp', label: 'Brinefat Lamp' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'template', templateName: 'Sun-Dried Jerky' },
    { kind: 'template', templateName: 'Cured Brine Salt' },
  ],
  apothecary: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector', count: 2, label: '2× Salve Injector' },
    { kind: 'template', templateName: 'Alkali Purger Ampoule' },
    { kind: 'template', templateName: 'Glow-Cap Fungus' },
    { kind: 'template', templateName: 'Witchwood Bark' },
    { kind: 'vessel', vessel: 'glass_phial', liquid: 'acid', drams: 4, label: 'Phial of Corrosive Acid' },
  ],
  praetorian: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'template', templateName: 'Thermal Grenade' },
    { kind: 'ammo', ammoKind: 'slug', count: 12, label: 'Box of Lead Slugs (+12)' },
    { kind: 'hoard', hoardKey: 'silt_anchor_piton', label: 'Silt-Anchor Piton' },
  ],
  artifex: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'hoard', hoardKey: 'burned_relay_fuse', label: 'Burned Relay Fuse' },
    { kind: 'template', templateName: 'Data Disk: Energy Cells' },
    { kind: 'template', templateName: 'Data Disk: Concussion Grenade' },
    { kind: 'ammo', ammoKind: 'cell', count: 10, label: 'Chem Energy Cell (+10)' },
    { kind: 'template', templateName: 'Freeze Grenade' },
    { kind: 'template', templateName: 'Oakhaven Recoiler' },
  ],
  syzygyrior: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Shade Oil Injector' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'template', templateName: 'Signal Flare Grenade' },
    { kind: 'vessel', vessel: 'glass_phial', liquid: 'oil', drams: 4, label: 'Phial of Lamp Oil' },
  ],
  consul: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'template', templateName: 'Cortex Grounding Tonic' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'lamp', label: 'Brinefat Lamp' },
    { kind: 'codex', label: 'Seeded Sultan Codex' },
  ],
  hydrarch: [
    { kind: 'vessel', vessel: 'waterskin', label: 'Waterskin' },
    { kind: 'vessel', vessel: 'alloy_canteen', label: 'Alloy Canteen' },
    { kind: 'template', templateName: 'Salve Injector' },
    { kind: 'template', templateName: 'Alkali Purger Ampoule' },
    { kind: 'template', templateName: 'Cured Brine Salt' },
  ],
};

export const FRONTIER_BONUS_PACK: readonly StartingPackEntry[] = [
  { kind: 'template', templateName: 'Sun-Dried Jerky' },
  { kind: 'template', templateName: 'Cured Brine Salt' },
];

export function getStartingPackDisplayItems(roleId: StartingRoleId, startingVillage?: string): string[] {
  const entries = [
    ...(STARTING_PACK_DEFS[roleId] ?? STARTING_PACK_DEFS.warden),
    ...(startingVillage === 'random_frontier' ? FRONTIER_BONUS_PACK : []),
  ];
  return entries.map((e) => {
    if (e.kind === 'template') {
      if (e.label) return e.label;
      return e.count && e.count > 1 ? `${e.count}× ${e.templateName}` : e.templateName;
    }
    return e.label;
  });
}

export interface DynamicItemLike {
  id: string;
  name: string;
  kind: string;
  slot?: string;
  egoBonus?: number;
  grantsExtraHands?: boolean;
  av?: number;
  x?: number;
  y?: number;
}

export interface DynamicBodyPartLike<TItem extends DynamicItemLike = DynamicItemLike> {
  id: string;
  label: string;
  slot: string;
  severable: boolean;
  severed: boolean;
  regrowTurns: number;
  equipped: TItem | null;
  grantedByItemId?: string;
  grantedByCyberneticId?: string;
}

export interface DynamicActorLike<
  TItem extends DynamicItemLike = DynamicItemLike,
  TPart extends DynamicBodyPartLike<TItem> = DynamicBodyPartLike<TItem>
> {
  genotype?: string;
  morphotype?: string;
  mutations: string[];
  cybernetic?: string | null;
  installedCybernetics?: string[];
  attrs: { ego: number };
  bodyParts: TPart[];
  inventory: TItem[];
}

export interface AnatomySyncResult<TItem extends DynamicItemLike = DynamicItemLike> {
  addedLabels: string[];
  removedLabels: string[];
  returnedItems: TItem[];
}

export function buildAnatomyParts(
  mutations: readonly string[],
  cybernetics: readonly string[] = []
): DynamicBodyPartLike<any>[] {
  const parts: DynamicBodyPartLike<any>[] = [
    { id: 'head', label: 'Head', slot: 'head', severable: false, severed: false, regrowTurns: 0, equipped: null },
    { id: 'face', label: 'Face', slot: 'face', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'body', label: 'Body', slot: 'body', severable: false, severed: false, regrowTurns: 0, equipped: null },
    { id: 'back', label: 'Back', slot: 'back', severable: false, severed: false, regrowTurns: 0, equipped: null },
    { id: 'r_arm', label: 'Right Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'l_arm', label: 'Left Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'r_hand', label: 'Right Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'l_hand', label: 'Left Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'feet', label: 'Feet', slot: 'feet', severable: true, severed: false, regrowTurns: 0, equipped: null },
    { id: 'missile', label: 'Missile Weapon', slot: 'missile', severable: false, severed: false, regrowTurns: 0, equipped: null },
    // Gear that hovers beside the body (an Ontological Anchor). Never struck off, never a hit location.
    { id: 'floating', label: 'Floating Nearby', slot: 'floating', severable: false, severed: false, regrowTurns: 0, equipped: null },
  ];

  if (mutations.includes('multiple_arms')) {
    parts.push(
      { id: 'r_arm_2', label: 'Lower Right Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
      { id: 'l_arm_2', label: 'Lower Left Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null },
      { id: 'r_hand_2', label: 'Lower Right Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null },
      { id: 'l_hand_2', label: 'Lower Left Hand', slot: 'hand', severable: true, severed: false, regrowTurns: 0, equipped: null }
    );
  }

  if (mutations.includes('two_headed')) {
    parts.push(
      { id: 'head_2', label: 'Second Head', slot: 'head', severable: true, severed: false, regrowTurns: 0, equipped: null },
      { id: 'face_2', label: 'Second Face', slot: 'face', severable: true, severed: false, regrowTurns: 0, equipped: null }
    );
  }

  if (mutations.includes('multiple_legs')) {
    parts.push(
      { id: 'feet_2', label: 'Hind Feet', slot: 'feet', severable: true, severed: false, regrowTurns: 0, equipped: null }
    );
  }

  if (cybernetics.includes('equipment_rack')) {
    parts.push(
      { id: 'back_rack', label: 'Mounted Back Harness', slot: 'back', severable: false, severed: false, regrowTurns: 0, equipped: null, grantedByCyberneticId: 'equipment_rack' },
      { id: 'arm_rack', label: 'Servo Utility Arm', slot: 'arm', severable: true, severed: false, regrowTurns: 0, equipped: null, grantedByCyberneticId: 'equipment_rack' }
    );
  }

  return parts;
}

/**
 * Gives a saved body the Floating Nearby slot it was built without, and moves any floating gear (an
 * Ontological Anchor, once an arm bracer) off the limb it was worn on: into the floating slot if that is
 * free, otherwise back into the pack. Returns new arrays only when something changed; never duplicates an item.
 */
export function seatFloatingGear<TItem extends DynamicItemLike, TPart extends DynamicBodyPartLike<TItem>>(
  parts: TPart[],
  inventory: TItem[]
): { parts: TPart[]; inventory: TItem[] } {
  if (!parts.some((bp) => bp.slot === 'body')) return { parts, inventory };
  let nextParts = parts;
  let nextInv = inventory;
  if (!parts.some((bp) => bp.slot === 'floating')) {
    nextParts = [
      ...parts,
      { id: 'floating', label: 'Floating Nearby', slot: 'floating', severable: false, severed: false, regrowTurns: 0, equipped: null } as TPart,
    ];
  }
  const misplaced = nextParts.filter((bp) => bp.slot !== 'floating' && bp.equipped?.slot === 'floating');
  if (misplaced.length === 0) return { parts: nextParts, inventory: nextInv };
  nextParts = nextParts.map((bp) => ({ ...bp }));
  for (const src of nextParts) {
    if (src.slot === 'floating' || src.equipped?.slot !== 'floating') continue;
    const item = src.equipped;
    src.equipped = null;
    const seat = nextParts.find((bp) => bp.slot === 'floating' && !bp.severed && !bp.equipped);
    if (seat) seat.equipped = item;
    else nextInv = [...nextInv, item];
  }
  return { parts: nextParts, inventory: nextInv };
}

/**
 * Keeps an actor's bodyParts synchronized with active mutations (Multiple Arms, Two-Headed)
 * and limb-granting gear (Helping Hands). Unequipping limb-granting gear cleanly returns
 * any held items to inventory before retracting the granted slots.
 */
export function syncActorDynamicAnatomy<
  TItem extends DynamicItemLike,
  TPart extends DynamicBodyPartLike<TItem>
>(actor: DynamicActorLike<TItem, TPart>): AnatomySyncResult<TItem> {
  const addedLabels: string[] = [];
  const removedLabels: string[] = [];
  const returnedItems: TItem[] = [];

  const ensurePart = (
    id: string,
    label: string,
    slot: string,
    severable: boolean,
    grantedByItemId?: string,
    grantedByCyberneticId?: string
  ) => {
    if (actor.bodyParts.some((bp) => bp.id === id)) return;
    actor.bodyParts.push({
      id,
      label,
      slot,
      severable,
      severed: false,
      regrowTurns: 0,
      equipped: null,
      ...(grantedByItemId ? { grantedByItemId } : {}),
      ...(grantedByCyberneticId ? { grantedByCyberneticId } : {}),
    } as TPart);
    addedLabels.push(label);
  };

  if (actor.mutations.includes('multiple_arms')) {
    ensurePart('r_arm_2', 'Lower Right Arm', 'arm', true);
    ensurePart('l_arm_2', 'Lower Left Arm', 'arm', true);
    ensurePart('r_hand_2', 'Lower Right Hand', 'hand', true);
    ensurePart('l_hand_2', 'Lower Left Hand', 'hand', true);
  }

  if (actor.mutations.includes('two_headed')) {
    ensurePart('head_2', 'Second Head', 'head', true);
    ensurePart('face_2', 'Second Face', 'face', true);
  }

  if (actor.mutations.includes('multiple_legs')) {
    ensurePart('feet_2', 'Hind Feet', 'feet', true);
  }

  const activeCybers = new Set<string>(actor.installedCybernetics ?? []);
  if (actor.cybernetic) activeCybers.add(actor.cybernetic);
  if (activeCybers.has('equipment_rack')) {
    ensurePart('back_rack', 'Mounted Back Harness', 'back', false, undefined, 'equipment_rack');
    ensurePart('arm_rack', 'Servo Utility Arm', 'arm', true, undefined, 'equipment_rack');
  }

  const activeGranterIds = new Set<string>();
  for (const bp of actor.bodyParts) {
    if (!bp.severed && bp.equipped?.grantsExtraHands) {
      activeGranterIds.add(bp.equipped.id);
      ensurePart(`hh_r_${bp.equipped.id}`, 'Helping Right Hand', 'hand', true, bp.equipped.id);
      ensurePart(`hh_l_${bp.equipped.id}`, 'Helping Left Hand', 'hand', true, bp.equipped.id);
    }
  }

  const kept: TPart[] = [];
  for (const bp of actor.bodyParts) {
    const itemRetracted = Boolean(bp.grantedByItemId && !activeGranterIds.has(bp.grantedByItemId));
    const cyberRetracted = Boolean(bp.grantedByCyberneticId && !activeCybers.has(bp.grantedByCyberneticId));
    if (itemRetracted || cyberRetracted) {
      if (bp.equipped) {
        actor.inventory.push(bp.equipped);
        returnedItems.push(bp.equipped);
        bp.equipped = null;
      }
      removedLabels.push(bp.label);
      continue;
    }
    kept.push(bp);
  }
  if (kept.length !== actor.bodyParts.length) {
    actor.bodyParts = kept;
  }

  return { addedLabels, removedLabels, returnedItems };
}

export function computeEffectiveEgo<
  TItem extends DynamicItemLike,
  TPart extends DynamicBodyPartLike<TItem>
>(actor: Pick<DynamicActorLike<TItem, TPart>, 'attrs' | 'bodyParts'>): number {
  let ego = actor.attrs.ego;
  for (const bp of actor.bodyParts) {
    if (!bp.severed && bp.equipped?.egoBonus) {
      ego += bp.equipped.egoBonus;
    }
  }
  return ego;
}

/**
 * Uncapped recursive Ego scaling: every +1 Ego modifier above 0 raises all
 * mental mutation ranks without artificial caps, feeding directly into Glimmer.
 */
export function computeUncappedMentalRank(
  baseRank: number,
  effectiveEgo: number,
  attrModFn: (score: number) => number
): number {
  return Math.max(1, baseRank) + Math.max(0, attrModFn(effectiveEgo));
}

export function computeRecursivePsychicGlimmer<
  TMut extends string,
  TItem extends DynamicItemLike,
  TPart extends DynamicBodyPartLike<TItem>
>(
  actor: Pick<DynamicActorLike<TItem, TPart>, 'genotype' | 'morphotype' | 'mutations' | 'attrs' | 'bodyParts'>,
  getRankFn: (m: TMut) => number,
  isMentalFn: (m: TMut) => boolean
): number {
  if (actor.genotype !== 'mutant') return 0;
  let mentalRankTotal = 0;
  for (const m of actor.mutations as TMut[]) {
    if (isMentalFn(m)) {
      mentalRankTotal += getRankFn(m);
    }
  }
  if (mentalRankTotal === 0) return 0;
  const effEgo = computeEffectiveEgo(actor);
  const egoBonus = Math.max(0, effEgo - 16);
  const esperBonus = actor.morphotype === 'esper' ? 4 : 0;
  const faceMasks = actor.bodyParts.filter(
    (bp) => !bp.severed && bp.slot === 'face' && (bp.equipped?.egoBonus ?? 0) > 0
  ).length;
  return mentalRankTotal * 3 + egoBonus + esperBonus + faceMasks * 2;
}

export function buildSeveredFaceMeta(
  defenderName: string,
  defenderLevel: number,
  isBoss?: boolean,
  isLegendary?: boolean
): { egoBonus: number; valueDrams: number; description: string } {
  const tierBonus = Math.floor(Math.max(1, defenderLevel) / 3);
  const renownBonus = isBoss || isLegendary ? 1 : 0;
  const egoBonus = Math.max(1, Math.min(4, 1 + tierBonus + renownBonus));
  const valueDrams = 10 + egoBonus * 14;
  return {
    egoBonus,
    valueDrams,
    description: `The freshly severed face of ${defenderName}. Wearable on any Face slot for +${egoBonus} EGO.`,
  };
}

export interface EnemyLoadoutTemplateLike {
  name: string;
  weaponName: string;
  diceCount: number;
  diceSides: number;
  basePV: number;
  maxPV: number;
  canDismember?: boolean;
}

export interface PhysicalizedEnemyLike {
  name: string;
  baseAV: number;
  bodyParts: DynamicBodyPartLike<any>[];
  naturalWeapon: {
    name: string;
    diceCount: number;
    diceSides: number;
    basePV: number;
    maxPV: number;
  };
}

function titleCaseWeapon(raw: string): string {
  return raw
    .split(/\s+/)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

function armorNameForAV(av: number): { name: string; color: string } {
  if (av >= 6) return { name: 'Chrome Plate Harness', color: '#e879f9' };
  if (av >= 4) return { name: 'Carbide Brigandine', color: '#38bdf8' };
  if (av >= 2) return { name: 'Salt-Forged Mail', color: '#94a3b8' };
  return { name: 'Tattered Hide Jerkin', color: '#d97706' };
}

/**
 * Physicalizes an armed enemy's gear directly onto their bodyParts slots
 * so disarming, dismembering, and looting operate on the actual items they wield.
 */
export function physicalizeEnemyLoadout(
  enemy: PhysicalizedEnemyLike,
  tpl: EnemyLoadoutTemplateLike,
  depthScale: number,
  nextIdFn: () => number,
  isManufacturedWeaponFn: (name: string) => boolean
): void {
  if (!isManufacturedWeaponFn(tpl.weaponName)) return;

  const rHand =
    enemy.bodyParts.find((bp) => bp.slot === 'hand' && !bp.severed && !bp.equipped) ??
    enemy.bodyParts.find((bp) => bp.slot === 'missile' && !bp.severed && !bp.equipped);
  if (rHand) {
    const pv = tpl.basePV + Math.floor(depthScale / 2);
    const maxPV = tpl.maxPV + Math.floor(depthScale / 2);
    const wpnName = titleCaseWeapon(tpl.weaponName);
    rHand.equipped = {
      id: `npc-wpn-${nextIdFn()}`,
      name: wpnName,
      kind: 'weapon',
      slot: 'hand',
      glyph: '/',
      color: pv >= 9 ? '#e879f9' : pv >= 6 ? '#38bdf8' : '#fbbf24',
      diceCount: tpl.diceCount,
      diceSides: tpl.diceSides,
      dmgBonus: 0,
      basePV: pv,
      maxPV,
      hitBonus: 0,
      canDismember: Boolean(tpl.canDismember),
      weight: 4,
      valueDrams: Math.max(10, pv * 7 + tpl.diceSides * 2),
      description: `Wielded in battle by ${enemy.name}.`,
    };
    enemy.naturalWeapon = {
      name: 'Unarmed Fists',
      diceCount: 1,
      diceSides: 3,
      basePV: 1,
      maxPV: 2,
    };
  }

  const torso = enemy.bodyParts.find((bp) => bp.slot === 'body' && !bp.severed && !bp.equipped);
  if (torso && enemy.baseAV >= 3) {
    const armorAV = Math.min(enemy.baseAV - 1, Math.max(1, Math.floor(enemy.baseAV * 0.6)));
    const { name, color } = armorNameForAV(armorAV);
    enemy.baseAV = Math.max(0, enemy.baseAV - armorAV);
    torso.equipped = {
      id: `npc-arm-${nextIdFn()}`,
      name,
      kind: 'armor',
      slot: 'body',
      glyph: '[',
      color,
      av: armorAV,
      dv: armorAV >= 5 ? -1 : 0,
      weight: 6 + armorAV,
      valueDrams: Math.max(14, armorAV * 16),
      description: `Stripped from ${enemy.name}.`,
    };
  }
}
