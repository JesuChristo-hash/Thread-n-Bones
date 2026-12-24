function tintOverlayTokens(
  pal: Record<string, string>,
  dark: string,
  mid: string,
  bright: string,
  accent: string
): void {
  pal['w'] = dark;
  pal['P'] = dark;
  pal['W'] = mid;
  pal['p'] = mid;
  pal['G'] = accent;
  pal['A'] = accent;
  pal['V'] = accent;
  pal['E'] = accent;
  pal['H'] = bright;
  pal['Y'] = bright;
}

export function resolveActorVisual(actor: ActorSpriteInput): ResolvedActorVisual {
  const spriteId = resolveActorSpriteId(actor);
  const def = ACTOR_SPRITES[spriteId];
  const isPilgrim = isPilgrimActor(actor);
  const flags = getOverlayFlags(actor, isPilgrim);
  const status = getStatusKey(actor, spriteId);
  const cacheKey = `${spriteId}|${flags.join(',')}|${status}`;

  const rows = def.grid.map((line) => line.split(''));
  const pal: Record<string, string> = {
    0: ACTOR_INK_COLOR,
    1: def.palette[1],
    2: def.palette[2],
    3: def.palette[3],
    4: def.palette[4],
    5: def.palette[5] ?? def.palette[4],
    H: '#f5f0e1', // horns / bone
    W: '#a78bfa', // salt wing pinion highlight
    w: '#4c1d95', // salt wing membrane shadow
    P: '#2d5a3c', // chitin carapace plate
    p: '#6ee7b7', // chitin carapace bevel
    A: '#a3e635', // corrosive acid vent / sprout
    G: '#5eead4', // gills / bio-reactor teal
    Y: '#fef08a', // lantern eyes / radiant gold
    V: '#38bdf8', // chrome optic / arcology visor
    E: '#e879f9', // esper / faraday / legendary crown
  };

  const hasFlag = (f: string) => flags.includes(f);

  // Morphotype silhouettes
  if (hasFlag('morph:esper')) {
    for (const [r, c, ch] of [
      [0, 5, 'E'], [0, 6, '3'], [0, 7, 'E'], [0, 8, '3'], [0, 9, 'E'],
      [2, 7, 'E'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
    for (const [r, c] of [[1, 4], [1, 10], [2, 3], [2, 11]] as const) {
      setCell(rows, r, c, 'E', true);
    }
  } else if (hasFlag('morph:chimera')) {
    for (const [r, c, ch] of [
      [0, 4, 'H'], [1, 3, 'H'],
      [5, 1, 'H'], [6, 0, 'H'], [7, 1, '2'], [8, 0, 'H'], [9, 1, '2'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }

  // Player Mutation Overlays — silhouette-breaking geometry keyed to the locked 3/4 frame
  if (hasFlag('m:wings')) {
    // Sweeping back-left pinion (outer edge forces through so gear never clips it)
    for (const [r, c, ch, emptyOnly] of [
      [2, 0, 'W', false], [2, 1, 'W', false], [3, 0, 'W', false], [3, 1, 'w', false],
      [3, 2, 'W', true], [4, 0, 'w', false], [4, 1, 'w', false], [4, 2, 'w', true],
      [5, 0, 'W', true], [5, 1, 'w', true], [5, 2, 'w', true],
      [6, 1, 'w', true], [6, 2, 'w', true], [7, 1, 'W', true], [7, 2, 'w', true],
      // Sweeping right pinion tucked behind forward weapon
      [2, 14, 'W', true], [2, 15, 'W', true], [3, 13, 'W', true], [3, 14, 'w', true], [3, 15, 'W', true],
      [4, 13, 'w', true], [4, 14, 'w', true], [4, 15, 'w', true],
      [5, 13, 'w', true], [5, 14, 'W', true], [6, 13, 'w', true], [6, 14, 'w', true],
    ] as const) {
      setCell(rows, r, c, ch, emptyOnly);
    }
  }
  if (hasFlag('m:horns')) {
    for (const [r, c, ch] of [
      [0, 3, 'H'], [0, 4, 'H'], [1, 4, 'H'], [2, 5, 'H'],
      [0, 10, 'H'], [0, 11, 'H'], [1, 10, 'H'], [2, 9, 'H'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }
  if (hasFlag('m:two_headed')) {
    for (const [r, c, ch, emptyOnly] of [
      [2, 2, '2', false], [2, 3, '3', false],
      [3, 1, '3', false], [3, 2, '4', false], [3, 3, '3', false],
      [4, 2, '3', false], [4, 3, '2', false],
      [5, 3, '2', true],
    ] as const) {
      setCell(rows, r, c, ch, emptyOnly);
    }
  }
  if (hasFlag('m:multiple_arms')) {
    for (const [r, c, ch, emptyOnly] of [
      [9, 3, '2', true], [10, 2, '3', false], [10, 1, '3', false], [11, 0, '3', false], [11, 1, '4', false],
      [9, 11, '2', true], [10, 12, '3', false], [10, 13, '3', false], [11, 14, '3', false], [11, 13, '4', false],
    ] as const) {
      setCell(rows, r, c, ch, emptyOnly);
    }
  }
  if (hasFlag('m:carapace')) {
    for (const [r, c, ch] of [
      [5, 3, 'p'], [5, 4, 'p'], [6, 3, 'P'], [6, 4, 'p'],
      [5, 9, 'p'], [5, 10, 'p'], [6, 9, 'P'],
      [6, 6, 'p'], [6, 7, 'p'],
      [7, 5, 'P'], [7, 6, 'p'], [7, 7, 'P'], [7, 8, 'P'],
      [8, 6, 'P'], [8, 7, 'p'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }
  if (hasFlag('m:prehensile_tail')) {
    // Sweeps behind the 3/4-right stance on the left flank, clear of forward weapons
    for (const [r, c, ch, emptyOnly] of [
      [11, 3, '2', true], [12, 2, '2', false], [13, 1, '2', false],
      [14, 0, '3', false], [13, 0, '3', false], [12, 0, '3', false], [11, 1, '4', false],
    ] as const) {
      setCell(rows, r, c, ch, emptyOnly);
    }
  }
  if (hasFlag('m:multiple_legs')) {
    for (const [r, c, ch, emptyOnly] of [
      [12, 2, '2', true], [13, 1, '3', false], [14, 1, '3', false],
      [15, 0, '3', false], [16, 0, '3', false], [17, 0, '2', false],
      [12, 12, '2', true], [13, 13, '3', false], [14, 13, '3', false],
      [15, 14, '3', false], [16, 14, '3', false], [17, 14, '2', false], [17, 15, '2', false],
    ] as const) {
      setCell(rows, r, c, ch, emptyOnly);
    }
  }
  if (hasFlag('m:brine_gills')) {
    for (const [r, c, ch] of [
      [3, 3, 'G'], [4, 2, 'G'], [4, 3, 'V'], [5, 3, 'G'],
      [4, 10, 'V'], [4, 11, 'G'], [5, 10, 'G'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }
  if (hasFlag('m:lantern_eyes')) {
    for (let r = 2; r <= 4; r++) {
      for (let c = 5; c <= 10; c++) {
        if (rows[r][c] === '4') rows[r][c] = 'Y';
      }
    }
    setCell(rows, 3, 8, 'Y', false);
    setCell(rows, 3, 9, 'Y', false);
    setCell(rows, 3, 10, 'Y', true);
    setCell(rows, 3, 11, 'Y', true);
    setCell(rows, 2, 11, 'Y', true);
  }
  if (hasFlag('m:ember_blood')) {
    pal['4'] = '#fb923c';
    pal['5'] = '#fde047';
    setCell(rows, 7, 6, '4', false);
    for (const [r, c, ch] of [
      [1, 3, 'Y'], [4, 12, '4'], [7, 4, '4'], [8, 9, 'Y'], [10, 4, '4'],
    ] as const) {
      setCell(rows, r, c, ch, true);
    }
  }
  if (hasFlag('m:photosynthetic_skin')) {
    pal['2'] = '#4ade80';
    pal['3'] = '#d9f99d';
    setCell(rows, 0, 7, 'A', true);
    setCell(rows, 0, 8, '2', true);
    setCell(rows, 5, 4, 'A', false);
  }
  if (hasFlag('m:cryo_glands')) {
    for (const [r, c, ch] of [
      [4, 2, '3'], [5, 2, 'V'], [5, 3, '3'], [6, 2, 'V'],
      [4, 11, '3'], [5, 10, 'V'], [6, 10, 'V'], [7, 10, '3'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }
  if (hasFlag('m:corrosive_gas')) {
    setCell(rows, 7, 7, 'A', false);
    for (const [r, c, ch] of [
      [6, 1, 'A'], [7, 0, 'p'], [8, 1, 'A'], [9, 2, 'p'],
      [6, 12, 'p'], [7, 13, 'A'], [8, 12, 'p'], [9, 13, 'A'],
    ] as const) {
      setCell(rows, r, c, ch, true);
    }
  }

  // True Kin Cybernetic Overlays
  if (hasFlag('c:nocturnal_thermograph')) {
    pal['V'] = '#fb923c';
    for (const c of [6, 7, 8, 9]) setCell(rows, 3, c, 'V', false);
    setCell(rows, 3, 8, 'Y', false);
    setCell(rows, 2, 10, 'V', true);
  } else if (hasFlag('c:optical_bioscanner')) {
    pal['V'] = '#67e8f9';
    for (const c of [6, 7, 8, 9, 10]) setCell(rows, 3, c, 'V', false);
    setCell(rows, 2, 10, 'Y', false);
    setCell(rows, 4, 10, 'V', true);
  } else if (hasFlag('c:night_vision')) {
    pal['V'] = '#38bdf8';
    for (const c of [6, 7, 8, 9]) setCell(rows, 3, c, 'V', false);
    setCell(rows, 3, 7, '3', false);
  }
  if (hasFlag('c:biodynamic_power_plant')) {
    for (const [r, c, ch] of [
      [6, 5, '0'], [6, 6, 'G'], [6, 7, '3'],
      [7, 5, '0'], [7, 6, 'G'], [7, 7, 'G'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
    setCell(rows, 6, 2, 'G', true);
    setCell(rows, 7, 2, 'V', true);
  }
  if (hasFlag('c:cranial_faraday_lattice')) {
    for (const [r, c, ch] of [
      [0, 4, 'E'], [0, 5, '3'], [0, 6, '3'], [0, 7, '3'], [0, 8, '3'], [0, 9, '3'], [0, 10, 'E'],
      [1, 4, '3'], [1, 10, '3'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }
  if (hasFlag('c:equipment_rack')) {
    for (const [r, c, ch] of [
      [2, 1, 'V'], [2, 2, '3'], [3, 0, '3'], [4, 0, '3'],
      [5, 0, 'V'], [5, 1, '3'], [6, 1, '3'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }
  if (hasFlag('c:carbide_hand_bones')) {
    for (const [r, c, ch] of [
      [7, 1, '3'], [8, 1, 'V'], [8, 2, '3'],
      [7, 11, '3'], [8, 11, 'V'], [8, 12, '3'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }
  if (hasFlag('c:hydraulic_treads')) {
    for (let r = 16; r <= 18; r++) {
      for (let c = 1; c <= 13; c++) setCell(rows, r, c, '.', false);
    }
    const treadRows: ReadonlyArray<readonly [number, string]> = [
      [16, '.3V311...113V3..'],
      [17, '.31313...31313..'],
      [18, '..131.....131...'],
    ];
    for (const [r, pattern] of treadRows) {
      for (let c = 0; c < ACTOR_GRID_W; c++) {
        if (pattern[c] !== '.') setCell(rows, r, c, pattern[c], false);
      }
    }
  }
  if (hasFlag('c:subdermal_aegis_weave')) {
    for (const [r, c, ch] of [
      [5, 4, '3'], [5, 9, 'V'], [6, 5, 'V'], [7, 7, '3'], [8, 6, 'V'],
      [12, 4, 'V'], [12, 10, 'V'], [14, 3, '3'], [14, 11, '3'],
    ] as const) {
      setCell(rows, r, c, ch, false);
    }
  }

  // Legendary Enemy Crown Accent
  if (hasFlag('legendary')) {
    setCell(rows, 0, 6, 'E', true);
    setCell(rows, 0, 9, 'E', true);
    setCell(rows, 1, 7, 'Y', true);
    setCell(rows, 1, 8, 'Y', true);
  }

  // Live Status Palette Treatments (includes overlay tokens so mutations tint cleanly)
  let alpha = 1;
  let scanlines = false;

  if (status === 'hit') {
    for (const k of Object.keys(pal)) {
      if (k !== '0') pal[k] = '#ffffff';
    }
    pal['0'] = '#cbd5e1';
  } else if (status === 'hologram') {
    pal['1'] = '#0284c7';
    pal['2'] = '#38bdf8';
    pal['3'] = '#e0f2fe';
    pal['4'] = '#67e8f9';
    pal['5'] = '#bae6fd';
    tintOverlayTokens(pal, '#0284c7', '#38bdf8', '#e0f2fe', '#67e8f9');
    alpha = 0.82;
    scanlines = true;
  } else if (status === 'frozen') {
    pal['1'] = '#0e7490';
    pal['2'] = '#22d3ee';
    pal['3'] = '#ecfeff';
    pal['4'] = '#67e8f9';
    pal['5'] = '#bae6fd';
    tintOverlayTokens(pal, '#0e7490', '#22d3ee', '#ecfeff', '#67e8f9');
  } else if (status === 'burning') {
    pal['1'] = '#9a3412';
    pal['2'] = '#fb923c';
    pal['3'] = '#fef08a';
    pal['4'] = '#ef4444';
    pal['5'] = '#facc15';
    tintOverlayTokens(pal, '#9a3412', '#fb923c', '#fef08a', '#ef4444');
  } else if (status === 'phased') {
    pal['1'] = '#6b21a8';
    pal['2'] = '#c084fc';
    pal['3'] = '#f5d0fe';
    pal['4'] = '#e879f9';
    tintOverlayTokens(pal, '#6b21a8', '#c084fc', '#f5d0fe', '#e879f9');
    alpha = 0.62;
  } else if (status === 'dormant') {
    pal['1'] = '#475569';
    pal['2'] = '#94a3b8';
    pal['3'] = '#cbd5e1';
    pal['4'] = '#e879f9';
    tintOverlayTokens(pal, '#475569', '#94a3b8', '#cbd5e1', '#94a3b8');
    alpha = 0.62;
  } else if (status === 'fugue') {
    pal['2'] = '#a78bfa';
    pal['4'] = '#22d3ee';
    tintOverlayTokens(pal, '#4c1d95', '#a78bfa', '#e0f2fe', '#22d3ee');
    alpha = 0.78;
    scanlines = true;
  } else if (status === 'glowcrust') {
    pal['2'] = '#a3e635';
    pal['3'] = '#ecfccb';
  }

  return {
    spriteId,
    grid: rows.map((r) => r.join('')),
    palette: pal,
    alpha,
    scanlines,
    cacheKey,
  };
}