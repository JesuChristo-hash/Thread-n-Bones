export type CookingTriggerId = 'on_drink' | 'on_fire_damage' | 'on_kill';
export type CookingEffectId = 'frost_pulse' | 'phase_shift' | 'blood_mend' | 'quickness_burst';

export interface CustomMealBuff {
  name: string;
  trigger: CookingTriggerId;
  effect: CookingEffectId;
  turnsLeft: number;
  summary: string;
}

export const COOKING_INGREDIENT_OPTIONS = [
  { id: 'water', label: 'Fresh Water (1 dram)' },
  { id: 'brine_salt', label: 'Cured Brine Salt' },
  { id: 'glowcap', label: 'Glow-Cap Fungus' },
  { id: 'jerky', label: 'Sun-Dried Jerky' },
] as const;

export type CookingIngredientChoice = (typeof COOKING_INGREDIENT_OPTIONS)[number]['id'];

const TRIGGER_LABELS: Record<CookingTriggerId, string> = {
  on_drink: 'Whenever you drink fresh water',
  on_fire_damage: 'Whenever you take fire or lava damage',
  on_kill: 'Whenever you slay a hostile',
};

const EFFECT_LABELS: Record<CookingEffectId, string> = {
  frost_pulse: 'discharge a freezing pulse around you',
  phase_shift: 'phase out of reality for 3 turns',
  blood_mend: 'restore 15% Max HP',
  quickness_burst: 'surge into a 4-turn Sprint',
};

export function compileCombinatorialMeal(
  ingA: CookingIngredientChoice,
  ingB: CookingIngredientChoice
): CustomMealBuff {
  const trigger: CookingTriggerId =
    ingA === 'glowcap' ? 'on_fire_damage' : ingA === 'jerky' ? 'on_kill' : 'on_drink';

  const effect: CookingEffectId =
    ingB === 'brine_salt'
      ? 'frost_pulse'
      : ingB === 'glowcap'
        ? 'phase_shift'
        : ingB === 'jerky'
          ? 'blood_mend'
          : 'quickness_burst';

  const nameMap: Record<string, string> = {
    'on_drink:frost_pulse': 'Rime-Salted Consomme',
    'on_drink:phase_shift': 'Gossamer Brine Reduction',
    'on_drink:blood_mend': 'Crimson Pilgrim Broth',
    'on_drink:quickness_burst': 'Quicksilver Tea',
    'on_fire_damage:frost_pulse': 'Thermal-Shock Skewer',
    'on_fire_damage:phase_shift': 'Ash-Phase Fritter',
    'on_fire_damage:blood_mend': 'Cinder-Marrow Stew',
    'on_fire_damage:quickness_burst': 'Phosphor Ember Soup',
    'on_kill:frost_pulse': 'Reaper Frost Jerky',
    'on_kill:phase_shift': 'Spectral Butcher Cut',
    'on_kill:blood_mend': 'Sanguine Salt Roast',
    'on_kill:quickness_burst': 'Adrenal Biltong',
  };

  const name = nameMap[`${trigger}:${effect}`] || 'Alchemical Pilgrim Stew';
  return {
    name,
    trigger,
    effect,
    turnsLeft: 140,
    summary: `${TRIGGER_LABELS[trigger]}, ${EFFECT_LABELS[effect]}. (140t)`,
  };
}
