/**
 * Pass A: single shared pixel-calligraphy item sprite registry for both canvas ground items and React UI.
 * Pure, LF, zero runtime engine imports, zero RNG.
 *
 * Palette tokens:
 *   '.' transparent
 *   '0' dark cavity (#0b1418)
 *   '2' item's own main colour (or #e879f9 when unidentified)
 *   '3' bright highlight (#f8fafc)
 *   '4' warm brass/accent (#fde047)
 */
import { inferWeaponClass } from './tobCombat';

export type ItemSpriteKey =
  | 'weapon'
  | 'axe'
  | 'dagger'
  | 'cudgel'
  | 'pickaxe'
  | 'ranged'
  | 'armor'
  | 'helmet'
  | 'mask'
  | 'cloak'
  | 'gloves'
  | 'boots'
  | 'floating'
  | 'consumable'
  | 'tonic'
  | 'book'
  | 'datadisk'
  | 'gadget'
  | 'spray'
  | 'waterskin'
  | 'grenade'
  | 'relic'
  | 'gem'
  | 'credit_wedge'
  | 'writ'
  | 'scrap'
  | 'unidentified'
  | 'ammo'
  | 'ingredient'
  | 'recoiler'
  | 'implant'
  | 'limb'
  | 'corpse';

export const ALL_ITEM_SPRITE_KEYS: readonly ItemSpriteKey[] = [
  'weapon',
  'axe',
  'dagger',
  'cudgel',
  'pickaxe',
  'ranged',
  'armor',
  'helmet',
  'mask',
  'cloak',
  'gloves',
  'boots',
  'floating',
  'consumable',
  'tonic',
  'book',
  'datadisk',
  'gadget',
  'spray',
  'waterskin',
  'grenade',
  'relic',
  'gem',
  'credit_wedge',
  'writ',
  'scrap',
  'unidentified',
  'ammo',
  'ingredient',
  'recoiler',
  'implant',
  'limb',
  'corpse',
];

export const ITEM_SPRITE_HALO = '#05080c';

export const ITEM_SPRITE_GRIDS: Record<ItemSpriteKey, readonly string[]> = {
  weapon: [
    '...........33.',
    '..........323.',
    '.........32.3.',
    '........32.2..',
    '.......32.2...',
    '......32.2....',
    '..4..32.2.....',
    '...432.2......',
    '....422.......',
    '...2.44.......',
    '..22..4.......',
    '.43...........',
  ],
  axe: [
    '......3333....',
    '.....322223...',
    '....322.2233..',
    '....3222423...',
    '.....32.42....',
    '......244.....',
    '.....24.......',
    '....24........',
    '...24.........',
    '..24..........',
    '.43...........',
    '..............',
  ],
  dagger: [
    '..............',
    '.........33...',
    '........323...',
    '.......32.3...',
    '......32.2....',
    '.....32.2.....',
    '...4.322......',
    '....422.......',
    '...244........',
    '..22.4........',
    '.43...........',
    '..............',
  ],
  cudgel: [
    '........333...',
    '.......32223..',
    '......324223..',
    '......322243..',
    '......32223...',
    '.....42233....',
    '....242.......',
    '...24.........',
    '..24..........',
    '.42...........',
    '.4............',
    '..............',
  ],
  pickaxe: [
    '...33333333...',
    '..3222442223..',
    '.32...44...23.',
    '3....244.....3',
    '.....24.......',
    '....24........',
    '...24.........',
    '..24..........',
    '.24...........',
    '.4............',
    '..............',
    '..............',
  ],
  ranged: [
    '..............',
    '.........4....',
    '...3333333333.',
    '..22220022243.',
    '.222.22222....',
    '.22....2.2....',
    '.22....22.....',
    '.2............',
  ],
  armor: [
    '..322....223..',
    '.32222..22223.',
    '.22.233332.22.',
    '..2.22..22.2..',
    '...22.44.22...',
    '...22.00.22...',
    '...22222222...',
    '...22.22.22...',
    '...322..223...',
    '....222222....',
  ],
  helmet: [
    '....333333....',
    '..3322222233..',
    '.322224422223.',
    '.222222222222.',
    '.22.004400.22.',
    '.22.00..00.22.',
    '.222..44..222.',
    '..322....223..',
    '...33....33...',
    '..............',
  ],
  mask: [
    '..............',
    '..3333333333..',
    '.322222222223.',
    '.22.002200.22.',
    '.22.004400.22.',
    '.22222..22222.',
    '..2240000422..',
    '...32222223...',
    '....333333....',
    '..............',
  ],
  cloak: [
    '....433334....',
    '...32244223...',
    '..3222222223..',
    '..2222222222..',
    '.322.2222.223.',
    '.22..2222..22.',
    '.22..2222..22.',
    '222.222222.222',
    '22..22..22..22',
    '3...33..33...3',
  ],
  gloves: [
    '.33.33..33.33.',
    '.22.22..22.22.',
    '.22322..22322.',
    '.22222..22222.',
    '.22222..22222.',
    '..2422..2242..',
    '..3222..2223..',
    '..3443..3443..',
    '..............',
    '..............',
  ],
  boots: [
    '.3333....3333.',
    '.2222....2222.',
    '.2422....2242.',
    '.2222....2222.',
    '.2222....2222.',
    '.22223..32222.',
    '322222..222223',
    '322222..222223',
    '.44444..44444.',
    '..............',
  ],
  floating: [
    '......44......',
    '.....4334.....',
    '..3..3223..3..',
    '.3.3.2002.3.3.',
    '....324423....',
    '....324423....',
    '.3.3.2002.3.3.',
    '..3..3223..3..',
    '.....4334.....',
    '......44......',
  ],
  consumable: [
    '....4444....',
    '.....33.....',
    '.....22.....',
    '....3..2....',
    '...3.00.2...',
    '...322222...',
    '..32322222..',
    '..32222222..',
    '..22222222..',
    '...222222...',
    '....3333....',
  ],
  tonic: [
    '.....4444.....',
    '......33......',
    '....332233....',
    '....324423....',
    '....320023....',
    '....322223....',
    '....322223....',
    '.....3223.....',
    '......33......',
    '......44......',
    '......4.......',
    '..............',
  ],
  book: [
    '..333333333...',
    '.32222222223..',
    '.32444444423..',
    '.32222222223..',
    '.32244442223..',
    '.32222222223..',
    '.32222222223..',
    '.32222222223..',
    '.33333333333..',
    '..444444444...',
  ],
  datadisk: [
    '..333333333...',
    '.32222222223..',
    '.32000044223..',
    '.32000044223..',
    '.32222222223..',
    '.32244444223..',
    '.32222222223..',
    '.32233332223..',
    '..333333333...',
    '..............',
  ],
  gadget: [
    '....4...4.....',
    '...33333333...',
    '..3222222223..',
    '..3240000423..',
    '..3204444023..',
    '..3240000423..',
    '..3222222223..',
    '...33333333...',
    '....4...4.....',
    '..............',
  ],
  spray: [
    '.....3333.....',
    '....344443....',
    '......33......',
    '...33333333...',
    '..3222222223..',
    '..3224444223..',
    '..3224004223..',
    '..3224444223..',
    '..3222222223..',
    '..3222222223..',
    '...33333333...',
    '..............',
  ],
  waterskin: [
    '....33333.....',
    '...3.....3.44.',
    '..3.....224...',
    '..3...2222....',
    '..3..23..22...',
    '..3.23.22.22..',
    '...22..22..2..',
    '...222....22..',
    '....2222222...',
    '.....22222....',
  ],
  grenade: [
    '....33334...',
    '...3..3.44..',
    '...3.222....',
    '...322222...',
    '...023.22...',
    '....24442...',
    '....22022...',
    '....22222...',
    '....24442...',
    '.....222....',
  ],
  relic: [
    '......44......',
    '.....4..4.....',
    '....333333....',
    '..332....233..',
    '.432..44..234.',
    '.42..4334..24.',
    '.432..44..234.',
    '..332....233..',
    '....333333....',
    '.....2..2.....',
    '....444444....',
  ],
  gem: [
    '..............',
    '....333333....',
    '...32233223...',
    '..3232222323..',
    '.322224422223.',
    '..3222222223..',
    '...32222223...',
    '....322223....',
    '.....3223.....',
    '......33......',
  ],
  credit_wedge: [
    '..............',
    '......33......',
    '.....3223.....',
    '....324423....',
    '...32200223...',
    '..3224444223..',
    '.322222222223.',
    '.333333333333.',
    '..............',
    '..............',
  ],
  writ: [
    '...33333333...',
    '..3222222223..',
    '..3200000023..',
    '..3222222223..',
    '..3200000023..',
    '..3222222223..',
    '..3222224423..',
    '..3222244443..',
    '...33333443...',
    '..............',
  ],
  scrap: [
    '..............',
    '...333...44...',
    '..32223.4224..',
    '..22022..44...',
    '..32223...33..',
    '...333...3223.',
    '....44...2002.',
    '...4224..3223.',
    '....44....33..',
    '..............',
  ],
  unidentified: [
    '..4.........',
    '...333333...',
    '..322..223..',
    '..22....23..',
    '.......23...',
    '......23....',
    '.....23.....',
    '.....22.....',
    '............',
    '.....44.....',
    '.....44.....',
  ],
  ammo: [
    '..3...3...3.',
    '.33..33..33.',
    '.44..44..44.',
    '.23..23..23.',
    '.22..22..22.',
    '.22..22..22.',
    '.22..22..22.',
    '.44..44..44.',
    '............',
  ],
  ingredient: [
    '.........33...',
    '...33...3223..',
    '..3223..223...',
    '...222.22.....',
    '.....222..33..',
    '.....22..3223.',
    '....4444.22...',
    '....22222.....',
    '...2.22.......',
    '..2..2........',
  ],
  recoiler: [
    '........4...',
    '.......3....',
    '.......3....',
    '..33333333..',
    '.3220000223.',
    '.32.4..4.23.',
    '.3220000223.',
    '.3224224223.',
    '.3222222223.',
    '..33333333..',
  ],
  implant: [
    '...4......4...',
    '....333333....',
    '.4.322..223.4.',
    '..32.4334.23..',
    '..32.3443.23..',
    '..32.4334.23..',
    '.4.322..223.4.',
    '....333333....',
    '...4......4...',
  ],
  limb: [
    '..33..........',
    '.3233.........',
    '..3222........',
    '....2.22......',
    '.....2.22.....',
    '......2.22....',
    '.......2223...',
    '........3323..',
    '.........33...',
  ],
  corpse: [
    '..............',
    '....333333....',
    '...32222223...',
    '...22002002...',
    '...22222222...',
    '..3224444223..',
    '.322222222223.',
    '.322.2222.223.',
    '..33..33..33..',
    '..............',
  ],
};

export interface ItemSpriteInput {
  kind: string;
  name?: string;
  color: string;
  slot?: string;
  weaponClass?: 'long_blade' | 'axe' | 'short_blade' | 'cudgel';
  unidentified?: boolean;
  recoilerKind?: string;
  reprogrammable?: boolean;
  cyberneticId?: string;
  ingredientKind?: string;
  exoticIngredient?: string;
  grenadeKind?: string;
  isRanged?: boolean;
  isPickaxe?: boolean;
  isBook?: boolean;
  recipeLeaf?: string;
  dataDiskRecipeId?: string;
  gadgetKind?: string;
  isSprayABrain?: boolean;
  tonicKind?: string;
  isTradeGood?: boolean;
  isCreditWedge?: boolean;
  isRepWrit?: boolean;
  salvageOddment?: boolean;
  corpse?: unknown;
  questId?: string;
}

/**
 * Exhaustive priority lookup from item metadata to sprite key.
 * Returns null only for genuinely unknown item kinds (no silent default to 'relic').
 */
export function resolveItemSpriteKey(item: ItemSpriteInput): ItemSpriteKey | null {
  if (item.unidentified) return 'unidentified';
  if (item.corpse) return 'corpse';
  if (item.recoilerKind || item.reprogrammable) return 'recoiler';
  if (item.cyberneticId) return 'implant';
  if (item.isSprayABrain) return 'spray';
  if (item.dataDiskRecipeId) return 'datadisk';
  if (item.isBook || item.recipeLeaf) return 'book';
  if (item.isRepWrit) return 'writ';
  if (item.isCreditWedge) return 'credit_wedge';
  if (item.gadgetKind) return 'gadget';
  if (item.grenadeKind) return 'grenade';
  if (item.ingredientKind || item.exoticIngredient) return 'ingredient';
  if (item.tonicKind) return 'tonic';
  if (item.salvageOddment) return 'scrap';
  if (item.isPickaxe) return 'pickaxe';
  if (item.isRanged || item.slot === 'missile') return 'ranged';
  if (item.kind === 'weapon') {
    const cls = inferWeaponClass(item);
    if (cls === 'axe') return 'axe';
    if (cls === 'short_blade') return 'dagger';
    if (cls === 'cudgel') return 'cudgel';
    return 'weapon';
  }
  if (item.kind === 'armor') {
    if (item.slot === 'head') return 'helmet';
    if (item.slot === 'face') return 'mask';
    if (item.slot === 'back') return 'cloak';
    if (item.slot === 'hand' || item.slot === 'arm') return 'gloves';
    if (item.slot === 'feet') return 'boots';
    if (item.slot === 'floating') return 'floating';
    return 'armor';
  }
  if (item.kind === 'waterskin') return 'waterskin';
  if (item.kind === 'ammo') return 'ammo';
  if (item.kind === 'limb') return 'limb';
  if (item.kind === 'consumable') return 'consumable';
  if (item.kind === 'relic') return item.isTradeGood ? 'gem' : 'relic';
  return null;
}

export interface ItemSpriteRect {
  x: number;
  y: number;
  fill: string;
}

/** Build crisp 1px-padded SVG pixel rects with optional 4-neighbor dark contrast halo. */
export function buildItemSpriteRects(
  item: ItemSpriteInput,
  withHalo = true
): { w: number; h: number; rects: ItemSpriteRect[]; key: ItemSpriteKey } | null {
  const key = resolveItemSpriteKey(item);
  if (!key) return null;
  const rows = ITEM_SPRITE_GRIDS[key];
  const gh = rows.length;
  const gw = rows[0]?.length ?? 0;
  if (gh === 0 || gw === 0) return null;

  const mainColor = item.unidentified ? '#e879f9' : item.color;
  const palette: Record<string, string> = {
    '0': '#0b1418',
    '2': mainColor,
    '3': '#f8fafc',
    '4': '#fde047',
  };

  const pad = withHalo ? 1 : 0;
  const rects: ItemSpriteRect[] = [];
  const isOpaque = (r: number, col: number) =>
    r >= 0 && r < gh && col >= 0 && col < gw && rows[r][col] !== '.';

  if (withHalo) {
    for (let r = -1; r <= gh; r++) {
      for (let col = -1; col <= gw; col++) {
        if (isOpaque(r, col)) continue;
        if (
          isOpaque(r - 1, col) ||
          isOpaque(r + 1, col) ||
          isOpaque(r, col - 1) ||
          isOpaque(r, col + 1)
        ) {
          rects.push({ x: col + pad, y: r + pad, fill: ITEM_SPRITE_HALO });
        }
      }
    }
  }

  for (let r = 0; r < gh; r++) {
    const line = rows[r];
    for (let col = 0; col < gw; col++) {
      const ch = line[col];
      if (ch === '.') continue;
      const fill = palette[ch] ?? mainColor;
      rects.push({ x: col + pad, y: r + pad, fill });
    }
  }

  return { w: gw + pad * 2, h: gh + pad * 2, rects, key };
}
