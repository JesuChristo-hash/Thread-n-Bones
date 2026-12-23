// Act III groundwork: the later deeds of the Sultans, and the lease the Fourth signed.
// Pure: no engine import, no sim RNG. Everything is drawn from its own stream, which the engine seeds with
// hashSeed(`${seed}:deeds`), so adding deeds never moves a single roll of the run, and an old save that
// lacks them gains exactly the deeds a fresh run of its seed would have.
// Later deeds are favours with strings attached: debts that were never paid, and come due.
import type { FactionId } from './tobFactions';
import { getFactionDisplayName } from './tobFactions';
import type { HistorySultanLike } from './tobHistory';
import { nextHistRand } from './tobHistory';

/** Bump when the pools change shape, so a save can tell its deeds were drawn from another table. */
export const DEEDS_VERSION = 1;
/** Later deeds per Sultan, besides the lease lines. */
export const LATER_DEEDS_EACH = 2;

export type LaterDeedKind = 'favour' | 'lease';

export interface SultanDeed {
  /** Lore key, for `discoveredLoreIds`: `deed-<sultan>-<n>`. */
  key: string;
  kind: LaterDeedKind;
  text: string;
  /** A lease line: which of the three cross-references to the Counter-Signatory it carries. */
  leaseFragment?: 0 | 1 | 2;
}

export interface LeaseRecord {
  version: number;
  /** The Sultan who signed the water-lease: always the Fourth (index 3), the one with no tomb. */
  signerIdx: number;
  /** Who the aquifer was leased from. Never shown whole until Act III resolves it. */
  name: string;
  title: string;
  /** The two halves of the name, as the fragments give them. */
  head: string;
  tail: string;
  /** Which Sultan's deeds carry each fragment: 0 the title, 1 the head, 2 the tail. */
  fragmentHolders: [number, number, number];
}

// Twelve favours with strings attached; a run draws each at most once.
const FAVOUR_LINES: readonly string[] = [
  '{who} lent the {hated} a season of water in a drought year, and wrote the interest into their grandchildren',
  '{who} forgave a rebel city its tithe, on the condition that it never again dig a well without asking',
  '{who} paid a debt to the deep with a bell that still rings under the {domain} strata on certain nights',
  '{who} spared an Eater sleeper from the breakers, and the sleeper promised to wake when called',
  '{who} gave the {cult} a cistern of their own, and kept the only key to its sluice',
  '{who} bought a peace from the {hated} with salt, and the {hated} are still waiting for the last cartload',
  '{who} took an oath on the water of a well that has since gone dry, and no one has dared to say it ended',
  '{who} granted a caravan line the right of way forever, and charged it by the footstep',
  '{who} let a chrome surveyor measure the basin, and never asked what the measurements were for',
  '{who} pawned the crown for a year to a creditor no one saw arrive, and redeemed it in eleven months',
  '{who} promised the drowned of a flooded town that the water would be returned, and set no date',
  '{who} signed a marriage contract between two rivers, and the dowry is still being paid in silt',
];

// The lease: the Fourth's own line, and three cross-references kept by the others.
const LEASE_LINE = '{who} put their seal to a water-lease on the whole basin, and the chroniclers struck out the name of the other party';
const FRAGMENT_LINES: readonly [string, string, string] = [
  '{who} paid a water-rent each spring to one the scribes would only call the {title}',
  '{who} kept a lease-stone whose second signature was broken off after "{head}"',
  '{who} cursed a name in their last fever that ended "{tail}", and the cistern answered',
];

const TITLES: readonly string[] = [
  'Undersigned of the Ninth Intake',
  'Clerk of the Lower Sluices',
  'Auditor Beneath the Basin',
  'Keeper of the Standing Ledger',
  'Warden of the Deep Meter',
  'Assessor of the Drowned Account',
];
const HEADS: readonly string[] = ['Vael', 'Oro', 'Thess', 'Qum', 'Ilun', 'Sarn', 'Mer', 'Ushk'];
const TAILS: readonly string[] = ['ithar', 'ennoch', 'aquel', 'orrim', 'uzzai', 'emeth'];

function draw<T>(rng: { rngState: number }, list: readonly T[]): T {
  return list[Math.floor(nextHistRand(rng) * list.length)];
}

function fill(line: string, s: HistorySultanLike, sultans: readonly HistorySultanLike[], extra: Record<string, string> = {}): string {
  const named = sultans.map((x) => ({ index: x.index, name: x.name }));
  const vars: Record<string, string> = {
    who: `${s.name} ${s.epithet}`,
    cult: getFactionDisplayName(s.faction, named),
    hated: s.hatedFaction ? getFactionDisplayName(s.hatedFaction as FactionId, named) : 'Eaters',
    domain: s.domains?.[0] ?? 'salt',
    ...extra,
  };
  return `${line.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `{${k}}`)}.`;
}

/**
 * Draws the lease and every Sultan's later deeds from `rng` (seed it with hashSeed(`${seed}:deeds`)).
 * No favour line repeats within a run. The Fourth Sultan (index 3) signs the lease; the three with tombs
 * each keep one fragment of who it was signed with.
 */
export function drawLaterDeeds<S extends HistorySultanLike>(
  sultans: readonly S[],
  rng: { rngState: number }
): { deeds: Map<number, SultanDeed[]>; lease: LeaseRecord } {
  const head = draw(rng, HEADS);
  const tail = draw(rng, TAILS);
  const title = draw(rng, TITLES);
  const signer = sultans.find((s) => s.index === 3) ?? sultans[sultans.length - 1];
  const holders = sultans.filter((s) => s.index !== signer.index).map((s) => s.index);
  // Who holds which fragment is shuffled, so the title is not always under the first Sultan.
  for (let i = holders.length - 1; i > 0; i--) {
    const j = Math.floor(nextHistRand(rng) * (i + 1));
    [holders[i], holders[j]] = [holders[j], holders[i]];
  }
  const fragmentHolders: [number, number, number] = [holders[0] ?? signer.index, holders[1] ?? signer.index, holders[2] ?? signer.index];
  const lease: LeaseRecord = {
    version: DEEDS_VERSION,
    signerIdx: signer.index,
    name: `${head}${tail}`,
    title,
    head,
    tail,
    fragmentHolders,
  };

  const pool = FAVOUR_LINES.map((_, i) => i);
  const deeds = new Map<number, SultanDeed[]>();
  for (const s of sultans) {
    const list: SultanDeed[] = [];
    for (let n = 0; n < LATER_DEEDS_EACH && pool.length > 0; n++) {
      const at = Math.floor(nextHistRand(rng) * pool.length);
      const line = FAVOUR_LINES[pool.splice(at, 1)[0]];
      list.push({ key: `deed-${s.index}-${list.length}`, kind: 'favour', text: fill(line, s, sultans) });
    }
    if (s.index === signer.index) {
      list.push({ key: `deed-${s.index}-${list.length}`, kind: 'lease', text: fill(LEASE_LINE, s, sultans) });
    }
    const frag = fragmentHolders.indexOf(s.index);
    if (frag >= 0 && s.index !== signer.index) {
      list.push({
        key: `deed-${s.index}-${list.length}`,
        kind: 'lease',
        leaseFragment: frag as 0 | 1 | 2,
        text: fill(FRAGMENT_LINES[frag], s, sultans, { title, head, tail }),
      });
    }
    deeds.set(s.index, list);
  }
  return { deeds, lease };
}

/** Every later deed of a Sultan, in telling order. Empty on a record that predates them. */
export function getLaterDeeds(s: { laterDeeds?: SultanDeed[] }): SultanDeed[] {
  return s.laterDeeds ?? [];
}

/** The Counter-Signatory as Act III will name it once resolved: title and name. */
export function getCounterSignatory(lease: LeaseRecord): string {
  return `${lease.name}, ${lease.title}`;
}

/** Which of the three lease fragments the given lore keys already cover. */
export function getKnownLeaseFragments(
  sultans: ReadonlyArray<{ laterDeeds?: SultanDeed[] }>,
  known: readonly string[]
): Array<0 | 1 | 2> {
  const out = new Set<0 | 1 | 2>();
  for (const s of sultans)
    for (const d of getLaterDeeds(s)) if (d.leaseFragment !== undefined && known.includes(d.key)) out.add(d.leaseFragment);
  return [...out].sort();
}
