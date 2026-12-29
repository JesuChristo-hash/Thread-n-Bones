import type { TypeId } from './factoryTypes';
import { MOVES, slugify } from './factoryMoves';
import { ABILITIES, ITEMS, TRAINING } from './factoryTraits';
import type { AbilityId, BaseStat, ItemId, TrainingId } from './factoryTraits';

/**
 * Battle Factory: the roster. One creature to each picture in public/assets/cardart, typed and built for what the
 * picture shows, which is not always what the file is called (adder.webp is a Komodo). The kits are written by hand.
 *
 * Pictures left out on purpose: the Trade Pelt and the severed Tail are things, and chime2 is the Imp again.
 */
export interface Kit { training: TrainingId; ability: AbilityId; item: ItemId; moves: string[] }
export type Stats = Record<BaseStat, number>;
export interface Species {
  /** Art file, and the id everywhere */
  id: string;
  name: string;
  types: TypeId[];
  base: Stats;
  bst: number;
  /** What it grows into. Rentals never do: this is for the family row in the registry */
  evolves: string[];
  /** What it grew from */
  from: string | null;
  /** Steps from the start of its line: 0 is where the line begins */
  stage: number;
  /** How strong a rental it is: 1 young, 2 middling, 3 full grown, 4 sovereign */
  tier: 1 | 2 | 3 | 4;
  note: string;
  kits: Kit[];
}

const BY_NAME = <T extends { name: string }>(table: Record<string, T>) => new Map(Object.entries(table).map(([id, x]) => [slugify(x.name), id]));
const moveIds = new Map(Object.keys(MOVES).map(id => [id, id]));
const abilityIds = BY_NAME(ABILITIES);
const itemIds = BY_NAME(ITEMS);
const find = (map: Map<string, string>, what: string, name: string, who: string): string => {
  const id = map.get(slugify(name));
  if (!id) throw new Error(`${who}: no ${what} called "${name}"`);
  return id;
};

export const DEX: Record<string, Species> = {};
const SOVEREIGN_BST = 580;

const S = (id: string, name: string, types: string, base: number[], evolves: string, note: string, ...kits: string[]) => {
  const [hp, atk, def, spa, spd, spe] = base;
  const bst = base.reduce((a, b) => a + b, 0);
  DEX[id] = {
    id, name, note, bst,
    types: types.split('/') as TypeId[],
    base: { hp, atk, def, spa, spd, spe },
    evolves: evolves ? evolves.split(' ') : [],
    from: null, stage: 0,
    tier: bst >= SOVEREIGN_BST ? 4 : bst >= 465 ? 3 : bst >= 385 ? 2 : 1,
    kits: kits.map(row => {
      const [training, ability, item, moves] = row.split('|');
      if (!(training in TRAINING)) throw new Error(`${name}: no training called "${training}"`);
      return {
        training: training as TrainingId,
        ability: find(abilityIds, 'ability', ability, name) as AbilityId,
        item: find(itemIds, 'item', item, name) as ItemId,
        moves: moves.split(',').map(m => find(moveIds, 'move', m, name)),
      };
    }),
  };
};

// ---------------------------------------------------------------------------------------------------------------
// Dogs, and what dogs turn into
// ---------------------------------------------------------------------------------------------------------------
S('redstray', 'Red Stray', 'Fire', [55, 65, 45, 60, 45, 65], 'redhound', 'Sleeps against the boiler. Nobody remembers letting it in.',
  'jolly|Flash Fire|Passho Berry|Flame Wheel,Bite,Quick Attack,Howl',
  'timid|Blaze|Focus Sash|Flamethrower,Will-O-Wisp,Dark Pulse,Sunny Day');
S('redhound', 'Red Hound', 'Fire', [75, 85, 65, 75, 60, 80], 'redbehemoth', 'Well fed now, and warm to the touch. The coal scuttle keeps emptying.',
  'adamant|Intimidate|Charcoal|Flare Blitz,Crunch,Quick Attack,Howl',
  'modest|Flash Fire|Life Orb|Flamethrower,Dark Pulse,Will-O-Wisp,Extrasensory');
S('redbehemoth', 'Red Behemoth', 'Fire/Dark', [105, 115, 85, 80, 70, 75], 'redcolossus', 'It stopped fitting in the kennel, then in the yard.',
  'adamant|Intimidate|Life Orb|Flare Blitz,Crunch,Sucker Punch,Superpower',
  'sage|Flash Fire|Leftovers|Lava Plume,Dark Pulse,Will-O-Wisp,Protect',
  'brute|Anger Point|Choice Band|Flare Blitz,Crunch,Earthquake,Extreme Speed',
  'jolly|Quick Feet|Lum Berry|Fire Fang,Crunch,Swords Dance,Sucker Punch');
S('redcolossus', 'Red Colossus', 'Dark/Dragon', [120, 135, 100, 90, 95, 70], '', 'The leash is still on it, somewhere under all that.',
  'adamant|Intimidate|Leftovers|Crunch,Dragon Dance,Outrage,Earthquake',
  'brute|Reckless|Life Orb|Dragon Rush,Crunch,Flare Blitz,Sucker Punch');
S('wolfcub', 'Lupine Cub', 'Normal', [50, 65, 45, 40, 45, 75], 'wolf', 'Practises its howl where it thinks no one can hear.',
  'jolly|Technician|Chople Berry|Headbutt,Bite,Quick Attack,Howl',
  'jolly|Quick Feet|Silk Scarf|Return,Crunch,Quick Attack,Yawn');
S('wolf', 'Lupine', 'Dark', [70, 95, 65, 55, 60, 90], 'alpha', 'Looks at the gate latch the way other dogs look at food.',
  'jolly|Intimidate|Black Glasses|Crunch,Ice Fang,Sucker Punch,Swords Dance',
  'adamant|Quick Feet|Toxic Orb|Crunch,Facade,Fire Fang,Quick Attack');
S('alpha', 'White Wolf', 'Dark/Ice', [80, 115, 75, 70, 75, 110], '', 'The rest go where it looks. Snow follows it in under the door.',
  'jolly|Inner Focus|Life Orb|Crunch,Ice Punch,Ice Shard,Swords Dance',
  'jolly|Snow Warning|Focus Sash|Blizzard,Crunch,Ice Shard,Taunt',
  'adamant|Snow Cloak|Choice Band|Crunch,Avalanche,Close Combat,Ice Shard',
  'jolly|Steadfast|Chople Berry|Ice Fang,Crunch,Taunt,Extreme Speed');
S('direwolfpup', 'Aenocyon Pup', 'Rock', [60, 70, 65, 35, 45, 60], 'direwolf', 'Ten thousand years late for dinner, and cross about it.',
  'adamant|Rock Head|Focus Band|Rock Slide,Bite,Rock Polish,Headbutt',
  'jolly|Sand Veil|Hard Stone|Rock Slide,Fire Fang,Sandstorm,Headbutt');
S('direwolf', 'Aenocyon', 'Rock/Fighting', [80, 100, 80, 40, 60, 75], 'skeletoncanine', 'Heavier in the jaw than anything that hunts today.',
  'adamant|Intimidate|Muscle Band|Rock Slide,Brick Break,Crunch,Rock Polish',
  'jolly|Rock Head|Choice Band|Head Smash,Close Combat,Crunch,Thunder Fang');
S('skeletoncanine', 'Bone Hound', 'Rock/Ghost', [75, 125, 95, 50, 80, 100], '', 'Extinction did not take. It still knows its name.',
  'jolly|Rock Head|Life Orb|Head Smash,Shadow Claw,Shadow Sneak,Earthquake',
  'adamant|Battle Armor|Spell Tag|Shadow Claw,Stone Edge,Superpower,Rock Polish',
  'impish|Sand Stream|Leftovers|Rock Slide,Shadow Claw,Stealth Rock,Will-O-Wisp',
  'jolly|Rock Head|Choice Scarf|Head Smash,Shadow Claw,Fire Fang,Thunder Fang');
S('coyote', 'Ganywa', 'Normal', [55, 60, 45, 60, 45, 75], 'chime1', 'It laughs outside at night in a voice you half know.',
  'naive|Inner Focus|Bright Powder|Return,Bite,Quick Attack,Taunt',
  'timid|Trace|Silk Scarf|Hyper Voice,Dark Pulse,Encore,Nasty Plot');
S('chime1', 'Imp', 'Dark', [65, 90, 60, 75, 60, 80], 'thedaus', 'Halfway through a coat it is not sure how to wear.',
  'jolly|Iron Fist|Life Orb|Crunch,Mach Punch,Fire Punch,Taunt',
  'timid|Inner Focus|Black Glasses|Dark Pulse,Nasty Plot,Flamethrower,Vacuum Wave');
S('thedaus', 'Dogman', 'Dark/Fighting', [90, 125, 80, 60, 75, 95], '', 'Stands up when you turn your back. You can hear the knees.',
  'adamant|Intimidate|Life Orb|Close Combat,Crunch,Sucker Punch,Swords Dance',
  'brute|No Guard|Leftovers|Dynamic Punch,Crunch,Mach Punch,Bulk Up',
  'jolly|Guts|Flame Orb|Facade,Close Combat,Crunch,Mach Punch',
  'jolly|Inner Focus|Choice Scarf|Close Combat,Night Slash,Ice Punch,Stone Edge');
S('jackal', 'Jackal', 'Ground', [55, 75, 50, 55, 50, 85], 'hyena', 'Follows a coffin at a respectful distance.',
  'jolly|Quick Feet|Razor Claw|Dig,Bite,Quick Attack,Howl',
  'timid|Sand Veil|Soft Sand|Earth Power,Dark Pulse,Will-O-Wisp,Sand Attack');
S('hyena', 'Hyena', 'Ground/Dark', [90, 115, 80, 55, 70, 95], '', 'The bones go in too. Nothing is left to bury.',
  'jolly|Hyper Cutter|Life Orb|Earthquake,Crunch,Fire Fang,Swords Dance',
  'adamant|Intimidate|Choice Scarf|Earthquake,Crunch,Superpower,Thunder Fang',
  'brute|Sand Stream|Leftovers|Earthquake,Crunch,Rock Slide,Toxic',
  'jolly|Quick Feet|Focus Sash|Crunch,Earthquake,Sucker Punch,Howl');
S('bloodhound', 'Talbot', 'Normal', [95, 95, 80, 50, 90, 75], '', 'Has never once lost a scent. Has several times wished to.',
  'brute|Scrappy|Leftovers|Body Slam,Earthquake,Crunch,Howl',
  'careful|Intimidate|Sitrus Berry|Return,Heal Bell,Pursuit,Yawn',
  'adamant|Scrappy|Choice Band|Return,Crunch,Superpower,Fire Fang',
  'brute|Thick Fat|Lum Berry|Body Slam,Curse,Rest,Pursuit');

// ---------------------------------------------------------------------------------------------------------------
// Hooves
// ---------------------------------------------------------------------------------------------------------------
S('elkfawn', 'Wapiti Calf', 'Grass', [60, 50, 50, 60, 55, 65], 'elk', 'Its spots move a little, like light through leaves.',
  'timid|Chlorophyll|Yache Berry|Energy Ball,Leech Seed,Sunny Day,Synthesis',
  'jolly|Serene Grace|Miracle Seed|Seed Bomb,Headbutt,Quick Attack,Stun Spore');
S('elk', 'Wapiti', 'Grass/Normal', [80, 90, 70, 65, 70, 80], 'moosebuck demonelk', 'What it eats this winter decides what it is by spring.',
  'adamant|Intimidate|Muscle Band|Return,Seed Bomb,Megahorn,Swords Dance',
  'jolly|Chlorophyll|Life Orb|Double-Edge,Leaf Blade,Quick Attack,Sunny Day');
S('moosebuck', 'Caribou', 'Ice/Ground', [110, 125, 80, 60, 70, 80], '', 'Walks the frozen river in the dark and is never wrong about the ice.',
  'adamant|Thick Fat|Life Orb|Earthquake,Ice Shard,Avalanche,Superpower',
  'jolly|Snow Warning|Choice Band|Earthquake,Avalanche,Megahorn,Ice Shard',
  'impish|Thick Fat|Leftovers|Earthquake,Ice Fang,Stealth Rock,Roar',
  'adamant|Snow Cloak|Choice Scarf|Earthquake,Ice Fang,Megahorn,Stone Edge');
S('demonelk', 'Wendigo', 'Ghost/Ice', [85, 115, 70, 105, 75, 90], '', 'It got hungry, and there was only the herd.',
  'naive|Pressure|Life Orb|Shadow Claw,Ice Beam,Shadow Sneak,Superpower',
  'timid|Pressure|Expert Belt|Shadow Ball,Ice Beam,Calm Mind,Confuse Ray',
  'jolly|Ice Body|Spell Tag|Shadow Claw,Ice Punch,Sucker Punch,Curse',
  'timid|Snow Warning|Wise Glasses|Blizzard,Shadow Ball,Energy Ball,Destiny Bond');
S('pronghorn', 'Tetrameryx', 'Rock/Electric', [70, 95, 65, 90, 65, 110], '', 'Four horns, and the air between them hums before a storm.',
  'timid|Static|Life Orb|Thunderbolt,Power Gem,Extrasensory,Agility',
  'jolly|Motor Drive|Expert Belt|Rock Slide,Volt Tackle,Megahorn,Rock Polish',
  'timid|Motor Drive|Choice Specs|Thunderbolt,Power Gem,Weather Ball,Signal Beam',
  'jolly|Rock Head|Focus Sash|Volt Tackle,Stone Edge,Stealth Rock,Thunder Wave');
S('stallion', 'Stallion', 'Fire/Steel', [80, 110, 85, 60, 70, 100], '', 'Shod at the Factory forge. The sparks never went out.',
  'jolly|Reckless|Life Orb|Flare Blitz,Meteor Mash,Megahorn,Quick Attack',
  'adamant|Flash Fire|Leftovers|Iron Head,Flame Wheel,Agility,Swords Dance',
  'jolly|Flash Fire|Choice Band|Flare Blitz,Iron Head,Megahorn,Stone Edge',
  'impish|Flame Body|Shuca Berry|Iron Head,Flame Wheel,Will-O-Wisp,Roar');
S('wildbull', 'Friesian', 'Normal/Fighting', [90, 115, 90, 40, 70, 90], '', 'Gentle until the bell. It thinks every bell is for it.',
  'jolly|Intimidate|Choice Band|Double-Edge,Close Combat,Earthquake,Stone Edge',
  'brute|Intimidate|Shell Bell|Return,Cross Chop,Milk Drink,Bulk Up',
  'adamant|Anger Point|Lum Berry|Return,Close Combat,Zen Headbutt,Swords Dance',
  'jolly|Thick Fat|Choice Scarf|Double-Edge,Close Combat,Megahorn,Rock Slide');
S('hoovedskeleton', 'Gnu', 'Ground/Normal', [100, 105, 85, 45, 75, 80], '', 'One is a cow. A thousand is weather.',
  'adamant|Reckless|Choice Band|Earthquake,Double-Edge,Giga Impact,Stone Edge',
  'impish|Intimidate|Leftovers|Earthquake,Body Slam,Slack Off,Roar',
  'jolly|Rock Head|Life Orb|Double-Edge,Earthquake,Rock Slide,Agility',
  'brute|Thick Fat|Chople Berry|Earthquake,Return,Zen Headbutt,Curse');
S('blackgoat', 'Judas', 'Dark/Psychic', [70, 65, 70, 115, 85, 95], '', 'Leads the flock up the ramp, and is always given the bell back.',
  'timid|Pressure|Focus Sash|Psychic,Dark Pulse,Memento,Taunt',
  'timid|Synchronize|Life Orb|Dark Pulse,Psychic,Nasty Plot,Focus Blast',
  'calm|Inner Focus|Light Clay|Psychic,Reflect,Light Screen,Destiny Bond',
  'modest|Magic Guard|Wise Glasses|Dark Pulse,Psychic,Energy Ball,Hypnosis');
S('dromedary', 'Dromedary', 'Fire/Ground', [95, 85, 80, 105, 75, 45], '', 'Carries its own summer around in the hump.',
  'quiet|Drought|Leftovers|Lava Plume,Earth Power,Solar Beam,Yawn',
  'quiet|Solid Rock|White Herb|Overheat,Earthquake,Ancient Power,Trick Room',
  'modest|Solid Rock|Choice Specs|Fire Blast,Earth Power,Solar Beam,Ancient Power',
  'sage|Flash Fire|Passho Berry|Lava Plume,Earth Power,Stealth Rock,Will-O-Wisp');

// ---------------------------------------------------------------------------------------------------------------
// Stone that learned to walk
// ---------------------------------------------------------------------------------------------------------------
S('stonewall', 'Boulder', 'Rock', [55, 70, 105, 30, 50, 25], 'rhino', 'It was on the other side of the yard yesterday.',
  'impish|Sturdy|Leftovers|Rock Slide,Stealth Rock,Counter,Explosion',
  'brave|Rock Head|Hard Stone|Head Smash,Rock Blast,Trick Room,Explosion');
S('rhino', 'Ivory Tusk', 'Rock/Ground', [90, 100, 105, 40, 50, 40], 'elephant', 'The moss came off first. Then it opened an eye.',
  'brute|Solid Rock|Rindo Berry|Earthquake,Rock Slide,Megahorn,Rock Polish',
  'impish|Sturdy|Leftovers|Earthquake,Stone Edge,Horn Drill,Roar');
S('elephant', 'Elephant', 'Ground/Psychic', [125, 110, 100, 80, 85, 45], '', 'Remembers being a mountain, and who quarried it.',
  'brute|Solid Rock|Leftovers|Earthquake,Zen Headbutt,Knock Off,Stealth Rock',
  'brave|Own Tempo|Life Orb|Earthquake,Zen Headbutt,Hammer Arm,Trick Room',
  'careful|Intimidate|Sitrus Berry|Earthquake,Psychic,Calm Mind,Slack Off',
  'brute|Thick Fat|Quick Claw|Earthquake,Zen Headbutt,Stone Edge,Fissure');

// ---------------------------------------------------------------------------------------------------------------
// Small and furred
// ---------------------------------------------------------------------------------------------------------------
S('rabbit', 'Rabbit', 'Normal', [55, 36, 45, 55, 50, 85], 'experimentA warren', 'Cage nine. The label has been changed twice.',
  'jolly|Huge Power|Focus Band|Return,Quick Attack,Bounce,Encore',
  'timid|Own Tempo|Silk Scarf|Hyper Voice,Yawn,Wish,Protect');
S('experimentA', 'Experiment', 'Normal/Psychic', [70, 65, 60, 85, 70, 90], 'experimentB', 'The stitches are neat. The questions they asked it were not.',
  'timid|Trace|Twisted Spoon|Psychic,Hyper Voice,Calm Mind,Recover',
  'timid|Download|Life Orb|Tri Attack,Psychic,Shadow Ball,Thunderbolt');
S('experimentB', 'Experiment II', 'Dragon/Psychic', [80, 90, 75, 120, 80, 105], '', 'It grew the wings itself. That was not in the notes.',
  'timid|Levitate|Life Orb|Dragon Pulse,Psychic,Focus Blast,Recover',
  'modest|Download|Choice Specs|Draco Meteor,Psychic,Shadow Ball,Thunderbolt',
  'jolly|Adaptability|Lum Berry|Dragon Dance,Outrage,Zen Headbutt,Fire Punch',
  'timid|Trace|Expert Belt|Psychic,Dragon Pulse,Flamethrower,Thunder Wave');
S('warren', 'Coneygree', 'Grass/Ground', [125, 95, 110, 60, 95, 35], '', 'Many small hearts, one hill.',
  'impish|Arena Trap|Leftovers|Earthquake,Leech Seed,Seed Bomb,Synthesis',
  'careful|Effect Spore|Leftovers|Earthquake,Stun Spore,Seed Bomb,Wish',
  'brute|Own Tempo|Quick Claw|Earthquake,Wood Hammer,Return,Fissure',
  'careful|Arena Trap|Yache Berry|Seed Bomb,Toxic,Protect,Dig');
S('fieldmice', 'Voles', 'Normal', [50, 60, 45, 35, 45, 80], 'beaver ratking', 'Three of them share one opinion, and it is about grain.',
  'jolly|Guts|Persim Berry|Hyper Fang,Bite,Quick Attack,Super Fang',
  'jolly|Hustle|Focus Sash|Endeavor,Quick Attack,Return,Swords Dance');
S('beaver', 'Muskrat', 'Water', [75, 80, 70, 60, 65, 70], 'capybara', 'Left alone for one afternoon, it dams the wash-house.',
  'adamant|Swift Swim|Mystic Water|Waterfall,Super Fang,Aqua Jet,Swords Dance',
  'careful|Simple|Chesto Berry|Waterfall,Curse,Amnesia,Rest');
S('capybara', 'Capybara', 'Water/Normal', [130, 80, 80, 85, 110, 40], '', 'Everything sits down next to it sooner or later.',
  'careful|Early Bird|Leftovers|Body Slam,Curse,Rest,Sleep Talk',
  'calm|Unaware|Leftovers|Surf,Wish,Protect,Yawn',
  'sage|Water Absorb|Choice Specs|Surf,Hyper Voice,Ice Beam,Focus Blast',
  'calm|Thick Fat|Rindo Berry|Surf,Toxic,Milk Drink,Encore');
S('ratking', 'The Vika', 'Poison/Dark', [85, 105, 75, 60, 75, 100], '', 'Six heads, one knot, no agreement.',
  'jolly|Skill Link|Life Orb|Poison Jab,Crunch,Sucker Punch,Swords Dance',
  'jolly|Guts|Toxic Orb|Facade,Crunch,Gunk Shot,Super Fang',
  'jolly|Hustle|Choice Scarf|Gunk Shot,Crunch,U-turn,Return',
  'adamant|Quick Feet|Focus Sash|Poison Jab,Night Slash,Super Fang,Taunt');
S('squirrel', 'Squirrel', 'Electric', [60, 60, 55, 75, 65, 105], '', 'Stores acorns, batteries, and the memory of who saw.',
  'timid|Static|Focus Sash|Thunderbolt,Thunder Wave,Charge Beam,Encore',
  'jolly|Volt Absorb|Life Orb|Volt Tackle,Quick Attack,Super Fang,U-turn');
S('oppossum', 'Possum', 'Normal/Ghost', [70, 75, 65, 75, 75, 85], '', 'Dies often, and with great feeling.',
  'jolly|Unburden|Liechi Berry|Return,Shadow Claw,Sucker Punch,Swords Dance',
  'calm|Aftermath|Leftovers|Night Shade,Will-O-Wisp,Yawn,Destiny Bond');
S('raccoon', 'Trash Panda', 'Normal/Dark', [75, 90, 65, 65, 65, 95], '', 'Has the only full set of keys in the building.',
  'jolly|Technician|Life Orb|Fake Out,Double Hit,Knock Off,Faint Attack',
  'timid|Limber|Choice Scarf|Switcheroo,Dark Pulse,Hyper Voice,Shadow Ball');
S('skunk', 'Polecat', 'Poison/Dark', [110, 95, 80, 85, 80, 75], '', 'Gives fair warning. Gives it for a week.',
  'brute|Aftermath|Black Sludge|Poison Jab,Crunch,Sucker Punch,Explosion',
  'calm|Aftermath|Leftovers|Sludge Bomb,Dark Pulse,Toxic,Taunt',
  'adamant|Sticky Hold|Shuca Berry|Poison Jab,Night Slash,Pursuit,Howl',
  'modest|Aftermath|Wise Glasses|Dark Pulse,Sludge Bomb,Flamethrower,Memento');
S('mole', 'Moldwarp', 'Ground/Steel', [85, 115, 70, 40, 65, 95], '', 'Every tunnel under the Factory was its idea.',
  'jolly|Sand Veil|Life Orb|Earthquake,Iron Head,Rock Slide,Swords Dance',
  'adamant|Arena Trap|Focus Sash|Earthquake,Metal Claw,Stealth Rock,Rapid Spin',
  'jolly|Mold Breaker|Choice Band|Earthquake,Iron Head,Stone Edge,X-Scissor',
  'jolly|Sand Stream|Bright Powder|Earthquake,Iron Head,Double Team,Fissure');
S('porcupine', 'Hedgehog', 'Steel', [55, 65, 80, 50, 65, 70], 'armadillo', 'A handful of nails with a face at one end.',
  'impish|Rough Skin|Shuca Berry|Iron Head,Spikes,Rapid Spin,Yawn',
  'brave|Rough Skin|Metal Coat|Gyro Ball,Rock Slide,Curse,Explosion');
S('armadillo', 'Armadillo', 'Steel/Rock', [85, 95, 145, 45, 85, 45], '', 'The bullet came back. That is all the record says.',
  'impish|Battle Armor|Leftovers|Iron Head,Stone Edge,Stealth Rock,Roar',
  'brave|Solid Rock|Metal Coat|Gyro Ball,Stone Edge,Iron Defense,Earthquake',
  'impish|Sturdy|Shuca Berry|Rock Slide,Iron Head,Toxic,Protect',
  'brute|Rock Head|Chople Berry|Head Smash,Iron Head,Earthquake,Explosion');
S('stoat', 'Ermine', 'Ice', [55, 75, 50, 50, 50, 95], 'wolverine', 'White all winter. The red on its bib is not its own.',
  'jolly|Technician|Wide Lens|Ice Fang,Quick Attack,Bite,Swords Dance',
  'jolly|Inner Focus|Never-Melt Ice|Ice Punch,Ice Shard,Brick Break,Taunt');
S('wolverine', 'Carcajou', 'Ice/Fighting', [80, 120, 75, 45, 70, 100], '', 'Thirty pounds. The bear gave up the deer.',
  'jolly|Hyper Cutter|Life Orb|Close Combat,Ice Punch,Ice Shard,Night Slash',
  'adamant|Guts|Flame Orb|Facade,Close Combat,Avalanche,Mach Punch',
  'jolly|Technician|Choice Band|Ice Punch,Close Combat,Ice Shard,Crunch',
  'adamant|Anger Point|Focus Sash|Close Combat,Ice Punch,Swords Dance,Ice Shard');
S('riverotter', 'Mustelid', 'Water/Fighting', [80, 100, 65, 70, 65, 110], '', 'Keeps a favourite stone, and knows where to put it.',
  'jolly|Swift Swim|Life Orb|Waterfall,Close Combat,Aqua Jet,Ice Punch',
  'adamant|Technician|Mystic Water|Aqua Jet,Mach Punch,Drain Punch,Bulk Up',
  'jolly|Water Absorb|Choice Scarf|Waterfall,Close Combat,Ice Punch,Rock Slide',
  'adamant|Swift Swim|Rindo Berry|Waterfall,Brick Break,Rain Dance,Encore');
S('cat', 'Felis', 'Dark', [55, 60, 50, 65, 55, 100], 'anubis', 'Nine tallies on the wall. Five are crossed out.',
  'jolly|Limber|Razor Claw|Fake Out,Night Slash,U-turn,Hypnosis',
  'timid|Insomnia|Black Glasses|Dark Pulse,Nasty Plot,Hypnosis,Shadow Ball');
S('anubis', 'Anubis', 'Ghost/Psychic', [70, 65, 75, 110, 95, 95], '', 'The tenth life is the long one.',
  'timid|Insomnia|Life Orb|Shadow Ball,Psychic,Aura Sphere,Calm Mind',
  'timid|Bad Dreams|Leftovers|Shadow Ball,Hypnosis,Dream Eater,Substitute',
  'modest|Magic Guard|Choice Specs|Shadow Ball,Psychic,Energy Ball,Trick',
  'calm|Magic Guard|Colbur Berry|Psychic,Will-O-Wisp,Wish,Shadow Ball');
S('bat', 'Tadarida', 'Poison/Flying', [80, 85, 75, 75, 75, 120], '', 'Maps the dark by shouting at it.',
  'jolly|Inner Focus|Life Orb|Brave Bird,Cross Poison,U-turn,Roost',
  'timid|Tinted Lens|Black Sludge|Air Slash,Sludge Bomb,Heat Wave,Nasty Plot',
  'jolly|Inner Focus|Leftovers|Wing Attack,Toxic,Taunt,Roost',
  'timid|Inner Focus|Bright Powder|Sludge Bomb,Air Slash,Confuse Ray,Double Team');

// ---------------------------------------------------------------------------------------------------------------
// Bears
// ---------------------------------------------------------------------------------------------------------------
S('grizzly', 'Kodiak', 'Normal', [85, 95, 65, 45, 60, 60], 'maritimus', 'Rented once. The renter was rented next.',
  'adamant|Guts|Flame Orb|Facade,Crunch,Brick Break,Swords Dance',
  'brute|Thick Fat|Sitrus Berry|Belly Drum,Return,Earthquake,Quick Attack');
S('maritimus', 'Maritimus', 'Water/Ice', [115, 120, 85, 70, 80, 65], '', 'Swam here. Do not ask from where, or what it ate.',
  'brute|Thick Fat|Leftovers|Waterfall,Avalanche,Aqua Jet,Superpower',
  'adamant|Thick Fat|Choice Band|Waterfall,Ice Punch,Earthquake,Aqua Jet',
  'quiet|Snow Warning|Life Orb|Blizzard,Surf,Focus Blast,Ice Shard',
  'brute|Snow Cloak|Quick Claw|Waterfall,Ice Punch,Curse,Sheer Cold');

// ---------------------------------------------------------------------------------------------------------------
// Feathers
// ---------------------------------------------------------------------------------------------------------------
S('raven', 'Corvus', 'Dark/Flying', [55, 70, 45, 60, 45, 80], 'vulture', 'Brings you a button. Watches what you do with it.',
  'jolly|Super Luck|Scope Lens|Wing Attack,Night Slash,Sucker Punch,Roost',
  'timid|Insomnia|Sharp Beak|Air Slash,Dark Pulse,Nasty Plot,Taunt');
S('vulture', 'Condor', 'Dark/Flying', [95, 80, 80, 50, 75, 65], 'lammergier', 'Patience with a wingspan.',
  'careful|Insomnia|Sitrus Berry|Drill Peck,Knock Off,Roost,Whirlwind',
  'brute|Super Luck|Sharp Beak|Brave Bird,Payback,Tailwind,Roost');
S('lammergier', 'Barbatus', 'Steel/Flying', [85, 92, 120, 45, 80, 75], '', 'Eats bone, bathes in rust, and wears the colour well.',
  'impish|Rock Head|Leftovers|Drill Peck,Iron Head,Roost,Spikes',
  'adamant|Reckless|Sharp Beak|Brave Bird,Iron Head,Swords Dance,Roost',
  'impish|Sturdy|Leftovers|Steel Wing,Stealth Rock,Whirlwind,Roost',
  'jolly|Rock Head|Choice Band|Brave Bird,Iron Head,U-turn,Night Slash');
S('magpie', 'Lark', 'Normal/Flying', [55, 65, 50, 60, 50, 85], 'eagle', 'First up. Insufferable about it.',
  'jolly|Technician|Charti Berry|Wing Attack,Quick Attack,U-turn,Roost',
  'timid|Serene Grace|Silk Scarf|Hyper Voice,Air Slash,Encore,Tailwind');
S('eagle', 'Eagle', 'Electric/Flying', [80, 105, 75, 95, 75, 100], '', 'The storm keeps to its left, and a little behind.',
  'timid|Drizzle|Life Orb|Thunder,Air Slash,Heat Wave,Roost',
  'adamant|Volt Absorb|Power Herb|Fly,Thunder Punch,Roost,Agility',
  'naive|Pressure|Expert Belt|Thunderbolt,Drill Peck,U-turn,Heat Wave',
  'modest|Pressure|Choice Specs|Thunderbolt,Air Slash,Heat Wave,Signal Beam');
S('goose', 'Goose', 'Flying/Fighting', [60, 80, 55, 40, 50, 75], 'swan', 'There is no reason. There was never a reason.',
  'jolly|Anger Point|Sharp Beak|Wing Attack,Brick Break,Quick Attack,Swords Dance',
  'adamant|Steadfast|Black Belt|Drill Peck,Close Combat,Screech,Roost');
S('swan', 'Swan', 'Water/Flying', [90, 70, 80, 105, 100, 80], '', 'It has forgiven everyone, and kept the list.',
  'modest|Serene Grace|Wise Glasses|Surf,Air Slash,Ice Beam,Roost',
  'calm|Natural Cure|Leftovers|Surf,Air Slash,Feather Dance,Roost',
  'timid|Drizzle|Mystic Water|Hydro Pump,Air Slash,Perish Song,Protect',
  'modest|Natural Cure|Choice Specs|Hydro Pump,Air Slash,Ice Beam,Weather Ball');
S('sparrow', 'Parakeet', 'Grass/Flying', [70, 75, 65, 85, 70, 95], '', 'Says what the last owner said. In the last owner\'s voice.',
  'timid|Chlorophyll|White Herb|Leaf Storm,Air Slash,Hyper Voice,Sunny Day',
  'jolly|Technician|Miracle Seed|Aerial Ace,Seed Bomb,Swords Dance,Quick Attack');

// ---------------------------------------------------------------------------------------------------------------
// Scales and shells
// ---------------------------------------------------------------------------------------------------------------
S('skink', 'Whiptail', 'Grass', [50, 60, 45, 60, 45, 80], 'iguana', 'Leaves you holding the tail. It is a decent tail.',
  'jolly|Overgrow|Liechi Berry|Leaf Blade,Quick Attack,Dragon Claw,Swords Dance',
  'timid|Sand Veil|Miracle Seed|Energy Ball,Leech Seed,Substitute,Dragon Breath');
S('iguana', 'Iguana', 'Grass/Dragon', [75, 80, 75, 75, 65, 70], 'adder', 'Sat on the warm pipe until it got ideas.',
  'adamant|Overgrow|Dragon Fang|Leaf Blade,Dragon Claw,Dragon Dance,Synthesis',
  'modest|Chlorophyll|Yache Berry|Solar Beam,Dragon Pulse,Sunny Day,Weather Ball');
S('adder', 'Komodo', 'Poison/Dragon', [100, 120, 90, 65, 75, 80], '', 'One bite, then it walks behind you. It has all week.',
  'jolly|Poison Point|Life Orb|Dragon Claw,Poison Jab,Earthquake,Dragon Dance',
  'careful|Shed Skin|Black Sludge|Dragon Claw,Protect,Toxic,Substitute',
  'adamant|Intimidate|Choice Band|Outrage,Gunk Shot,Earthquake,Crunch',
  'adamant|Hyper Cutter|Yache Berry|Dragon Claw,Poison Jab,Fire Fang,Swords Dance');
S('geck', 'Gecko', 'Grass/Electric', [55, 60, 55, 80, 60, 100], '', 'Runs on the ceiling, the wall, and mostly nerve.',
  'timid|Static|Focus Sash|Thunderbolt,Energy Ball,Thunder Wave,Leech Seed',
  'timid|Adaptability|Magnet|Discharge,Giga Drain,Extrasensory,U-turn');
S('tsuchinoko', 'Tsuchinoko', 'Poison', [75, 60, 60, 45, 55, 40], 'rattler', 'A fat snake that tells lies. Believes them, too.',
  'careful|Serene Grace|Sitrus Berry|Poison Fang,Body Slam,Glare,Yawn',
  'brute|Rock Head|Poison Barb|Poison Jab,Double-Edge,Sucker Punch,Glare');
S('rattler', 'Viper', 'Poison', [70, 95, 70, 65, 65, 75], 'ouroboros', 'The rattle is a courtesy. It is not a long one.',
  'jolly|Intimidate|Poison Barb|Poison Jab,Earthquake,Glare,Sucker Punch',
  'naive|Shed Skin|Life Orb|Gunk Shot,Dark Pulse,Flamethrower,Glare');
S('ouroboros', 'Jörmungandr', 'Dragon/Ghost', [95, 115, 95, 95, 95, 90], '', 'It has been swallowing since the start of the world. Nearly done.',
  'adamant|Shed Skin|Lum Berry|Outrage,Shadow Claw,Earthquake,Toxic',
  'jolly|Marvel Scale|Power Herb|Shadow Force,Dragon Claw,Extreme Speed,Fire Punch');
S('mudturtle', 'Box Turtle', 'Ground', [60, 65, 90, 40, 60, 30], 'riversnapper', 'Comes with its own lid.',
  'impish|Battle Armor|Quick Claw|Earthquake,Seed Bomb,Protect,Toxic',
  'brave|Sturdy|Soft Sand|Earthquake,Rock Slide,Curse,Yawn');
S('riversnapper', 'Galapagos', 'Ground/Grass', [115, 95, 120, 60, 85, 30], '', 'Older than the Factory. Has outlived two of its owners.',
  'impish|Battle Armor|Leftovers|Earthquake,Leech Seed,Synthesis,Seed Bomb',
  'brave|Overgrow|Miracle Seed|Power Whip,Earthquake,Stone Edge,Curse',
  'careful|Sturdy|Yache Berry|Earthquake,Giga Drain,Toxic,Protect',
  'brute|Solid Rock|Chesto Berry|Wood Hammer,Earthquake,Curse,Rest');
S('tortoiseshell', 'Tortoise Shell', 'Rock/Water', [60, 45, 130, 45, 105, 15], 'hodag', 'Empty. Knock, and it knocks back.',
  'impish|Sturdy|Leftovers|Toxic,Protect,Rock Slide,Surf',
  'calm|Water Absorb|Chesto Berry|Surf,Ancient Power,Cosmic Power,Rest');
S('hodag', 'Gleaner', 'Rock/Dark', [105, 130, 120, 70, 95, 60], '', 'Something moved in, and went out to furnish the place.',
  'adamant|Sand Stream|Leftovers|Stone Edge,Crunch,Earthquake,Rock Polish',
  'careful|Pressure|Chesto Berry|Rock Slide,Payback,Curse,Rest');
S('caiman', 'Caiman', 'Water/Dragon', [85, 105, 90, 65, 75, 80], '', 'A log. A log. A log. Not a log.',
  'adamant|Hyper Cutter|Life Orb|Waterfall,Dragon Claw,Dragon Dance,Ice Fang',
  'jolly|Swift Swim|Choice Band|Aqua Tail,Outrage,Crunch,Aqua Jet',
  'adamant|Torrent|Salac Berry|Waterfall,Dragon Claw,Substitute,Swords Dance',
  'brute|Intimidate|Haban Berry|Waterfall,Dragon Claw,Crunch,Thunder Fang');
S('tadpole', 'Polliwog', 'Water', [55, 40, 50, 65, 55, 60], 'bullfrog greatwhite', 'Will be a toad. Has been told it could be anything.',
  'modest|Swift Swim|Rindo Berry|Surf,Ice Beam,Hypnosis,Rain Dance',
  'timid|Water Absorb|Mystic Water|Surf,Mud Shot,Yawn,Encore');
S('bullfrog', 'Cane Toad', 'Water/Poison', [95, 75, 85, 95, 90, 70], '', 'Brought in to eat the beetles. Did not eat the beetles.',
  'sage|Drizzle|Black Sludge|Surf,Sludge Bomb,Ice Beam,Toxic',
  'calm|Poison Point|Leftovers|Surf,Toxic Spikes,Sludge Bomb,Haze',
  'modest|Swift Swim|Mystic Water|Hydro Pump,Sludge Bomb,Focus Blast,Rain Dance',
  'calm|Water Absorb|Payapa Berry|Surf,Toxic,Encore,Protect');
S('greatwhite', 'Bull Shark', 'Water/Ground', [85, 125, 65, 60, 60, 100], '', 'Came up the river, then up the drain.',
  'jolly|Swift Swim|Life Orb|Waterfall,Earthquake,Ice Fang,Aqua Jet',
  'adamant|Rough Skin|Choice Scarf|Waterfall,Earthquake,Crunch,Stone Edge',
  'adamant|Rough Skin|Rindo Berry|Earthquake,Waterfall,Swords Dance,Aqua Jet',
  'jolly|Speed Boost|Focus Sash|Waterfall,Earthquake,Crunch,Protect');

// ---------------------------------------------------------------------------------------------------------------
// Deep water
// ---------------------------------------------------------------------------------------------------------------
S('killerwhale', 'Killer Whale', 'Water/Dark', [120, 110, 85, 115, 85, 90], '', 'It has a name for you already. It is teaching it to the others.',
  'naive|Pressure|Life Orb|Surf,Crunch,Ice Beam,Aqua Jet',
  'modest|Drizzle|Choice Specs|Hydro Pump,Dark Pulse,Ice Beam,Focus Blast');
S('kraken', 'Kraken', 'Water/Psychic', [100, 95, 95, 125, 105, 80], '', 'The cistern is deeper than the plans say.',
  'modest|Clear Body|Leftovers|Muddy Water,Psychic,Ice Beam,Calm Mind',
  'timid|Drizzle|Life Orb|Hydro Pump,Psychic,Thunder,Recover');

// ---------------------------------------------------------------------------------------------------------------
// Crawlers and swarms
// ---------------------------------------------------------------------------------------------------------------
S('mealworm', 'Nightcrawler', 'Ground', [60, 45, 55, 45, 55, 40], 'silkworm', 'Swears it is a caterpillar. Has papers.',
  'impish|Arena Trap|Chesto Berry|Dig,Toxic,Protect,Rest',
  'jolly|Immunity|Focus Sash|Earthquake,Endeavor,Mud-Slap,String Shot');
S('silkworm', 'Silkworm', 'Bug', [65, 45, 60, 70, 75, 55], 'silkenmoth', 'The papers turned out to be real.',
  'calm|Shed Skin|Coba Berry|Bug Buzz,String Shot,Stun Spore,Protect',
  'modest|Compound Eyes|Silver Powder|Bug Buzz,Sleep Powder,Tail Glow,Energy Ball');
S('silkenmoth', 'Silken Moth', 'Bug/Psychic', [70, 50, 65, 120, 95, 100], '', 'Spins shrouds to order. Knows your measurements.',
  'timid|Tinted Lens|Life Orb|Bug Buzz,Psychic,Tail Glow,Air Slash',
  'timid|Compound Eyes|Focus Sash|Stun Spore,Bug Buzz,Psychic,Baton Pass',
  'modest|Magic Guard|Choice Specs|Bug Buzz,Psychic,Shadow Ball,U-turn',
  'calm|Shield Dust|Occa Berry|Bug Buzz,Psychic,Roost,Toxic');
S('workerant', 'Drone Ant', 'Bug', [45, 75, 65, 30, 45, 70], 'flyingant', 'Has a job. Is the job.',
  'jolly|Swarm|Salac Berry|X-Scissor,Dig,Bite,Swords Dance',
  'adamant|Hustle|Silver Powder|X-Scissor,Iron Head,Superpower,Screech');
S('flyingant', 'Winged Ant', 'Bug/Flying', [60, 85, 65, 60, 60, 100], 'antqueen', 'One warm evening, everyone is important.',
  'jolly|Speed Boost|Life Orb|X-Scissor,Wing Attack,Swords Dance,Baton Pass',
  'jolly|Swarm|Silver Powder|U-turn,Aerial Ace,Tailwind,Roost');
S('antqueen', 'Queen Ant', 'Bug/Ground', [105, 100, 110, 70, 90, 50], '', 'Has not moved in years. Everything else has.',
  'impish|Pressure|Leftovers|Attack Order,Earthquake,Heal Order,Defend Order',
  'brute|Swarm|Silver Powder|Attack Order,Earthquake,Stone Edge,Swords Dance',
  'careful|Arena Trap|Leftovers|Earthquake,Toxic,Heal Order,Spikes',
  'impish|Pressure|Occa Berry|Attack Order,Rock Slide,Heal Order,Toxic');
S('workerbee', 'Honeybee', 'Bug/Flying', [50, 70, 50, 50, 55, 90], 'bee', 'Will die for the hive, and mentions it often.',
  'jolly|Shield Dust|Focus Sash|U-turn,Wing Attack,Tailwind,Toxic',
  'jolly|Sniper|Scope Lens|Attack Order,Aerial Ace,Poison Jab,Swords Dance');
S('bee', 'Beehive', 'Bug/Poison', [120, 100, 110, 90, 105, 20], '', 'It hums in a chord. The chord is a warning.',
  'impish|Rough Skin|Black Sludge|Attack Order,Toxic Spikes,Heal Order,Toxic',
  'quiet|Effect Spore|Leftovers|Bug Buzz,Sludge Bomb,Heal Order,Defend Order',
  'brave|Skill Link|King\'s Rock|Pin Missile,Poison Jab,Curse,Heal Order',
  'calm|Pressure|Occa Berry|Sludge Bomb,Bug Buzz,Heal Order,Confuse Ray');
S('mantis', 'Stag Beetle', 'Bug', [60, 85, 70, 30, 50, 80], 'mantiseater', 'Wrestles for the best branch. All branches are the best.',
  'jolly|Hustle|Lum Berry|X-Scissor,Brick Break,Rock Slide,Swords Dance',
  'jolly|Swarm|Salac Berry|Megahorn,Reversal,Substitute,Guillotine');
S('mantiseater', 'Rhinoceros', 'Bug/Fighting', [85, 130, 95, 40, 80, 80], '', 'Lifts eight hundred times its weight. Prefers to be asked.',
  'adamant|Guts|Flame Orb|Facade,Megahorn,Close Combat,Swords Dance',
  'jolly|Mold Breaker|Choice Scarf|Megahorn,Close Combat,Earthquake,Stone Edge',
  'brute|Battle Armor|Leftovers|Megahorn,Brick Break,Bulk Up,Rest',
  'adamant|Hyper Cutter|Coba Berry|Megahorn,Close Combat,Guillotine,Swords Dance');
S('exoskeleton', 'Exoskeleton', 'Bug/Ghost', [50, 80, 90, 40, 60, 45], 'cicada', 'Someone climbed out of it. It waits where it was left.',
  'impish|Shed Skin|Occa Berry|X-Scissor,Shadow Sneak,Will-O-Wisp,Protect',
  'brave|Battle Armor|Spell Tag|Shadow Claw,X-Scissor,Trick Room,Curse');
S('cicada', 'Cicada', 'Bug/Electric', [65, 100, 65, 90, 65, 115], '', 'Seventeen years of silence. It has notes.',
  'timid|Tinted Lens|Life Orb|Bug Buzz,Thunderbolt,Hyper Voice,Roost',
  'adamant|Speed Boost|Focus Sash|X-Scissor,Thunder Fang,Swords Dance,Baton Pass',
  'jolly|Soundproof|Expert Belt|X-Scissor,Volt Tackle,U-turn,Night Slash',
  'modest|Swarm|Petaya Berry|Bug Buzz,Thunderbolt,Substitute,Tail Glow');
S('cockroach', 'Gokiburi', 'Bug/Steel', [60, 85, 95, 45, 70, 85], '', 'They sealed the room. They opened the room. Hello again.',
  'adamant|Swarm|Occa Berry|X-Scissor,Bullet Punch,Night Slash,Swords Dance',
  'impish|Battle Armor|Leftovers|Bug Bite,Gyro Ball,Toxic,Double Team');
S('arachnid', 'Tarantulas', 'Bug/Dark', [70, 100, 80, 55, 75, 80], '', 'Plural. Always plural.',
  'jolly|Hyper Cutter|Life Orb|X-Scissor,Night Slash,Sucker Punch,Swords Dance',
  'jolly|Insomnia|Leftovers|Bug Bite,Toxic Spikes,Knock Off,Sucker Punch');
S('scorpion', 'Scorpion', 'Poison/Ground', [75, 110, 115, 45, 75, 100], '', 'Glows a little under the inspection lamp.',
  'jolly|Poison Point|Life Orb|Earthquake,Cross Poison,Night Slash,Swords Dance',
  'jolly|Sniper|Scope Lens|Cross Poison,Earthquake,Stone Edge,Taunt',
  'impish|Battle Armor|Black Sludge|Earthquake,Toxic Spikes,Knock Off,Protect',
  'jolly|Sand Veil|Bright Powder|Earthquake,Poison Jab,Sandstorm,Double Team');
S('maggots', 'House Fly', 'Bug/Dark', [65, 70, 60, 95, 65, 110], '', 'First to every funeral.',
  'timid|Insomnia|Life Orb|Bug Buzz,Dark Pulse,Nasty Plot,Sludge Bomb',
  'timid|Compound Eyes|Focus Sash|Signal Beam,Will-O-Wisp,Taunt,U-turn',
  'modest|Swarm|Choice Specs|Bug Buzz,Dark Pulse,Sludge Bomb,Giga Drain',
  'timid|Compound Eyes|Bright Powder|Dark Pulse,Bug Buzz,Toxic,Protect');

// ---------------------------------------------------------------------------------------------------------------
// Roots, rot and timber
// ---------------------------------------------------------------------------------------------------------------
S('hyphae', 'Hyphae', 'Grass', [60, 55, 60, 60, 60, 40], 'mycelium', 'The cellar floor is only mostly floor.',
  'careful|Effect Spore|Leftovers|Giga Drain,Leech Seed,Spore,Protect',
  'adamant|Poison Heal|Toxic Orb|Seed Bomb,Spore,Facade,Swords Dance');
S('mycelium', 'Mycelium', 'Grass/Poison', [90, 95, 85, 95, 85, 65], '', 'It has read every root in the county.',
  'sage|Effect Spore|Black Sludge|Giga Drain,Sludge Bomb,Spore,Leech Seed',
  'brute|Poison Heal|Toxic Orb|Seed Bomb,Facade,Spore,Substitute',
  'adamant|Technician|Life Orb|Seed Bomb,Mach Punch,Spore,Swords Dance',
  'calm|Dry Skin|Coba Berry|Giga Drain,Toxic,Stun Spore,Synthesis');
S('felledtree', 'Great Oak', 'Ghost/Grass', [105, 110, 100, 60, 80, 40], '', 'The rope marks grew over. It did not forget the weight.',
  'impish|Natural Cure|Leftovers|Wood Hammer,Shadow Claw,Leech Seed,Will-O-Wisp',
  'brute|Reckless|Quick Claw|Wood Hammer,Shadow Claw,Earthquake,Curse',
  'brave|Pressure|Colbur Berry|Shadow Claw,Wood Hammer,Trick Room,Explosion',
  'careful|Natural Cure|Occa Berry|Seed Bomb,Night Shade,Leech Seed,Rest');
S('dam', 'Dam', 'Water/Grass', [95, 65, 115, 65, 95, 20], '', 'A heap of sticks with a grudge against the river.',
  'impish|Water Absorb|Leftovers|Waterfall,Leech Seed,Seed Bomb,Protect',
  'calm|Rain Dish|Leftovers|Surf,Giga Drain,Rain Dance,Stealth Rock');
S('amoeba', 'Protozoan', 'Poison/Psychic', [80, 60, 60, 80, 80, 60], '', 'Whatever is in front of it, it was first.',
  'bold|Limber|Quick Claw|Transform,Sludge Bomb,Psychic,Toxic',
  'calm|Sticky Hold|Sitrus Berry|Psychic,Sludge Bomb,Pain Split,Trick Room');

// ---------------------------------------------------------------------------------------------------------------
// The dead, and the badly put together
// ---------------------------------------------------------------------------------------------------------------
S('geist', 'Geist', 'Ghost', [50, 40, 45, 75, 60, 70], 'ghast', 'Cold spots in the corridor, and a smell of lilies.',
  'timid|Levitate|Colbur Berry|Shadow Ball,Icy Wind,Hypnosis,Will-O-Wisp',
  'timid|Magic Guard|Spell Tag|Shadow Ball,Thunderbolt,Destiny Bond,Pain Split');
S('ghast', 'Ghast', 'Ghost/Poison', [80, 85, 75, 80, 70, 45], 'reaper', 'It remembered the body. Not where the body had been.',
  'sage|Aftermath|Black Sludge|Shadow Ball,Sludge Bomb,Will-O-Wisp,Pain Split',
  'brave|Pressure|Payapa Berry|Shadow Punch,Poison Jab,Curse,Payback');
S('reaper', 'Reaper', 'Ghost/Dark', [75, 115, 100, 80, 100, 65], '', 'Promoted from within.',
  'adamant|Pressure|Life Orb|Shadow Claw,Night Slash,Shadow Sneak,Swords Dance',
  'careful|Pressure|Leftovers|Night Shade,Will-O-Wisp,Pursuit,Pain Split',
  'brute|Super Luck|Scope Lens|Shadow Claw,Night Slash,Psycho Cut,Sucker Punch',
  'careful|Shadow Tag|Chesto Berry|Shadow Claw,Toxic,Confuse Ray,Rest');
S('vertibrae', 'Husk', 'Ground', [50, 65, 85, 35, 55, 40], 'skeleton', 'Ribs first. The rest is on order.',
  'impish|Rock Head|Passho Berry|Bone Club,Stealth Rock,Rock Slide,Protect',
  'brave|Battle Armor|Soft Sand|Bonemerang,Double-Edge,Screech,Trick Room');
S('skeleton', 'Skeleton', 'Ghost/Ground', [65, 100, 85, 45, 65, 65], 'flamingskeleton', 'Came down to the furnace room to get warm.',
  'adamant|Rock Head|Life Orb|Earthquake,Shadow Claw,Stone Edge,Swords Dance',
  'jolly|Battle Armor|Focus Sash|Bonemerang,Shadow Sneak,Fire Punch,Substitute');
S('flamingskeleton', 'Flaming Skeleton', 'Ghost/Fire', [75, 115, 80, 100, 75, 95], '', 'Warm now.',
  'naive|Flame Body|Life Orb|Flare Blitz,Shadow Claw,Shadow Sneak,Swords Dance',
  'timid|Flash Fire|Expert Belt|Fire Blast,Shadow Ball,Will-O-Wisp,Energy Ball',
  'adamant|Rock Head|Charcoal|Flare Blitz,Shadow Claw,Earthquake,Will-O-Wisp',
  'timid|Levitate|Choice Scarf|Flamethrower,Shadow Ball,Energy Ball,Trick');
S('amalgam', 'Chimera', 'Fire/Dragon', [105, 115, 95, 115, 90, 100], '', 'Three appetites, one stomach, and a vote every morning.',
  'naive|Adaptability|Life Orb|Fire Blast,Dragon Claw,Earthquake,Crunch',
  'timid|Drought|Choice Specs|Flamethrower,Draco Meteor,Solar Beam,Dark Pulse');

// ---------------------------------------------------------------------------------------------------------------
// Where each stands in its line
// ---------------------------------------------------------------------------------------------------------------
for (const sp of Object.values(DEX)) for (const id of sp.evolves) {
  if (!DEX[id]) throw new Error(`${sp.name} grows into nothing called ${id}`);
  DEX[id].from = sp.id;
}
for (const sp of Object.values(DEX)) for (let at: Species | null = sp; at?.from; at = DEX[at.from]) sp.stage++;

export const SPECIES: Species[] = Object.values(DEX);

/** The whole family of a creature, from where the line begins, as rows of the same step. */
export const getLine = (id: string): string[][] => {
  let root = DEX[id];
  while (root.from) root = DEX[root.from];
  const rows: string[][] = [[root.id]];
  for (;;) {
    const next = rows[rows.length - 1].flatMap(x => DEX[x].evolves);
    if (!next.length) return rows;
    rows.push(next);
  }
};
