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

// ----------------------------------------------------------------------------
// Quest
// ----------------------------------------------------------------------------
export const ACT3_QUEST_ID = 'main-aquifers-reply';
export const ACT3_QUEST_TITLE = 'The Aquifer’s Reply';
export const ACT3_STEP = { REACH: 0, SEALS: 1, DESCEND: 2, DONE: 3 } as const;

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

export function describeAct3Step(step: number, s: SumpSeals): string {
  switch (step) {
    case ACT3_STEP.REACH:
      return 'Go to the Deep Sump, charted on your map, and see who holds it.';
    case ACT3_STEP.SEALS: {
      const left: string[] = [];
      if (!s.plugOpen) left.push('clear the Bio-Plug from the throat (cut it out, or burn it)');
      if (!s.drained)
        left.push(
          s.nameKnown
            ? 'speak the Counter-Signatory’s name at the lease-stone'
            : `learn who the Fourth Sultan leased the basin from (${s.fragments}/${FRAGMENTS_NEEDED} lease fragments from the Sultans’ later deeds: water-sibs and codices hold them; or the Lead Auditor’s Lease Folio)`
        );
      if (!s.gateOpen) left.push('open the Pressure Gate (the audit engineer’s key-rod, or a tinker’s hand; or dig round it)');
      return left.length > 0 ? `Open the collar: ${left.join('; ')}.` : 'The collar is open.';
    }
    case ACT3_STEP.DESCEND:
      return 'The shaft below the Pressure Gate is open and drained. What waits under it is not yet reachable.';
    default:
      return 'The aquifer has had its answer.';
  }
}

export const ACT3_STEP_DONE = [
  'You found the Deep Sump and the audit holding it.',
  'You opened the collar’s three seals.',
  'You went down into the Sump.',
];

export interface SumpSeals {
  plugOpen: boolean;
  nameKnown: boolean;
  drained: boolean;
  gateOpen: boolean;
  /** Lease fragments known (0 to 3). */
  fragments: number;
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
