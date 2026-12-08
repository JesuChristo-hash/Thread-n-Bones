const fs = require('fs');

function patchFile(filePath, replacements) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const { name, find, replace } of replacements) {
    if (!src.includes(find)) {
      throw new Error(`[${filePath}] Anchor not found: ${name}`);
    }
    src = src.replace(find, replace);
  }
  fs.writeFileSync(filePath, src, 'utf8');
  console.log(`OK: ${filePath}`);
}

// 1. dungeonLayouts.ts — bump isSolidDungeonTile to include tile 10 + add getMegaCombatTestRange()
patchFile('src/data/dungeonLayouts.ts', [
  {
    name: 'isSolidDungeonTile include tile 10',
    find: `export function isSolidDungeonTile(code: number): boolean {
  return code === 1 || (code >= 4 && code <= 9);
}`,
    replace: `export function isSolidDungeonTile(code: number): boolean {
  return code === 1 || (code >= 4 && code <= 10);
}`,
  },
  {
    name: 'append getMegaCombatTestRange',
    find: `  return {
    id: \`maze-\${seedKey}\`,
    title,
    subtitle: \`Act \${act} · \${biome} Threshold\`,
    mode: 'NODE_MAZE',
    biome,
    act,
    grid,
    start: { x: startX, y: startY, dir: startDir },
    exit: { x: exitX, y: exitY, label: 'ASCEND TO SURFACE' },
    inscriptions,
    entitySlots,
    shrines,
    scenery,
  };
}`,
    replace: `  return {
    id: \`maze-\${seedKey}\`,
    title,
    subtitle: \`Act \${act} · \${biome} Threshold\`,
    mode: 'NODE_MAZE',
    biome,
    act,
    grid,
    start: { x: startX, y: startY, dir: startDir },
    exit: { x: exitX, y: exitY, label: 'ASCEND TO SURFACE' },
    inscriptions,
    entitySlots,
    shrines,
    scenery,
  };
}

export function getMegaCombatTestRange(): DungeonLayout {
  const S = 32;
  const g: number[][] = Array.from({ length: S }, () => Array(S).fill(0));
  const fH: number[][] = Array.from({ length: S }, () => Array(S).fill(0));
  const cH: number[][] = Array.from({ length: S }, () => Array(S).fill(99));
  const wH: number[][] = Array.from({ length: S }, () => Array(S).fill(0));

  // Perimeter containment walls
  for (let i = 0; i < S; i++) {
    g[0][i] = 1;
    g[S - 1][i] = 1;
    g[i][0] = 1;
    g[i][S - 1] = 1;
  }

  // Spawn bay divider baffle (keeps initial sightlines clean until stepping forward)
  for (let x = 11; x <= 21; x++) {
    if (x >= 14 && x <= 18) continue;
    g[24][x] = 1;
  }
  // Distinct cyan Arc-Lance Locker (tile 10) & Target Reset Console (tile 6)
  g[24][13] = 10;
  g[24][19] = 6;

  // West Cover Lane: staggered pillars for LOS & projectile dodging
  const pillars: [number, number][] = [
    [7, 19], [8, 19],
    [11, 17], [12, 17],
    [7, 14], [8, 14],
    [11, 12], [12, 12],
  ];
  for (const [px, py] of pillars) {
    g[py][px] = 1;
    wH[py][px] = 1.4;
  }

  // East Void Trench (-12m chasm) with a 2-tile bridge at y=15..16
  for (let y = 12; y <= 20; y++) {
    for (let x = 19; x <= 26; x++) {
      if (y === 15 || y === 16) {
        fH[y][x] = 0; // Catwalk bridge
      } else {
        fH[y][x] = -12; // Void pit (Specimens stop here; Constructs hover across)
      }
    }
  }

  // North Ballistic Lane backstop pillars
  g[6][10] = 1;
  g[6][22] = 1;

  return {
    id: 'mega-combat-test-range',
    title: 'DEV // COMBAT TEST RANGE',
    subtitle: 'Isolated Ballistics, Cover & Void-Nav Sandbox',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    grid: g,
    floorH: fH,
    ceilH: cH,
    wallH: wH,
    start: { x: 16, y: 27, dir: 0 },
    ascentStart: { x: 16, y: 27, dir: 0 },
    exit: { x: 16, y: 30, label: 'EXIT COMBAT TEST RANGE' },
    inscriptions: [],
    entitySlots: [],
    shrines: [],
    scenery: [
      { x: 10, y: 22, kind: 'SIGNAL_PYLON' },
      { x: 22, y: 22, kind: 'SIGNAL_PYLON' },
      { x: 16, y: 11, kind: 'CONDUIT_STACK' },
    ],
    wrapAround: false,
    megastructure: true,
    megaDepth: -1,
    megaStyle: 'GALLERY',
    stalkerProfile: 'PASSIVE',
    terminals: [
      {
        id: 'term-range-lance',
        x: 13,
        y: 24,
        label: 'ARC-LANCE LOCKER // TEST ISSUE',
        header: 'BALLISTICS RANGE // WEAPON LOCKER',
        kind: 'WEAPON_CACHE',
        entries: [
          {
            stamp: 'DEV // RANGE-01',
            lines: [
              'Arc-Lance Mk-IV issued locally (story save untouched).',
              'West lane: pillar cover + Specimen melee test.',
              'East trench: -12m void pit + bridge + hovering Construct.',
              '4.5s grace window active before targets engage.',
            ],
          },
        ],
      },
      {
        id: 'term-range-respawn',
        x: 19,
        y: 24,
        label: 'RANGE CONSOLE // RESET TARGETS',
        header: 'BALLISTICS RANGE // TARGET CONTROLLER',
        kind: 'LOG',
        entries: [
          {
            stamp: 'DEV // RESET',
            lines: [
              'All 4 range targets respawned at full HP.',
              'Suit Integrity restored to 100% and capacitor recharged.',
            ],
          },
        ],
      },
    ],
    bulkheads: [],
  };
}`,
  },
]);

// 2. FirstPersonTestScreen.tsx — isolate Combat Test Range, wire [N] modal & Antigravity harness
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'import getMegaCombatTestRange',
    find: `  getMegastructureSector,`,
    replace: `  getMegastructureSector,
  getMegaCombatTestRange,`,
  },
  {
    name: 'resolveBiomeConfig test range branch',
    find: `function resolveBiomeConfig(layout: DungeonLayout, bossKey?: ActBossType): BiomeVisualConfig {
  if (layout.megastructure) {
    const depth = layout.megaDepth ?? 0;`,
    replace: `function resolveBiomeConfig(layout: DungeonLayout, bossKey?: ActBossType): BiomeVisualConfig {
  if (layout.megastructure) {
    if (layout.id === 'mega-combat-test-range') {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-test-range',
        label: 'DEV // COMBAT TEST RANGE',
        megaStyle: 'GALLERY',
        wallHeightScale: 6.4,
        megaFogDensity: 0.055,
        ceilTop: '#0a0f16',
        ceilBottom: '#232c38',
      };
    }
    const depth = layout.megaDepth ?? 0;`,
  },
  {
    name: 'combatRangeActive and rangeArmed state',
    find: `  const [showDepthSelector, setShowDepthSelector] = useState<boolean>(false);`,
    replace: `  const [showDepthSelector, setShowDepthSelector] = useState<boolean>(false);
  const [combatRangeActive, setCombatRangeActive] = useState<boolean>(false);
  const [rangeArmed, setRangeArmed] = useState<boolean>(true);
  const rangeArmedRef = useRef<boolean>(true);`,
  },
  {
    name: 'layout useMemo supports combatRangeActive',
    find: `    return getMegastructureSector(megaDepth);
  }, [mode, bossKey, seedKey, act, megaDepth]);`,
    replace: `    if (combatRangeActive) return getMegaCombatTestRange();
    return getMegastructureSector(megaDepth);
  }, [mode, bossKey, seedKey, act, megaDepth, combatRangeActive]);`,
  },
  {
    name: 'skip onMegaDepthChange while in combat range',
    find: `  useEffect(() => {
    if (layout.megastructure && !simRef.current.exited) {
      onMegaDepthChange?.(megaDepth);
    }
  }, [layout.megastructure, megaDepth, onMegaDepthChange]);`,
    replace: `  useEffect(() => {
    if (layout.megastructure && !combatRangeActive && !simRef.current.exited) {
      onMegaDepthChange?.(megaDepth);
    }
  }, [layout.megastructure, combatRangeActive, megaDepth, onMegaDepthChange]);`,
  },
  {
    name: 'combatRangeActionsRef for harness without TDZ',
    find: `  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);`,
    replace: `  const combatRangeActionsRef = useRef<{
    enter: (armed?: boolean) => void;
    respawn: () => void;
    fire: () => void;
  }>({ enter: () => {}, respawn: () => {}, fire: () => {} });
  const megaEnemiesRef = useRef<FpsMegaEnemy[]>([]);`,
  },
  {
    name: 'expose combat telemetry and range controls on __megaDebugHarness',
    find: `        exited: simRef.current.exited,`,
    replace: `        exited: simRef.current.exited,
        combatRangeActive: layoutRef.current.id === 'mega-combat-test-range',
        combat: {
          hp: Math.round(megaCombatRef.current.hp),
          charge: megaWeaponRef.current.charge,
          weaponEquipped:
            layoutRef.current.id === 'mega-combat-test-range'
              ? rangeArmedRef.current
              : megaStoryRef.current.hasMegaWeapon,
          graceTimer: megaCombatRef.current.weaponGraceTimer,
          enemies: megaEnemiesRef.current.map((e) => ({
            id: e.id,
            kind: e.kind,
            x: e.x,
            y: e.y,
            hp: e.hp,
            state: e.state,
          })),
          projectiles: megaProjectilesRef.current.map((p) => ({
            id: p.id,
            owner: p.owner,
            x: p.x,
            y: p.y,
            life: p.life,
          })),
        },`,
  },
  {
    name: 'harness methods for combat test range',
    find: `      /** Test-only: force stalker state (e.g. mid-chase / blackout) to verify OFF toggling leaves no stuck state. */`,
    replace: `      enterCombatRange: (armed = true) => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.enter(armed);
        return true;
      },
      respawnRangeEnemies: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.respawn();
        return true;
      },
      fireWeapon: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.fire();
        return true;
      },
      /** Test-only: force stalker state (e.g. mid-chase / blackout) to verify OFF toggling leaves no stuck state. */`,
  },
  {
    name: 'suppress GV_SECTOR_COMMS inside combat test range',
    find: `  useEffect(() => {
    if (layout.megastructure) {
      const line = GV_SECTOR_COMMS[megaDepth];
      if (line) pushGvComm(line, 7200);
    }
  }, [layout.megastructure, megaDepth, pushGvComm]);`,
    replace: `  useEffect(() => {
    if (layout.megastructure && layout.id !== 'mega-combat-test-range') {
      const line = GV_SECTOR_COMMS[megaDepth];
      if (line) pushGvComm(line, 7200);
    }
  }, [layout.megastructure, layout.id, megaDepth, pushGvComm]);`,
  },
  {
    name: 'seed enemies for mega-combat-test-range',
    find: `    const depth = ly.megaDepth ?? 0;
    const list: FpsMegaEnemy[] = [];
    if (depth === 2) {`,
    replace: `    const depth = ly.megaDepth ?? 0;
    const list: FpsMegaEnemy[] = [];
    if (ly.id === 'mega-combat-test-range') {
      list.push(
        { id: 'rng-spec-cover', kind: 'SPECIMEN', x: 9.5, y: 15.5, hp: 3, maxHp: 3, state: 'IDLE', hurtFlash: 0, animPhase: 0.1 },
        { id: 'rng-spec-void', kind: 'SPECIMEN', x: 27.5, y: 15.5, hp: 3, maxHp: 3, state: 'IDLE', hurtFlash: 0, animPhase: 1.2 },
        { id: 'rng-cons-void', kind: 'CONSTRUCT', x: 22.5, y: 13.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, animPhase: 0.7 },
        { id: 'rng-cons-lane', kind: 'CONSTRUCT', x: 16.5, y: 7.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, animPhase: 2.0 }
      );
    } else if (depth === 2) {`,
  },
  {
    name: 'fireMegaWeapon checks rangeArmed in test range',
    find: `    if (!layoutRef.current.megastructure) return;
    if (!megaStoryRef.current.hasMegaWeapon) return;`,
    replace: `    if (!layoutRef.current.megastructure) return;
    const isRange = layoutRef.current.id === 'mega-combat-test-range';
    if (!(isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)) return;`,
  },
  {
    name: 'keep stalker dormant by default in combat test range',
    find: `    seedMegaEnemiesForLayout(layout);
    if (layout.megastructure && stalkerEnabledRef.current) {`,
    replace: `    seedMegaEnemiesForLayout(layout);
    if (layout.megastructure && layout.id !== 'mega-combat-test-range' && stalkerEnabledRef.current) {`,
  },
  {
    name: 'jumpToMegaSector exits combat range + add enterCombatTestRange',
    find: `      if (clamped === megaDepth) {
        setSectorResetTick((v) => v + 1);
      } else {
        setMegaDepth(clamped);
      }
      showWhisper(\`DEBUG [N] // JUMPED TO SECTOR 0\${clamped} (\${spawnKind})\`, 2200, 'CRITICAL');
    },
    [megaDepth, showWhisper]
  );`,
    replace: `      setCombatRangeActive(false);
      if (clamped === megaDepth && !combatRangeActive) {
        setSectorResetTick((v) => v + 1);
      } else {
        setMegaDepth(clamped);
      }
      showWhisper(\`DEBUG [N] // JUMPED TO SECTOR 0\${clamped} (\${spawnKind})\`, 2200, 'CRITICAL');
    },
    [megaDepth, combatRangeActive, showWhisper]
  );

  const enterCombatTestRange = useCallback(
    (armed = true) => {
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      simRef.current.exited = false;
      setFloorTransition(null);
      setShowDepthSelector(false);
      pendingSpawnRef.current = { kind: 'START' };
      rangeArmedRef.current = armed;
      setRangeArmed(armed);
      megaWeaponRef.current.equipped = armed;
      megaWeaponRef.current.charge = 4;
      megaCombatRef.current.weaponGraceTimer = armed ? 2.5 : 0;
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
      if (combatRangeActive) {
        setSectorResetTick((v) => v + 1);
      } else {
        setCombatRangeActive(true);
      }
      showWhisper(
        armed
          ? 'DEV // COMBAT TEST RANGE (ARMED — 2.5s GRACE)'
          : 'DEV // COMBAT TEST RANGE (UNARMED — TEST LOCKER)',
        2400,
        'CRITICAL'
      );
    },
    [combatRangeActive, showWhisper]
  );

  useEffect(() => {
    combatRangeActionsRef.current = {
      enter: enterCombatTestRange,
      respawn: () => seedMegaEnemiesForLayout(layoutRef.current),
      fire: fireMegaWeapon,
    };
  }, [enterCombatTestRange, seedMegaEnemiesForLayout, fireMegaWeapon]);`,
  },
  {
    name: 'WEAPON_CACHE and Reset Console in test range do not touch story save',
    find: `      } else if (term.kind === 'WEAPON_CACHE' && !curStory.hasMegaWeapon) {`,
    replace: `      } else if (term.id === 'term-range-respawn') {
        seedMegaEnemiesForLayout(layoutRef.current);
        megaCombatRef.current.weaponGraceTimer = 2.5;
        showWhisper('RANGE TARGETS RESPAWNED // SUIT 100%', 2000, 'CRITICAL');
      } else if (term.id === 'term-range-lance') {
        rangeArmedRef.current = true;
        setRangeArmed(true);
        megaWeaponRef.current.equipped = true;
        megaWeaponRef.current.charge = 4;
        megaCombatRef.current.weaponGraceTimer = 4.5;
        try {
          ChiptuneAudio.playWeaponEquip?.();
        } catch {}
        showWhisper('TEST ARC-LANCE EQUIPPED // 4.5s GRACE WINDOW', 2800, 'CRITICAL');
      } else if (term.kind === 'WEAPON_CACHE' && !curStory.hasMegaWeapon) {`,
  },
  {
    name: 'F keybind checks rangeArmed in test range',
    find: `      if (k === 'f' && !e.repeat && layout.megastructure && megaStoryRef.current.hasMegaWeapon && !modalPausedRef.current) {`,
    replace: `      if (
        k === 'f' &&
        !e.repeat &&
        layout.megastructure &&
        (layout.id === 'mega-combat-test-range' ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon) &&
        !modalPausedRef.current
      ) {`,
  },
  {
    name: 'main loop equipped check supports test range',
    find: `          w.equipped = megaStoryRef.current.hasMegaWeapon;`,
    replace: `          const isRange = layout.id === 'mega-combat-test-range';
          const hasWeaponNow = isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon;
          w.equipped = hasWeaponNow;`,
  },
  {
    name: 'combatActive uses hasWeaponNow',
    find: `          const combatActive = !godhoodActive && megaStoryRef.current.hasMegaWeapon && c.weaponGraceTimer <= 0;`,
    replace: `          const combatActive = (!godhoodActive || isRange) && hasWeaponNow && c.weaponGraceTimer <= 0;`,
  },
  {
    name: 'renderDungeonFrame megaWeapon equipped supports test range',
    find: `            megaWeapon: layout.megastructure ? { ...megaWeaponRef.current, equipped: megaStoryRef.current.hasMegaWeapon } : null,`,
    replace: `            megaWeapon: layout.megastructure
              ? {
                  ...megaWeaponRef.current,
                  equipped:
                    layout.id === 'mega-combat-test-range'
                      ? rangeArmedRef.current
                      : megaStoryRef.current.hasMegaWeapon,
                }
              : null,`,
  },
  {
    name: 'pointerUp fire check supports test range',
    find: `      } else if (layout.megastructure && megaStoryRef.current.hasMegaWeapon) {`,
    replace: `      } else if (
        layout.megastructure &&
        (layout.id === 'mega-combat-test-range' ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)
      ) {`,
  },
  {
    name: 'combat HUD overlay supports test range',
    find: `      {isMega && megaStory.hasMegaWeapon && (`,
    replace: `      {isMega && (combatRangeActive ? rangeArmed : megaStory.hasMegaWeapon) && (`,
  },
  {
    name: 'add DEV COMBAT TEST RANGE card to [N] depth selector modal',
    find: `            <div className="mt-4 space-y-2 max-h-[72vh] overflow-y-auto pr-1">`,
    replace: `            <div className="mt-4 space-y-2 max-h-[72vh] overflow-y-auto pr-1">
              <div
                className={\`flex flex-wrap items-center justify-between gap-2 p-2.5 border \${
                  combatRangeActive
                    ? 'bg-[#0c1a24] border-[#38bdf8]'
                    : 'bg-[#090d12] border-[#1e293b] hover:border-[#38bdf8]/70'
                }\`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#38bdf8]">
                      DEV SANDBOX
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">
                      ISOLATED
                    </span>
                    {combatRangeActive && (
                      <span className="text-[9px] px-1.5 py-0.5 bg-[#082f49] border border-[#38bdf8] text-[#7dd3fc] uppercase font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                    COMBAT TEST RANGE // COVER, VOID & BALLISTICS
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => enterCombatTestRange(true)}
                    className="px-2.5 py-1.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.14em] text-[#e0f2fe] cursor-pointer transition-colors"
                  >
                    SPAWN: ARMED
                  </button>
                  <button
                    type="button"
                    onClick={() => enterCombatTestRange(false)}
                    className="px-2.5 py-1.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] hover:border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer transition-colors"
                  >
                    SPAWN: LOCKER TEST
                  </button>
                </div>
              </div>`,
  },
]);
