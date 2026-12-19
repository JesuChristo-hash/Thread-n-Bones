export interface Phase8EndgameTemplate {
  name: string;
  kind: 'consumable';
  glyph: string;
  color: string;
  grenadeKind?: 'emp';
  isEatersNectar?: boolean;
  isBrainBrine?: boolean;
  valueDrams: number;
  minDepth: number;
  description: string;
}

export const PHASE8_ENDGAME_ITEMS: Phase8EndgameTemplate[] = [
  {
    name: 'EMP Grenade Mk III',
    kind: 'consumable',
    glyph: '*',
    color: '#38bdf8',
    grenadeKind: 'emp',
    valueDrams: 95,
    minDepth: 3,
    description:
      'High-yield electromagnetic pulse (3x3) that shatters forcefields, disables Chrome Pyramid shields, and stuns robots & turrets for 4 turns.',
  },
  {
    name: "Eater's Nectar Injector",
    kind: 'consumable',
    glyph: '!',
    color: '#fde047',
    isEatersNectar: true,
    valueDrams: 320,
    minDepth: 5,
    description:
      'Distilled golden ichor of the Eaters. Permanently grants +1 to all six attributes, +12 Max HP, and restores you to full health.',
  },
  {
    name: 'Brain Brine Phial',
    kind: 'consumable',
    glyph: '!',
    color: '#c084fc',
    isBrainBrine: true,
    valueDrams: 260,
    minDepth: 4,
    description:
      'Sparkling violet neural distillate. Permanently grants +2 INT, +1 EGO, and a random mental mutation—with a WIL-resisted risk of psychic backlash (-2 WIL, 14 dmg).',
  },
];

export function isChromePyramid(actor: { name: string }): boolean {
  return actor.name.includes('Chrome Pyramid');
}

export function canPierceForceBubble(
  attacker: { phaseTurns?: number },
  weaponName: string
): boolean {
  return weaponName.toLowerCase().includes('phase cannon') || (attacker.phaseTurns ?? 0) > 0;
}
