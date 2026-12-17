import fs from 'node:fs';

function patchFile(filePath, ops) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let text = raw.replace(/\r\n/g, '\n');
  let changed = false;

  for (const { label, guard, anchor, replace } of ops) {
    if (guard && text.includes(guard)) {
      console.log(`[skip] ${filePath} :: ${label} (already applied)`);
      continue;
    }
    if (!text.includes(anchor)) {
      throw new Error(`Anchor not found in ${filePath} for "${label}"`);
    }
    text = text.replace(anchor, replace);
    changed = true;
    console.log(`[ok]   ${filePath} :: ${label}`);
  }

  if (changed) {
    fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
  }
}

// 1. src/data/gameData.tsx
patchFile('src/data/gameData.tsx', [
  {
    label: 'add SCRABBLE to ScreenState',
    guard: "'SCRABBLE'",
    anchor: "| 'BONE_STUD' | 'NACHT_COOP' | 'OCCULT_RTS' | 'CAVERNS_OF_TOB';",
    replace: "| 'BONE_STUD' | 'NACHT_COOP' | 'OCCULT_RTS' | 'CAVERNS_OF_TOB' | 'SCRABBLE';",
  },
]);

// 2. src/App.tsx
patchFile('src/App.tsx', [
  {
    label: 'lazy import ScrabbleScreen',
    guard: "import('./components/ScrabbleScreen')",
    anchor: "const CavernsOfTobScreen = React.lazy(() => import('./components/CavernsOfTobScreen'));",
    replace:
      "const CavernsOfTobScreen = React.lazy(() => import('./components/CavernsOfTobScreen'));\n" +
      "const ScrabbleScreen = React.lazy(() => import('./components/ScrabbleScreen'));",
  },
  {
    label: 'init ?tiles= room query param and initial screen',
    guard: 'initialScrabbleRoom',
    anchor: "const [screen, setScreenRaw] = useState<ScreenState>('SPLASH');",
    replace:
      "const [initialScrabbleRoom, setInitialScrabbleRoom] = useState<string | undefined>(() => {\n" +
      "    try {\n" +
      "      const code = new URLSearchParams(window.location.search).get('tiles')?.trim().toUpperCase();\n" +
      "      return code && code.length >= 4 ? code : undefined;\n" +
      "    } catch {\n" +
      "      return undefined;\n" +
      "    }\n" +
      "  });\n" +
      "  const [screen, setScreenRaw] = useState<ScreenState>(() => (initialScrabbleRoom ? 'SCRABBLE' : 'SPLASH'));",
  },
  {
    label: 'bypass run-check guard for SCRABBLE',
    guard: "screen === 'CAVERNS_OF_TOB' || screen === 'SCRABBLE' ||",
    anchor: "screen === 'CAVERNS_OF_TOB' ||",
    replace: "screen === 'CAVERNS_OF_TOB' || screen === 'SCRABBLE' ||",
  },
  {
    label: 'keep SCRABBLE quiet in track router',
    guard: "} else if (screen === 'SCRABBLE') {",
    anchor: "} else if (screen === 'CAVERNS_OF_TOB') {",
    replace:
      "} else if (screen === 'SCRABBLE') {\n" +
      "      // Leave board audio quiet so mobile sessions don't blast dungeon/battle tracks\n" +
      "    } else if (screen === 'CAVERNS_OF_TOB') {",
  },
  {
    label: 'exclude SCRABBLE from Escape pause menu',
    guard: "s.screen !== 'OCCULT_RTS' && s.screen !== 'SCRABBLE') {",
    anchor: "s.screen !== 'CAVERNS_OF_TOB' && s.screen !== 'BONE_STUD' && s.screen !== 'NACHT_COOP' && s.screen !== 'OCCULT_RTS') {",
    replace: "s.screen !== 'CAVERNS_OF_TOB' && s.screen !== 'BONE_STUD' && s.screen !== 'NACHT_COOP' && s.screen !== 'OCCULT_RTS' && s.screen !== 'SCRABBLE') {",
  },
  {
    label: 'exclude SCRABBLE from Tab deck modal',
    guard: "s.screen !== 'SCRABBLE' &&\n          s.screen !== 'GAME_OVER' &&",
    anchor: "s.screen !== 'CAVERNS_OF_TOB' &&\n          s.screen !== 'GAME_OVER' &&",
    replace: "s.screen !== 'CAVERNS_OF_TOB' &&\n          s.screen !== 'SCRABBLE' &&\n          s.screen !== 'GAME_OVER' &&",
  },
  {
    label: 'render ScrabbleScreen',
    guard: "{screen === 'SCRABBLE' && (",
    anchor:
      "      {screen === 'CAVERNS_OF_TOB' && (\n" +
      "        <React.Suspense fallback={null}>\n" +
      "          <CavernsOfTobScreen onExit={() => setScreen('SPLASH')} />\n" +
      "        </React.Suspense>\n" +
      "      )}",
    replace:
      "      {screen === 'CAVERNS_OF_TOB' && (\n" +
      "        <React.Suspense fallback={null}>\n" +
      "          <CavernsOfTobScreen onExit={() => setScreen('SPLASH')} />\n" +
      "        </React.Suspense>\n" +
      "      )}\n\n" +
      "      {screen === 'SCRABBLE' && (\n" +
      "        <React.Suspense fallback={null}>\n" +
      "          <ScrabbleScreen\n" +
      "            initialRoomCode={initialScrabbleRoom}\n" +
      "            onExit={() => {\n" +
      "              setInitialScrabbleRoom(undefined);\n" +
      "              setScreen('SPLASH');\n" +
      "            }}\n" +
      "          />\n" +
      "        </React.Suspense>\n" +
      "      )}",
  },
]);

// 3. src/components/SplashScreen.tsx
patchFile('src/components/SplashScreen.tsx', [
  {
    label: 'add triggerSecretScrabble callback',
    guard: 'triggerSecretScrabble',
    anchor:
      "  const triggerSecretCavernsOfTob = React.useCallback(() => {\n" +
      "    try { playSound('stone_move'); } catch {}\n" +
      "    setAudioEnabled(true);\n" +
      "    setScreen('CAVERNS_OF_TOB');\n" +
      "  }, [setAudioEnabled, setScreen]);",
    replace:
      "  const triggerSecretCavernsOfTob = React.useCallback(() => {\n" +
      "    try { playSound('stone_move'); } catch {}\n" +
      "    setAudioEnabled(true);\n" +
      "    setScreen('CAVERNS_OF_TOB');\n" +
      "  }, [setAudioEnabled, setScreen]);\n" +
      "  const triggerSecretScrabble = React.useCallback(() => {\n" +
      "    try { playSound('bone'); } catch {}\n" +
      "    setScreen('SCRABBLE');\n" +
      "  }, [setScreen]);",
  },
  {
    label: 'add top-left Bone & Tile button',
    guard: 'Subtle Top-Left Bone & Tile (Scrabble) Entry',
    anchor: '  {/* Persistent Discord Link (Cryptographically Gated) */}',
    replace:
      '  {/* Subtle Top-Left Bone & Tile (Scrabble) Entry */}\n' +
      '  <button\n' +
      '    type="button"\n' +
      '    onClick={(e) => { e.stopPropagation(); triggerSecretScrabble(); }}\n' +
      '    title="Bone & Tile"\n' +
      '    aria-label="Open Bone & Tile"\n' +
      '    className="fixed top-4 left-4 sm:top-6 sm:left-6 z-50 w-9 h-9 sm:w-10 sm:h-10 rounded-[3px] bg-stone-950/60 hover:bg-stone-900/90 border border-stone-700/50 hover:border-amber-500/70 text-stone-400/75 hover:text-amber-200 flex items-center justify-center opacity-55 hover:opacity-100 active:scale-95 transition-all cursor-pointer select-none shadow-[0_2px_10px_rgba(0,0,0,0.65)]"\n' +
      '  >\n' +
      '    <span className="font-serif font-bold text-sm sm:text-base leading-none">B</span>\n' +
      '    <span className="absolute bottom-0.5 right-1 font-mono text-[8px] font-bold leading-none opacity-80">3</span>\n' +
      '  </button>\n\n' +
      '  {/* Persistent Discord Link (Cryptographically Gated) */}',
  },
]);

// 4. src/components/DevMenuScreen.tsx
patchFile('src/components/DevMenuScreen.tsx', [
  {
    label: 'add Bone & Tile launcher button',
    guard: "setScreen('SCRABBLE')",
    anchor:
      "                    Caverns of Tob\n" +
      "                  </button>",
    replace:
      "                    Caverns of Tob\n" +
      "                  </button>\n" +
      "                  <button\n" +
      "                    type=\"button\"\n" +
      "                    onClick={() => {\n" +
      "                      addLog('[DEV] Launching Bone & Tile (Scrabble).');\n" +
      "                      setScreen('SCRABBLE');\n" +
      "                    }}\n" +
      "                    className=\"px-3 py-1.5 bg-[#1b140b] hover:bg-[#2d2111] border border-[#d97706]/75 hover:border-[#fbbf24] text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-[#fcd34d] transition-colors cursor-pointer\"\n" +
      "                  >\n" +
      "                    Bone &amp; Tile\n" +
      "                  </button>",
  },
]);

console.log('All Scrabble hooks wired cleanly.');
