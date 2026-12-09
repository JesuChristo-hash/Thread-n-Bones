export interface MegaNonEuclideanMechanism {
  id: string;
  kind:
    | 'PORTAL_SWAP'
    | 'VERTICAL_WARP'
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
 * and bulkhead routing invariant across Sectors 00-05.
 */
export const MEGASTRUCTURE_NON_EUCLIDEAN_TRACKER: readonly MegaNonEuclideanEntry[] = [
  {
    depth: 0,
    id: 'megastructure-00',
    title: 'SECTOR 00 // FOUNDATION SUMP',
    style: 'SUMP',
    stalkerProfile: 'PASSIVE',
    layers: ['00-A', '00-B'],
    bulkheadA: {
      id: 'bh-00a',
      wallTile: [7, 5],
      standTile: [7, 6],
      destination: 'Surface Table / Advance to Next Act',
    },
    bulkheadB: {
      id: 'bh-00b',
      layerId: '00-B',
      wallTile: [14, 1],
      standTile: [14, 2],
      destination: 'Sector 01 (Descent)',
    },
    mechanisms: [
      {
        id: 'booth-00-in-out',
        kind: 'PORTAL_SWAP',
        layers: ['00-A', '00-B'],
        summary: 'Bigger-on-the-inside Observation Booth 00-B swaps into 5-step subterranean vault.',
        verifyNote: 'Walk 360 around exterior booth on 00-A, enter West door facing East; exit back to 00-A facing West.',
      },
      {
        id: 'tower-00-vertical-warp',
        kind: 'VERTICAL_WARP',
        layers: ['00-A'],
        summary: 'NW Watchtower stairs (+1.20m) warp seamlessly up onto +3.60m High Overlook Catwalk (offsetZ +2.4).',
        verifyNote: 'Climb tower (x=3..4, y=9..5) to land on +3.60m North skywalk; return West through overlook doorway or drop safely.',
      },
      {
        id: 'shift-00a',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['00-A'],
        summary: 'Out-of-FOV piers and FLOOR_DROP basin shift when dot < -0.18.',
        verifyNote: 'Walk past East pier & turn back later to confirm basin depth & piers shift without popping.',
      },
    ],
  },
  {
    depth: 1,
    id: 'megastructure-01',
    title: 'SECTOR 01 // LOAD-BEARING TRENCH',
    style: 'TRENCH',
    stalkerProfile: 'PASSIVE',
    layers: ['01-A', '01-B'],
    bulkheadA: {
      id: 'bh-01a',
      wallTile: [15, 4],
      standTile: [15, 5],
      destination: 'Sector 00 East Terrace (Ascent)',
    },
    bulkheadB: {
      id: 'bh-01b',
      layerId: '01-B',
      wallTile: [5, 9],
      standTile: [6, 9],
      destination: 'Sector 02 (Descent)',
    },
    mechanisms: [
      {
        id: 'skybridge-bunker-warp',
        kind: 'PORTAL_SWAP',
        layers: ['01-A', '01-B'],
        summary: 'Inter-building warp (+1.35m deck): East canyon bunker doorway warps westward across the trench out onto West Viaduct & Bulkhead 01-B.',
        verifyNote: 'Walk East into X=26 (y=19..20) at +1.35m; verify seamless arrival onto West Viaduct X=6 (y=19..20) at +1.35m leading North to bh01B (6, 9), and smooth return West->East.',
      },
      {
        id: 'loop-01-ccw',
        kind: 'DIRECTIONAL_LOOP',
        layers: ['01-A', '01-B'],
        summary: 'Circling Pier 01-C counter-clockwise unlocks East Viaduct stairs & splits West trench (-0.38m/-0.76m walkable steps).',
        verifyNote: 'CW loop maintains 01-A seal; CCW loop swaps when (21.5,5.5) and West trench are outside FOV, allowing ascent via East Viaduct -> East Bunker warp -> West Viaduct -> bh01B.',
      },
      {
        id: 'shift-01a-01b',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['01-A', '01-B'],
        summary: 'Retaining blocks and south FLOOR_DROP recess mutate behind FOV cone.',
        verifyNote: 'Verify no player/Surveyor trap on shift zones.',
      },
    ],
  },
  {
    depth: 2,
    id: 'megastructure-02',
    title: 'SECTOR 02 // CALIBRATION GALLERY',
    style: 'GALLERY',
    stalkerProfile: 'PASSIVE',
    layers: ['02-A', '02-B'],
    bulkheadA: {
      id: 'bh-02a',
      wallTile: [16, 6],
      standTile: [16, 7],
      destination: 'Sector 01 West Viaduct (Ascent)',
    },
    bulkheadB: {
      id: 'bh-02b',
      layerId: '02-B',
      wallTile: [16, 17],
      standTile: [16, 18],
      destination: 'Sector 03 (Descent)',
    },
    mechanisms: [
      {
        id: 'scale-compression-corridors',
        kind: 'SCALE_COMPRESSION',
        layers: ['02-A', '02-B'],
        summary: 'Identical East/West compression corridors swap between 1:1 slim plinth and 2:1 colossal monolith core with zero wall/HUD tell.',
        verifyNote: 'Verify corridor wall UVs, height (wallH=9.6), ceiling soffit (1.60), and ELEV HUD remain invariant during swap.',
      },
      {
        id: 'shift-02b',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['02-B'],
        summary: 'Peripheral alcove buttresses shift outside FOV on Macro scale.',
        verifyNote: 'Confirm Bulkhead 02-A (16,7) and Bulkhead 02-B (16,18) stay unblocked.',
      },
    ],
  },
  {
    depth: 3,
    id: 'megastructure-03',
    title: 'SECTOR 03 // RECURSION CONDUIT',
    style: 'LABYRINTH',
    stalkerProfile: 'PASSIVE',
    layers: ['03-A', '03-B'],
    bulkheadA: {
      id: 'bh-03a',
      wallTile: [16, 27],
      standTile: [16, 26],
      destination: 'Sector 02 North Gallery (Ascent)',
    },
    bulkheadB: {
      id: 'bh-03b',
      layerId: '03-B',
      wallTile: [16, 12],
      standTile: [16, 13],
      destination: 'Sector 04 (Descent)',
    },
    mechanisms: [
      {
        id: 'loop-forward-stretch',
        kind: 'PORTAL_SWAP',
        layers: ['03-A'],
        summary: 'Antichamber-style infinite corridor warp silently resets Westbound progress on North straightaway.',
        verifyNote: 'Walk CCW along North corridor past X=12 (y=5..7); verify seamless offsetX +10.0 loop with identical visual frame.',
      },
      {
        id: 'turnback-recursion-03',
        kind: 'TURN_BACK_RECURSION',
        layers: ['03-A', '03-B'],
        summary: 'Reversing travel direction 3+ times around the central lightwell manifests the central skybridge to Bulkhead 03-B.',
        verifyNote: 'Reverse direction 3 times along perimeter corridor; verify 03-B bridge unlocks and (16,13) becomes reachable.',
      },
      {
        id: 'shift-03a',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['03-A', '03-B'],
        summary: 'Outer corridor baffles shift behind player FOV.',
        verifyNote: 'Confirm perimeter loop remains 2+ tiles wide.',
      },
    ],
  },
  {
    depth: 4,
    id: 'megastructure-04',
    title: 'SECTOR 04 // HELIX SHAFT',
    style: 'HELIX',
    stalkerProfile: 'CAT_AND_MOUSE',
    layers: ['04-A', '04-B'],
    bulkheadA: {
      id: 'bh-04a',
      wallTile: [16, 29],
      standTile: [16, 28],
      destination: 'Sector 03 South Lobby (Ascent)',
    },
    bulkheadB: {
      id: 'bh-04b',
      layerId: '04-B',
      wallTile: [16, 15],
      standTile: [16, 16],
      destination: 'Sector 05 (Descent)',
    },
    mechanisms: [
      {
        id: 'penrose-spiral-staircase',
        kind: 'INFINITE_STAIRCASE',
        layers: ['04-A'],
        summary: 'Continuous perimeter spiral climbs 0.0 -> +2.80m and seamlessly wraps via SW vestibule (X=9 -> X=12, offsetZ -2.8).',
        verifyNote: 'Climb full loop; confirm crossing X=9 inside SW vestibule smoothly drops elevation -2.8m onto South Lobby (offsetX +3.0) with zero seam.',
      },
      {
        id: 'helix-tower-hop',
        kind: 'VERTICAL_WARP',
        layers: ['04-A'],
        summary: 'East Tower doorway (+1.40m) warps across abyss straight out of West Tower high deck (+2.80m).',
        verifyNote: 'Cross East doorway X=29 (y=15..16) <-> West doorway X=3 (offsetX -26/+26, offsetZ +1.4/-1.4).',
      },
      {
        id: 'helix-apex-stair-swap',
        kind: 'VERTICAL_WARP',
        layers: ['04-A', '04-B'],
        summary: 'North Tower ascending flight (Y=2 -> Y=19, offsetY +17) swaps onto the +3.60m Apex Crown Sky-Deck overlooking the cat-and-mouse shaft.',
        verifyNote: 'Ascend North tower (x=15..16, y=3..2) to reach 04-B Apex Crown and Bulkhead 04-B; return smoothly South across Y=19.',
      },
    ],
  },
  {
    depth: 5,
    id: 'megastructure-05',
    title: 'SECTOR 05 // COUNTERWEIGHT ABYSS',
    style: 'ABYSS',
    stalkerProfile: 'CAT_AND_MOUSE',
    layers: ['05-A'],
    bulkheadA: {
      id: 'bh-05a',
      wallTile: [16, 12],
      standTile: [16, 13],
      destination: 'Surface Table / Advance to Next Act',
    },
    bulkheadB: {
      id: 'bh-05b',
      layerId: '05-A',
      wallTile: [16, 1],
      standTile: [16, 2],
      destination: 'Sector 06 (Descent)',
    },
    mechanisms: [
      {
        id: 'abyss-west-north-fold',
        kind: 'VERTICAL_WARP',
        layers: ['05-A'],
        summary: 'Enclosed West radial doorway (0.0m, X=3) folds 180deg upward onto +1.40m North Observation Gantry (X=14) to reach hidden Bulkhead 05-B.',
        verifyNote: 'Cross West catwalk X=3 (y=15..16) <-> North Gantry X=14 (y=2..3) with rigid 180deg orientation flip.',
      },
      {
        id: 'shift-05a',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['05-A'],
        summary: 'Perimeter monolith piers & south approach slab depression shift behind player FOV during Surveyor chase.',
        verifyNote: 'Keep 1-tile ring catwalk corners unobstructed.',
      },
    ],
  },
  {
    depth: 6,
    id: 'megastructure-06',
    title: 'SECTOR 06 // COOLANT RESERVOIR',
    style: 'TRENCH',
    stalkerProfile: 'CAT_AND_MOUSE',
    layers: ['06-A'],
    bulkheadA: {
      id: 'bh-06a',
      wallTile: [16, 30],
      standTile: [16, 29],
      destination: 'Sector 05 (Ascent)',
    },
    bulkheadB: {
      id: 'bh-06b',
      layerId: '06-A',
      wallTile: [16, 1],
      standTile: [16, 2],
      destination: 'Sector 07 (Descent)',
    },
    mechanisms: [
      {
        id: 'shift-06a',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['06-A'],
        summary: 'Basin baffle piers shift behind player FOV while routing between West & East pump relays.',
        verifyNote: 'Trip relay-06-1 and relay-06-2, then climb North +1.40m gantry to bh-06b.',
      },
    ],
  },
  {
    depth: 7,
    id: 'megastructure-07',
    title: 'SECTOR 07 // KUIPER RELAY ARRAY',
    style: 'GALLERY',
    stalkerProfile: 'CAT_AND_MOUSE',
    layers: ['07-A', '07-B'],
    bulkheadA: {
      id: 'bh-07a',
      wallTile: [16, 30],
      standTile: [16, 29],
      destination: 'Sector 06 (Ascent)',
    },
    bulkheadB: {
      id: 'bh-07b',
      layerId: '07-B',
      wallTile: [16, 1],
      standTile: [16, 2],
      destination: 'Sector 08 (Descent)',
    },
    mechanisms: [
      {
        id: 'turnback-07-dish',
        kind: 'TURN_BACK_RECURSION',
        layers: ['07-A', '07-B'],
        summary: 'Reversing orbit twice around the recessed Kuiper dish manifests the North chasm bridge to Bulkhead 07-B.',
        verifyNote: 'Sync 3 monolith relays and reverse direction twice around central dish.',
      },
    ],
  },
  {
    depth: 8,
    id: 'megastructure-08',
    title: 'SECTOR 08 // BRONZE OSSUARY',
    style: 'HELIX',
    stalkerProfile: 'CAT_AND_MOUSE',
    layers: ['08-A', '08-B'],
    bulkheadA: {
      id: 'bh-08a',
      wallTile: [16, 30],
      standTile: [16, 29],
      destination: 'Sector 07 (Ascent)',
    },
    bulkheadB: {
      id: 'bh-08b',
      layerId: '08-B',
      wallTile: [16, 1],
      standTile: [16, 2],
      destination: 'Sector 09 Core (Descent)',
    },
    mechanisms: [
      {
        id: 'ossuary-gate-08',
        kind: 'BLIND_SPOT_SHIFT',
        layers: ['08-A', '08-B'],
        summary: 'Bronze Crucifix central archive unseals North sanctuary gate leading to GV-gated Bulkhead 08-B.',
        verifyNote: 'Read term-08a at central plinth to open 08-B North gate.',
      },
    ],
  },
  {
    depth: 9,
    id: 'megastructure-09',
    title: 'SECTOR 09 // GREAT VENUTIAN CORE',
    style: 'ABYSS',
    stalkerProfile: 'PASSIVE',
    layers: ['09-A'],
    bulkheadA: {
      id: 'bh-09a',
      wallTile: [16, 30],
      standTile: [16, 29],
      destination: 'Sector 08 (Ascent)',
    },
    bulkheadB: {
      id: 'bh-09b',
      layerId: '09-A',
      wallTile: [16, 1],
      standTile: [16, 2],
      destination: 'Surface Extraction / Next Act',
    },
    mechanisms: [
      {
        id: 'core-triad-09',
        kind: 'PORTAL_SWAP',
        layers: ['09-A'],
        summary: 'Central Core dais hosts the three Great Venutian ending altars: SEVERED, GODHOOD, and DUSTY_CORNER.',
        verifyNote: 'Interact with West/North/East altars to commit ending state and verify persistence.',
      },
    ],
  },
] as const;
