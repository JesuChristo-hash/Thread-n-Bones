/**
 * Pass B: lived-in room props and real death provenance (epitaphs, death cards, tombstone memorials).
 * Pure LF module, hash-only, zero runtime engine imports, zero RNG.
 */
import type { ModalIconId } from './tobModalIcons';

export type RoomPropFeature = 'chair' | 'brazier' | 'altar' | 'curio_harp' | 'tombstone';

export const ALL_ROOM_PROP_FEATURES: readonly RoomPropFeature[] = [
  'chair',
  'brazier',
  'altar',
  'curio_harp',
  'tombstone',
];

export interface RoomPropRule {
  label: string;
  lore: string;
  fuelTurns: number;
  acidMelts: boolean;
  smashHp: number;
  illuminates: boolean;
  material: 'wood' | 'stone' | 'metal';
}

export const ROOM_PROP_RULES: Record<RoomPropFeature, RoomPropRule> = {
  chair: {
    label: 'Carved Chair',
    lore: 'A low three-legged stool of salt-seasoned hardwood, scarred where someone braced a shield against it.',
    fuelTurns: 6,
    acidMelts: true,
    smashHp: 8,
    illuminates: false,
    material: 'wood',
  },
  brazier: {
    label: 'Iron Brazier',
    lore: 'A riveted ember-bowl burning kiln-pitch and dry salt-peat. Keeps the dark back four paces.',
    fuelTurns: 0,
    acidMelts: false,
    smashHp: 16,
    illuminates: true,
    material: 'metal',
  },
  altar: {
    label: 'Votive Altar',
    lore: 'A chipped offering plinth stained with wax, ash, and dried brine from older pilgrimages.',
    fuelTurns: 0,
    acidMelts: false,
    smashHp: 22,
    illuminates: false,
    material: 'stone',
  },
  curio_harp: {
    label: 'Reed Harp',
    lore: 'A bowed wooden resonator strung with salvaged brass wire. Plucking it sends a clear note down the corridor.',
    fuelTurns: 6,
    acidMelts: true,
    smashHp: 6,
    illuminates: false,
    material: 'wood',
  },
  tombstone: {
    label: 'Engraved Tombstone',
    lore: 'A weathered slab set upright against the rock, chiselled with a short memory of someone the caves kept.',
    fuelTurns: 0,
    acidMelts: false,
    smashHp: 20,
    illuminates: false,
    material: 'stone',
  },
};

export function isRoomPropFeature(f: string | undefined): f is RoomPropFeature {
  return Boolean(f && f in ROOM_PROP_RULES);
}

/** Acid-vulnerable furniture features that corrode away when splashed with caustic acid. */
export const ACID_MELT_FURNITURE: ReadonlySet<string> = new Set([
  'chair',
  'curio_harp',
  'table',
  'bed',
  'shelf',
  'workbench',
  'stall',
]);

// ---------------------------------------------------------------------------
// Death provenance & epitaphs
// ---------------------------------------------------------------------------
export type DeathKind =
  | 'melee'
  | 'decapitation'
  | 'fire'
  | 'acid'
  | 'poison'
  | 'bleed'
  | 'thirst'
  | 'psychic'
  | 'blast'
  | 'laser'
  | 'spores'
  | 'electric';

export const ALL_DEATH_KINDS: readonly DeathKind[] = [
  'melee',
  'decapitation',
  'fire',
  'acid',
  'poison',
  'bleed',
  'thirst',
  'psychic',
  'blast',
  'laser',
  'spores',
  'electric',
];

export const DEATH_KIND_ICON: Record<DeathKind, ModalIconId> = {
  melee: 'skull',
  decapitation: 'decapitation',
  fire: 'fire',
  acid: 'acid',
  poison: 'poison',
  bleed: 'bleed',
  thirst: 'thirst',
  psychic: 'psychic',
  blast: 'blast',
  laser: 'laser',
  spores: 'spores',
  electric: 'laser',
};

export interface DeathProvenance {
  kind: DeathKind;
  cause: string;
  killerName?: string;
  killerFaction?: string;
  zoneName: string;
  depth: number;
  turn: number;
  epitaph: string;
}

export interface RecentDeathRecord {
  name: string;
  killerName?: string;
  cause: string;
  zoneName: string;
  depth: number;
  turn: number;
}

export function inferDeathKind(cause: string, explicit?: DeathKind): DeathKind {
  if (explicit) return explicit;
  const c = cause.toLowerCase();
  if (/decapitat|severed.*head|behead/.test(c)) return 'decapitation';
  if (/incinerat|burn|fire|lava|ash/.test(c)) return 'fire';
  if (/acid|dissolv|corros/.test(c)) return 'acid';
  if (/spore|suffocat|chok.*plug|gas/.test(c)) return 'spores';
  if (/venom|poison|drank/.test(c)) return 'poison';
  if (/bled out|bleed/.test(c)) return 'bleed';
  if (/thirst|parch/.test(c)) return 'thirst';
  if (/mind shatter|psychic|sunder/.test(c)) return 'psychic';
  if (/electrocut|shock|arc/.test(c)) return 'electric';
  if (/vaporiz|salvo|obliterat|blast|grenade|consumed by your own/.test(c)) return 'blast';
  if (/lase|beam|ray/.test(c)) return 'laser';
  return 'melee';
}

export function formatDeathEpitaph(
  victimName: string,
  prov: Omit<DeathProvenance, 'epitaph'>
): string {
  const where = prov.depth > 0 ? `${prov.zoneName} (-${prov.depth})` : prov.zoneName;
  const line2 = prov.cause.replace(/\.$/, '');
  return `Here lies ${victimName}\n${line2}\nTurn ${prov.turn} · ${where}`;
}

function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const ARCHIVE_NAMES = [
  'Y-Shrumir of Salt',
  'Othmar the Scribe',
  'Tala Two-Thumbs',
  'Brenn of the Kiln',
  'Keshet the Diver',
  'Vorn the Lantern',
  'Sariel Well-Bound',
  'Haddad Ash-Foot',
  'Mirek the Quiet',
  'Noura Glass-Eye',
];

const ARCHIVE_FATES = [
  'Boiled for tallow by snapjaws',
  'Spoke the wrong name to a stone door',
  'Trusted a cistern marked sweet',
  'Walked barefoot across fresh slag',
  'Argued water rights with a baboon',
  'Mistook a spore puff for dinner',
  'Counted teeth in the dark and missed one',
  'Sold their last waterskin for a map',
];

/**
 * Deterministic hash-only tombstone inscription. Prefers real recentDeaths (followers, legendaries, bosses)
 * half the time when available; otherwise engraves an original Tob historical marker tied to a seeded Sultan.
 */
export function buildTombstoneEpitaph(
  seed: string,
  zoneKey: string,
  x: number,
  y: number,
  recentDeaths: readonly RecentDeathRecord[],
  sultans: ReadonlyArray<{ name: string; epithet: string; era: string }>,
  depth: number
): string {
  const h = hashText(`${seed}|tomb|${zoneKey}|${x},${y}`);
  if (recentDeaths.length > 0 && h % 2 === 0) {
    const rec = recentDeaths[(h >>> 3) % recentDeaths.length];
    const how = rec.killerName ? `Felled by ${rec.killerName}` : rec.cause.replace(/\.$/, '');
    return `In memory of ${rec.name} — ${how} (${rec.zoneName}, T${rec.turn})`;
  }
  const who = ARCHIVE_NAMES[(h >>> 1) % ARCHIVE_NAMES.length];
  const fate = ARCHIVE_FATES[(h >>> 5) % ARCHIVE_FATES.length];
  const sultan = sultans.length > 0 ? sultans[(h >>> 9) % sultans.length] : null;
  const era = sultan ? `, under ${sultan.name} ${sultan.epithet}` : depth > 0 ? ` · Stratum -${depth}` : '';
  return `In memory of ${who} — ${fate}${era}`;
}

/** Deterministic hash-only room prop picker based on zone context. */
export function pickRoomPropFeature(
  seed: string,
  zoneKey: string,
  x: number,
  y: number,
  ctx: { depth: number; inTown: boolean; inHut: boolean; biome: string; hasTombstone: boolean }
): RoomPropFeature {
  const h = hashText(`${seed}|prop|${zoneKey}|${x},${y}`);
  const roll = h % 100;
  if (ctx.inTown || ctx.inHut) {
    if (roll < 38) return 'chair';
    if (roll < 62) return 'brazier';
    if (roll < 82) return 'curio_harp';
    if (roll < 94) return 'altar';
    return ctx.hasTombstone ? 'chair' : 'tombstone';
  }
  if (ctx.depth > 0 || ctx.biome === 'kiln_ruins' || ctx.biome === 'glass_steppe') {
    if (roll < 28) return 'brazier';
    if (roll < 50) return 'altar';
    if (roll < 70 && !ctx.hasTombstone) return 'tombstone';
    if (roll < 86) return 'chair';
    return 'curio_harp';
  }
  if (roll < 30 && !ctx.hasTombstone) return 'tombstone';
  if (roll < 55) return 'altar';
  if (roll < 75) return 'brazier';
  if (roll < 88) return 'chair';
  return 'curio_harp';
}
