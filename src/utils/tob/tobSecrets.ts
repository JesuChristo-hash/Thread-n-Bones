// Sultan secrets: what a water-sibling can whisper beyond the two shrine passages of each Sultan.
// Pure: no engine import, no sim RNG. Lines are picked from the Sultan's index and a salt hashed from the
// world seed, so every save (old ones included) gets its secrets without a single extra roll.
// Only teach what the rules really do: the relic and tomb secrets name real mechanics.
import type { FactionId } from './tobFactions';
import { getFactionDisplayName } from './tobFactions';
import type { HistorySultanLike, SultanDomain } from './tobHistory';
import { hashTile } from './tobOverworldArt';

export type SecretKind = 'domain-a' | 'domain-b' | 'relic' | 'tomb' | 'fall';

/** The order a Sultan's secrets are told in. */
export const SECRET_KINDS: readonly SecretKind[] = ['domain-a', 'domain-b', 'relic', 'tomb', 'fall'];

export interface SultanSecret {
  /** Lore key, kept in `discoveredLoreIds`. */
  key: string;
  sultanIdx: number;
  kind: SecretKind;
  text: string;
}

// Eight lines a domain: Sultan i takes slots 2i and 2i+1 (offset per run), so no line repeats in a run.
const DOMAIN_LINES: Record<SultanDomain, readonly string[]> = {
  frost: [
    'kept a winter in a lidded jar and opened it only to end arguments',
    'had their scribes write in rime, so no decree outlived the morning',
    'froze the tongues of liars and hung them from the palace eaves as chimes',
    'slept their last decade in ice, and the court governed around the coffin',
    'paid their tutors in snow, and expected them to make it last',
    'had a frozen river cut into bricks to wall in a city that would not kneel',
    'would hold audience only at dawn, while the breath of petitioners still showed',
    'kept the dead of every war on ice, in case they were needed again',
  ],
  glass: [
    'ordered every window in the capital ground into lenses that all faced the throne',
    'drank only from vessels blown from the sand of their enemies’ graves',
    'married a mirror, and the mirror outlived them by forty years',
    'built a cloister with no doors, and walked its prisoners in through the walls',
    'wore a mask of clear glass so the court could watch them think',
    'fused the beaches of a rebel coast into one green pane, and the coast still glitters',
    'kept their heirs in glass rooms, and judged them by how they behaved when watched',
    'had every promise blown into a bead and strung on a cord that reached the floor',
  ],
  insects: [
    'let a hive nest in the crown, and wore the stings as a sign of favour',
    'counted the realm’s wealth in locust weight, and taxed the swarms accordingly',
    'spoke to the beetle-guilds in clicks, and never once lost a negotiation',
    'was said to shed their skin each spring, leaving it seated on the throne',
    'raised a palace from wax and lived in it until the first hot summer',
    'had their guards bred with mandibles, and fed them on the condemned',
    'sent moths with every envoy, and knew by their return whether the envoy had lied',
    'buried their mother in a termite mound, and the mound still grows',
  ],
  salt: [
    'paid the army in salt and the army never once mutinied',
    'cured the bodies of their rivals and stood them along the roads as mileposts',
    'salted the fields of a city that refused them, then sold it the harvest',
    'wept so often in public that the steps of the throne room crusted white',
    'licked the hand of every new vassal, and could taste a traitor',
    'kept a lake so salt that the drowned floated, and held their trials upon it',
    'carved their laws into a halite cliff, and let the rain decide which were just',
    'traded their sister for a salt mine, and visited both on holy days',
  ],
  chrome: [
    'replaced their own heart with a governor valve, and ruled at a steady pace thereafter',
    'kept twelve chrome understudies, and no one at court knew which one was speaking',
    'plated the treasury doors in mirror-chrome so thieves would see themselves caught',
    'wound a clock that still counts down to something nobody remembers',
    'had their ministers fitted with ratchets, so no decision could be undone',
    'built a chrome horse that ran for a hundred years, and rode it once',
    'paid the Eater sleepers a tithe of oil, and slept soundly as long as it was paid',
    'heard petitions through a brass horn, from a room nobody else was ever allowed to enter',
  ],
  blood: [
    'signed every treaty in the blood of the envoy who carried it',
    'fed the cistern a drop of their own blood each dawn, and the water ran red for a dynasty',
    'bred their heirs for temper and drowned the gentle ones',
    'kept a ledger of every wound they ever gave, and it fills a whole vault',
    'would trust no oath that was not sworn with an open vein',
    'had the walls of the throne room limed with the blood of the first rebels, and repainted every year',
    'adopted the children of every rival they killed, and none of them ever forgot it',
    'bled a little into each new well, so the water would know its master',
  ],
};

// Six endings; Sultan i takes one, offset per run, so no two share it.
const FALL_LINES: readonly string[] = [
  'At the end, {who} let no one near but a single hostage of the {hated}, and that hostage closed their eyes.',
  '{who} died cursing the {hated}, and their cult has not forgiven the {hated} since.',
  'The last decree of {who}, never carried out, was the extermination of the {hated}.',
  'The chroniclers say {who} died of old age. The {hated} say otherwise, and smile when they say it.',
  '{who} walked into the deep strata alone, still swearing vengeance on the {hated}.',
  'The heirs of {who} fought over the throne for nine years, while the {hated} took the eastern wells.',
];

function pick<T>(list: readonly T[], n: number): T {
  return list[((n % list.length) + list.length) % list.length];
}

export interface SecretContext {
  /** Strata down to the Sultan's tomb, if they have one. */
  tombDepth?: number;
  sultans?: Array<{ index: number; name: string }>;
  /** Shifts which lines a run's Sultans draw (from the world seed); any whole number. */
  runSalt?: number;
}

/** A run's salt for `SecretContext`, from its world seed. */
export function getSecretSalt(worldSeed: string): number {
  let h = 2166136261;
  for (let i = 0; i < worldSeed.length; i++) h = Math.imul(h ^ worldSeed.charCodeAt(i), 16777619);
  return hashTile(7, 11, h | 0) % 4096;
}

/** Every secret a Sultan holds, in telling order. */
export function getSultanSecrets(s: HistorySultanLike, ctx: SecretContext = {}): SultanSecret[] {
  const who = `${s.name} ${s.epithet}`;
  const cult = getFactionDisplayName(s.faction, ctx.sultans);
  const hated = s.hatedFaction ? getFactionDisplayName(s.hatedFaction as FactionId, ctx.sultans) : 'Eaters';
  const [d1, d2] = s.domains ?? [];
  const salt = ctx.runSalt ?? 0;
  const lines: Record<SecretKind, string> = {
    'domain-a': d1 ? `${who} ${pick(DOMAIN_LINES[d1], salt + 2 * s.index)}.` : `${who} left no rumour of their rule.`,
    'domain-b': d2 ? `${who} ${pick(DOMAIN_LINES[d2], salt + 2 * s.index + 1)}.` : `${who} left no second rumour.`,
    relic: `The ${s.relicName} still answers to the ${cult}: carry it, and they think far better of you for as long as you hold it.`,
    tomb:
      s.historicSiteName && s.historicSiteCoords
        ? `${who} lies in the ${s.historicSiteName}, ${ctx.tombDepth ?? 1} ${(ctx.tombDepth ?? 1) === 1 ? 'stratum' : 'strata'} beneath the ground at (${s.historicSiteCoords.x}, ${s.historicSiteCoords.y}).`
        : `${who} was never entombed. The ${s.relicName} drifts loose somewhere in the strata.`,
    fall: pick(FALL_LINES, salt + s.index).split('{hated}').join(hated).split('{who}').join(who),
  };
  return SECRET_KINDS.map((kind) => ({ key: `secret-${s.index}-${kind}`, sultanIdx: s.index, kind, text: lines[kind] }));
}

/** The shrine passages' keys, the first secrets a Sultan has. */
export function getDeedKeys(sultanIdx: number): [string, string] {
  return [`sultan-${sultanIdx}-0`, `sultan-${sultanIdx}-1`];
}

/**
 * The next thing a water-sibling will tell: their own cult's Sultan first, then the others in order;
 * for each, the two shrine passages before the secrets. Null once everything is known.
 */
export function getNextSecret<S extends HistorySultanLike>(
  sultans: readonly S[],
  known: readonly string[],
  sellerFaction: FactionId | undefined,
  secretsOf: (s: S) => SultanSecret[]
): { key: string; sultanIdx: number; kind: SecretKind | 'deed'; text: string } | null {
  const order = [...sultans].sort((a, b) => Number(b.faction === sellerFaction) - Number(a.faction === sellerFaction) || a.index - b.index);
  for (const s of order) {
    const deeds = getDeedKeys(s.index);
    for (let d = 0; d < 2; d++) {
      if (!known.includes(deeds[d]) && s.deeds[d]) {
        return { key: deeds[d], sultanIdx: s.index, kind: 'deed', text: `${s.name} ${s.epithet}: "${s.deeds[d]}"` };
      }
    }
    const next = secretsOf(s).find((x) => !known.includes(x.key));
    if (next) return next;
  }
  return null;
}
