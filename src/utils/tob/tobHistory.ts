import { FUNGUS_HIVE_REP } from './tobBody';
import { EVICTED_ROBOT_CAP, type LedgerMark } from './tobFugitive';
import type { FactionId } from './tobFactions';
import type { LiquidKind } from './tobLiquids';

export type SultanDomain = 'frost' | 'glass' | 'insects' | 'salt' | 'chrome' | 'blood';

export const ALL_SULTAN_DOMAINS: SultanDomain[] = [
  'frost',
  'glass',
  'insects',
  'salt',
  'chrome',
  'blood',
];

const SITE_NOUNS: Record<SultanDomain, string[]> = {
  frost: ['Cryo-Reliquary', 'Glacial Vault', 'Rime Cistern'],
  glass: ['Prism Cloister', 'Vitrified Spire', 'Mirror Catacomb'],
  insects: ['Chitin Ossuary', 'Hivemind Crypt', 'Carapace Warren'],
  salt: ['Brine Basilica', 'Salt-Pillar Sanctum', 'Halite Tomb'],
  chrome: ['Chrome Foundry', 'Automaton Vault', 'Gilded Reliquary'],
  blood: ['Sanguine Altar', 'Crimson Hypogeum', 'Hematic Vault'],
};

const HATED_POOL: FactionId[] = [
  'beasts',
  'insects',
  'oozes',
  'undead',
  'zealots',
  'robots',
  'chrome_zealots',
  'apes',
];

const SITE_COORDS: Array<{ x: number; y: number }> = [
  { x: 9, y: 6 },
  { x: 34, y: 12 },
  { x: 19, y: 21 },
];

export interface HistorySultanLike {
  index: number;
  name: string;
  epithet: string;
  era: string;
  faction: FactionId;
  relicName: string;
  deeds: string[];
  domains?: SultanDomain[];
  hatedFaction?: FactionId;
  historicSiteName?: string;
  historicSiteCoords?: { x: number; y: number };
}

export function nextHistRand(rng: { rngState: number }): number {
  let t = (rng.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function enrichSultanRecords<T extends HistorySultanLike>(
  sultans: T[],
  rng: { rngState: number }
): T[] {
  return sultans.map((s, idx) => {
    const d1 = ALL_SULTAN_DOMAINS[Math.floor(nextHistRand(rng) * ALL_SULTAN_DOMAINS.length)];
    const rest = ALL_SULTAN_DOMAINS.filter((d) => d !== d1);
    const d2 = rest[Math.floor(nextHistRand(rng) * rest.length)];
    const hatedCandidates = HATED_POOL.filter((f) => f !== s.faction);
    const hatedFaction = hatedCandidates[Math.floor(nextHistRand(rng) * hatedCandidates.length)];
    const nouns = SITE_NOUNS[d1];
    const siteNoun = nouns[Math.floor(nextHistRand(rng) * nouns.length)];
    const coords = idx < SITE_COORDS.length ? SITE_COORDS[idx] : undefined;
    const historicSiteName = coords ? `${siteNoun} of ${s.name}` : undefined;
    const deed3 = coords
      ? `Their faithful entombed the ${s.relicName} within the ${historicSiteName} at (${coords.x}, ${coords.y}).`
      : `Their cult still trades whispered prophecies of ${d1} and ${d2}.`;

    return {
      ...s,
      domains: s.domains ?? [d1, d2],
      hatedFaction: s.hatedFaction ?? hatedFaction,
      historicSiteName: s.historicSiteName ?? historicSiteName,
      historicSiteCoords: s.historicSiteCoords ?? coords,
      deeds: s.deeds.length >= 3 ? s.deeds : [...s.deeds, deed3],
    };
  });
}

export function stampHistoricSitesOnOverworld<
  Tile extends {
    x: number;
    y: number;
    biome: string;
    name: string;
    glyph: string;
    color: string;
    historicSiteSultanIdx?: number;
    historicSiteRevealed?: boolean;
  }
>(
  overworld: Tile[],
  sultans: HistorySultanLike[],
  owIdxOfFn: (x: number, y: number) => number
): void {
  for (const s of sultans) {
    if (!s.historicSiteCoords || !s.historicSiteName) continue;
    const idx = owIdxOfFn(s.historicSiteCoords.x, s.historicSiteCoords.y);
    const tile = overworld[idx];
    if (!tile) continue;
    tile.name = s.historicSiteName;
    tile.glyph = 'Ω';
    tile.color = '#facc15';
    tile.historicSiteSultanIdx = s.index;
    // Also runs on every load, so a site already charted must stay charted.
    tile.historicSiteRevealed = tile.historicSiteRevealed ?? false;
  }
}

export function getDomainHazardLiquid(domain: SultanDomain | undefined): LiquidKind {
  switch (domain) {
    case 'blood':
      return 'blood';
    case 'insects':
      return 'acid';
    case 'chrome':
      return 'oil';
    case 'glass':
      return 'lava';
    case 'frost':
    case 'salt':
    default:
      return 'water';
  }
}

export function buildEffectiveFactionRep(
  baseRep: Record<FactionId, number>,
  actor: {
    inventory?: Array<{ sultanIdx?: number }>;
    bodyParts?: Array<{ equipped?: { sultanIdx?: number; disguiseFaction?: FactionId; bound?: LedgerMark; isFungus?: boolean } | null }>;
  },
  sultans: HistorySultanLike[] | undefined
): Record<FactionId, number> {
  if (!sultans || sultans.length === 0) return baseRep;
  const seenSultans = new Set<number>();
  for (const it of actor.inventory ?? []) {
    if (typeof it.sultanIdx === 'number') seenSultans.add(it.sultanIdx);
  }
  for (const bp of actor.bodyParts ?? []) {
    if (typeof bp.equipped?.sultanIdx === 'number') seenSultans.add(bp.equipped.sultanIdx);
  }
  const disguises = new Set<FactionId>();
  for (const bp of actor.bodyParts ?? []) {
    if (bp.equipped?.disguiseFaction && bp.equipped.disguiseFaction !== 'player') {
      disguises.add(bp.equipped.disguiseFaction);
    }
  }
  const hasFungus = (actor.bodyParts ?? []).some((bp) => Boolean(bp.equipped?.isFungus));
  // The Fugitive's shard: Eater machines read the ledger, so no disguise or relic moves them past their orders.
  const evicted = (actor.bodyParts ?? []).some((bp) => bp.equipped?.bound === 'shard');
  if (seenSultans.size === 0 && disguises.size === 0 && !evicted && !hasFungus) return baseRep;

  const effective: Record<FactionId, number> = { ...baseRep };
  for (const df of disguises) {
    effective[df] = (effective[df] ?? 0) + 150;
  }
  if (hasFungus) {
    effective.hive = (effective.hive ?? 0) + FUNGUS_HIVE_REP;
  }
  for (const sIdx of seenSultans) {
    const sultan = sultans[sIdx];
    if (sultan && sultan.faction !== 'player') {
      effective[sultan.faction] = (effective[sultan.faction] ?? 0) + 100;
    }
  }
  if (evicted) effective.robots = Math.min(baseRep.robots ?? 0, EVICTED_ROBOT_CAP);
  return effective;
}
