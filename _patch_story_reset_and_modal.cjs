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

// 1. megastructureLock.ts — add clearMegaRelaysState()
patchFile('src/utils/megastructureLock.ts', [
  {
    name: 'add clearMegaRelaysState',
    find: `export function resetMegaStoryState(): MegaStoryState {`,
    replace: `export function clearMegaRelaysState(): MegaStoryState {
  const cur = readMegaStoryState();
  const next: MegaStoryState = {
    ...cur,
    relaysUnlocked: {},
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LS_STORY_KEY, JSON.stringify(next));
    } catch {
      // ignore localStorage errors
    }
  }
  return next;
}

export function resetMegaStoryState(): MegaStoryState {`,
  },
]);

// 2. App.tsx — wire Reset Mega Story callback to DevMenuScreen
patchFile('src/App.tsx', [
  {
    name: 'import resetMegaStoryState',
    find: `  clearMegastructureLock,
} from './utils/megastructureLock';`,
    replace: `  clearMegastructureLock,
  resetMegaStoryState,
} from './utils/megastructureLock';`,
  },
  {
    name: 'add handleResetMegaStory callback',
    find: `  const devTriggerCombatRange = useCallback(() => {`,
    replace: `  const handleResetMegaStory = useCallback(() => {
    resetMegaStoryState();
    addLog('[DEV] Megastructure story reset (weapon/suit, Sector 03 relays, GV uplink, endings cleared).');
  }, [addLog]);

  const devTriggerCombatRange = useCallback(() => {`,
  },
  {
    name: 'pass onResetMegaStory to DevMenuScreen',
    find: `            onClearMegaLock={handleClearMegaLock}`,
    replace: `            onClearMegaLock={handleClearMegaLock}
            onResetMegaStory={handleResetMegaStory}`,
  },
]);

// 3. DevMenuScreen.tsx — add Reset Mega Story button in Megastructure Substructure section
patchFile('src/components/DevMenuScreen.tsx', [
  {
    name: 'DevMenuScreenProps onResetMegaStory',
    find: `  onClearMegaLock?: () => void;`,
    replace: `  onClearMegaLock?: () => void;
  onResetMegaStory?: () => void;`,
  },
  {
    name: 'destructure onResetMegaStory',
    find: `  onClearMegaLock,`,
    replace: `  onClearMegaLock,
  onResetMegaStory,`,
  },
  {
    name: 'render Reset Mega Story button',
    find: `                  {onClearMegaLock && (`,
    replace: `                  {onResetMegaStory && (
                    <button
                      type="button"
                      onClick={onResetMegaStory}
                      className="px-3 py-1.5 border text-[10px] font-mono font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer bg-[#1c140a] border-amber-500/70 hover:border-amber-300 text-amber-200"
                      title="Resets tb_mega_story_v1 (drops Arc-Lance/suit, re-locks Sector 03 relays, clears GV uplink & endings)"
                    >
                      Reset Mega Story
                    </button>
                  )}
                  {onClearMegaLock && (`,
  },
]);

// 4. FirstPersonTestScreen.tsx — granular story resets, harness hook, and responsive [N] modal
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'import clearMegaRelaysState & resetMegaStoryState',
    find: `import { readMegaStoryState, writeMegaStoryState, type MegaStoryState } from '../utils/megastructureLock';`,
    replace: `import {
  readMegaStoryState,
  writeMegaStoryState,
  clearMegaRelaysState,
  resetMegaStoryState,
  type MegaStoryState,
} from '../utils/megastructureLock';`,
  },
  {
    name: 'add resetStory to combatRangeActionsRef',
    find: `  const combatRangeActionsRef = useRef<{
    enter: (armed?: boolean) => void;
    respawn: () => void;
    fire: () => void;
  }>({ enter: () => {}, respawn: () => {}, fire: () => {} });`,
    replace: `  const combatRangeActionsRef = useRef<{
    enter: (armed?: boolean) => void;
    respawn: () => void;
    fire: () => void;
    resetStory: (scope?: 'RELAYS' | 'WEAPON' | 'FULL') => void;
  }>({ enter: () => {}, respawn: () => {}, fire: () => {}, resetStory: () => {} });`,
  },
  {
    name: 'expose story state in __megaDebugHarness.getState()',
    find: `        combatRangeActive: layoutRef.current.id === 'mega-combat-test-range',`,
    replace: `        combatRangeActive: layoutRef.current.id === 'mega-combat-test-range',
        story: {
          gvUploaded: megaStoryRef.current.gvUploaded,
          hasMegaWeapon: megaStoryRef.current.hasMegaWeapon,
          relaysCount: Object.values(megaStoryRef.current.relaysUnlocked || {}).filter(Boolean).length,
          relaysUnlocked: { ...(megaStoryRef.current.relaysUnlocked || {}) },
          megaEnding: megaStoryRef.current.megaEnding,
        },`,
  },
  {
    name: 'expose resetMegaStory on __megaDebugHarness',
    find: `      toggleFreezeEnemies: (force?: boolean) => {`,
    replace: `      resetMegaStory: (scope: 'RELAYS' | 'WEAPON' | 'FULL' = 'FULL') => {
        if (!megaDebugEnabledRef.current) return false;
        combatRangeActionsRef.current.resetStory(scope);
        return true;
      },
      toggleFreezeEnemies: (force?: boolean) => {`,
  },
  {
    name: 'add resetMegaStoryAction callback and bind to combatRangeActionsRef',
    find: `  useEffect(() => {
    combatRangeActionsRef.current = {
      enter: enterCombatTestRange,
      respawn: () => seedMegaEnemiesForLayout(layoutRef.current),
      fire: fireMegaWeapon,
    };
  }, [enterCombatTestRange, seedMegaEnemiesForLayout, fireMegaWeapon]);`,
    replace: `  const resetMegaStoryAction = useCallback(
    (scope: 'RELAYS' | 'WEAPON' | 'FULL' = 'FULL') => {
      if (scope === 'RELAYS') {
        const next = clearMegaRelaysState();
        megaStoryRef.current = next;
        setMegaStory(next);
        showWhisper('DEBUG // SECTOR 03 INTERLOCK RELAYS RESET', 2200, 'CRITICAL');
        return;
      }
      if (scope === 'WEAPON') {
        const next = writeMegaStoryState({ hasMegaWeapon: false });
        megaStoryRef.current = next;
        setMegaStory(next);
        rangeArmedRef.current = false;
        setRangeArmed(false);
        megaWeaponRef.current.equipped = false;
        megaWeaponRef.current.charge = 4;
        megaCombatRef.current.hp = 100;
        megaCombatRef.current.weaponGraceTimer = 0;
        megaProjectilesRef.current = [];
        showWhisper('DEBUG // SUIT & ARC-LANCE DROPPED', 2200, 'CRITICAL');
        return;
      }
      const next = resetMegaStoryState();
      megaStoryRef.current = next;
      setMegaStory(next);
      setGvInstallAnim(false);
      rangeArmedRef.current = false;
      setRangeArmed(false);
      megaWeaponRef.current.equipped = false;
      megaWeaponRef.current.charge = 4;
      megaCombatRef.current.hp = 100;
      megaCombatRef.current.weaponGraceTimer = 0;
      megaProjectilesRef.current = [];
      showWhisper('DEBUG // FULL MEGASTRUCTURE STORY RESET', 2400, 'CRITICAL');
    },
    [showWhisper]
  );

  useEffect(() => {
    combatRangeActionsRef.current = {
      enter: enterCombatTestRange,
      respawn: () => seedMegaEnemiesForLayout(layoutRef.current),
      fire: fireMegaWeapon,
      resetStory: resetMegaStoryAction,
    };
  }, [enterCombatTestRange, seedMegaEnemiesForLayout, fireMegaWeapon, resetMegaStoryAction]);`,
  },
  {
    name: 'make [N] modal scale cleanly with viewport and add Story Reset bar',
    find: `      {/* Megastructure Dev Depth Selector [N] Modal */}
      {isMega && (megaDebugEnabled || combatRangeActive) && showDepthSelector && (
        <div
          onClick={() => setShowDepthSelector(false)}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/82 flex items-center justify-center p-4 sm:p-6 font-mono select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#0a0e13] border border-[#334155] border-l-2 border-l-[#22d3ee] p-5 shadow-[0_0_32px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#1e293b] pb-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#22d3ee]">
                  DEBUG [N] // SUBSURFACE ELEVATOR OVERRIDE
                </div>
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-[#e2e8f0] mt-1">
                  MEGASTRUCTURE DEPTH SELECTOR
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDepthSelector(false)}
                className="px-3 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer"
              >
                [N / ESC] CLOSE
              </button>
            </div>

            <div className="mt-4 space-y-2 max-h-[72vh] overflow-y-auto pr-1">`,
    replace: `      {/* Megastructure Dev Depth Selector [N] Modal */}
      {isMega && (megaDebugEnabled || combatRangeActive) && showDepthSelector && (
        <div
          onClick={() => setShowDepthSelector(false)}
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/82 flex items-center justify-center p-2 sm:p-4 font-mono select-none overflow-hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-full flex flex-col bg-[#0a0e13] border border-[#334155] border-l-2 border-l-[#22d3ee] p-3 sm:p-4 shadow-[0_0_32px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#1e293b] pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#22d3ee]">
                  DEBUG [N] // SUBSURFACE ELEVATOR OVERRIDE
                </div>
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-[#e2e8f0] mt-0.5">
                  MEGASTRUCTURE DEPTH SELECTOR
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDepthSelector(false)}
                className="px-2.5 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer shrink-0"
              >
                [N / ESC] CLOSE
              </button>
            </div>

            <div className="shrink-0 mt-2.5 flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-[#090d12] border border-[#1e293b]">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#94a3b8]">
                STORY STATE // RELAYS:{' '}
                <span className="text-[#e2e8f0] font-bold">
                  {Object.values(megaStory.relaysUnlocked || {}).filter(Boolean).length}
                </span>
                {' · '}SUIT/LANCE:{' '}
                <span className={(combatRangeActive ? rangeArmed : megaStory.hasMegaWeapon) ? 'text-[#38bdf8] font-bold' : 'text-[#64748b]'}>
                  {(combatRangeActive ? rangeArmed : megaStory.hasMegaWeapon) ? 'EQUIPPED' : 'UNARMED'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('RELAYS')}
                  className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] hover:border-[#fbbf24] text-[10px] font-bold uppercase tracking-[0.12em] text-[#fde68a] cursor-pointer transition-colors"
                >
                  RESET S03 RELAYS
                </button>
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('WEAPON')}
                  className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] hover:border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.12em] text-[#bae6fd] cursor-pointer transition-colors"
                >
                  DROP SUIT &amp; WEAPON
                </button>
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('FULL')}
                  className="px-2 py-1 bg-[#241010] hover:bg-[#3f1d22] border border-[#ef4444]/70 hover:border-[#fca5a5] text-[10px] font-bold uppercase tracking-[0.12em] text-[#fecaca] cursor-pointer transition-colors"
                >
                  RESET FULL STORY
                </button>
              </div>
            </div>

            <div className="mt-3 flex-1 min-h-0 space-y-2 overflow-y-auto overscroll-contain pr-1">`,
  },
]);
