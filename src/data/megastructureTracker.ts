export interface MegaNonEuclideanMechanism {
  id: string;
  kind:
    | 'PORTAL_SWAP'
    | 'VERTICAL_WARP' | 'WEAPON_CACHE' | 'GV_UPLOAD'
    | 'DIRECTIONAL_LOOP'
    | 'INFINITE_STAIRCASE'
    | 'TURN_BACK_RECURSION'
    | 'SCALE_COMPRESSION'
    | 'BLIND_SPOT_SHIFT';
  layers: string[];
  summary: string;
  verifyNote: string;
}

export interface MegaNonEuclideanEntry {
  depth: number;
  id: string;
  title: string;
  style: string;
  stalkerProfile: 'PASSIVE' | 'CAT_AND_MOUSE';
  layers: string[];
  bulkheadA: {
    id: string;
    wallTile: [number, number];
    standTile: [number, number];
    destination: string;
  };
  bulkheadB: {
    id: string;
    layerId: string;
    wallTile: [number, number];
    standTile: [number, number];
    destination: string;
  };
  mechanisms: MegaNonEuclideanMechanism[];
}

/**
 * Dev-exclusive audit checklist tracking every non-Euclidean puzzle, spatial warp,
 * and bulkhead routing invariant across Sectors 00-09.
 */
export const MEGASTRUCTURE_NON_EUCLIDEAN_TRACKER: readonly MegaNonEuclideanEntry[] = [
  {
    depth: 0,
    id: 'megastructure-00',
    title: 'SECTOR 00 // ERROR 803: UNDEFINED STATE',
    style: 'ABYSS',
    stalkerProfile: 'PASSIVE',
    layers: ['00-BLANK', '00-A', '00-UNLOCKED', '00-B'],
    bulkheadA: {
      id: 'none',
      wallTile: [16, 3],
      standTile: [16, 4],
      destination: 'Locked (Error 803 ? SysAdmin Spoof Required)',
    },
    bulkheadB: {
      id: 'bh-00b',
      layerId: '00-B',
      wallTile: [16, 26],
      standTile: [16, 25],
      destination: 'Sector 01 (Descent)',
    },
    mechanisms: [
      {
        id: 'error-803-boot',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['00-BLANK', '00-A'],
        summary: 'Corrupted Error 803 cutscene boots in blank void, then materializes abyss bridge, main platform, and terminal stairs.',
        verifyNote: 'Enter Sector 00, watch glitch clear onto blank slab + GV line, then confirm bridge/platform/stairs resolve ahead.',
      },
      {
        id: 'sysadmin-building-reveal',
        kind: 'PORTAL_SWAP',
        layers: ['00-A', '00-UNLOCKED', '00-B'],
        summary: 'Spoofing SysAdmin at North terminal spawns freestanding 5x4 building behind player leading into non-Euclidean descending stairwell (00-B).',
        verifyNote: 'Complete SysAdmin spoof, turn 180 deg to see new concrete building, walk 360 around exterior, then enter North door to descend to bh-00b.',
      },
    ],
  },
  {
    depth: 1,
    id: 'megastructure-01',
    title: 'SECTOR 01 // SPATIAL LOOP',
    style: 'TRENCH',
    stalkerProfile: 'PASSIVE',
    layers: ['01-ENTRY', '01-L0', '01-L1', '01-L2', '01-L3', '01-OPEN'],
    bulkheadA: {
      id: 'none',
      wallTile: [16, 29],
      standTile: [16, 28],
      destination: 'Sealed Arrival Corridor (converts to South loop upon entering hub)',
    },
    bulkheadB: {
      id: 'bh-01b',
      layerId: '01-OPEN',
      wallTile: [16, 4],
      standTile: [16, 5],
      destination: 'Sector 02 (Descent)',
    },
    mechanisms: [
      {
        id: 'four-corridor-loop',
        kind: 'PORTAL_SWAP',
        layers: ['01-ENTRY', '01-L0', '01-L1', '01-L2', '01-L3'],
        summary: 'Entering the central hub arms the South arrival hall as a 4th looping corridor; 3 loops through any 1-tile corridor materialize the central Access Terminal.',
        verifyNote: 'Leave South hall into hub, turn around to verify South hall loops into North approach; complete 3 corridor loops and confirm terminal appears ahead at (16,16).',
      },
      {
        id: 'routing-lock-break',
        kind: 'PORTAL_SWAP',
        layers: ['01-L3', '01-OPEN'],
        summary: 'Completing the central Access Terminal override terminates the North corridor loopback and exposes Descent Bulkhead 01-B at (16,4).',
        verifyNote: 'Complete routing override at (16,16), look North down 1-tile corridor to confirm Bulkhead 01-B is visible and interactive at (16,5).',
      },
    ],
  },
  {
    depth: 2,
    id: 'megastructure-02',
    title: 'SECTOR 02 // UPLINK RELAY DECK',
    style: 'GALLERY',
    stalkerProfile: 'PASSIVE',
    layers: ['02-INIT', '02-ARMED', '02-ALARM', '02-COMBAT-OPEN', '02-COMBAT-LOCKED', '02-STANDBY', '02-RETURN', '02-ELEVATOR'],
    bulkheadA: {
      id: 'none',
      wallTile: [15, 27],
      standTile: [15, 26],
      destination: 'Sealed Arrival Wall',
    },
    bulkheadB: {
      id: 'bh-02b',
      layerId: '02-ELEVATOR',
      wallTile: [15, 19],
      standTile: [15, 18],
      destination: 'Sector 03 (Descent)',
    },
    mechanisms: [
      {
        id: 'office-uplink-armory',
        kind: 'GV_UPLOAD',
        layers: ['02-INIT', '02-ARMED'],
        summary: 'Walk around central Computer Core through Z-bend hallway to Uplink Office; console mounts GV, dispenses Arc-Lance & Shield, and Med-Station waits on East wall.',
        verifyNote: 'Verify Arc-Lance equips and Shield/Vital HUD activate immediately; leaving office triggers Screen Shake + Red Security Threat alarm.',
      },
      {
        id: 'lockdown-cover-swap-and-elevator',
        kind: 'PORTAL_SWAP',
        layers: ['02-ALARM', '02-COMBAT-OPEN', '02-COMBAT-LOCKED', '02-STANDBY', '02-RETURN', '02-ELEVATOR'],
        summary: 'Blind hallway leg warps Main Chamber into cover-bank arena, seals hallway during rolling 2-5 enemy Core override, purges enemies with Green Standby shake, then swaps Core for Bulkhead Elevator 02-B after returning from the office.',
        verifyNote: 'Verify 2..5 enemy cap, persistent Core minigame progress across ESC/hit ejects, enemy purge & hall unlock on clear, and Core->Elevator swap on return walk.',
      },
    ],
  },
  {
    depth: 3,
    id: 'megastructure-03',
    title: 'SECTOR 03 // RECURSION CONDUIT',
    style: 'LABYRINTH',
    stalkerProfile: 'PASSIVE',
    layers: ['03-LIVE', '03-DEAD', '03-BRIDGE'],
    bulkheadA: {
      id: 'none',
      wallTile: [16, 27],
      standTile: [16, 25],
      destination: 'Sealed Arrival Rim',
    },
    bulkheadB: {
      id: 'bh-03b',
      layerId: '03-BRIDGE',
      wallTile: [15, 15],
      standTile: [15, 16],
      destination: 'Sector 04 (Descent)',
    },
    mechanisms: [
      {
        id: 'infinite-spiral-void-and-freefall',
        kind: 'PORTAL_SWAP',
        layers: ['03-LIVE', '03-DEAD', '03-BRIDGE'],
        summary: 'Circular staircase around a central -14m void loops infinitely up (right/CCW) and down (left/CW) via integer 1.0m elevation wraps; jumping into the void loops vertical freefall before snapping back to the ring.',
        verifyNote: 'Verify spawn faces empty void (right=up, left=down), zero enemies, and 3-pass vertical freefall loop on void drop.',
      },
      {
        id: 'dying-terminal-and-reverse-climb-bridge',
        kind: 'TURN_BACK_RECURSION',
        layers: ['03-LIVE', '03-DEAD', '03-BRIDGE'],
        summary: 'Walking down passes terminal 03-W flashing FOREIGN UPLINK DETECTED // DESCENT LOCKED before GV kills the monitor; descending loops past the same dead screen, while climbing UP 1.25+ revolutions extends the center bridge to Bulkhead 03-B.',
        verifyNote: 'Verify terminal flash -> GV kill ("Leftover alarm. Keep moving.") -> dead loop confirmation -> upward climb bridge unlock.',
      },
    ],
  },
  {
    depth: 4,
    id: 'megastructure-04',
    title: 'SECTOR 04 // CORE ACCESS CONDUIT',
    style: 'HELIX',
    stalkerProfile: 'PASSIVE',
    layers: ['04-R0', '04-R0-FREE', '04-R1', '04-R1-FREE', '04-R2', '04-R2-FREE', '04-OPEN', '04-ABYSS'],
    bulkheadA: {
      id: 'none',
      wallTile: [15, 30],
      standTile: [15, 28],
      destination: 'Sealed Entry Stub',
    },
    bulkheadB: {
      id: 'bh-04b',
      layerId: '04-OPEN',
      wallTile: [15, 11],
      standTile: [15, 12],
      destination: 'Sector 05 (Descent)',
    },
    mechanisms: [
      {
        id: 'core-access-three-relays',
        kind: 'DIRECTIONAL_LOOP',
        layers: ['04-R0', '04-R0-FREE', '04-R1', '04-R1-FREE', '04-R2', '04-R2-FREE', '04-OPEN', '04-ABYSS'],
        summary: 'Square perimeter corridor with infinite North loop and 3 outer alcove relays; Relay 1 wakes dual-flank antibodies, progressive relays degrade lighting into emergency red, and Relay 3 opens the center span to Bulkhead 04-B.',
        verifyNote: 'Enter corridor for Yellow alert + GV comm; trip Relay 1 for Red alert + dual-flank ambush; trip Relay 3 to open center span.',
      },
    ],
  },
  {
    depth: 5,
    id: 'megastructure-05',
    title: 'SECTOR 05 // QUARANTINE WARD',
    style: 'FIREWALL',
    stalkerProfile: 'PASSIVE',
    layers: ['05-WARD'],
    bulkheadA: {
      id: 'none',
      wallTile: [16, 29],
      standTile: [16, 27],
      destination: 'Sealed Quarantine Airlock (No Ascent)',
    },
    bulkheadB: {
      id: 'bh-05-hatch',
      layerId: '05-WARD',
      wallTile: [16, 16],
      standTile: [16, 18],
      destination: 'Sector 06 (Central Floor Drop Hatch)',
    },
    mechanisms: [
      {
        id: 'supra-firewall-siege-05',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['05-WARD'],
        summary: 'Stepping onto the ward floor seals the airlock and raises the 3-stage Port 443 Supra Firewall core (24 HP) with radial shockwave knockback and shielded containment-bay antibody waves at 66% and 33% HP.',
        verifyNote: 'Clear both shielded add phases, destroy Firewall Core, and drop through the central floor hatch at (16,16) into Sector 06.',
      },
    ],
  },
  {
    depth: 6,
    id: 'megastructure-06',
    title: 'SECTOR 06 // COLD-STORAGE DATA TRENCH',
    style: 'TRENCH',
    stalkerProfile: 'CAT_AND_MOUSE',
    layers: ['06-DARK', '06-AMBER'],
    bulkheadA: {
      id: 'none',
      wallTile: [2, 27],
      standTile: [2, 28],
      destination: 'Drop-Shaft Landing (No Ascent)',
    },
    bulkheadB: {
      id: 'bh-06b',
      layerId: '06-AMBER',
      wallTile: [2, 30],
      standTile: [2, 29],
      destination: 'Sector 07 (Descent)',
    },
    mechanisms: [
      {
        id: 'cold-storage-surveyor-and-breach-trace',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['06-DARK', '06-AMBER'],
        summary: 'GV comms drop silent while the Surveyor patrols the dark rack maze; reading all 4 distress nodes (d1-d4) decodes s06BreachLogDecoded (gating S08 proof & S09 endings), and tripping term-06-breaker floods the trench into 06-AMBER to unlock Bulkhead 06-B.',
        verifyNote: 'Confirm GV silence, read all 4 distress nodes to reconstruct breach trace, trip breaker to flood amber + wake Surveyor, then reach bh-06b at (2,29).',
      },
    ],
  },
  {
    depth: 7,
    id: 'megastructure-07',
    title: 'SECTOR 07 // ABYSS GANTRY',
    style: 'ABYSS',
    stalkerProfile: 'PASSIVE',
    layers: ['07-A'],
    bulkheadA: {
      id: 'none',
      wallTile: [1, 39],
      standTile: [1, 38],
      destination: 'Sealed Gantry Entry (No Ascent)',
    },
    bulkheadB: {
      id: 'bh-07b',
      layerId: '07-A',
      wallTile: [37, 7],
      standTile: [37, 7],
      destination: 'Sector 08 (Descent)',
    },
    mechanisms: [
      {
        id: 'abyss-gantry-bridge-reconstruction',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['07-A'],
        summary: '44x44 corrupted abyss islands bridged via live floorHGrid elevation extensions at term-07-lock1/2/3; each extended span cleans island textures via s07CleanMask and clears the way to Bulkhead 07-B.',
        verifyNote: 'Trigger bridge-07-1, bridge-07-2, and bridge-07-3, clear Platform 03 hostiles for bridge-07-final, verify clean texture swap and reach bh-07b at (37,7).',
      },
    ],
  },
  {
    depth: 8,
    id: 'megastructure-08',
    title: 'SECTOR 08 // LOOPBACK CHAMBER',
    style: 'GALLERY',
    stalkerProfile: 'PASSIVE',
    layers: ['08-A', '08-B'],
    bulkheadA: {
      id: 'none',
      wallTile: [22, 27],
      standTile: [22, 26],
      destination: 'Sealed Arrival Wall (No Ascent)',
    },
    bulkheadB: {
      id: 'bh-08b',
      layerId: '08-B',
      wallTile: [22, 1],
      standTile: [22, 2],
      destination: 'Sector 09 Core (Descent)',
    },
    mechanisms: [
      {
        id: 'loopback-honeypot-08',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['08-A', '08-B'],
        summary: '44x44 nested vault: sterile 11x11 cube shears away after 1970-01-01 / 127.0.0.1 reveal; North causeway loops back to center dais until all 3 wing Sandbox Anchors (W/E/S) survive 9s overloads and mid-fight Surveyor drop.',
        verifyNote: 'Use term-08-core, hold each of the 3 wing anchors (W/E/S) through overload, survive Surveyor drop at 2/3, then cross North causeway to Bulkhead 08-B.',
      },
    ],
  },
  {
    depth: 9,
    id: 'megastructure-09',
    title: 'SECTOR 09 // INJECTION CORE',
    style: 'ABYSS',
    stalkerProfile: 'PASSIVE',
    layers: ['09-A'],
    bulkheadA: {
      id: 'none',
      wallTile: [22, 41],
      standTile: [22, 39],
      destination: 'Sealed Arrival Threshold (No Ascent)',
    },
    bulkheadB: {
      id: 'bh-09b',
      layerId: '09-A',
      wallTile: [22, 1],
      standTile: [22, 2],
      destination: 'Surface Extraction / Finale Epilogue',
    },
    mechanisms: [
      {
        id: 'core-triad-09',
        kind: 'PORTAL_SWAP',
        layers: ['09-A'],
        summary: 'Silent 44x44 optical cathedral splitting cleanly into Compliance (Center Root Key console), Severance (4 shootable optical relays or West Killswitch), and The Third Path (East Substrate Loom meta-layer override).',
        verifyNote: 'Choose Compliance at term-09-core, Severance via 4 relays or term-09-sever, or The Third Path at term-09-third, then extract via Bulkhead 09-B.',
      },
    ],
  },
] as const;
