/**
 * Phase 18: what companions do with the gear they are handed (pure, no runtime engine imports).
 *
 * A companion chooses its own outfit. Whenever its pack changes the engine calls `refitCompanion`, which puts
 * on the best of everything it wears and carries, and returns the rest to its pack.
 */
import { actorHasHands, inferBodyPlan } from './tobAnatomy';
import { syncActorDynamicAnatomy } from './tobBuilds';
import { expectedQudPenetrations } from './tobCombat';

/** How close a companion must stand for things to change hands. Followers trail at two tiles. */
export const COMPANION_REACH = 2;
/** Shots passed over at a time. */
export const AMMO_HANDFUL = 10;
export const COMPANION_SHOT_RANGE = 8;
/** At or below this share of their health they drink what they carry. */
export const COMPANION_DRINK_AT = 0.4;
/** Turns between mending ticks, the same pace as the pilgrim's own. */
export const COMPANION_MEND_TURNS = 12;

/**
 * Bodies with nothing to hold or wear gear with. They still carry a pack. Anyone not listed has hands, so a
 * new creature without them needs a row here. Matched inside the name, so clones and legends count.
 */
export const HANDLESS_CREATURES: readonly string[] = [
  'Brine Crab',
  'Caustic Ooze',
  'Cave Rat',
  'Cave Scorpion',
  'Chrome Beetle',
  'Chrome Pyramid',
  'Cliff Vulture',
  'Cracked Survey Drone',
  'Dune Skitter',
  'Eater Laser Turret',
  'Glassback Tick',
  'Luminous Plantain',
  'Mantis Stalker',
  'Mud-Stilt Heron',
  'Mycelial Stalker',
  'Ossuary Hound',
  'Red Stray',
  'Rib Crawler',
  'Salt Coyote',
  'Sand Adder',
  'Scree Ram',
  'Spore Puffer',
  'Sporeling',
  'Strata Amalgam',
  'Sunder-Banana Tree',
  'Tile-Sweeper',
  'Weeping Jelly',
  'Worker Ant',
  'Animated Basalt Wall',
  'Sentient Chrome Vault Door',
  // Quirk batch 8: anything Spray-a-Brain wakes ("Animated Fence", "Animated Chest"...).
  'Animated ',
];

export function hasHands(name: string): boolean {
  return inferBodyPlan(name) === 'humanoid';
}

export interface CompanionItem {
  id: string;
  name: string;
  kind: string;
  slot?: string;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  isVibro?: boolean;
  mod?: string;
  av?: number;
  dv?: number;
  maBonus?: number;
  quicknessBonus?: number;
  moveSpeedBonus?: number;
  strBonus?: number;
  agiBonus?: number;
  touBonus?: number;
  intBonus?: number;
  wilBonus?: number;
  egoBonus?: number;
  respirator?: boolean;
  thermalResist?: boolean;
  lightSource?: boolean;
  grantsExtraHands?: boolean;
  unidentified?: boolean;
  bricked?: boolean;
  healHp?: number;
  tonicKind?: string;
}

export interface CompanionPart<TItem> {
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

export interface CompanionBody<TItem, TPart extends CompanionPart<TItem>> {
  name: string;
  level: number;
  attrs: { str: number; ego: number };
  mutations: string[];
  cybernetic: string | null;
  installedCybernetics?: string[];
  naturalWeapon?: { diceCount: number; diceSides: number; basePV: number; maxPV: number };
  bodyParts: TPart[];
  inventory: TItem[];
}

/** Mean damage of one landed blow or shot against middling armour for this companion's level. */
export function getWeaponWorth(
  w: Pick<CompanionItem, 'diceCount' | 'diceSides' | 'dmgBonus' | 'basePV' | 'maxPV' | 'hitBonus' | 'isVibro'>,
  strMod: number,
  level: number
): number {
  const av = Math.max(3, Math.min(8, 3 + Math.floor(level / 2)));
  const base = w.basePV ?? 4;
  const max = w.maxPV ?? base + 2;
  const pens = expectedQudPenetrations(Math.max(1, base + strMod), av, max, Boolean(w.isVibro));
  const mean = ((w.diceCount ?? 1) * ((w.diceSides ?? 4) + 1)) / 2 + (w.dmgBonus ?? 0);
  const aim = 1 + 0.05 * ((w.hitBonus ?? 0));
  return pens * Math.max(1, mean) * aim;
}

export function getArmorWorth(it: CompanionItem): number {
  return (
    (it.av ?? 0) * 3 +
    (it.dv ?? 0) * 2 +
    (it.maBonus ?? 0) +
    (it.quicknessBonus ?? 0) * 0.25 +
    (it.moveSpeedBonus ?? 0) * 0.1 +
    ((it.strBonus ?? 0) + (it.agiBonus ?? 0) + (it.touBonus ?? 0) + (it.wilBonus ?? 0)) * 0.75 +
    ((it.intBonus ?? 0) + (it.egoBonus ?? 0)) * 0.25 +
    (it.respirator ? 1 : 0) +
    (it.thermalResist ? 1 : 0) +
    (it.lightSource ? 0.2 : 0) +
    (it.grantsExtraHands ? 6 : 0)
  );
}

/** They will not put on what nobody has identified, nor what no longer works. */
function isWearable(it: CompanionItem): boolean {
  return Boolean(it.slot) && !it.unidentified && !it.bricked;
}

export interface RefitResult<TItem> {
  donned: TItem[];
  doffed: TItem[];
}

/**
 * Dresses a companion in the best of what it has. Edits `actor` in place, so its body parts must belong to the
 * state being built. `hasAmmo` says whether it carries shots for a missile weapon. Ties keep what is worn.
 */
export function refitCompanion<TItem extends CompanionItem, TPart extends CompanionPart<TItem>>(
  actor: CompanionBody<TItem, TPart>,
  hasAmmo: (missile: TItem) => boolean
): RefitResult<TItem> {
  if (!actorHasHands(actor)) return { donned: [], doffed: [] };
  const wornNow = () => actor.bodyParts.flatMap((bp) => (!bp.severed && bp.equipped ? [bp.equipped] : []));
  const before = wornNow();
  const strMod = Math.floor((actor.attrs.str - 16) / 2);
  const weapon = (it: Parameters<typeof getWeaponWorth>[0]) => getWeaponWorth(it, strMod, actor.level);

  // Extra hands appear and vanish with the harness that grants them, so dress again until nothing changes.
  for (let pass = 0; pass < 3; pass++) {
    const pool = [...wornNow(), ...actor.inventory];
    const best = (slot: string, worth: (it: TItem) => number): TItem[] =>
      pool
        .filter((it) => it.slot === slot && isWearable(it) && worth(it) > 0)
        .sort((a, b) => worth(b) - worth(a));

    const taken = new Set<string>();
    for (const slot of new Set(actor.bodyParts.map((bp) => bp.slot))) {
      const parts = actor.bodyParts.filter((bp) => bp.slot === slot && !bp.severed);
      let picks: TItem[];
      if (slot === 'hand') {
        const blades = best(slot, (it) => (it.kind === 'weapon' ? weapon(it) : 0));
        const shields = best(slot, (it) => (it.kind === 'weapon' ? 0 : getArmorWorth(it)));
        // A weapon in any hand silences claws and fists, so it has to beat them.
        const bare = actor.naturalWeapon ? weapon(actor.naturalWeapon) : 0;
        const main = blades[0] && weapon(blades[0]) > bare ? [blades[0]] : [];
        picks = [...main, ...shields, ...(main.length > 0 ? blades.slice(1) : [])];
      } else if (slot === 'missile') {
        picks = best(slot, (it) => weapon(it) * (hasAmmo(it) ? 100 : 1));
      } else {
        picks = best(slot, getArmorWorth);
      }
      parts.forEach((bp, i) => {
        bp.equipped = picks[i] ?? null;
        if (picks[i]) taken.add(picks[i].id);
      });
    }
    actor.inventory = pool.filter((it) => !taken.has(it.id));
    const sync = syncActorDynamicAnatomy<TItem, TPart>(actor);
    if (sync.addedLabels.length === 0 && sync.removedLabels.length === 0) break;
  }

  const had = new Set(before.map((it) => it.id));
  const after = wornNow();
  const has = new Set(after.map((it) => it.id));
  return { donned: after.filter((it) => !had.has(it.id)), doffed: before.filter((it) => !has.has(it.id)) };
}

/** HP a companion gets from an item it drinks or injects, 0 if it is not for that. Salve's slow part counts at once. */
export function getDraughtHeal(it: CompanionItem): number {
  if (it.kind !== 'consumable' || it.unidentified) return 0;
  if (it.tonicKind === 'salve') return (it.healHp ?? 8) + 12;
  if (it.tonicKind === 'ubernostrum') return it.healHp ?? 10;
  if (it.tonicKind === 'cure') return it.healHp ?? 6;
  return it.tonicKind ? 0 : (it.healHp ?? 0);
}

/** The strongest draught in a companion's pack. */
export function pickDraught<TItem extends CompanionItem>(pack: readonly TItem[]): TItem | undefined {
  return pack.filter((it) => getDraughtHeal(it) > 0).sort((a, b) => getDraughtHeal(b) - getDraughtHeal(a))[0];
}

/** HP regained every `COMPANION_MEND_TURNS` turns out of danger: tougher bodies mend more at a time. */
export function getCompanionMend(maxHp: number): number {
  return Math.max(1, Math.round(maxHp / 25));
}
