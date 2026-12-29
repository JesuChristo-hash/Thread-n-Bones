import type { TypeId } from './factoryTypes';
import type { StatId } from './factoryMoves';

/** Battle Factory: abilities, held items and natures. Every number quoted in the words is one the engine reads here. */

export const TRAIT = {
  /** Rough Skin: health an attacker loses for touching it */
  rough: 1 / 8,
  /** Static and its kind, out of 100 */
  touch: 30,
};

export interface Ability { id: string; name: string; desc: string }
const ABILITY_ROWS = {
  intimidate: ['Intimidate', "Lowers the foe's Attack by 1 on coming in."],
  technician: ['Technician', 'Moves of 60 power or less hit half again as hard.'],
  guts: ['Guts', 'Attack rises by half while it has a status, and a burn does not weaken it.'],
  sniper: ['Sniper', 'Critical hits deal triple damage rather than double.'],
  serenegrace: ['Serene Grace', 'Side effects of its attacks are twice as likely.'],
  rockhead: ['Rock Head', 'Takes no recoil from its own moves.'],
  reckless: ['Reckless', 'Moves with recoil hit 20% harder.'],
  skilllink: ['Skill Link', 'Moves that strike several times always strike the most.'],
  speedboost: ['Speed Boost', 'Speed rises by 1 every turn.'],
  pressure: ['Pressure', 'Moves aimed at it use up 2 PP.'],
  solidrock: ['Solid Rock', 'Super effective hits do a quarter less.'],
  naturalcure: ['Natural Cure', 'Switching out cures its status.'],
  shedskin: ['Shed Skin', 'A 30% chance each turn to shed its status.'],
  adaptability: ['Adaptability', 'Moves of its own type hit for double, not half again.'],
  tintedlens: ['Tinted Lens', 'Resisted moves hit twice as hard.'],
  poisonpoint: ['Poison Point', `A ${TRAIT.touch}% chance to poison anything that touches it.`],
  static: ['Static', `A ${TRAIT.touch}% chance to paralyse anything that touches it.`],
  flamebody: ['Flame Body', `A ${TRAIT.touch}% chance to burn anything that touches it.`],
  effectspore: ['Effect Spore', `A ${TRAIT.touch}% chance to poison, paralyse or lull anything that touches it.`],
  clearbody: ['Clear Body', 'Foes cannot lower its stats.'],
  battlearmor: ['Battle Armor', 'Cannot be struck by a critical hit.'],
  sturdy: ['Sturdy', 'One-hit knock-out moves do nothing to it.'],
  ironfist: ['Iron Fist', 'Punches hit 20% harder.'],
  roughskin: ['Rough Skin', 'Anything that touches it loses an eighth of its health.'],
  arenatrap: ['Arena Trap', 'Grounded foes cannot switch out.'],
  shadowtag: ['Shadow Tag', 'Foes cannot switch out, unless they have it too.'],
  angerpoint: ['Anger Point', 'A critical hit against it raises its Attack to the limit.'],
  steadfast: ['Steadfast', 'Flinching raises its Speed by 1.'],
  quickfeet: ['Quick Feet', 'Speed rises by half while it has a status, and paralysis does not slow it.'],
  marvelscale: ['Marvel Scale', 'Defence rises by half while it has a status.'],
  hypercutter: ['Hyper Cutter', 'Foes cannot lower its Attack.'],
  shielddust: ['Shield Dust', 'Side effects of attacks do not touch it.'],
  earlybird: ['Early Bird', 'Sleeps for half as long.'],
  unburden: ['Unburden', 'Doubles its Speed once its item is gone.'],
  stickyhold: ['Sticky Hold', 'Its item cannot be taken.'],
  scrappy: ['Scrappy', 'Its Normal and Fighting moves strike Ghosts.'],
  superluck: ['Super Luck', 'Lands critical hits more often.'],
  hugepower: ['Huge Power', 'Doubles its Attack.'],
  hustle: ['Hustle', 'Attack rises by half; its physical moves miss a fifth of the time.'],
  compoundeyes: ['Compound Eyes', 'Its moves are 30% more accurate.'],
  noguard: ['No Guard', 'No move it uses or faces can miss.'],
  moldbreaker: ['Mold Breaker', "Ignores the foe's ability when attacking."],
  magicguard: ['Magic Guard', 'Only attacks can hurt it, and paralysis never stops it moving.'],
  poisonheal: ['Poison Heal', 'Poison heals it by an eighth each turn.'],
  thickfat: ['Thick Fat', 'Takes half damage from Fire and Ice.'],
  levitate: ['Levitate', 'Ground moves and traps on the floor cannot touch it.'],
  flashfire: ['Flash Fire', 'Fire cannot hurt it, and makes its own Fire moves half again as strong.'],
  waterabsorb: ['Water Absorb', 'Water heals it by a quarter.'],
  voltabsorb: ['Volt Absorb', 'Electricity heals it by a quarter.'],
  motordrive: ['Motor Drive', 'Electricity cannot hurt it, and raises its Speed by 1.'],
  soundproof: ['Soundproof', 'Sound moves do nothing to it.'],
  insomnia: ['Insomnia', 'Cannot fall asleep.'],
  owntempo: ['Own Tempo', 'Cannot be confused.'],
  innerfocus: ['Inner Focus', 'Never flinches.'],
  limber: ['Limber', 'Cannot be paralysed.'],
  immunity: ['Immunity', 'Cannot be poisoned.'],
  synchronize: ['Synchronize', 'Hands any burn, poison or paralysis back to whoever gave it.'],
  trace: ['Trace', "Copies the foe's ability on coming in."],
  download: ['Download', "Raises Attack or Sp. Atk by 1, whichever suits the foe's weaker defence."],
  unaware: ['Unaware', "Ignores the foe's stat changes."],
  simple: ['Simple', 'Its stat changes, up or down, count double.'],
  aftermath: ['Aftermath', 'Whatever knocks it out by touch loses a quarter of its health.'],
  baddreams: ['Bad Dreams', 'Sleeping foes lose an eighth of their health each turn.'],
  drought: ['Drought', 'Brings harsh sun on coming in, and it stays.'],
  drizzle: ['Drizzle', 'Brings rain on coming in, and it stays.'],
  sandstream: ['Sand Stream', 'Brings a sandstorm on coming in, and it stays.'],
  snowwarning: ['Snow Warning', 'Brings hail on coming in, and it stays.'],
  chlorophyll: ['Chlorophyll', 'Doubles its Speed in harsh sun.'],
  swiftswim: ['Swift Swim', 'Doubles its Speed in rain.'],
  sandveil: ['Sand Veil', 'A fifth harder to hit in a sandstorm, which cannot hurt it.'],
  snowcloak: ['Snow Cloak', 'A fifth harder to hit in hail, which cannot hurt it.'],
  icebody: ['Ice Body', 'Heals a sixteenth each turn in hail.'],
  dryskin: ['Dry Skin', 'Water and rain heal it. Sun hurts it, and Fire hits it a quarter harder.'],
  raindish: ['Rain Dish', 'Heals a sixteenth each turn in rain.'],
  blaze: ['Blaze', 'Fire moves are half again as strong below a third of its health.'],
  torrent: ['Torrent', 'Water moves are half again as strong below a third of its health.'],
  overgrow: ['Overgrow', 'Grass moves are half again as strong below a third of its health.'],
  swarm: ['Swarm', 'Bug moves are half again as strong below a third of its health.'],
} satisfies Record<string, [string, string]>;

export type AbilityId = keyof typeof ABILITY_ROWS;
export const ABILITIES = Object.fromEntries(
  Object.entries(ABILITY_ROWS).map(([id, [name, desc]]) => [id, { id, name, desc }]),
) as Record<AbilityId, Ability>;

export const PINCH: Partial<Record<AbilityId, TypeId>> = { blaze: 'Fire', torrent: 'Water', overgrow: 'Grass', swarm: 'Bug' };

export interface Item { id: string; name: string; desc: string; /** Boosts moves of this type */ type?: TypeId; /** Halves one super effective blow of this type */ resist?: TypeId; /** Used up when it works */ once?: boolean }
export const TYPE_ITEM_BOOST = 1.2;

const plain = {
  leftovers: ['Leftovers', 'Heals a sixteenth every turn.'],
  blacksludge: ['Black Sludge', 'Heals a Poison type by a sixteenth every turn. Hurts anything else.'],
  lifeorb: ['Life Orb', 'Attacks hit 30% harder and cost a tenth of its health.'],
  choiceband: ['Choice Band', 'Attack rises by half, but only the first move picked can be used.'],
  choicespecs: ['Choice Specs', 'Sp. Atk rises by half, but only the first move picked can be used.'],
  choicescarf: ['Choice Scarf', 'Speed rises by half, but only the first move picked can be used.'],
  expertbelt: ['Expert Belt', 'Super effective hits do 20% more.'],
  muscleband: ['Muscle Band', 'Physical moves hit 10% harder.'],
  wiseglasses: ['Wise Glasses', 'Special moves hit 10% harder.'],
  scopelens: ['Scope Lens', 'Lands critical hits more often.'],
  kingsrock: ["King's Rock", 'Attacks have a 10% chance to make the foe flinch.'],
  shellbell: ['Shell Bell', 'Heals an eighth of the damage it deals.'],
  quickclaw: ['Quick Claw', 'A 20% chance to move first.'],
  brightpowder: ['Bright Powder', 'Moves aimed at it are a tenth less accurate.'],
  widelens: ['Wide Lens', 'Its moves are a tenth more accurate.'],
  razorclaw: ['Razor Claw', 'Lands critical hits more often.'],
  focusband: ['Focus Band', 'A 10% chance to live through a killing blow on 1 health.'],
  flameorb: ['Flame Orb', 'Burns its holder at the end of the turn.'],
  toxicorb: ['Toxic Orb', 'Badly poisons its holder at the end of the turn.'],
  lightclay: ['Light Clay', 'Its screens last 8 turns.'],
} satisfies Record<string, [string, string]>;
const once = {
  focussash: ['Focus Sash', 'From full health, one blow leaves it on 1. Used up.'],
  lumberry: ['Lum Berry', 'Cures any status or confusion. Used up.'],
  sitrusberry: ['Sitrus Berry', 'Heals a quarter once below half health. Used up.'],
  salacberry: ['Salac Berry', 'Raises Speed by 1 once below a quarter health. Used up.'],
  liechiberry: ['Liechi Berry', 'Raises Attack by 1 once below a quarter health. Used up.'],
  petayaberry: ['Petaya Berry', 'Raises Sp. Atk by 1 once below a quarter health. Used up.'],
  chestoberry: ['Chesto Berry', 'Wakes its holder. Used up.'],
  persimberry: ['Persim Berry', 'Cures confusion. Used up.'],
  whiteherb: ['White Herb', 'Undoes the first drop in its stats. Used up.'],
  powerherb: ['Power Herb', 'Skips the first turn spent getting ready. Used up.'],
} satisfies Record<string, [string, string]>;
const guard = {
  occaberry: ['Occa Berry', 'Fire'], passhoberry: ['Passho Berry', 'Water'], rindoberry: ['Rindo Berry', 'Grass'], yacheberry: ['Yache Berry', 'Ice'], chopleberry: ['Chople Berry', 'Fighting'],
  shucaberry: ['Shuca Berry', 'Ground'], cobaberry: ['Coba Berry', 'Flying'], payapaberry: ['Payapa Berry', 'Psychic'], chartiberry: ['Charti Berry', 'Rock'], habanberry: ['Haban Berry', 'Dragon'], colburberry: ['Colbur Berry', 'Dark'],
} satisfies Record<string, [string, TypeId]>;
const typed = {
  silkscarf: ['Silk Scarf', 'Normal'], charcoal: ['Charcoal', 'Fire'], mysticwater: ['Mystic Water', 'Water'], magnet: ['Magnet', 'Electric'],
  miracleseed: ['Miracle Seed', 'Grass'], nevermeltice: ['Never-Melt Ice', 'Ice'], blackbelt: ['Black Belt', 'Fighting'], poisonbarb: ['Poison Barb', 'Poison'],
  softsand: ['Soft Sand', 'Ground'], sharpbeak: ['Sharp Beak', 'Flying'], twistedspoon: ['Twisted Spoon', 'Psychic'], silverpowder: ['Silver Powder', 'Bug'],
  hardstone: ['Hard Stone', 'Rock'], spelltag: ['Spell Tag', 'Ghost'], dragonfang: ['Dragon Fang', 'Dragon'], blackglasses: ['Black Glasses', 'Dark'],
  metalcoat: ['Metal Coat', 'Steel'],
} satisfies Record<string, [string, TypeId]>;

export type ItemId = keyof typeof plain | keyof typeof once | keyof typeof guard | keyof typeof typed;
export const ITEMS = {
  ...Object.fromEntries(Object.entries(plain).map(([id, [name, desc]]) => [id, { id, name, desc }])),
  ...Object.fromEntries(Object.entries(once).map(([id, [name, desc]]) => [id, { id, name, desc, once: true }])),
  ...Object.fromEntries(Object.entries(guard).map(([id, [name, resist]]) => [id, { id, name, resist, once: true, desc: `Halves one super effective ${resist} move. Used up.` }])),
  ...Object.fromEntries(Object.entries(typed).map(([id, [name, type]]) => [id, { id, name, type, desc: `${type} moves hit ${Math.round((TYPE_ITEM_BOOST - 1) * 100)}% harder.` }])),
} as Record<ItemId, Item>;

export const isBerry = (id: ItemId | null): boolean => Boolean(id?.endsWith('berry'));

/** How a kit is trained: its nature, and the two stats its effort went into. */
export type BaseStat = 'hp' | StatId;
export interface Training { nature: string; plus: BaseStat; minus: BaseStat; ev: [BaseStat, BaseStat] }
const t = (nature: string, plus: BaseStat, minus: BaseStat, a: BaseStat, b: BaseStat): Training => ({ nature, plus, minus, ev: [a, b] });
export const TRAINING = {
  jolly: t('Jolly', 'spe', 'spa', 'atk', 'spe'),
  adamant: t('Adamant', 'atk', 'spa', 'atk', 'spe'),
  brute: t('Adamant', 'atk', 'spa', 'hp', 'atk'),
  brave: t('Brave', 'atk', 'spe', 'hp', 'atk'),
  timid: t('Timid', 'spe', 'atk', 'spa', 'spe'),
  modest: t('Modest', 'spa', 'atk', 'spa', 'spe'),
  sage: t('Modest', 'spa', 'atk', 'hp', 'spa'),
  quiet: t('Quiet', 'spa', 'spe', 'hp', 'spa'),
  impish: t('Impish', 'def', 'spa', 'hp', 'def'),
  bold: t('Bold', 'def', 'atk', 'hp', 'def'),
  careful: t('Careful', 'spd', 'spa', 'hp', 'spd'),
  calm: t('Calm', 'spd', 'atk', 'hp', 'spd'),
  naive: t('Naive', 'spe', 'spd', 'atk', 'spa'),
  rash: t('Rash', 'spa', 'spd', 'atk', 'spa'),
} satisfies Record<string, Training>;
export type TrainingId = keyof typeof TRAINING;
