import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getBackgroundUrl } from '../data/gameData';
import {
  MAIN_DECK_POOL,
  BOSS_EXCLUSIVE_CARDS,
  RARE_CARD_NAMES,
  TRIBE_ICONS,
  SIGIL_MAPPING,
  getCardArtUrl,
  getCardDisplayName,
  getCardTribeLabel,
} from '../data/gameData';
import type { CardDef, Tribe } from '../data/gameData';
import { isLeftFacingCard } from '../engine/gameRules';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { RitualReliquaryShell, RitualBrassSlider } from './BattleFlankUI';

export interface CreatureArenaScreenProps {
  onExit: () => void;
}

// ============================================================================
// 7-TRIBE ADVANTAGE WHEEL & VISUAL PALETTE
// Canine > Vermin > Insect > Avian > Reptile > Hooved > Canine
// ALL Classes deals/takes 1.25x; No Class is neutral (1.0x)
// ============================================================================
const TRIBE_BEATS: Partial<Record<Tribe, Tribe>> = {
  Canine: 'Vermin',
  Vermin: 'Insect',
  Insect: 'Avian',
  Avian: 'Reptile',
  Reptile: 'Hooved',
  Hooved: 'Canine',
};

const TRIBE_WEAK_TO: Partial<Record<Tribe, Tribe>> = {
  Vermin: 'Canine',
  Insect: 'Vermin',
  Avian: 'Insect',
  Reptile: 'Avian',
  Hooved: 'Reptile',
  Canine: 'Hooved',
};

const WHEEL_ORDER: Tribe[] = ['Canine', 'Vermin', 'Insect', 'Avian', 'Reptile', 'Hooved'];

const TRIBE_BADGE_STYLE: Record<Tribe, { pill: string; short: string }> = {
  Canine: {
    pill: 'bg-amber-950/85 border-amber-500/80 text-amber-200',
    short: 'CANINE',
  },
  Vermin: {
    pill: 'bg-purple-950/85 border-purple-500/80 text-purple-200',
    short: 'VERMIN',
  },
  Insect: {
    pill: 'bg-lime-950/85 border-lime-500/80 text-lime-200',
    short: 'INSECT',
  },
  Avian: {
    pill: 'bg-sky-950/85 border-sky-500/80 text-sky-200',
    short: 'AVIAN',
  },
  Reptile: {
    pill: 'bg-emerald-950/85 border-emerald-500/80 text-emerald-200',
    short: 'REPTILE',
  },
  Hooved: {
    pill: 'bg-orange-950/85 border-orange-500/80 text-orange-200',
    short: 'HOOVED',
  },
  'ALL Classes': {
    pill: 'bg-rose-950/85 border-rose-400/80 text-rose-200',
    short: 'ELDRITCH',
  },
  'No Class': {
    pill: 'bg-stone-900/90 border-stone-500/75 text-stone-200',
    short: 'NEUTRAL',
  },
};

function resolveArenaTribe(card: CardDef): Tribe {
  const raw = card?.class as Tribe | undefined;
  return raw && raw in TRIBE_BADGE_STYLE ? raw : 'No Class';
}

function getTribeBadge(tribe: string | undefined): { pill: string; short: string } {
  if (tribe && tribe in TRIBE_BADGE_STYLE) {
    return TRIBE_BADGE_STYLE[tribe as Tribe];
  }
  return TRIBE_BADGE_STYLE['No Class'];
}

function getMoveEffectiveness(
  moveType: Tribe,
  defenderTribe: Tribe
): { mult: number; label: string } {
  if (moveType === 'No Class') {
    return { mult: 1.0, label: '1.0x' };
  }
  if (moveType === 'ALL Classes' || defenderTribe === 'ALL Classes') {
    return { mult: 1.25, label: '1.25x' };
  }
  if (defenderTribe === 'No Class') {
    return { mult: 1.0, label: '1.0x' };
  }
  if (TRIBE_BEATS[moveType] === defenderTribe) {
    return { mult: 1.5, label: '1.5x SUPER' };
  }
  if (TRIBE_BEATS[defenderTribe] === moveType) {
    return { mult: 0.65, label: '0.65x RESIST' };
  }
  return { mult: 1.0, label: '1.0x' };
}

// ============================================================================
// SIGILS / CRESTS AS PASSIVE ABILITIES
// ============================================================================
type AbilityId =
  | 'VENOMOUS_TOUCH'
  | 'BARBED_HIDE'
  | 'CHITIN_SHELL'
  | 'SHELL_WARD'
  | 'BLOOD_FRENZY'
  | 'SANGUINE_FANG'
  | 'GALE_STRIDE'
  | 'NOXIOUS_AURA'
  | 'UNDYING_TENACITY'
  | 'EVASIVE_INSTINCT'
  | 'ALPHA_PRESENCE'
  | 'ARCANE_SURGE'
  | 'TWIN_FANG'
  | 'KEEN_EYE'
  | 'DEADEYE'
  | 'TECHNICIAN'
  | 'TOXIC_BOOST'
  | 'FERAL_GRIT';

interface PassiveAbility {
  id: AbilityId;
  name: string;
  sigilSource?: string;
  desc: string;
}

const CREATURE_ABILITY_OVERRIDES: Record<string, PassiveAbility> = {
  'Mantis':        { id: 'KEEN_EYE',     name: 'Razor Focus',       desc: '+1 critical hit stage on all attacks (25% base / 50% high-crit).' },
  'Wolf':          { id: 'KEEN_EYE',     name: 'Predator Eye',      desc: '+1 critical hit stage on all attacks (25% base / 50% high-crit).' },
  'Eagle':         { id: 'KEEN_EYE',     name: 'Hawk Sight',        desc: '+1 critical hit stage on all attacks (25% base / 50% high-crit).' },
  'Reaper':        { id: 'DEADEYE',      name: 'Cruel Precision',   desc: 'Critical hits deal 2.0x damage instead of 1.5x.' },
  'Great White':   { id: 'DEADEYE',      name: 'Apex Jaws',         desc: 'Critical hits deal 2.0x damage instead of 1.5x.' },
  'Scorpion':      { id: 'TOXIC_BOOST',  name: 'Merciless Venom',   desc: '+30% damage & +1 crit stage against poisoned foes.' },
  'Adder':         { id: 'TOXIC_BOOST',  name: 'Merciless Venom',   desc: '+30% damage & +1 crit stage against poisoned foes.' },
  'Rattler':       { id: 'DEADEYE',      name: 'Viper Strike',      desc: 'Critical hits deal 2.0x damage instead of 1.5x.' },
  'Mud Turtle':    { id: 'SHELL_WARD',   name: 'Aegis Shell',       desc: 'Immune to critical hits; reduces incoming damage by 15%.' },
  'River Snapper': { id: 'SHELL_WARD',   name: 'Aegis Shell',       desc: 'Immune to critical hits; reduces incoming damage by 15%.' },
  'Armadillo':     { id: 'SHELL_WARD',   name: 'Iron Carapace',     desc: 'Immune to critical hits; reduces incoming damage by 15%.' },
  'Rhino':         { id: 'SHELL_WARD',   name: 'Aegis Hide',        desc: 'Immune to critical hits; reduces incoming damage by 15%.' },
  'Red Colossus':  { id: 'SHELL_WARD',   name: 'Monolith Ward',     desc: 'Immune to critical hits; reduces incoming damage by 15%.' },
  'Stoat':         { id: 'TECHNICIAN',   name: 'Ruthless Craft',    desc: 'Boosts moves with 60 BP or less (incl. multi-hit & priority) by +35%.' },
  'Porcupine':     { id: 'TECHNICIAN',   name: 'Quill Mastery',     desc: 'Boosts moves with 60 BP or less (incl. multi-hit & priority) by +35%.' },
  'Sparrow':       { id: 'TECHNICIAN',   name: 'Darting Craft',     desc: 'Boosts moves with 60 BP or less (incl. multi-hit & priority) by +35%.' },
  'Cat':           { id: 'TECHNICIAN',   name: 'Deft Claws',        desc: 'Boosts moves with 60 BP or less (incl. multi-hit & priority) by +35%.' },
  'Ant Queen':     { id: 'TECHNICIAN',   name: 'Swarm Tactics',     desc: 'Boosts moves with 60 BP or less (incl. multi-hit & priority) by +35%.' },
  'Anubis':        { id: 'ARCANE_SURGE', name: 'Occult Resonance',  desc: 'Raises Sp.ATK (+1 stage) upon entering the pit.' },
  'Ghast':         { id: 'ARCANE_SURGE', name: 'Spectral Surge',    desc: 'Raises Sp.ATK (+1 stage) upon entering the pit.' },
  'Geist':         { id: 'ARCANE_SURGE', name: 'Haunting Presence', desc: 'Raises Sp.ATK (+1 stage) upon entering the pit.' },
  'Kraken':        { id: 'ARCANE_SURGE', name: 'Abyssal Tide',      desc: 'Raises Sp.ATK (+1 stage) upon entering the pit.' },
  'Swan':          { id: 'ARCANE_SURGE', name: 'Graceful Resonance',desc: 'Raises Sp.ATK (+1 stage) upon entering the pit.' },
};

function resolvePassiveAbility(card: CardDef, tribe: Tribe): PassiveAbility {
  if (CREATURE_ABILITY_OVERRIDES[card.name]) {
    return CREATURE_ABILITY_OVERRIDES[card.name];
  }
  const sigils = Array.isArray(card.sigils) ? card.sigils.filter(Boolean) : [];
  const matchSigil = (list: string[]) => sigils.find((s) => list.includes(s));

  const primary =
    matchSigil([
      'Sniper', 'Touch of Death', 'Sharp Quills', 'Made of Stone', 'Armored',
      'Bloodlust', 'Corpse Eater', 'Leech', 'Airborne', 'Sprinter',
      'Stinky', 'Shadow', 'Tidal Lock', 'Unkillable', 'Many Lives',
      'Mighty Leap', 'Burrower', 'Guardian', 'Leader', 'Pack-Animal', 'Rampager',
      'Double Strike', 'Bifurcated Strike', 'Trifurcated Strike',
      'Bone Digger', 'Hoarder', 'Ant Spawner', 'Fledgling',
    ]) || sigils[0];

  switch (primary) {
    case 'Sniper':
      return {
        id: 'DEADEYE',
        name: 'Cruel Precision',
        sigilSource: primary,
        desc: 'Critical hits deal 2.0x damage instead of 1.5x.',
      };
    case 'Touch of Death':
      return {
        id: 'VENOMOUS_TOUCH',
        name: 'Venomous Touch',
        sigilSource: primary,
        desc: 'Damaging strikes inflict 3 turns of Necrotic Venom.',
      };
    case 'Sharp Quills':
      return {
        id: 'BARBED_HIDE',
        name: 'Barbed Hide',
        sigilSource: primary,
        desc: 'Reflects 25% of incoming direct attack damage.',
      };
    case 'Made of Stone':
      return {
        id: 'SHELL_WARD',
        name: 'Stone Aegis',
        sigilSource: primary,
        desc: 'Immune to critical hits; reduces incoming damage by 15%.',
      };
    case 'Armored':
      return {
        id: 'CHITIN_SHELL',
        name: 'Chitin Armor',
        sigilSource: primary,
        desc: 'Reduces incoming direct attack damage by 25%.',
      };
    case 'Bloodlust':
    case 'Corpse Eater':
      return {
        id: 'BLOOD_FRENZY',
        name: 'Blood Frenzy',
        sigilSource: primary,
        desc: 'Raises ATK (+1 stage) upon knocking out a foe.',
      };
    case 'Leech':
      return {
        id: 'SANGUINE_FANG',
        name: 'Sanguine Fang',
        sigilSource: primary,
        desc: 'Drains 25% of damage dealt as HP on every hit.',
      };
    case 'Bone Digger':
    case 'Hoarder':
      return {
        id: 'ARCANE_SURGE',
        name: 'Occult Resonance',
        sigilSource: primary,
        desc: 'Raises Sp.ATK (+1 stage) upon entering the pit.',
      };
    case 'Ant Spawner':
    case 'Double Strike':
      return {
        id: 'TECHNICIAN',
        name: 'Ruthless Craft',
        sigilSource: primary,
        desc: 'Boosts moves with 60 BP or less (incl. multi-hit & priority) by +35%.',
      };
    case 'Fledgling':
      return {
        id: 'KEEN_EYE',
        name: 'Razor Focus',
        sigilSource: primary,
        desc: '+1 critical hit stage on all attacks (25% base / 50% high-crit).',
      };
    case 'Airborne':
    case 'Sprinter':
      return {
        id: 'GALE_STRIDE',
        name: 'Gale Stride',
        sigilSource: primary,
        desc: 'Boosts effective Speed by +30% in turn-order checks.',
      };
    case 'Stinky':
    case 'Shadow':
    case 'Tidal Lock':
      return {
        id: 'NOXIOUS_AURA',
        name: primary === 'Stinky' ? 'Noxious Miasma' : 'Dread Shroud',
        sigilSource: primary,
        desc: 'Lowers opposing ATK (-1 stage) upon entering the pit.',
      };
    case 'Unkillable':
    case 'Many Lives':
      return {
        id: 'UNDYING_TENACITY',
        name: 'Undying Tenacity',
        sigilSource: primary,
        desc: 'Endures a fatal blow once per bout at 1 HP.',
      };
    case 'Mighty Leap':
    case 'Burrower':
    case 'Guardian':
      return {
        id: 'EVASIVE_INSTINCT',
        name: 'Bastion Instinct',
        sigilSource: primary,
        desc: 'Raises DEF (+1 stage) upon entering the pit.',
      };
    case 'Leader':
    case 'Pack-Animal':
    case 'Rampager':
      return {
        id: 'ALPHA_PRESENCE',
        name: 'Alpha Presence',
        sigilSource: primary,
        desc: 'Raises ATK (+1 stage) upon entering the pit.',
      };
    case 'Bifurcated Strike':
    case 'Trifurcated Strike':
      return {
        id: 'TWIN_FANG',
        name: 'Relentless Flurry',
        sigilSource: primary,
        desc: 'Boosts power of all direct attacks by +20%.',
      };
    default: {
      const tribeDefaults: Record<Tribe, PassiveAbility> = {
        Canine: {
          id: 'ALPHA_PRESENCE',
          name: 'Pack Hunter',
          sigilSource: primary,
          desc: 'Raises ATK (+1 stage) upon entering the pit.',
        },
        Vermin: {
          id: 'TECHNICIAN',
          name: 'Skitter Craft',
          sigilSource: primary,
          desc: 'Boosts moves with 60 BP or less (incl. multi-hit & priority) by +35%.',
        },
        Insect: {
          id: 'SHELL_WARD',
          name: 'Chitin Ward',
          sigilSource: primary,
          desc: 'Immune to critical hits; reduces incoming damage by 15%.',
        },
        Avian: {
          id: 'KEEN_EYE',
          name: 'Raptor Eye',
          sigilSource: primary,
          desc: '+1 critical hit stage on all attacks (25% base / 50% high-crit).',
        },
        Reptile: {
          id: 'TOXIC_BOOST',
          name: 'Cold-Blooded',
          sigilSource: primary,
          desc: '+30% damage & +1 crit stage against poisoned foes.',
        },
        Hooved: {
          id: 'EVASIVE_INSTINCT',
          name: 'Iron Hoof',
          sigilSource: primary,
          desc: 'Raises DEF (+1 stage) upon entering the pit.',
        },
        'ALL Classes': {
          id: 'ARCANE_SURGE',
          name: 'Eldritch Surge',
          sigilSource: primary,
          desc: 'Raises Sp.ATK (+1 stage) upon entering the pit.',
        },
        'No Class': {
          id: 'FERAL_GRIT',
          name: 'Feral Grit',
          sigilSource: primary,
          desc: 'Hardened survivor; gains +15% damage below half HP.',
        },
      };
      return tribeDefaults[tribe];
    }
  }
}

// ============================================================================
// TRIBE-TYPED MOVESETS (DISTINCT FROM PASSIVE ABILITIES)
// ============================================================================
type MoveCategory = 'STRIKE' | 'MULTI' | 'DRAIN' | 'BUFF' | 'DEBUFF';
type DamageClass = 'PHYSICAL' | 'SPECIAL' | 'STATUS';

const DAMAGE_CLASS_META: Record<
  DamageClass,
  { label: string; short: string; badgeCls: string }
> = {
  PHYSICAL: {
    label: 'Physical',
    short: '⚔ PHYS',
    badgeCls: 'bg-orange-950/90 border-orange-500/80 text-orange-200',
  },
  SPECIAL: {
    label: 'Special',
    short: '✦ SPEC',
    badgeCls: 'bg-indigo-950/90 border-indigo-400/80 text-indigo-200',
  },
  STATUS: {
    label: 'Status',
    short: '◈ STAT',
    badgeCls: 'bg-stone-900/90 border-stone-500/80 text-stone-300',
  },
};

interface ArenaMove {
  id: string;
  name: string;
  moveType: Tribe;
  category: MoveCategory;
  damageClass: DamageClass;
  power: number; // Level 50 Pokémon Base Power (0 for pure status)
  hits: number;
  priority: boolean;
  critStage?: number;
  desc: string;
  fx?: MoveFx;
}

// Card text is built from the same fields combat reads, so it cannot drift from the real effects.
function fxText(fx: MoveFx): string[] {
  const out: string[] = [];
  const side = (s: StageFx | undefined, who: string) => {
    if (!s) return;
    for (const [k, , label] of STAGE_KEYS) {
      const v = s[k];
      if (v) out.push(who + ' ' + label + ' ' + (v > 0 ? '+' : '') + v);
    }
  };
  side(fx.self, 'own');
  side(fx.foe, 'foe');
  if (fx.heal) out.push('heals ' + Math.round(fx.heal * 100) + '% Max HP');
  if (fx.poison) out.push('poisons');
  if (fx.recoil) out.push(Math.round(fx.recoil * 100) + '% recoil');
  return out;
}

function describeMove(mv: ArenaMove): string {
  const parts: string[] = [];
  if (mv.power > 0) {
    const bp = mv.hits > 1 ? mv.power + ' BP x' + mv.hits : mv.power + ' BP';
    parts.push(bp + (mv.damageClass === 'SPECIAL' ? ' Special (Sp.A vs Sp.D)' : ' Physical (ATK vs DEF)'));
  }
  if (mv.critStage && mv.critStage > 0) parts.push('high crit rate (25%)');
  if (mv.category === 'DRAIN') parts.push('heals 35% of damage');
  if (mv.fx) {
    parts.push(...fxText(mv.fx));
  } else {
    if (mv.category === 'BUFF') {
      if (mv.id === 'mv-canine-util') parts.push('raises own ATK and SPD by 1');
      else if (mv.id === 'mv-hooved-util') parts.push('raises own ATK and DEF by 1');
      else parts.push('raises own DEF and Sp.D by 1, heals 15% Max HP');
    }
    if (mv.category === 'DEBUFF') {
      if (mv.id === 'mv-vermin-util') parts.push('lowers foe DEF by 1');
      else if (mv.id === 'mv-all-util') parts.push('lowers foe Sp.A by 1');
      else parts.push('lowers foe ATK by 1');
    }
  }
  if (mv.priority) parts.push('priority');
  const text = parts.join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1) + '.';
}

const footGapCache = new Map<string, number>();
// Sprite PNGs carry transparent padding under the feet. Measure the lowest opaque row once
// per image and return how many px to push the sprite down so the feet meet the shadow.
function useFootGap(url: string | undefined, box = 208): number {
  const [, force] = React.useState(0);
  React.useEffect(() => {
    if (!url || footGapCache.has(url)) return;
    let dead = false;
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, w, h).data;
        let last = -1;
        rows: for (let y = h - 1; y >= 0; y--) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 16) { last = y; break rows; }
          }
        }
        if (last < 0) return;
        const scale = Math.min(box / w, box / h);
        const px = Math.round((box - h * scale) / 2 + (h - 1 - last) * scale) + 3;
        footGapCache.set(url, px);
        if (!dead) force((n) => n + 1);
      } catch {}
    };
    img.src = url;
    return () => { dead = true; };
  }, [url, box]);
  return url ? footGapCache.get(url) ?? 0 : 0;
}

const TRIBE_MOVES: Record<
  Tribe,
  { stab: ArenaMove; heavy: ArenaMove; utility: ArenaMove }
> = {
  Canine: {
    stab: {
      id: 'mv-canine-stab',
      name: 'Dire Fang',
      moveType: 'Canine',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 75,
      hits: 1,
      priority: false,
      desc: '75 BP Canine bite. Devastating against Vermin.',
    },
    heavy: {
      id: 'mv-canine-heavy',
      name: 'Throat Rip',
      moveType: 'Canine',
      category: 'DRAIN',
      damageClass: 'PHYSICAL',
      power: 85,
      hits: 1,
      priority: false,
      desc: '85 BP Canine maul; restores 35% of damage dealt.',
    },
    utility: {
      id: 'mv-canine-util',
      name: 'Blood Howl',
      moveType: 'Canine',
      category: 'BUFF',
      damageClass: 'STATUS',
      power: 0,
      hits: 0,
      priority: false,
      desc: 'Raises own ATK (+1 stage) & SPD (+1 stage).',
    },
  },
  Vermin: {
    stab: {
      id: 'mv-vermin-stab',
      name: 'Plague Gnaw',
      moveType: 'Vermin',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 75,
      hits: 1,
      priority: false,
      desc: '75 BP Vermin bite. Pierces Insect carapaces.',
    },
    heavy: {
      id: 'mv-vermin-heavy',
      name: 'Rat King Swarm',
      moveType: 'Vermin',
      category: 'MULTI',
      damageClass: 'PHYSICAL',
      power: 35,
      hits: 3,
      priority: false,
      desc: '35 BP × 3 Vermin frenzy strikes.',
    },
    utility: {
      id: 'mv-vermin-util',
      name: 'Filth Screech',
      moveType: 'Vermin',
      category: 'DEBUFF',
      damageClass: 'PHYSICAL',
      power: 45,
      hits: 1,
      priority: true,
      desc: '45 BP priority Vermin nip; lowers foe DEF (-1).',
    },
  },
  Insect: {
    stab: {
      id: 'mv-insect-stab',
      name: 'Mandible Cleave',
      moveType: 'Insect',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 70,
      hits: 1,
      priority: false,
      critStage: 1,
      desc: '70 BP high-crit Insect slash. Shreds Avian wings.',
    },
    heavy: {
      id: 'mv-insect-heavy',
      name: 'Chitin Barrage',
      moveType: 'Insect',
      category: 'MULTI',
      damageClass: 'PHYSICAL',
      power: 50,
      hits: 2,
      priority: false,
      desc: '50 BP × 2 Insect pincer strikes.',
    },
    utility: {
      id: 'mv-insect-util',
      name: 'Harden Carapace',
      moveType: 'Insect',
      category: 'BUFF',
      damageClass: 'STATUS',
      power: 0,
      hits: 0,
      priority: true,
      desc: 'Raises DEF (+1 stage) and recovers 25% Max HP.',
    },
  },
  Avian: {
    stab: {
      id: 'mv-avian-stab',
      name: 'Talon Dive',
      moveType: 'Avian',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 70,
      hits: 1,
      priority: false,
      critStage: 1,
      desc: '70 BP high-crit Avian stoop. Strikes Reptile scales cleanly.',
    },
    heavy: {
      id: 'mv-avian-heavy',
      name: 'Gale Blitz',
      moveType: 'Avian',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 55,
      hits: 1,
      priority: true,
      desc: '55 BP high-priority Avian strike; always moves first.',
    },
    utility: {
      id: 'mv-avian-util',
      name: 'Shriek Gust',
      moveType: 'Avian',
      category: 'DEBUFF',
      damageClass: 'SPECIAL',
      power: 50,
      hits: 1,
      priority: false,
      desc: '50 BP Avian squall; lowers foe ATK (-1 stage).',
    },
  },
  Reptile: {
    stab: {
      id: 'mv-reptile-stab',
      name: 'Viper Snap',
      moveType: 'Reptile',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 75,
      hits: 1,
      priority: false,
      desc: '75 BP Reptile strike. Crushes Hooved beasts.',
    },
    heavy: {
      id: 'mv-reptile-heavy',
      name: 'Siphon Coil',
      moveType: 'Reptile',
      category: 'DRAIN',
      damageClass: 'SPECIAL',
      power: 80,
      hits: 1,
      priority: false,
      desc: '80 BP Reptile constriction; drains 35% of damage.',
    },
    utility: {
      id: 'mv-reptile-util',
      name: 'Shed Scales',
      moveType: 'Reptile',
      category: 'BUFF',
      damageClass: 'STATUS',
      power: 0,
      hits: 0,
      priority: true,
      desc: 'Raises DEF (+1 stage) and restores 25% Max HP.',
    },
  },
  Hooved: {
    stab: {
      id: 'mv-hooved-stab',
      name: 'Antler Gore',
      moveType: 'Hooved',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 75,
      hits: 1,
      priority: false,
      desc: '75 BP Hooved charge. Tramples Canine packs.',
    },
    heavy: {
      id: 'mv-hooved-heavy',
      name: 'Seismic Stampede',
      moveType: 'Hooved',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 95,
      hits: 1,
      priority: false,
      desc: '95 BP heavy Hooved slam.',
    },
    utility: {
      id: 'mv-hooved-util',
      name: 'Stag Brace',
      moveType: 'Hooved',
      category: 'BUFF',
      damageClass: 'STATUS',
      power: 0,
      hits: 0,
      priority: false,
      desc: 'Raises ATK (+1) & DEF (+1 stage).',
    },
  },
  'ALL Classes': {
    stab: {
      id: 'mv-all-stab',
      name: 'Ritual Rift',
      moveType: 'ALL Classes',
      category: 'STRIKE',
      damageClass: 'SPECIAL',
      power: 80,
      hits: 1,
      priority: false,
      desc: '80 BP Eldritch strike (1.25x vs all Tribes).',
    },
    heavy: {
      id: 'mv-all-heavy',
      name: 'Soul Siphon',
      moveType: 'ALL Classes',
      category: 'DRAIN',
      damageClass: 'SPECIAL',
      power: 75,
      hits: 1,
      priority: false,
      desc: '75 BP Eldritch drain; heals 35% of damage dealt.',
    },
    utility: {
      id: 'mv-all-util',
      name: 'Abyssal Gaze',
      moveType: 'ALL Classes',
      category: 'DEBUFF',
      damageClass: 'SPECIAL',
      power: 45,
      hits: 1,
      priority: true,
      desc: '45 BP priority hex; lowers foe ATK (-1 stage).',
    },
  },
  'No Class': {
    stab: {
      id: 'mv-none-stab',
      name: 'Primal Rend',
      moveType: 'No Class',
      category: 'STRIKE',
      damageClass: 'PHYSICAL',
      power: 70,
      hits: 1,
      priority: false,
      critStage: 1,
      desc: '70 BP high-crit Neutral slash. Unresisted across the wheel.',
    },
    heavy: {
      id: 'mv-none-heavy',
      name: 'Wild Thrash',
      moveType: 'No Class',
      category: 'MULTI',
      damageClass: 'PHYSICAL',
      power: 45,
      hits: 2,
      priority: false,
      desc: '45 BP × 2 Neutral blows.',
    },
    utility: {
      id: 'mv-none-util',
      name: 'Iron Resolve',
      moveType: 'No Class',
      category: 'BUFF',
      damageClass: 'STATUS',
      power: 0,
      hits: 0,
      priority: true,
      desc: 'Raises DEF (+1 stage) and recovers 25% Max HP.',
    },
  },
};

// ---- Creature kits: data-driven moves with secondary effects ----
type StageFx = { atk?: number; def?: number; spAtk?: number; spDef?: number; spd?: number };
interface MoveFx { self?: StageFx; foe?: StageFx; heal?: number; poison?: boolean; recoil?: number }

const STAGE_KEYS: [keyof StageFx, string, string][] = [
  ['atk', 'atkStage', 'ATK'],
  ['def', 'defStage', 'DEF'],
  ['spAtk', 'spAtkStage', 'Sp.A'],
  ['spDef', 'spDefStage', 'Sp.D'],
  ['spd', 'spdStage', 'SPD'],
];

function applyMoveFx(fx: MoveFx, actor: ArenaCombatant, target: ArenaCombatant, dealt: number): string[] {
  const notes: string[] = [];
  const bump = (unit: ArenaCombatant, s: StageFx | undefined, who: string) => {
    if (!s) return;
    for (const [k, field, label] of STAGE_KEYS) {
      const v = s[k];
      if (!v) continue;
      const cur = (unit as any)[field] as number;
      (unit as any)[field] = Math.max(-6, Math.min(6, cur + v));
      notes.push(who + ' ' + label + ' ' + (v > 0 ? '+' : '') + v);
    }
  };
  bump(actor, fx.self, 'own');
  if (target.hp > 0) bump(target, fx.foe, 'foe');
  if (fx.heal) {
    const amt = Math.max(8, Math.round(actor.maxHp * fx.heal));
    actor.hp = Math.min(actor.maxHp, actor.hp + amt);
    notes.push('+' + amt + ' HP');
  }
  if (fx.poison && target.hp > 0 && target.poisonTurns === 0) {
    target.poisonTurns = 3;
    notes.push('Venom!');
  }
  if (fx.recoil && dealt > 0) {
    const r = Math.max(2, Math.round(dealt * fx.recoil));
    actor.hp = Math.max(0, actor.hp - r);
    notes.push('recoil -' + r);
  }
  return notes;
}

const PHY: DamageClass = 'PHYSICAL';
const SPE: DamageClass = 'SPECIAL';

function strike(id: string, name: string, moveType: Tribe, damageClass: DamageClass, power: number, hits = 1, extra: Partial<ArenaMove> = {}): ArenaMove {
  return { id: 'mv-x-' + id, name, moveType, category: hits > 1 ? 'MULTI' : 'STRIKE', damageClass, power, hits, priority: false, desc: '', ...extra };
}
function status(id: string, name: string, moveType: Tribe, fx: MoveFx): ArenaMove {
  return { id: 'mv-x-' + id, name, moveType, category: 'BUFF', damageClass: 'STATUS', power: 0, hits: 0, priority: false, desc: '', fx };
}

const MOVE_LIB: Record<string, ArenaMove> = {
  twinBite: strike('twin-bite', 'Twin Bite', 'Canine', PHY, 40, 2),
  hamstring: strike('hamstring', 'Hamstring', 'Canine', PHY, 60, 1, { critStage: 1, fx: { foe: { spd: -1 } } }),
  savage: strike('savage', 'Savage Lunge', 'Canine', PHY, 90, 1, { fx: { recoil: 0.12 } }),
  howl: status('howl', 'Rallying Howl', 'Canine', { self: { atk: 1 } }),
  gnaw: strike('gnaw', 'Gnaw', 'Vermin', PHY, 55, 1, { fx: { foe: { def: -1 } } }),
  scurry: status('scurry', 'Scurry', 'Vermin', { self: { spd: 2 } }),
  quills: strike('quills', 'Quill Flurry', 'Vermin', PHY, 22, 4),
  musk: strike('musk', 'Noxious Musk', 'Vermin', SPE, 45, 1, { fx: { foe: { atk: -1, spAtk: -1 } } }),
  sting: strike('sting', 'Venom Sting', 'Insect', PHY, 55, 1, { critStage: 1, fx: { poison: true } }),
  carapace: status('carapace', 'Harden Carapace', 'Insect', { self: { def: 2 } }),
  swarm: strike('swarm', 'Swarm Strike', 'Insect', PHY, 22, 4),
  silk: strike('silk', 'Silk Snare', 'Insect', SPE, 40, 1, { fx: { foe: { spd: -2 } } }),
  gale: strike('gale', 'Wing Gale', 'Avian', SPE, 70, 1, { critStage: 1 }),
  dive: strike('dive', 'Rending Dive', 'Avian', PHY, 90, 1, { fx: { recoil: 0.12 } }),
  talons: strike('talons', 'Swift Talons', 'Avian', PHY, 45, 1, { priority: true, critStage: 1 }),
  feather: status('feather', 'Feather Dance', 'Avian', { foe: { atk: -2 } }),
  toxfang: strike('toxfang', 'Toxic Fang', 'Reptile', PHY, 60, 1, { critStage: 1, fx: { poison: true } }),
  shell: status('shell', 'Shell Retreat', 'Reptile', { self: { def: 1, spDef: 1 } }),
  lash: strike('lash', 'Tail Lash', 'Reptile', PHY, 55, 1, { critStage: 1, fx: { foe: { def: -1 } } }),
  bask: status('bask', 'Bask', 'Reptile', { heal: 0.2, self: { spd: -1 } }),
  gore: strike('gore', 'Gore', 'Hooved', PHY, 75, 1, { critStage: 1 }),
  trample: strike('trample', 'Trample Rush', 'Hooved', PHY, 95, 1, { fx: { recoil: 0.15 } }),
  bellow: status('bellow', 'Bellow', 'Hooved', { self: { atk: 2, def: -1 } }),
  headbutt: strike('headbutt', 'Skull Bash', 'Hooved', PHY, 60, 1, { fx: { foe: { spd: -1 } } }),
  crush: strike('crush', 'Crushing Blow', 'No Class', PHY, 85),
  surge: strike('surge', 'Tidal Surge', 'No Class', SPE, 80),
  soul: strike('soul', 'Soul Drain', 'No Class', SPE, 65, 1, { category: 'DRAIN' }),
  wail: strike('wail', 'Dread Wail', 'No Class', SPE, 60, 1, { critStage: 1, fx: { foe: { spDef: -1 } } }),
  bonecrunch: strike('bonecrunch', 'Bone Crunch', 'No Class', PHY, 70, 1, { critStage: 1, fx: { foe: { def: -1 } } }),
  fortify: status('fortify', 'Fortify', 'No Class', { self: { def: 1, spDef: 1 } }),
  jab: strike('jab', 'Quick Lunge', 'No Class', PHY, 50, 1, { priority: true }),
};

const CREATURE_KITS: Record<string, string[]> = {
  'Wolf': ['stab', 'twinBite', 'hamstring', 'cov'],
  'Wolf Cub': ['twinBite', 'hamstring', 'howl', 'jab'],
  'Dire Wolf': ['stab', 'savage', 'twinBite', 'howl'],
  'Dire Wolf Pup': ['twinBite', 'hamstring', 'jab', 'howl'],
  'Bloodhound': ['stab', 'hamstring', 'fortify', 'cov'],
  'Coyote': ['stab', 'twinBite', 'hamstring', 'howl'],
  'Alpha': ['stab', 'howl', 'savage', 'cov'],
  'Jackal': ['stab', 'twinBite', 'hamstring', 'soul'],
  'Hyena': ['savage', 'twinBite', 'hamstring', 'cov'],
  'Red Hound': ['stab', 'savage', 'hamstring', 'cov'],
  'Red Behemoth': ['savage', 'crush', 'bonecrunch', 'fortify'],
  'Red Colossus': ['savage', 'crush', 'soul', 'fortify'],
  'The Daus': ['stab', 'wail', 'hamstring', 'cov'],
  'Stoat': ['stab', 'gnaw', 'scurry', 'cov'],
  'Porcupine': ['quills', 'gnaw', 'fortify', 'musk'],
  'Skunk': ['musk', 'gnaw', 'scurry', 'jab'],
  'Mole': ['gnaw', 'bonecrunch', 'fortify', 'cov'],
  'Armadillo': ['quills', 'bonecrunch', 'fortify', 'gnaw'],
  'Wolverine': ['stab', 'gnaw', 'twinBite', 'scurry'],
  'Mantis': ['swarm', 'stab', 'silk', 'carapace'],
  'Scorpion': ['sting', 'stab', 'carapace', 'cov'],
  'Ant Queen': ['swarm', 'silk', 'carapace', 'jab'],
  'Cockroach': ['stab', 'carapace', 'sting', 'scurry'],
  'Raven': ['stab', 'gale', 'feather', 'talons'],
  'Eagle': ['dive', 'talons', 'gale', 'feather'],
  'Sparrow': ['talons', 'gale', 'feather', 'jab'],
  'Turkey Vulture': ['dive', 'stab', 'wail', 'feather'],
  'Reaper': ['dive', 'wail', 'soul', 'talons'],
  'Lammergeier': ['gale', 'talons', 'dive', 'feather'],
  'Swan': ['gale', 'talons', 'surge', 'feather'],
  'Magpie': ['talons', 'gale', 'feather', 'jab'],
  'Adder': ['toxfang', 'stab', 'lash', 'shell'],
  'Rattler': ['toxfang', 'stab', 'lash', 'bask'],
  'Bullfrog': ['stab', 'lash', 'shell', 'bask'],
  'Mud Turtle': ['shell', 'lash', 'bonecrunch', 'bask'],
  'River Snapper': ['stab', 'shell', 'bonecrunch', 'bask'],
  'Ouroboros': ['toxfang', 'heavy', 'bask', 'shell'],
  'Wild Bull': ['gore', 'trample', 'bellow', 'headbutt'],
  'Elk': ['stab', 'headbutt', 'trample', 'cov'],
  'Moose Buck': ['gore', 'trample', 'bonecrunch', 'bellow'],
  'Rhino': ['gore', 'trample', 'fortify', 'headbutt'],
  'Stallion': ['stab', 'headbutt', 'trample', 'bellow'],
  'Gnu': ['gore', 'headbutt', 'bellow', 'cov'],
  'Dromedary': ['stab', 'headbutt', 'bask', 'cov'],
  'Grizzly': ['crush', 'bonecrunch', 'bellow', 'jab'],
  'Elephant': ['crush', 'trample', 'fortify', 'bonecrunch'],
  'Great White': ['crush', 'surge', 'bonecrunch', 'jab'],
  'Killer Whale': ['surge', 'crush', 'wail', 'jab'],
  'Kraken': ['surge', 'wail', 'crush', 'soul'],
  'Maritimus': ['surge', 'crush', 'bonecrunch', 'jab'],
  'Geist': ['wail', 'soul', 'fortify', 'jab'],
  'Ghast': ['wail', 'soul', 'gale', 'fortify'],
  'Anubis': ['wail', 'soul', 'bonecrunch', 'fortify'],
  'Cat': ['jab', 'twinBite', 'scurry', 'fortify'],
};

const TRIBE_POOL: Record<string, string[]> = {
  Canine: ['twinBite', 'hamstring', 'savage', 'howl'],
  Vermin: ['gnaw', 'scurry', 'quills', 'musk'],
  Insect: ['sting', 'carapace', 'swarm', 'silk'],
  Avian: ['gale', 'dive', 'talons', 'feather'],
  Reptile: ['toxfang', 'shell', 'lash', 'bask'],
  Hooved: ['gore', 'trample', 'headbutt', 'bellow'],
};
const GENERIC_POOL = ['crush', 'surge', 'soul', 'wail', 'bonecrunch', 'fortify'];
const SIGIL_MOVE: Record<string, string> = {
  'Airborne': 'gale', 'Touch of Death': 'toxfang', 'Sharp Quills': 'quills', 'Armored': 'fortify',
  'Made of Stone': 'fortify', 'Double Strike': 'twinBite', 'Bifurcated Strike': 'twinBite',
  'Trifurcated Strike': 'twinBite', 'Leech': 'soul', 'Bloodlust': 'savage', 'Sprinter': 'headbutt',
};

function fallbackKit(card: CardDef, tribe: Tribe): string[] {
  const pool = TRIBE_POOL[tribe] || GENERIC_POOL;
  let h = 0;
  for (const ch of card.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const ai = h % pool.length;
  const bi = (ai + 1 + ((h >>> 3) % (pool.length - 1))) % pool.length;
  const sigils = Array.isArray(card.sigils) ? card.sigils : [];
  const sigKey = sigils.find((sg) => SIGIL_MOVE[sg]);
  return ['stab', pool[ai], sigKey ? SIGIL_MOVE[sigKey] : pool[bi], 'cov'];
}

const CREATURE_STAT_BIAS: Record<string, { hp?: number; atk?: number; def?: number; spAtk?: number; spDef?: number; spd?: number }> = {
  'Rhino': { def: 34, spDef: -10, spd: -24 },
  'Elephant': { hp: 30, atk: 14, def: 16, spd: -30 },
  'Grizzly': { hp: 16, atk: 14, spd: -12 },
  'Mole': { def: 22, atk: -10, spd: -20 },
  'Armadillo': { def: 34, spAtk: -14, spd: -24 },
  'Mud Turtle': { def: 30, spDef: 12, spd: -34 },
  'River Snapper': { hp: 10, def: 24, spd: -30 },
  'Tortoise Shell': { def: 28, spd: -30 },
  'Sparrow': { hp: -14, def: -14, spd: 30 },
  'Raven': { spAtk: 10, spd: 22 },
  'Eagle': { atk: 14, def: -10, spd: 26 },
  'Swan': { atk: -10, spDef: 14, spd: 14 },
  'Bat': { def: -18, spd: 28 },
  'Flying Ant': { def: -14, spd: 16 },
  'Bee': { def: -14, spd: 16 },
  'Stoat': { atk: 6, spd: 18 },
  'Wolf': { atk: 12, def: -10, spd: 16 },
  'Dire Wolf': { hp: 12, atk: 10 },
  'Wolf Cub': { hp: -10, spd: 10 },
  'Coyote': { spd: 14 },
  'Hyena': { atk: 14, spDef: -12 },
  'Elk': { hp: 8, spd: 18 },
  'Stallion': { atk: 10, spd: 26 },
  'Moose Buck': { hp: 24, atk: 12, spd: -18 },
  'Wild Bull': { atk: 18, def: -8, spd: 4 },
  'Gnu': { hp: 14, def: 6 },
  'Great White': { atk: 22, def: -18, spd: 14 },
  'Killer Whale': { hp: 10, atk: 16, spd: 10 },
  'Kraken': { atk: 10, def: -14, spAtk: 20 },
  'Porcupine': { def: 20, spd: -14 },
  'Skunk': { atk: -10, spAtk: 14, spDef: 14 },
  'Scorpion': { atk: 14, def: 10, spd: 6 },
  'Adder': { hp: -18, atk: 18, def: -14, spd: 20 },
  'Cockroach': { hp: 8, atk: -14, def: 18, spDef: 18 },
  'Ghast': { def: -10, spAtk: 20, spDef: 20 },
  'Geist': { hp: 12, atk: -20, spDef: 24 },
  'Anubis': { spAtk: 18, spDef: 18, spd: -8 },
  'Reaper': { hp: -26, atk: 22, def: -22, spd: 22 },
  'Capybara': { hp: 24, atk: -24, def: 8 },
  'Cat': { spDef: 10, spd: 16 },
  'Mantis': { hp: -24, atk: 16, def: -12, spd: 16 },
  'Red Colossus': { hp: 12, def: 18, spd: -22 },
  'Ant Queen': { hp: 12, atk: -20, spDef: 12 },
  'Hodag': { atk: 8, def: 14, spd: -12 },
};

function buildMovesForCard(card: CardDef, tribe: Tribe): ArenaMove[] {
  const base = buildMovesLegacy(card, tribe);
  const tok = (t: string): ArenaMove | undefined =>
    t === 'stab' ? base[0] : t === 'heavy' ? base[1] : t === 'cov' ? base[2] : t === 'util' ? base[3] : MOVE_LIB[t];
  const names = CREATURE_KITS[card.name] || fallbackKit(card, tribe);
  const out: ArenaMove[] = [];
  for (const n of names) {
    const m = tok(n);
    if (m && !out.some((o) => o.id === m.id)) out.push(m);
  }
  for (const m of base) {
    if (out.length >= 4) break;
    if (!out.some((o) => o.id === m.id)) out.push(m);
  }
  return out.slice(0, 4);
}

function buildMovesLegacy(card: CardDef, tribe: Tribe): ArenaMove[] {
  const kit = TRIBE_MOVES[tribe] || TRIBE_MOVES['No Class'];
  // Give each creature 1 coverage move from the Tribe it beats for strategic depth
  const preyTribe = TRIBE_BEATS[tribe];
  const coverageMove: ArenaMove = preyTribe
    ? {
        ...TRIBE_MOVES[preyTribe].stab,
        id: `mv-cov-${preyTribe}`,
        power: 65,
        desc: `65 BP ${preyTribe} coverage technique.`,
      }
    : {
        id: 'mv-neutral-jab',
        name: 'Quick Lunge',
        moveType: 'No Class',
        category: 'STRIKE',
      damageClass: 'PHYSICAL',
        power: 50,
        hits: 1,
        priority: true,
        desc: '50 BP priority Neutral strike; always moves first.',
      };

  return [kit.stab, kit.heavy, coverageMove, kit.utility];
}

// ============================================================================
// LEVEL 50 POKÉMON STAT SCALING & COMBATANT FACTORY
// ============================================================================
const ARENA_BOSS_LEGENDARY_NAMES = new Set<string>([
  'Anubis',
  'Reaper',
  'Ghast',
  'Red Colossus',
]);

function isLegendaryCreature(card: CardDef): boolean {
  return RARE_CARD_NAMES.has(card.name) || ARENA_BOSS_LEGENDARY_NAMES.has(card.name);
}

interface ArenaCombatant {
  isLegendary: boolean;
  uid: string;
  card: CardDef;
  name: string;
  tribe: Tribe;
  level: number;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
  atkStage: number; // -6 to +6
  defStage: number; // -6 to +6
  spAtkStage: number; // -6 to +6
  spDefStage: number; // -6 to +6
  spdStage: number; // -6 to +6
  poisonTurns: number;
  tenacityUsed: boolean;
  ability: PassiveAbility;
  moves: ArenaMove[];
  movePp: Record<string, number>;
}

function initMovePp(moves: ArenaMove[]): Record<string, number> {
  const pp: Record<string, number> = {};
  for (const m of moves) {
    const healer = (m.fx && m.fx.heal) || m.id === 'mv-insect-util' || m.id === 'mv-reptile-util' || m.id === 'mv-none-util';
    pp[m.id] = m.category === 'BUFF' ? (healer ? 3 : 5) : m.power >= 90 ? 8 : m.power <= 60 ? 20 : 12;
  }
  return pp;
}

function computeLevel50Stats(card: CardDef, roundBonus = 0): {
  maxHp: number;
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
} {
  const rawHp = Math.max(1, Math.min(12, card.health || 1));
  const rawAtk = Math.max(0, Math.min(10, card.attack || 0));
  const cost = Math.max(0, Math.min(4, card.cost || 0));
  const bonesCost = Math.max(0, Math.min(10, (card as any).bonesCost || 0));
  const sigils = Array.isArray(card.sigils) ? card.sigils : [];

  const isArmored = sigils.includes('Armored') || sigils.includes('Made of Stone') || sigils.includes('Burrower');
  const isMystic =
    bonesCost > 0 ||
    sigils.includes('Unkillable') ||
    sigils.includes('Fecundity') ||
    sigils.includes('Bone Digger') ||
    sigils.includes('Trinket Bearer') ||
    sigils.includes('Hoarder');
  const isFast = sigils.includes('Airborne') || sigils.includes('Sprinter') || sigils.includes('Fledgling');
  const isHeavy = sigils.includes('Hefty') || sigils.includes('Made of Stone');

  const legendary = isLegendaryCreature(card);
  const legStatBonus = legendary ? 16 : 0;
  const legHpBonus = legendary ? 28 : 0;

  // Authentic Level 50 Pokémon stat ranges (~125-265 HP, ~320-350 for Legendaries)
  const maxHp = 120 + rawHp * 13 + cost * 6 + legHpBonus + roundBonus * 14;
  const atk = 82 + rawAtk * 15 + cost * 4 + (isHeavy ? 10 : 0) + legStatBonus + roundBonus * 8;
  const def = 78 + rawHp * 11 + (isArmored ? 24 : 0) + legStatBonus + roundBonus * 8;
  const spAtk = 80 + rawAtk * 13 + cost * 5 + (isMystic ? 22 : 0) + legStatBonus + roundBonus * 8;
  const spDef = 78 + rawHp * 10 + cost * 4 + (isMystic ? 20 : 0) + legStatBonus + roundBonus * 8;
  const spd = Math.max(
    55,
    80 + rawAtk * 7 + (isFast ? 34 : 0) - (isHeavy ? 18 : 0) + (legendary ? 10 : 0) + roundBonus * 6
  );

  const b = CREATURE_STAT_BIAS[card.name] || {};
  return {
    maxHp: Math.max(40, maxHp + (b.hp || 0)),
    atk: Math.max(30, atk + (b.atk || 0)),
    def: Math.max(30, def + (b.def || 0)),
    spAtk: Math.max(30, spAtk + (b.spAtk || 0)),
    spDef: Math.max(30, spDef + (b.spDef || 0)),
    spd: Math.max(40, spd + (b.spd || 0)),
  };
}

function createCombatant(card: CardDef, side: 'P' | 'E', idx: number, roundBonus = 0): ArenaCombatant {
  const tribe = resolveArenaTribe(card);
  const stats = computeLevel50Stats(card, roundBonus);
  const ability = resolvePassiveAbility(card, tribe);
  return {
    isLegendary: isLegendaryCreature(card),
    uid: `${side}-${idx}-${card.name}-${Math.random().toString(36).slice(2, 6)}`,
    card,
    name: getCardDisplayName(card.name),
    tribe,
    level: 50,
    maxHp: stats.maxHp,
    hp: stats.maxHp,
    atk: stats.atk,
    def: stats.def,
    spAtk: stats.spAtk,
    spDef: stats.spDef,
    spd: stats.spd,
    atkStage: 0,
    defStage: 0,
    spAtkStage: 0,
    spDefStage: 0,
    spdStage: 0,
    poisonTurns: 0,
    tenacityUsed: false,
    ability,
    moves: buildMovesForCard(card, tribe),
    movePp: initMovePp(buildMovesForCard(card, tribe)),
  };
}

function restoreCombatant(unit: ArenaCombatant): ArenaCombatant {
  return {
    ...unit,
    hp: unit.maxHp,
    atkStage: 0,
    defStage: 0,
    spAtkStage: 0,
    spDefStage: 0,
    spdStage: 0,
    poisonTurns: 0,
    tenacityUsed: false,
    movePp: initMovePp(unit.moves),
  };
}

function generateEnemySquadForRound(round: number, pool: CardDef[]): ArenaCombatant[] {
  const normals = pool.filter((c) => !isLegendaryCreature(c));
  const legendaries = pool.filter((c) => isLegendaryCreature(c));
  const sortedNormals = [...normals].sort(
    (a, b) => (a.attack || 1) + (a.health || 1) - ((b.attack || 1) + (b.health || 1))
  );
  const sliceStart = Math.min(
    Math.max(0, sortedNormals.length - 14),
    Math.floor(((round - 1) / 7) * (sortedNormals.length * 0.6))
  );
  const tierPool = sortedNormals.slice(sliceStart);
  const roundBonus = round === 7 ? 2 : round >= 5 ? 1 : 0;

  if (round >= 4 && legendaries.length > 0) {
    const legCount = round === 7 ? 2 : round >= 6 ? (Math.random() < 0.75 ? 1 : 0) : Math.random() < 0.45 ? 1 : 0;
    const pickedLegs = [...legendaries].sort(() => Math.random() - 0.5).slice(0, legCount);
    const pickedNorms = [...tierPool].sort(() => Math.random() - 0.5).slice(0, 3 - pickedLegs.length);
    return [...pickedNorms, ...pickedLegs].map((c, i) => createCombatant(c, 'E', i, roundBonus));
  }

  const picked = [...tierPool].sort(() => Math.random() - 0.5).slice(0, 3);
  return picked.map((c, i) => createCombatant(c, 'E', i, roundBonus));
}

function buildScoutingOmen(enemySquad: ArenaCombatant[], round: number): {
  headline: string;
  detail: string;
  primaryTribe: Tribe;
  recommendedCounter: Tribe | null;
} {
  const counts: Partial<Record<Tribe, number>> = {};
  for (const unit of enemySquad) {
    counts[unit.tribe] = (counts[unit.tribe] || 0) + 1;
  }
  const sortedTribes = Object.entries(counts).sort((a, b) => (b[1] || 0) - (a[1] || 0));
  const primaryTribe = (sortedTribes[0]?.[0] || 'No Class') as Tribe;
  const primaryCount = sortedTribes[0]?.[1] || 1;
  const recommendedCounter = TRIBE_WEAK_TO[primaryTribe] || null;

  const tribeHint =
    primaryCount >= 2
      ? `Heavy ${TRIBE_ICONS[primaryTribe]} ${primaryTribe} brood (${primaryCount}/3 vessels)`
      : `Mixed brood led by ${TRIBE_ICONS[primaryTribe]} ${primaryTribe} (${enemySquad[0].name})`;

  const counterHint = recommendedCounter
    ? `Bring ${TRIBE_ICONS[recommendedCounter]} ${recommendedCounter} for 1.5x advantage.`
    : 'Neutral or Eldritch vessels recommended.';

  return {
    headline: round === 7 ? 'OMEN OF THE PIT SOVEREIGN' : `BOUT ${round} SCOUTING OMEN`,
    detail: `${tribeHint}. ${counterHint}`,
    primaryTribe,
    recommendedCounter,
  };
}

function stageFactor(stage: number): number {
  return stage >= 0 ? (2 + stage) / 2 : 2 / (2 + Math.abs(stage));
}

interface FloatingPop {
  id: number;
  side: 'P' | 'E';
  text: string;
  color: string;
}

type FactoryPhase = 'RENTAL' | 'BATTLE' | 'SWAP' | 'STREAK_END';

export default function CreatureArenaScreen({ onExit }: CreatureArenaScreenProps) {
  const [musicVol, setMusicVol] = useState<number>(() => (typeof ChiptuneAudio.musicVolume === 'number' ? ChiptuneAudio.musicVolume : 0.3));
  const [sfxVol, setSfxVol] = useState<number>(() => (typeof ChiptuneAudio.sfxVolume === 'number' ? ChiptuneAudio.sfxVolume : 0.5));
  const eligiblePool = useMemo(() => {
    const seen = new Set<string>();
    const combined: CardDef[] = [];
    for (const c of [...MAIN_DECK_POOL, ...BOSS_EXCLUSIVE_CARDS]) {
      if (!c || (c as any).isTerrain || (c as any).isMassive || c.name === 'BLOOD MOON' || !c.name || (c.health || 0) < 1) continue;
      if (c.isSacrifice && !isLegendaryCreature(c)) continue;
      if (seen.has(c.name)) continue;
      seen.add(c.name);
      combined.push(c);
    }
    return combined;
  }, []);

  const [inspectEnemyAbility, setInspectEnemyAbility] = useState<boolean>(false);
  const [phase, setPhase] = useState<FactoryPhase>('RENTAL');
  const [round, setRound] = useState<number>(1);
  const [swapsMade, setSwapsMade] = useState<number>(0);

  const rollRentalSelection = useCallback((pool: CardDef[]) => {
    const normals = pool.filter((c) => !isLegendaryCreature(c)).sort(() => Math.random() - 0.5);
    const legendaries = pool.filter((c) => isLegendaryCreature(c)).sort(() => Math.random() - 0.5);
    const featuredLegend = legendaries.slice(0, 1);
    const fillerNormals = normals.slice(0, 6 - featuredLegend.length);
    return [...fillerNormals, ...featuredLegend].sort(() => Math.random() - 0.5);
  }, []);

  const [rentalPool, setRentalPool] = useState<CardDef[]>(() =>
    rollRentalSelection(eligiblePool)
  );
  const [rentalSelected, setRentalSelected] = useState<CardDef[]>([]);

  const [playerSquad, setPlayerSquad] = useState<ArenaCombatant[]>([]);
  const [enemySquad, setEnemySquad] = useState<ArenaCombatant[]>(() =>
    generateEnemySquadForRound(1, eligiblePool)
  );
  const [playerIdx, setPlayerIdx] = useState<number>(0);
  const [enemyIdx, setEnemyIdx] = useState<number>(0);

  const [swapGiveIdx, setSwapGiveIdx] = useState<number | null>(null);
  const [swapTakeIdx, setSwapTakeIdx] = useState<number | null>(null);

  const [busy, setBusy] = useState<boolean>(false);
  const [mustSwitch, setMustSwitch] = useState<boolean>(false);
  const [streakResult, setStreakResult] = useState<'VICTORY' | 'DEFEAT' | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([
    'Choose 3 Level 50 rental vessels from the altar slab.',
  ]);
  const [activeVfx, setActiveVfx] = useState<{
    side: 'P' | 'E';
    targetSide: 'P' | 'E';
    category: MoveCategory;
    moveType: Tribe;
  } | null>(null);
  const [hurtState, setHurtState] = useState<{
    side: 'P' | 'E';
    kind: 'HIT' | 'DRAIN' | 'DEBUFF';
  } | null>(null);
  const [pops, setPops] = useState<FloatingPop[]>([]);
  const [showTypeChart, setShowTypeChart] = useState<boolean>(false);
  const [confirmExit, setConfirmExit] = useState<boolean>(false);

  const pushLog = useCallback((line: string) => {
    setBattleLog((prev) => [line, ...prev].slice(0, 6));
  }, []);

  const spawnPop = useCallback((side: 'P' | 'E', text: string, color: string) => {
    const id = Date.now() + Math.random();
    setPops((prev) => [...prev, { id, side, text, color }]);
    setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 1150);
  }, []);

  useEffect(() => {
    try {
      if (phase === 'BATTLE') {
        if (round >= 7) {
          if (ChiptuneAudio.currentTrack !== 'arena') {
            ChiptuneAudio.playArena(1.0);
          }
        } else if (ChiptuneAudio.currentTrack !== 'arena-bout') {
          ChiptuneAudio.playArenaBout?.(1.0);
        }
      } else if (ChiptuneAudio.currentTrack !== 'victory') {
        ChiptuneAudio.playVictory?.(1.0);
      }
    } catch {}
  }, [phase, round]);

  useEffect(() => {
    return () => {
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (showTypeChart) {
          setShowTypeChart(false);
        } else if (confirmExit) {
          setConfirmExit(false);
        } else if (phase === 'STREAK_END') {
          onExit();
        } else {
          setMusicVol(ChiptuneAudio.musicVolume ?? 0.3); setSfxVol(ChiptuneAudio.sfxVolume ?? 0.5); setConfirmExit(true);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showTypeChart, confirmExit, phase, onExit]);

  // Trigger entry passive abilities whenever a new active pair enters the pit
  const applyEntryAbilities = useCallback(
    (pUnit: ArenaCombatant, eUnit: ArenaCombatant) => {
      const pCopy = { ...pUnit };
      const eCopy = { ...eUnit };
      const notes: string[] = [];

      if (pCopy.ability.id === 'ALPHA_PRESENCE' && pCopy.atkStage === 0) {
        pCopy.atkStage = 1;
        notes.push(`${pCopy.name}'s ${pCopy.ability.name} raised ATK!`);
      } else if (pCopy.ability.id === 'ARCANE_SURGE' && pCopy.spAtkStage === 0) {
        pCopy.spAtkStage = 1;
        notes.push(`${pCopy.name}'s ${pCopy.ability.name} raised Sp.ATK!`);
      } else if (pCopy.ability.id === 'EVASIVE_INSTINCT' && pCopy.defStage === 0) {
        pCopy.defStage = 1;
        notes.push(`${pCopy.name}'s ${pCopy.ability.name} raised DEF!`);
      } else if (pCopy.ability.id === 'NOXIOUS_AURA') {
        eCopy.atkStage = Math.max(-6, eCopy.atkStage - 1);
        notes.push(`${pCopy.name}'s ${pCopy.ability.name} lowered ${eCopy.name}'s ATK!`);
      }

      if (eCopy.ability.id === 'ALPHA_PRESENCE' && eCopy.atkStage === 0) {
        eCopy.atkStage = 1;
        notes.push(`${eCopy.name}'s ${eCopy.ability.name} raised ATK!`);
      } else if (eCopy.ability.id === 'ARCANE_SURGE' && eCopy.spAtkStage === 0) {
        eCopy.spAtkStage = 1;
        notes.push(`${eCopy.name}'s ${eCopy.ability.name} raised Sp.ATK!`);
      } else if (eCopy.ability.id === 'EVASIVE_INSTINCT' && eCopy.defStage === 0) {
        eCopy.defStage = 1;
        notes.push(`${eCopy.name}'s ${eCopy.ability.name} raised DEF!`);
      } else if (eCopy.ability.id === 'NOXIOUS_AURA') {
        pCopy.atkStage = Math.max(-6, pCopy.atkStage - 1);
        notes.push(`${eCopy.name}'s ${eCopy.ability.name} lowered ${pCopy.name}'s ATK!`);
      }

      return { pCopy, eCopy, notes };
    },
    []
  );

  const resetFactoryStreak = useCallback(() => {
    const nextRentals = rollRentalSelection(eligiblePool);
    const firstEnemy = generateEnemySquadForRound(1, eligiblePool);
    setRound(1);
    setSwapsMade(0);
    setRentalPool(nextRentals);
    setRentalSelected([]);
    setPlayerSquad([]);
    setEnemySquad(firstEnemy);
    setPlayerIdx(0);
    setEnemyIdx(0);
    setSwapGiveIdx(null);
    setSwapTakeIdx(null);
    setBusy(false);
    setMustSwitch(false);
    setStreakResult(null);
    setPops([]);
    setPhase('RENTAL');
    setBattleLog(['Choose 3 Level 50 rental vessels to begin a 7-bout streak.']);
    try {
      playSound('draw');
    } catch {}
  }, [eligiblePool]);

  const confirmRentalSquad = () => {
    if (rentalSelected.length !== 3) return;
    const rawPlayer = rentalSelected.map((c, i) => createCombatant(c, 'P', i));
    const { pCopy, eCopy, notes } = applyEntryAbilities(rawPlayer[0], enemySquad[0]);
    rawPlayer[0] = pCopy;
    const nextEnemy = [...enemySquad];
    nextEnemy[0] = eCopy;

    setPlayerSquad(rawPlayer);
    setEnemySquad(nextEnemy);
    setPlayerIdx(0);
    setEnemyIdx(0);
    setPhase('BATTLE');
    setBattleLog([
      ...notes.reverse(),
      `Bout 1 / 7 — Lv.50 ${pCopy.name} confronts Lv.50 ${eCopy.name}!`,
    ]);
    try {
      playSound('draw');
    } catch {}
  };

  const advanceToNextBout = (updatedPlayerSquad: ArenaCombatant[]) => {
    const nextRound = round + 1;
    const healedPlayer = updatedPlayerSquad.map(restoreCombatant);
    const nextEnemy = generateEnemySquadForRound(nextRound, eligiblePool);
    const { pCopy, eCopy, notes } = applyEntryAbilities(healedPlayer[0], nextEnemy[0]);
    healedPlayer[0] = pCopy;
    nextEnemy[0] = eCopy;

    setRound(nextRound);
    setPlayerSquad(healedPlayer);
    setEnemySquad(nextEnemy);
    setPlayerIdx(0);
    setEnemyIdx(0);
    setSwapGiveIdx(null);
    setSwapTakeIdx(null);
    setMustSwitch(false);
    setBusy(false);
    setPhase('BATTLE');
    setBattleLog([
      ...notes.reverse(),
      `Bout ${nextRound} / 7 — Squad restored! ${pCopy.name} faces ${eCopy.name}.`,
    ]);
    try {
      playSound('draw');
    } catch {}
  };

  const handleConfirmSwap = () => {
    if (swapGiveIdx === null || swapTakeIdx === null) return;
    const takenUnit = enemySquad[swapTakeIdx];
    if (!takenUnit) return;

    const swappedUnit = createCombatant(takenUnit.card, 'P', swapGiveIdx);
    const nextPlayer = playerSquad.map((unit, idx) =>
      idx === swapGiveIdx ? swappedUnit : unit
    );
    setSwapsMade((s) => s + 1);
    try {
      playSound('bone');
    } catch {}
    advanceToNextBout(nextPlayer);
  };

  const pActive = playerSquad[playerIdx];
  const eActive = enemySquad[enemyIdx];

  const executeSingleAction = async (
    actorSide: 'P' | 'E',
    move: ArenaMove,
    pState: ArenaCombatant[],
    eState: ArenaCombatant[],
    pCur: number,
    eCur: number
  ): Promise<{ pNext: ArenaCombatant[]; eNext: ArenaCombatant[] }> => {
    const pArr = pState.map((c) => ({ ...c }));
    const eArr = eState.map((c) => ({ ...c }));
    const actor = actorSide === 'P' ? pArr[pCur] : eArr[eCur];
    const target = actorSide === 'P' ? eArr[eCur] : pArr[pCur];
    const targetSide: 'P' | 'E' = actorSide === 'P' ? 'E' : 'P';

    if (!actor || actor.hp <= 0 || !target || target.hp <= 0) {
      return { pNext: pArr, eNext: eArr };
    }

    actor.movePp = {
      ...actor.movePp,
      [move.id]: Math.max(0, (actor.movePp?.[move.id] ?? 1) - 1),
    };

    setActiveVfx({
      side: actorSide,
      targetSide,
      category: move.category,
      moveType: move.moveType,
    });
    await new Promise((r) => setTimeout(r, move.category === 'MULTI' ? 260 : 210));

    if (move.category === 'BUFF' && move.fx) {
      const fxNotes = applyMoveFx(move.fx, actor, target, 0);
      spawnPop(actorSide, fxNotes.join(' · ') || move.name, '#fde047');
      pushLog(actor.name + ' used ' + move.name + (fxNotes.length ? ' (' + fxNotes.join(', ') + ')' : '') + '.');
      try {
        playSound('bone');
      } catch {}
      await new Promise((r) => setTimeout(r, 320));
      setActiveVfx(null);
      return { pNext: pArr, eNext: eArr };
    }

    if (move.category === 'BUFF') {
      if (move.id === 'mv-canine-util') {
        actor.atkStage = Math.min(6, actor.atkStage + 1);
        actor.spdStage = Math.min(6, actor.spdStage + 1);
        spawnPop(actorSide, '+ATK · +SPD', '#fde047');
        pushLog(`${actor.name} used ${move.name} (+1 ATK, +1 SPD).`);
      } else if (move.id === 'mv-hooved-util') {
        actor.atkStage = Math.min(6, actor.atkStage + 1);
        actor.defStage = Math.min(6, actor.defStage + 1);
        spawnPop(actorSide, '+ATK · +DEF', '#fde047');
        pushLog(`${actor.name} used ${move.name} (+1 ATK, +1 DEF).`);
      } else {
        actor.defStage = Math.min(6, actor.defStage + 1);
        actor.spDefStage = Math.min(6, actor.spDefStage + 1);
        const healAmt = Math.max(10, Math.round(actor.maxHp * 0.15));
        actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
        spawnPop(actorSide, `+${healAmt} HP · +DEF/SpD`, '#86efac');
        pushLog(`${actor.name} used ${move.name} (+1 DEF, +1 Sp.DEF, +${healAmt} HP).`);
      }
      try {
        playSound('bone');
      } catch {}
      await new Promise((r) => setTimeout(r, 320));
      setActiveVfx(null);
      return { pNext: pArr, eNext: eArr };
    }

    // Level 50 Pokémon Damage Calculation
    const { mult: typeMult, label: effLabel } = getMoveEffectiveness(
      move.moveType,
      target.tribe
    );
    const stab =
      move.moveType !== 'No Class' &&
      (move.moveType === actor.tribe || actor.tribe === 'ALL Classes')
        ? 1.25
        : 1.0;

    let abilityPowerMult = 1.0;
    if (actor.ability.id === 'TWIN_FANG') abilityPowerMult *= 1.2;
    if (actor.ability.id === 'TECHNICIAN' && move.power > 0 && move.power <= 60) {
      abilityPowerMult *= 1.35;
    }
    if (actor.ability.id === 'TOXIC_BOOST' && target.poisonTurns > 0) {
      abilityPowerMult *= 1.3;
    }
    if (actor.ability.id === 'FERAL_GRIT' && actor.hp <= actor.maxHp * 0.5) {
      abilityPowerMult *= 1.15;
    }

    const targetMitigation =
      target.ability.id === 'CHITIN_SHELL'
        ? 0.75
        : target.ability.id === 'SHELL_WARD'
          ? 0.85
          : 1.0;

    const isSpecial = move.damageClass === 'SPECIAL';
    const rawAtkStage = isSpecial ? actor.spAtkStage : actor.atkStage;
    const rawDefStage = isSpecial ? target.spDefStage : target.defStage;
    const effAtk = (isSpecial ? actor.spAtk : actor.atk) * stageFactor(rawAtkStage);
    const effDef = (isSpecial ? target.spDef : target.def) * stageFactor(rawDefStage);
    const critAtk = (isSpecial ? actor.spAtk : actor.atk) * stageFactor(Math.max(0, rawAtkStage));
    const critDef = (isSpecial ? target.spDef : target.def) * stageFactor(Math.min(0, rawDefStage));

    const critStage =
      (move.critStage ?? 0) +
      (actor.ability.id === 'KEEN_EYE' ? 1 : 0) +
      (actor.ability.id === 'TOXIC_BOOST' && target.poisonTurns > 0 ? 1 : 0);
    const critChance =
      target.ability.id === 'SHELL_WARD'
        ? 0
        : critStage >= 2
          ? 0.5
          : critStage === 1
            ? 0.25
            : 0.0625;
    const critDmgMult = actor.ability.id === 'DEADEYE' ? 2.0 : 1.5;

    let totalDamage = 0;
    let critCount = 0;

    for (let h = 0; h < Math.max(1, move.hits); h++) {
      const isCrit = Math.random() < critChance;
      if (isCrit) critCount++;
      const atkVal = isCrit ? critAtk : effAtk;
      const defVal = isCrit ? critDef : effDef;
      const baseCalc =
        (((2 * 50) / 5 + 2) * move.power * (atkVal / defVal)) / 50 + 2;
      const roll = 0.88 + Math.random() * 0.12;
      const dmg = Math.max(
        4,
        Math.round(
          baseCalc *
            stab *
            typeMult *
            abilityPowerMult *
            targetMitigation *
            (isCrit ? critDmgMult : 1.0) *
            roll
        )
      );
      totalDamage += dmg;
    }

    let survivedTenacity = false;
    if (
      target.hp - totalDamage <= 0 &&
      target.ability.id === 'UNDYING_TENACITY' &&
      !target.tenacityUsed
    ) {
      target.hp = 1;
      target.tenacityUsed = true;
      survivedTenacity = true;
    } else {
      target.hp = Math.max(0, target.hp - totalDamage);
    }

    setHurtState({
      side: targetSide,
      kind:
        move.category === 'DRAIN'
          ? 'DRAIN'
          : move.category === 'DEBUFF'
            ? 'DEBUFF'
            : 'HIT',
    });
    try {
      playSound(critCount > 0 ? 'heavy_hit' : 'hit');
    } catch {}

    const popColor =
      critCount > 0
        ? '#fde047'
        : typeMult > 1.1
          ? '#fbbf24'
          : typeMult < 0.9
            ? '#94a3b8'
            : '#f87171';
    spawnPop(
      targetSide,
      `${critCount > 0 ? 'CRIT! ' : ''}-${totalDamage}${typeMult !== 1 ? ` (${effLabel})` : ''}`,
      popColor
    );

    const extraNotes: string[] = [];
    if (critCount > 0) {
      extraNotes.push(critCount > 1 ? `CRITICAL ×${critCount}!` : 'CRITICAL HIT!');
    }

    if (move.category === 'DRAIN' || actor.ability.id === 'SANGUINE_FANG') {
      const ratio = move.category === 'DRAIN' ? 0.35 : 0.25;
      const drained = Math.max(4, Math.round(totalDamage * ratio));
      actor.hp = Math.min(actor.maxHp, actor.hp + drained);
      extraNotes.push(`+${drained} HP`);
    }

    if (move.category === 'DEBUFF') {
      if (move.id === 'mv-vermin-util') {
        target.defStage = Math.max(-6, target.defStage - 1);
        extraNotes.push('-1 foe DEF');
      } else if (move.id === 'mv-all-util') {
        target.spAtkStage = Math.max(-6, target.spAtkStage - 1);
        extraNotes.push('-1 foe Sp.ATK');
      } else {
        target.atkStage = Math.max(-6, target.atkStage - 1);
        extraNotes.push('-1 foe ATK');
      }
    }

    if (move.fx) {
      extraNotes.push(...applyMoveFx(move.fx, actor, target, totalDamage));
    }

    if (actor.ability.id === 'VENOMOUS_TOUCH' && target.hp > 0 && target.poisonTurns === 0) {
      target.poisonTurns = 3;
      extraNotes.push('Venom!');
    }

    if (target.ability.id === 'BARBED_HIDE' && totalDamage > 0) {
      const reflect = Math.max(4, Math.round(totalDamage * 0.25));
      actor.hp = Math.max(0, actor.hp - reflect);
      extraNotes.push(`Barbs -${reflect}`);
    }

    if (survivedTenacity) {
      extraNotes.push(`${target.ability.name} endured at 1 HP!`);
    }

    if (target.hp <= 0 && actor.ability.id === 'BLOOD_FRENZY') {
      actor.atkStage = Math.min(6, actor.atkStage + 1);
      extraNotes.push(`${actor.ability.name} +1 ATK`);
    }

    pushLog(
      `${actor.name} used ${move.name} [${getTribeBadge(move.moveType).short}] → ${totalDamage} dmg${
        typeMult !== 1 ? ` (${effLabel})` : ''
      }${extraNotes.length ? ` · ${extraNotes.join(', ')}` : ''}`
    );

    await new Promise((r) => setTimeout(r, 320));
    setHurtState(null);
    setActiveVfx(null);

    return { pNext: pArr, eNext: eArr };
  };

  const resolveEndOfRound = async (
    pState: ArenaCombatant[],
    eState: ArenaCombatant[],
    pCur: number,
    eCur: number
  ) => {
    setPlayerSquad(pState);
    setEnemySquad(eState);
    if ((pState[pCur] && pState[pCur].hp <= 0) || (eState[eCur] && eState[eCur].hp <= 0)) {
      await new Promise((r) => setTimeout(r, 750));
    }
    const pArr = pState.map((c) => ({ ...c }));
    const eArr = eState.map((c) => ({ ...c }));

    for (const [side, unit] of [
      ['P', pArr[pCur]],
      ['E', eArr[eCur]],
    ] as const) {
      if (unit && unit.hp > 0 && unit.poisonTurns > 0) {
        const tick = Math.max(8, Math.round(unit.maxHp * 0.125));
        unit.hp = Math.max(0, unit.hp - tick);
        unit.poisonTurns -= 1;
        spawnPop(side, `-${tick} VENOM`, '#c084fc');
        pushLog(`${unit.name} suffered ${tick} Venom damage.`);
        await new Promise((r) => setTimeout(r, 220));
      }
    }

    if (eArr[eCur].hp <= 0) {
      pushLog(`Enemy ${eArr[eCur].name} fainted!`);
      try {
        playSound('sacrifice');
      } catch {}
      const nextE = eArr.findIndex((c) => c.hp > 0);
      if (nextE === -1) {
        setPlayerSquad(pArr);
        setEnemySquad(eArr);
        setBusy(false);
        try {
          playSound('victory');
        } catch {}
        if (round >= 7) {
          setStreakResult('VICTORY');
          setPhase('STREAK_END');
        } else {
          setSwapGiveIdx(null);
          setSwapTakeIdx(null);
          setPhase('SWAP');
        }
        return;
      }
      const { pCopy, eCopy, notes } = applyEntryAbilities(pArr[pCur], eArr[nextE]);
      pArr[pCur] = pCopy;
      eArr[nextE] = eCopy;
      setEnemyIdx(nextE);
      notes.forEach(pushLog);
      pushLog(`Opponent sent out Lv.50 ${eCopy.name}!`);
    }

    if (pArr[pCur].hp <= 0) {
      pushLog(`Your ${pArr[pCur].name} fainted!`);
      try {
        playSound('sacrifice');
      } catch {}
      const aliveCount = pArr.filter((c) => c.hp > 0).length;
      if (aliveCount === 0) {
        setPlayerSquad(pArr);
        setEnemySquad(eArr);
        setBusy(false);
        setStreakResult('DEFEAT');
        setPhase('STREAK_END');
        try {
          playSound('defeat');
        } catch {}
        return;
      }
      setPlayerSquad(pArr);
      setEnemySquad(eArr);
      setMustSwitch(true);
      setBusy(false);
      return;
    }

    setPlayerSquad(pArr);
    setEnemySquad(eArr);
    setBusy(false);
  };

  const getEffectiveSpeed = (unit: ArenaCombatant): number => {
    const abilityMult = unit.ability.id === 'GALE_STRIDE' ? 1.3 : 1.0;
    return unit.spd * stageFactor(unit.spdStage) * abilityMult;
  };

  const handlePlayerMove = async (move: ArenaMove) => {
    if (phase !== 'BATTLE' || busy || mustSwitch || !pActive || !eActive) return;
    if ((pActive.movePp?.[move.id] ?? 1) <= 0) return;
    setBusy(true);

    const smartness = Math.min(0.95, 0.4 + round * 0.08);
    const scoreMoveForAi = (mv: ArenaMove) => {
      if (mv.power <= 0) return 1.02;
      const typeEff = getMoveEffectiveness(mv.moveType, pActive.tribe).mult;
      const statRatio =
        mv.damageClass === 'SPECIAL'
          ? (eActive.spAtk * stageFactor(eActive.spAtkStage)) /
            Math.max(1, pActive.spDef * stageFactor(pActive.spDefStage))
          : (eActive.atk * stageFactor(eActive.atkStage)) /
            Math.max(1, pActive.def * stageFactor(pActive.defStage));
      return typeEff * Math.min(1.4, Math.max(0.7, statRatio));
    };

    const enemyPool = eActive.moves.filter((m) => (eActive.movePp?.[m.id] ?? 1) > 0);
    const enemyMove = [...(enemyPool.length ? enemyPool : eActive.moves)].sort((a, b) => {
      const noise = (Math.random() - 0.5) * (1 - smartness) * 1.25;
      return scoreMoveForAi(b) - scoreMoveForAi(a) + noise;
    })[0];

    const playerFirst =
      move.priority && !enemyMove.priority
        ? true
        : !move.priority && enemyMove.priority
          ? false
          : getEffectiveSpeed(pActive) >= getEffectiveSpeed(eActive);

    let state = { pNext: playerSquad, eNext: enemySquad };

    if (playerFirst) {
      state = await executeSingleAction('P', move, state.pNext, state.eNext, playerIdx, enemyIdx);
      setPlayerSquad(state.pNext);
      setEnemySquad(state.eNext);
      if (state.eNext[enemyIdx].hp > 0 && state.pNext[playerIdx].hp > 0) {
        state = await executeSingleAction('E', enemyMove, state.pNext, state.eNext, playerIdx, enemyIdx);
      }
    } else {
      state = await executeSingleAction('E', enemyMove, state.pNext, state.eNext, playerIdx, enemyIdx);
      setPlayerSquad(state.pNext);
      setEnemySquad(state.eNext);
      if (state.pNext[playerIdx].hp > 0 && state.eNext[enemyIdx].hp > 0) {
        state = await executeSingleAction('P', move, state.pNext, state.eNext, playerIdx, enemyIdx);
      }
    }

    await resolveEndOfRound(state.pNext, state.eNext, playerIdx, enemyIdx);
  };

  const handleSwitchCreature = async (newIdx: number) => {
    if (phase !== 'BATTLE' || busy || newIdx === playerIdx) return;
    const candidate = playerSquad[newIdx];
    if (!candidate || candidate.hp <= 0) return;

    const nextPlayerSquad = [...playerSquad];
    const nextEnemySquad = [...enemySquad];
    const outgoing = nextPlayerSquad[playerIdx];
    if (outgoing) {
      nextPlayerSquad[playerIdx] = { ...outgoing, atkStage: 0, defStage: 0, spAtkStage: 0, spDefStage: 0, spdStage: 0 };
    }
    const { pCopy, eCopy, notes } = applyEntryAbilities(candidate, nextEnemySquad[enemyIdx]);
    nextPlayerSquad[newIdx] = pCopy;
    nextEnemySquad[enemyIdx] = eCopy;

    setPlayerSquad(nextPlayerSquad);
    setEnemySquad(nextEnemySquad);
    setPlayerIdx(newIdx);
    notes.forEach(pushLog);
    pushLog(`You sent out Lv.50 ${pCopy.name}!`);
    try {
      playSound('draw');
    } catch {}

    if (mustSwitch) {
      setMustSwitch(false);
      return;
    }

    setBusy(true);
    const replyPool = eCopy.moves.filter((m) => (eCopy.movePp?.[m.id] ?? 1) > 0);
    const replySrc = replyPool.length ? replyPool : eCopy.moves;
    const enemyMove = replySrc[Math.floor(Math.random() * replySrc.length)];
    const state = await executeSingleAction('E', enemyMove, nextPlayerSquad, nextEnemySquad, newIdx, enemyIdx);
    await resolveEndOfRound(state.pNext, state.eNext, newIdx, enemyIdx);
  };

  const omen = useMemo(() => buildScoutingOmen(enemySquad, round), [enemySquad, round]);

  const pFootGap = useFootGap(pActive ? getCardArtUrl(pActive.card) : undefined);
  const eFootGap = useFootGap(eActive ? getCardArtUrl(eActive.card) : undefined);
  const playerFacingFlip = pActive && isLeftFacingCard(pActive.card.name) ? 'scale-x-[-1]' : '';
  const enemyFacingFlip = eActive && !isLeftFacingCard(eActive.card.name) ? 'scale-x-[-1]' : '';

  return (
    <div className="relative w-full h-full bg-[#090506] text-[#f2e8d5] font-mono select-none overflow-hidden flex flex-col">
      <style>{`
        @keyframes arenaDamagePop {
          0% { opacity: 0; transform: translateY(10px) scale(0.72); }
          18% { opacity: 1; transform: translateY(-4px) scale(1.14); }
          75% { opacity: 1; transform: translateY(-16px) scale(1); }
          100% { opacity: 0; transform: translateY(-26px) scale(0.95); }
        }
        @keyframes arenaMultiJab {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(22px, -8px) scale(1.06); }
          40% { transform: translate(4px, -2px) scale(1.02); }
          65% { transform: translate(26px, -10px) scale(1.08); }
          85% { transform: translate(6px, -3px); }
        }
        @keyframes arenaMultiJabEnemy {
          0%, 100% { transform: translate(0, 0); }
          20% { transform: translate(-22px, 8px) scale(1.06); }
          40% { transform: translate(-4px, 2px) scale(1.02); }
          65% { transform: translate(-26px, 10px) scale(1.08); }
          85% { transform: translate(-6px, 3px); }
        }
        @keyframes arenaBuffPulse {
          0% { transform: translateY(0) scale(1); filter: brightness(1); }
          45% { transform: translateY(-12px) scale(1.08); filter: brightness(1.45) drop-shadow(0 0 18px rgba(250,204,21,0.85)); }
          100% { transform: translateY(0) scale(1); filter: brightness(1); }
        }
        @keyframes arenaSlashSweep {
          0% { opacity: 0; transform: scale(0.6) rotate(-18deg); }
          35% { opacity: 1; transform: scale(1.08) rotate(0deg); }
          100% { opacity: 0; transform: scale(1.2) rotate(8deg); }
        }
        @keyframes arenaRingExpand {
          0% { opacity: 0.9; transform: scale(0.45); }
          100% { opacity: 0; transform: scale(1.55); }
        }
        @keyframes arenaSummon {
          0% { opacity: 0; transform: translateY(-46px) scale(1.18); filter: brightness(2.4); }
          60% { opacity: 1; transform: translateY(6px) scale(0.98); filter: brightness(1.3); }
          100% { opacity: 1; transform: translateY(0) scale(1); filter: brightness(1); }
        }
        @keyframes arenaFaint {
          0% { opacity: 1; transform: translateY(0) scale(1); filter: brightness(1); }
          30% { opacity: 1; filter: brightness(2) grayscale(0.4); }
          100% { opacity: 0; transform: translateY(28px) scale(0.82); filter: brightness(0.5) grayscale(1); }
        }
        @keyframes arenaBanner {
          0% { opacity: 0; transform: translateX(-70px); letter-spacing: 0.5em; }
          18% { opacity: 1; transform: translateX(0); letter-spacing: 0.22em; }
          78% { opacity: 1; transform: translateX(0); }
          100% { opacity: 0; transform: translateX(70px); }
        }
        @keyframes arenaIdle {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.03); }
        }
      `}</style>
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `url(${getBackgroundUrl(round >= 7 ? 'finalboss' : `battle${((round - 1) % 4) + 1}`)})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(107,15,18,0.30) 0%, rgba(29,4,5,0.55) 55%, rgba(6,3,4,0.85) 100%)',
        }}
      />

      {phase === 'BATTLE' && (
        <div
          key={`bout-${round}`}
          className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center"
          style={{ animation: 'arenaBanner 1.6s ease-out forwards' }}
        >
          <div className="px-10 py-3 bg-[#0b0607]/85 border-y-2 border-[#b08749]/85 font-['Cinzel',_serif] text-3xl font-black uppercase tracking-[0.22em] text-[#f5e6c8]">
            Bout {round}
          </div>
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-4 py-1.5 bg-[#0d0708]/94 border-b border-[#4a2628]/85 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0">
            <div className="text-[10px] uppercase tracking-[0.16em] text-red-400/90 whitespace-nowrap">
              Battle Factory · Lv.50 · Bout {round}/7 · Trades {swapsMade}
            </div>
            <h2 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.16em] text-[#f5e6c8] leading-tight">
              Sacrificial Pit
            </h2>
          </div>

          {/* Always-Visible 6-Tribe Advantage Cycle Strip */}
          <div className="flex items-center gap-0.5 px-2 py-0.5 bg-[#140a0b] border border-[#4a282a] text-[10px] shrink-0">
            <span className="text-[10px] uppercase tracking-wider text-[#b89f82] mr-0.5">
              1.5x:
            </span>
            {WHEEL_ORDER.map((tr, i) => {
              const isPlayer = pActive?.tribe === tr;
              const isEnemy = eActive?.tribe === tr;
              return (
                <React.Fragment key={tr}>
                  <span
                    className={`px-1 py-0.5 border text-[10px] font-bold whitespace-nowrap ${
                      isPlayer
                        ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                        : isEnemy
                          ? 'bg-red-950/90 border-red-400 text-red-200'
                          : 'border-transparent text-[#d6c5ad]'
                    }`}
                  >
                    {TRIBE_ICONS[tr]} {tr}
                  </span>
                  {i < WHEEL_ORDER.length - 1 && (
                    <span className="text-amber-400/85 font-bold">›</span>
                  )}
                </React.Fragment>
              );
            })}
            <span className="text-amber-400/85 font-bold">›</span>
            <span>{TRIBE_ICONS.Canine}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowTypeChart(true)}
            className="px-2.5 py-1 bg-[#1b120d] hover:bg-[#2a1c14] border border-[#b08749]/85 hover:border-[#f4d78b] text-[11px] whitespace-nowrap font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em] text-[#f3dfb8] cursor-pointer"
          >
            Type Wheel
          </button>
          <button
            type="button"
            onClick={resetFactoryStreak}
            className="px-2.5 py-1 bg-[#190c0e] hover:bg-[#291316] border border-red-900/80 hover:border-red-500 text-[11px] whitespace-nowrap font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em] text-red-200 cursor-pointer"
          >
            New Run
          </button>
          <button
            type="button"
            onClick={() => (phase === 'STREAK_END' ? onExit() : setConfirmExit(true))}
            className="px-2.5 py-1 bg-[#110c0e] hover:bg-[#1e1518] border border-stone-700 hover:border-stone-400 text-[11px] whitespace-nowrap font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em] text-stone-300 hover:text-white cursor-pointer"
          >
            Altar [ESC]
          </button>
        </div>
      </div>

      {/* =====================================================================
          PHASE 1: 6-PICK-3 RENTAL DRAFT + PRE-BOUT SCOUTING OMEN
         ===================================================================== */}
      {phase === 'RENTAL' && (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-between px-6 py-2.5 gap-2.5">
          <div className="w-full max-w-7xl px-5 py-2 bg-[#12090b]/92 border border-[#7c5c3e]/85 shadow-[0_10px_28px_rgba(0,0,0,0.9)] flex items-center justify-between gap-4 shrink-0">
            <div>
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.24em] text-[#e2be7d]">
                ◆ {omen.headline} ◆
              </div>
              <div className="text-[13px] text-[#e5d5bc] mt-0.5">{omen.detail}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-[11px] uppercase tracking-[0.2em] text-[#9e8a74]">
                Level 50 Rentals
              </div>
              <div className="font-['Cinzel',_serif] text-xl font-black text-[#fef0c7]">
                {rentalSelected.length} / 3 Chosen
              </div>
            </div>
          </div>

          <div className="w-full max-w-7xl grid grid-cols-3 gap-3 my-auto">
            {rentalPool.map((card, idx) => {
              const chosenIdx = rentalSelected.indexOf(card);
              const isChosen = chosenIdx !== -1;
              const tribe = resolveArenaTribe(card);
              const badge = getTribeBadge(tribe);
              const stats = computeLevel50Stats(card);
              const ability = resolvePassiveAbility(card, tribe);
              const previewMoves = buildMovesForCard(card, tribe);
              const isCounter = omen.recommendedCounter === tribe;
              const isLeg = isLegendaryCreature(card);

              return (
                <button
                  key={`rental-${card.name}-${idx}`}
                  type="button"
                  onClick={() => {
                    try {
                      playSound('bone');
                    } catch {}
                    if (isChosen) {
                      setRentalSelected((prev) => prev.filter((c) => c !== card));
                    } else if (rentalSelected.length < 3) {
                      setRentalSelected((prev) => [...prev, card]);
                    }
                  }}
                  className={`p-3 border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isChosen
                      ? 'bg-[#281512] border-[#f4d78b] shadow-[0_0_20px_rgba(244,215,139,0.22)]'
                      : isLeg
                        ? 'bg-gradient-to-b from-[#21150d] to-[#120a0b] hover:from-[#2c1c11] hover:to-[#1a0e10] border-amber-500/80 shadow-[0_0_16px_rgba(245,158,11,0.16)]'
                        : 'bg-[#110a0c]/92 hover:bg-[#1c1013] border-[#4a2b2e]'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-2.5">
                      <img
                        src={getCardArtUrl(card)}
                        alt={card.name}
                        className="w-14 h-14 object-contain [image-rendering:pixelated] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`font-['Cinzel',_serif] text-sm font-black truncate ${isLeg ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                            {isLeg ? '★ ' : ''}{getCardDisplayName(card.name)}
                          </span>
                          <span className="text-xs font-bold text-amber-300 shrink-0">
                            {isChosen ? `#${chosenIdx + 1}` : 'Lv.50'}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span
                            className={`px-2 py-0.5 border text-[10.5px] font-bold uppercase tracking-wider ${badge.pill}`}
                          >
                            {TRIBE_ICONS[tribe]} {badge.short}
                          </span>
                          {isLeg && (
                            <span className="px-2 py-0.5 bg-gradient-to-r from-amber-950 to-yellow-950 border border-amber-400 text-[10px] font-black uppercase tracking-wider text-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.3)]">
                              ★ Legendary
                            </span>
                          )}
                          {isCounter && (
                            <span className="px-2 py-0.5 bg-amber-950/90 border border-amber-400 text-[10px] font-bold uppercase text-amber-200">
                              1.5x Counter
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 text-[11px] text-[#e5d5bc] font-bold">
                          HP {stats.maxHp} · ATK {stats.atk} · DEF {stats.def} · SpA {stats.spAtk} · SpD {stats.spDef} · SPD {stats.spd}
                        </div>
                      </div>
                    </div>

                    {/* Passive Ability Plaque */}
                    <div className="mt-2 px-2.5 py-1 bg-[#180e10] border border-[#543438]/80">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#f4d78b]">
                        ✦ Ability: {ability.name}
                      </div>
                      <div className="text-[10.5px] text-[#bfa992] leading-snug">
                        {ability.desc}
                      </div>
                    </div>
                  </div>

                  {/* 4 Typed Moves Preview */}
                  <div className="mt-2 pt-1.5 border-t border-[#361e20] grid grid-cols-2 gap-1.5">
                    {previewMoves.map((mv) => {
                      const mvBadge = getTribeBadge(mv.moveType);
                      const clsMeta = DAMAGE_CLASS_META[mv.damageClass];
                      return (
                        <div
                          key={mv.id}
                          className="text-[11px] font-medium text-[#e6d7c1] px-1.5 py-1 bg-[#0a0607]/85 border border-[#2a1719] flex items-center justify-between gap-1 min-w-0"
                        >
                          <span className="truncate" title={mv.name}>{mv.name}</span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <span className={`px-1 border text-[8.5px] font-bold tracking-tighter ${clsMeta.badgeCls}`}>
                              {mv.damageClass === 'PHYSICAL'
                                ? 'PHYS'
                                : mv.damageClass === 'SPECIAL'
                                  ? 'SPEC'
                                  : 'STAT'}
                            </span>
                            <span className={`px-1 border text-[8.5px] tracking-tighter ${mvBadge.pill}`}>
                              {mvBadge.short.slice(0, 3)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={rentalSelected.length !== 3}
            onClick={confirmRentalSquad}
            className="px-9 py-2.5 shrink-0 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] disabled:opacity-35 border-2 border-[#c49a5c] font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.22em] text-[#fef0c7] cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.9)]"
          >
            Enter Bout 1 With Selected Trio
          </button>
        </div>
      )}

      {/* =====================================================================
          PHASE 2: LEVEL 50 3V3 PIT BATTLE STAGE
         ===================================================================== */}
      {phase === 'BATTLE' && (
        <>
          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between px-10 py-2">
            {/* TOP ROW: Opponent Status Box (Left) + Opponent Sprite (Right) */}
            <div className="flex items-start justify-between gap-6">
              {eActive && (
                <div className="w-[475px] p-4 bg-[#11090a]/92 border-2 border-[#5e2c30]/85 shadow-[0_10px_28px_rgba(0,0,0,0.9)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.14em] truncate ${eActive.isLegendary ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                        {round === 7 ? '👑 ' : eActive.isLegendary ? '★ ' : ''}
                        {eActive.name}
                      </span>
                      {eActive.isLegendary && (
                        <span className="px-2 py-0.5 bg-amber-950/90 border border-amber-400 text-[10px] font-black uppercase tracking-wider text-amber-200 shrink-0">
                          ★ Legendary
                        </span>
                      )}
                      <span className="text-xs font-bold text-red-300 shrink-0">
                        Lv.{eActive.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {enemySquad.map((c, idx) => (
                        <span
                          key={c.uid}
                          className={`w-2.5 h-2.5 rotate-45 border ${
                            c.hp <= 0
                              ? 'bg-stone-900 border-stone-700'
                              : idx === enemyIdx
                                ? 'bg-red-500 border-red-200'
                                : 'bg-red-950 border-red-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Enemy Tribe Badge + Matchup Reference */}
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 border text-xs font-bold uppercase tracking-wider ${getTribeBadge(eActive.tribe).pill}`}
                    >
                      {TRIBE_ICONS[eActive.tribe]} {getTribeBadge(eActive.tribe).short}
                    </span>

                    <div className="flex items-center gap-1.5 text-[11px]">
                      {TRIBE_WEAK_TO[eActive.tribe] && (
                        <span className="px-1.5 py-0.5 bg-amber-950/75 border border-amber-700/70 text-amber-200">
                          Weak to: {TRIBE_ICONS[TRIBE_WEAK_TO[eActive.tribe]!]}{' '}
                          {TRIBE_WEAK_TO[eActive.tribe]} (1.5x)
                        </span>
                      )}
                      {TRIBE_BEATS[eActive.tribe] && (
                        <span className="px-1.5 py-0.5 bg-stone-900/90 border border-stone-700 text-stone-300">
                          Beats: {TRIBE_ICONS[TRIBE_BEATS[eActive.tribe]!]}{' '}
                          {TRIBE_BEATS[eActive.tribe]}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* HP Runnel */}
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-3.5 bg-[#1a0b0c] border border-[#4a2326] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.max(0, (eActive.hp / eActive.maxHp) * 100)}%`,
                          background:
                            eActive.hp / eActive.maxHp > 0.5
                              ? 'linear-gradient(90deg, #991b1b, #ef4444)'
                              : eActive.hp / eActive.maxHp > 0.25
                                ? 'linear-gradient(90deg, #b45309, #f59e0b)'
                                : 'linear-gradient(90deg, #7f1d1d, #f87171)',
                        }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#f5e6c8] shrink-0">
                      {eActive.hp} / {eActive.maxHp}
                    </span>
                  </div>

                  {/* Stats + Passive Ability + Active Stages */}
                  <div className="mt-2 flex items-center justify-between text-xs text-[#bfa992]">
                    <span>
                      ATK {eActive.atk} · DEF {eActive.def} · SpA {eActive.spAtk} · SpD {eActive.spDef} · SPD {eActive.spd}
                    </span>
                    <div className="relative inline-block">
                      <button
                        type="button"
                        onClick={() => setInspectEnemyAbility((v) => !v)}
                        onMouseEnter={() => setInspectEnemyAbility(true)}
                        onMouseLeave={() => setInspectEnemyAbility(false)}
                        className="px-1.5 py-0.5 bg-[#1a0d0f] hover:bg-[#2a1316] border border-red-800/75 hover:border-red-400 text-red-300 font-bold cursor-pointer transition-colors"
                      >
                        ✦ {eActive.ability.name}
                      </button>
                      {inspectEnemyAbility && (
                        <div className="absolute right-0 top-full mt-1.5 z-50 w-64 p-2.5 bg-[#12090b]/98 border border-[#9e4747] shadow-[0_12px_28px_rgba(0,0,0,0.95)] text-left pointer-events-none">
                          <div className="flex items-center justify-between text-[10px] font-['Cinzel',_serif] font-black uppercase tracking-wider text-red-300">
                            <span>✦ {eActive.ability.name}</span>
                            {eActive.ability.sigilSource && (
                              <span className="text-[9px] text-[#bfa992] font-mono">
                                [{eActive.ability.sigilSource}]
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[11px] text-[#f2e8d5] leading-snug">
                            {eActive.ability.desc}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {(eActive.atkStage !== 0 ||
                    eActive.defStage !== 0 ||
                    eActive.spAtkStage !== 0 ||
                    eActive.spDefStage !== 0 ||
                    eActive.spdStage !== 0 ||
                    eActive.poisonTurns > 0) && (
                    <div className="mt-1.5 flex flex-wrap gap-1 text-[8.5px] uppercase tracking-wider">
                      {eActive.atkStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1113] border border-amber-700/60 text-amber-300">
                          ATK {eActive.atkStage > 0 ? `+${eActive.atkStage}` : eActive.atkStage}
                        </span>
                      )}
                      {eActive.defStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1113] border border-sky-700/60 text-sky-300">
                          DEF {eActive.defStage > 0 ? `+${eActive.defStage}` : eActive.defStage}
                        </span>
                      )}
                      {eActive.spAtkStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1113] border border-indigo-600/70 text-indigo-300">
                          SpA {eActive.spAtkStage > 0 ? `+${eActive.spAtkStage}` : eActive.spAtkStage}
                        </span>
                      )}
                      {eActive.spDefStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1113] border border-violet-600/70 text-violet-300">
                          SpD {eActive.spDefStage > 0 ? `+${eActive.spDefStage}` : eActive.spDefStage}
                        </span>
                      )}
                      {eActive.spdStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1113] border border-emerald-700/60 text-emerald-300">
                          SPD {eActive.spdStage > 0 ? `+${eActive.spdStage}` : eActive.spdStage}
                        </span>
                      )}
                      {eActive.poisonTurns > 0 && (
                        <span className="px-1.5 py-0.5 bg-purple-950/80 border border-purple-500/70 text-purple-200">
                          VENOM ({eActive.poisonTurns})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Opponent Sprite Plinth (Top-Right) */}
              {eActive && (
                <div className="relative flex flex-col items-center justify-center mr-12 mt-1">
                  {/* Enlarged, Lowered Floating Damage / Status Callouts */}
                  {pops
                    .filter((p) => p.side === 'E')
                    .map((p) => (
                      <div
                        key={p.id}
                        style={{
                          color: p.color,
                          animation: 'arenaDamagePop 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                          textShadow:
                            '0 3px 0 #000, 0 -2px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 6px 16px rgba(0,0,0,0.98)',
                        }}
                        className="absolute top-11 z-30 whitespace-nowrap font-['Cinzel',_serif] text-2xl sm:text-[26px] font-black uppercase tracking-wide pointer-events-none"
                      >
                        {p.text}
                      </div>
                    ))}

                  {/* Buff Aura Ring on Enemy */}
                  {activeVfx?.side === 'E' && activeVfx.category === 'BUFF' && (
                    <div
                      style={{ animation: 'arenaRingExpand 0.55s ease-out forwards' }}
                      className="pointer-events-none absolute inset-2 z-20 rounded-full border-2 border-amber-300/90 shadow-[0_0_24px_rgba(250,204,21,0.7)]"
                    />
                  )}

                  {/* Hit / Multi / Drain / Debuff Impact Overlay on Enemy */}
                  {hurtState?.side === 'E' && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                      {hurtState.kind === 'DEBUFF' ? (
                        <div
                          style={{ animation: 'arenaRingExpand 0.5s ease-out forwards' }}
                          className="w-36 h-36 rounded-full border-4 border-purple-400/90 bg-purple-900/25 shadow-[0_0_28px_rgba(168,85,247,0.85)]"
                        />
                      ) : hurtState.kind === 'DRAIN' ? (
                        <div
                          style={{ animation: 'arenaRingExpand 0.5s ease-out forwards' }}
                          className="w-36 h-36 rounded-full border-4 border-red-500 bg-red-950/35 shadow-[0_0_28px_rgba(239,68,68,0.9)]"
                        />
                      ) : activeVfx?.category === 'MULTI' ? (
                        <svg
                          viewBox="0 0 120 120"
                          className="w-36 h-36"
                          style={{ animation: 'arenaSlashSweep 0.36s ease-out forwards' }}
                        >
                          <line x1="18" y1="24" x2="96" y2="82" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
                          <line x1="26" y1="54" x2="104" y2="104" stroke="#f87171" strokeWidth="5" strokeLinecap="round" />
                          <line x1="92" y1="20" x2="24" y2="96" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 120 120"
                          className="w-36 h-36"
                          style={{ animation: 'arenaSlashSweep 0.34s ease-out forwards' }}
                        >
                          <path
                            d="M 16 98 Q 60 52 104 20"
                            fill="none"
                            stroke="#fef2f2"
                            strokeWidth="6"
                            strokeLinecap="round"
                          />
                          <path
                            d="M 24 106 Q 66 60 108 30"
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </div>
                  )}

                  <div
                    style={
                      activeVfx?.side === 'E' && activeVfx.category === 'MULTI'
                        ? { animation: 'arenaMultiJabEnemy 0.32s ease-in-out' }
                        : activeVfx?.side === 'E' && activeVfx.category === 'BUFF'
                          ? { animation: 'arenaBuffPulse 0.5s ease-out' }
                          : undefined
                    }
                    className={`transition-transform duration-150 ${
                      activeVfx?.side === 'E' &&
                      (activeVfx.category === 'STRIKE' || activeVfx.category === 'DRAIN')
                        ? '-translate-x-12 translate-y-4 scale-105'
                        : activeVfx?.side === 'E' && activeVfx.category === 'DEBUFF'
                          ? '-translate-x-4 translate-y-2'
                          : ''
                    } ${
                      hurtState?.side === 'E'
                        ? hurtState.kind === 'DEBUFF'
                          ? 'translate-y-2 hue-rotate-60 brightness-125'
                          : hurtState.kind === 'DRAIN'
                            ? 'translate-x-2 sepia saturate-200 brightness-125'
                            : 'brightness-200 contrast-150 translate-x-4 -rotate-3'
                        : ''
                    }`}
                  >
                    <div key={eActive.uid} style={{ position: 'relative', top: eFootGap, animation: eActive.hp > 0 ? 'arenaSummon 0.55s ease-out' : 'arenaFaint 0.65s ease-in forwards' }}>
<div style={{ transformOrigin: '50% 100%', animation: eActive.hp > 0 ? 'arenaIdle 3.7s ease-in-out -1.4s infinite' : undefined }}>
<img
                      src={getCardArtUrl(eActive.card)}
                      alt={eActive.name}
                      draggable={false}
                      className={`w-52 h-52 object-contain [image-rendering:pixelated] ${enemyFacingFlip}`}
                      style={{
                        filter:
                          'drop-shadow(0 12px 18px rgba(0,0,0,0.95)) drop-shadow(0 0 8px rgba(220,38,38,0.28))',
                      }}
                    />
</div>
</div>
                  </div>
                  <div className="w-60 h-7 -mt-3 rounded-[100%] bg-gradient-to-b from-[#2b2427] to-[#120e10] border border-[#54464b]/80 shadow-[0_10px_24px_rgba(0,0,0,0.95)]" />
                </div>
              )}
            </div>

            {/* BOTTOM ROW: Player Sprite (Left) + Player Status Box (Right) */}
            <div className="flex items-end justify-between gap-6 -mt-14">
              {pActive && (
                <div className="relative flex flex-col items-center justify-center ml-12 mb-1">
                  {/* Enlarged, Lowered Floating Damage / Status Callouts */}
                  {pops
                    .filter((p) => p.side === 'P')
                    .map((p) => (
                      <div
                        key={p.id}
                        style={{
                          color: p.color,
                          animation: 'arenaDamagePop 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards',
                          textShadow:
                            '0 3px 0 #000, 0 -2px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 6px 16px rgba(0,0,0,0.98)',
                        }}
                        className="absolute top-12 z-30 whitespace-nowrap font-['Cinzel',_serif] text-2xl sm:text-[26px] font-black uppercase tracking-wide pointer-events-none"
                      >
                        {p.text}
                      </div>
                    ))}

                  {/* Buff Aura Ring on Player */}
                  {activeVfx?.side === 'P' && activeVfx.category === 'BUFF' && (
                    <div
                      style={{ animation: 'arenaRingExpand 0.55s ease-out forwards' }}
                      className="pointer-events-none absolute inset-2 z-20 rounded-full border-2 border-amber-300/90 shadow-[0_0_24px_rgba(250,204,21,0.7)]"
                    />
                  )}

                  {/* Hit / Multi / Drain / Debuff Impact Overlay on Player */}
                  {hurtState?.side === 'P' && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                      {hurtState.kind === 'DEBUFF' ? (
                        <div
                          style={{ animation: 'arenaRingExpand 0.5s ease-out forwards' }}
                          className="w-40 h-40 rounded-full border-4 border-purple-400/90 bg-purple-900/25 shadow-[0_0_28px_rgba(168,85,247,0.85)]"
                        />
                      ) : hurtState.kind === 'DRAIN' ? (
                        <div
                          style={{ animation: 'arenaRingExpand 0.5s ease-out forwards' }}
                          className="w-40 h-40 rounded-full border-4 border-red-500 bg-red-950/35 shadow-[0_0_28px_rgba(239,68,68,0.9)]"
                        />
                      ) : activeVfx?.category === 'MULTI' ? (
                        <svg
                          viewBox="0 0 120 120"
                          className="w-40 h-40"
                          style={{ animation: 'arenaSlashSweep 0.36s ease-out forwards' }}
                        >
                          <line x1="18" y1="24" x2="96" y2="82" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
                          <line x1="26" y1="54" x2="104" y2="104" stroke="#f87171" strokeWidth="5" strokeLinecap="round" />
                          <line x1="92" y1="20" x2="24" y2="96" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
                        </svg>
                      ) : (
                        <svg
                          viewBox="0 0 120 120"
                          className="w-40 h-40"
                          style={{ animation: 'arenaSlashSweep 0.34s ease-out forwards' }}
                        >
                          <path
                            d="M 104 98 Q 60 52 16 20"
                            fill="none"
                            stroke="#fef2f2"
                            strokeWidth="6"
                            strokeLinecap="round"
                          />
                          <path
                            d="M 96 106 Q 54 60 12 30"
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      )}
                    </div>
                  )}

                  <div
                    style={
                      activeVfx?.side === 'P' && activeVfx.category === 'MULTI'
                        ? { animation: 'arenaMultiJab 0.32s ease-in-out' }
                        : activeVfx?.side === 'P' && activeVfx.category === 'BUFF'
                          ? { animation: 'arenaBuffPulse 0.5s ease-out' }
                          : undefined
                    }
                    className={`transition-transform duration-150 ${
                      activeVfx?.side === 'P' &&
                      (activeVfx.category === 'STRIKE' || activeVfx.category === 'DRAIN')
                        ? 'translate-x-14 -translate-y-4 scale-105'
                        : activeVfx?.side === 'P' && activeVfx.category === 'DEBUFF'
                          ? 'translate-x-4 -translate-y-2'
                          : ''
                    } ${
                      hurtState?.side === 'P'
                        ? hurtState.kind === 'DEBUFF'
                          ? 'translate-y-2 hue-rotate-60 brightness-125'
                          : hurtState.kind === 'DRAIN'
                            ? '-translate-x-2 sepia saturate-200 brightness-125'
                            : 'brightness-200 contrast-150 -translate-x-4 rotate-3'
                        : ''
                    }`}
                  >
                    <div key={pActive.uid} style={{ position: 'relative', top: pFootGap, animation: pActive.hp > 0 ? 'arenaSummon 0.55s ease-out' : 'arenaFaint 0.65s ease-in forwards' }}>
<div style={{ transformOrigin: '50% 100%', animation: pActive.hp > 0 ? 'arenaIdle 2.9s ease-in-out infinite' : undefined }}>
<img
                      src={getCardArtUrl(pActive.card)}
                      alt={pActive.name}
                      draggable={false}
                      className={`w-44 h-44 object-contain [image-rendering:pixelated] ${playerFacingFlip}`}
                      style={{
                        filter:
                          'drop-shadow(0 14px 20px rgba(0,0,0,0.96)) drop-shadow(0 0 8px rgba(226,190,125,0.22))',
                      }}
                    />
</div>
</div>
                  </div>
                  <div className="w-52 h-7 -mt-2 rounded-[100%] bg-gradient-to-b from-[#332722] to-[#140e0c] border border-[#755943]/80 shadow-[0_12px_26px_rgba(0,0,0,0.95)]" />
                </div>
              )}

              {pActive && (
                <div className="w-[485px] px-3.5 py-2.5 mb-1 bg-[#120b0a]/92 border-2 border-[#7c5c3e]/85 shadow-[0_10px_28px_rgba(0,0,0,0.9)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.14em] truncate ${pActive.isLegendary ? 'text-amber-300' : 'text-[#f7ebd4]'}`}>
                        {pActive.isLegendary ? '★ ' : ''}{pActive.name}
                      </span>
                      {pActive.isLegendary && (
                        <span className="px-2 py-0.5 bg-amber-950/90 border border-amber-400 text-[10px] font-black uppercase tracking-wider text-amber-200 shrink-0">
                          ★ Legendary
                        </span>
                      )}
                      <span className="text-xs font-bold text-amber-300 shrink-0">
                        Lv.{pActive.level}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {playerSquad.map((c, idx) => (
                        <span
                          key={c.uid}
                          className={`w-2.5 h-2.5 rotate-45 border ${
                            c.hp <= 0
                              ? 'bg-stone-900 border-stone-700'
                              : idx === playerIdx
                                ? 'bg-amber-400 border-amber-100'
                                : 'bg-amber-950 border-amber-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Player Tribe Badge + Matchup Reference */}
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`px-2.5 py-0.5 border text-xs font-bold uppercase tracking-wider ${getTribeBadge(pActive.tribe).pill}`}
                    >
                      {TRIBE_ICONS[pActive.tribe]} {getTribeBadge(pActive.tribe).short}
                    </span>

                    <div className="flex items-center gap-1.5 text-[11px]">
                      {TRIBE_BEATS[pActive.tribe] && (
                        <span className="px-1.5 py-0.5 bg-amber-950/75 border border-amber-700/70 text-amber-200">
                          Beats: {TRIBE_ICONS[TRIBE_BEATS[pActive.tribe]!]}{' '}
                          {TRIBE_BEATS[pActive.tribe]}
                        </span>
                      )}
                      {TRIBE_WEAK_TO[pActive.tribe] && (
                        <span className="px-1.5 py-0.5 bg-red-950/75 border border-red-800/70 text-red-200">
                          Weak: {TRIBE_ICONS[TRIBE_WEAK_TO[pActive.tribe]!]}{' '}
                          {TRIBE_WEAK_TO[pActive.tribe]}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* HP Runnel */}
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-3.5 bg-[#1a100c] border border-[#59402b] overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${Math.max(0, (pActive.hp / pActive.maxHp) * 100)}%`,
                          background:
                            pActive.hp / pActive.maxHp > 0.5
                              ? 'linear-gradient(90deg, #b45309, #f59e0b)'
                              : pActive.hp / pActive.maxHp > 0.25
                                ? 'linear-gradient(90deg, #c2410c, #fb923c)'
                                : 'linear-gradient(90deg, #991b1b, #ef4444)',
                        }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#fef0c7] shrink-0">
                      {pActive.hp} / {pActive.maxHp}
                    </span>
                  </div>

                  {/* Stats + Passive Ability */}
                  <div className="mt-2 flex items-center justify-between text-xs text-[#d6c2a5]">
                    <span>
                      ATK {pActive.atk} · DEF {pActive.def} · SpA {pActive.spAtk} · SpD {pActive.spDef} · SPD {pActive.spd}
                    </span>
                    <span className="text-[#f4d78b] font-bold" title={pActive.ability.desc}>
                      ✦ {pActive.ability.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#a8947c] truncate mt-0.5">
                    {pActive.ability.desc}
                  </div>

                  {(pActive.atkStage !== 0 ||
                    pActive.defStage !== 0 ||
                    pActive.spAtkStage !== 0 ||
                    pActive.spDefStage !== 0 ||
                    pActive.spdStage !== 0 ||
                    pActive.poisonTurns > 0) && (
                    <div className="mt-1.5 flex flex-wrap gap-1 text-[8.5px] uppercase tracking-wider">
                      {pActive.atkStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1310] border border-amber-700/60 text-amber-300">
                          ATK {pActive.atkStage > 0 ? `+${pActive.atkStage}` : pActive.atkStage}
                        </span>
                      )}
                      {pActive.defStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1310] border border-sky-700/60 text-sky-300">
                          DEF {pActive.defStage > 0 ? `+${pActive.defStage}` : pActive.defStage}
                        </span>
                      )}
                      {pActive.spAtkStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1310] border border-indigo-600/70 text-indigo-300">
                          SpA {pActive.spAtkStage > 0 ? `+${pActive.spAtkStage}` : pActive.spAtkStage}
                        </span>
                      )}
                      {pActive.spDefStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1310] border border-violet-600/70 text-violet-300">
                          SpD {pActive.spDefStage > 0 ? `+${pActive.spDefStage}` : pActive.spDefStage}
                        </span>
                      )}
                      {pActive.spdStage !== 0 && (
                        <span className="px-1.5 py-0.5 bg-[#1c1310] border border-emerald-700/60 text-emerald-300">
                          SPD {pActive.spdStage > 0 ? `+${pActive.spdStage}` : pActive.spdStage}
                        </span>
                      )}
                      {pActive.poisonTurns > 0 && (
                        <span className="px-1.5 py-0.5 bg-purple-950/80 border border-purple-500/70 text-purple-200">
                          VENOM ({pActive.poisonTurns})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Command Deck: 4 Typed Moves + Squad Switcher + Chronicle */}
          <div className="relative z-20 h-[222px] shrink-0 overflow-hidden bg-[#0b0607]/95 border-t-2 border-[#4f282b]/85 px-5 py-2.5 grid grid-cols-12 gap-3.5">
            <div className="col-span-6 grid grid-cols-2 grid-rows-2 gap-2 min-h-0">
              {pActive?.moves.map((mv) => {
                const eff =
                  mv.power > 0 && eActive
                    ? getMoveEffectiveness(mv.moveType, eActive.tribe)
                    : { mult: 1.0, label: 'STATUS' };
                const typeStyle = getTribeBadge(mv.moveType);
                const classMeta = DAMAGE_CLASS_META[mv.damageClass];
                const isStab =
                  mv.moveType !== 'No Class' &&
                  (mv.moveType === pActive.tribe || pActive.tribe === 'ALL Classes');

                return (
                  <button
                    key={mv.id}
                    type="button"
                    disabled={busy || mustSwitch || (pActive.movePp?.[mv.id] ?? 1) <= 0}
                    onClick={() => handlePlayerMove(mv)}
                    className="text-left px-3 py-1.5 bg-[#160c0e] hover:bg-[#241215] disabled:opacity-45 border-2 border-[#5e3135]/85 hover:border-[#e2be7d] transition-colors cursor-pointer flex flex-col justify-between min-h-0 overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-baseline gap-1.5 min-w-0">
                        <span className="font-['Cinzel',_serif] text-[12px] font-black uppercase tracking-[0.03em] text-[#f5e6c8] truncate">{mv.name}</span>
                        <span className="shrink-0 text-[10px] font-bold tracking-normal text-[#c9a66b]">
                          {pActive.movePp?.[mv.id] ?? 0}/{initMovePp([mv])[mv.id]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className={`px-1.5 py-0.5 border text-[9.5px] font-black uppercase tracking-wider ${classMeta.badgeCls}`}
                        >
                          {classMeta.short}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 border text-[9.5px] font-bold uppercase tracking-wider ${typeStyle.pill}`}
                        >
                          {TRIBE_ICONS[mv.moveType]} {typeStyle.short}
                        </span>
                      </div>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-1.5 text-[11px]">
                      <span className="text-[#d6c2a5] flex items-center gap-1.5">
                        <span>
                          {mv.power > 0
                            ? `PWR ${mv.power}${mv.hits > 1 ? `×${mv.hits}` : ''}${isStab ? ' · STAB' : ''}`
                            : 'SUPPORT'}
                        </span>
                        {mv.critStage && mv.critStage > 0 && (
                          <span className="px-1 py-0 border border-amber-400/80 bg-amber-950/75 text-amber-300 text-[9px] font-black tracking-wider">
                            CRIT+
                          </span>
                        )}
                      </span>

                      {mv.power > 0 ? (
                        <span
                          className={`font-bold px-1.5 border text-[10px] ${
                            eff.mult > 1.1
                              ? 'text-amber-300 border-amber-500/80 bg-amber-950/60'
                              : eff.mult < 0.9
                                ? 'text-stone-400 border-stone-700 bg-stone-900/70'
                                : 'text-[#bfa992] border-[#3d2426]'
                          }`}
                        >
                          {eff.label}
                        </span>
                      ) : (
                        <span className="text-emerald-300/85 font-bold">STANCE</span>
                      )}
                    </div>

                    <div className="text-[10.5px] text-[#a8947c] leading-tight line-clamp-2 mt-0.5">
                      {describeMove(mv)}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Squad Vessels Bench */}
            <div className="col-span-3 min-h-0 h-full flex flex-col justify-between bg-[#0f0809] border border-[#3d2224] p-2.5 overflow-hidden">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-[#b89f82] mb-1.5">
                {mustSwitch ? 'Choose Next Vessel!' : 'Squad Vessels'}
              </div>
              <div className="flex flex-col gap-1">
                {playerSquad.map((c, idx) => {
                  const isCurrent = idx === playerIdx;
                  const isDead = c.hp <= 0;
                  const bStyle = getTribeBadge(c.tribe);
                  return (
                    <button
                      key={c.uid}
                      type="button"
                      disabled={busy || isCurrent || isDead}
                      onClick={() => handleSwitchCreature(idx)}
                      className={`px-2.5 py-1.5 text-left border text-xs flex items-center justify-between gap-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                        isCurrent
                          ? 'bg-[#241612] border-[#c49a5c] text-[#fef0c7] font-bold'
                          : isDead
                            ? 'bg-[#0a0707] border-stone-900 text-stone-600 line-through'
                            : 'bg-[#140b0c] hover:bg-[#221215] border-[#47292b] text-[#e0d0b8]'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1">
                        <span className={`px-1 border text-[8px] ${bStyle.pill}`}>
                          {TRIBE_ICONS[c.tribe]}
                        </span>
                        <span className={`truncate ${c.isLegendary ? 'text-amber-300 font-bold' : ''}`}>{c.isLegendary ? '★ ' : ''}{c.name}</span>
                      </span>
                      <span className="text-xs font-bold shrink-0">
                        {c.hp}/{c.maxHp}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ritual Chronicle */}
            <div className="col-span-3 min-h-0 h-full bg-[#090506] border border-[#361e20] p-2.5 flex flex-col overflow-hidden">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-red-400/90 mb-1.5">
                Ritual Chronicle
              </div>
              <div className="flex-1 min-h-0 pr-1 space-y-1.5 overflow-y-auto text-xs leading-snug text-[#d8c7ae]">
                {battleLog.map((line, i) => (
                  <div key={i} className={i === 0 ? 'text-[#fef0c7] font-bold' : 'opacity-75'}>
                    › {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          PHASE 3: POST-BOUT SPOILS TRADE (BATTLE FACTORY SWAP)
         ===================================================================== */}
      {phase === 'SWAP' && (
        <div className="relative z-20 flex-1 min-h-0 flex flex-col items-center justify-center px-8 py-4 gap-4">
          <div className="text-center">
            <div className="text-xs font-['Cinzel',_serif] uppercase tracking-[0.28em] text-[#e2be7d]">
              ◆ Bout {round} Cleared · Spoils of the Pit ◆
            </div>
            <h3 className="font-['Cinzel',_serif] text-2xl font-black uppercase tracking-[0.2em] text-[#f5e6c8] mt-1">
              Trade One Vessel or March Forward
            </h3>
            <p className="text-sm text-[#bfa992] mt-1">
              Select 1 creature from your squad to surrender and 1 fallen enemy vessel to claim.
            </p>
          </div>

          <div className="w-full max-w-5xl grid grid-cols-2 gap-6">
            <div className="p-4 bg-[#110a0b]/92 border border-[#6e5238]/85">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.22em] text-amber-300 mb-3">
                Your Squad (Surrender 1)
              </div>
              <div className="space-y-2">
                {playerSquad.map((unit, idx) => {
                  const selected = swapGiveIdx === idx;
                  const badge = getTribeBadge(unit.tribe);
                  return (
                    <button
                      key={unit.uid}
                      type="button"
                      onClick={() => setSwapGiveIdx(selected ? null : idx)}
                      className={`w-full p-2.5 border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2a1713] border-[#f4d78b]'
                          : 'bg-[#160d0e] hover:bg-[#211315] border-[#452a2c]'
                      }`}
                    >
                      <img
                        src={getCardArtUrl(unit.card)}
                        alt={unit.name}
                        className="w-14 h-14 object-contain [image-rendering:pixelated] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-['Cinzel',_serif] text-sm font-bold truncate ${unit.isLegendary ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                            {unit.isLegendary ? '★ ' : ''}{unit.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {unit.isLegendary && (
                              <span className="px-1.5 py-0.5 bg-amber-950/90 border border-amber-400 text-[8px] font-black uppercase text-amber-200">
                                ★ Legendary
                              </span>
                            )}
                            <span className={`px-1.5 py-0.5 border text-[8.5px] font-bold ${badge.pill}`}>
                              {TRIBE_ICONS[unit.tribe]} {badge.short}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-[#d6c2a5] mt-0.5">
                          HP {unit.maxHp} · ATK {unit.atk} · DEF {unit.def} · SPD {unit.spd}
                        </div>
                        <div className="text-[11px] text-[#f4d78b] truncate mt-0.5">
                          ✦ {unit.ability.name}: {unit.ability.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 bg-[#110809]/92 border border-red-900/80">
              <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.22em] text-red-400 mb-3">
                Vanquished Brood (Claim 1)
              </div>
              <div className="space-y-2">
                {enemySquad.map((unit, idx) => {
                  const selected = swapTakeIdx === idx;
                  const badge = getTribeBadge(unit.tribe);
                  return (
                    <button
                      key={unit.uid}
                      type="button"
                      onClick={() => setSwapTakeIdx(selected ? null : idx)}
                      className={`w-full p-2.5 border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#2b1114] border-red-400'
                          : 'bg-[#150a0c] hover:bg-[#211013] border-[#472427]'
                      }`}
                    >
                      <img
                        src={getCardArtUrl(unit.card)}
                        alt={unit.name}
                        className="w-14 h-14 object-contain [image-rendering:pixelated] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-['Cinzel',_serif] text-sm font-bold truncate ${unit.isLegendary ? 'text-amber-300' : 'text-[#f5e6c8]'}`}>
                            {unit.isLegendary ? '★ ' : ''}{unit.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {unit.isLegendary && (
                              <span className="px-1.5 py-0.5 bg-amber-950/90 border border-amber-400 text-[8px] font-black uppercase text-amber-200">
                                ★ Legendary
                              </span>
                            )}
                            <span className={`px-1.5 py-0.5 border text-[8.5px] font-bold ${badge.pill}`}>
                              {TRIBE_ICONS[unit.tribe]} {badge.short}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-[#d6c2a5] mt-0.5">
                          HP {unit.maxHp} · ATK {unit.atk} · DEF {unit.def} · SPD {unit.spd}
                        </div>
                        <div className="text-[11px] text-red-300 truncate mt-0.5">
                          ✦ {unit.ability.name}: {unit.ability.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-1">
            <button
              type="button"
              disabled={swapGiveIdx === null || swapTakeIdx === null}
              onClick={handleConfirmSwap}
              className="px-7 py-3 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] disabled:opacity-35 border-2 border-[#c49a5c] font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.2em] text-[#fef0c7] cursor-pointer"
            >
              Confirm Trade &amp; Advance to Bout {round + 1}
            </button>
            <button
              type="button"
              onClick={() => advanceToNextBout(playerSquad)}
              className="px-6 py-3 bg-[#120c0e] hover:bg-[#1e1518] border-2 border-stone-600 hover:border-stone-300 font-['Cinzel',_serif] text-sm font-bold uppercase tracking-[0.18em] text-stone-200 cursor-pointer"
            >
              Keep Current Trio → Bout {round + 1}
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          PHASE 4: STREAK END OVERLAY
         ===================================================================== */}
      {phase === 'STREAK_END' && streakResult && (
        <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-[3px] flex items-center justify-center p-4">
          <RitualReliquaryShell
            variant={streakResult === 'VICTORY' ? 'crimson' : 'obsidian'}
            className="w-full max-w-md p-6 text-center"
          >
            <div className="relative z-10">
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#c49a5c]">
                {streakResult === 'VICTORY'
                  ? '◆ 7-Bout Sovereign Conquered ◆'
                  : `◆ Streak Severed at Bout ${round} / 7 ◆`}
              </div>
              <h3 className="font-['Cinzel',_serif] text-2xl font-black uppercase tracking-[0.2em] text-[#f5e6c8] mt-1">
                {streakResult === 'VICTORY' ? 'Pit Champion' : 'Squad Defeated'}
              </h3>
              <p className="text-xs text-[#bfa992] mt-2">
                {streakResult === 'VICTORY'
                  ? `All 7 trials conquered across ${swapsMade} ritual vessel trade${swapsMade === 1 ? '' : 's'}.`
                  : `Fell during Bout ${round} after ${swapsMade} vessel trade${swapsMade === 1 ? '' : 's'}.`}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetFactoryStreak}
                  className="px-5 py-2 bg-[#2b1113] hover:bg-[#3d171a] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                >
                  New Rental Streak
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-4 py-2 bg-[#110a0b] hover:bg-[#1d1113] border border-red-900 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-red-300 cursor-pointer"
                >
                  Return
                </button>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}
      {/* =====================================================================
          TYPE ADVANTAGE WHEEL & MATRIX MODAL
         ===================================================================== */}
      {showTypeChart && (
        <div
          onClick={() => setShowTypeChart(false)}
          className="absolute inset-0 z-50 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-5"
        >
          <RitualReliquaryShell
            variant="obsidian"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl p-6"
          >
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-[9.5px] uppercase tracking-[0.26em] text-[#c49a5c]">
                    Bestiary Affinity Reference
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.18em] text-[#f5e6c8]">
                    Tribe Advantage Wheel
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTypeChart(false)}
                  className="px-3 py-1 border border-stone-600 hover:border-stone-300 text-xs uppercase tracking-wider text-stone-200 cursor-pointer"
                >
                  Close [ESC]
                </button>
              </div>

              <div className="grid grid-cols-12 gap-5 items-center">
                {/* Left: Radial SVG Wheel */}
                <div className="col-span-5 flex flex-col items-center">
                  <svg viewBox="0 0 260 260" className="w-56 h-56">
                    <circle
                      cx="130"
                      cy="130"
                      r="88"
                      fill="none"
                      stroke="#5c3a28"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    <polygon
                      points="130,36 135,46 125,46"
                      fill="#f4d78b"
                      transform="rotate(30 130 130)"
                    />
                    <polygon
                      points="130,36 135,46 125,46"
                      fill="#f4d78b"
                      transform="rotate(90 130 130)"
                    />
                    <polygon
                      points="130,36 135,46 125,46"
                      fill="#f4d78b"
                      transform="rotate(150 130 130)"
                    />
                    <polygon
                      points="130,36 135,46 125,46"
                      fill="#f4d78b"
                      transform="rotate(210 130 130)"
                    />
                    <polygon
                      points="130,36 135,46 125,46"
                      fill="#f4d78b"
                      transform="rotate(270 130 130)"
                    />
                    <polygon
                      points="130,36 135,46 125,46"
                      fill="#f4d78b"
                      transform="rotate(330 130 130)"
                    />
                    {WHEEL_ORDER.map((tr, i) => {
                      const angle = (i * 60 - 90) * (Math.PI / 180);
                      const nx = 130 + Math.cos(angle) * 88;
                      const ny = 130 + Math.sin(angle) * 88;
                      return (
                        <g key={tr}>
                          <circle
                            cx={nx}
                            cy={ny}
                            r="26"
                            fill="#160c0e"
                            stroke="#c49a5c"
                            strokeWidth="1.5"
                          />
                          <text
                            x={nx}
                            y={ny - 2}
                            textAnchor="middle"
                            fontSize="14"
                            fill="#fef0c7"
                          >
                            {TRIBE_ICONS[tr]}
                          </text>
                          <text
                            x={nx}
                            y={ny + 12}
                            textAnchor="middle"
                            fontSize="7.5"
                            fontWeight="bold"
                            fill="#e5d5bc"
                          >
                            {tr.toUpperCase()}
                          </text>
                        </g>
                      );
                    })}
                    <text
                      x="130"
                      y="126"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="bold"
                      fill="#f4d78b"
                    >
                      CLOCKWISE
                    </text>
                    <text
                      x="130"
                      y="139"
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="#bfa992"
                    >
                      1.5x DAMAGE
                    </text>
                  </svg>
                  <div className="text-[9.5px] text-center text-[#bfa992] mt-1">
                    <span className="text-rose-300 font-bold">✨ Eldritch (ALL Classes):</span> 1.25x to &amp; from all Tribes
                    <br />
                    <span className="text-stone-300 font-bold">Neutral (No Class):</span> 1.0x against all Tribes
                  </div>
                </div>

                {/* Right: 6x6 Matchup Matrix */}
                <div className="col-span-7">
                  <div className="text-[9px] uppercase tracking-[0.2em] text-[#b89f82] mb-1.5">
                    Attacking Move Type (Row) vs. Defender Tribe (Column)
                  </div>
                  <table className="w-full border-collapse text-[9.5px] text-center">
                    <thead>
                      <tr>
                        <th className="p-1.5 border border-[#3d2224] bg-[#12090b] text-[#9e8a74]">
                          ATK \ DEF
                        </th>
                        {WHEEL_ORDER.map((defTr) => (
                          <th
                            key={defTr}
                            className="p-1.5 border border-[#3d2224] bg-[#12090b] text-[#f5e6c8]"
                          >
                            {TRIBE_ICONS[defTr]}
                            <div className="text-[8px]">{defTr.slice(0, 3).toUpperCase()}</div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {WHEEL_ORDER.map((atkTr) => (
                        <tr key={atkTr}>
                          <td className="p-1.5 border border-[#3d2224] bg-[#12090b] font-bold text-left text-[#f5e6c8]">
                            {TRIBE_ICONS[atkTr]} {atkTr}
                          </td>
                          {WHEEL_ORDER.map((defTr) => {
                            const { mult } = getMoveEffectiveness(atkTr, defTr);
                            return (
                              <td
                                key={defTr}
                                className={`p-1.5 border border-[#3d2224] font-bold ${
                                  mult > 1.1
                                    ? 'bg-amber-950/80 text-amber-300'
                                    : mult < 0.9
                                      ? 'bg-stone-900/90 text-stone-500'
                                      : 'bg-[#0c0708] text-[#8c7a66]'
                                }`}
                              >
                                {mult === 1.5 ? '1.5x' : mult === 0.65 ? '0.65x' : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* =====================================================================
          EXIT CONFIRMATION MODAL
         ===================================================================== */}
      {confirmExit && (
        <div
          onClick={() => setConfirmExit(false)}
          className="absolute inset-0 z-50 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 text-center"
          >
            <div className="relative z-10">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.28em] text-[#e2be7d]">
                ◆ Abandon Battle Factory Streak? ◆
              </div>
              <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.18em] text-[#f5e6c8] mt-1">
                Leave the Sacrificial Pit?
              </h3>
              <p className="text-xs text-[#bfa992] mt-2">
                Your current Bout {round} / 7 rental trio and trade progress will be forfeit.
              </p>

              {/* Recessed Carved-Slate Audio Chamber */}
              <div className="relative w-full mt-4 py-3 px-4 flex flex-col gap-3 text-left bg-[#090505]/80 border border-[#4a3524]/75 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92)]">
                <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-[#b08749]/55" />
                <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r border-[#b08749]/55" />
                <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l border-[#b08749]/55" />
                <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-[#b08749]/55" />

                <RitualBrassSlider
                  label="Music Volume"
                  value={musicVol}
                  onChange={(val) => {
                    setMusicVol(val);
                    ChiptuneAudio.setMusicVolume(val);
                  }}
                />

                <RitualBrassSlider
                  label="Sound FX Volume"
                  value={sfxVol}
                  onChange={(val) => {
                    setSfxVol(val);
                    ChiptuneAudio.setSfxVolume(val);
                  }}
                  onPointerUp={() => ChiptuneAudio.playSfxPreview()}
                />
              </div>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmExit(false);
                    onExit();
                  }}
                  className="px-5 py-2 bg-[#2d1012] hover:bg-[#421619] border border-red-500 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-red-100 cursor-pointer"
                >
                  Abandon &amp; Exit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="px-5 py-2 bg-[#161012] hover:bg-[#241a1d] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                >
                  Stay in Pit [ESC]
                </button>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}
    </div>
  );
}
