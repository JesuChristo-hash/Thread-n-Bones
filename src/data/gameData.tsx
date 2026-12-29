import React, { type JSX } from 'react';

// --- Types & Data Definitions ---
export type Tribe = 'No Class' | 'Reptile' | 'Avian' | 'Canine' | 'Hooved' | 'Insect' | 'Vermin' | 'ALL Classes';
export type CardInstance = any;
export const TRIBE_ICONS: Record<Tribe, string> = {
  'Canine': '🐺',
  'Insect': '🕷️',
  'Avian': '🦅',
  'Reptile': '🦎',
  'Hooved': '🦌',
  'Vermin': '🐀',
  'ALL Classes': '✨',
  'No Class': ''
};

export interface CardDef {
  wasPlayedThisDuel?: boolean;
  battlesPlayed?: number;
  id?: string;
  name: string;
  class: Tribe;
  attack: number;
  health: number;
  cost?: number; // Blood cost
  boneCost?: number; // Bone cost
  emoji: string;
  sigils: string[];
  artUrl?: string; // Path or base64 data URI for custom card illustration
  tags?: string[];
  evolvesInto?: string;
  isSacrifice?: boolean;
  unsacrificable?: boolean;
  age?: number;
  sprintDir?: number;
  shieldBroken?: boolean;
  justTookDamage?: boolean;
  animatingStrike?: boolean;
  strikeOffset?: number;
  isDying?: boolean;
  
  // Added for Goobert duplicates
  isGoobertClone?: boolean;
  isMycologistCombined?: boolean;
  isAmalgam?: boolean;
  extraClasses?: Tribe[];
  isTransformed?: boolean;
  experimentGrantedAirborne?: boolean;

  // Boss & combat mechanics
  isMassive?: boolean;
  hasAttackedThisTurn?: boolean;
}

export interface Totem {
  head: Tribe | null;
  body: string | null;
}

export type GamePhase = 'DRAW' | 'PLAY' | 'COMBAT' | 'ENEMY' | 'SEARCH' | 'GAME_OVER';

export type ScreenState =
  | 'SPLASH'
  | 'DECK_SELECT'
  | 'DRAFT'
  | 'DUEL'
  | 'VIEW_DECK'
  | 'DEV_MENU'
  | 'GAME_OVER'
  | 'EVENT_CROSSROADS'
  | 'EVENT_CAMPFIRE'
  | 'EVENT_ITEMS'
  | 'EVENT_ALTAR' | 'EVENT_ANVIL' | 'EVENT_FLOCK'
  | 'EVENT_TOTEM_CARVING'
  | 'EVENT_COST_BARGAIN'
  | 'EVENT_BONE_LORD'
  | 'EVENT_MYCOLOGIST'
  | 'EVENT_GOOBERT'
  | 'EVENT_CAVE_TRIAL'
  | 'EVENT_CARD_CHOICE'
  | 'EVENT_BUILD_TOTEM'
  | 'EVENT_HOARDER_SEARCH'
  | 'FIRST_PERSON_TEST'
  | 'CREATURE_ARENA'
  | 'BONE_STUD' | 'NACHT_COOP' | 'CAVERNS_OF_TOB' | 'SCRABBLE' | 'HOWDAH';

export interface RunStats {
  bossesDefeated: number;       // x
  scaleDamageDealt: number;     // y
  scaleDamageTaken: number;     // z
  cardsSacrificed: number;      // a
  enemyCardsDestroyed: number;  // b
  grizzlyWallsSurvived: number; // c
  clearedStages: number;        // w
  finalBossesDefeated: number;  // n
}

export type BossType = 'Zealot' | 'The Begotten' | 'BoneLord' | 'The Weaver' | null;

export interface BossCombatState {
  type: BossType;
  phase: number;
  phase1CardsPlayed: number;
  skipNextPlayerTurn: boolean;
  activeDialogue: string | null;
  bgHex: string;
  bgTransitionDuration: number;
  isRitualComplete: boolean;
  ritualEndedVoluntarily: boolean;
  ritualSurrendered?: boolean;
}

// --- Asset Path Helpers ---
export const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
export const discordGif = `${BASE}/assets/text/sidehustle-discord.webp`;

export const toAssetSlug = (str: string): string =>
  str.toLowerCase().replace(/[^a-z0-9]/g, '');

const CARD_ART_SLUG_ALIASES: Record<string, string> = {
  // Disk has oppossum.webp, code expects opossum
  opossum: 'oppossum',
  oppossum: 'oppossum',

  // Disk has lammergier.webp, code expects lammergeier
  lammergeier: 'lammergier',
  lammergier: 'lammergier',

  // Disk has vulture.webp, code expects turkeyvulture
  turkeyvulture: 'vulture',
  vulture: 'vulture',

  // Disk has bee.webp (the honeycomb) for Beehive / Brood
  beehive: 'bee',
  brood: 'bee',
  bee: 'workerbee',
  'house fly': 'maggots',
  housefly: 'maggots',

  // Trade Pelt mappings
  tradepelt: 'pelt',
  pelt: 'pelt',
  harepelt: 'pelt',
  gnu: 'hoovedskeleton',
  chime: 'chime1',
};

const ASSET_SESSION_VERSION = Date.now();

export const getCardArtUrl = (card: CardDef): string => {
  if (card.artUrl) return card.artUrl;
  const rawSlug = toAssetSlug(card.name || '');
  if (rawSlug === 'bloodmoon') {
    return `${BASE}/assets/cardbases/blood_moon.webp?v=${ASSET_SESSION_VERSION}`;
  }
  const strippedSlug = toAssetSlug((card.name || '').replace(/^(Elder|Greater|God)\s+/i, ''));
  if (strippedSlug === 'experiment') {
    const variant = card.isTransformed ? 'experimentB' : 'experimentA';
    return `${BASE}/assets/cardart/${variant}.webp?v=${ASSET_SESSION_VERSION}`;
  }
  if (CARD_ART_SLUG_ALIASES[rawSlug]) {
    return `${BASE}/assets/cardart/${CARD_ART_SLUG_ALIASES[rawSlug]}.webp?v=${ASSET_SESSION_VERSION}`;
  }
  // Strip Fledgling evolution prefixes so art lookup maps to the base creature sprite
  const baseName = (card.name || '').replace(/^(Elder|Greater|God)\s+/i, '');
  const slug = toAssetSlug(baseName);
  const resolvedSlug = CARD_ART_SLUG_ALIASES[slug] || slug;
  return `${BASE}/assets/cardart/${resolvedSlug}.webp?v=${ASSET_SESSION_VERSION}`;
};

/**
 * A crest's bare drawing, on nothing: set it in a dark round well, never on a pale ground. On a card, and anywhere
 * without a well, use CrestSocket. Both are made from crest_art/ by scripts/build-crests.mjs.
 */
export const getSigilArtUrl = (sigilName: string): string => {
  return `${BASE}/assets/sigils/${toAssetSlug(sigilName)}.webp`;
};

export const ITEM_ART_FILES: Partial<Record<ItemId, string>> = {
  magical_hat: 'magicalhat.png',
  joker_stamp: 'jokerstamp.png',
  large_matchbook: 'largematchbook.png',
  coin_purse: 'coinpurse.png',
  bronze_crucifix: 'bronzecrucifix.png',
  loaded_die: 'loadeddie.png',
  bronze_acorn: 'bronzeacorn.png',
  wax_tourniquet: 'waxtourniquet.png',
  bone_lords_horn: 'bonelordhorn.png',
};

const ITEM_ART_BY_SLUG: Record<string, string> = {
  magicalhat: 'magicalhat.png',
  jokerstamp: 'jokerstamp.png',
  largematchbook: 'largematchbook.png',
  coinpurse: 'coinpurse.png',
  bronzecrucifix: 'bronzecrucifix.png',
  loadeddie: 'loadeddie.png',
  bronzeacorn: 'bronzeacorn.png',
  waxtourniquet: 'waxtourniquet.png',
  bonelordshorn: 'bonelordhorn.png',
};

export const getItemArtUrl = (
  item?: { id?: string; name?: string } | string | null
): string | null => {
  if (!item) return null;
  const id = typeof item === 'string' ? item : item.id;
  if (id && ITEM_ART_FILES[id as ItemId]) {
    return `${BASE}/assets/text/${ITEM_ART_FILES[id as ItemId]}`;
  }
  const name = typeof item === 'string' ? item : item.name;
  if (name) {
    const slug = toAssetSlug(name);
    if (ITEM_ART_BY_SLUG[slug]) {
      return `${BASE}/assets/text/${ITEM_ART_BY_SLUG[slug]}`;
    }
  }
  return null;
};

// Exact file registry to handle the mixed .jpg / .png extensions
const ARENA_BACKGROUND_FILES: Record<string, string> = {
  battle1: 'battlebg1.jpg',
  battle2: 'battlebg2.jpg',
  battle3: 'battlebg3.jpg',
  battle4: 'battlebg4.jpg',
  weaver: 'weaverboss.jpg',
  zealot: 'zealotboss.jpg',
  begotten: 'begottenboss.jpg',
  finalboss: 'finalboss.jpg',
  splash: 'splash.jpg',
  deckSelect: 'deck-selection.jpg',
  gameover: 'gameover.jpg',
  draft: 'draft.jpg',
  crossroads: 'crossroads-select.jpg',
  campfire: 'campfireevent.jpg',
  altar: 'altarevent.jpg',
  totemCarving: 'tribeeventbg.jpg',
  costBargain: 'costeventbg.jpg',
  bonelord: 'bonelordevent.jpg',
  trial: 'trialevent.jpg',
  cardChoice: 'choiceevent.jpg',
  weaverEvent: 'weaverevent.jpg',
  merchantEvent: 'merchant_event.jpg',
};

export const getBackgroundUrl = (key: string): string => {
  const filename = ARENA_BACKGROUND_FILES[key] || `${toAssetSlug(key)}.jpg`;
  return `${BASE}/assets/backgrounds/${filename}`;
};

export const getArenaBackground = (stage: number, isBoss: boolean, bossName?: string): string => {
  if (isBoss) {
    const b = (bossName || '').toLowerCase();
    if (b.includes('weaver')) return getBackgroundUrl('weaver');
    if (b.includes('zealot')) return getBackgroundUrl('zealot');
    if (b.includes('begotten')) return getBackgroundUrl('begotten');
    return getBackgroundUrl('finalboss');
  }

  // Lock battlebg1 through battlebg4 directly to Act 1 through Act 4
  const bgIndex = Math.min(4, Math.max(1, stage));
  return getBackgroundUrl(`battle${bgIndex}`);
};

export const getScreenBgStyle = (filename: string): React.CSSProperties => ({
  backgroundImage: `radial-gradient(circle at 50% 45%, rgba(18, 12, 8, 0.62) 0%, rgba(10, 6, 4, 0.90) 100%), url(${BASE}/assets/backgrounds/${filename})`,
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
});

// --- Sigils Configuration ---
export const SIGIL_MAPPING: Record<string, string> = {
  'Shadow': '🌑',  
  'Airborne': '🕊️',
  'Fecundity': '🌱',
  'Unkillable': '💀',
  'Worthy Sacrifice': '🩸',
  'Bifurcated Strike': '⑂',
  'Trifurcated Strike': '⑆',
  'Mighty Leap': '🛡️',
  'Rabbit Hole': '🕳️',
  'Touch of Death': '☠️',
  'Waterborne': '🌊',
  'Sprinter': '💨',
  'Fledgling': '🐣',
  'Armored': '⚜️',
  'Leader': '🚩',
  'Corpse Eater': '🍖',
  'Bloodlust': '🗡️',
  'Demon Spawn': '🔔',
  'Double Strike': '⚡',
  'Loose Tail': '🦎',
  'Guardian': '🐾',
  'Hefty': '🧱',
  'Burrower': '⛏️',
  'Sharp Quills': '📌',
  'Hoarder': '🔎',
  'Many Lives': '♾️',
  'Morsel': '🍎',
  'Bone King': '👑',
  'Bone Digger': '🦴',
  'Scavenger': '⛏️',
  'Dam Builder': '🏞️',
  'Bees Within': '🐝',
  'Amorphous': '❓',
  'Stinky': '🤢',
  'Ant Spawner': '🐜',
  'Rampager': '🐗',
  'Made of Stone': '🗿',
  'Brittle': '🥀',
  'Tidal Lock': '🪐',
  'Omnistrike': '✴️',
  'Scapegoat': '🐐',
  'Forager': '🌿',
  'Leech': '🩸',
  'Pack-Animal': '🐺',
  'Trample': '🐘',
};

export const SIGIL_DESCRIPTIONS: Record<string, string> = {
  'Airborne': "Strikes directly at the opponent's runnel, ignoring opposing creatures unless they have Vaulting.",
  'Fecundity': "When played, a copy of this card is added to your hand.",
  'Unkillable': "When this creature perishes or is sacrificed, a copy returns to your hand.",
  'Worthy Sacrifice': "Counts as 3 Blood when sacrificed.",
  'Bifurcated Strike': "Strikes the opposing spaces to the left and right.",
  'Trifurcated Strike': "Strikes the opposing spaces to the left, center, and right.",
  'Mighty Leap': "Blocks opposing Soaring creatures.",
  'Rabbit Hole': "When played, a Rabbit (0/1) is added to your hand.",
  'Touch of Death': "Instantly kills any creature it damages.",
  'Brittle': "After attacking, perishes at the end of the turn, yielding an extra Bone.",
  'Waterborne': "Submerges during the opponent's turn, allowing them to attack over this creature directly.",
  'Sprinter': "Moves to an adjacent empty space at the end of the turn.",
  'Fledgling': "Matures into a stronger form after 1 turn on the board.",
  'Armored': "Negates the first instance of damage taken.",
  'Leader': "Grants +1 Attack to adjacent allied creatures.",
  'Corpse Eater': "If an allied creature perishes in combat, this card enters the board automatically from hand.",
  'Bloodlust': "Gains +1 Attack whenever it kills an opposing creature.",
  'Demon Spawn': "When played, spawns Imps (0/1) in adjacent empty spaces.",
  'Double Strike': "Strikes the opposing target space an additional time.",
  'Loose Tail': "When attacked, leaves a Tail (0/2) behind and slips into an adjacent space.",
  'Guardian': "When an opposing creature is played opposite an empty slot, leaps to block it.",
  'Hefty': "Moves to an adjacent space at turn end, pushing other creatures in that direction.",
  'Burrower': "When an empty space is attacked, moves to block incoming damage.",
  'Sharp Quills': "Deals 1 damage back to any creature that strikes it.",
  'Hoarder': "When played, allows you to search your deck for any card and draw it.",
  'Many Lives': "Can be sacrificed multiple times without perishing.",
  'Morsel': "When sacrificed, passes its Attack and Health to the next creature played.",
  'Bone King': "Yields 4 Bones instead of 1 when it perishes.",
  'Bone Digger': "Generates 1 Bone at the end of your turn.",
  'Scavenger': "Generates 1 Bone whenever any creature perishes.",
  'Dam Builder': "When played, spawns Dams (0/2) in adjacent empty spaces.",
  'Bees Within': "When struck, adds a Soaring Honeybee (1/1) to your hand.",
  'Amorphous': "When drawn, morphs into a random sigil.",
  'Stinky': "Reduces the Attack of the opposing creature by 1.",
  'Made of Stone': "Immune to Fatal Venom and Miasma debuffs.",
  'Tidal Lock': "Pulls celestial gravity; forces all incoming attacks directly into itself.",
  'Shadow': "Stats are inverted under the Ossifex's eclipse.",
  'Omnistrike': "Attacks all Creatures in zones. Can only attack directly on an empty board.",
  'Ant Spawner': "When played, a Drone Ant is added to your hand.",
  'Rampager': "Moves to an adjacent space, swapping positions with whatever stands there.",
  'Scapegoat': "Whenever an adjacent allied creature would take lethal damage, this creature intercepts the blow instead, taking the full hit in its place.",
  'Forager': "Whenever this creature deals direct runnel damage, draw 1 card from your main deck.",
  'Leech': "Whenever this creature kills an opposing creature, it steals that creature's total Health.",
  'Pack-Animal': "When sacrificed, this card is placed on the bottom of your main deck instead of being discarded, retaining any stat buffs and transferred sigils.",
  'Trample': "Excess combat damage dealt to an opposing creature carries over directly to the opponent's runnel.",
};

export const SIGIL_DISPLAY_NAMES: Record<string, string> = {
  'Airborne': 'Soaring',
  'Fecundity': 'Prolific',
  'Unkillable': 'Undying',
  'Worthy Sacrifice': 'High Offering',
  'Bifurcated Strike': 'Split Strike',
  'Trifurcated Strike': 'Triad Strike',
  'Mighty Leap': 'Vaulting',
  'Rabbit Hole': 'Hollow Nest',
  'Touch of Death': 'Fatal Venom',
  'Brittle': 'Fragile',
  'Waterborne': 'Submerged',
  'Sprinter': 'Strider',
  'Fledgling': 'Maturing',
  'Armored': 'Carapace',
  'Leader': 'Vanguard',
  'Corpse Eater': 'Carrion Feeder',
  'Bloodlust': 'Sanguine Thirst',
  'Double Strike': 'Twin Strike',
  'Loose Tail': 'Shed Tail',
  'Guardian': 'Sentinel',
  'Hefty': 'Juggernaut',
  'Burrower': 'Tunneler',
  'Sharp Quills': 'Barbed Hide',
  'Hoarder': 'Seeker',
  'Many Lives': 'Ninefold',
  'Morsel': 'Nourishing',
  'Bone King': 'Marrow Lord',
  'Bone Digger': 'Grave Digger',
  'Scavenger': 'Bonepicker',
  'Dam Builder': 'Earthworks',
  'Bees Within': 'Swarm Host',
  'Amorphous': 'Shapeshifter',
  'Stinky': 'Miasma',
  'Made of Stone': 'Petrified',
  'Tidal Lock': 'Undertow',
  'Omnistrike': 'All-Strike',
  'Ant Spawner': 'Colony Call',
  'Rampager': 'Stampede',
};

export const getSigilDisplayName = (sigil: string): string => {
  return SIGIL_DISPLAY_NAMES[sigil] || sigil;
};

// Base Cards & Tokens
export const TOKEN_SQUIRREL: CardDef = { name: "Squirrel", class: "No Class", attack: 0, health: 1, cost: 0, emoji: "🐿️", isSacrifice: true, sigils: [] };
export const TOKEN_RABBIT: CardDef = { name: "Rabbit", class: "No Class", attack: 0, health: 1, cost: 0, emoji: "🐇", isSacrifice: true, sigils: [] };
export const TOKEN_CHIME: CardDef = { name: "Chime", class: "No Class", attack: 0, health: 1, cost: 0, emoji: "🔔", isSacrifice: false, unsacrificable: true, sigils: [] };
export const TOKEN_DAM: CardDef = { name: "Dam", class: "No Class", attack: 0, health: 2, cost: 0, emoji: "🏠", isSacrifice: false, unsacrificable: true, sigils: [] };
export const TOKEN_TAIL: CardDef = { name: "Tail", class: "No Class", attack: 0, health: 2, cost: 0, emoji: "🦎", isSacrifice: false, unsacrificable: true, sigils: [] };
export const TOKEN_VERTIBRAE: CardDef = { name: "Vertibrae", class: "No Class", attack: 0, health: 1, cost: 0, emoji: "🦴", isSacrifice: false, unsacrificable: true, sigils: [] };
// Maps each tutorial rule directly to its spatial UI anchor on the tabletop
export const getTutorialDialoguePosition = (message: string | null): string => {
  if (!message) return 'fixed top-4 left-1/2 -translate-x-1/2 w-[90%] max-w-md';

  // 1. Above Player Hand
  if (
    message.includes('Squirrels are free') ||
    message.includes('Sacrifice cards in play') ||
    message.includes('Blood is paid')
  ) {
    return 'fixed bottom-40 sm:bottom-48 left-1/2 -translate-x-1/2 w-[90%] sm:w-auto max-w-sm z-50';
  }

  // 2. Above Enemy Card (Coyote in Lane 1)
  if (message.includes('Opposed cards clash')) {
    return 'fixed top-24 sm:top-32 left-1/2 -translate-x-1/2 sm:-translate-x-[62%] w-[88%] sm:w-auto max-w-xs sm:max-w-sm z-50';
  }

  // 3. Right Side of Blood Runnel (The Scale)
  if (message.includes('Take blood from your opponent') || message.includes('Tip the scale') || message.includes('Fill the runnel')) {
    return 'fixed top-20 sm:top-28 right-2 sm:right-6 md:right-10 w-[85%] sm:w-auto max-w-xs z-50';
  }

  // 4. Above Bones Counter (Lower-right flank)
  if (message.includes('Bones build up') || message.includes('Bones are spent')) {
    return 'fixed bottom-48 sm:bottom-56 right-4 sm:right-10 md:right-14 w-[85%] sm:w-auto max-w-xs z-50';
  }

  // 5. Over Turn End Button (Commit Talisman Plinth)
  if (message.includes('Commit to your actions')) {
    return 'fixed bottom-36 sm:bottom-44 left-4 sm:left-10 md:left-16 w-[85%] sm:w-auto max-w-xs z-50';
  }

  // 6. Over Enemy Back Row (Enemy Queue)
  if (message.includes('Enemy cards will move in')) {
    return 'fixed top-12 sm:top-16 left-1/2 -translate-x-1/2 w-[90%] sm:w-auto max-w-sm z-50';
  }

  // 7. On Player Turn 2 Start (Above Draw Decks)
  if (message.includes('Draw from only one deck')) {
    return 'fixed bottom-44 sm:bottom-52 right-4 sm:right-10 md:right-14 w-[85%] sm:w-auto max-w-xs z-50';
  }

  return 'fixed top-4 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-50';
};
// --- Weaver's Needlework: Tribal Embroidered Patches ---
export const TRIBE_EMBROIDERY: Record<string, JSX.Element> = {
  Canine: (
    <svg className="w-5 h-5 mx-auto text-amber-200" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {/* Fierce carved wolf head with tall pointed ears, angular cheeks & snarling muzzle */}
      <path d="M5.2 2.4L9.2 6.8C10.1 6.4 11 6.2 12 6.2s1.9.2 2.8.6l4-4.4 1 6.8-2.2 2.2 1.2 2.8-3.4 3.4L12 21.8l-3.4-4.2-3.4-3.4 1.2-2.8L4.2 9.2l1-6.8z" />
      <path d="M8.3 10.6l2.4 1.2-2.1.7-.3-1.9zm7.4 0l-2.4 1.2 2.1.7.3-1.9z" fill="#140d08" />
      <path d="M10.4 15.6h3.2L12 17.5l-1.6-1.9z" fill="#140d08" />
      <path d="M9.6 18.2l1.1 1.4 1.3-.9 1.3.9 1.1-1.4-1.3.3-1.1-.6-1.1.6-1.3-.3z" fill="#140d08" />
    </svg>
  ),
  Avian: (
    <svg className="w-5 h-5 mx-auto text-amber-200" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {/* Swept raven wings with layered pinions & hooked raptor crest */}
      <path d="M12 3.2c1.2 0 2.2.8 2.5 1.9l1.8.6-1.9 1c-.2.9-.7 1.7-1.4 2.2v1.6c2.6-2.5 5.6-4.2 9.4-4.8-1.4 2.1-3.1 3.5-5.1 4.4l3.5.7c-1.8 1.4-3.8 2.2-6 2.5l2.2 1.4c-1.8.6-3.3.5-4.4-.1l-.6 6.2-1.2-3.2-1.2 3.2-.6-6.2c-1.1.6-2.6.7-4.4.1l2.2-1.4c-2.2-.3-4.2-1.1-6-2.5l3.5-.7C4.7 9.2 3 7.8 1.6 5.7c3.8.6 6.8 2.3 9.4 4.8V8.9c-1.1-.7-1.7-1.9-1.7-3.2 0-1.4 1.2-2.5 2.7-2.5z" />
      <circle cx="12.4" cy="5.6" r="0.9" fill="#140d08" />
    </svg>
  ),
  Insect: (
    <svg className="w-5 h-5 mx-auto text-amber-200" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {/* Horned stag beetle / scarab with curved mandibles, segmented elytra & 6 angled legs */}
      <path d="M8.6 2.2c-.8 1.4-.6 3.1.4 4.2l1.2-1c-.5-.6-.5-1.5-.1-2.2l-.4-.4-1.1-.6zm6.8 0l-1.1.6-.4.4c.4.7.4 1.6-.1 2.2l1.2 1c1-1.1 1.2-2.8.4-4.2z" />
      <path d="M9.4 6.2h5.2c1.1 0 2 .9 2 2v1.2H7.4V8.2c0-1.1.9-2 2-2z" />
      <path d="M7.2 10.4h4.2v10.8c-2.5-.8-4.4-3.7-4.4-7.4 0-1.2.1-2.4.2-3.4zm5.4 0h4.2c.1 1 .2 2.2.2 3.4 0 3.7-1.9 6.6-4.4 7.4V10.4z" />
      <path d="M7.4 9.2L3.5 6.8l-.9 1.2 3.9 2.4.9-1.2zm9.2 0l3.9-2.4.9 1.2-3.9 2.4-.9-1.2zM6.8 13H2.6v1.5h4.2V13zm10.4 0h4.2v1.5h-4.2V13zM7.4 16.4l-3.8 2.8.9 1.2 3.7-2.7-.8-1.3zm9.2 0l3.8 2.8-.9 1.2-3.7-2.7.8-1.3z" />
    </svg>
  ),
  Reptile: (
    <svg className="w-5 h-5 mx-auto text-amber-200" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {/* Angular fanged viper head with brow horns, vertical slit eyes & forked tongue */}
      <path d="M12 2.4l3.8 2.2 3.7 4.4-2.1 5.6-3.2 2.6-2.2 1.2-2.2-1.2-3.2-2.6-2.1-5.6 3.7-4.4L12 2.4z" />
      <path d="M11.3 18.2h1.4v2.1l1.9 1.8-.9.9-1.7-1.6-1.7 1.6-.9-.9 1.9-1.8v-2.1z" />
      <path d="M7.6 9.5l3 1.5-2.6 1-.4-2.5zm8.8 0l-3 1.5 2.6 1 .4-2.5z" fill="#140d08" />
      <path d="M10.3 13.8l.6 2.2.7-1.6-.2-.6h-1.1zm3.4 0l-.6 2.2-.7-1.6.2-.6h1.1z" fill="#140d08" />
    </svg>
  ),
  Hooved: (
    <svg className="w-5 h-5 mx-auto text-amber-200" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {/* Antlered stag skull with wide forked crown & narrow bone bridge */}
      <path d="M3.2 2.4l1.5.5-.4 2.4 2.3 1.8.8-2.2 1.5.6-.9 2.9 2.2 1.7H13.8l2.2-1.7-.9-2.9 1.5-.6.8 2.2 2.3-1.8-.4-2.4 1.5-.5.6 3.7-2.2 2.1 1.6 1.2-1 1.4-2.2-1.2-2.1 1.8.9 2.4-1.5 2.7-1.1 4.4h-3.6l-1.1-4.4-1.5-2.7.9-2.4-2.1-1.8-2.2 1.2-1-1.4 1.6-1.2L2.6 6.1l.6-3.7z" />
      <ellipse cx="9.6" cy="14.5" rx="1.2" ry="1.6" fill="#140d08" />
      <ellipse cx="14.4" cy="14.5" rx="1.2" ry="1.6" fill="#140d08" />
      <path d="M11.4 18.6h1.2v2.4h-1.2v-2.4z" fill="#140d08" />
    </svg>
  ),
  Vermin: (
    <svg className="w-5 h-5 mx-auto text-amber-200" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {/* Sharp rat/rodent skull & head with notched ears, whiskers & twin incisors */}
      <circle cx="6.2" cy="7.2" r="3.4" />
      <circle cx="17.8" cy="7.2" r="3.4" />
      <circle cx="6.2" cy="7.2" r="1.5" fill="#140d08" />
      <circle cx="17.8" cy="7.2" r="1.5" fill="#140d08" />
      <path d="M6.4 9.8C7.6 7.8 9.6 7 12 7s4.4.8 5.6 2.8c.5 3.6-1.8 7.4-5.6 9.6-3.8-2.2-6.1-6-5.6-9.6z" />
      <path d="M10.4 18.4h1.3v3.2h-1.3v-3.2zm1.9 0h1.3v3.2h-1.3v-3.2z" />
      <path d="M2.2 13.4l4.2.5v1.1l-4.2-.4v-1.2zm.4 2.4l4 .1v1.1l-4 .1v-1.3zm19.2-2.4l-4.2.5v1.1l4.2-.4v-1.2zm-.4 2.4l-4 .1v1.1l4 .1v-1.3z" />
      <circle cx="9.6" cy="12.2" r="1.15" fill="#140d08" />
      <circle cx="14.4" cy="12.2" r="1.15" fill="#140d08" />
      <polygon points="12,16.8 10.9,15.3 13.1,15.3" fill="#140d08" />
    </svg>
  ),
};
export const TOKEN_PELT: CardDef = { name: "Trade Pelt", class: "No Class", attack: 0, health: 1, cost: 0, emoji: "📜", isSacrifice: false, sigils: [] };
export const TOKEN_BEE: CardDef = { name: "Bee", class: "Insect", attack: 1, health: 1, cost: 0, emoji: "🐝", isSacrifice: false, sigils: ["Airborne"] };
export const CARD_STONE_WALL: CardDef = { id: 'stone_wall', name: 'Stone Wall', class: 'No Class', attack: 0, health: 4, cost: 0, boneCost: 0, emoji: '🏔️', sigils: ["Made of Stone"], unsacrificable: true };
export const CARD_FELLED_TREE: CardDef = { id: 'felled_tree', name: 'Felled Tree', class: 'No Class', attack: 0, health: 3, cost: 0, boneCost: 0, emoji: '🌳', sigils: ["Mighty Leap"], unsacrificable: true };
export const CARD_GRIZZLY: CardDef = { name: "Grizzly", class: "No Class", attack: 4, health: 6, cost: 3, emoji: "🐻", sigils: ["Mighty Leap"] };

export const MAIN_DECK_POOL: CardDef[] = [
  { name: "Amoeba", class: "No Class", attack: 1, health: 2, boneCost: 2, emoji: "🦠", sigils: ["Amorphous"] },
  { name: "Stoat", class: "Vermin", attack: 1, health: 3, cost: 1, emoji: "🦦", sigils: [] },
  { name: "Bullfrog", class: "Reptile", attack: 1, health: 2, cost: 1, emoji: "🐸", sigils: ["Mighty Leap"] },
  { name: "Skink", class: "Reptile", attack: 1, health: 2, cost: 1, emoji: "🦎", sigils: ["Loose Tail"] },
  { name: "Sparrow", class: "Avian", attack: 1, health: 2, cost: 1, emoji: "🐦", sigils: ["Airborne"] },
  { name: "Warren", class: "Vermin", attack: 0, health: 2, cost: 1, emoji: "🕳️", sigils: ["Rabbit Hole"] },
  { name: "Mantis", class: "Insect", attack: 1, health: 1, cost: 1, emoji: "🦗", sigils: ["Bifurcated Strike"] },
  { name: "Mantiseater", class: "Insect", attack: 1, health: 1, cost: 1, emoji: "👁️", sigils: ["Trifurcated Strike"] },
  { name: "Black Goat", class: "Hooved", attack: 0, health: 1, cost: 1, emoji: "🐐", sigils: ["Worthy Sacrifice"] },
  { name: "Worker Ant", class: "Insect", attack: 0, health: 2, cost: 1, emoji: "🐜", tags: ["Ant"], sigils: [] },
  { name: "Wolf", class: "Canine", attack: 3, health: 2, cost: 2, emoji: "🐺", sigils: [] },
  { name: "Raven", class: "Avian", attack: 2, health: 3, cost: 2, emoji: "🐦‍⬛", sigils: ["Airborne"] },
  { name: "Dire Wolf Pup", class: "Canine", attack: 1, health: 1, cost: 2, emoji: "🐶", sigils: ["Fledgling", "Bone Digger"], evolvesInto: "Dire Wolf" },
  { name: "Wild Bull", class: "Hooved", attack: 3, health: 2, cost: 2, emoji: "🐂", sigils: ["Rampager"] },
  { name: "Mud Turtle", class: "Reptile", attack: 2, health: 2, cost: 2, emoji: "🐢", sigils: ["Armored"] },
  { name: "Hodag", class: "Reptile", attack: 1, health: 4, cost: 2, emoji: "👹", sigils: ["Bloodlust"] },
  { name: "The Daus", class: "Canine", attack: 2, health: 2, cost: 2, emoji: "🐖", sigils: ["Demon Spawn"] },
  { name: "Elk", class: "Hooved", attack: 2, health: 4, cost: 2, emoji: "🦌", sigils: ["Sprinter"] },
  { name: "Pronghorn", class: "Hooved", attack: 1, health: 3, cost: 2, emoji: "🦌", sigils: ["Sprinter", "Bifurcated Strike"] },
  { name: "River Snapper", class: "Reptile", attack: 1, health: 6, cost: 2, emoji: "🐢", sigils: ["Scapegoat"] },
  { name: "Bloodhound", class: "Canine", attack: 2, health: 3, cost: 2, emoji: "🐕", sigils: ["Guardian"] },
  { name: "Field Mice", class: "Vermin", attack: 2, health: 2, cost: 2, emoji: "🐁", sigils: ["Fecundity"] },
  { name: "Adder", class: "Reptile", attack: 1, health: 1, cost: 2, emoji: "🐍", sigils: ["Touch of Death"] },
  { name: "Ant Queen", class: "Insect", attack: 0, health: 3, cost: 2, emoji: "👑", tags: ["Ant"], sigils: ["Ant Spawner"] },
  { name: "Grizzly", class: "No Class", attack: 4, health: 6, cost: 3, emoji: "🐻", sigils: [] },
  { name: "Moose Buck", class: "Hooved", attack: 3, health: 7, cost: 3, emoji: "🦌", sigils: ["Hefty"] },
  { name: "Dire Wolf", class: "Canine", attack: 2, health: 5, cost: 3, emoji: "🐺", sigils: ["Double Strike"] },
  { name: "Great White", class: "No Class", attack: 4, health: 2, cost: 3, emoji: "🦈", sigils: ["Waterborne"] },
  { name: "Opossum", class: "Vermin", attack: 1, health: 1, boneCost: 2, emoji: "🐀", sigils: [] },
  { name: "Coyote", class: "Canine", attack: 2, health: 1, boneCost: 4, emoji: "🐺", sigils: ["Pack-Animal"] },
  { name: "Cockroach", class: "Insect", attack: 1, health: 1, boneCost: 4, emoji: "💀", sigils: ["Unkillable"] },
  { name: "Rattler", class: "Reptile", attack: 3, health: 2, boneCost: 5, emoji: "🐍", sigils: [] },
  { name: "Alpha", class: "Canine", attack: 1, health: 2, boneCost: 4, emoji: "🐺", sigils: ["Leader"] },
  { name: "House Fly", class: "Insect", attack: 1, health: 2, boneCost: 4, emoji: "🐛", sigils: ["Corpse Eater"] },
  { name: "Wolverine", class: "Vermin", attack: 1, health: 3, boneCost: 4, emoji: "🦡", sigils: ["Bloodlust"] },
  { name: "Demon Elk", class: "Hooved", attack: 1, health: 2, boneCost: 4, emoji: "🦌", sigils: ["Sprinter", "Touch of Death"] },
  { name: "Geck", class: "Reptile", attack: 1, health: 1, cost: 0, emoji: "🦎", sigils: [] },
  { name: "Magpie", class: "Avian", attack: 1, health: 1, cost: 2, emoji: "🦉", sigils: ["Airborne", "Hoarder"] },
  { name: "Mole", class: "Vermin", attack: 0, health: 4, cost: 1, emoji: "🐹", sigils: ["Burrower"] },
  { name: "Porcupine", class: "Vermin", attack: 1, health: 2, cost: 1, emoji: "🦔", sigils: ["Sharp Quills"] },
  { name: "Cat", class: "No Class", attack: 0, health: 1, cost: 1, emoji: "🐈", sigils: ["Many Lives"] },
  { name: "Mealworm", class: "Insect", attack: 0, health: 2, boneCost: 2, emoji: "🦋", sigils: ["Morsel"] },
  { name: "Rat King", class: "Vermin", attack: 2, health: 1, cost: 2, emoji: "🐀", sigils: ["Bone King"] },
  { name: "Raccoon", class: "Vermin", attack: 1, health: 1, boneCost: 3, emoji: "🦝", sigils: ["Forager"] },
  { name: "Beaver", class: "Vermin", attack: 1, health: 3, cost: 2, emoji: "🚪", sigils: ["Dam Builder"] },
  { name: "Elk Fawn", class: "Hooved", attack: 1, health: 1, cost: 1, emoji: "🦌", sigils: ["Sprinter", "Fledgling"], evolvesInto: "Elk" },
  { name: "Flying Ant", class: "Insect", attack: 0, health: 1, cost: 1, emoji: "🐜", tags: ["Ant"], sigils: ["Airborne"] },
  { name: "Brood", class: "Insect", attack: 0, health: 2, cost: 1, emoji: "🍯", sigils: ["Bees Within"] },
  { name: "Tadpole", class: "Reptile", attack: 0, health: 1, cost: 0, emoji: "🐟", sigils: ["Waterborne", "Fledgling"], evolvesInto: "Bullfrog" },
  { name: "Ouroboros", class: "Reptile", attack: 1, health: 1, cost: 2, emoji: "🐉", sigils: ["Unkillable"] },
  { name: "Bat", class: "Vermin", attack: 2, health: 1, boneCost: 3, emoji: "🦇", sigils: ["Airborne"] },
  { name: "Amalgam", class: "ALL Classes", attack: 3, health: 3, cost: 2, emoji: "🧬", sigils: [] },
  { name: "Lammergeier", class: "Avian", attack: 0, health: 4, cost: 3, emoji: "🦅", sigils: ["Airborne"] },
  { name: "River Otter", class: "No Class", attack: 1, health: 1, cost: 1, emoji: "🦦", sigils: ["Waterborne", "Forager"] },
  { name: "Turkey Vulture", class: "Avian", attack: 3, health: 3, boneCost: 5, emoji: "🦃", sigils: ["Airborne"] },
  { name: "Wolf Cub", class: "Canine", attack: 1, health: 1, cost: 1, emoji: "🐾", sigils: ["Fledgling"], evolvesInto: "Wolf" },
  { name: "Skunk", class: "Vermin", attack: 0, health: 3, cost: 1, emoji: "🦨", sigils: ["Stinky"] },
  // --- NEW CARDS ---
  { name: "Capybara", class: "Vermin", attack: 0, health: 4, cost: 1, emoji: "🦫", sigils: ["Scapegoat"] },
  { name: "Stallion", class: "Hooved", attack: 2, health: 3, cost: 2, emoji: "🐎", sigils: ["Sprinter"] },
  { name: "Caiman", class: "Reptile", attack: 2, health: 1, cost: 2, emoji: "🐢", sigils: ["Leech"] },
  { name: "Killer Whale", class: "No Class", attack: 3, health: 1, cost: 2, emoji: "🐋", sigils: ["Waterborne", "Rampager"] },
  { name: "Goose", class: "Avian", attack: 2, health: 1, cost: 1, emoji: "🪿", sigils: ["Bloodlust", "Sprinter"] },
  { name: "Arachnid", class: "Insect", attack: 1, health: 2, cost: 0, boneCost: 1, emoji: "🕷️", sigils: ["Brittle"] },
  { name: "Kraken", class: "No Class", attack: 3, health: 1, cost: 0, boneCost: 8, emoji: "🦑", sigils: ["Waterborne", "Bifurcated Strike"] },
  { name: "Scorpion", class: "Insect", attack: 1, health: 1, cost: 0, boneCost: 5, emoji: "🦂", sigils: ["Touch of Death"] },
  { name: "Tsuchinoko", class: "Reptile", attack: 1, health: 1, boneCost: 2, emoji: "🐍", sigils: ["Worthy Sacrifice"] },
  { name: "Red Stray", class: "Canine", attack: 1, health: 2, cost: 1, emoji: "🐕", sigils: ["Bone King"] },
  { name: "Red Hound", class: "Canine", attack: 2, health: 3, cost: 2, emoji: "🐕", sigils: ["Bone Digger"] },
  { name: "Red Behemoth", class: "Canine", attack: 3, health: 9, cost: 3, emoji: "🐕", sigils: ["Bone Digger", "Hefty"] },
  { name: "Red Colossus", class: "Canine", attack: 4, health: 13, cost: 4, emoji: "🐕", sigils: ["Leech", "Hefty"] },
  { name: "Jackal", class: "Canine", attack: 1, health: 3, boneCost: 4, emoji: "🐺", sigils: ["Pack-Animal", "Corpse Eater"] },
  { name: "Armadillo", class: "Vermin", attack: 0, health: 3, boneCost: 3, emoji: "🛡️", sigils: ["Armored", "Sharp Quills"] },
  { name: "Cicada", class: "Insect", attack: 2, health: 1, boneCost: 3, emoji: "🦗", sigils: ["Airborne", "Brittle"] },
  { name: "Silkworm", class: "Insect", attack: 0, health: 1, cost: 0, emoji: "🐛", sigils: ["Fledgling"], evolvesInto: "Silken Moth" },
  { name: "Silken Moth", class: "Insect", attack: 2, health: 1, cost: 0, emoji: "🐛", sigils: ["Airborne"] },
  { name: "Hyphae", class: "No Class", attack: 0, health: 2, cost: 0, emoji: "🍄", sigils: ["Morsel", "Fledgling"], evolvesInto: "Mycelium" },
  { name: "Mycelium", class: "No Class", attack: 1, health: 3, cost: 0, emoji: "🍄", sigils: ["Stinky", "Rampager"] },
  { name: "Iguana", class: "Reptile", attack: 1, health: 3, cost: 1, emoji: "🦎", sigils: [] },
  { name: "Dromedary", class: "Hooved", attack: 1, health: 2, cost: 1, emoji: "🐪", sigils: ["Pack-Animal"] },
  { name: "Rhino", class: "Hooved", attack: 3, health: 5, cost: 3, emoji: "🦏", sigils: ["Armored"] },
  { name: "Maritimus", class: "No Class", attack: 4, health: 3, cost: 3, emoji: "🐻‍❄️", sigils: ["Waterborne", "Bloodlust"] },
  { name: "Elephant", class: "No Class", attack: 4, health: 8, cost: 4, emoji: "🐘", sigils: ["Trample"] },
  { name: "Hyena", class: "Canine", attack: 3, health: 3, boneCost: 6, emoji: "🐕", sigils: ["Scavenger", "Bloodlust"] },
  { name: "Eagle", class: "Avian", attack: 2, health: 2, cost: 2, emoji: "🦅", sigils: ["Airborne"] },
  { name: "Swan", class: "Avian", attack: 1, health: 3, cost: 1, emoji: "🦢", sigils: ["Waterborne", "Airborne"] },
  { name: "Gnu", class: "Hooved", attack: 2, health: 3, boneCost: 5, emoji: "🐃", sigils: ["Hefty", "Bone King"] },
  { name: "Experiment", class: "Avian", extraClasses: ["Vermin"], attack: 0, health: 1, cost: 1, emoji: "🧪", sigils: ["Many Lives"] }
];

export const ALL_CARD_LOOKUP: Record<string, CardDef> = {
  "Squirrel": TOKEN_SQUIRREL,
  "Rabbit": TOKEN_RABBIT,
  "Chime": TOKEN_CHIME,
  "Dam": TOKEN_DAM,
  "Tail": TOKEN_TAIL,
  "Vertibrae": TOKEN_VERTIBRAE,
  "Trade Pelt": TOKEN_PELT,
  "Bee": TOKEN_BEE,
  "Stone Wall": CARD_STONE_WALL,
  "Felled Tree": CARD_FELLED_TREE,
};

// --- Custom Items & Item Token Definitions ---
export const CARD_FLAMING_SKELETON: CardDef = {
  id: 'flaming_skeleton',
  name: 'Flaming Skeleton',
  class: 'No Class',
  attack: 3,
  health: 1,
  cost: 0,
  boneCost: 0,
  emoji: '🔥',
  sigils: []
};

export type ItemId =
  | 'magical_hat'
  | 'bone_lords_horn'
  | 'joker_stamp'
  | 'large_matchbook'
  | 'coin_purse'
  | 'bronze_crucifix'
  | 'loaded_die'
  | 'bronze_acorn'
  | 'wax_tourniquet';

export interface ItemDef {
  id: ItemId;
  name: string;
  emoji: string;
  description: string;
}

export const ALL_ITEMS: Record<ItemId, ItemDef> = {
  magical_hat: {
    id: 'magical_hat',
    name: 'Magical Hat',
    emoji: '🎩',
    description: '50% chance to summon a Rabbit to hand, or crush a player slot with a Boulder.'
  },
  bone_lords_horn: {
    id: 'bone_lords_horn',
    name: "Ossifex's Horn",
    emoji: '📯',
    description: 'Evolves all allied creatures into their tribal skeletal equivalents.'
  },
  joker_stamp: {
    id: 'joker_stamp',
    name: 'Joker Stamp',
    emoji: '🃏',
    description: 'Submerges an enemy front-row card: replaces sigils with Submerged, sets stats to 0/1.'
  },
  large_matchbook: {
    id: 'large_matchbook',
    name: 'Large Matchbook',
    emoji: '🔥',
    description: 'Incinerates an enemy card and inflicts lingering Burn on opposing lanes.'
  },
  coin_purse: {
    id: 'coin_purse',
    name: 'Coin Purse',
    emoji: '💰',
    description: 'Provides +4 Bones. The Zealot might trade for it in Phase 2.'
  },
  bronze_crucifix: {
    id: 'bronze_crucifix',
    name: 'Bronze Crucifix',
    emoji: '✝️',
    description: 'Bypasses Ossifex phases or dims the Blood Moon.'
  },
  loaded_die: {
    id: 'loaded_die',
    name: 'Loaded Die',
    emoji: '🎲',
    description: 'Roll to draw cards from chosen deck. Beware rolling a five.'
  },
  bronze_acorn: {
    id: 'bronze_acorn',
    name: 'Bronze Acorn',
    emoji: '🌰',
    description: 'Infuses all Squirrels with +1 Power and +1 Health for this duel.'
  },
  wax_tourniquet: {
    id: 'wax_tourniquet',
    name: 'Wax Tourniquet',
    emoji: '🩹',
    description: 'Binds an open wound: you stop Bleeding Out until you next lose Blood.'
  }
};

MAIN_DECK_POOL.forEach(c => {
  ALL_CARD_LOOKUP[c.name] = c;
});

export const BOSS_EXCLUSIVE_CARDS: CardDef[] = [
  { name: "Skeleton", class: "No Class", attack: 1, health: 1, emoji: "💀", sigils: ["Brittle"] },
  { name: "Geist", class: "No Class", attack: 0, health: 7, emoji: "👻", sigils: ["Burrower", "Fledgling"], evolvesInto: "Ghast" },
  { name: "Ghast", class: "No Class", attack: 3, health: 9, emoji: "🌫️", sigils: ["Airborne", "Brittle"] },
  { name: "Skeleton Canine", class: "Canine", attack: 2, health: 2, emoji: "🦴", sigils: ["Double Strike"] },
  { name: "Exoskeleton", class: "Insect", attack: 1, health: 1, emoji: "🦂", sigils: ["Trifurcated Strike", "Brittle"] },
  { name: "Tortoise Shell", class: "Reptile", attack: 1, health: 2, emoji: "🐢", sigils: ["Waterborne"] },
  { name: "Anubis", class: "No Class", attack: 1, health: 4, emoji: "⚰️", sigils: ["Bifurcated Strike"] },
  { name: "Reaper", class: "Avian", attack: 4, health: 1, emoji: "⌛", sigils: ["Stinky", "Airborne"] },
  { name: "BLOOD MOON", class: "No Class", attack: 2, health: 80, emoji: "🌑", sigils: ["Mighty Leap", "Made of Stone", "Omnistrike", "Tidal Lock", "Stinky"], isMassive: true }
];

BOSS_EXCLUSIVE_CARDS.forEach(c => {
  ALL_CARD_LOOKUP[c.name] = c;
});
// Pre-warm & pin decoded bitmaps in memory so textures, map plates, and card art never pop in
const PRELOADED_IMAGE_CACHE = new Map<string, HTMLImageElement>();

const preloadAssetUrl = (url: string): Promise<void> => {
  if (PRELOADED_IMAGE_CACHE.has(url)) return Promise.resolve();
  return new Promise(resolve => {
    const img = new Image();
    img.decoding = 'async';
    PRELOADED_IMAGE_CACHE.set(url, img);
    const finish = () => {
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {}).finally(resolve);
      } else {
        resolve();
      }
    };
    img.onload = finish;
    img.onerror = () => {
      PRELOADED_IMAGE_CACHE.delete(url);
      resolve();
    };
    img.src = url;
  });
};

/** Act IV burns: these event backdrops swap for their fire-lit versions there. */
const ACT4_FIRE_EVENT_BGS: Record<string, string> = {
  'altarevent.jpg': 'fire_altarevent.jpg',
  'bonelordevent.jpg': 'fire_bonelordevent.jpg',
  'campfireevent.jpg': 'fire_campfireevent.jpg',
  'choiceevent.jpg': 'fire_choiceevent.jpg',
  'costeventbg.jpg': 'fire_costeventbg.jpg',
  'crossroads-select.jpg': 'fire_crossroads-select.jpg',
  'merchant_event.jpg': 'fire_merchant_event.jpg',
  'trialevent.jpg': 'fire_trialevent.jpg',
  'tribeeventbg.jpg': 'fire_tribeevent.jpg',
  'weaverevent.jpg': 'fire_weaverevent.jpg',
  'zealotboss.jpg': 'fire_zealotboss.jpg',
};

export const getEventBackgroundFile = (filename: string, act: number): string =>
  (act === 4 && ACT4_FIRE_EVENT_BGS[filename]) || filename;

// Backdrops any act can call for, in the order a run tends to meet them
const EVENT_BACKGROUND_FILES = [
  'crossroads-select.jpg',
  'campfireevent.jpg',
  'altarevent.jpg',
  'bonelordevent.jpg',
  'choiceevent.jpg',
  'tribeeventbg.jpg',
  'costeventbg.jpg',
  'merchant_event.jpg',
  'weaverevent.jpg',
  'trialevent.jpg',
  'zealotboss.jpg',
  'begottenboss.jpg',
];

// The painted plates of the cutscene that opens each act
const ACT_CUTSCENE_PLATES: Record<number, string[]> = {
  1: ['cemeteryback.jpeg', 'cemetarymid.png', 'cemeterymid.png', 'cemeteryfront.png'],
  2: ['ossuaryback.jpeg', 'ossuarymid.png', 'ossuaryfront.png'],
  3: ['chapelback.jpeg', 'chapelmid.png', 'chapelfront.png'],
  4: ['endback.jpeg', 'endmid.png', 'endfront.png'],
};

const getActMapPlate = (act: number): string =>
  act <= 1 ? 'fullbg1.jpeg' : act >= 4 ? 'fullbg4.jpeg' : 'fullbg23.jpeg';

/** Everything one act draws that the shared boot art does not cover, then the plates that open the next act. */
export const getActAssetUrls = (act: number, bossType?: string): string[] => {
  const a = Math.max(1, Math.min(4, act));
  const next = a === 4 ? 1 : a + 1;
  const urls = [
    getArenaBackground(a, false),
    `${BASE}/assets/props/${getActMapPlate(a)}`,
    ...EVENT_BACKGROUND_FILES.map(f => `${BASE}/assets/backgrounds/${getEventBackgroundFile(f, a)}`),
    getArenaBackground(a, true, bossType),
    `${BASE}/assets/backgrounds/gameover.jpg`,
    ...ACT_CUTSCENE_PLATES[next].map(f => `${BASE}/assets/props/${f}`),
  ];
  return Array.from(new Set(urls));
};

/** Streams an act's art two files at a time so it never competes with play. Returns a cancel function. */
export const preloadActAssets = (act: number, bossType?: string): (() => void) => {
  let cancelled = false;
  const queue = getActAssetUrls(act, bossType);
  const worker = async () => {
    while (queue.length > 0 && !cancelled) await preloadAssetUrl(queue.shift()!);
  };
  void Promise.all([worker(), worker()]);
  return () => {
    cancelled = true;
  };
};

export type EvolutionTarget = string | { target: string; chance: number }[];

export const EVOLUTION_MAP: Record<string, EvolutionTarget> = {
  "Tadpole": [
    { target: "Bullfrog", chance: 40 },
    { target: "Mud Turtle", chance: 30 },
    { target: "River Snapper", chance: 15 },
    { target: "Tsuchinoko", chance: 10 },
    { target: "Great White", chance: 5 }
  ],
  "Elk Fawn": "Elk",
  "Dire Wolf Pup": "Dire Wolf",
  "Wolf Cub": "Wolf",
  "Elk": "Moose Buck",
  "Mantis": "Mantiseater",
  "Geist": "Ghast",
  "Cat": "Anubis",
  "Silkworm": "Silken Moth",
  "Hyphae": "Mycelium"
};

// Restricted pool of sigils for Boss totem in Woodcarver Boss
export const WOODCARVER_BOSS_TOTEM_SIGILS: string[] = [
  'Airborne',
  'Burrower',
  'Fledgling',
  'Hefty',
  'Sharp Quills',
  'Waterborne',
  'Bifurcated Strike',
  'Trifurcated Strike',
  'Mighty Leap'
];

// Cards strictly excluded from every enemy's card pool
export const ENEMY_EXCLUDED_CARD_NAMES = new Set([
  'Hodag',
  'Demon Elk',
  'Daus',
  'Magpie',
  'Raccoon',
  'Lammergeier',
  'Ouroboros',
  'Brood',
  'Geck',
  'Cat',
  'Black Goat',
  'Warren',
  'Silkworm',
  'Silken Moth',
  'Hyphae',
  'Mycelium',
  'Tsuchinoko',
  'Red Stray',
  'Red Colossus',
  'Red Behemoth'
]);

export const ENEMY_MAIN_DECK_POOL: CardDef[] = MAIN_DECK_POOL.filter(c => !ENEMY_EXCLUDED_CARD_NAMES.has(c.name));

export const EVENT_EXCLUDED_CARD_NAMES = new Set([
  'Red Stray',
  'Red Hound',
  'Red Behemoth',
  'Red Colossus',
  'Mycelium',
  'Silken Moth'
]);
export const EVENT_CARD_POOL: CardDef[] = MAIN_DECK_POOL.filter(c => !EVENT_EXCLUDED_CARD_NAMES.has(c.name));

export const RARE_CARD_NAMES = new Set<string>([
  "Mantiseater",
  "Ouroboros",
  "Geck",
  "Amalgam",
  "Hodag",
  "The Daus",
  "Kraken",
  "Elephant",
  "Maritimus",
  "Demon Elk",
  "Lammergeier",
  "Tsuchinoko",
  "Caiman",
  "Red Behemoth",
  "Magpie",
  "Goose",
  "Hyena",
  "Amoeba",
  "Experiment",
]);

export const RARE_CARD_POOL: CardDef[] = MAIN_DECK_POOL.filter(c => RARE_CARD_NAMES.has(c.name));

// Cards that render with Rare card frames without being added to the event Rare Card Pool
export const RARE_FRAME_ONLY_NAMES = new Set<string>([
  'Arachnid',
  'Cat',
  'Anubis',
  'Black Goat',
  'Chime',
  'Chime1',
  'Chime2',
  'Vertibrae',
  'Red Colossus',
]);

export interface BossDialogueSet {
  greetings: string[];
  dismissals: string[];
}

export const BOSS_DIALOGUES: Record<string, BossDialogueSet> = {
  "The Woodcarver": {
    greetings: [
      "The wood speaks to me in whispers... let us see what it carves for you.",
      "Every piece of bark holds a spirit. Do you dare disturb them?",
      "My chisels are sharp, traveler. Let us test the grain of your resolve."
    ],
    dismissals: [
      "The grain was true... you have carved your own destiny today.",
      "My figures crumble to sawdust. Walk on, champion of the woods.",
      "The forest acknowledges your craft. Take your leave in peace."
    ]
  }
};

// Safe ID generator that guarantees strictly unique keys
let cardIdIndex = 1;
export function generateCardId(prefix = 'card'): string {
  return `${prefix}-${Date.now()}-${cardIdIndex++}-${Math.random().toString(36).substring(2, 9)}`;
}

export function cloneCard(def: CardDef, ouroborosBuffs = 0): CardDef {
  if (!def) {
    console.error("cloneCard received undefined card definition");
    return { name: "Void", class: "No Class", attack: 0, health: 1, emoji: "❓", sigils: [] };
  }
  const c: CardDef = JSON.parse(JSON.stringify(def));
  if (def.id) (c as any).masterId = (def as any).masterId || def.id;
  c.id = generateCardId(c.name.toLowerCase().replace(/\s+/g, '-'));
  if (c.name === "Ouroboros" && ouroborosBuffs > 0) {
    // Base stats are already permanently incremented in masterDeck; do not stack on clone
  }
  return c;
}

/** The Mycologist's work: two of a kind sewn into one, with the strength, health and crests of both. */
export function fuseTwins(a: CardDef, b: CardDef): CardDef {
  const fused = cloneCard(a);
  fused.attack = (a.attack || 0) + (b.attack || 0);
  fused.health = a.health + b.health;
  fused.sigils = Array.from(new Set([...a.sigils, ...b.sigils]));
  fused.isMycologistCombined = true;
  // A Caiman's growth (which sets its size) and the drained health still counting toward the next point
  for (const key of ['caimanPermHpGained', 'caimanLeechRemainder']) {
    const both = ((a as any)[key] || 0) + ((b as any)[key] || 0);
    if (both > 0) (fused as any)[key] = both;
  }
  return fused;
}

export function transformAmorphous(card: CardDef, rng: () => number = Math.random): CardDef {
  if (!card) return card;
  if (card.sigils && card.sigils.includes('Amorphous')) {
    const pool = Object.keys(SIGIL_MAPPING).filter(s => s !== 'Amorphous');
    card.sigils = card.sigils.filter(s => s !== 'Amorphous');
    card.sigils.push(pool[Math.floor(rng() * pool.length)]);
  }
  return card;
}

export function cardMatchesTribe(card: CardDef | null | undefined, tribe?: Tribe | string | null): boolean {
  if (!card || !tribe) return false;
  if (card.class === 'ALL Classes' || tribe === 'ALL Classes') return true;
  if (card.class === tribe) return true;
  return Boolean(card.extraClasses && card.extraClasses.includes(tribe as Tribe));
}

export function getCardTribeLabel(card: CardDef): string {
  if (card.extraClasses && card.extraClasses.length > 0) {
    return [card.class, ...card.extraClasses].join(' / ');
  }
  return card.class;
}

export function applyPlayerTotem(card: CardDef, activeTotem: Totem): CardDef {
  if (!card || !activeTotem.head || !activeTotem.body) return card;
  if (
    activeTotem.body === 'Fledgling' &&
    ((card as any).hasEvolved || card.name.startsWith('Elder '))
  ) {
    return card;
  }
  if (cardMatchesTribe(card, activeTotem.head)) {
    if (!card.sigils) card.sigils = [];
    if (!card.sigils.includes(activeTotem.body)) {
      card.sigils = [...card.sigils, activeTotem.body];
    }
  }
  return card;
}

export const CARD_DISPLAY_NAMES: Record<string, string> = {
  'Arachnid': 'Tarantulas',
  'Chime': 'Imp',
  'Bee': 'Honeybee',
  'Stone Wall': 'Boulder',
  'Felled Tree': 'Great Oak',
  'Adder': 'Komodo',
  'Alpha': 'White Wolf',
  'Amalgam': 'Chimera',
  'Amoeba': 'Protozoan',
  'Ant Queen': 'Queen Ant',
  'Bat': 'Tadarida',
  'Beaver': 'Muskrat',
  'Black Goat': 'Judas',
  'Cat': 'Felis',
  'Skeleton Canine': 'Bone Hound',
  'Bloodhound': 'Talbot',
  'Bullfrog': 'Cane Toad',
  'Cockroach': 'Gokiburi',
  'Coyote': 'Ganywa',
  'Demon Elk': 'Wendigo',
  'Dire Wolf': 'Aenocyon',
  'Dire Wolf Pup': 'Aenocyon Pup',
  'Elk': 'Wapiti',
  'Elk Fawn': 'Wapiti Calf',
  'Field Mice': 'Voles',
  'Flying Ant': 'Winged Ant',
  'Geck': 'Gecko',
  'Great White': 'Bull Shark',
  'Grizzly': 'Kodiak',
  'Hodag': 'Gleaner',
  'Lammergeier': 'Barbatus',
  'Magpie': 'Lark',
  'Mantis': 'Stag Beetle',
  'Mantiseater': 'Rhinoceros',
  'Mealworm': 'Nightcrawler',
  'Mole': 'Moldwarp',
  'Moose Buck': 'Caribou',
  'Mud Turtle': 'Box Turtle',
  'Opossum': 'Possum',
  'Ouroboros': 'Jörmungandr',
  'Porcupine': 'Hedgehog',
  'Pronghorn': 'Tetrameryx',
  'Raccoon': 'Trash Panda',
  'Rat King': 'The Vika',
  'Rattler': 'Viper',
  'Raven': 'Corvus',
  'Rhino': 'Ivory Tusk',
  'River Otter': 'Mustelid',
  'River Snapper': 'Galapagos',
  'Skink': 'Whiptail',
  'Skunk': 'Polecat',
  'Sparrow': 'Parakeet',
  'Stoat': 'Ermine',
  'Tadpole': 'Polliwog',
  'The Daus': 'Dogman',
  'Turkey Vulture': 'Condor',
  'Vertibrae': 'Husk',
  'Warren': 'Coneygree',
  'Wild Bull': 'Friesian',
  'Wolf': 'Lupine',
  'Wolf Cub': 'Lupine Cub',
  'Wolverine': 'Carcajou',
  'Worker Ant': 'Drone Ant',
};

export function getCardDisplayName(name?: string | null): string {
  if (!name) return '';
  if (CARD_DISPLAY_NAMES[name]) return CARD_DISPLAY_NAMES[name];
  if (name.startsWith('Elder ')) {
    const base = name.slice(6);
    return `Elder ${CARD_DISPLAY_NAMES[base] || base}`;
  }
  return name;
}
