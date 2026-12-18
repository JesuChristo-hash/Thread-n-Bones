export type LiquidKind =
  | 'water'
  | 'blood'
  | 'oil'
  | 'acid'
  | 'cloning_draught'
  | 'neutron_flux'
  | 'lava'
  | 'warm_static';

export type LiquidMixture = Partial<Record<LiquidKind, number>>;

export interface TileLiquid {
  kind: LiquidKind;
  drams: number;
  mixture?: LiquidMixture;
}

export interface LiquidDef {
  id: LiquidKind;
  label: string;
  shortLabel: string;
  color: string;
  exotic: boolean;
  description: string;
}

export const ALL_LIQUID_KINDS: LiquidKind[] = [
  'water',
  'oil',
  'acid',
  'blood',
  'cloning_draught',
  'neutron_flux',
  'lava',
  'warm_static',
];

export const LIQUID_DEFS: Record<LiquidKind, LiquidDef> = {
  water: {
    id: 'water',
    label: 'Fresh Water',
    shortLabel: 'Water',
    color: '#38bdf8',
    exotic: false,
    description: 'Life-giving currency. Extinguishes fire and solidifies lava.',
  },
  oil: {
    id: 'oil',
    label: 'Crude Oil',
    shortLabel: 'Oil',
    color: '#475569',
    exotic: false,
    description: 'Flammable slick. Ignites rapidly into spreading fire.',
  },
  acid: {
    id: 'acid',
    label: 'Corrosive Acid',
    shortLabel: 'Acid',
    color: '#a3e635',
    exotic: false,
    description: 'Eats through flesh and armor on contact.',
  },
  blood: {
    id: 'blood',
    label: 'Blood',
    shortLabel: 'Blood',
    color: '#dc2626',
    exotic: false,
    description: 'Spilled crimson. Inert on its own, slick underfoot.',
  },
  cloning_draught: {
    id: 'cloning_draught',
    label: 'Cloning Draught',
    shortLabel: 'Clone',
    color: '#f472b6',
    exotic: true,
    description: 'Iridescent pink serum. Poured on any creature, spawns a live twin with duplicated stock.',
  },
  neutron_flux: {
    id: 'neutron_flux',
    label: 'Neutron Flux',
    shortLabel: 'Flux',
    color: '#e879f9',
    exotic: true,
    description: 'Dense degenerate matter. +1 permanent AV on self (15% collapse), or detonates on impact.',
  },
  lava: {
    id: 'lava',
    label: 'Molten Lava',
    shortLabel: 'Lava',
    color: '#f97316',
    exotic: true,
    description: 'Incandescent magma. Burns everything; cools into walkable shale when doused.',
  },
  warm_static: {
    id: 'warm_static',
    label: 'Warm Static',
    shortLabel: 'Static',
    color: '#2dd4bf',
    exotic: true,
    description: 'Entropic liquid glitch. Scrambles tiles, transmutes items, and mutates creatures.',
  },
};

export function normalizeMixture(liquid: TileLiquid | null | undefined): LiquidMixture {
  if (!liquid) return {};
  if (liquid.mixture && Object.keys(liquid.mixture).length > 0) {
    const clean: LiquidMixture = {};
    for (const [k, v] of Object.entries(liquid.mixture)) {
      if (typeof v === 'number' && v > 0) {
        clean[k as LiquidKind] = Math.round(v * 10) / 10;
      }
    }
    if (Object.keys(clean).length > 0) return clean;
  }
  return { [liquid.kind]: Math.max(1, liquid.drams || 1) };
}

export function getDominantLiquid(mix: LiquidMixture): LiquidKind {
  let best: LiquidKind = 'water';
  let bestScore = -1;
  for (const [k, v] of Object.entries(mix)) {
    if (!v || v <= 0) continue;
    const lk = k as LiquidKind;
    // Exotic liquids assert visual dominance slightly over plain water/blood
    const score = v + (LIQUID_DEFS[lk]?.exotic ? 0.5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = lk;
    }
  }
  return best;
}

export function addLiquidToPool(
  existing: TileLiquid | null | undefined,
  kind: LiquidKind,
  drams: number
): TileLiquid {
  const mix = normalizeMixture(existing);
  mix[kind] = Math.round(((mix[kind] ?? 0) + drams) * 10) / 10;
  let total = 0;
  for (const v of Object.values(mix)) {
    if (typeof v === 'number' && v > 0) total += v;
  }
  return {
    kind: getDominantLiquid(mix),
    drams: Math.round(total * 10) / 10,
    mixture: mix,
  };
}

export function getMixtureSummary(liquid: TileLiquid | null | undefined): string {
  if (!liquid) return '';
  const mix = normalizeMixture(liquid);
  const entries = Object.entries(mix)
    .filter(([, v]) => typeof v === 'number' && v > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  if (entries.length === 0) return '';
  const total = Math.round(entries.reduce((s, [, v]) => s + (v ?? 0), 0) * 10) / 10;
  if (entries.length === 1) {
    const def = LIQUID_DEFS[entries[0][0] as LiquidKind];
    return `${total} drams of ${def?.label.toLowerCase() ?? entries[0][0]}`;
  }
  const primary = LIQUID_DEFS[entries[0][0] as LiquidKind]?.label.toLowerCase() ?? entries[0][0];
  const secondary = LIQUID_DEFS[entries[1][0] as LiquidKind]?.shortLabel.toLowerCase() ?? entries[1][0];
  return `${total} drams of ${secondary}-diluted ${primary}`;
}

export function getLiquidColor(liquid: TileLiquid | null | undefined): string {
  if (!liquid) return '#38bdf8';
  return LIQUID_DEFS[liquid.kind]?.color ?? '#38bdf8';
}

export function isConductiveLiquid(liquid: TileLiquid | null | undefined): boolean {
  if (!liquid || liquid.drams <= 0) return false;
  const mix = normalizeMixture(liquid);
  return (mix.water ?? 0) > 0 || (mix.blood ?? 0) > 0 || (mix.acid ?? 0) > 0;
}
