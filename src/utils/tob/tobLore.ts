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
  [/mehmed/i, "Wears cistern-rust like regalia and tallies every drop ever borrowed from beneath the flagstones. He remembers debts longer than the aqueducts remember rain."],
  [/yael/i, "Her knuckles are permanently stained Prussian blue with flux grease. She trades miracles for broken junk and never looks up from the soldering arc to check if you are still breathing."],
  [/warden/i, "Stands at the exact geometric center of an unwritten ordinance. Polite enough while your hands stay visible; catastrophically efficient the turn they do not."],
  [/dromad|merchant|caravan|trader/i, "Smells faintly of clove-resin, salted brine, and inventory margins tuned to the fourth decimal place. Half a dozen sealed pouches click together beneath the robes like nervous teeth."],
  [/hologram decoy/i, "A shivering silhouette of refracted lies spun from capacitor froth. Even when it stares straight through you, monsters swear it insulted their lineage."],
  [/chrome pyramid/i, "A levitating sermon in mirrored alloy, older than the strata it patrols. Its force-bubble hums like a struck tuning fork right before the Swarm Rack teaches you modesty."],
  [/chrome cherub/i, "A gilded reliquary given hydraulics, laser optics, and an unshakeable conviction that pilgrims belong in the ash-tray."],
  [/templar|zealot/i, "Armor scrubbed bright enough to blind a vulture, heart pickled in old blood-purity tracts. Talks about the glorious past like it owes him rent."],
  [/silverback/i, "Broad-shouldered monarch of the limestone dark. Beats its sternum in low cathedral acoustics that loosen pebbles fifty paces down the tunnel."],
  [/hulking baboon/i, "Built like a dropped anvil upholstered in coarse auburn shag. Its grin suggests it recently discovered leverage and deeply approves."],
  [/stone-chucking baboon|baboon/i, "Smells of wet fur, bruised rind, and bafflingly accurate ballistic trigonometry learned entirely out of spite."],
  [/albino ape/i, "Bone-pale muscle moving silently across wet scree. Its pupils catch torchlight like wet glass marbles, waiting for you to drop your guard."],
  [/sunder-banana|banana/i, "Roots knotted in composted epoch-waste, fronds twitching with horticultural resentment. The fruit bruises purple when angered."],
  [/plantain/i, "A plump luminous stalk swaying without wind. Each sigh drifts a veil of chartreuse pollen that tastes suspiciously like forgotten birthdays."],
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
  fungi: [
    "Pulses on a slow tide of damp loam and borrowed memories.",
    "A patient colony of pale filaments testing the air for gullible lungs.",
  ],
  wildlife: [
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
  [/temporal fugue/i, "You borrow alternate versions of yourself from neighboring seconds; they arrive armed, impatient, and briefly convinced they are the original."],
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
