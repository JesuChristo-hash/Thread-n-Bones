/**
 * Howdah: 15 road events between fights. Hard trades across blood, crew, organs, and grafts.
 */
import { CREW_HP, WEAPONS } from './howdahDefs';
import type { BeastDef, OrganId, Trade, WeaponId } from './howdahDefs';
import { GRAFT_LIST, applyGraft, cloneBeastDef } from './howdahGrafts';

export interface EventChoice {
  label: string;
  hint: string;
  disabled?: (b: BeastDef) => string;
  apply: (b: BeastDef, rng: () => number) => { beast: BeastDef; outcome: string };
}

export interface RoadEvent {
  id: string;
  title: string;
  body: string;
  choices: EventChoice[];
}

const MAX_CREW = 5;
const curBlood = (b: BeastDef) => b.startBlood ?? b.blood;
const curHp = (c: { hp?: number }) => c.hp ?? CREW_HP;
const room = (b: BeastDef, id: OrganId) => {
  const r = b.rooms.find((k) => k.id === id);
  if (!r) throw new Error(`${b.name} has no ${id}`);
  return r;
};
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function sanitize(b: BeastDef): BeastDef {
  b.blood = Math.max(16, b.blood);
  b.startBlood = clamp(b.startBlood ?? b.blood, 1, b.blood);
  for (const c of b.crew) c.hp = clamp(c.hp ?? CREW_HP, 1, CREW_HP);
  for (const k of ['lungs', 'scab', 'legs', 'crop'] as const) {
    const r = b.rooms.find((x) => x.id === k);
    b.want[k] = r ? Math.min(b.want[k], r.hp) : 0;
  }
  const gutHp = room(b, 'gut').hp;
  let gutNeed = b.weapons.reduce((n, w, i) => n + (b.weaponsOn[i] ? WEAPONS[w].pulse : 0), 0);
  for (let i = b.weapons.length - 1; i >= 0 && gutNeed > gutHp; i--) {
    if (!b.weaponsOn[i]) continue;
    b.weaponsOn[i] = false;
    gutNeed -= WEAPONS[b.weapons[i]].pulse;
  }
  return b;
}

const addBlood = (b: BeastDef, delta: number) => {
  b.startBlood = clamp(curBlood(b) + delta, 1, b.blood);
};
const hurtAllCrew = (b: BeastDef, dmg: number) => {
  for (const c of b.crew) c.hp = Math.max(1, curHp(c) - dmg);
};
const healAllCrew = (b: BeastDef, amt: number) => {
  for (const c of b.crew) c.hp = Math.min(CREW_HP, curHp(c) + amt);
};
const sacrificeWeakest = (b: BeastDef): string => {
  let idx = 0;
  for (let i = 1; i < b.crew.length; i++) if (curHp(b.crew[i]) < curHp(b.crew[idx])) idx = i;
  const [gone] = b.crew.splice(idx, 1);
  b.crewStart.splice(idx, 1);
  return gone.name;
};
const addCrew = (b: BeastDef, name: string, trade: Trade, hp: number) => {
  b.crew.push({ name, trade, hp });
  b.crewStart.push('throat');
};
const grantRandomGraft = (b: BeastDef, rng: () => number): { beast: BeastDef; name: string } => {
  const taken = new Set(b.grafts ?? []);
  const pool = GRAFT_LIST.filter((g) => !taken.has(g.id));
  const pick = pool[Math.floor(rng() * pool.length)];
  return { beast: applyGraft(b, pick.id), name: pick.name };
};
const hasGraftLeft = (b: BeastDef) =>
  GRAFT_LIST.some((g) => !(b.grafts ?? []).includes(g.id)) ? '' : 'No unowned grafts left';
const needBlood = (b: BeastDef, cost: number) => (curBlood(b) > cost ? '' : `Needs over ${cost} blood`);
const needCrewRoom = (b: BeastDef) => (b.crew.length < MAX_CREW ? '' : 'No room for another hand');
const needSpareCrew = (b: BeastDef) => (b.crew.length >= 2 ? '' : 'Somebody has to drive');
const needWeaponFree = (b: BeastDef, w: WeaponId) => (b.weapons.includes(w) ? 'Already grafted' : '');

export const ROAD_EVENTS: RoadEvent[] = [
  {
    id: 'salt_well',
    title: 'The Salt Well',
    body: 'A crusted basin of hot brine steams through a crack in the ash. Mother Tallow lowers her snout before you can pull the reins.',
    choices: [
      {
        label: 'Let her drink deep',
        hint: '+14 blood. Every crewman takes 25 damage from the steam.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 14);
          hurtAllCrew(b, 25);
          return { beast: sanitize(b), outcome: 'Her flanks swell with warm brine while the cabin blisters.' };
        },
      },
      {
        label: 'Wash the crew instead',
        hint: 'All crew healed to full. -8 blood waiting in the heat.',
        disabled: (b) => needBlood(b, 8),
        apply: (def) => {
          const b = cloneBeastDef(def);
          healAllCrew(b, CREW_HP);
          addBlood(b, -8);
          return { beast: sanitize(b), outcome: 'Clean bandages and cool skin, paid out of her hide.' };
        },
      },
      {
        label: 'Skim the rim and move on',
        hint: '+4 blood.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 4);
          return { beast: sanitize(b), outcome: 'A shallow draught, then back onto the ash.' };
        },
      },
    ],
  },
  {
    id: 'carcass_barge',
    title: 'The Carcass-Barge',
    body: 'A dead howdah lies ribs-up in a cinder drift. Something inside its chest is still twitching in time with your own heart.',
    choices: [
      {
        label: 'Cut out the living organ',
        hint: 'Gain a random graft. -10 blood from the surgery.',
        disabled: (b) => hasGraftLeft(b) || needBlood(b, 10),
        apply: (def, rng) => {
          const b = cloneBeastDef(def);
          addBlood(b, -10);
          const { beast, name } = grantRandomGraft(b, rng);
          return { beast: sanitize(beast), outcome: `Stitched ${name} into the ribs before it went cold.` };
        },
      },
      {
        label: 'Siphon its marrow',
        hint: '+16 blood. -1 eye HP from the cinder dust.',
        disabled: (b) => (room(b, 'eye').hp > 1 ? '' : 'Eye already at 1 HP'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 16);
          room(b, 'eye').hp = clamp(room(b, 'eye').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'Thick red marrow fills the hull, though grit scars the optic.' };
        },
      },
      {
        label: 'Leave the dead to the ash',
        hint: '+5 blood, +15 HP to all crew.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 5);
          healAllCrew(b, 15);
          return { beast: sanitize(b), outcome: 'Nobody climbs into a cold ribcage today.' };
        },
      },
    ],
  },
  {
    id: 'pilgrim_on_foot',
    title: 'The Pilgrim on Foot',
    body: 'A lone figure waves a bone suturer-needle from a shale ridge, rags bound tight around their face.',
    choices: [
      {
        label: 'Haul them aboard',
        hint: 'Recruit Marn (Suturer, 75 HP). -10 blood climbing the scree.',
        disabled: (b) => needCrewRoom(b) || needBlood(b, 10),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addCrew(b, 'Marn', 'suturer', 75);
          addBlood(b, -10);
          return { beast: sanitize(b), outcome: 'Marn drops through the hatch with thread already between their teeth.' };
        },
      },
      {
        label: 'Turn the maw toward the ridge',
        hint: '+12 max & current blood. All crew take 20 damage from the stench.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          b.blood += 12;
          addBlood(b, 12);
          hurtAllCrew(b, 20);
          return { beast: sanitize(b), outcome: 'Mother Tallow eats fast. Nobody looks out the eye for an hour.' };
        },
      },
      {
        label: 'Keep walking',
        hint: '+20 HP to all crew.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          healAllCrew(b, 20);
          return { beast: sanitize(b), outcome: 'You do not stop. The cabin stays quiet.' };
        },
      },
    ],
  },
  {
    id: 'leech_trough',
    title: 'The Leech-Trough',
    body: 'Arm-thick pale leeches writhe in a collapsed cistern. Old drivers swear they clear clotted chambers better than iron.',
    choices: [
      {
        label: 'Bleed her into the trough',
        hint: '+1 Heart HP (+2 max power). -12 blood.',
        disabled: (b) => (room(b, 'heart').hp < 6 ? needBlood(b, 12) : 'Heart already at max'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'heart').hp = clamp(room(b, 'heart').hp + 1, 2, 6);
          addBlood(b, -12);
          return { beast: sanitize(b), outcome: 'The leeches fall off bloated; the heart beats deeper than before.' };
        },
      },
      {
        label: 'Pack them into the Med-Sac',
        hint: '+2 Med-Sac HP, heal crew to full. -1 Legs HP.',
        disabled: (b) => (room(b, 'legs').hp > 1 ? '' : 'Legs already at 1 HP'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'crop').hp = clamp(room(b, 'crop').hp + 2, 0, 5);
          room(b, 'legs').hp = clamp(room(b, 'legs').hp - 1, 1, 5);
          healAllCrew(b, CREW_HP);
          return { beast: sanitize(b), outcome: 'The Med-Sac hums with clean warmth, though her gait drags.' };
        },
      },
      {
        label: 'Crush a handful for paste',
        hint: '+6 blood.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 6);
          return { beast: sanitize(b), outcome: 'Enough to seal a seam or two along the flank.' };
        },
      },
    ],
  },
  {
    id: 'bone_sawyer',
    title: 'The Bone-Sawyer',
    body: 'An old butcher sits beside a rack of notched saws, waiting for beasts whose shells have grown crooked.',
    choices: [
      {
        label: 'Let them trim and pack the hide',
        hint: '+1 Carapace HP. -9 blood.',
        disabled: (b) => (room(b, 'scab').hp < 5 ? needBlood(b, 9) : 'Carapace already at max'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'scab').hp = clamp(room(b, 'scab').hp + 1, 0, 5);
          addBlood(b, -9);
          return { beast: sanitize(b), outcome: 'Fresh plates knit over the cut before dusk.' };
        },
      },
      {
        label: 'Trade a hand for masterwork',
        hint: 'Lose weakest crewman. +1 Weapons HP and +1 Heart HP.',
        disabled: (b) => needSpareCrew(b),
        apply: (def) => {
          const b = cloneBeastDef(def);
          const gone = sacrificeWeakest(b);
          room(b, 'gut').hp = clamp(room(b, 'gut').hp + 1, 2, 5);
          room(b, 'heart').hp = clamp(room(b, 'heart').hp + 1, 2, 6);
          return { beast: sanitize(b), outcome: `${gone} stays behind at the saw-rack. The inner walls are stronger for it.` };
        },
      },
      {
        label: 'Pay for a butcher lesson',
        hint: 'Retrain one crewman to Butcher & heal them to full. -6 blood.',
        disabled: (b) => needBlood(b, 6),
        apply: (def) => {
          const b = cloneBeastDef(def);
          const target = b.crew.find((c) => c.trade === 'hand') ?? b.crew.find((c) => c.trade !== 'butcher') ?? b.crew[0];
          target.trade = 'butcher';
          target.hp = CREW_HP;
          addBlood(b, -6);
          return { beast: sanitize(b), outcome: `${target.name} comes back carrying a short cleaver and steady hands.` };
        },
      },
    ],
  },
  {
    id: 'cinder_kiln',
    title: 'The Cinder-Kiln',
    body: 'A sulfur vent bellows white smoke across the road. Stokers use vents like this to bake rot out of deep lungs.',
    choices: [
      {
        label: 'Stand inside the smoke',
        hint: '+2 lungs HP. All crew take 20 damage from the fumes.',
        disabled: (b) => (room(b, 'lungs').hp < 5 ? '' : 'Lungs already at max'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'lungs').hp = clamp(room(b, 'lungs').hp + 2, 1, 5);
          hurtAllCrew(b, 20);
          return { beast: sanitize(b), outcome: 'The bellows harden like fired clay while the cabin coughs black.' };
        },
      },
      {
        label: 'Bottle the vent into Weapons',
        hint: 'Replace slot W with Mire Belch (2 shots, rot). -1 Carapace HP.',
        disabled: (b) => needWeaponFree(b, 'mire_belch') || (room(b, 'scab').hp > 1 ? '' : 'Carapace too thin'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          b.weapons[1] = 'mire_belch';
          room(b, 'scab').hp = clamp(room(b, 'scab').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'The Weapons chamber gurgles with hot mire; outer carapace peels back from the heat.' };
        },
      },
      {
        label: 'Warm the cabin from upwind',
        hint: '+35 HP to all crew. -5 blood.',
        disabled: (b) => needBlood(b, 5),
        apply: (def) => {
          const b = cloneBeastDef(def);
          healAllCrew(b, 35);
          addBlood(b, -5);
          return { beast: sanitize(b), outcome: 'Dry clothes and thawed joints for a modest toll.' };
        },
      },
    ],
  },
  {
    id: 'tallow_renderers',
    title: 'The Tallow-Renderers',
    body: 'Three scavengers boil beast-fat over iron drums, skimming dark grease with long ladles.',
    choices: [
      {
        label: 'Buy a barrel of tallow',
        hint: '+18 blood. -1 legs HP as thick grease cakes the tendons.',
        disabled: (b) => (room(b, 'legs').hp > 1 ? '' : 'Legs already at 1 HP'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 18);
          room(b, 'legs').hp = clamp(room(b, 'legs').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'She drinks the whole cask, heavy-footed and glistening.' };
        },
      },
      {
        label: 'Sell a pound of your own flank',
        hint: 'Gain a random graft. -10 max & current blood.',
        disabled: (b) => hasGraftLeft(b) || (b.blood > 24 && curBlood(b) > 12 ? '' : 'Too little blood to spare'),
        apply: (def, rng) => {
          const b = cloneBeastDef(def);
          b.blood -= 10;
          addBlood(b, -10);
          const { beast, name } = grantRandomGraft(b, rng);
          return { beast: sanitize(beast), outcome: `They carve their share cleanly and hand over ${name} wrapped in oilcloth.` };
        },
      },
      {
        label: 'Haul their drums for a cut',
        hint: '+12 blood. One crewman takes 35 damage.',
        apply: (def, rng) => {
          const b = cloneBeastDef(def);
          addBlood(b, 12);
          const who = b.crew[Math.floor(rng() * b.crew.length)];
          who.hp = Math.max(1, curHp(who) - 35);
          return { beast: sanitize(b), outcome: `${who.name} catches a splash of boiling tallow, but the iron pays out.` };
        },
      },
    ],
  },
  {
    id: 'blind_watchman',
    title: 'The Blind Watchman',
    body: 'A spire of fused ribs leans over a crossroads. At its crown, a glass-clear lens still tracks movement across the ash.',
    choices: [
      {
        label: 'Graft the spire lens',
        hint: '+2 eye HP. -8 blood and -1 lungs HP.',
        disabled: (b) => (room(b, 'lungs').hp > 1 ? needBlood(b, 8) : 'Lungs already at 1 HP'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'eye').hp = clamp(room(b, 'eye').hp + 2, 1, 5);
          room(b, 'lungs').hp = clamp(room(b, 'lungs').hp - 1, 1, 5);
          addBlood(b, -8);
          return { beast: sanitize(b), outcome: 'Every seam on the horizon jumps into sharp relief.' };
        },
      },
      {
        label: 'Strip the tower sinew',
        hint: '+2 legs HP. -1 eye HP.',
        disabled: (b) => (room(b, 'eye').hp > 1 ? '' : 'Eye already at 1 HP'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'legs').hp = clamp(room(b, 'legs').hp + 2, 1, 5);
          room(b, 'eye').hp = clamp(room(b, 'eye').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'Coiled tendon snaps taut along her thighs.' };
        },
      },
      {
        label: 'Rest in its shadow',
        hint: '+8 blood, +15 HP to all crew.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 8);
          healAllCrew(b, 15);
          return { beast: sanitize(b), outcome: 'An hour out of the wind before the next scent.' };
        },
      },
    ],
  },
  {
    id: 'tick_shepherd',
    title: 'The Tick-Shepherd',
    body: 'A hooded herder drives a rattling cloud of purple parasites with a copper bell. They offer a clay jar without looking up.',
    choices: [
      {
        label: 'Swallow the jar into slot E',
        hint: 'Replace slot E with Brood Spit (1 power, fast parasite). Crew take 15 damage.',
        disabled: (b) => needWeaponFree(b, 'brood_spit'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          b.weapons[2] = 'brood_spit';
          hurtAllCrew(b, 15);
          return { beast: sanitize(b), outcome: 'Two strays bite on the way down before the chamber seals.' };
        },
      },
      {
        label: 'Let the swarm clean your hide',
        hint: '+16 blood, +25 HP to all crew. -1 Carapace HP.',
        disabled: (b) => (room(b, 'scab').hp > 1 ? '' : 'Carapace too thin'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 16);
          healAllCrew(b, 25);
          room(b, 'scab').hp = clamp(room(b, 'scab').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'They strip dead crust and rot clean down to bright meat.' };
        },
      },
      {
        label: 'Veer wide around the bell',
        hint: '-4 blood.',
        disabled: (b) => needBlood(b, 4),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, -4);
          return { beast: sanitize(b), outcome: 'Long detour through sharp scree, no parasites aboard.' };
        },
      },
    ],
  },
  {
    id: 'red_altar',
    title: 'The Red Altar',
    body: 'A slab of black basalt sits worn smooth in the shape of a beast’s jaw. Fresh grooves run down into the ash.',
    choices: [
      {
        label: 'Offer a crewman on the stone',
        hint: 'Lose weakest crewman. Full blood, +8 max blood, and a random graft.',
        disabled: (b) => needSpareCrew(b) || hasGraftLeft(b),
        apply: (def, rng) => {
          const b = cloneBeastDef(def);
          const gone = sacrificeWeakest(b);
          b.blood += 8;
          b.startBlood = b.blood;
          const { beast, name } = grantRandomGraft(b, rng);
          return { beast: sanitize(beast), outcome: `The stone drinks ${gone}. ${name} knots itself into the hull.` };
        },
      },
      {
        label: 'Bleed on the basalt',
        hint: '+1 Weapons HP. -10 blood.',
        disabled: (b) => (room(b, 'gut').hp < 5 ? needBlood(b, 10) : 'Weapons already at max'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'gut').hp = clamp(room(b, 'gut').hp + 1, 2, 5);
          addBlood(b, -10);
          return { beast: sanitize(b), outcome: 'The Weapons chamber widens to carry heavier power.' };
        },
      },
      {
        label: 'Pass in silence',
        hint: 'No change.',
        apply: (def) => ({ beast: sanitize(cloneBeastDef(def)), outcome: 'You keep everyone inside and walk past.' }),
      },
    ],
  },
  {
    id: 'bog_of_needles',
    title: 'The Bog of Needles',
    body: 'Thousands of white spines jut upright from a mire where two elder beasts killed each other years ago.',
    choices: [
      {
        label: 'Harvest spines for slot Q',
        hint: 'Replace slot Q with Needle Spray (fast 3-shot bleeder). -8 blood.',
        disabled: (b) => needWeaponFree(b, 'needle_spray') || needBlood(b, 8),
        apply: (def) => {
          const b = cloneBeastDef(def);
          b.weapons[0] = 'needle_spray';
          addBlood(b, -8);
          return { beast: sanitize(b), outcome: 'She pulls out bleeding at the knees, jaw bristling with white barbs.' };
        },
      },
      {
        label: 'Pack quills into the hide',
        hint: '+1 Carapace HP and +6 max blood. -1 Legs HP.',
        disabled: (b) => (room(b, 'legs').hp > 1 ? '' : 'Legs already at 1 HP'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'scab').hp = clamp(room(b, 'scab').hp + 1, 0, 5);
          b.blood += 6;
          addBlood(b, 6);
          room(b, 'legs').hp = clamp(room(b, 'legs').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'Barbs knit into the crust, heavy and rigid.' };
        },
      },
      {
        label: 'Skirt the rim',
        hint: '+5 blood. All crew take 10 damage.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 5);
          hurtAllCrew(b, 10);
          return { beast: sanitize(b), outcome: 'Stray quills rattle against the hatch as you clear the mud.' };
        },
      },
    ],
  },
  {
    id: 'suture_barge',
    title: 'The Suture-Barge',
    body: 'A travelling surgeon works inside a hollowed spine hauled on skids. They do not take coin.',
    choices: [
      {
        label: 'Pay in chamber-meat for a full stitch',
        hint: 'Full blood and full crew HP. -1 Heart HP (-2 max power).',
        disabled: (b) => (room(b, 'heart').hp > 2 ? '' : 'Heart too small to cut'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'heart').hp = clamp(room(b, 'heart').hp - 1, 2, 6);
          b.startBlood = b.blood;
          healAllCrew(b, CREW_HP);
          return { beast: sanitize(b), outcome: 'Every leak sealed, every hand mended, though the heart’s power runs thinner.' };
        },
      },
      {
        label: 'Train a suturer',
        hint: 'Retrain one crewman to Suturer, +30 HP to all crew. -8 blood.',
        disabled: (b) => needBlood(b, 8),
        apply: (def) => {
          const b = cloneBeastDef(def);
          const target = b.crew.find((c) => c.trade === 'hand') ?? b.crew.find((c) => c.trade !== 'suturer') ?? b.crew[0];
          target.trade = 'suturer';
          healAllCrew(b, 30);
          addBlood(b, -8);
          return { beast: sanitize(b), outcome: `${target.name} leaves with curved needles and catgut.` };
        },
      },
      {
        label: 'Trade Med-Sac lining for blood',
        hint: '+12 blood. -1 Med-Sac HP.',
        disabled: (b) => (room(b, 'crop').hp > 0 ? '' : 'Med-Sac already gone'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 12);
          room(b, 'crop').hp = clamp(room(b, 'crop').hp - 1, 0, 5);
          return { beast: sanitize(b), outcome: 'Fresh blood pumped in; the healing chamber shrinks.' };
        },
      },
    ],
  },
  {
    id: 'starving_caravan',
    title: 'The Starving Caravan',
    body: 'Three drifters huddle beside a collapsed mount ten miles cold. They beg for passage inside your ribs.',
    choices: [
      {
        label: 'Take on the drover',
        hint: 'Recruit Tams (Drover, 80 HP). -12 blood sharing rations.',
        disabled: (b) => needCrewRoom(b) || needBlood(b, 12),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addCrew(b, 'Tams', 'drover', 80);
          addBlood(b, -12);
          return { beast: sanitize(b), outcome: 'Tams already knows every joint and shortcut inside a living hull.' };
        },
      },
      {
        label: 'Take on the stoker',
        hint: 'Recruit Bram (Stoker, 80 HP). -1 lungs HP from their brazier.',
        disabled: (b) => needCrewRoom(b) || (room(b, 'lungs').hp > 1 ? '' : 'Lungs already at 1 HP'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addCrew(b, 'Bram', 'stoker', 80);
          room(b, 'lungs').hp = clamp(room(b, 'lungs').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'Bram hangs an iron coal-pot in the throat and smiles at the smoke.' };
        },
      },
      {
        label: 'Strip their dead beast instead',
        hint: '+12 blood. All crew take 15 damage hauling meat.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 12);
          hurtAllCrew(b, 15);
          return { beast: sanitize(b), outcome: 'The drifters watch from the ridge while you load the maw.' };
        },
      },
    ],
  },
  {
    id: 'hollow_rib',
    title: 'The Hollow Rib',
    body: 'Wind howls through a giant fossilized ribcage, filling the valley like a second pair of lungs.',
    choices: [
      {
        label: 'Run her through the draft',
        hint: '+1 lungs HP and +1 legs HP. -10 blood.',
        disabled: (b) => needBlood(b, 10),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'lungs').hp = clamp(room(b, 'lungs').hp + 1, 1, 5);
          room(b, 'legs').hp = clamp(room(b, 'legs').hp + 1, 1, 5);
          addBlood(b, -10);
          return { beast: sanitize(b), outcome: 'Cold air scours the airways and snaps her stride wide.' };
        },
      },
      {
        label: 'Camp inside the damp rib',
        hint: '+12 blood, +30 HP to all crew. -1 Carapace HP.',
        disabled: (b) => (room(b, 'scab').hp > 1 ? '' : 'Carapace too thin'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 12);
          healAllCrew(b, 30);
          room(b, 'scab').hp = clamp(room(b, 'scab').hp - 1, 1, 5);
          return { beast: sanitize(b), outcome: 'Deep sleep out of the ash, though condensation softens her crust.' };
        },
      },
      {
        label: 'Keep moving',
        hint: '+5 blood.',
        apply: (def) => {
          const b = cloneBeastDef(def);
          addBlood(b, 5);
          return { beast: sanitize(b), outcome: 'You stay on the dry ridge.' };
        },
      },
    ],
  },
  {
    id: 'pale_mirror',
    title: 'The Pale Mirror',
    body: 'Lightning fused the ash into a sheet of black glass. Mother Tallow stops dead, staring at the stitched silhouette looking back.',
    choices: [
      {
        label: 'Let the change take hold',
        hint: 'Gain a random graft and +8 blood. One crewman drops to 25 HP.',
        disabled: (b) => hasGraftLeft(b),
        apply: (def, rng) => {
          const b = cloneBeastDef(def);
          addBlood(b, 8);
          const who = b.crew[Math.floor(rng() * b.crew.length)];
          who.hp = Math.min(curHp(who), 25);
          const { beast, name } = grantRandomGraft(b, rng);
          return { beast: sanitize(beast), outcome: `${who.name} collapses sweating as ${name} blooms through the floorboards.` };
        },
      },
      {
        label: 'Burn the reflection out',
        hint: '+1 eye HP and heal all crew to full. -10 blood.',
        disabled: (b) => needBlood(b, 10),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'eye').hp = clamp(room(b, 'eye').hp + 1, 1, 5);
          healAllCrew(b, CREW_HP);
          addBlood(b, -10);
          return { beast: sanitize(b), outcome: 'Sparks across the glass; the cabin breathes easier.' };
        },
      },
      {
        label: 'Smash it with the jaw',
        hint: '+1 Weapons HP. -1 Eye HP and -6 blood.',
        disabled: (b) => (room(b, 'eye').hp > 1 && room(b, 'gut').hp < 5 ? needBlood(b, 6) : 'Cannot take this cut'),
        apply: (def) => {
          const b = cloneBeastDef(def);
          room(b, 'gut').hp = clamp(room(b, 'gut').hp + 1, 2, 5);
          room(b, 'eye').hp = clamp(room(b, 'eye').hp - 1, 1, 5);
          addBlood(b, -6);
          return { beast: sanitize(b), outcome: 'Shards lodge in the brow while the Weapons chamber hardens on black glass.' };
        },
      },
    ],
  },
];

export function pickRoadEvent(seen: string[], rng: () => number): RoadEvent {
  const unseen = ROAD_EVENTS.filter((e) => !seen.includes(e.id));
  const pool = unseen.length ? unseen : ROAD_EVENTS;
  return pool[Math.floor(rng() * pool.length)];
}
