/**
 * Quirk batch 5: where two verbs meet. Acid against sealed metal and owned stores, water against fire
 * (steam) and against manners (a dram calms a beast, a splash insults a person), a standing fence in every
 * town for goods that are not yours, and a dominated host that is judged as itself. Pure: no engine import,
 * no RNG. The fence is a hash of the seed and the town, so asking who it is costs nothing and changes nothing.
 */

/** Turns a cloud of steam hangs over a tile once water meets fire or lava. It blocks sight, not steps or shots. */
export const STEAM_TURNS = 4;

/** Acid poured on a wall or vault door, per pour's worth. A vault door has 28 HP, a chrome bulkhead 48, stone 24. */
export const ACID_WALL_DAMAGE: Readonly<Record<'stone' | 'salt' | 'chrome' | 'vault', number>> = {
  stone: 18,
  salt: 24,
  chrome: 10,
  vault: 12,
};

/** Names of things that come through acid whole: glass, stone, crysteel and the like. Metal pits; wood and cloth go. */
const ACIDPROOF = /(glass|crysteel|zetachrome|stone|gem|crystal|prism|ceramic|clay|gold|phial)/i;

/** Whether a container's item survives the acid that ate the container. Quest goods always do. */
export function survivesAcid(item: { name: string; kind?: string; questId?: string }): boolean {
  if (item.questId) return true;
  if (item.kind === 'ammo') return false;
  return ACIDPROOF.test(item.name);
}

/** Factions whose creatures take a dram of fresh water as peace. People take it as an insult when it is thrown. */
export const CALMED_BY_WATER: ReadonlySet<string> = new Set(['beasts', 'insects']);

/** Factions that take water on them as weather, neither gift nor insult. */
export const WATER_INDIFFERENT: ReadonlySet<string> = new Set(['oozes', 'robots', 'undead']);

/** Turns a beast stays calm after drinking what you poured for it: two hours. */
export const WATER_CALM_TURNS = 100;

/** Standing lost with a person's faction when the pilgrim throws water in their face. */
export const WATER_INSULT_REP = 10;

/** A fence pays this share of what a thing is worth, and asks nothing. */
export const FENCE_RATE = 0.5;

export function getFencePrice(valueDrams: number | undefined): number {
  return Math.max(1, Math.floor((valueDrams ?? 0) * FENCE_RATE));
}

/** The standing a host's own kind trade at: they see one of their own, whatever they think of the pilgrim. */
export const KIN_TRADE_REP = 150;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
}

/**
 * The one person in town who buys what should not be sold: of those who could be, the one whose name hashes
 * lowest for this seed and town. If they die, the trade passes to the next.
 */
export function pickTownFence<T extends { name: string }>(candidates: readonly T[], seed: string, town: string): T | null {
  let best: T | null = null;
  let bestHash = Infinity;
  for (const c of candidates) {
    const h = hash(`${seed}|fence|${town}|${c.name}`);
    if (h < bestHash) {
      best = c;
      bestHash = h;
    }
  }
  return best;
}

/** Keepers of a town's water answer to the Guild for every dram; none of them fences. */
export function isFenceNever(name: string): boolean {
  return /Water-Keeper|Cistern|Well-Tender/.test(name);
}

/** Whether a merchant of `faction` knows this item as their own goods and will not buy it back. */
export function isKnownStolen(item: { stolenFrom?: string }, faction: string): boolean {
  const own = faction === 'player' ? 'merchants' : faction;
  return Boolean(item.stolenFrom) && item.stolenFrom === own;
}
