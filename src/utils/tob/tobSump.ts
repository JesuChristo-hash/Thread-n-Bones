// Act III, "The Aquifer's Reply": the Weir slice. The Deep Sump's collar, the Chrome Templar audit that holds
// it, and its three seals. Pure: no engine import, no RNG. The engine owns the state (`state.sump`), the
// quest (kind `act3`) and every action; this file holds the words, the numbers and the collar's layout.
//
// Every seal has a straight way and a systemic one, each paid in something real:
//  - The cordon: fight the audit, or buy clearance (Templar standing 0+ or a silver tongue, drams, and the
//    Water Guild's goodwill). Fixed sight: an auditor who cannot see you does not stop you.
//  - The Bio-Plug: hack it out (its spores answer every blow), or burn it (it and its flotsam are fuel).
//  - The Null Name: three lease fragments from the Sultans' later deeds (two for a mind that reads ciphers),
//    or the Lead Auditor's Lease Folio, lifted or taken.
//  - The Pressure Gate: the audit engineer's key-rod, or Intelligence and bits to cycle the valve; or no gate
//    at all, through the plain stone of the shaft room beside it (pickaxe or acid).
//
// Step 5: the Flood hears of the Sump too, from a drowned scout. The collar, the name and the gate are the same;
// the throat is not plugged but held by a brood of brine crabs, and Kiln Zealots hold the ground outside.

import { QUIET_ENDING_CONSEQUENCES, QUIET_ENDING_EVICTED, QUIET_ENDING_SUMMARY } from './tobCompanionArc';
import { BAILIFF_NAME } from './tobFugitive';

// ----------------------------------------------------------------------------
// Quest
// ----------------------------------------------------------------------------
export const ACT3_QUEST_ID = 'main-aquifers-reply';
export const ACT3_QUEST_TITLE = 'The Aquifer’s Reply';
export const ACT3_STEP = { REACH: 0, SEALS: 1, DESCEND: 2, SANCTUM: 3, VERDICT: 4, DONE: 5 } as const;

/** Turns after the Weir is re-keyed before the chime: about an hour of the Tob clock. */
export const SUMP_CHIME_TURNS = 50;

export const ACT3_WORDS = {
  chime:
    'A chime rolls up through the bedrock, low enough to feel in the teeth. Somewhere a sump that has been shut for a dynasty has opened its collar, and the Chrome Templars are already on the road: where clean water flows, someone means to meter it.',
  start:
    'The Pylon was never the source of Tob’s water. It was a meter, and re-keying the weir countersigned a lease in your name, with whatever the Fourth Sultan leased the basin from. The Deep Sump has opened to collect. Go and read the terms.',
  seals:
    'The Sump’s collar is shut three ways: a living plug in its throat, a lease-stone that wants the name of the other party, and a pressure gate over the shaft. A Templar audit holds the ground outside.',
};

/** The Flood's own signal and arrival. */
export const FLOOD_ACT3_WORDS = {
  giver: 'a drowned scout',
  chime:
    'A Templar scout washes up in your path, chrome gone green, with just enough breath left to be angry at you. “Your tide went down as well as up,” they say. “It broke the old lock on the Deep Sump. We posted an audit there. The brine ate it.” Then the breath runs out.',
  start:
    'The Pylon was never the source of Tob’s water. It was a meter, and you broke it with the Fourth Sultan’s lease still running. Under the Deep Sump something is counting everything you let loose. Go down and answer it.',
  seals:
    'The tide has choked the Sump’s intake with reef and brine. A brood of brine crabs holds the throat, a lease-stone wants the name of the other party, and a pressure gate shuts the shaft. Kiln Zealots hold the ground outside, in the camp of an audit that drowned.',
};

export function describeAct3Step(step: number, s: SumpSeals): string {
  switch (step) {
    case ACT3_STEP.REACH:
      return 'Go to the Deep Sump, charted on your map, and see who holds it.';
    case ACT3_STEP.SEALS: {
      const left: string[] = [];
      if (!s.plugOpen)
        left.push(
          s.flood
            ? 'get past the Intake-Mother in the throat (kill it; pour fresh water over it; throw meat to draw the brood off; or walk in wearing one of its own kind)'
            : 'clear the Bio-Plug from the throat (cut it out, or burn it)'
        );
      if (!s.drained)
        left.push(
          s.nameKnown
            ? 'speak the Counter-Signatory’s name at the lease-stone'
            : `learn who the Fourth Sultan leased the basin from (${s.fragments}/${FRAGMENTS_NEEDED} lease fragments from the Sultans’ later deeds: water-sibs and codices hold them; or the Lease Folio ${s.flood ? `${FLOOD_LEAD_NAME} took from the drowned audit` : s.evicted ? `${BAILIFF_NAME} carries` : 'the Lead Auditor carries'})`
        );
      if (!s.gateOpen) left.push(`open the Pressure Gate (${s.flood ? `the key-rod ${FLOOD_ENGINEER_NAME} carries` : s.evicted ? `the key-rod ${BAILIFF_NAME} carries` : 'the audit engineer’s key-rod'}, or a tinker’s hand; or dig round it)`);
      return left.length > 0 ? `Open the collar: ${left.join('; ')}.` : 'The collar is open.';
    }
    case ACT3_STEP.DESCEND:
      return 'Go down the drained shaft: through the Spillway (Stratum -1) and the Thermal Manifold (Stratum -2) to the sanctum at Stratum -3. A Manifold Governor somewhere on -2 runs the heat below; breaking it quiets the vents and slows the sanctum.';
    case ACT3_STEP.SANCTUM:
      return 'Silence the Cistern-Mind: break it (its strikes are marked two turns ahead; the Null Name strips its ward), or override it at the console on the far rim (the Null Name, a tinker’s or telepath’s mind, and several turns of work under its sweeps).';
    case ACT3_STEP.VERDICT:
      if (s.evicted) return 'The Cistern-Mind is silent. Its console on the far rim of the sanctum waits for your verdict on the lease: shatter the ledger, or usurp it (write your own name on the landlord’s line).';
      return 'The Cistern-Mind is silent. Its console on the far rim of the sanctum waits for your verdict on the lease: ratify it (sign as its other party, with the Null Name) or shatter the ledger.';
    default:
      return 'The aquifer has had its answer.';
  }
}

export const ACT3_STEP_DONE = [
  'You found the Deep Sump and the audit holding it.',
  'You opened the collar’s three seals.',
  'You found the way down.',
  'You reached the Cistern-Mind’s sanctum.',
  'You silenced the Cistern-Mind.',
];

/** The steps behind the pilgrim, as the journal ticks them off. */
export function getAct3StepsDone(progress: number, notAudit: boolean): string[] {
  const lines = notAudit ? ['You found the Deep Sump, and who holds it now.', ...ACT3_STEP_DONE.slice(1)] : ACT3_STEP_DONE;
  return lines.slice(0, progress);
}

export interface SumpSeals {
  plugOpen: boolean;
  nameKnown: boolean;
  drained: boolean;
  gateOpen: boolean;
  /** Lease fragments known (0 to 3). */
  fragments: number;
  /** The Flood's Sump: a brood in the throat instead of the plug, Zealots instead of the audit. */
  flood?: boolean;
  /** The Fugitive's Sump: a Purge Cordon and its bailiff instead of the audit. */
  evicted?: boolean;
}

// ----------------------------------------------------------------------------
// The audit and the cordon
// ----------------------------------------------------------------------------
/** The tithe the Lead Auditor takes for inspection clearance. */
export const CLEARANCE_DRAMS = 40;
/** What the Water Guild thinks of a pilgrim who pays the Templars' tithe on the basin's water. */
export const CLEARANCE_GUILD_REP = 40;
/** Templar standing that buys clearance as a matter of course. */
export const CLEARANCE_TEMPLAR_REP = 0;
/** Effective Ego that talks an auditor round without it. */
export const CLEARANCE_EGO = 22;

export const LEAD_AUDITOR_NAME = 'Lead Auditor Ossery';
export const AUDIT_ENGINEER_NAME = 'Audit Engineer Pell';

/**
 * Whether the Lead Auditor will sell clearance, and if not, why. `'Not now'` hides the choice. Pure.
 */
export function getClearanceRefusal(i: {
  isLeadAuditor: boolean;
  questOpen: boolean;
  cleared: boolean;
  provoked: boolean;
  templarRep: number;
  ego: number;
  drams: number;
}): string | null {
  if (!i.isLeadAuditor || !i.questOpen || i.cleared || i.provoked) return 'Not now';
  if (i.templarRep < CLEARANCE_TEMPLAR_REP && i.ego < CLEARANCE_EGO)
    return `Needs Templar standing ${CLEARANCE_TEMPLAR_REP}+ or Ego ${CLEARANCE_EGO}`;
  if (i.drams < CLEARANCE_DRAMS) return `Needs ${CLEARANCE_DRAMS} drams`;
  return null;
}

export const CORDON_WARNING =
  '“The intake is under audit, pilgrim. Clearance first, from the Lead Auditor. Cross the line again unbidden and you cross it in irons.”';
export const CORDON_BROKEN = 'You cross the cordon. The audit becomes an arrest: the Templars draw on you.';

// ----------------------------------------------------------------------------
// The seals
// ----------------------------------------------------------------------------
/** Blows' worth of the Bio-Plug: hit points hacked out of it before the throat is clear. */
export const PLUG_HP = 60;
/** Every blow on the plug looses spores at whoever struck it. */
export const PLUG_SPORE_DAMAGE: readonly [number, number] = [2, 5];
export const PLUG_SPORE_POISON = 2;

/** Lease fragments that name the Counter-Signatory, and how many a mind that reads ciphers needs. */
export const FRAGMENTS_NEEDED = 3;
export const FRAGMENTS_WITH_INSIGHT = 2;

/** Intelligence and bits that cycle the Pressure Gate's valve by hand. */
export const GATE_TINKER_INT = 20;
export const GATE_TINKER_BITS = 4;

export const LEASE_FOLIO_ID = 'act3-lease-folio';
export const KEY_ROD_ID = 'act3-key-rod';

export const LEASE_FOLIO = {
  id: LEASE_FOLIO_ID,
  name: 'Sealed Lease Folio',
  description:
    'A Templar audit folio, wax-sealed, stamped with the weir’s new meter number. Inside, in a clerk’s hand, the full terms of the Fourth Sultan’s water-lease, both signatures included.',
};
export const KEY_ROD = {
  id: KEY_ROD_ID,
  name: 'Valve Key-Rod',
  description:
    'A chrome rod as long as a forearm, its end cut into a hexagonal key. Templar engineers carry them to cycle the pressure valves they are paid to read.',
};

// ----------------------------------------------------------------------------
// The Flood (step 5): the anathema, the brood in the throat and the Zealots outside.
// ----------------------------------------------------------------------------
/**
 * Standing lost once, when the drowned scout's news arrives. The Guild's never falls below 0 by it; the price is
 * steep because a pilgrim who finished Act II honestly stands at 250 to 400 with the Guild.
 */
export const ANATHEMA_ZEALOT_REP = 150;
export const ANATHEMA_GUILD_REP = 300;
/** Water Guild standing under which an anathematised pilgrim gets no work and no repairs in the towns. */
export const SHUN_GUILD_REP = 50;

export const ANATHEMA_WORDS =
  'The Kiln Zealots read your name out over cold kilns and declare you anathema. The towns shut their doors by degrees.';
export const SHUN_LINE =
  `“You drowned the low fields, pilgrim. I will take your drams, and that is all I will take. No work for you here, and no mending, until the Guild thinks better of you (standing ${SHUN_GUILD_REP}).”`;

/** Guild standing after the anathema: down by the full price, but never through 0 (a shut door, not a drawn blade). */
export function getAnathemaGuildRep(rep: number): number {
  return Math.min(rep, Math.max(0, rep - ANATHEMA_GUILD_REP));
}

/** The base name in brackets gives each its sprite, its appetite for carrion and its claws. */
export const INTAKE_MOTHER_NAME = 'Intake-Mother (Brine Crab)';
export const INTAKE_BROOD_NAME = 'Intake Brood (Brine Crab)';
export const INTAKE_MOTHER = { hp: 260, av: 12, diceCount: 3, diceSides: 8, basePV: 22, maxPV: 28, level: 11, xpReward: 260 };
export const INTAKE_BROOD = { hp: 80, av: 9, diceCount: 2, diceSides: 6, basePV: 18, maxPV: 24, level: 8, xpReward: 90 };
/** The band's lances are kiln-hot: extra penetration, so an Act III pilgrim's armour does not simply shrug them off. */
export const KILN_BAND_PV = 16;
/** How near a foe comes before the brood, or a Zealot minding the brood, leaves its place for it. */
export const HOLD_REACH = 3;

export const FLOOD_LEAD_NAME = 'Kiln-Prior Asher';
export const FLOOD_ENGINEER_NAME = 'Lock-Breaker Toll';

export const FLOOD_LEASE_FOLIO = {
  id: LEASE_FOLIO_ID,
  name: 'Sealed Lease Folio',
  description:
    'A Templar audit folio, swollen with brine, its wax still whole. Inside, in a clerk’s hand that has run but not vanished, the full terms of the Fourth Sultan’s water-lease, both signatures included.',
};

/** Where the brood waits, on the frame, and the pools it takes itself off to when it gives up the throat. */
export const FLOOD_LAYOUT = {
  mother: { x: 23, y: 12 },
  brood: [
    { x: 21, y: 11 },
    { x: 21, y: 13 },
  ],
  wallowIn: { x: 25, y: 16 },
  wallowOut: { x: 18, y: 17 },
  /** Brine over the threshold, where the Weir's flotsam and plug would lie. */
  brine: [
    { x: 21, y: 11 }, { x: 21, y: 12 }, { x: 21, y: 13 }, { x: 22, y: 12 }, { x: 23, y: 12 }, { x: 24, y: 12 },
    { x: 20, y: 12 }, { x: 24, y: 11 }, { x: 24, y: 13 }, { x: 18, y: 17 }, { x: 17, y: 17 }, { x: 18, y: 18 }, { x: 26, y: 16 },
  ],
};

// ----------------------------------------------------------------------------
// The collar, drawn on the 40x25 frame (Phase 24A sets it in the middle of a bigger map).
// ----------------------------------------------------------------------------
export const SUMP_LAYOUT = {
  /** The collar's walls: everything inside is the Sump's. */
  collar: { x0: 22, y0: 6, x1: 36, y1: 18 },
  /** The throat through the west wall, two thick: flotsam outside, the plug inside. */
  mouth: { x: 22, y: 12 },
  plug: { x: 23, y: 12 },
  flotsam: [
    { x: 22, y: 12 },
    { x: 21, y: 11 },
    { x: 21, y: 13 },
  ],
  leaseStone: { x: 28, y: 8 },
  /** The shaft room, plain stone, its only door the gate. */
  gateRoom: { x0: 31, y0: 10, x1: 35, y1: 14 },
  gate: { x: 31, y: 12 },
  shaft: { x: 33, y: 12 },
  keeper: { x: 26, y: 14 },
  spawn: { x: 3, y: 12 },
  up: { x: 2, y: 12 },
  /** The audit camp: posts kept six or more tiles clear of the cordon, so the night hides what the day shows. */
  lead: { x: 14, y: 12 },
  engineer: { x: 13, y: 15 },
  posts: [
    { x: 14, y: 9 },
    { x: 15, y: 14 },
    { x: 12, y: 11 },
  ],
};

/** Whether a tile (in frame coordinates) is inside the cordon: the collar and the ring of ground around it. */
export function isInCordon(x: number, y: number): boolean {
  const c = SUMP_LAYOUT.collar;
  return x >= c.x0 - 1 && x <= c.x1 + 1 && y >= c.y0 - 1 && y <= c.y1 + 1;
}

export const SUMP_LORE = {
  flotsam: 'Dry flotsam heaped against the collar: reed, rag and driftwood the old floods left. It would burn.',
  bio_plug:
    'A living stopper of coral and fungus grown shut across the Sump’s throat. It flinches when touched and breathes out spores. Coral or not, it is dry enough to burn.',
  lease_stone:
    'A lease-stone, waist-high, cut with two signature-panels. The first bears the Fourth Sultan’s seal. The second is blank, polished by hands that pressed it and spoke nothing it accepted.',
  pressure_gate:
    'A chrome bulkhead over the shaft, studded with a valve housing that takes a hexagonal key. It is sealed against water, not thieves: the walls either side are only stone.',
};

// ----------------------------------------------------------------------------
// Step 3: the strata under the Sump. Plans are drawn at the stratum size (56x36) as character grids, so a
// layout is a fact anyone can read: the engine lays the tiles down from them and nothing else.
//   #  stone wall      C  chrome wall (pipe masses, the sanctum's rim)
//   .  floor           P  pillar
//   ~  fresh water     ,  brackish water
//   ^  heat vent       *  rust vent
//   S  sluice (floor that the sanctum floods and drains on a cycle)
//   G  Manifold Governor     V  vault door (the Governor's bulkhead)
//   K  verdict console       M  where the Cistern-Mind waits
//   <  stairs up       >  stairs down
// ----------------------------------------------------------------------------
export type SumpStratum = 'spillway' | 'manifold' | 'sanctum';

export const SUMP_STRATA: Record<number, SumpStratum> = { 1: 'spillway', 2: 'manifold', 3: 'sanctum' };
export const SUMP_STRATUM_NAMES: Record<SumpStratum, string> = {
  spillway: 'The Spillway',
  manifold: 'The Thermal Manifold',
  sanctum: 'The Cistern Sanctum',
};
/** Creatures under the Sump are drawn as if this many strata deeper: Act III is where the difficulty climbs. */
export const SUMP_DEPTH_OFFSET = 5;
/** ...but they come in smaller numbers than at that depth: the Sump's floors are open ground. */
export const SUMP_CROWD_FACTOR = 0.6;

export const SUMP_PLAN_W = 56;
export const SUMP_PLAN_H = 36;

function blankPlan(fill: string): string[][] {
  return Array.from({ length: SUMP_PLAN_H }, (_, y) =>
    Array.from({ length: SUMP_PLAN_W }, (_, x) => (x === 0 || y === 0 || x === SUMP_PLAN_W - 1 || y === SUMP_PLAN_H - 1 ? '#' : fill))
  );
}

function rect(g: string[][], x0: number, y0: number, x1: number, y1: number, ch: string): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch;
}

/** -1: four sluice channels, fresh and brackish by turns, behind stone levees broken only at their crossings. */
function planSpillway(): string[][] {
  const g = blankPlan('.');
  const channels: Array<{ x: number; liquid: string; crossings: number[] }> = [
    { x: 12, liquid: '~', crossings: [8, 27] },
    { x: 23, liquid: ',', crossings: [17, 18] },
    { x: 33, liquid: '~', crossings: [5, 30] },
    { x: 43, liquid: ',', crossings: [12, 23] },
  ];
  for (const c of channels) {
    for (let y = 1; y < SUMP_PLAN_H - 1; y++) {
      const crossing = c.crossings.some((r) => Math.abs(y - r) <= 1);
      g[y][c.x] = c.liquid;
      g[y][c.x + 1] = c.liquid;
      // The levees: one gap at each crossing, so the channels are crossed where the old engineers meant.
      g[y][c.x - 1] = crossing ? '.' : '#';
      g[y][c.x + 2] = crossing ? '.' : '#';
      if (crossing) g[y][c.x] = g[y][c.x + 1] = '.';
    }
  }
  for (const [x, y] of [
    [6, 8], [6, 27], [17, 5], [18, 30], [28, 10], [28, 25], [38, 7], [38, 28], [49, 9], [49, 26],
  ]) g[y][x] = 'P';
  g[18][3] = '<';
  g[18][52] = '>';
  return g;
}

/** -2: galleries between chrome pipe masses, vents along them, and the Governor's room off the middle shaft. */
function planManifold(): string[][] {
  const g = blankPlan('C');
  for (const y of [4, 16, 28]) rect(g, 2, y, SUMP_PLAN_W - 3, y + 2, '.');
  for (const x of [8, 26, 44]) rect(g, x, 4, x + 2, 30, '.');
  // The Governor's room: chrome on three sides with a vault door onto the middle gallery, and a west wall of
  // plain stone hard against the middle shaft (two pours of acid, or a pickaxe, against five for chrome).
  rect(g, 29, 9, 35, 15, 'C');
  rect(g, 30, 10, 34, 14, '.');
  for (let y = 9; y <= 15; y++) g[y][29] = '#';
  g[15][32] = 'V';
  g[12][32] = 'G';
  for (const [x, y] of [
    [14, 17], [20, 5], [32, 29], [38, 17], [50, 5], [27, 11], [9, 24], [45, 23], [18, 29], [36, 5],
  ]) g[y][x] = '^';
  for (const [x, y] of [
    [22, 17], [40, 29], [12, 5], [45, 11],
  ]) g[y][x] = '*';
  g[17][3] = '<';
  g[29][52] = '>';
  return g;
}

/** -3: an antechamber, a passage, and the oval sanctum with its sluices, vents and the console on the far rim. */
function planSanctum(): string[][] {
  const g = blankPlan('#');
  rect(g, 2, 14, 10, 21, '.');
  rect(g, 11, 16, 15, 19, '.');
  for (let y = 1; y < SUMP_PLAN_H - 1; y++) {
    for (let x = 14; x < SUMP_PLAN_W - 1; x++) {
      const dx = (x - 34.5) / 19;
      const dy = (y - 17.5) / 14;
      const inside = dx * dx + dy * dy <= 1;
      if (inside) g[y][x] = '.';
      else if (g[y][x] === '#') {
        // The rim is chrome where it touches the sanctum floor.
        let rim = false;
        for (let oy = -1; oy <= 1; oy++)
          for (let ox = -1; ox <= 1; ox++) {
            const ex = (x + ox - 34.5) / 19;
            const ey = (y + oy - 17.5) / 14;
            if (ex * ex + ey * ey <= 1) rim = true;
          }
        if (rim) g[y][x] = 'C';
      }
    }
  }
  for (let y = 16; y <= 19; y++) for (let x = 11; x <= 16; x++) g[y][x] = '.';
  for (const sx of [21, 29, 37]) for (let y = 6; y <= 29; y++) if (g[y][sx] === '.') g[y][sx] = 'S';
  for (const [x, y] of [
    [24, 10], [24, 25], [32, 8], [32, 27], [41, 11], [41, 24],
  ]) g[y][x] = 'P';
  for (const [x, y] of [
    [27, 17], [35, 12], [35, 23], [43, 17], [19, 14], [19, 21],
  ]) g[y][x] = '^';
  for (const [x, y] of [
    [31, 22], [39, 13],
  ]) g[y][x] = '*';
  g[17][51] = 'K';
  g[17][47] = 'M';
  g[17][3] = '<';
  return g;
}

/** The plan of a Sump stratum, row by row. Pure and fixed: every run's Sump is built the same. */
export function getSumpPlan(kind: SumpStratum): string[] {
  const g = kind === 'spillway' ? planSpillway() : kind === 'manifold' ? planManifold() : planSanctum();
  return g.map((row) => row.join(''));
}

/** Where a character first appears in a plan. */
export function findInPlan(plan: readonly string[], ch: string): { x: number; y: number } | null {
  for (let y = 0; y < plan.length; y++) {
    const x = plan[y].indexOf(ch);
    if (x >= 0) return { x, y };
  }
  return null;
}

// ----------------------------------------------------------------------------
// Hazards: the vents, the mist and the sluices. Every cycle is the turn counter, so nothing is stored.
// ----------------------------------------------------------------------------
/** A heat vent breathes on this cycle, on itself and the four tiles round it. */
export const VENT_PERIOD = 8;
export const VENT_HEAT = 70;
/** A rust vent breathes mist this often, over a diamond this wide, that hangs this long. */
export const MIST_PERIOD = 6;
export const MIST_RADIUS = 2;
export const MIST_TURNS = 4;
/** The sanctum's sluices change this often: dry, then fresh water, then brackish, then dry again. */
export const SLUICE_PERIOD = 10;
/** Breaking the Governor stops the vents and slows the sanctum's mist and sluices by this factor. */
export const GOVERNOR_SLOWDOWN = 2;
export const GOVERNOR_HP = 45;
export const GOVERNOR_ACID_DAMAGE = 14;
export const GOVERNOR_SCALD_HEAT = 35;

/** Whether vents breathe this turn (never once the Governor is broken). */
export function isVentTurn(turn: number, governorBroken: boolean): boolean {
  return !governorBroken && turn % VENT_PERIOD === 0;
}
/** Turns until the vents next breathe, for the Look card; null when they never will. */
export function getVentCountdown(turn: number, governorBroken: boolean): number | null {
  if (governorBroken) return null;
  const left = (VENT_PERIOD - (turn % VENT_PERIOD)) % VENT_PERIOD;
  return left;
}
export function isMistTurn(turn: number, governorBroken: boolean): boolean {
  return turn % (MIST_PERIOD * (governorBroken ? GOVERNOR_SLOWDOWN : 1)) === 0;
}
/** What the sluices hold this turn: 0 dry, 1 fresh, 2 brackish. */
export function getSluicePhase(turn: number, governorBroken: boolean): 0 | 1 | 2 {
  const period = SLUICE_PERIOD * (governorBroken ? GOVERNOR_SLOWDOWN : 1);
  return (Math.floor(turn / period) % 3) as 0 | 1 | 2;
}

// ----------------------------------------------------------------------------
// The Cistern-Mind
// ----------------------------------------------------------------------------
export const CISTERN_MIND_NAME = 'The Cistern-Mind';
export const MIND_STATS = {
  hp: 400,
  /** Its administrative ward: half of it goes when the Null Name is spoken. */
  av: 14,
  dv: 6,
  level: 12,
  xpReward: 900,
};
/** While the Manifold Governor runs, the Mind draws on its heat: it mends this much at every vent pulse. */
export const MIND_MEND = 10;
/** Every strike lands two turns after it is marked: a full two-turn window to get clear. */
export const MIND_WINDUP_TURNS = 2;
/** The pressure blast: the 3x3 round its mark. */
export const MIND_BLAST_RANGE = 8;
export const MIND_BLAST_DAMAGE: readonly [number, number] = [46, 64];
export const MIND_BLAST_COOLDOWN = 3;
/** The ring sweep: everything two or three tiles out. Standing next to it, or four out, is safe. */
export const MIND_SWEEP_REACH = 3;
export const MIND_SWEEP_DAMAGE: readonly [number, number] = [38, 52];
export const MIND_SWEEP_COOLDOWN = 5;
/** Its ward closes this often for this long (a force field) until the Null Name is spoken. */
export const MIND_WARD_PERIOD = 14;
export const MIND_WARD_TURNS = 3;

export function getBlastTiles(x: number, y: number, w: number, h: number): number[] {
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const tx = x + dx;
      const ty = y + dy;
      if (tx > 0 && ty > 0 && tx < w - 1 && ty < h - 1) out.push(ty * w + tx);
    }
  return out;
}

export function getSweepTiles(x: number, y: number, w: number, h: number): number[] {
  const out: number[] = [];
  for (let dy = -MIND_SWEEP_REACH; dy <= MIND_SWEEP_REACH; dy++)
    for (let dx = -MIND_SWEEP_REACH; dx <= MIND_SWEEP_REACH; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      const tx = x + dx;
      const ty = y + dy;
      if (d >= 2 && tx > 0 && ty > 0 && tx < w - 1 && ty < h - 1) out.push(ty * w + tx);
    }
  return out;
}

// The console: the pacifist's way, and a hard one.
/** Turns of work at the console to put the Mind under administrative hold. */
export const CONSOLE_WORK = 16;
/** Work is lost if this many turns pass without a hand on the console. */
export const CONSOLE_LAPSE = 6;
/** Work lost when one of the Mind's strikes lands on the one working. */
export const CONSOLE_SETBACK = 3;
/** The mind it takes: a tinker's Intelligence, or a telepath's ear. */
export const CONSOLE_INT = 20;

export function getConsoleRefusal(i: { nameKnown: boolean; int: number; telepath: boolean }): string | null {
  if (!i.nameKnown) return 'The console wants an administrator’s countersignature: the Null Name';
  if (i.int < CONSOLE_INT && !i.telepath) return `The console’s logic is past you: it needs INT ${CONSOLE_INT}, or a telepath’s ear for the Mind’s own thoughts`;
  return null;
}

// Stratum -1: the feud of the Spillway, always fought here, and what winning it buys.
export const SPILLWAY_FEUD = {
  id: 'sump_spillway',
  a: 'chrome_zealots' as const,
  b: 'robots' as const,
  minDepth: 1,
  heard: 'Hammer and lase-fire over the water: {A} are stripping {B} off the old sluice-works, and the machines do not agree to go.',
};

/** The Flood's Spillway: scavengers against the brine's own hunters. Forced the same way, and never in FEUDS. */
export const FLOOD_SPILLWAY_FEUD = {
  id: 'sump_spillway_flood',
  a: 'beasts' as const,
  b: 'insects' as const,
  minDepth: 1,
  heard: 'Snarling and the clack of shell over the water: {A} came down for the drowned, and {B} rode the brine in after them.',
};

export const SUMP_STRATA_LORE = {
  heat_vent: 'A heat vent grilled into the floor. It breathes scalding air on a slow count, onto itself and the four tiles round it.',
  rust_vent: 'A rust vent, crusted orange. On its count it breathes a mist that eats unkept steel.',
  manifold_governor:
    'The Manifold Governor: a squat chrome regulator of dials and bleed-valves that sets the heat of every vent below it. Smash it or let acid at it, and the vents go cold.',
  verdict_console:
    'The verdict console: a lectern of chrome and glass wired into the sanctum’s rim. It answers to the lease’s administrator, and to anyone who can sign as one.',
};

// ----------------------------------------------------------------------------
// Step 4: the verdict on the lease, given at the Verdict Console once the Mind is silent.
// ----------------------------------------------------------------------------
/** `usurp` is the Fugitive's alone, as Ratify is everyone else's (tobFugitive); `amend` is the quiet ending. */
export type SumpVerdict = 'ratify' | 'shatter' | 'usurp' | 'amend';
/**
 * Who holds the ledger of a ratified lease: the Chrome Templars by charter, or the towns through the Guild.
 * Under the Flood no one does (`basin`): the drowned ground itself is the lease's other half.
 */
export type SumpLedger = 'charter' | 'guild' | 'basin';
/** Every way Act III can end. The Flood's Shatter is not the Weir's: there is no sweet water to lose. */
export type VerdictOutcome = SumpLedger | 'shatter' | 'ebb' | 'voided' | 'usurped' | 'amended';

export function getVerdictOutcome(v: SumpVerdict, ledger: SumpLedger, flood: boolean, evicted = false): VerdictOutcome {
  if (v === 'amend') return 'amended';
  if (v === 'usurp') return 'usurped';
  if (v === 'shatter' && evicted) return 'voided';
  return v === 'ratify' ? ledger : flood ? 'ebb' : 'shatter';
}

/** Templar standing (effective, with relics and disguises) at or above this keeps the ledger under charter. */
export const CHARTER_STANDING = 0;

/** Standing moved by each verdict (the Fugitive's two are getFugitiveVerdictRep's). */
export const VERDICT_STANDING = {
  charter: { chrome_zealots: 100, merchants: -40 },
  guild: { merchants: 100, chrome_zealots: -100 },
  shatter: { chrome_zealots: -100, merchants: -50 },
  basin: { beasts: 150, insects: 150, zealots: -100, merchants: -50 },
  ebb: { chrome_zealots: -100, zealots: 60, merchants: 60, insects: -50 },
} as const;

/** XP for the verdict itself (the Act III quest's own reward comes on top). */
export const VERDICT_XP = 500;

export function getLedgerHolder(templarStanding: number): SumpLedger {
  return templarStanding >= CHARTER_STANDING ? 'charter' : 'guild';
}

export const VERDICT_TITLES: Record<SumpVerdict, string> = {
  ratify: 'THE LEASE RATIFIED',
  shatter: 'THE LEDGER SHATTERED',
  usurp: 'THE LEDGER USURPED',
  amend: 'THE LEDGER AMENDED',
};

export const VERDICT_PROMPT = {
  intro:
    'The console’s verdict panel is lit: two lines of the lease, the Fourth Sultan’s mark on one and a blank on the other where the Counter-Signatory signs. Under it, a second panel offers to burn the whole ledger to slag.',
  ratify: 'Sign the lease as its other party. Tob keeps its metered water for good, and someone keeps the meter.',
  shatter: 'Overload the console. Tob’s water goes back to being only rock and rain: no lease, no meter, no machinery owed anything.',
  ratifyNeedsName: 'Ratifying needs the Null Name: you sign as the Counter-Signatory, or not at all.',
};

/** The same two choices as the Flood's pilgrim reads them. */
export const FLOOD_VERDICT_PROMPT = {
  intro:
    'The console’s verdict panel is lit, though half of it is under brine: two lines of the lease, the Fourth Sultan’s mark on one and a blank on the other where the Counter-Signatory signs. Under it, a second panel offers to burn the whole ledger to slag.',
  ratify: 'Sign the lease as its other party, on the water as it now stands: an amphibious Tob that stops pretending it is a dry desert.',
  shatter: 'Overload the console. With nothing left to count it, the tide goes back to where the rock wants it.',
};

export const VERDICT_SUMMARY: Record<VerdictOutcome, string> = {
  charter:
    'You signed the lease in the Counter-Signatory’s name. The Chrome Templars hold the ledger under charter now, and every cistern in Tob reads their meter.',
  guild:
    'You signed the lease in the Counter-Signatory’s name and gave the ledger to the towns. The Water Guild keeps the meter; the Templars’ audit is void.',
  shatter:
    'You burned the ledger to slag at its own console. Tob owes its water to no one now, and the Sultans’ machinery under it has nothing left to collect.',
  basin:
    'You signed the lease in the Counter-Signatory’s name, on the drowned ground as it stands. The flood is the basin’s lawful level now, no one holds the meter, and what swims in it has a better claim to Tob than what digs wells.',
  ebb:
    'You burned the ledger to slag at its own console. With nothing left counting it, the tide lets go of ground you have not reached, and Tob owes its water to no one.',
  voided:
    'You burned the ledger to slag at its own console. There is no file for you to be missing from. Tob owes its water to no one, and you owe Tob nothing.',
  usurped:
    'You wrote your own name on the landlord’s line, and the ledger, which has never cared whose, accepted it. The machines have stopped looking for you. They are waiting for instructions.',
  amended: QUIET_ENDING_SUMMARY,
};

/** What a verdict's card says it does; the quiet ending has one thing more to say to a Fugitive. */
export function getVerdictConsequences(outcome: VerdictOutcome, fugitive = false): readonly string[] {
  return outcome === 'amended' && fugitive ? QUIET_ENDING_EVICTED : VERDICT_CONSEQUENCES[outcome];
}

/** What each verdict changes, in the words the Act III card shows. Only what the rules really do. */
export const VERDICT_CONSEQUENCES: Record<VerdictOutcome, readonly string[]> = {
  charter: [
    'The Weir holds for good: wild pools in places you have not yet walked keep running fresh.',
    'The Chrome Templars hold the ledger under charter (+100 standing); the Water Guild pays their meter (-40).',
    'The Sump’s machinery settles: its vents and sluices go still.',
  ],
  guild: [
    'The Weir holds for good: wild pools in places you have not yet walked keep running fresh.',
    'The towns hold the ledger through the Water Guild (+100 standing); the Templars’ audit is void (-100).',
    'The Sump’s machinery settles: its vents and sluices go still.',
  ],
  shatter: [
    'Wild pools in places you have not yet walked are only what the rock makes them: the Weir no longer sweetens them.',
    'No Chrome Pyramid wakes in any place you have not yet walked, and no Cherub will ever rise again.',
    'The Chrome Templars lose their charter and hold it against you (-100); the Water Guild’s meters run dry (-50).',
    'The audit at the Deep Sump packs up and goes, and the Sump’s machinery goes still.',
  ],
  basin: [
    'The flood holds for good: places you have not yet walked keep their brine basins and their crowds of wildlife.',
    'Salt Beasts and Carapace Insects take you for one of the tide’s own (+150 standing each).',
    'The Kiln Zealots (-100) and the Water Guild (-50) do not. The towns stop turning away your work and repairs.',
    'The Sump’s machinery settles: its vents and sluices go still.',
  ],
  ebb: [
    'The tide goes out: places you have not yet walked are no longer flooded, and no wilder than they were.',
    'You still drink brackish water as cleanly as fresh. That was never the ledger’s to take back.',
    'No Chrome Pyramid wakes in any place you have not yet walked, no Cherub will ever rise again, and the Sump goes still.',
    'Kiln Zealots and Water Guild +60 each, and the towns stop turning you away; Chrome Templars -100, Carapace Insects -50.',
  ],
  voided: [
    'The eviction is void: no Purge Patrol is sent again, and Eater machines hold no more against you than anyone. Masks fool them.',
    'No Chrome Pyramid wakes in any place you have not yet walked, no Cherub will ever rise again, and the Sump goes still.',
    'The Water Guild warms a little (+25), and the towns stop turning you away; the Chrome Templars do not forgive it (-100).',
  ],
  usurped: [
    'Eater machines are yours (+250, for good): they fight your enemies, and any that can walk will follow at a word.',
    'The shard becomes the Signatory Seal (+2 AV, +2 Ego): brackish water runs fresh as you draw or drink it.',
    'Kiln Zealots +50, in cold reverence. The Water Guild warms (+50) and the towns serve you. Chrome Templars -200.',
    'Surface you have not yet walked runs clear, with machine sentries on it. The Sump goes still.',
  ],
  amended: QUIET_ENDING_CONSEQUENCES,
};
