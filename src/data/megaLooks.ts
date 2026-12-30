/**
 * MEGASTRUCTURE LOOKS: how the campaign sectors 00 to 05 and 09 are lit, finished and furnished.
 *
 * `dungeonLayouts.ts` says where one can walk; this file dresses it, in place, once a sector is built. It may
 * set lights, looks, decor and masonry the pilgrim cannot reach (towers in a void, ribs overhead, niches). It
 * must never block a tile that was open to walk on, nor touch a portal, terminal, bulkhead or spawn:
 * `scripts/check-mega-looks.ts` guards that. Where a layer loops onto itself, whatever is placed by coordinate
 * must repeat with the loop, or the seam shows (17 tiles in Sector 01, 10 in Sector 04's north conduit).
 */
import type {
  DungeonLayout,
  DungeonSceneryProp,
  MegaDecorKind,
  MegaLampMode,
  MegaLayerVariant,
  MegaLight,
  MegaLook,
  MegaPanel,
  MegaTrim,
} from './dungeonLayouts';

type Rgb = [number, number, number];

const ICE: Rgb = [0.62, 0.9, 1];
const CYAN: Rgb = [0.3, 0.82, 1];
const WHITE: Rgb = [0.86, 0.95, 1];
const SODIUM: Rgb = [1, 0.7, 0.36];
const AMBER: Rgb = [1, 0.58, 0.2];
const GOLD: Rgb = [1, 0.8, 0.46];
const RED: Rgb = [1, 0.17, 0.13];
const GREEN: Rgb = [0.22, 1, 0.55];
const VIOLET: Rgb = [0.46, 0.4, 1];

const lamp = (x: number, y: number, c: Rgb, radius: number, intensity: number, mode?: MegaLampMode): MegaLight => ({
  x,
  y,
  r: c[0],
  g: c[1],
  b: c[2],
  radius,
  intensity,
  mode,
});
const full = (c: Rgb): Rgb => [c[0] * 255, c[1] * 255, c[2] * 255];

type DecorOpts = Pick<DungeonSceneryProp, 'z' | 'scale' | 'tint'>;
const deco = (kind: MegaDecorKind, spots: Array<[number, number]>, opts: DecorOpts = {}): DungeonSceneryProp[] =>
  spots.map(([x, y]) => ({ x, y, kind, ...opts }));

/** Raises masonry out of a void. Leaves every tile alone that is not empty air. */
function raise(ly: MegaLayerVariant, x0: number, y0: number, w: number, h: number, height: number, code = 1): void {
  const { grid, floorH, wallH } = ly;
  if (!floorH || !wallH) return;
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (grid[y]?.[x] !== 0 || floorH[y][x] > -5.5) continue;
      grid[y][x] = code;
      wallH[y][x] = height;
    }
  }
}

/** A beam overhead, wherever there is still open sky. */
function span(ly: MegaLayerVariant, x0: number, y0: number, w: number, h: number, bottom: number, top: number): void {
  const { grid, ceilH, ceilTopH } = ly;
  if (!ceilH || !ceilTopH) return;
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (grid[y]?.[x] !== 0 || ceilH[y][x] < 50) continue;
      ceilH[y][x] = bottom;
      ceilTopH[y][x] = top;
    }
  }
}

/** Lowers the ceiling of an enclosed room along a strip, for ribs between coffers. */
function rib(ly: MegaLayerVariant, x0: number, y0: number, w: number, h: number, from: number, to: number): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) if (ly.ceilH?.[y]?.[x] === from && ly.grid[y][x] === 0) ly.ceilH[y][x] = to;
  }
}

/** Runs once for every different grid or list among some layers, since layers share theirs. */
function once<T extends object>(seen: Set<object>, o: T | undefined, fn: (o: T) => void): void {
  if (!o || seen.has(o)) return;
  seen.add(o);
  fn(o);
}

// ---------------------------------------------------------------------------
// SECTOR 00: a lit deck hung in an enormous dark
// ---------------------------------------------------------------------------
const TOWER_BOXES: Array<[number, number, number, number]> = [
  [1, 1, 9, 30],
  [23, 1, 30, 30],
];
const LOOK_00: MegaLook = {
  ambient: [0.376, 0.433, 0.536],
  fog: [17, 29, 43],
  fogDensity: 0.07,
  view: 2.3,
  lantern: [1, 0.92, 0.78, 0.6],
  haze: [7, 20, 0.62],
  pitHaze: 7,
  lampReach: [3, 6, 0.22],
  flat: 0.45,
  stepLight: [120, 225, 255, 0.95],
  beamGlow: [120, 225, 255, 0.95],
  strip: [96, 226, 255, 1.15],
  sky: { ceilTop: '#0a1422', ceilBottom: '#31566f' },
  skyWindows: 1.9,
  pit: { depth: 30, rgb: [7, 12, 21], lamps: 0.95, lampRgb: [90, 170, 215] },
  trims: [
    ...TOWER_BOXES.map((box): MegaTrim => ({ z0: 0.6, z1: 60, rgb: full(ICE), em: 0.95, windows: [3, 1.1, 0.2], box })),
    ...TOWER_BOXES.map((box): MegaTrim => ({ z0: 6.7, z1: 6.8, rgb: [255, 64, 48], em: 1.1, halo: 0.7, haloGain: 0.7, box, mode: 'PULSE' })),
    // The great slab behind the terminal: two seams and a crown
    { z0: 1.3, z1: 9.2, rgb: full(CYAN), em: 1, u0: 0.44, u1: 0.56, halo: 0.42, every: 2, phase: 1, box: [12, 0, 20, 2], haloGain: 0.9 },
    { z0: 9.3, z1: 9.42, rgb: full(ICE), em: 1.1, halo: 0.6, box: [12, 0, 20, 2] },
    { z0: 0, z1: 0.26, rgb: [196, 142, 44], em: 0, pattern: 'HAZARD', mix: 0.8, box: [10, 10, 22, 24], cells: [1, 5] },
  ],
  panels: [
    { on: 'FLOOR', pattern: 'HAZARD', x0: 15, y0: 24, x1: 17, y1: 24, rgb: [150, 106, 34], em: 0 },
    { on: 'FLOOR', pattern: 'HAZARD', x0: 15, y0: 18, x1: 17, y1: 18, rgb: [150, 106, 34], em: 0 },
    { on: 'FLOOR', pattern: 'GRATE', x0: 11, y0: 10, x1: 11, y1: 18, rgb: [70, 82, 94], em: 0 },
    { on: 'FLOOR', pattern: 'GRATE', x0: 21, y0: 10, x1: 21, y1: 18, rgb: [70, 82, 94], em: 0 },
    { on: 'FLOOR', pattern: 'DISC', x0: 16, y0: 26, x1: 16, y1: 26, rgb: [255, 196, 120], em: 0.7, glow: [3.4, 0.4] },
    { on: 'FLOOR', pattern: 'SIGIL', x0: 16, y0: 5, x1: 16, y1: 5, rgb: full(CYAN), em: 0.75, glow: [3, 0.35] },
  ],
};

const LOOK_00B: MegaLook = {
  ambient: [0.308, 0.319, 0.376],
  fog: [14, 18, 25],
  fogDensity: 0.095,
  view: 1.3,
  lantern: [1, 0.9, 0.76, 0.66],
  lampReach: [2.4, 3, 0.5],
  flat: 0.6,
  sheen: 0.45,
  stepLight: [255, 176, 92, 0.85],
  strip: [255, 92, 72, 1],
  trims: [
    { z0: 0.05, z1: 0.1, from: 'FLOOR', rgb: full(SODIUM), em: 0.8, halo: 0.34, skipFeatures: true },
    { z0: 1.02, z1: 1.09, from: 'FLOOR', rgb: [150, 36, 34], em: 0, skipFeatures: true },
    { z0: -0.18, z1: -0.12, from: 'CEIL', rgb: full(SODIUM), em: 0.7, halo: 0.3, skipFeatures: true },
  ],
  panels: [
    { on: 'CEIL', pattern: 'TUBE_X', x0: 16, y0: 16, x1: 16, y1: 20, every: [1, 2], rgb: [255, 206, 146], em: 1, glow: [3.6, 0.55] },
    { on: 'CEIL', pattern: 'GRID', x0: 14, y0: 22, x1: 18, y1: 24, every: [2, 2], rgb: [255, 122, 96], em: 0.9, glow: [3.6, 0.42] },
    { on: 'FLOOR', pattern: 'HAZARD', x0: 15, y0: 25, x1: 17, y1: 25, rgb: [200, 58, 46], em: 0 },
  ],
};

function dress00(layout: DungeonLayout): void {
  const seen = new Set<object>();
  for (const ly of Object.values(layout.megaLayers ?? {})) {
    if (ly.id === '00-BLANK') continue;
    if (ly.id === '00-B') {
      ly.look = LOOK_00B;
      ly.customLights = [
        ...(ly.customLights ?? []),
        lamp(16.5, 25.4, RED, 5.5, 0.6, 'PULSE'),
        lamp(16.5, 16, SODIUM, 5, 0.4),
      ];
      once(seen, ly.scenery, (s) =>
        s.push(
          ...deco('CABLE_DROP', [[14, 22], [18, 24]]),
          ...deco('DATA_RACK', [[13, 23], [19, 23]], { tint: [1, 0.4, 0.3] })
        )
      );
      continue;
    }
    ly.look = LOOK_00;
    once(seen, ly.grid, () => {
      // The slab behind the terminal, and a skyline near enough to have weight
      raise(ly, 13, 1, 7, 2, 10.2);
      raise(ly, 2, 15, 3, 4, 15);
      raise(ly, 27, 14, 3, 4, 17);
      raise(ly, 3, 3, 3, 3, 12.5);
      raise(ly, 26, 4, 3, 2, 13.5);
      raise(ly, 3, 24, 2, 4, 11);
      raise(ly, 27, 24, 3, 3, 13);
      raise(ly, 9, 28, 2, 2, 8.2);
      raise(ly, 22, 28, 2, 2, 9.4);
      // Posts of the deck, and the gantries they carry
      for (const x of [10, 22]) {
        raise(ly, x, 12, 1, 1, 5.3, 5);
        raise(ly, x, 17, 1, 1, 5.3, 5);
        raise(ly, x, 10, 1, 1, 1.05, 5);
      }
      span(ly, 11, 12, 11, 1, 4.75, 5.3);
      span(ly, 11, 17, 11, 1, 4.75, 5.3);
      for (const x of [14, 18]) {
        raise(ly, x, 19, 1, 1, 0.62, 5);
        raise(ly, x, 23, 1, 1, 0.62, 5);
      }
      for (const x of [13, 19]) raise(ly, x, 26, 1, 1, 4.1, 5);
      span(ly, 14, 26, 5, 1, 3.5, 4.1);
    });
    once(seen, ly.scenery, (s) =>
      s.push(
        ...deco('VOID_SHARD', [[9, 15]], { z: 0.5, scale: 0.8 }),
        ...deco('VOID_SHARD', [[23, 17]], { z: 1.4 }),
        ...deco('VOID_SHARD', [[11, 23]], { z: -1.1, scale: 0.9 }),
        ...deco('VOID_SHARD', [[21, 22]], { z: 2.7, scale: 0.7 }),
        ...deco('VOID_SHARD', [[24, 9]], { z: 3.1, scale: 1.2 }),
        ...deco('VOID_SHARD', [[8, 7]], { z: 4.4, scale: 1.1 }),
        ...deco('VOID_SHARD', [[11, 27]], { z: 1.9, scale: 0.6 }),
        ...deco('VOID_SHARD', [[21, 25]], { z: -0.6, scale: 0.75 }),
        ...deco('DECK_LAMP', [[15, 19], [17, 19], [15, 23], [17, 23]]),
        ...deco('DECK_LAMP', [[11, 14], [21, 14], [14, 28], [18, 28]], { tint: AMBER }),
        ...deco('CARGO_STACK', [[12, 18], [20, 18], [11, 11], [21, 11]]),
        ...deco('STEAM_PLUME', [[12, 14], [20, 14]]),
        ...deco('CABLE_DROP', [[12, 12], [20, 12], [13, 17], [19, 17]], { z: 4.78, scale: 1.1 }),
        ...deco('LIGHT_SHAFT', [[16, 26]], { z: 9, tint: [1, 0.84, 0.6] }),
        ...deco('LIGHT_SHAFT', [[16, 5]], { z: 11, tint: [0.45, 0.85, 1], scale: 1.2 })
      )
    );
    ly.customLights = [
      ...(ly.customLights ?? []),
      lamp(16.5, 26.5, SODIUM, 5.5, 0.75),
      lamp(16.5, 21.5, CYAN, 4.6, 0.55),
      lamp(12.2, 12.5, WHITE, 5.2, 0.62),
      lamp(20.8, 12.5, WHITE, 5.2, 0.62),
      lamp(12.2, 17.5, WHITE, 5.2, 0.62),
      lamp(20.8, 17.5, WHITE, 5.2, 0.62),
      lamp(16.5, 5.2, CYAN, 6.5, 0.75),
      lamp(11.5, 14.5, AMBER, 3, 0.5),
      lamp(21.5, 14.5, AMBER, 3, 0.5),
    ];
  }
}

// ---------------------------------------------------------------------------
// SECTOR 01: poured concrete under sodium light, a cold lantern at the crossing
// ---------------------------------------------------------------------------
const HUB_BOX: [number, number, number, number] = [12, 12, 20, 20];
const trenchTubes = (mode?: MegaLampMode): MegaPanel[] => {
  const base = { on: 'CEIL' as const, rgb: [255, 214, 158] as Rgb, em: 1.05, glow: [4.4, 0.82] as [number, number], mode };
  // Three to an arm; the arm 17 tiles on carries the same three, so the loop closes unseen
  const at = mode ? [9] : [6, 12];
  return at.flatMap((n): MegaPanel[] => [
    { ...base, pattern: 'TUBE_Y', x0: 16, y0: n, x1: 16, y1: n },
    { ...base, pattern: 'TUBE_Y', x0: 16, y0: n + 17, x1: 16, y1: n + 17 },
    { ...base, pattern: 'TUBE_X', x0: n, y0: 16, x1: n, y1: 16 },
    { ...base, pattern: 'TUBE_X', x0: n + 17, y0: 16, x1: n + 17, y1: 16 },
  ]);
};
const LOOK_01: MegaLook = {
  ambient: [0.308, 0.302, 0.325],
  fog: [23, 21, 23],
  fogDensity: 0.09,
  view: 1.35,
  lantern: [1, 0.9, 0.74, 0.62],
  lampReach: [2.6, 3.4, 0.4],
  flat: 0.6,
  floorTint: [0.94, 0.92, 0.9],
  sheen: 0.34,
  stepLight: [255, 196, 122, 0.8],
  strip: [255, 184, 96, 1],
  trims: [
    { z0: 0, z1: 0.82, from: 'FLOOR', rgb: [66, 70, 66], em: 0, mix: 0.62, skipFeatures: true },
    { z0: 0.82, z1: 0.93, from: 'FLOOR', rgb: [188, 126, 40], em: 0, mix: 0.85, skipFeatures: true },
    { z0: 0.05, z1: 0.095, from: 'FLOOR', rgb: [255, 186, 104], em: 0.85, halo: 0.34, haloGain: 0.6, skipFeatures: true },
    { z0: -0.14, z1: -0.09, from: 'CEIL', rgb: [255, 206, 148], em: 0.7, halo: 0.3, haloGain: 0.5 },
    // Crossing: tall slots between the piers, and a ring of light under the vault
    { z0: 2.45, z1: 3.55, rgb: full(ICE), em: 0.85, u0: 0.3, u1: 0.7, pattern: 'RIB', halo: 0.35, haloGain: 0.5, every: 2, phase: 1, box: HUB_BOX },
    { z0: 2.28, z1: 2.36, rgb: [188, 126, 40], em: 0, box: HUB_BOX },
  ],
  panels: [
    ...trenchTubes(),
    ...trenchTubes('FLICKER'),
    { on: 'CEIL', pattern: 'GRID', x0: 14, y0: 14, x1: 18, y1: 18, every: [4, 4], rgb: full(ICE), em: 0.95, glow: [4.6, 0.5] },
    { on: 'CEIL', pattern: 'DISC', x0: 16, y0: 16, x1: 16, y1: 16, rgb: full(ICE), em: 1.2, glow: [5, 0.8] },
    { on: 'CEIL', pattern: 'LINE_X', x0: 15, y0: 14, x1: 17, y1: 18, every: [1, 4], rgb: full(ICE), em: 0.85 },
    { on: 'CEIL', pattern: 'LINE_Y', x0: 14, y0: 15, x1: 18, y1: 17, every: [4, 1], rgb: full(ICE), em: 0.85 },
    { on: 'FLOOR', pattern: 'HAZARD', x0: 13, y0: 16, x1: 19, y1: 16, every: [6, 1], rgb: [190, 134, 44], em: 0 },
    { on: 'FLOOR', pattern: 'HAZARD', x0: 16, y0: 13, x1: 16, y1: 19, every: [1, 6], rgb: [190, 134, 44], em: 0 },
    { on: 'FLOOR', pattern: 'GRATE', x0: 14, y0: 14, x1: 18, y1: 18, every: [4, 4], rgb: [64, 70, 76], em: 0 },
  ],
};

function dress01(layout: DungeonLayout): void {
  const seen = new Set<object>();
  for (const ly of Object.values(layout.megaLayers ?? {})) {
    ly.look = LOOK_01;
    once(seen, ly.grid, () => {
      // Coffers: the vault is lower round its edge than over the crossing
      rib(ly, 13, 13, 7, 1, 4.2, 3.75);
      rib(ly, 13, 19, 7, 1, 4.2, 3.75);
      rib(ly, 13, 13, 1, 7, 4.2, 3.75);
      rib(ly, 19, 13, 1, 7, 4.2, 3.75);
    });
    once(seen, ly.scenery, (s) =>
      s.push(
        ...deco('CABLE_DROP', [[14, 13], [18, 19]]),
        ...deco('DATA_RACK', [[13, 14], [19, 18]], { tint: AMBER }),
        ...deco('CARGO_STACK', [[19, 13], [13, 18]], { scale: 0.82 }),
        ...deco('STEAM_PLUME', [[18, 13]], { scale: 0.8 })
      )
    );
    // The scenery is shared; the terminal that rises at the crossing takes the light shaft's place
    if (ly.grid[16][16] === 0) {
      ly.scenery = [...(ly.scenery ?? []), ...deco('LIGHT_SHAFT', [[16, 16]], { tint: [0.6, 0.86, 1], scale: 1.1 })];
    }
  }
}

// ---------------------------------------------------------------------------
// SECTOR 02: a laboratory gallery: skylights, tile, a floor polished to a mirror
// ---------------------------------------------------------------------------
function gallery(o: {
  ambient: Rgb;
  fog: Rgb;
  lampRgb: Rgb;
  em: number;
  glow: number;
  accent: Rgb;
  mode?: MegaLampMode;
  beacons?: MegaLook['beacons'];
}): MegaLook {
  const box: [number, number, number, number] = [5, 12, 25, 27];
  const core: [number, number, number, number] = [14, 18, 16, 20];
  const c = full(o.lampRgb);
  const a = full(o.accent);
  return {
    ambient: o.ambient,
    fog: o.fog,
    fogDensity: 0.075,
    view: 1.9,
    lantern: [0.96, 0.95, 0.9, 0.5],
    lampReach: [3, 4, 0.42],
    flat: 0.5,
    sheen: 0.62,
    stepLight: [a[0], a[1], a[2], 0.95],
    strip: [a[0], a[1], a[2], 1.05],
    pulseHz: 0.75,
    pulseMin: 0.28,
    beacons: o.beacons,
    trims: [
      { z0: 0, z1: 1.5, from: 'FLOOR', rgb: [150, 166, 168], em: 0, pattern: 'TILE', mix: 0.66, skipFeatures: true },
      { z0: 1.5, z1: 1.57, from: 'FLOOR', rgb: a, em: 0.95, halo: 0.3, haloGain: 0.6, skipFeatures: true, mode: o.mode },
      { z0: 0.04, z1: 0.09, from: 'FLOOR', rgb: a, em: 0.6, halo: 0.22, haloGain: 0.4, skipFeatures: true, mode: o.mode },
      { z0: 3.1, z1: 4.1, rgb: c, em: 0.8 * o.em, u0: 0.14, u1: 0.86, pattern: 'RIB', halo: 0.3, haloGain: 0.35, every: 3, phase: 1, box, mode: o.mode },
      { z0: 0.35, z1: 4.6, rgb: a, em: 1.15, u0: 0.46, u1: 0.54, halo: 0.44, haloGain: 0.9, box: core, mode: o.mode },
      { z0: 2.2, z1: 2.3, rgb: a, em: 1.05, halo: 0.36, box: core, mode: o.mode },
    ],
    panels: [
      { on: 'CEIL', pattern: 'GRID', x0: 8, y0: 15, x1: 23, y1: 24, every: [5, 3], rgb: c, em: o.em, glow: [5.6, o.glow], mode: o.mode },
      { on: 'CEIL', pattern: 'TUBE_Y', x0: 15, y0: 10, x1: 16, y1: 12, every: [1, 2], rgb: c, em: o.em, glow: [3.4, o.glow * 0.7] },
      { on: 'CEIL', pattern: 'TUBE_X', x0: 18, y0: 8, x1: 23, y1: 8, every: [3, 1], rgb: c, em: o.em, glow: [3.6, o.glow * 0.9], mode: 'FLICKER' },
      { on: 'CEIL', pattern: 'GRID', x0: 22, y0: 3, x1: 25, y1: 4, every: [3, 1], rgb: [255, 236, 206], em: 1, glow: [4, 0.24] },
      { on: 'FLOOR', pattern: 'HAZARD', x0: 15, y0: 13, x1: 16, y1: 13, rgb: [204, 158, 60], em: 0 },
      { on: 'FLOOR', pattern: 'RING', x0: 13, y0: 17, x1: 17, y1: 21, every: [4, 4], rgb: a, em: 0.7, glow: [2.4, 0.28], mode: o.mode },
      { on: 'FLOOR', pattern: 'GRATE', x0: 6, y0: 14, x1: 6, y1: 25, rgb: [80, 92, 98], em: 0 },
      { on: 'FLOOR', pattern: 'GRATE', x0: 24, y0: 14, x1: 24, y1: 25, rgb: [80, 92, 98], em: 0 },
    ],
  };
}
const LOOK_02_CALM = gallery({ ambient: [0.331, 0.37, 0.41], fog: [29, 38, 44], lampRgb: [0.84, 0.97, 1], em: 1.1, glow: 0.42, accent: [0.32, 0.88, 1] });
const LOOK_02_ALERT = gallery({
  ambient: [0.296, 0.228, 0.251],
  fog: [40, 15, 18],
  lampRgb: [1, 0.3, 0.24],
  em: 1.1,
  glow: 0.5,
  accent: [1, 0.24, 0.18],
  mode: 'PULSE',
  beacons: [
    { x: 9, y: 16, rgb: RED, radius: 5, intensity: 1.1, hz: 0.7 },
    { x: 22, y: 16, rgb: RED, radius: 5, intensity: 1.1, hz: 0.7 },
    { x: 15.5, y: 24, rgb: [1, 0.42, 0.16], radius: 5, intensity: 0.9, hz: 0.7 },
  ],
});
const LOOK_02_STANDBY = gallery({ ambient: [0.285, 0.342, 0.331], fog: [20, 34, 32], lampRgb: [0.62, 1, 0.84], em: 0.95, glow: 0.34, accent: GREEN });

function dress02(layout: DungeonLayout): void {
  const seen = new Set<object>();
  for (const ly of Object.values(layout.megaLayers ?? {})) {
    ly.look = /ALARM|COMBAT/.test(ly.id) ? LOOK_02_ALERT : /STANDBY|RETURN|ELEVATOR/.test(ly.id) ? LOOK_02_STANDBY : LOOK_02_CALM;
    ly.customLights = (ly.customLights ?? []).map((l) => (l.g > 0.89 && l.r < 0.3 ? { ...l, intensity: l.intensity * 0.6 } : l));
    once(seen, ly.grid, () => {
      for (const y of [13, 17, 22, 26]) rib(ly, 6, y, 19, 1, 5.2, 4.55);
      for (const x of [6, 11, 19, 24]) rib(ly, x, 13, 1, 14, 5.2, 4.55);
    });
    once(seen, ly.scenery, (s) =>
      s.push(
        ...deco('DATA_RACK', [[6, 16], [6, 17], [6, 24], [24, 16], [24, 17], [24, 24], [26, 5], [21, 2]]),
        ...deco('BIO_TANK', [[9, 26], [21, 26]], { tint: [0.3, 0.9, 1] }),
        ...deco('CABLE_DROP', [[7, 13], [23, 13], [10, 26], [20, 26]], { scale: 1.2 }),
        ...deco('LIGHT_SHAFT', [[8, 18], [23, 18], [8, 24], [23, 24]], { tint: [0.6, 0.76, 0.84] }),
        ...deco('CARGO_STACK', [[14, 26], [16, 26]], { scale: 0.85 }),
        ...deco('STEAM_PLUME', [[6, 19], [24, 22]], { scale: 0.8 })
      )
    );
  }
}

// ---------------------------------------------------------------------------
// SECTOR 03: a stair without an end, wound round a violet well
// ---------------------------------------------------------------------------
function shaft(o: { ambient: Rgb; fog: Rgb; rail: Rgb; seam: Rgb; mode?: MegaLampMode; hz?: number }): MegaLook {
  const rail = full(o.rail);
  const seam = full(o.seam);
  return {
    ambient: o.ambient,
    fog: o.fog,
    fogDensity: 0.1,
    view: 1.6,
    lantern: [1, 0.9, 0.78, 0.52],
    flat: 0.5,
    shaft: 4,
    stepLight: [rail[0], rail[1], rail[2], 0.9],
    pulseHz: o.hz ?? 1.1,
    pulseMin: 0.25,
    trims: [
      { z0: 0, z1: 0.7, from: 'FLOOR', rgb: [58, 62, 80], em: 0, mix: 0.6, skipFeatures: true },
      { z0: 0.92, z1: 0.985, from: 'FLOOR', rgb: rail, em: 1, halo: 0.36, haloGain: 0.7, skipFeatures: true, mode: o.mode },
      { z0: 1.7, z1: 3.5, from: 'FLOOR', rgb: seam, em: 0.85, u0: 0.45, u1: 0.55, halo: 0.4, haloGain: 0.65, every: 3, phase: 0, skipFeatures: true },
      { z0: 3.62, z1: 3.78, from: 'FLOOR', rgb: [150, 104, 48], em: 0, pattern: 'HAZARD', mix: 0.7 },
    ],
  };
}
const RING_LAMPS: MegaLight[] = [
  lamp(12.8, 12.8, ICE, 5, 0.36),
  lamp(19.2, 12.8, ICE, 5, 0.36),
  lamp(12.8, 19.2, ICE, 5, 0.36),
  lamp(19.2, 19.2, ICE, 5, 0.36),
  lamp(16, 13, WHITE, 3.8, 0.2),
  lamp(16, 19, WHITE, 3.8, 0.2),
  lamp(19, 16, WHITE, 3.8, 0.2),
  lamp(13, 16, WHITE, 3.8, 0.2),
  lamp(16, 16, VIOLET, 5.5, 0.72),
];

function dress03(layout: DungeonLayout): void {
  const layers = layout.megaLayers ?? {};
  const live = layers['03-LIVE'];
  const dead = layers['03-DEAD'];
  const bridge = layers['03-BRIDGE'];
  live.look = shaft({ ambient: [0.331, 0.319, 0.422], fog: [23, 18, 36], rail: [0.5, 0.8, 1], seam: VIOLET });
  live.customLights = [...RING_LAMPS, lamp(12.3, 16.5, RED, 6.5, 1.05, 'PULSE'), lamp(12.6, 18.4, RED, 4, 0.35, 'PULSE')];
  dead.look = shaft({ ambient: [0.239, 0.239, 0.342], fog: [13, 12, 26], rail: [0.36, 0.52, 1], seam: [0.34, 0.26, 0.86] });
  dead.customLights = RING_LAMPS.map((l, i) => ({ ...l, intensity: l.intensity * 0.62, mode: i === 1 || i === 6 ? 'FLICKER' : undefined }));
  bridge.look = shaft({ ambient: [0.296, 0.342, 0.376], fog: [14, 27, 30], rail: GREEN, seam: [0.3, 0.86, 0.9] });
  bridge.customLights = [...RING_LAMPS, lamp(16, 17.6, GREEN, 5, 0.6), lamp(15.6, 16.4, RED, 3.2, 0.5, 'PULSE')];
}

// ---------------------------------------------------------------------------
// SECTOR 04: a service ring losing its power by thirds, and the red cavern it guards
// ---------------------------------------------------------------------------
function conduit(o: {
  ambient: Rgb;
  fog: Rgb;
  tube: Rgb;
  em: number;
  glow: number;
  line: Rgb;
  mode?: MegaLampMode;
  dim?: MegaLampMode;
  beacons?: MegaLook['beacons'];
}): MegaLook {
  const c = full(o.tube);
  const l = full(o.line);
  const base = { on: 'CEIL' as const, rgb: c, em: o.em };
  const g = (k: number): [number, number] => [5, o.glow * k];
  return {
    ambient: o.ambient,
    fog: o.fog,
    fogDensity: 0.08,
    view: 1.55,
    lantern: [1, 0.92, 0.78, 0.58],
    lampReach: [2.8, 3, 0.45],
    flat: 0.55,
    sheen: 0.42,
    pulseHz: 0.9,
    pulseMin: 0.22,
    strip: [l[0], l[1], l[2], 1.05],
    beamGlow: [l[0], l[1], l[2], 0.75],
    beacons: o.beacons,
    trims: [
      { z0: 0, z1: 1.05, from: 'FLOOR', rgb: [74, 82, 88], em: 0, pattern: 'RIB', mix: 0.35, skipFeatures: true },
      { z0: 1.05, z1: 1.12, from: 'FLOOR', rgb: l, em: 0.85, halo: 0.32, haloGain: 0.6, skipFeatures: true, mode: o.mode },
      { z0: 2.3, z1: 2.62, from: 'FLOOR', rgb: [168, 116, 40], em: 0, pattern: 'HAZARD', mix: 0.5, skipFeatures: true, every: 5, phase: 0 },
      { z0: -0.2, z1: -0.13, from: 'CEIL', rgb: c, em: 0.6 * o.em, halo: 0.36, haloGain: 0.5, mode: o.mode },
    ],
    panels: [
      // The north conduit repeats every ten tiles: five apart, so both sides of the loop agree
      { ...base, pattern: 'TUBE_X', x0: 8, y0: 6, x1: 23, y1: 6, every: [5, 1], glow: g(1), mode: o.mode },
      { ...base, pattern: 'TUBE_X', x0: 9, y0: 6, x1: 24, y1: 6, every: [5, 1], glow: g(0.5), mode: o.mode },
      { ...base, pattern: 'TUBE_X', x0: 7, y0: 25, x1: 24, y1: 25, every: [4, 1], glow: g(1), mode: o.mode },
      { ...base, pattern: 'TUBE_X', x0: 8, y0: 25, x1: 24, y1: 25, every: [4, 1], glow: g(0.4), mode: o.dim ?? o.mode },
      { ...base, pattern: 'TUBE_Y', x0: 6, y0: 8, x1: 6, y1: 23, every: [1, 4], glow: g(1), mode: o.mode },
      { ...base, pattern: 'TUBE_Y', x0: 6, y0: 9, x1: 6, y1: 23, every: [1, 4], glow: g(0.4), mode: o.dim ?? o.mode },
      { ...base, pattern: 'TUBE_Y', x0: 25, y0: 8, x1: 25, y1: 23, every: [1, 4], glow: g(1), mode: o.mode },
      { ...base, pattern: 'TUBE_Y', x0: 25, y0: 9, x1: 25, y1: 23, every: [1, 4], glow: g(0.4), mode: o.dim ?? o.mode },
      { ...base, pattern: 'GRID', x0: 15, y0: 28, x1: 16, y1: 28, glow: [3.6, 0.4] },
      { on: 'FLOOR', pattern: 'GRATE', x0: 5, y0: 5, x1: 26, y1: 5, rgb: [70, 80, 88], em: 0 },
      { on: 'FLOOR', pattern: 'GRATE', x0: 5, y0: 26, x1: 26, y1: 26, rgb: [70, 80, 88], em: 0 },
      { on: 'FLOOR', pattern: 'GRATE', x0: 5, y0: 6, x1: 5, y1: 25, rgb: [70, 80, 88], em: 0 },
      { on: 'FLOOR', pattern: 'GRATE', x0: 26, y0: 6, x1: 26, y1: 25, rgb: [70, 80, 88], em: 0 },
      { on: 'FLOOR', pattern: 'HAZARD', x0: 4, y0: 15, x1: 4, y1: 16, rgb: [206, 146, 46], em: 0 },
      { on: 'FLOOR', pattern: 'HAZARD', x0: 27, y0: 15, x1: 27, y1: 16, rgb: [206, 146, 46], em: 0 },
    ],
  };
}
const LOOKS_04: Record<string, MegaLook> = {
  R0: conduit({ ambient: [0.308, 0.342, 0.376], fog: [27, 34, 40], tube: [0.86, 0.96, 1], em: 1.1, glow: 0.62, line: [0.42, 0.84, 1] }),
  R1: conduit({ ambient: [0.262, 0.251, 0.251], fog: [30, 25, 20], tube: [1, 0.76, 0.46], em: 0.95, glow: 0.48, line: AMBER, dim: 'FLICKER' }),
  R2: conduit({ ambient: [0.228, 0.188, 0.182], fog: [27, 15, 13], tube: [1, 0.44, 0.22], em: 0.75, glow: 0.36, line: [1, 0.32, 0.14], mode: 'FLICKER' }),
  OPEN: conduit({
    ambient: [0.251, 0.16, 0.171],
    fog: [38, 10, 12],
    tube: [1, 0.22, 0.17],
    em: 1.05,
    glow: 0.6,
    line: RED,
    mode: 'PULSE',
    beacons: [
      { x: 16, y: 24.8, rgb: [1, 0.36, 0.2], radius: 5, intensity: 1.1, hz: 0.8 },
      { x: 6.5, y: 15.5, rgb: RED, radius: 4.5, intensity: 0.9, hz: 0.8 },
      { x: 25.5, y: 15.5, rgb: RED, radius: 4.5, intensity: 0.9, hz: 0.8 },
    ],
  }),
};
const LOOK_ABYSS: MegaLook = {
  ambient: [0.41, 0.285, 0.365],
  fog: [46, 15, 24],
  fogDensity: 0.055,
  view: 2.6,
  lantern: [1, 0.84, 0.72, 0.56],
  haze: [6, 13, 0.8],
  pitHaze: 9,
  lampReach: [3, 7, 0.2],
  flat: 0.4,
  stepLight: [255, 74, 52, 1.05],
  beamGlow: [255, 84, 58, 1.05],
  strip: [255, 96, 70, 1.15],
  pulseHz: 0.32,
  pulseMin: 0.4,
  sky: { ceilTop: '#07040a', ceilBottom: '#33101b' },
  skyWindows: 0.3,
  pit: { depth: 34, rgb: [74, 13, 11], lamps: 1.15, lampRgb: [255, 92, 42] },
  trims: [
    // Buttresses still have somebody's lights on; the cavern's own ribs burn from below
    { z0: 0.4, z1: 60, rgb: [255, 128, 84], em: 0.95, windows: [3, 0.9, 0.17], box: [4, 4, 12, 27] },
    { z0: 0.4, z1: 60, rgb: [255, 128, 84], em: 0.95, windows: [3, 0.9, 0.17], box: [19, 4, 27, 27] },
    { z0: -13, z1: 5.5, rgb: [255, 58, 36], em: 0.95, u0: 0.43, u1: 0.57, halo: 0.43, haloGain: 0.9, cells: [5], box: [0, 0, 2, 31], mode: 'PULSE' },
    { z0: -13, z1: 5.5, rgb: [255, 58, 36], em: 0.95, u0: 0.43, u1: 0.57, halo: 0.43, haloGain: 0.9, cells: [5], box: [29, 0, 31, 31], mode: 'PULSE' },
    { z0: -13, z1: 5.5, rgb: [255, 58, 36], em: 0.95, u0: 0.43, u1: 0.57, halo: 0.43, haloGain: 0.9, cells: [5], box: [0, 0, 31, 2], mode: 'PULSE' },
    { z0: 1.75, z1: 1.82, rgb: full(ICE), em: 1.1, halo: 0.6, haloGain: 0.9, box: [12, 5, 19, 7] },
  ],
  panels: [
    { on: 'CEIL', pattern: 'GRID', x0: 14, y0: 7, x1: 17, y1: 8, every: [3, 1], rgb: full(ICE), em: 1.1, glow: [5, 0.34] },
    { on: 'FLOOR', pattern: 'HAZARD', x0: 15, y0: 10, x1: 16, y1: 10, rgb: [150, 70, 34], em: 0 },
    { on: 'FLOOR', pattern: 'SIGIL', x0: 15, y0: 7, x1: 15, y1: 7, rgb: full(ICE), em: 0.6, glow: [3, 0.3] },
  ],
};

function dress04(layout: DungeonLayout): void {
  const seen = new Set<object>();
  for (const ly of Object.values(layout.megaLayers ?? {})) {
    if (ly.id === '04-ABYSS') {
      ly.look = LOOK_ABYSS;
      once(seen, ly.grid, () => {
        raise(ly, 5, 13, 2, 2, 13, 1);
        raise(ly, 25, 13, 2, 2, 13, 1);
        raise(ly, 8, 25, 2, 2, 12, 1);
        raise(ly, 22, 25, 2, 2, 12, 1);
        raise(ly, 9, 5, 2, 2, 14, 1);
        raise(ly, 21, 5, 2, 2, 14, 1);
        raise(ly, 12, 17, 1, 1, 3.1, 5);
        raise(ly, 19, 20, 1, 1, 2.2, 5);
        // Ribs of the cavern, wall to wall, over the gantry
        span(ly, 3, 13, 26, 1, 7.2, 8.2);
        span(ly, 3, 19, 26, 1, 7.2, 8.2);
        span(ly, 3, 25, 26, 1, 7.2, 8.2);
      });
      once(seen, ly.scenery, (s) =>
        s.push(
          ...deco('VOID_SHARD', [[12, 22]], { z: 0.9, tint: [1, 0.4, 0.3] }),
          ...deco('VOID_SHARD', [[20, 16]], { z: 2.1, scale: 1.15, tint: [1, 0.4, 0.3] }),
          ...deco('VOID_SHARD', [[9, 12]], { z: 3.6, scale: 1.3, tint: [1, 0.4, 0.3] }),
          ...deco('VOID_SHARD', [[23, 21]], { z: -1.6, scale: 1.2, tint: [1, 0.4, 0.3] }),
          ...deco('VOID_SHARD', [[11, 15]], { z: -2.4, tint: [1, 0.4, 0.3] }),
          ...deco('CABLE_DROP', [[12, 13], [19, 13], [11, 19], [20, 19], [13, 25]], { z: 7.3, scale: 2.4, tint: [1, 0.4, 0.2] }),
          ...deco('STEAM_PLUME', [[13, 20], [18, 14], [18, 23]], { z: -1.4, scale: 2.2, tint: [0.62, 0.22, 0.17] }),
          ...deco('DECK_LAMP', [[15, 26], [16, 21], [15, 15], [16, 12]], { tint: [1, 0.36, 0.24] }),
          ...deco('LIGHT_SHAFT', [[15, 7]], { tint: [0.5, 0.78, 0.92] })
        )
      );
      ly.customLights = [
        lamp(16, 28, RED, 5.5, 0.55, 'PULSE'),
        lamp(16, 23.5, [1, 0.5, 0.34], 5.5, 0.85),
        lamp(16, 17.5, [1, 0.5, 0.34], 5.5, 0.85),
        lamp(16, 11.5, [1, 0.5, 0.34], 5.5, 0.85),
        lamp(15.6, 7.6, ICE, 6.5, 0.4),
        lamp(8.5, 18.5, RED, 9, 0.6, 'PULSE'),
        lamp(23.5, 18.5, RED, 9, 0.6, 'PULSE'),
        lamp(7, 8, VIOLET, 8, 0.5),
        lamp(25, 8, VIOLET, 8, 0.5),
        lamp(9, 26, VIOLET, 7, 0.4),
        lamp(23, 26, VIOLET, 7, 0.4),
      ];
      continue;
    }
    const key = ly.id.includes('OPEN') ? 'OPEN' : ly.id.includes('R2') ? 'R2' : ly.id.includes('R1') ? 'R1' : 'R0';
    ly.look = LOOKS_04[key];
    once(seen, ly.scenery, (s) => {
      // The two pylons stood in the middle of the halls and hid them: a step aside, still in reach
      for (const p of s) {
        if (p.kind === 'SIGNAL_PYLON' && p.y === 15) {
          p.x = p.x === 6 ? 7 : 24;
          p.y = 13;
        }
      }
      s.push(
        ...deco('DATA_RACK', [[8, 7], [13, 7], [18, 7], [23, 7]]),
        ...deco('CABLE_DROP', [[10, 5], [20, 5], [15, 5], [25, 5]], { scale: 1.2 }),
        ...deco('CARGO_STACK', [[12, 26], [20, 26], [7, 20], [24, 20]], { scale: 0.78 }),
        ...deco('DATA_RACK', [[13, 24], [18, 24], [5, 13], [26, 13], [5, 18], [26, 18]]),
        ...deco('STEAM_PLUME', [[9, 26], [22, 26], [5, 10], [26, 21]]),
        ...deco('CABLE_DROP', [[11, 24], [22, 24], [7, 11], [24, 11], [5, 22], [26, 22]], { scale: 1.25 })
      );
    });
    ly.customLights = (ly.customLights ?? []).filter((l) => l.intensity >= 0.68);
  }
}

// ---------------------------------------------------------------------------
// SECTOR 05: a ward that is clean when one enters it, and is not when one leaves
// ---------------------------------------------------------------------------
/** How far the ward has gone. The siege calls these; the last three belong to its last third. */
export type WardStage = 'CLINICAL' | 'BREACHED' | 'CRISIS' | 'COLLAPSE' | 'SPENT';

function ward(o: {
  ambient: Rgb;
  fog: Rgb;
  lampRgb: Rgb;
  em: number;
  glow: number;
  line: Rgb;
  mode?: MegaLampMode;
  odd?: MegaLampMode;
  hz?: number;
  veins?: number;
  view?: number;
  beacons?: MegaLook['beacons'];
}): MegaLook {
  const c = full(o.lampRgb);
  const l = full(o.line);
  const panel = (x0: number, y0: number, x1: number, y1: number, mode?: MegaLampMode): MegaPanel => ({
    on: 'CEIL',
    pattern: 'GRID',
    x0,
    y0,
    x1,
    y1,
    every: [4, 4],
    rgb: c,
    em: o.em,
    glow: [5, o.glow],
    mode,
  });
  return {
    ambient: o.ambient,
    fog: o.fog,
    fogDensity: 0.07,
    view: o.view ?? 2,
    lantern: [0.98, 0.95, 0.88, 0.5],
    lampReach: [3, 4, 0.5],
    flat: 0.5,
    sheen: 0.6,
    pulseHz: o.hz ?? 0.8,
    pulseMin: 0.2,
    veins: o.veins,
    beacons: o.beacons,
    stepLight: [l[0], l[1], l[2], 1],
    strip: [l[0], l[1], l[2], 1.1],
    trims: [
      { z0: 0, z1: 1.85, from: 'FLOOR', rgb: [168, 184, 178], em: 0, pattern: 'TILE', mix: 0.72, skipFeatures: true },
      { z0: 1.85, z1: 1.93, from: 'FLOOR', rgb: l, em: 0.95, halo: 0.34, haloGain: 0.6, skipFeatures: true, mode: o.mode },
      { z0: 2.2, z1: 2.9, from: 'FLOOR', rgb: l, em: 0.7, pattern: 'CROSS', u0: 0.15, u1: 0.85, every: 7, phase: 5, skipFeatures: true, mode: o.mode },
      { z0: 0, z1: 0.2, from: 'FLOOR', rgb: [58, 74, 72], em: 0, skipFeatures: true },
      { z0: 2.95, z1: 3.3, rgb: [196, 146, 48], em: 0, pattern: 'HAZARD', mix: 0.8, box: [5, 13, 5, 19] },
      { z0: 2.95, z1: 3.3, rgb: [196, 146, 48], em: 0, pattern: 'HAZARD', mix: 0.8, box: [26, 13, 26, 19] },
    ],
    panels: [
      panel(8, 7, 24, 23, o.mode),
      panel(10, 9, 22, 21, o.odd ?? o.mode),
      { on: 'CEIL', pattern: 'TUBE_X', x0: 16, y0: 26, x1: 16, y1: 29, every: [1, 3], rgb: c, em: o.em, glow: [4, o.glow] },
      { on: 'CEIL', pattern: 'TUBE_Y', x0: 3, y0: 15, x1: 3, y1: 17, every: [1, 2], rgb: l, em: 0.9, glow: [3.4, 0.5], mode: o.mode },
      { on: 'CEIL', pattern: 'TUBE_Y', x0: 28, y0: 15, x1: 28, y1: 17, every: [1, 2], rgb: l, em: 0.9, glow: [3.4, 0.5], mode: o.mode },
      { on: 'FLOOR', pattern: 'HAZARD', x0: 15, y0: 24, x1: 17, y1: 24, rgb: [206, 156, 52], em: 0 },
      { on: 'FLOOR', pattern: 'HAZARD', x0: 6, y0: 15, x1: 6, y1: 17, rgb: [206, 156, 52], em: 0 },
      { on: 'FLOOR', pattern: 'HAZARD', x0: 25, y0: 15, x1: 25, y1: 17, rgb: [206, 156, 52], em: 0 },
      { on: 'FLOOR', pattern: 'RING', x0: 14, y0: 14, x1: 18, y1: 18, every: [4, 4], rgb: l, em: 0.8, glow: [2.6, 0.32], mode: o.mode },
    ],
  };
}
const CLINIC: Rgb = [0.84, 1, 0.94];
const WARD_LOOKS: Record<WardStage, { look: MegaLook; lights: MegaLight[] }> = {
  CLINICAL: {
    look: ward({ ambient: [0.331, 0.376, 0.376], fog: [36, 46, 46], lampRgb: CLINIC, em: 1.1, glow: 0.34, line: [0.28, 0.95, 0.82] }),
    lights: [lamp(16.5, 16.5, CYAN, 7, 0.6)],
  },
  BREACHED: {
    look: ward({
      ambient: [0.296, 0.302, 0.274],
      fog: [42, 36, 26],
      lampRgb: [1, 0.86, 0.6],
      em: 1,
      glow: 0.3,
      line: [1, 0.6, 0.2],
      odd: 'FLICKER',
      veins: 0.16,
      beacons: [
        { x: 7.5, y: 16.5, rgb: AMBER, radius: 4.5, intensity: 0.9, hz: 0.7 },
        { x: 24.5, y: 16.5, rgb: AMBER, radius: 4.5, intensity: 0.9, hz: 0.7 },
      ],
    }),
    lights: [lamp(16.5, 16.5, AMBER, 7.5, 0.75)],
  },
  CRISIS: {
    look: ward({
      ambient: [0.274, 0.177, 0.182],
      fog: [50, 13, 14],
      lampRgb: [1, 0.26, 0.2],
      em: 1.1,
      glow: 0.42,
      line: RED,
      mode: 'PULSE',
      odd: 'FLICKER',
      hz: 1,
      veins: 0.55,
      view: 1.7,
      beacons: [
        { x: 9.5, y: 10, rgb: [1, 0.3, 0.16], radius: 5, intensity: 1.05, hz: 0.95 },
        { x: 23.5, y: 10, rgb: [1, 0.3, 0.16], radius: 5, intensity: 1.05, hz: 0.95 },
        { x: 9.5, y: 22, rgb: [1, 0.3, 0.16], radius: 5, intensity: 1.05, hz: 0.95 },
        { x: 23.5, y: 22, rgb: [1, 0.3, 0.16], radius: 5, intensity: 1.05, hz: 0.95 },
      ],
    }),
    lights: [lamp(16.5, 16.5, RED, 8.5, 1.05, 'PULSE'), lamp(16.5, 16.5, [1, 0.5, 0.3], 5, 0.5)],
  },
  COLLAPSE: {
    look: ward({
      ambient: [0.268, 0.12, 0.125],
      fog: [62, 9, 12],
      lampRgb: [1, 0.16, 0.12],
      em: 1.15,
      glow: 0.42,
      line: [1, 0.12, 0.1],
      mode: 'PULSE',
      odd: 'FLICKER',
      hz: 1.7,
      veins: 0.86,
      view: 1.35,
      beacons: [
        { x: 9.5, y: 10, rgb: [1, 0.34, 0.16], radius: 5.5, intensity: 1.3, hz: 1.5 },
        { x: 23.5, y: 10, rgb: [1, 0.34, 0.16], radius: 5.5, intensity: 1.3, hz: 1.5 },
        { x: 9.5, y: 22, rgb: [1, 0.34, 0.16], radius: 5.5, intensity: 1.3, hz: 1.5 },
        { x: 23.5, y: 22, rgb: [1, 0.34, 0.16], radius: 5.5, intensity: 1.3, hz: 1.5 },
      ],
    }),
    lights: [lamp(16.5, 16.5, [1, 0.34, 0.2], 9.5, 1.3, 'PULSE'), lamp(16.5, 16.5, [1, 0.62, 0.4], 5.5, 0.6)],
  },
  SPENT: {
    look: ward({ ambient: [0.228, 0.228, 0.251], fog: [19, 18, 21], lampRgb: [0.6, 0.66, 0.74], em: 0.5, glow: 0.16, line: [0.9, 0.42, 0.26], odd: 'FLICKER', veins: 0.42 }),
    lights: [lamp(16.5, 16.5, GREEN, 7, 0.85), lamp(16.5, 27, SODIUM, 5, 0.5)],
  },
};

/** Which face the ward wears at a point of the siege: `hp` is the core's health, 0 to 1. SPENT comes only with the breach. */
export function getWardStage(siegeStage: number, hp: number): WardStage {
  if (siegeStage >= 3) return hp > 1 / 6 ? 'CRISIS' : 'COLLAPSE';
  return siegeStage === 2 ? 'BREACHED' : 'CLINICAL';
}

/** Puts the ward into a stage. Cheap to call every tick: nothing happens until the stage changes. */
export function setWardStage(layout: DungeonLayout, stage: WardStage): void {
  const ly = layout.megaLayers?.['05-WARD'];
  const next = WARD_LOOKS[stage];
  if (!ly || ly.look === next.look) return;
  ly.look = next.look;
  ly.customLights = next.lights;
}

function dress05(layout: DungeonLayout): void {
  setWardStage(layout, 'CLINICAL');
  const ly = layout.megaLayers!['05-WARD'];
  ly.scenery?.push(
    ...deco('BIO_TANK', [[7, 5], [9, 5], [12, 5], [20, 5], [23, 5], [25, 5]]),
    ...deco('BIO_TANK', [[6, 21], [25, 21]], { tint: [0.9, 0.9, 0.5] }),
    ...deco('GURNEY', [[9, 23], [22, 23], [6, 9], [25, 10]]),
    ...deco('WARD_CURTAIN', [[8, 21], [24, 21], [8, 10], [24, 10], [13, 21], [19, 21]], { z: 3.4 }),
    ...deco('DATA_RACK', [[14, 27], [18, 27], [6, 7], [25, 7]], { tint: [0.4, 1, 0.8] }),
    ...deco('CABLE_DROP', [[14, 6], [18, 6], [7, 11], [25, 12], [11, 22], [21, 22]], { scale: 1.3 }),
    ...deco('STEAM_PLUME', [[14, 23], [18, 23], [7, 19], [24, 13]])
  );
}

// ---------------------------------------------------------------------------
// SECTOR 09: a procession, then the thing it was built toward
// ---------------------------------------------------------------------------
const NICHE_ROWS = [12, 20, 28, 36];
const LOOK_09_HALL: MegaLook = {
  ambient: [0.274, 0.302, 0.376],
  fog: [22, 33, 48],
  fogDensity: 0.05,
  view: 3,
  lantern: [1, 0.93, 0.82, 0.55],
  haze: [5, 9, 0.5],
  lampReach: [2.8, 5, 0.34],
  flat: 0.4,
  sheen: 0.72,
  wallTint: [0.94, 0.97, 1.05],
  stepLight: [255, 206, 124, 0.95],
  beamGlow: [255, 206, 124, 1.05],
  strip: [176, 234, 255, 1.2],
  trims: [
    { z0: 0, z1: 0.46, from: 'FLOOR', rgb: [38, 44, 56], em: 0, mix: 0.8, skipFeatures: true },
    { z0: 0.46, z1: 0.52, from: 'FLOOR', rgb: full(GOLD), em: 0.85, halo: 0.3, haloGain: 0.5, skipFeatures: true },
    { z0: 2.6, z1: 2.72, from: 'FLOOR', rgb: [128, 98, 54], em: 0, mix: 0.9 },
    { z0: 2.95, z1: 5.9, rgb: full(ICE), em: 0.9, u0: 0.3, u1: 0.7, pattern: 'RIB', halo: 0.3, haloGain: 0.6, every: 8, phase: 0, facing: 'X' },
    { z0: 3.1, z1: 6.4, rgb: full(GOLD), em: 0.85, u0: 0.47, u1: 0.53, halo: 0.4, haloGain: 0.6, cells: [5], facing: 'X' },
    { z0: -0.2, z1: -0.12, from: 'CEIL', rgb: full(ICE), em: 0.8, halo: 0.44, haloGain: 0.6 },
  ],
  panels: [
    { on: 'CEIL', pattern: 'LINE_Y', x0: 22, y0: 7, x1: 22, y1: 38, rgb: full(ICE), em: 1.05 },
    { on: 'CEIL', pattern: 'DISC', x0: 22, y0: 8, x1: 22, y1: 36, every: [1, 4], rgb: full(ICE), em: 1.25, glow: [5.5, 0.55] },
    { on: 'CEIL', pattern: 'TUBE_X', x0: 21, y0: 40, x1: 23, y1: 40, every: [2, 1], rgb: full(SODIUM), em: 0.9, glow: [3.6, 0.45] },
    { on: 'FLOOR', pattern: 'LINE_Y', x0: 21, y0: 9, x1: 21, y1: 38, rgb: [156, 118, 60], em: 0 },
    { on: 'FLOOR', pattern: 'LINE_Y', x0: 23, y0: 9, x1: 23, y1: 38, rgb: [156, 118, 60], em: 0 },
    { on: 'FLOOR', pattern: 'SIGIL', x0: 20, y0: 16, x1: 24, y1: 32, every: [4, 8], rgb: full(GOLD), em: 0.45 },
  ],
};
const LOOK_09_CORE: MegaLook = {
  ambient: [0.308, 0.353, 0.456],
  fog: [22, 35, 54],
  fogDensity: 0.035,
  view: 3.4,
  lantern: [1, 0.93, 0.82, 0.55],
  haze: [8, 18, 0.62],
  pitHaze: 11,
  lampReach: [3.4, 10, 0.2],
  flat: 0.3,
  stepLight: [255, 206, 124, 1],
  beamGlow: [255, 206, 124, 1.05],
  strip: [176, 234, 255, 1.2],
  pulseHz: 0.16,
  pulseMin: 0.6,
  sky: { ceilTop: '#070c18', ceilBottom: '#22405c' },
  skyWindows: 0.55,
  pit: { depth: 40, rgb: [9, 16, 28], lamps: 0.9, lampRgb: [235, 190, 110] },
  trims: [
    // The Spire: seams of light from its foot to its crown
    { z0: 2.35, z1: 14.4, rgb: [206, 246, 255], em: 1.25, u0: 0.4, u1: 0.6, halo: 0.4, haloGain: 1.2, box: [21, 19, 23, 21], mode: 'PULSE' },
    { z0: 2.42, z1: 2.52, rgb: full(GOLD), em: 1.1, halo: 0.6, box: [21, 19, 23, 21] },
    { z0: 14.5, z1: 14.8, rgb: [226, 250, 255], em: 1.4, halo: 1, box: [21, 19, 23, 21] },
    // Buttresses: tall lancets of cold glass over a gilt course
    { z0: 2.4, z1: 11.5, rgb: full(ICE), em: 0.72, u0: 0.24, u1: 0.76, pattern: 'RIB', halo: 0.22, haloGain: 0.4, box: [2, 2, 18, 40] },
    { z0: 2.4, z1: 11.5, rgb: full(ICE), em: 0.72, u0: 0.24, u1: 0.76, pattern: 'RIB', halo: 0.22, haloGain: 0.4, box: [27, 2, 41, 40] },
    { z0: 12.1, z1: 12.35, rgb: full(GOLD), em: 0.95, halo: 0.6, box: [2, 2, 41, 40] },
    // The far walls
    { z0: -9, z1: 13, rgb: [112, 176, 222], em: 0.55, u0: 0.42, u1: 0.58, halo: 0.42, haloGain: 0.55, every: 4, phase: 2 },
    { z0: 3.2, z1: 9.8, rgb: full(GOLD), em: 1, pattern: 'RIB', halo: 0.3, haloGain: 0.6, box: [20, 0, 24, 1], cells: [5, 8] },
  ],
  panels: [
    { on: 'FLOOR', pattern: 'SIGIL', x0: 19, y0: 17, x1: 25, y1: 23, every: [6, 6], rgb: full(GOLD), em: 0.8, glow: [3, 0.35] },
    { on: 'FLOOR', pattern: 'SIGIL', x0: 22, y0: 23, x1: 22, y1: 23, rgb: full(ICE), em: 0.95, glow: [3.4, 0.4] },
    { on: 'FLOOR', pattern: 'LINE_Y', x0: 21, y0: 29, x1: 21, y1: 40, rgb: [156, 118, 60], em: 0 },
    { on: 'FLOOR', pattern: 'LINE_Y', x0: 23, y0: 29, x1: 23, y1: 40, rgb: [156, 118, 60], em: 0 },
    { on: 'FLOOR', pattern: 'LINE_X', x0: 11, y0: 21, x1: 16, y1: 21, rgb: full(RED), em: 0.75 },
    { on: 'FLOOR', pattern: 'LINE_X', x0: 28, y0: 21, x1: 33, y1: 21, rgb: full(GOLD), em: 0.8 },
    { on: 'FLOOR', pattern: 'LINE_Y', x0: 22, y0: 3, x1: 22, y1: 14, rgb: full(ICE), em: 0.8 },
  ],
};

function dress09(layout: DungeonLayout): void {
  const hall = layout.megaLayers!['09-INTRO'];
  const core = layout.megaLayers!['09-A'];

  hall.look = LOOK_09_HALL;
  for (const row of NICHE_ROWS) {
    // A niche a side, a step up, with somebody standing in it
    for (const x of [19, 25]) {
      for (let y = row - 1; y <= row + 1; y++) {
        hall.grid[y][x] = 0;
        hall.floorH![y][x] = 0.24;
        hall.ceilH![y][x] = 5.7;
        hall.ceilTopH![y][x] = 99;
      }
    }
    for (const x of [18, 26]) hall.grid[row][x] = 7;
  }
  hall.scenery = (hall.scenery ?? []).filter((p) => !NICHE_ROWS.some((r) => Math.abs(p.y - r) <= 1));
  hall.scenery.push(
    ...deco('COLOSSUS', NICHE_ROWS.flatMap((r): Array<[number, number]> => [[19, r], [25, r]]), { scale: 0.56 }),
    ...deco('SIGIL_BANNER', [16, 24, 32].flatMap((y): Array<[number, number]> => [[20, y], [24, y]]), { z: 6.2, scale: 0.72 }),
    ...deco('VOTIVE_RACK', [[20, 38], [24, 38], [20, 25], [24, 25], [20, 17], [24, 17], [20, 9], [24, 9]]),
    ...deco('LIGHT_SHAFT', [[22, 32], [22, 24], [22, 16]], { tint: [0.5, 0.74, 0.88] })
  );
  hall.customLights = [
    ...(hall.customLights ?? []),
    ...NICHE_ROWS.flatMap((r) => [lamp(20.1, r + 0.5, GOLD, 3.4, 0.6), lamp(24.9, r + 0.5, GOLD, 3.4, 0.6)]),
    lamp(22.5, 7.5, [0.8, 0.96, 1], 9, 0.7),
  ];

  core.look = LOOK_09_CORE;
  // Vault ribs from buttress to buttress, over the nave and over the way out
  span(core, 17, 36, 12, 1, 10.4, 11.6);
  span(core, 17, 30, 12, 1, 10.4, 11.6);
  span(core, 15, 13, 16, 1, 10.4, 11.6);
  span(core, 17, 6, 12, 1, 10.4, 11.6);
  for (const [x, y] of [[4, 30], [38, 30], [4, 10], [38, 10]] as const) raise(core, x, y, 2, 2, 17);
  for (const [x, y] of [[12, 40], [31, 40], [5, 38], [37, 38]] as const) raise(core, x, y, 2, 2, 13);
  // Low plinths off the causeway carry the first two watchers
  core.scenery?.push(
    ...deco('COLOSSUS', [[17, 33], [27, 33], [17, 9], [27, 9]], { z: -5, scale: 1.45 }),
    ...deco('COLOSSUS', [[12, 28], [32, 28], [12, 16], [32, 16]], { z: -6.5, scale: 1.8 }),
    ...deco('SIGIL_BANNER', [[18, 36], [26, 36], [18, 30], [26, 30]], { z: 10.4, scale: 1.25 }),
    ...deco('VOTIVE_RACK', [[20, 39], [24, 39], [20, 34], [24, 34], [20, 30], [24, 30], [9, 18], [9, 24]]),
    ...deco('LIGHT_SHAFT', [[22, 24]], { z: 15, scale: 1.5, tint: [0.55, 0.8, 0.92] }),
    ...deco('LIGHT_SHAFT', [[17, 17], [27, 17], [17, 25], [27, 25]], { z: 13, tint: [0.8, 0.62, 0.34] }),
    ...deco('LIGHT_SHAFT', [[22, 4]], { z: 12, tint: [0.5, 0.74, 0.86] }),
    ...deco('VOID_SHARD', [[14, 26]], { z: 2.6, scale: 1.1 }),
    ...deco('VOID_SHARD', [[31, 24]], { z: 5.4, scale: 1.3 }),
    ...deco('VOID_SHARD', [[13, 9]], { z: 4.2, scale: 1.2 }),
    ...deco('VOID_SHARD', [[33, 33]], { z: 1.2, scale: 1.4 })
  );
  core.customLights = [
    ...(core.customLights ?? []).map((l) => ({ ...l, intensity: l.intensity * 0.62 })),
    lamp(22.5, 23.5, [0.8, 0.96, 1], 10, 0.6, 'PULSE'),
    lamp(22.5, 36.5, ICE, 9, 0.55),
    lamp(22.5, 31, GOLD, 6, 0.4),
    lamp(17, 33, ICE, 6, 0.6),
    lamp(28, 33, ICE, 6, 0.6),
    lamp(22.5, 10, ICE, 8, 0.6),
    lamp(12, 22, RED, 6, 0.5),
    lamp(32, 22, GOLD, 6, 0.55),
  ];
}

const DRESS: Record<number, (layout: DungeonLayout) => void> = {
  0: dress00,
  1: dress01,
  2: dress02,
  3: dress03,
  4: dress04,
  5: dress05,
  9: dress09,
};

/** Dresses a freshly built sector in place. Sectors 06 to 08 have no look yet and pass through untouched. */
export function dressMegaSector(layout: DungeonLayout, depth: number): DungeonLayout {
  DRESS[depth]?.(layout);
  const start = layout.megaLayerId ? layout.megaLayers?.[layout.megaLayerId] : undefined;
  if (start) layout.scenery = start.scenery;
  return layout;
}
