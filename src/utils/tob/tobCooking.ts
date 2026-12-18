export type CookingTriggerId = 'on_drink' | 'on_fire_damage' | 'on_kill' | 'on_low_hp';
export type CookingEffectId = 'frost_pulse' | 'phase_shift' | 'blood_mend' | 'quickness_burst' | 'cleanse';

export interface CustomMealBuff {
  name: string;
  trigger: CookingTriggerId;
  effect: CookingEffectId;
  turnsLeft: number;
  summary: string;
  /** Turn on which the meal last fired; it fires at most once per turn. */
  lastProcTurn?: number;
  /** on_low_hp only: false after firing until health recovers above half. */
  lowHpArmed?: boolean;
}

export const COOKING_INGREDIENT_OPTIONS = [
  { id: 'water', label: 'Fresh Water (1 dram)' },
  { id: 'brine_salt', label: 'Cured Brine Salt' },
  { id: 'glowcap', label: 'Glow-Cap Fungus' },
  { id: 'jerky', label: 'Sun-Dried Jerky' },
  { id: 'witchwood', label: 'Witchwood Bark' },
] as const;

export type CookingIngredientChoice = (typeof COOKING_INGREDIENT_OPTIONS)[number]['id'];

const TRIGGER_LABELS: Record<CookingTriggerId, string> = {
  on_drink: 'Whenever you drink fresh water',
  on_fire_damage: 'Whenever you take fire or lava damage',
  on_kill: 'Whenever you slay a hostile',
  on_low_hp: 'Whenever a wound drops you below a third of your health',
};

const EFFECT_LABELS: Record<CookingEffectId, string> = {
  frost_pulse: 'discharge a freezing pulse around you',
  phase_shift: 'phase out of reality for 3 turns',
  blood_mend: 'restore 15% Max HP',
  quickness_burst: 'surge into a 4-turn Sprint',
  cleanse: 'purge burning, poison, and bleeding',
};

export function compileCombinatorialMeal(
  ingA: CookingIngredientChoice,
  ingB: CookingIngredientChoice
): CustomMealBuff {
  const trigger: CookingTriggerId =
    ingA === 'glowcap'
      ? 'on_fire_damage'
      : ingA === 'jerky'
        ? 'on_kill'
        : ingA === 'witchwood'
          ? 'on_low_hp'
          : 'on_drink';

  const effect: CookingEffectId =
    ingB === 'brine_salt'
      ? 'frost_pulse'
      : ingB === 'glowcap'
        ? 'phase_shift'
        : ingB === 'jerky'
          ? 'blood_mend'
          : ingB === 'witchwood'
            ? 'cleanse'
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
    'on_drink:cleanse': 'Bitterbark Tisane',
    'on_fire_damage:cleanse': 'Smoke-Cured Poultice',
    'on_kill:cleanse': 'Hunter\'s Purging Broth',
    'on_low_hp:frost_pulse': 'Last-Breath Sorbet',
    'on_low_hp:phase_shift': 'Vanishing Bark Wafer',
    'on_low_hp:blood_mend': 'Second-Wind Pottage',
    'on_low_hp:quickness_burst': 'Fleeing Pilgrim Hash',
    'on_low_hp:cleanse': 'Witchwood Remedy',
  };

  const name = nameMap[`${trigger}:${effect}`] || 'Alchemical Pilgrim Stew';
  return {
    name,
    trigger,
    effect,
    turnsLeft: 140,
    lowHpArmed: true,
    summary: `${TRIGGER_LABELS[trigger]}, ${EFFECT_LABELS[effect]}. (140t)`,
  };
}
