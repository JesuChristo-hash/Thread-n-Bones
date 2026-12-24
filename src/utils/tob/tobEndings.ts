// Act II's three endings and what each leaves behind in the world. Pure: no engine import, no sim RNG.
// Variety comes only from tile hashes, so a zone generated after an ending keeps the seed's layout and
// its random draws; the ending only reshapes what was rolled.
import type { PylonEnding } from './tobQuests';
import { hashTile, hashUnit } from './tobOverworldArt';

/** How the pilgrim came by the Fourth Name, for the ending card and the epitaph. */
export type FourthNamePath = 'water' | 'slate' | 'bought' | 'stolen' | 'pulled';

export const FOURTH_NAME_PATH_LABELS: Record<FourthNamePath, string> = {
  water: 'pieced together by two who shared their water',
  slate: 'read from the Fourth-Reign Slate in a Sultan’s presence',
  bought: 'bought in a whisper, at the Zealots’ cost',
  stolen: 'lifted off a water-sib on a strip of liturgy',
  pulled: 'drawn out of a stranger’s mind',
};

/** What each ending changes, in the words the ending card shows. Only what the rules really do. */
export const ENDING_CONSEQUENCES: Record<PylonEnding, readonly string[]> = {
  weir: [
    'Wild pools on the surface run fresh in every place you have not yet walked.',
    'The Zealots of the Spire forgive what they held against you (their standing rises to at least neutral).',
  ],
  flood: [
    'The deep tide breaches the surface: new ground you walk holds fresh brackish basins.',
    'The surface grows wilder: a third more creatures roam each new place.',
    'You drink brackish water as cleanly as fresh: the flood has salted your blood.',
    'Word travels: within the hour the Kiln Zealots call you anathema, and the towns go cold on you.',
  ],
  ascend: ['You leave Tob behind. The run ends here, and your epitaph is written.'],
  breach: [
    'The surface water is as you found it: nothing was turned, for good or ill.',
    'The Sump’s alarm is ringing, and the Deep Sump is charted on your map.',
  ],
};

/** Surface creatures after the Flood, as a factor of the usual count. */
export const FLOOD_SPAWN_FACTOR = 1.35;

/** Share of surface floor that seeds a flood basin, and the chance it spreads to each neighbour. */
const FLOOD_SEED_CHANCE = 0.03;
const FLOOD_SPREAD_CHANCE = 0.55;

/** A per-zone hash seed for the flood's basins, from the world seed and the zone's overworld tile. */
export function floodZoneSeed(worldSeed: string, owX: number, owY: number): number {
  let h = 2166136261;
  for (let i = 0; i < worldSeed.length; i++) h = Math.imul(h ^ worldSeed.charCodeAt(i), 16777619);
  return hashTile(owX, owY, h | 0);
}

/**
 * Tiles of a new surface zone the Flood turns into shallow brackish basins: seeds picked by hash, each
 * spreading to its four neighbours by hash. `open(i)` says whether a tile may hold a basin (dry, plain
 * floor away from stairs and the arrival). Returns tile indices with each basin's drams.
 */
export function getFloodBasins(
  mapW: number,
  mapH: number,
  zoneSeed: number,
  open: (i: number) => boolean
): Array<{ i: number; drams: number }> {
  const out = new Map<number, number>();
  for (let y = 1; y < mapH - 1; y++)
    for (let x = 1; x < mapW - 1; x++) {
      const i = y * mapW + x;
      if (!open(i) || hashUnit(x, y, zoneSeed) >= FLOOD_SEED_CHANCE) continue;
      out.set(i, 6 + (hashTile(x, y, zoneSeed ^ 0x5bd1) % 8));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const j = (y + dy) * mapW + (x + dx);
        if (open(j) && hashUnit(x + dx, y + dy, zoneSeed ^ 0x2c1b) < FLOOD_SPREAD_CHANCE) {
          out.set(j, 3 + (hashTile(x + dx, y + dy, zoneSeed ^ 0x9e37) % 6));
        }
      }
    }
  return [...out].map(([i, drams]) => ({ i, drams }));
}

export interface EpitaphInput {
  name: string;
  level: number;
  turn: number;
  mutations: string[];
  cybernetics: string[];
  chartedSultans: string[];
  namesSpoken: number;
  fourthNamePath?: FourthNamePath | null;
  cherubBroken: boolean;
}

/** The Ascension's epitaph, built from what the pilgrim carried out of Tob. Deterministic. */
export function buildAscensionEpitaph(e: EpitaphInput): string {
  const lines: string[] = [];
  lines.push(`Here rose ${e.name}, pilgrim of the ${ordinal(e.level)} rank, on the ${ordinal(Math.max(1, Math.ceil(e.turn / 1200)))} day of the pilgrimage.`);
  if (e.mutations.length > 0 && e.cybernetics.length > 0) {
    lines.push(`They went up as Tob had made them, flesh and chrome both: ${listOf(e.mutations)}, and ${listOf(e.cybernetics)} set in them by tinkers.`);
  } else if (e.mutations.length > 0) {
    lines.push(`They went up in the flesh Tob gave them: ${listOf(e.mutations)}.`);
  } else if (e.cybernetics.length > 0) {
    lines.push(`They went up in chrome of their own choosing: ${listOf(e.cybernetics)}.`);
  } else {
    lines.push('They went up unaltered, which few in Tob can say.');
  }
  if (e.chartedSultans.length > 0) {
    lines.push(`They had walked where ${listOf(e.chartedSultans)} once ruled, and carried the memory past the firmament.`);
  } else {
    lines.push('They had charted none of the old Sultans’ ground, and the Sultans will not remember them.');
  }
  lines.push(
    e.cherubBroken
      ? `They broke the Chrome Cherub${e.namesSpoken > 0 ? ` with ${e.namesSpoken} true name${e.namesSpoken === 1 ? '' : 's'} on their tongue` : ''}.`
      : 'The Chrome Cherub still keeps its Sanctum.'
  );
  if (e.fourthNamePath) lines.push(`The Fourth Name was ${FOURTH_NAME_PATH_LABELS[e.fourthNamePath]}.`);
  lines.push('The cisterns below sour on without them.');
  return lines.join(' ');
}

function listOf(xs: string[]): string {
  const u = [...new Set(xs)];
  if (u.length <= 1) return u.join('');
  if (u.length > 4) return `${u.slice(0, 3).join(', ')} and ${u.length - 3} more`;
  return `${u.slice(0, -1).join(', ')} and ${u[u.length - 1]}`;
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${s}`;
}
