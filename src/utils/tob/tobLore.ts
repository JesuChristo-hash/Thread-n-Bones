import { ROOM_PROP_RULES } from './tobProps';
import { SUMP_LORE, SUMP_STRATA_LORE } from './tobSump';

export interface LoreEntry {
  title?: string;
  desc: string;
}

function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const CREATURE_RULES: Array<[RegExp, string]> = [
  // Act II's guardians, before the broader words their names contain (/warden/ among them).
  [/oxblood/i, "A red pond that got up. Tools stand in it to the hilt, all of them orange. When it heaps itself high it is about to be somewhere else: two steps around it, in every direction."],
  [/marrowgrin/i, "A hound of other animals' bones, grown quick on whatever the chutes send down. It flattens before it leaps, and it leaps at the ground you were on. It has never once walked past meat."],
  [/mehmed/i, "Wears cistern-rust like regalia and tallies every drop ever borrowed from beneath the flagstones. He remembers debts longer than the aqueducts remember rain."],
  [/odile/i, "Sun-browned and soil-kneed, with a hoe she uses as a walking stick, a pointer and occasionally a verdict. She knows every row by name."],
  [/pell/i, "Smells of goat and woodsmoke, and is never more than three steps from a goat. He whistles to them in a language with no vowels."],
  [/sefa/i, "Fingers moving on a half-finished basket even while she talks to you. She has woven one for every child born in the village, and remembers which."],
  [/yael/i, "Her knuckles are permanently stained Prussian blue with flux grease. She trades miracles for broken junk and never looks up from the soldering arc to check if you are still breathing."],
  [/tarek/i, "Salt-cured squint, brass ledger on his belt, and a habit of weighing drams by sound alone. He built Salt-Well's palisade out of wrecked caravan wagons."],
  [/kessa/i, "Wears lacquered salt-plate without a single seam out of place. Her halberd rests upright like a surveyor's rod until somebody forgets the wellhouse toll."],
  [/halim/i, "Smells of dry cedar, oiled waterskins, and ten thousand miles of western glare. He can price a camel's teeth from across the yard."],
  [/maram/i, "Rivets dune-hardened hides over scavenged alloy with steady, scarred hands. She tests every buckle by hitting it once with a mallet."],
  [/basha/i, "Sleeves perpetually damp with deep-vein cold water. She listens to the well-echoes the way doctors listen to lungs."],
  [/zayd/i, "Half sunburn, half grin, with salt-crust in his lashes and lead-ropes coiled over both shoulders."],
  [/soraya/i, "Her apron rattles with brine-crystals and twine. Nothing leaves her curing rack while a single drop of rot remains."],
  [/nima/i, "Speaks in crisp terrace cadence while chrome prayer-beads click softly through her fingers. Half mayor, half salvage auctioneer."],
  [/oren-9/i, "Polished highland chassis stamped with three generations of bazaar seals. Its optic lens tracks every hand that strays toward a hilt."],
  [/vex/i, "Magnifying loupes stacked three deep over one eye and a satchel full of humming data wafers. Claims he can read Eater serials in the dark."],
  [/thal/i, "Measures weapon balance with two fingers and never blinks when naming a steep price. Every rack behind him is oiled to mirror brightness."],
  [/lin-4/i, "Antiseptic scent, clinical hum, and suture-needles tucked neatly inside a chrome wrist-cuff. Charges fair drams for keeping organs where they belong."],
  [/jori/i, "Sorts mountain scree into tin, copper, and miracle with the speed of a card-sharp. Always has dust behind the ears."],
  [/miri/i, "Polishes Spindle quartz until it catches daylight like a blade. Squints at travelers the same way she checks a lens for flaws."],
  [/reeve /i, "Carries a notched frontier baton and the tired patience of someone who keeps a hamlet alive three parasangs past the last safe road."],
  [/salt-peddler|kiln-salvager|spore-apothecary/i, "Packs light, prices sharp, and knows every shortcut between the outer wastes and the nearest clean spring."],
  [/oasis-healer|ash-tinker|mire-herbalist/i, "Learned their craft out where nobody sends replacements. Rough tools, reliable hands."],
  [/warden/i, "Stands at the exact geometric center of an unwritten ordinance. Polite enough while your hands stay visible; catastrophically efficient the turn they do not."],
  [/dromad|merchant|caravan|trader/i, "Smells faintly of clove-resin, salted brine, and inventory margins tuned to the fourth decimal place. Half a dozen sealed pouches click together beneath the robes like nervous teeth."],
  [/hologram decoy/i, "A shivering silhouette of refracted lies spun from capacitor froth. Even when it stares straight through you, monsters swear it insulted their lineage."],
  [/chrome pyramid/i, "A levitating sermon in mirrored alloy, older than the strata it patrols. Its force-bubble hums like a struck tuning fork right before the Swarm Rack teaches you modesty. The bubble has to open to let the missiles out, and the missiles have to come from somewhere. No armour answers either the missiles or the folding air beside it: leave the marked ground, and do not linger at arm's length."],
  [/chrome cherub/i, "A gilded reliquary given hydraulics, laser optics, and an unshakeable conviction that pilgrims belong in the ash-tray."],
  [/intake-mother/i, "A brine crab the size of a cart, grown to the shape of the hole it sits in. Accepts water, meat and family. Everything else is a door-to-door caller."],
  [/intake brood/i, "This year's crabs, already wider than a shield. They go where the Mother goes, and eat what the Mother leaves."],
  [/kiln-prior asher/i, "Soot to the elbows, voice like a flue. Signed your anathema personally, then read the drowned auditors' post to see what else you had done."],
  [/lock-breaker toll/i, "Opens things the Kiln says should be open and shuts things it says should be shut. Took a key-rod off a dead Templar and has not yet worked out which this is."],
  [/templar|zealot/i, "Armor scrubbed bright enough to blind a vulture, heart pickled in old blood-purity tracts. Talks about the glorious past like it owes him rent."],
  [/silverback/i, "Broad-shouldered monarch of the limestone dark. Beats its sternum in low cathedral acoustics that loosen pebbles fifty paces down the tunnel."],
  [/hulking baboon/i, "Built like a dropped anvil upholstered in coarse auburn shag. Its grin suggests it recently discovered leverage and deeply approves."],
  [/stone-chucking baboon|baboon/i, "Smells of wet fur, bruised rind, and bafflingly accurate ballistic trigonometry learned entirely out of spite."],
  [/albino ape/i, "Bone-pale muscle moving silently across wet scree. Its pupils catch torchlight like wet glass marbles, waiting for you to drop your guard."],
  [/sunder-banana|banana/i, "Roots knotted in composted epoch-waste, fronds twitching with horticultural resentment. The fruit bruises purple when angered."],
  [/plantain/i, "A plump luminous stalk swaying without wind. Each sigh drifts a veil of chartreuse pollen that tastes suspiciously like forgotten birthdays."],
  [/dune skitter/i, "A thumbnail appetite on fourteen legs. One is a nuisance, and nobody has ever met just one."],
  [/sand adder/i, "Buried to the eyes until the footstep it has been waiting for. The fangs are dry; whatever comes off them is not."],
  [/mud-stilt heron/i, "Stands so still that reed-cutters hang washing on it. The bill arrives well before the rest of the bird has decided anything."],
  [/brine crab/i, "Wears forty years of salt over a claw built for opening canteens. Files its grievances sideways."],
  [/weeping jelly/i, "A drifting bell of cold water that forgot to fall. Its trailing veil raises welts in the shape of old handwriting."],
  [/glassback tick/i, "Grew its shell out of fused steppe-glass, so the sun walks about on its back. Drinks first and apologises never."],
  [/ledger-bailiff/i, "Paid by the eviction. Keeps the folio in one pocket and the key-rod in the other, because the drones have none. Will not draw first: there is a form for that."],
  [/purge (drone|automaton)/i, "It has a list with one name on it, and the name is misspelled. It has been sent to correct that at your end."],
  [/patrol sentry/i, "Still measuring the cancelled road, but it stops and dips its lens as you pass. You could tell it the road is finished. It would believe you."],
  [/survey drone/i, "Still measuring a road that was cancelled nine centuries ago. Anything that moves is logged as an obstruction and corrected."],
  [/cliff vulture/i, "Bald, patient and better informed than most village elders. It has already decided which parts of you it will want."],
  [/scree ram/i, "Horns like two arguments that were never settled. The slope below it is paved with travellers who did not step aside."],
  [/tile-sweeper/i, "Polishes the same nine tiles of a floor with no building. Boots, and the feet in them, count as debris."],
  [/sporeling/i, "Knee-high, barefoot and delighted to see you. Its handshake is how the marsh learns new names."],
  [/rib crawler/i, "The top half of somebody who would not stop for the bottom half. It rows itself along on borrowed ribs."],
  [/kiln penitent/i, "Holds live coals in bare hands and calls the smell devotion. Would like very much to share it with you."],
  [/sentient wall|animated/i, "Masonry cursed with self-awareness and an amateur philosopher’s grudge against pickaxes. Every step drops mortar dust like dandruff."],
  [/ooze|slime|gel|jell/i, "A translucent puddle that decided locomotion sounded fashionable. Digests iron buckles, linen cuffs, and bad intentions at equal speed."],
  [/robot|automaton|turret|drone|mech/i, "Riveted remnants of a pre-collapse maintenance guild still executing Ticket #4409-B: sanitize trespassers, preserve tile grout."],
  [/fung|spore|mold|shroom/i, "Soft velvety fruiting bodies whispering wet chemistry into the draft. Every breath near it feels slightly borrowed."],
  [/snapjaw|scavenger|hyena|hound/i, "Patchwork ribs, rusted spear-tips, and a laugh like tin cans tumbling down a well. Travels light because stealing is lighter."],
  [/spider|beetle|mite|ant|centipede|scorpion/i, "Chitin glazed with mineral silt and far too many articulated opinions about personal space."],
  [/saltback|tortoise|turtle/i, "Carries a crusted mesa of sun-bleached brine on its shell. Walks slowly because time itself usually steps around it."],
];

const FACTION_FALLBACKS: Record<string, string[]> = {
  apes: [
    "A knuckle-walking traditionalist eyeing your canteen like a thesis problem.",
    "Smells faintly of crushed guava, dry limestone, and looming blunt trauma.",
  ],
  robots: [
    "Its chassis bears faded warranty decals from a republic buried three aquifers down.",
    "Ticking softly with relay logic that classifies organic pulse rates as warranty violations.",
  ],
  chrome_zealots: [
    "Encased in burnished liturgy and absolute certainty that you are cosmetically unacceptable.",
    "Polished visor, rehearsed scowl, and oil-slicked steel ready to settle theological drift.",
  ],
  hive: [
    "Pulses on a slow tide of damp loam and borrowed memories.",
    "A patient colony of pale filaments testing the air for gullible lungs.",
  ],
  beasts: [
    "Adapted to Tob’s salt and gloom through sheer anatomical stubbornness.",
    "Watches you sideways with eyes calibrated for calorie math.",
  ],
  merchants: [
    "Weighs every greeting in imaginary drams before risking a second syllable.",
  ],
  water_guild: [
    "Keeps a thumb near the spigot key and an eye on the dry horizon.",
  ],
};

const GENERIC_FALLBACKS = [
  "A strange citizen of the lower strata, shaped by brine, rust, and inconvenient ancestry.",
  "Breathes the damp mineral air as though it personally signed the lease.",
  "Hums at the edge of your torch-circle, carrying rumors older than your boots.",
];

export function getCreatureLore(name: string, faction?: string, isMerchant?: boolean): string {
  for (const [re, desc] of CREATURE_RULES) {
    if (re.test(name)) return desc;
  }
  if (isMerchant) {
    return "Carries an improbable warehouse knotted across a single harness. Prices fluctuate with the weather and your posture.";
  }
  const pool = (faction && FACTION_FALLBACKS[faction]) || GENERIC_FALLBACKS;
  return pool[hashText(name) % pool.length];
}

const TILE_RULES: Array<[RegExp, string]> = [
  [/stone floor/i, "Flagstones worn concave by ten generations of sandals, cartwheels, and quietly leaked prophecies."],
  [/water|cistern|pool/i, "Cool sapphire brine cupped in carved basin-stone. Worth more than iron and cleaner than most oaths."],
  [/oil/i, "Iridescent pitch pools quietly, dreaming of a careless spark."],
  [/acid/i, "Fizzes softly against the grout in sour green syllables."],
  [/blood/i, "A dark glistening tally of someone’s recently concluded argument."],
  [/vault door/i, "Interlocking blast-leaves thick enough to survive a minor heresy."],
  [/pillar|column/i, "Ribbed load-bearing stone carved with saints whose names rubbed off centuries ago."],
  [/wall|masonry/i, "Stacked ashlar blocks weeping hairline mineral crusts. Older than anyone living inside them."],
  [/becoming nook/i, "A cradling sarcophagus of scrubbed chrome and surgical pity, waiting to improve upon your ancestry."],
  [/ridge|stairs up|surface/i, "Wind-scoured steps climbing back toward the blistering white sky and the wide salt."],
  [/stairs down|descent|shaft/i, "Cold air breathes up from the dark below, carrying the rattle of tin and wet stone."],
  [/banana grove/i, "Wax-yellow fronds rattle overhead like wooden windchimes while sap drips onto warm loam."],
  [/salt dunes|dune|sand/i, "Blinding alkaline powder shifting in lazy ridges that bury caravans by lunchtime."],
  [/fungal|marsh|moss/i, "Spongy carpet that sighs under bootweight and puffs timid clouds of violet dust."],
  [/camp/i, "Charred stones cradling embers that keep the shadows negotiating at arm’s length."],
];

export function getTileLore(label: string): string {
  for (const [re, desc] of TILE_RULES) {
    if (re.test(label)) return desc;
  }
  return "Sun-bleached stone and mineral grit, silent witness to the drift of ages.";
}

const MUTATION_RULES: Array<[RegExp, string]> = [
  [/burrowing claws/i, "Your nails thickened, then met. Doors are difficult now; walls have become a matter of patience."],
  [/carapace/i, "Your torso wears interlocking plates of horn-dark keratin. Knuckles bounce off; compliments slide straight down."],
  [/regeneration/i, "Torn flesh knits itself shut like impatient tailoring, fueled by an appetite that scares tavern-keepers."],
  [/multiple arms/i, "An extra pair of shoulders sprouts smoothly beneath your collarbones, itching to juggle cutlery and polearms."],
  [/multiple legs/i, "Two spare gait-limbs tuck cleanly behind the originals, turning sprints into a blur of impatient footsteps."],
  [/night vision/i, "Faint tapeta catch every stray photon so deep tunnels read like twilight watercolor."],
  [/teleport/i, "Distance briefly forgets to enforce its borders, depositing you elsewhere with a static pop."],
  [/pyrokinesis/i, "A furnace-coil behind your ribs coaxes local oxygen into sudden theatrical violence."],
  [/cryokinesis/i, "Your exhales frost iron hinges; a focused stare cracks ceramic cups."],
  [/light manipulation/i, "Starlight pools lazily across your palms until you bend it into blinding lances."],
  [/unstable genome/i, "Your helix shuffles like a rigged deck every time you survive a lesson."],
  [/brine gills/i, "Feathery slits flutter along your throat, tasting the air for damp. You drink less and swim better than anyone has a right to."],
  [/prehensile tail/i, "A long, deliberate tail that keeps your balance, opens latches, and holds grudges against kneecaps."],
  [/ember blood/i, "Your blood runs hot enough to smoke when it meets the air. Whoever opens a vein of yours regrets the light."],
  [/mule spine/i, "Your backbone grew a second brace somewhere in your teens. Packs feel lighter; chairs feel insulted."],
  [/lantern eyes/i, "Broad mirrored eyes that drink the dark and shine it back. Animals stare; archers envy."],
  [/spore bellows/i, "A second lung, ribbed and fungal, that stores a cloud of something nobody should breathe."],
  [/dowsing/i, "You hear water the way others hear gossip: faint, constant, and always pointing somewhere."],
  [/kinetic lash/i, "A flick of attention that lands like a thrown anvil. You have learned to aim it at walls."],
  [/dread hymn/i, "A note you can hum that the ear refuses to file. Those who hear it forget, briefly, how legs work."],
  [/borrowed years/i, "You can spend time you have not lived yet. The interest is steep and the lender never forgets."],
  [/afterimage/i, "You arrive slightly before your silhouette does. Blades keep finding the version of you that already left."],
  [/ancestral recall/i, "Every fight wakes a memory that is not yours: a grandmother's footwork, an uncle's dirty trick."],
  [/temporal fugue/i, "You borrow alternate versions of yourself from neighboring seconds; they arrive armed, impatient, and briefly convinced they are the original."],
  [/multiple legs/i, "A second pair of sinewed haunches turns salt-scree into flat pavement and makes heavy packs feel like pocket lint."],
  [/photosynthetic skin/i, "Chlorophyll-green veins bloom along your forearms under open sky, turning High Sun glare into steady marrow-heat."],
  [/cryo glands/i, "Frost-sacs along your collarbones condense cavern humidity into snapping blue sleet at a thought."],
  [/corrosive gas/i, "Pressurized thoracic vents belch pale green vapor that strips rust, hides, and patience equally fast."],
  [/sunder mind/i, "You drive a splinter of pure intention straight behind a creature's eyes until its mental guard cracks open."],
  [/clairvoyance/i, "Stone and basalt turn briefly to smoked glass; you look into the next room without stepping through the door."],
  [/mental mirror/i, "You polish the outer shell of your mind into curved silver so every hostile thought returns to its sender."],
  [/force wall/i, "You fold a pane of rigid lilac light across the corridor—clear enough to watch through, stubborn enough to stop a charge."],
];

export function getMutationLore(name: string): string {
  for (const [re, desc] of MUTATION_RULES) {
    if (re.test(name)) return desc;
  }
  return "A stubborn biological detour written directly into your marrow.";
}

const ITEM_RULES: Array<[RegExp, string]> = [
  [/phase cannon/i, "Hums a chord that loosens fillings; its bolt momentarily ignores the stubborn consensus known as solid matter."],
  [/eigenrifle/i, "Fires a crisp needle of coherent spite that politely declines to notice carapace thickness."],
  [/vibro/i, "The edge never really holds still—it blurs into a pale hymn that harmonizes with whatever armor it meets."],
  [/zetachrome/i, "Prismatic abyss-alloy caught mid-argument between violet and mirror-silver. Feels lighter than the guilt of buying it."],
  [/crysteel/i, "Faceted crystal-metal grown in quiet vats deep below the brine. Chimes softly when waved near ghosts."],
  [/carbide/i, "Dark blue folded carbide bearing faint hammer-ripples like oiled pond water."],
  [/hologram bracelet/i, "Band of tarnished copper packed with projection prisms and convincing bluff."],
  [/portable wall/i, "Heavy foam-stone canister stamped with a fading yellow warning: POINT AWAY FROM NOSE."],
  [/force bracelet/i, "Projects a shimmering lilac soap-bubble of stubborn physics."],
  [/snapjaw visage/i, "Cured hyena snout lashed together with gut-cord. Guarantees polite nodding among bandits."],
  [/ape-fur mantle/i, "Broad silverback pelt smelling aggressively of dry cave moss and unquestioned hierarchy."],
  [/templar tabard/i, "Blindingly bleached surcoat stamped with geometric intolerance."],
  [/automaton chassis/i, "Hollowed servo-shell that chirps friendly factory passwords to passing war-machines."],
  [/spray-a-brain/i, "Pressurized aerosol neuro-slurry. Great on damp brick; catastrophic on household furniture."],
  [/ubernostrum/i, "Crimson ampoule thick enough to grow back regrets along with limbs."],
  [/normality gas/i, "Heavy silver-gray aerosol that politely insists physics stop improvising."],
  [/vortex grenade/i, "Lead-lined glass sphere rattling with a folded acre of somewhere deeper."],
  [/ontological anchor/i, "Cold quartz-lead bracer that nails your shadow to baseline reality."],
  [/cloning draught/i, "Warm flamingo-pink serum humming with impatient mitosis. Merchants get nervous when you uncork it."],
  [/metamorphic polygel/i, "Programmable chrome putty waiting to memorize the finest thing in your pack."],
  [/codex|data-slate|chronicle|tract|apocrypha|almanac/i, "Salt-warped pages and etched foil humming with half-remembered geology and older grudges."],
];

export function getItemLore(name: string, fallback = ""): string {
  for (const [re, desc] of ITEM_RULES) {
    if (re.test(name)) return desc;
  }
  return fallback || "Well-traveled hardware bearing the scuffs of a dozen owners.";
}

export interface LoreSultanLike {
  index: number;
  name: string;
  epithet: string;
  era: string;
  relicName: string;
  deeds: string[];
  domains?: string[];
  historicSiteName?: string;
}

export interface ItemProvenance {
  material: string;
  era: string;
  makersMark: string;
}

const ERAS = [
  'Pre-Spindle Epoch',
  'First Cistern Dynasty',
  'Late Reshephic',
  'Chrome Concordat',
  'Brine Interregnum',
  'Kiln-Ward Revival',
];

const MAKER_MARKS = [
  'Stamped: Kiln-Ward IV',
  'Etched: House of the Bent Plumbline',
  'Punch-marked: Oakhaven Salvage Guild',
  'Inscribed: Seventh Cistern Foundry',
  'Monogrammed: Dromad Factor VIII',
  'Serial: EATER-ARC-4409',
  'Signed in salt-ink by an unnamed tinker',
];

function inferMaterial(name: string, kind: string): string {
  const n = name.toLowerCase();
  if (n.includes('zetachrome')) return 'Prismatic Zetachrome';
  if (n.includes('crysteel')) return 'Flawless Crysteel';
  if (n.includes('carbide')) return 'Folded Carbide';
  if (n.includes('chrome') || n.includes('phase') || n.includes('eigen')) return 'Eater Alloy';
  if (n.includes('laser') || n.includes('bracelet') || n.includes('cell')) return 'Tarnished Copper-Chrome';
  if (n.includes('bronze')) return 'Cast Bronze';
  if (n.includes('iron') || n.includes('steel') || n.includes('rifle')) return 'Riveted Iron';
  if (n.includes('chitin') || n.includes('carapace')) return 'Cured Chitin';
  if (n.includes('bone') || n.includes('rib')) return 'Bleached Bone';
  if (n.includes('leather') || n.includes('wrap') || n.includes('fur')) return 'Salt-Cured Hide';
  if (n.includes('polygel') || n.includes('draught') || n.includes('injector') || n.includes('phial')) return 'Borosilicate Ampoule';
  if (n.includes('data-slate')) return 'Etched Mica-Foil';
  if (n.includes('codex') || n.includes('chronicle') || n.includes('tract') || n.includes('almanac')) return 'Brine-Tanned Vellum';
  if (kind === 'relic') return 'Gilded Sultanate Alloy';
  return 'Weathered Salvage';
}

export function getItemProvenance(
  item: {
    name: string;
    kind: string;
    sultanIdx?: number;
    mods?: string[];
    isBook?: boolean;
    bookEra?: string;
    bookAuthor?: string;
  },
  sultans?: LoreSultanLike[]
): ItemProvenance {
  const h = hashText(item.name);
  const sultan =
    typeof item.sultanIdx === 'number' && sultans && sultans[item.sultanIdx]
      ? sultans[item.sultanIdx]
      : undefined;
  const material = inferMaterial(item.name, item.kind);
  const era = item.bookEra || sultan?.era || ERAS[h % ERAS.length];

  if (item.isBook && item.bookAuthor) {
    return { material, era, makersMark: `Attributed to ${item.bookAuthor}` };
  }
  if (sultan) {
    return {
      material,
      era,
      makersMark: `Engraved with the seal of ${sultan.name} ${sultan.epithet}`,
    };
  }
  const modNote = item.mods && item.mods.length > 0 ? ` · Modded (${item.mods.join(', ')})` : '';
  return {
    material,
    era,
    makersMark: `${MAKER_MARKS[h % MAKER_MARKS.length]}${modNote}`,
  };
}

export interface ProceduralCodexData {
  name: string;
  bookTitle: string;
  bookAuthor: string;
  bookEra: string;
  bookExcerpt: string;
  sultanIdx?: number;
  glyph: string;
  color: string;
  valueDrams: number;
  description: string;
}

const CODEX_PREFIXES = [
  'Chronicle of',
  'Apocrypha of',
  'Field Ledger on',
  'Data-Slate:',
  'Hydraulic Almanac of',
  'Vitrified Tract on',
  'Survey Notes of',
];

const CODEX_AUTHORS = [
  'Archivist Maren of the Third Sluice',
  'Factor Halem, Dromad Cartographer',
  'Sister Vess of the Brine Choir',
  'Sub-Engineer 9-Kestrel',
  'Unattributed Kiln-Scribe',
  'Pilgrim Orin the Salt-Blind',
];

const STANDALONE_SUBJECTS = [
  {
    subject: 'the Sub-Strata Aquifers',
    excerpt:
      'Every fifth stratum remembers an older sea. Taste the ceiling drip before trusting the stone beneath your boots.',
  },
  {
    subject: 'Normality & Folded Space',
    excerpt:
      'Carry lead-quartz when descending past Stratum -4; singularities have poor manners and worse destinations.',
  },
  {
    subject: 'Chrome Maintenance Protocols',
    excerpt:
      'Directive 11: When the Pyramid hums in C-sharp, vacate the corridor or bring normality vapor.',
  },
  {
    subject: 'the Spindle Shadow',
    excerpt:
      'At high noon the tower casts no shadow on the dunes—only a cool band of static that stops compasses dead.',
  },
];

export function generateProceduralCodex(
  rngFn: () => number,
  sultans: LoreSultanLike[],
  depth: number
): ProceduralCodexData {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rngFn() * arr.length) % arr.length];
  const isDataSlate = rngFn() < 0.4;
  const author = pick(CODEX_AUTHORS);

  if (sultans.length > 0 && rngFn() < 0.72) {
    const sultan = pick(sultans);
    const prefix = isDataSlate ? 'Data-Slate:' : pick(CODEX_PREFIXES);
    const title = `${prefix} ${sultan.name} ${sultan.epithet}`;
    const deed = sultan.deeds[Math.floor(rngFn() * sultan.deeds.length)] || sultan.deeds[0] || '';
    const siteClue = sultan.historicSiteName
      ? ` Marginalia pinpoints the ${sultan.historicSiteName} on the surface charts.`
      : '';
    return {
      name: title,
      bookTitle: title,
      bookAuthor: author,
      bookEra: sultan.era,
      bookExcerpt: `"${deed}"${siteClue}`,
      sultanIdx: sultan.index,
      glyph: '+',
      color: isDataSlate ? '#67e8f9' : '#f59e0b',
      valueDrams: 45 + depth * 12 + Math.floor(rngFn() * 25),
      description: `${isDataSlate ? 'Etched Eater data-slate' : 'Brine-bound codex'} concerning ${sultan.name}. Read for XP & map intel, or barter to scholars.`,
    };
  }

  const topic = pick(STANDALONE_SUBJECTS);
  const prefix = isDataSlate ? 'Data-Slate:' : pick(CODEX_PREFIXES);
  const title = `${prefix} ${topic.subject}`;
  return {
    name: title,
    bookTitle: title,
    bookAuthor: author,
    bookEra: pick(ERAS),
    bookExcerpt: topic.excerpt,
    glyph: '+',
    color: isDataSlate ? '#67e8f9' : '#fbbf24',
    valueDrams: 35 + depth * 10 + Math.floor(rngFn() * 20),
    description: `${isDataSlate ? 'Pre-collapse data-slate' : 'Weathered folio'} by ${author}. Read for XP or trade for fresh water.`,
  };
}

// ============================================================================
// Terrain lore: every tile kind, wall material, biome, liquid and landmark.
// Several variants each, picked deterministically per tile so a wall reads the
// same every time you look at it, but its neighbour reads differently.
// ============================================================================

export type TerrainLoreBiome =
  | 'salt_dunes'
  | 'bone_jungle'
  | 'banana_grove'
  | 'kiln_ruins'
  | 'fungal_marshes'
  | 'mountains'
  | 'river'
  | 'settlement'
  | 'brine_reef'
  | 'glass_steppe'
  | 'salt_canyons';

export interface TerrainLoreContext {
  kind: 'wall' | 'floor' | 'rubble' | 'pillar' | 'door' | 'vault_door' | 'stairs_down' | 'stairs_up' | 'shrine' | 'furniture';
  feature?: string;
  material?: 'salt' | 'stone' | 'chrome';
  biome?: TerrainLoreBiome;
  depth: number;
  x: number;
  y: number;
  zoneKey: string;
  liquidKind?: string;
  fire?: boolean;
  ice?: boolean;
  normality?: boolean;
  isBecomingNook?: boolean;
  isAscensionPylon?: boolean;
  landmarkId?: string;
}

const pickVariant = (pool: string[], seed: string): string => pool[hashText(seed) % pool.length];

const SURFACE_WALLS: Record<TerrainLoreBiome, string[]> = {
  salt_canyons: [
    'A sheer canyon wall banded rust, ochre and bone-white. Each stripe is a flood that came and never left.',
    'Wind-scoured redrock undercut into a shallow overhang. Old soot on the ceiling says someone sheltered here from the noon.',
    'A sandstone cliff studded with salt geodes; where one has cracked, the crystals inside are the colour of watered blood.',
  ],
  brine_reef: [
    'A coral-like spire of precipitated salt crystal, humming faintly in the lake breeze.',
    'Translucent teal evaporite grown over sunken machinery; tiny gears show through the lattice.',
    'Razor-edged halite shelves weeping clear brine down their facets.',
  ],
  glass_steppe: [
    'A ridge of black volcanic glass blistered with amber bubbles from some ancient sky-fire.',
    'Fused obsidian slag tilted like a broken mirror. Your reflection arrives half a heartbeat late.',
    'Vitrified basalt scored by heat-fractures that still smell faintly of ozone.',
  ],
  salt_dunes: [
    'A wind-carved hummock of packed salt, glazed hard as porcelain where noon has baked it.',
    'Layered evaporite banded white, rose and bruise-grey; each stripe is a sea that gave up.',
    'Crusted salt pillar fluted by sandstorms into something that almost resembles a saint.',
    'A dune spine fused to glass by some long-ago heat. It rings faintly when the wind turns.',
  ],
  bone_jungle: [
    'A trunk of calcified rib-wood, hollow inside, ticking like a cooling oven as it grows.',
    'Knotted bone-vine so dense it has become a wall. Something small lives in every gap.',
    'Ossified canopy roots braided thigh-thick. Sap seeps from the joints like marrow.',
    'A thicket of pale femur-trees. Their bark is warm, which is the unsettling part.',
  ],
  banana_grove: [
    'Overlapping plantain trunks wrapped in fibrous sheaths, too tight to slip between.',
    'A green wall of broad fronds and sticky stalks. The fruit overhead watches, a little.',
    'Bunched banana boles leaning together like gossiping aunts. Bruised fruit litters the base.',
  ],
  kiln_ruins: [
    'Fire-glazed brick from a kiln-works older than the cistern, its mortar long since turned to slag.',
    'A collapsed firing chamber wall. Fingerprints of the last potter are baked into the clay.',
    'Vitrified masonry, green-black and bubbled, where some furnace ran far too hot for far too long.',
    'Brick stamped with kiln-marks in a numbering system nobody alive can count in.',
  ],
  fungal_marshes: [
    'A shelf-fungus colony grown so thick it bears weight. It exhales when you lean on it.',
    'Mycelial felt layered over drowned stone, soft as wet bread and twice as patient.',
    'A towering cap-stalk furred with violet gills. Spores drift off it like slow snow.',
  ],
  mountains: [
    'Shattered basalt face, cold to the touch even at noon. Lichen writes slow letters across it.',
    'A scarp of folded schist, its layers bent like pages someone sat on for an epoch.',
    'Raw granite shouldering up through the salt crust. Iron streaks weep down it in rust tears.',
    'A boulder the size of a hut, perched on nothing much, waiting for an excuse.',
  ],
  river: [
    'Water-polished bank stone, slick with brine algae and older than the riverbed it guards.',
    'A levee of packed reed-clay, cracked into tiles by a hundred dry seasons.',
    'Salt-crusted boulders the current has spent a long time failing to move.',
  ],
  settlement: [
    'Sun-dried mud brick, re-plastered every rainy season by whoever lost the argument.',
    'A packed-earth wall with potsherds pressed in for luck and drainage.',
    'Adobe the colour of weak tea, scored with children\'s height marks and a few tally counts.',
    'Wattle and daub over a bone frame. The village patches it with whatever the river brings.',
  ],
};

const UNDERGROUND_WALLS: Record<'stone' | 'salt' | 'chrome', string[]> = {
  stone: [
    'Bedrock limestone sweating mineral beads. Fossil shells spiral through it like stopped clocks.',
    'Damp cavern rock, its surface scalloped by an underground river that left long ago.',
    'Grey stone veined with quartz that catches torchlight and throws it back, unimpressed.',
    'Old tunnel wall chisel-scarred by someone who clearly gave up halfway.',
    'Sedimentary bands stacked like ledger columns, each one a century of silt.',
  ],
  salt: [
    'A seam of rock-salt, translucent pink at the edges. Licking it is technically free.',
    'Halite crystals grown into cubes as big as fists, each one a small cold window.',
    'Brine-crusted salt wall that softens and weeps when anything warm gets close.',
  ],
  chrome: [
    'Seamless chrome plating, cold and faintly humming. Your reflection arrives a moment late.',
    'Pre-collapse alloy panelling with no visible joins, rivets, or sense of humour.',
    'Mirror-bright bulkhead etched with maintenance glyphs in a script that still updates itself.',
  ],
};

const DEEP_WALL_NOTE = [
  'Down here the rock is warm, and it sweats.',
  'At this depth the stone has never once seen daylight.',
  'The deeper strata press close; the walls creak like ship timbers.',
];

const SURFACE_FLOORS: Record<TerrainLoreBiome, string[]> = {
  salt_canyons: [
    'A dry wash of red grit and rounded cobbles. At High Sun the stones are too hot to rest a palm on.',
    'Slickrock floor polished by flash floods, cupped here and there into dry potholes rimmed with salt.',
    'Terracotta sand drifted against the canyon walls, printed with the sidelong tracks of something that hunts by shade.',
  ],
  brine_reef: [
    'Crunching prism-salt crust over shallow tidal pools. Every footprint fills with turquoise brine.',
    'Smooth evaporite pavement veined with pale crystal needles.',
    'Damp reef-flat littered with bleached shells and iridescent mineral flakes.',
  ],
  glass_steppe: [
    'Mirror-black vitrified pan, spiderwebbed with hairline amber cracks.',
    'Scorched obsidian grit that rings like broken crockery under your boots.',
    'Heat-warped glass flats where the air shimmers even after dusk.',
  ],
  salt_dunes: [
    'Fine alkaline sand, blinding white. Each step squeaks like a startled mouse.',
    'Salt-pan crust cracked into hexagons; the gaps hold a little damp if you dig.',
    'Rippled dune sand printed with the tracks of something with too many feet.',
  ],
  bone_jungle: [
    'Leaf-litter of shed bone flakes over black loam. It crunches like old snow.',
    'Warm humus threaded with pale roots that twitch away from your boots.',
    'A clearing floored with soft marrow-moss and the occasional knuckle.',
  ],
  banana_grove: [
    'Rich loam slick with fallen fronds and the sweet rot of overripe fruit.',
    'Sticky ground littered with peel. Every grove claims at least one tumble a day.',
    'Shaded soil buzzing with fruit-flies that hold strong opinions about your sweat.',
  ],
  kiln_ruins: [
    'A courtyard of fire-cracked tile, glaze still bright in the corners where feet never went.',
    'Ash-grey grit and potsherds. Some shards still carry half a painted eye.',
    'Old kiln floor, warm even now, as though something below never quite went out.',
  ],
  fungal_marshes: [
    'Spongy carpet that sighs under bootweight and puffs timid clouds of violet dust.',
    'Waterlogged moss hiding pockets of cold black water. Test each step.',
    'Spore-dusted mud that glows faintly where you have stepped, then forgets.',
  ],
  mountains: [
    'Loose scree that shifts and chatters downhill whenever you breathe on it.',
    'A ledge of bare rock polished by wind into a surface like worn leather.',
    'Thin mountain soil and stubborn thornwort clinging to the cracks.',
  ],
  river: [
    'Wet shingle and brine-silt. The river has been sorting these pebbles by size for millennia.',
    'Reed-mat bank, springy and damp, smelling of salt and old fish.',
    'Mudflat crust that holds a footprint for exactly as long as it takes to fill with water.',
  ],
  settlement: [
    'Packed earth swept daily, with a worn path between the well and every doorway.',
    'Beaten clay yard, scattered with chaff and the occasional dropped bead.',
    'A footpath of flat river stones set by hand, each one rocking very slightly.',
    'Dusty ground stamped smooth by goats, children and haggling.',
  ],
};

const UNDERGROUND_FLOORS = [
  'Flagstones worn concave by ten generations of sandals, cartwheels, and quietly leaked prophecies.',
  'Cave floor gritted with fallen ceiling. Something drips, somewhere, in no particular rhythm.',
  'Smooth flowstone underfoot, rippled like frozen water and just as slippery.',
  'Packed silt dotted with blind-beetle tracks and the occasional lost button.',
  'A tunnel floor scored by old cart-ruts heading somewhere they no longer go.',
];

const DEEP_FLOORS = [
  'Warm basalt underfoot, faintly ridged, as if the rock remembers flowing.',
  'Glassy stone from some ancient melt. Your footsteps echo much too far.',
  'Deep-strata grit glinting with flecks of metal nobody has named yet.',
];

const KIND_POOLS: Record<'rubble' | 'pillar' | 'door' | 'vault_door' | 'shrine', string[]> = {
  rubble: [
    'A spill of broken stone and mortar. Passable, if you do not mind the ankles.',
    'Collapsed ceiling, settled into a heap that shifts with a dry rattle when stepped on.',
    'Shattered masonry with the occasional carved fragment: a finger, a wing, a number.',
    'Gravel and grit ground fine by something heavy passing through, more than once.',
  ],
  pillar: [
    'Ribbed load-bearing stone carved with saints whose names rubbed off centuries ago.',
    'A fluted column wrapped in iron bands, the bands rusted into the stone itself.',
    'Natural stone pillar where stalactite finally met stalagmite after a very long engagement.',
    'A pillar of stacked drums, each carved by a different hand with a different idea of a lion.',
  ],
  door: [
    'A stone doorway with a timber door, its hinge-pins greased with rendered fat.',
    'Doorframe of dressed blocks, its lintel carved with a warning that has eroded into a smile.',
    'A plank door bound with salvage wire. The latch is a bone. It works fine.',
  ],
  vault_door: [
    'Interlocking blast-leaves thick enough to survive a minor heresy.',
    'A chrome vault hatch, its keypad patiently awaiting a code from a republic long dissolved.',
    'Layered alloy door rated against flood, fire and three of the lesser apocalypses.',
  ],
  shrine: [
    'A Sultan shrine of carved tablets, ringed with candle stubs and dried offerings.',
    'An altar of salt-white stone. The inscriptions shift slightly when you are not reading them.',
    'A pilgrim shrine heaped with trinkets left by people who wanted to be remembered.',
  ],
};

const STAIR_POOLS = {
  down: [
    'Cold air breathes up from the dark below, carrying the rattle of tin and wet stone.',
    'Steps cut into the rock spiral down past the reach of your torch.',
    'A shaft lined with handholds worn smooth by pilgrims who did not all come back.',
  ],
  upSurface: [
    'Wind-scoured steps climbing back toward the blistering white sky and the wide salt.',
    'The ridge-path out: from here you can see the whole basin, and it can see you.',
  ],
  up: [
    'Worn steps rising toward a stratum you have already survived once.',
    'A climbing ramp of packed earth. The air coming down it is a little drier.',
  ],
};

const LIQUID_LORE: Record<string, string[]> = {
  water: [
    'Cool fresh water cupped in the stone. Worth more than iron and cleaner than most oaths.',
    'A clear puddle. Somewhere, a merchant is pricing it.',
  ],
  oil: [
    'Iridescent pitch pools quietly, dreaming of a careless spark.',
    'A rainbow slick of crude oil that makes every footstep a negotiation.',
  ],
  acid: [
    'Fizzes softly against the grout in sour green syllables.',
    'A sharp-smelling green pool eating patiently into the stone beneath it.',
  ],
  blood: [
    'A dark glistening tally of someone\u2019s recently concluded argument.',
    'Spilled blood, tacky at the edges. The flies have already filed their claim.',
  ],
  cloning_draught: [
    'A pink, faintly warm puddle that seems to be trying to become two puddles.',
  ],
  neutron_flux: [
    'A puddle that is far too heavy for its size. The floor beneath it has a slight dent.',
  ],
  lava: [
    'Molten rock crawling with a crust of black glass. The heat hits you from three paces.',
    'Incandescent magma, slow and unbothered, glowing like a coal that refuses to be told.',
  ],
  warm_static: [
    'A shimmer of liquid static. Looking at it makes your teeth taste of tin.',
  ],
};

const LANDMARK_LORE: Record<string, string[]> = {
  rust_wells: [
    'The Rust Wells: iron shafts sunk by a forgotten guild, now bleeding orange water into the ruins.',
    'Corroded well-heads poke out of the ground here like the fingers of something buried upright.',
  ],
  golgotha_pit: [
    'Golgotha Pit: a sinkhole of rotted chitin and mulch where the marsh digests what it catches.',
    'The ground here slopes inward toward the Pit, and so do your thoughts.',
  ],
  spindle_spire: [
    'Spindle Spire: a needle of pre-collapse alloy rising out of the mountains, older than the salt.',
    'The Spire hums in the bones of the mountain. Compasses spin here and then sulk.',
  ],
};

const FEATURE_LORE: Record<string, string[]> = {
  chest: [
    'An iron-bound chest, its hasp eaten soft by salt air. Bump it to pry the lid.',
    'A squat strongbox riveted shut by someone who expected to come back for it.',
  ],
  locker: [
    'A rusted locker bolted to nothing in particular. Stencilled numerals flake off its door. Bump it to force it.',
    'A dented upright locker, door warped in its frame. Something shifts inside when you lean on it.',
  ],
  scav_pack: [
    'An abandoned scavenger pack, straps chewed, still buckled. Its owner is presumably elsewhere, or everywhere.',
    'A canvas salvage bag wedged under a ledge. Bump it to rummage.',
  ],
  urn: [
    'A sealed clay urn, wax-stoppered and glazed with a Sultanate mark you cannot quite read.',
    'A tall funerary urn. The wax seal is intact; whatever is inside has been waiting a long time.',
  ],
  hedge: [
    'A thorn hedge grown thick on purpose. Goats stay in, jackals mostly stay out.',
    'Woven thornbush and dead brush piled shoulder-high: the village\'s only wall, and it bites.',
    'A living fence of saltthorn, studded with snagged wool and one very old shoe.',
  ],
  hut_wall: [
    'Sun-dried mud brick, re-plastered every rainy season by whoever lost the argument.',
    'Adobe the colour of weak tea, scored with children\'s height marks and a few tally counts.',
    'A packed-earth wall with potsherds pressed in for luck and drainage.',
  ],
  hut_floor: [
    'Clay floor swept so often it shines. A reed mat marks where guests are allowed to sit.',
    'Cool beaten earth indoors, smelling of smoke, onions and someone\'s grandmother.',
  ],
  hut_door: [
    'A plank door bound with salvage wire. The latch is a bone. It works fine.',
    'A low doorway hung with a beaded curtain that clicks when the wind decides to visit.',
  ],
  fence: [
    'Wattle fencing of woven reed and bone-wood stakes. It keeps the goats out of the millet, in theory.',
    'A knee-high fence patched with rope and optimism.',
  ],
  path: [
    'A footpath of flat river stones set by hand, each one rocking very slightly.',
    'Dusty ground stamped smooth by goats, children and haggling.',
    'A worn track between the pond and every doorway, edged with whitewashed pebbles.',
  ],
  crop: [
    'Millet heads nodding in a tidy row, each stalk tied to a stake against the salt wind.',
    'Squash vines sprawling over the furrow, their leaves broad enough to nap under.',
    'Bean poles leaning together, heavy with pods and the occasional sulking beetle.',
    'Saltroot, the only tuber that likes this soil. It tastes faintly of tears and is very filling.',
  ],
  furrow: [
    'A freshly tilled furrow, dark and damp where the watering cans have been.',
    'Turned earth between the crop rows, studded with stones someone forgot to pick out.',
  ],
  bed: [
    'A straw tick on a bone-wood frame, covered with a patched blanket. Still warm.',
    'A sleeping pallet stuffed with dried reed. It rustles every time anyone has a bad dream.',
  ],
  table: [
    'A plank table worn smooth, with a ring burned in it from a pot set down too hot, too often.',
    'A low table set with clay cups and a bowl of salted seeds for whoever drops by.',
  ],
  shelf: [
    'A shelf of clay jars: seed, salt, lamp oil, and one labelled only "DO NOT".',
    'Stacked pots and bundled herbs hanging to dry, arranged by a system known only to the owner.',
  ],
  hearth: [
    'A clay hearth banked with coals. A dented kettle sits on it, always about to boil.',
    'A smoke-blackened cookfire ring under a hole in the roof that mostly lets the smoke out.',
  ],
  workbench: [
    'A tinker\'s bench buried in wire, cracked lenses and parts sorted into cups by colour and mood.',
    'A heavy workbench with a soldering iron, a vise, and burn marks in the shape of lessons learned.',
  ],
  stall: [
    'A market stall under a faded awning, its counter stacked with gourds, salt cakes and gossip.',
    'A trestle stall with a water-scale, a dish of tally stones and a hand-lettered price board.',
  ],
  torch: [
    'A torch post wrapped in oil-soaked rag, lit at dusk by whichever child loses at knucklebones.',
    'A tall iron post with a guttering torch. Moths orbit it in serious little circles.',
  ],
  standing_stone: [
    'A standing stone carved with spirals and handprints. Pilgrims leave salt on its shoulder.',
    'An upright stone older than the village, its carvings rubbed soft by generations of palms.',
  ],
  conduit: [
    'A chrome conduit thick as a thigh, humming. Gold light pulses through it toward the Cherub’s vault, one beat to each swing of a halberd.',
  ],
  old_cistern: [
    'The old cistern stair: steps cut down into the dark where the village once kept its water.',
  ],
  flotsam: [SUMP_LORE.flotsam],
  bio_plug: [SUMP_LORE.bio_plug],
  lease_stone: [SUMP_LORE.lease_stone],
  pressure_gate: [SUMP_LORE.pressure_gate],
  heat_vent: [SUMP_STRATA_LORE.heat_vent],
  rust_vent: [SUMP_STRATA_LORE.rust_vent],
  manifold_governor: [SUMP_STRATA_LORE.manifold_governor],
  verdict_console: [SUMP_STRATA_LORE.verdict_console],
  chair: [ROOM_PROP_RULES.chair.lore],
  brazier: [ROOM_PROP_RULES.brazier.lore],
  altar: [ROOM_PROP_RULES.altar.lore],
  curio_harp: [ROOM_PROP_RULES.curio_harp.lore],
  tombstone: [ROOM_PROP_RULES.tombstone.lore],
};

export function getTerrainLore(ctx: TerrainLoreContext): string {
  const seed = `${ctx.zoneKey}:${ctx.x}:${ctx.y}`;
  const surface = ctx.depth === 0 && ctx.biome;
  const deep = ctx.depth >= 4;

  if (ctx.isBecomingNook) {
    return 'A cradling sarcophagus of scrubbed chrome and surgical pity, waiting to improve upon your ancestry.';
  }
  if (ctx.isAscensionPylon) {
    return 'An ascension pylon of humming alloy. The air around it tastes of lightning and endings.';
  }
  if (ctx.fire) return pickVariant([
    'Open flame, hungry and loud. It is eating whatever was here.',
    'Fire licks across the ground, throwing shadows that move faster than you do.',
  ], seed);
  if (ctx.ice) return pickVariant([
    'A skin of frost-glass over the ground, creaking under its own cold.',
    'Rime ice, blue-white and treacherous, steaming slightly as it thinks about melting.',
  ], seed);
  if (ctx.normality) {
    return 'A pocket of normality gas. In here, physics is following the rules again, a little resentfully.';
  }
  if (ctx.liquidKind && LIQUID_LORE[ctx.liquidKind]) {
    return pickVariant(LIQUID_LORE[ctx.liquidKind], seed);
  }
  if (ctx.feature && FEATURE_LORE[ctx.feature]) {
    return pickVariant(FEATURE_LORE[ctx.feature], seed);
  }

  let base: string;
  switch (ctx.kind) {
    case 'furniture':
      base = 'A piece of somebody\'s household, made by hand and mended more than once.';
      break;
    case 'wall': {
      const mat = ctx.material ?? 'stone';
      if (surface && mat !== 'chrome') base = pickVariant(SURFACE_WALLS[ctx.biome as TerrainLoreBiome], seed);
      else base = pickVariant(UNDERGROUND_WALLS[mat], seed);
      if (deep && mat !== 'chrome') base = `${base} ${pickVariant(DEEP_WALL_NOTE, seed + 'd')}`;
      break;
    }
    case 'floor':
      base = surface
        ? pickVariant(SURFACE_FLOORS[ctx.biome as TerrainLoreBiome], seed)
        : pickVariant(deep ? DEEP_FLOORS : UNDERGROUND_FLOORS, seed);
      break;
    case 'stairs_down':
      base = pickVariant(STAIR_POOLS.down, seed);
      break;
    case 'stairs_up':
      base = pickVariant(ctx.depth === 0 ? STAIR_POOLS.upSurface : STAIR_POOLS.up, seed);
      break;
    default:
      base = pickVariant(KIND_POOLS[ctx.kind], seed);
  }

  if (ctx.landmarkId && LANDMARK_LORE[ctx.landmarkId] && (ctx.kind === 'floor') && hashText(seed + 'lm') % 5 === 0) {
    return pickVariant(LANDMARK_LORE[ctx.landmarkId], seed);
  }
  return base;
}

const OVERWORLD_LORE: Record<TerrainLoreBiome, string[]> = {
  salt_canyons: [
    'The Red-Salt Canyons: a maze of sandstone ravines cut into the dune country, all choke points and sudden sunlit flats.',
    'Mesa country where the walls hold the day\'s heat into the evening and give it all back by midnight. Ambushers love the narrows.',
  ],
  brine_reef: [
    'The Brine Reef: a crystalline shelf ringing Brine Mere, rich in luminous minerals and sharp footing.',
    'Evaporite spires and turquoise tide-flats where salt-divers trade fingers for salvage.',
  ],
  glass_steppe: [
    'The Vitrified Steppe: scorched obsidian flats below the Spindle, baked to mirror-glass in an older age.',
    'Amber-veined glass plains humming with residual static from the mountain spire above.',
  ],
  salt_dunes: [
    'The Salt Dunes: white ridges marching west forever, hiding wells and the bones of those who missed them.',
    'Glaring salt-sea where the old water went. Caravans cross by night and still lose a camel or two.',
  ],
  bone_jungle: [
    'The Bone Jungle: calcified forest growing from the rubble of something enormous that died here.',
    'A canopy of pale ossified trees, loud with things that click and things that hunt the clickers.',
  ],
  banana_grove: [
    'A banana grove, green and sticky and ruinously fertile. The fruit has opinions and acts on them.',
    'A sheltered pocket of plantain and fruit-flies. Travellers rest here, cautiously.',
  ],
  kiln_ruins: [
    'Kiln Ruins: the burnt-out potteries of a people who fired their dead along with their jars.',
    'Collapsed kiln-works, still faintly warm. Scavengers argue over the shards.',
  ],
  fungal_marshes: [
    'The Fungal Marshes: violet bog breathing spores into the eastern wind.',
    'Drowned lowland furred with mushroom caps as tall as houses. Bring a mask and a grudge.',
  ],
  mountains: [
    'The northern mountains: cold basalt teeth that keep the salt out and the wind in.',
    'Broken highlands full of passes, ledges, and things that like ledges.',
  ],
  river: [
    'The Salt River, winding brackish and slow toward the Brine Mere. Life clings to both banks.',
    'Brine Mere: a shallow salt lake, still as glass, its shore white with crust.',
  ],
  settlement: [
    'A settlement: water, walls, and people who will sell you both.',
  ],
};

export function getOverworldLore(biome: TerrainLoreBiome, landmarkId: string | undefined, x: number, y: number): string {
  const seed = `ow:${x}:${y}`;
  if (landmarkId && LANDMARK_LORE[landmarkId]) return pickVariant(LANDMARK_LORE[landmarkId], seed);
  return pickVariant(OVERWORLD_LORE[biome] ?? OVERWORLD_LORE.mountains, seed);
}
