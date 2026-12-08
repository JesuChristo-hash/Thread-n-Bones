const fs = require('fs');

function patchFile(filePath, replacements) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const { name, find, replace } of replacements) {
    if (find instanceof RegExp) {
      if (!find.test(src)) {
        throw new Error(`[${filePath}] Regex anchor not found: ${name}`);
      }
      src = src.replace(find, replace);
    } else {
      if (!src.includes(find)) {
        throw new Error(`[${filePath}] Anchor not found: ${name}`);
      }
      src = src.replace(find, replace);
    }
  }
  fs.writeFileSync(filePath, src, 'utf8');
  console.log(`OK: ${filePath}`);
}

// 1. fpsRenderer.ts — baseAmbientOverride + proper eyeZ=0.5 enemy & projectile scale
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'FpsBiomeTheme baseAmbientOverride',
    find: `  megaFogDensity?: number;`,
    replace: `  megaFogDensity?: number;
  baseAmbientOverride?: number;`,
  },
  {
    name: 'apply baseAmbientOverride for bright test range',
    find: `  } else if (theme.megastructure) {
    lanR = 0.74;
    lanG = 0.83;
    lanB = 0.94;
    fogR = 23;
    fogG = 28;
    fogB = 34;
    baseAmbient = 0.21;
    fogDensity = theme.megaFogDensity ?? 0.105;`,
    replace: `  } else if (theme.megastructure) {
    const brightRange = (theme.baseAmbientOverride ?? 0) > 0.4;
    lanR = brightRange ? 0.96 : 0.74;
    lanG = brightRange ? 0.98 : 0.83;
    lanB = brightRange ? 1.0 : 0.94;
    fogR = brightRange ? 42 : 23;
    fogG = brightRange ? 48 : 28;
    fogB = brightRange ? 56 : 34;
    baseAmbient = theme.baseAmbientOverride ?? 0.21;
    fogDensity = theme.megaFogDensity ?? 0.105;`,
  },
  {
    name: 'rescale MEGA_ENEMY to eyeZ=0.5 world scale',
    find: `      const hoverZ =
        en.state === 'DEAD'
          ? 0
          : isConstruct
            ? 0.55 + Math.sin(en.animPhase * 2.4) * 0.14
            : Math.abs(Math.sin(en.animPhase * 3.1)) * 0.04;
      const flashBoost = en.hurtFlash > 0 ? 1 + en.hurtFlash * 1.8 : 1;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + hoverZ,
        isConstruct ? 1.05 : 1.12,
        isConstruct ? 1.65 : 2.25,`,
    replace: `      const hoverZ =
        en.state === 'DEAD'
          ? 0
          : isConstruct
            ? 0.22 + Math.sin(en.animPhase * 2.4) * 0.05
            : Math.abs(Math.sin(en.animPhase * 3.1)) * 0.015;
      const flashBoost = en.hurtFlash > 0 ? 1 + en.hurtFlash * 1.8 : 1;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + hoverZ,
        isConstruct ? 0.52 : 0.50,
        isConstruct ? 0.58 : 0.92,`,
  },
  {
    name: 'lower MEGA_PROJ to barrel/chest height (eyeZ=0.5)',
    find: `      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + 1.15,
        0.42,
        0.42,`,
    replace: `      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + 0.36,
        0.22,
        0.22,`,
  },
]);

// 2. App.tsx — dungeonSession.initialCombatRange + devTriggerCombatRange
patchFile('src/App.tsx', [
  {
    name: 'dungeonSession initialCombatRange field',
    find: `    initialMegaDepth?: number;
  } | null>(null);`,
    replace: `    initialMegaDepth?: number;
    initialCombatRange?: boolean;
  } | null>(null);`,
  },
  {
    name: 'devTriggerCombatRange callback',
    find: `  const devTriggerSandbox = useCallback(() => {
    enterMegastructure(0);
  }, [enterMegastructure]);`,
    replace: `  const devTriggerSandbox = useCallback(() => {
    enterMegastructure(0);
  }, [enterMegastructure]);

  const devTriggerCombatRange = useCallback(() => {
    setDungeonSession({
      mode: 'SANDBOX',
      initialMegaDepth: 0,
      initialCombatRange: true,
    });
    setScreen('FIRST_PERSON_TEST');
  }, []);`,
  },
  {
    name: 'pass devTriggerCombatRange to DevMenuScreen',
    find: `            devTriggerSandbox={devTriggerSandbox}`,
    replace: `            devTriggerSandbox={devTriggerSandbox}
            devTriggerCombatRange={devTriggerCombatRange}`,
  },
  {
    name: 'pass initialCombatRange to FirstPersonTestScreen',
    find: `            initialMegaDepth={dungeonSession?.initialMegaDepth}`,
    replace: `            initialMegaDepth={dungeonSession?.initialMegaDepth}
            initialCombatRange={dungeonSession?.initialCombatRange}`,
  },
]);

// 3. DevMenuScreen.tsx — dedicated Megastructure Substructure section + single Combat Test Range button
patchFile('src/components/DevMenuScreen.tsx', [
  {
    name: 'DevMenuScreenProps devTriggerCombatRange',
    find: `  devTriggerSandbox?: () => void;`,
    replace: `  devTriggerSandbox?: () => void;
  devTriggerCombatRange?: () => void;`,
  },
  {
    name: 'destructure devTriggerCombatRange',
    find: `  devTriggerSandbox,`,
    replace: `  devTriggerSandbox,
  devTriggerCombatRange,`,
  },
  {
    name: 'organize Megastructure section separate from Experimental Prototypes',
    find: `         <div className={panelCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-[#c49a5c] shrink-0" />
                  <div>
                    <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f3dfb8]">
                      Experimental Prototypes
                    </div>
                    <div className="text-[10.5px] text-[#9c92a8]">
                      Isolated side-venture testbeds outside the main run loop.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addLog('[DEV] Entering FPS Dungeon Sandbox (Test Chamber 00).');
                      if (devTriggerSandbox) {
                        devTriggerSandbox();
                      } else {
                        setScreen('FIRST_PERSON_TEST');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-[#121216] hover:bg-[#1d1c24] border border-[#7c7388]/80 hover:border-[#E3E3E3] text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-[#E3E3E3] transition-colors cursor-pointer"
                  >
                    FPS Dungeon Sandbox
                  </button>
                  {(['The Weaver', 'Zealot', 'The Begotten'] as const).map((bKey) => (
                    <button
                      key={bKey}
                      type="button"
                      onClick={() => {
                        addLog(\`[DEV] Testing Post-Boss Slab Gate → \${bKey}.\`);
                        devTriggerPostBossReveal?.(bKey);
                      }}
                      className="px-3 py-1.5 bg-[#1a0d10] hover:bg-[#2a1419] border border-[#b08749]/75 hover:border-[#f4d78b] text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f3dfb8] transition-colors cursor-pointer"
                    >
                      {bKey === 'The Weaver' ? 'Weaver Gate' : bKey === 'Zealot' ? 'Zealot Gate' : 'Begotten Gate'}
                    </button>
                  ))}
                  {setMegaDebugEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setMegaDebugEnabled((prev) => {
                          const next = !prev;
                          addLog(\`[DEV] Megastructure Debug Keybinds (J / U / N): \${next ? 'ENABLED' : 'DISABLED'}.\`);
                          return next;
                        });
                      }}
                      className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                        megaDebugEnabled
                          ? 'bg-[#0a1820] border-[#22d3ee] text-[#67e8f9]'
                          : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                      }\`}
                      title="Toggle [J] Boundaries, [U] Highlight Stalker, [N] Depth Selector inside FPS Megastructure"
                    >
                      {\`Mega Debug [J/U/N]: \${megaDebugEnabled ? 'ON' : 'OFF'}\`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isPerfOverlayEnabled();
                      setPerfOverlayEnabled(next);
                      setPerfOverlayUi(next);
                      addLog(\`[DEV] FPS perf overlay: \${next ? 'ENABLED' : 'DISABLED'} (also via ?perf=1).\`);
                    }}
                    className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                      perfOverlayUi
                        ? 'bg-[#0a2010] border-[#4ade80] text-[#86efac]'
                        : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                    }\`}
                    title="Show frame / JS / raycast / upload / blit / automap timings on the FPS view"
                  >
                    {\`Perf Overlay: \${perfOverlayUi ? 'ON' : 'OFF'}\`}
                  </button>
                  {setMegaStalkerEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setMegaStalkerEnabled((prev) => {
                          const next = !prev;
                          addLog(\`[DEV] Megastructure Stalker AI: \${next ? 'ENABLED' : 'DISABLED'}.\`);
                          return next;
                        });
                      }}
                      className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                        megaStalkerEnabled
                          ? 'bg-[#241010] border-[#f87171] text-[#fca5a5]'
                          : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                      }\`}
                      title="Enable or completely disable the Surveyor / Stalker AI, cues, and spawn inside FPS Megastructure"
                    >
                      {\`Mega Stalker: \${megaStalkerEnabled ? 'ON' : 'OFF'}\`}
                    </button>
                  )}
                  {onClearMegaLock && (
                    <button
                      type="button"
                      onClick={onClearMegaLock}
                      className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                        isMegastructureLocked
                          ? 'bg-[#241010] border-red-500/80 hover:border-red-300 text-red-200'
                          : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#64748b]'
                      }\`}
                      title="Wipes all 6 persistent Megastructure lock layers (localStorage, cookie, window.name, URL hash, IndexedDB, CacheStorage)"
                    >
                      {isMegastructureLocked ? 'Clear Mega Lock [ACTIVE]' : 'Mega Lock: Clear'}
                    </button>
                  )}
                </div>
              </div>`,
    replace: `         <div className={panelCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-[#38bdf8] shrink-0" />
                  <div>
                    <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#e0f2fe]">
                      Megastructure Substructure
                    </div>
                    <div className="text-[10.5px] text-[#94a3b8]">
                      FPS sector entry, isolated combat test range, AI toggles, and subsurface lock tools.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      addLog('[DEV] Entering Megastructure Substructure (Sector 00).');
                      if (devTriggerSandbox) {
                        devTriggerSandbox();
                      } else {
                        setScreen('FIRST_PERSON_TEST');
                      }
                    }}
                    className="px-3.5 py-1.5 bg-[#121216] hover:bg-[#1d1c24] border border-[#7c7388]/80 hover:border-[#E3E3E3] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#E3E3E3] transition-colors cursor-pointer"
                  >
                    Enter Megastructure (S00)
                  </button>
                  {devTriggerCombatRange && (
                    <button
                      type="button"
                      onClick={() => {
                        addLog('[DEV] Launching isolated Combat Test Range (unarmed, debug binds active).');
                        devTriggerCombatRange();
                      }}
                      className="px-3.5 py-1.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#e0f2fe] transition-colors cursor-pointer"
                      title="Launch bright isolated Combat Test Range unarmed (debug keys J/U/K/N auto-enabled)"
                    >
                      Combat Test Range
                    </button>
                  )}
                  {setMegaDebugEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setMegaDebugEnabled((prev) => {
                          const next = !prev;
                          addLog(\`[DEV] Megastructure Debug Keybinds (J / U / K / N): \${next ? 'ENABLED' : 'DISABLED'}.\`);
                          return next;
                        });
                      }}
                      className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                        megaDebugEnabled
                          ? 'bg-[#0a1820] border-[#22d3ee] text-[#67e8f9]'
                          : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                      }\`}
                      title="Toggle [J] Boundaries, [U] Highlight Stalker, [K] Freeze AI, [N] Depth Selector"
                    >
                      {\`Mega Debug [J/U/K/N]: \${megaDebugEnabled ? 'ON' : 'OFF'}\`}
                    </button>
                  )}
                  {setMegaStalkerEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setMegaStalkerEnabled((prev) => {
                          const next = !prev;
                          addLog(\`[DEV] Megastructure Stalker AI: \${next ? 'ENABLED' : 'DISABLED'}.\`);
                          return next;
                        });
                      }}
                      className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                        megaStalkerEnabled
                          ? 'bg-[#241010] border-[#f87171] text-[#fca5a5]'
                          : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                      }\`}
                      title="Enable or completely disable the Surveyor / Stalker AI, cues, and spawn inside FPS Megastructure"
                    >
                      {\`Mega Stalker: \${megaStalkerEnabled ? 'ON' : 'OFF'}\`}
                    </button>
                  )}
                  {onClearMegaLock && (
                    <button
                      type="button"
                      onClick={onClearMegaLock}
                      className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                        isMegastructureLocked
                          ? 'bg-[#241010] border-red-500/80 hover:border-red-300 text-red-200'
                          : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#64748b]'
                      }\`}
                      title="Wipes all 6 persistent Megastructure lock layers"
                    >
                      {isMegastructureLocked ? 'Clear Mega Lock [ACTIVE]' : 'Mega Lock: Clear'}
                    </button>
                  )}
                </div>
              </div>
            </div>

         <div className={panelCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="w-4 h-4 text-[#c49a5c] shrink-0" />
                  <div>
                    <div className="text-xs font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f3dfb8]">
                      Experimental Prototypes
                    </div>
                    <div className="text-[10.5px] text-[#9c92a8]">
                      Post-boss slab reveals, perf diagnostics, and side-venture testbeds.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(['The Weaver', 'Zealot', 'The Begotten'] as const).map((bKey) => (
                    <button
                      key={bKey}
                      type="button"
                      onClick={() => {
                        addLog(\`[DEV] Testing Post-Boss Slab Gate → \${bKey}.\`);
                        devTriggerPostBossReveal?.(bKey);
                      }}
                      className="px-3 py-1.5 bg-[#1a0d10] hover:bg-[#2a1419] border border-[#b08749]/75 hover:border-[#f4d78b] text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#f3dfb8] transition-colors cursor-pointer"
                    >
                      {bKey === 'The Weaver' ? 'Weaver Gate' : bKey === 'Zealot' ? 'Zealot Gate' : 'Begotten Gate'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isPerfOverlayEnabled();
                      setPerfOverlayEnabled(next);
                      setPerfOverlayUi(next);
                      addLog(\`[DEV] FPS perf overlay: \${next ? 'ENABLED' : 'DISABLED'} (also via ?perf=1).\`);
                    }}
                    className={\`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer \${
                      perfOverlayUi
                        ? 'bg-[#0a2010] border-[#4ade80] text-[#86efac]'
                        : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                    }\`}
                    title="Show frame / JS / raycast / upload / blit / automap timings on the FPS view"
                  >
                    {\`Perf Overlay: \${perfOverlayUi ? 'ON' : 'OFF'}\`}
                  </button>
                </div>
              </div>`,
  },
]);

// 4. FirstPersonTestScreen.tsx — initialCombatRange, bright biome, always unarmed, auto-debug, [K] freeze AI
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'FirstPersonTestScreenProps initialCombatRange',
    find: `  initialMegaDepth?: number;`,
    replace: `  initialMegaDepth?: number;
  initialCombatRange?: boolean;`,
  },
  {
    name: 'destructure initialCombatRange',
    find: `  initialMegaDepth,
  onMegaDepthChange,`,
    replace: `  initialMegaDepth,
  initialCombatRange = false,
  onMegaDepthChange,`,
  },
  {
    name: 'brighter biome lighting for Combat Test Range',
    find: `    if (layout.id === 'mega-combat-test-range') {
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
    }`,
    replace: `    if (layout.id === 'mega-combat-test-range') {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-test-range',
        label: 'DEV // COMBAT TEST RANGE',
        megaStyle: 'GALLERY',
        wallHeightScale: 6.4,
        megaFogDensity: 0.025,
        baseAmbientOverride: 0.62,
        ceilTop: '#16202c',
        ceilBottom: '#3c4c60',
      };
    }`,
  },
  {
    name: 'init combatRangeActive from initialCombatRange and always start unarmed',
    find: `  const [combatRangeActive, setCombatRangeActive] = useState<boolean>(false);
  const [rangeArmed, setRangeArmed] = useState<boolean>(true);
  const rangeArmedRef = useRef<boolean>(true);`,
    replace: `  const [combatRangeActive, setCombatRangeActive] = useState<boolean>(() => Boolean(initialCombatRange));
  const [rangeArmed, setRangeArmed] = useState<boolean>(false);
  const rangeArmedRef = useRef<boolean>(false);`,
  },
  {
    name: 'sync initialCombatRange on session change',
    find: `  useEffect(() => {
    setMegaDepth(mode === 'SANDBOX' ? Math.max(0, Math.min(5, Math.floor(initialMegaDepth ?? 0))) : 0);
  }, [mode, bossKey, seedKey, initialMegaDepth]);`,
    replace: `  useEffect(() => {
    setMegaDepth(mode === 'SANDBOX' ? Math.max(0, Math.min(5, Math.floor(initialMegaDepth ?? 0))) : 0);
    const useRange = mode === 'SANDBOX' && Boolean(initialCombatRange);
    setCombatRangeActive(useRange);
    if (useRange) {
      rangeArmedRef.current = false;
      setRangeArmed(false);
    }
  }, [mode, bossKey, seedKey, initialMegaDepth, initialCombatRange]);`,
  },
  {
    name: 'enable megaDebugEnabledRef automatically inside Combat Test Range',
    find: /megaDebugEnabledRef\.current\s*=\s*megaDebugEnabled;/,
    replace: `megaDebugEnabledRef.current = megaDebugEnabled || combatRangeActive;`,
  },
  {
    name: 'preserve debug flags when combatRangeActive is true',
    find: `  useEffect(() => {
    if (!megaDebugEnabled) {`,
    replace: `  useEffect(() => {
    if (!megaDebugEnabled && !combatRangeActive) {`,
  },
  {
    name: 'add combatRangeActive to megaDebugEnabled cleanup effect deps if single dep',
    find: `  }, [megaDebugEnabled]);`,
    replace: `  }, [megaDebugEnabled, combatRangeActive]);`,
  },
  {
    name: 'expose enemiesFrozen and toggleFreezeEnemies on __megaDebugHarness',
    find: `      enterCombatRange: (armed = true) => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.enter(armed);
        return true;
      },`,
    replace: `      enterCombatRange: () => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.enter(false);
        return true;
      },
      toggleFreezeEnemies: (force?: boolean) => {
        if (!megaDebugEnabledRef.current) return false;
        const nextVal = typeof force === 'boolean' ? force : !megaDebugFlagsRef.current.disableEnemies;
        const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
        megaDebugFlagsRef.current = next;
        setMegaDebugFlags(next);
        return nextVal;
      },`,
  },
  {
    name: 'enterCombatTestRange always starts unarmed',
    find: `  const enterCombatTestRange = useCallback(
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
  );`,
    replace: `  const enterCombatTestRange = useCallback(
    (_armed = false) => {
      for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
      transitionTimersRef.current = [];
      simRef.current.exited = false;
      setFloorTransition(null);
      setShowDepthSelector(false);
      pendingSpawnRef.current = { kind: 'START' };
      rangeArmedRef.current = false;
      setRangeArmed(false);
      megaWeaponRef.current.equipped = false;
      megaWeaponRef.current.charge = 4;
      megaCombatRef.current.weaponGraceTimer = 0;
      try {
        ChiptuneAudio.playBulkheadClunk?.();
      } catch {}
      if (combatRangeActive) {
        setSectorResetTick((v) => v + 1);
      } else {
        setCombatRangeActive(true);
      }
      showWhisper('DEV // COMBAT TEST RANGE — PICK UP ARC-LANCE AT LOCKER', 2800, 'CRITICAL');
    },
    [combatRangeActive, showWhisper]
  );`,
  },
  {
    name: 'wire [K] keybind to freeze enemy AI',
    find: `        if (k === 'u') {
          e.preventDefault();
          const nextVal = !megaDebugFlagsRef.current.highlightStalker;
          const next = { ...megaDebugFlagsRef.current, highlightStalker: nextVal };
          megaDebugFlagsRef.current = next;
          setMegaDebugFlags(next);
          showWhisper(\`DEBUG [U] // STALKER TRACKING \${nextVal ? 'ON' : 'OFF'}\`, 2000, 'CRITICAL');
          return;
        }`,
    replace: `        if (k === 'u') {
          e.preventDefault();
          const nextVal = !megaDebugFlagsRef.current.highlightStalker;
          const next = { ...megaDebugFlagsRef.current, highlightStalker: nextVal };
          megaDebugFlagsRef.current = next;
          setMegaDebugFlags(next);
          showWhisper(\`DEBUG [U] // STALKER TRACKING \${nextVal ? 'ON' : 'OFF'}\`, 2000, 'CRITICAL');
          return;
        }
        if (k === 'k') {
          e.preventDefault();
          const nextVal = !megaDebugFlagsRef.current.disableEnemies;
          const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
          megaDebugFlagsRef.current = next;
          setMegaDebugFlags(next);
          showWhisper(\`DEBUG [K] // ENEMY AI \${nextVal ? 'FROZEN' : 'ACTIVE'}\`, 2000, 'CRITICAL');
          return;
        }`,
  },
  {
    name: 'honor disableEnemies [K] freeze in enemy AI loop',
    find: `          const combatActive = (!godhoodActive || isRange) && hasWeaponNow && c.weaponGraceTimer <= 0;`,
    replace: `          const aiFrozen = Boolean(megaDebugFlagsRef.current.disableEnemies);
          const combatActive = (!godhoodActive || isRange) && hasWeaponNow && c.weaponGraceTimer <= 0 && !aiFrozen;`,
  },
  {
    name: 'clear TELEGRAPH state cleanly when AI is frozen',
    find: `            if (en.state === 'DEAD' || !combatActive) continue;`,
    replace: `            if (en.state === 'DEAD' || !combatActive) {
              if (aiFrozen && en.state === 'TELEGRAPH') en.state = 'ALERT';
              continue;
            }`,
  },
  {
    name: 'allow [N] modal inside Combat Test Range automatically',
    find: `      {isMega && megaDebugEnabled && showDepthSelector && (`,
    replace: `      {isMega && (megaDebugEnabled || combatRangeActive) && showDepthSelector && (`,
  },
  {
    name: 'single unarmed button in [N] modal for Combat Test Range',
    find: `                <div className="flex items-center gap-1.5 shrink-0">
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
                </div>`,
    replace: `                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => enterCombatTestRange(false)}
                    className="px-2.5 py-1.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.14em] text-[#e0f2fe] cursor-pointer transition-colors"
                  >
                    ENTER TEST RANGE
                  </button>
                </div>`,
  },
]);
