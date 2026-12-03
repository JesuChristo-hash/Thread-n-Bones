const fs = require('fs');

function replaceOrThrow(src, target, replacement, label) {
  if (!src.includes(target)) throw new Error(`Anchor not found: ${label}`);
  return src.replace(target, replacement);
}

// 1. Patch FirstPersonTestScreen.tsx for responsive mobile/compact HUD
{
  let fps = fs.readFileSync('src/components/FirstPersonTestScreen.tsx', 'utf8');

  fps = replaceOrThrow(
    fps,
    `      {/* Top-Left: Diegetic Compass & Biome Header */}
      <div className="absolute top-4 left-5 z-20 flex items-center gap-3 pointer-events-none">
        <div
          className="px-3.5 py-2 bg-[#0b0b0b]/92 border shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
          style={{ borderColor: theme.accentSoft }}
        >
          <div className="text-[9px] uppercase tracking-[0.24em]" style={{ color: theme.accentHex }}>
            {theme.label}
          </div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#a8a29e] mt-0.5">
            {layout.title} · {layout.subtitle}
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="font-['Cinzel',_serif] text-base font-black tracking-[0.18em] text-[#f5f5f4]">
              {DIR_VECTORS[dir].glyph} {DIR_VECTORS[dir].label}
            </span>
            <span className="text-xs text-[#a8a29e]">
              [{pos.x}, {pos.y}]
            </span>
          </div>
        </div>
      </div>

      {/* Top-Right: Explored Automap + Exit / Reseed Controls */}
      <div className="absolute top-4 right-5 z-20 flex items-start gap-3">
        <div
          className="p-2 bg-[#0a0a0a]/92 border shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
          style={{ borderColor: theme.accentSoft }}
          title="Explored Labyrinth Automap"
        >
          <div
            className="grid gap-[2px]"
            style={{ gridTemplateColumns: \`repeat(\${grid[0].length}, minmax(0, 1fr))\` }}
          >`,
    `      {/* Top-Left: Diegetic Compass & Biome Header */}
      <div className="absolute top-2.5 left-2.5 sm:top-4 sm:left-5 z-20 flex items-center gap-2 sm:gap-3 pointer-events-none max-w-[54vw] sm:max-w-[46vw]">
        <div
          className="min-w-0 px-2 py-1 sm:px-3.5 sm:py-2 bg-[#0b0b0b]/92 border shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
          style={{ borderColor: theme.accentSoft }}
        >
          <div className="text-[7.5px] sm:text-[9px] uppercase tracking-[0.16em] sm:tracking-[0.24em] truncate" style={{ color: theme.accentHex }}>
            {theme.label}
          </div>
          <div className="text-[8px] sm:text-[10px] uppercase tracking-[0.12em] sm:tracking-[0.2em] text-[#a8a29e] mt-0.5 truncate">
            {layout.title} · {layout.subtitle}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 mt-0.5 sm:mt-1">
            <span className="font-['Cinzel',_serif] text-xs sm:text-base font-black tracking-[0.14em] sm:tracking-[0.18em] text-[#f5f5f4]">
              {DIR_VECTORS[dir].glyph} {DIR_VECTORS[dir].label}
            </span>
            <span className="text-[10px] sm:text-xs text-[#a8a29e]">
              [{pos.x}, {pos.y}]
            </span>
          </div>
        </div>
      </div>

      {/* Top-Right: Explored Automap + Exit / Reseed Controls */}
      <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-5 z-20 flex items-start gap-2 sm:gap-3">
        <div
          className="p-1 sm:p-2 bg-[#0a0a0a]/92 border shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
          style={{ borderColor: theme.accentSoft }}
          title="Explored Labyrinth Automap"
        >
          <div
            className="grid gap-[1px] sm:gap-[2px]"
            style={{ gridTemplateColumns: \`repeat(\${grid[0].length}, minmax(0, 1fr))\` }}
          >`,
    'FPS top HUD'
  );

  fps = replaceOrThrow(
    fps,
    'className={`w-2 h-2 flex items-center justify-center ${tileBg}`}',
    'className={`w-[5px] h-[5px] sm:w-2 sm:h-2 flex items-center justify-center ${tileBg}`}',
    'FPS automap tile size'
  );
  fps = replaceOrThrow(
    fps,
    'className="text-[6px] leading-none text-[#090909] font-black"',
    'className="text-[4px] sm:text-[6px] leading-none text-[#090909] font-black"',
    'FPS automap player glyph'
  );
  fps = replaceOrThrow(
    fps,
    'className="w-1.5 h-1.5 rotate-45"',
    'className="w-1 h-1 sm:w-1.5 sm:h-1.5 rotate-45"',
    'FPS automap exit pip'
  );
  fps = replaceOrThrow(
    fps,
    "className={`w-1.5 h-1.5 rounded-full ${entHere.featured ? 'bg-amber-400' : 'bg-red-500'}`}",
    "className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${entHere.featured ? 'bg-amber-400' : 'bg-red-500'}`}",
    'FPS automap entity pip'
  );
  fps = replaceOrThrow(
    fps,
    "className={`w-1.5 h-1.5 ${shrineHere.kind === 'WAYFINDER_BRAZIER' ? 'bg-sky-400' : 'bg-amber-300'}`}",
    "className={`w-1 h-1 sm:w-1.5 sm:h-1.5 ${shrineHere.kind === 'WAYFINDER_BRAZIER' ? 'bg-sky-400' : 'bg-amber-300'}`}",
    'FPS automap shrine pip'
  );
  fps = fps.replace(/w-12 h-11 sm:w-11 sm:h-10/g, 'w-10 h-9 sm:w-11 sm:h-10');

  fs.writeFileSync('src/components/FirstPersonTestScreen.tsx', fps);
  console.log('Patched FirstPersonTestScreen.tsx responsive HUD.');
}

// 2. Patch MapScreen.tsx for Wiped Slab + Glowing Boss Occult Sigil Crest + Retracting Basalt Slab
{
  let map = fs.readFileSync('src/components/MapScreen.tsx', 'utf8');

  map = replaceOrThrow(
    map,
    `ref={slabWrapRef}
                    className="relative w-full will-change-transform px-[4px]"
                    style={{
                      height: \`\${parchmentHeight}px\`,

                    }}`,
    `ref={slabWrapRef}
                    className={\`relative w-full will-change-transform px-[4px] \${
                      postBossPortal ? 'transition-transform duration-[1150ms] ease-[cubic-bezier(0.22,1,0.36,1)]' : ''
                    }\`}
                    style={{
                      height: \`\${parchmentHeight}px\`,
                      ...(postBossPortal?.phase === 'SLIDE'
                        ? { transform: 'translate3d(0, -108%, 0)' }
                        : {}),
                    }}`,
    'MapScreen slabWrapRef'
  );

  map = replaceOrThrow(
    map,
    '{!postBossPortal && mapData.nodes.map(node => {',
    "mapData.nodes.filter(node => !postBossPortal || node.type === 'boss').map(node => {",
    'MapScreen wiped regular nodes'
  );

  const oldPortalOverlayStart = map.indexOf('{/* Viewport-Centered Post-Boss Glowing Glyph Overlay');
  const oldPortalOverlayEnd = map.indexOf('    </div>\n  );\n};\n\nexport default MapScreen;');
  if (oldPortalOverlayStart === -1 || oldPortalOverlayEnd === -1) {
    throw new Error('MapScreen postBossPortal overlay block not found');
  }

  const newPortalOverlay = `{/* Slab-Centered Post-Boss Glowing Occult Sigil Crest (appears over wiped basalt tablet & rides slab upward) */}
      {postBossPortal && (() => {
        const showGlyph = postBossPortal.phase === 'GLYPH' || postBossPortal.phase === 'SLIDE';
        const isSliding = postBossPortal.phase === 'SLIDE';
        const palette =
          postBossPortal.bossKey === 'The Weaver'
            ? {
                primary: '#f59e0b',
                secondary: '#ef4444',
                glow: 'rgba(245, 158, 11, 0.9)',
                halo: 'rgba(220, 38, 38, 0.5)',
              }
            : postBossPortal.bossKey === 'Zealot'
              ? {
                  primary: '#f87171',
                  secondary: '#fbbf24',
                  glow: 'rgba(239, 68, 68, 0.95)',
                  halo: 'rgba(185, 28, 28, 0.56)',
                }
              : {
                  primary: '#34d399',
                  secondary: '#fbbf24',
                  glow: 'rgba(52, 211, 153, 0.9)',
                  halo: 'rgba(16, 185, 129, 0.45)',
                };

        return (
          <div
            className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center transition-transform duration-[1150ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: isSliding ? 'translate3d(0, -108%, 0)' : 'translate3d(0, 0, 0)',
            }}
          >
            <div
              className="relative flex items-center justify-center transition-all duration-[950ms] ease-out"
              style={{
                opacity: showGlyph ? 1 : 0,
                transform: showGlyph ? 'scale(1)' : 'scale(0.62)',
              }}
            >
              <div
                className="absolute -inset-24 rounded-full animate-pulse"
                style={{
                  background: \`radial-gradient(circle, \${palette.halo} 0%, rgba(217,119,6,0.22) 45%, transparent 72%)\`,
                }}
              />
              <svg
                viewBox="0 0 240 240"
                className="relative w-56 h-56 sm:w-72 sm:h-72 select-none"
                style={{
                  filter: \`drop-shadow(0 0 18px \${palette.glow}) drop-shadow(0 0 42px \${palette.halo})\`,
                }}
              >
                <circle cx="120" cy="120" r="106" fill="none" stroke={palette.primary} strokeWidth="2.2" strokeOpacity="0.88" />
                <circle cx="120" cy="120" r="96" fill="none" stroke={palette.secondary} strokeWidth="1.2" strokeDasharray="5 5" strokeOpacity="0.8" />
                <circle cx="120" cy="120" r="78" fill="none" stroke={palette.primary} strokeWidth="1.8" strokeOpacity="0.72" />

                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <g key={deg} transform={\`rotate(\${deg} 120 120)\`}>
                    <line x1="120" y1="14" x2="120" y2="30" stroke={palette.primary} strokeWidth="2.2" />
                    <polygon points="120,6 116,14 124,14" fill={palette.secondary} />
                  </g>
                ))}

                <polygon
                  points="120,34 146,94 206,120 146,146 120,206 94,146 34,120 94,94"
                  fill="none"
                  stroke={palette.primary}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <polygon
                  points="60,60 120,86 180,60 154,120 180,180 120,154 60,180 86,120"
                  fill="none"
                  stroke={palette.secondary}
                  strokeWidth="1.5"
                  strokeOpacity="0.85"
                />

                {postBossPortal.bossKey === 'The Weaver' && (
                  <g stroke={palette.primary} fill="none" strokeWidth="2.4" strokeLinecap="round">
                    <circle cx="120" cy="120" r="42" strokeOpacity="0.6" strokeDasharray="3 4" />
                    <ellipse cx="120" cy="126" rx="15" ry="21" fill="rgba(18,10,8,0.85)" stroke={palette.secondary} strokeWidth="2.4" />
                    <circle cx="120" cy="98" r="9" fill="rgba(18,10,8,0.9)" stroke={palette.primary} strokeWidth="2.2" />
                    <path d="M106 106 C82 90, 72 104, 66 124 M134 106 C158 90, 168 104, 174 124" />
                    <path d="M105 118 C76 114, 68 130, 66 150 M135 118 C164 114, 172 130, 174 150" />
                    <path d="M107 132 C84 138, 78 154, 80 172 M133 132 C156 138, 162 154, 160 172" />
                    <path d="M120 74 L120 174" stroke={palette.secondary} strokeWidth="1.6" />
                    <polygon points="120,115 126,126 120,137 114,126" fill={palette.secondary} stroke="none" />
                  </g>
                )}

                {postBossPortal.bossKey === 'Zealot' && (
                  <g stroke={palette.primary} fill="none" strokeWidth="2.6" strokeLinecap="round">
                    <circle cx="120" cy="96" r="28" stroke={palette.secondary} strokeWidth="2.4" />
                    <line x1="120" y1="62" x2="120" y2="176" strokeWidth="3.2" />
                    <line x1="88" y1="138" x2="152" y2="138" strokeWidth="3.2" />
                    <path d="M102 96 L120 78 L138 96 L120 114 Z" fill="rgba(25,8,8,0.88)" stroke={palette.secondary} />
                    <circle cx="120" cy="96" r="5" fill={palette.primary} stroke="none" />
                  </g>
                )}

                {postBossPortal.bossKey !== 'The Weaver' && postBossPortal.bossKey !== 'Zealot' && (
                  <g stroke={palette.primary} fill="none" strokeWidth="2.4" strokeLinecap="round">
                    <path d="M98 76 H142 L134 102 C148 114, 150 144, 120 166 C90 144, 92 114, 106 102 Z" fill="rgba(8,20,16,0.88)" />
                    <ellipse cx="120" cy="126" rx="18" ry="10" stroke={palette.secondary} strokeWidth="2.2" />
                    <circle cx="120" cy="126" r="5" fill={palette.secondary} stroke="none" />
                    <circle cx="106" cy="108" r="4" fill={palette.primary} stroke="none" />
                    <circle cx="134" cy="108" r="4" fill={palette.primary} stroke="none" />
                    <path d="M120 166 L120 184" stroke={palette.secondary} strokeWidth="2" />
                  </g>
                )}
              </svg>
            </div>
          </div>
        );
      })()}
`;

  map = map.slice(0, oldPortalOverlayStart) + newPortalOverlay + map.slice(oldPortalOverlayEnd);

  fs.writeFileSync('src/components/MapScreen.tsx', map);
  console.log('Patched MapScreen.tsx post-boss wiped slab & glowing occult sigil.');
}

// 3. Patch App.tsx for Post-Boss Slab Gate Zoom + Custom NODE_MAZE Descent/Ascent Transition
{
  let app = fs.readFileSync('src/App.tsx', 'utf8');

  app = replaceOrThrow(
    app,
    `  const [postBossReveal, setPostBossReveal] = useState<{
    bossKey: 'The Weaver' | 'Zealot' | 'The Begotten' | 'BoneLord';
    mapSnapshot: ActMapData;
    phase: 'WIPE' | 'GLYPH' | 'SLIDE';
  } | null>(null);`,
    `  const [postBossReveal, setPostBossReveal] = useState<{
    bossKey: 'The Weaver' | 'Zealot' | 'The Begotten' | 'BoneLord';
    mapSnapshot: ActMapData;
    phase: 'WIPE' | 'GLYPH' | 'SLIDE';
  } | null>(null);
  const [mazeTransition, setMazeTransition] = useState<{
    direction: 'ENTER' | 'EXIT';
    phase: 'CLOSE' | 'OPEN';
  } | null>(null);
  const mazeTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);`,
    'App.tsx postBossReveal state'
  );

  app = replaceOrThrow(
    app,
    '  const setScreen = useCallback((next: ScreenState | ((prev: ScreenState) => ScreenState)) => {',
    `  const triggerMazeTransition = useCallback(
    (direction: 'ENTER' | 'EXIT', targetScreen: ScreenState, onSwap?: () => void) => {
      if (mazeTransitionTimerRef.current) clearTimeout(mazeTransitionTimerRef.current);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      setSmokePhase('IDLE');
      setMazeTransition({ direction, phase: 'CLOSE' });
      try {
        triggerSfx('stone_move');
      } catch {}

      mazeTransitionTimerRef.current = setTimeout(() => {
        onSwap?.();
        prevScreenRef.current = targetScreen;
        setScreenRaw(targetScreen);
        setMazeTransition({ direction, phase: 'OPEN' });

        mazeTransitionTimerRef.current = setTimeout(() => {
          setMazeTransition(null);
        }, 420);
      }, 360);
    },
    []
  );

  const setScreen = useCallback((next: ScreenState | ((prev: ScreenState) => ScreenState)) => {`,
    'App.tsx setScreen anchor'
  );

  app = replaceOrThrow(
    app,
    `        setPostBossReveal({
          bossKey: portalBoss,
          mapSnapshot: currMap,
          phase: 'WIPE',
        });
        prevScreenRef.current = 'FIRST_PERSON_TEST';
        setScreenRaw('FIRST_PERSON_TEST');
        window.setTimeout(() => {
          setPostBossReveal((prev) => (prev ? { ...prev, phase: 'GLYPH' } : prev));
        }, 620);
        window.setTimeout(() => {
          setPostBossReveal((prev) => (prev ? { ...prev, phase: 'SLIDE' } : prev));
        }, 2150);
        window.setTimeout(() => {
          setPostBossReveal(null);
        }, 3250);`,
    `        setSmokePhase('IDLE');
        setPostBossReveal({
          bossKey: portalBoss,
          mapSnapshot: currMap,
          phase: 'WIPE',
        });
        prevScreenRef.current = 'FIRST_PERSON_TEST';
        setScreenRaw('FIRST_PERSON_TEST');
        window.setTimeout(() => {
          setPostBossReveal((prev) => (prev ? { ...prev, phase: 'GLYPH' } : prev));
        }, 580);
        window.setTimeout(() => {
          setPostBossReveal((prev) => (prev ? { ...prev, phase: 'SLIDE' } : prev));
        }, 2250);
        window.setTimeout(() => {
          setPostBossReveal(null);
        }, 3450);`,
    'App.tsx postBossReveal timers'
  );

  app = replaceOrThrow(
    app,
    `      else if (node.type === 'dungeon') {
        setDungeonSession({
          mode: 'NODE_MAZE',
          seedKey: \`\${runSeedRef.current || 'run'}:act\${updatedMap.act}:\${node.id}\`,
          act: updatedMap.act,
        });
        setScreen('FIRST_PERSON_TEST');
      }`,
    `      else if (node.type === 'dungeon') {
        const seedKey = \`\${runSeedRef.current || 'run'}:act\${updatedMap.act}:\${node.id}\`;
        const targetAct = updatedMap.act;
        triggerMazeTransition('ENTER', 'FIRST_PERSON_TEST', () => {
          setDungeonSession({
            mode: 'NODE_MAZE',
            seedKey,
            act: targetAct,
          });
        });
      }`,
    'App.tsx NODE_MAZE entry'
  );

  app = replaceOrThrow(
    app,
    `              } else if (activeSession?.mode === 'NODE_MAZE') {
                preDuelMapRef.current = null;
                setScreen('EVENT_CROSSROADS');
              } else {`,
    `              } else if (activeSession?.mode === 'NODE_MAZE') {
                triggerMazeTransition('EXIT', 'EVENT_CROSSROADS', () => {
                  preDuelMapRef.current = null;
                });
              } else {`,
    'App.tsx NODE_MAZE exit'
  );

  app = replaceOrThrow(
    app,
    `        {postBossReveal && (
          <div
            className="fixed inset-0 z-[92] overflow-hidden transition-transform duration-[1050ms] ease-in-out"
            style={{
              transform: postBossReveal.phase === 'SLIDE' ? 'translateY(-115%)' : 'translateY(0%)',
            }}
          >
            <MapScreen
              mapData={postBossReveal.mapSnapshot}
              bgStyle={getEventScreenBgStyle('crossroads-select.jpg')}
              deckSize={masterDeck.length}
              overkillBlood={totalOverkillDamage}
              startingBones={startingBones}
              activeTotem={activeTotem}
              runSeed={runSeed}
              activeVows={activeVows}
              liteMode={liteMode}
              postBossPortal={{
                bossKey: postBossReveal.bossKey,
                phase: postBossReveal.phase,
              }}
              onSelectNode={() => {}}
            />
          </div>
        )}`,
    `        {postBossReveal && (
          <div
            className="fixed inset-0 z-[92] overflow-hidden pointer-events-none transition-all duration-[1150ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              opacity: postBossReveal.phase === 'SLIDE' ? 0 : 1,
              transform: postBossReveal.phase === 'SLIDE' ? 'scale(1.14)' : 'scale(1)',
              transitionDelay: postBossReveal.phase === 'SLIDE' ? '260ms' : '0ms',
            }}
          >
            <MapScreen
              mapData={postBossReveal.mapSnapshot}
              bgStyle={getEventScreenBgStyle('crossroads-select.jpg')}
              deckSize={masterDeck.length}
              overkillBlood={totalOverkillDamage}
              startingBones={startingBones}
              activeTotem={activeTotem}
              runSeed={runSeed}
              activeVows={activeVows}
              liteMode={liteMode}
              postBossPortal={{
                bossKey: postBossReveal.bossKey,
                phase: postBossReveal.phase,
              }}
              onSelectNode={() => {}}
            />
          </div>
        )}

        {mazeTransition && (
          <div className="fixed inset-0 z-[94] pointer-events-none overflow-hidden">
            <div
              className="absolute inset-x-0 top-0 h-1/2 bg-[#060507] border-b border-[#5c4938]/70 shadow-[0_14px_40px_rgba(0,0,0,0.98)] transition-transform duration-[340ms] ease-in-out"
              style={{
                transform: mazeTransition.phase === 'CLOSE' ? 'translateY(0%)' : 'translateY(-102%)',
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-1/2 bg-[#060507] border-t border-[#5c4938]/70 shadow-[0_-14px_40px_rgba(0,0,0,0.98)] transition-transform duration-[340ms] ease-in-out"
              style={{
                transform: mazeTransition.phase === 'CLOSE' ? 'translateY(0%)' : 'translateY(102%)',
              }}
            />
            <div
              className="absolute inset-0 transition-opacity duration-[320ms] ease-out"
              style={{
                opacity: mazeTransition.phase === 'CLOSE' ? 1 : 0,
                background:
                  'radial-gradient(circle at 50% 50%, rgba(18,12,8,0.45) 0%, rgba(4,3,5,0.98) 72%)',
              }}
            />
          </div>
        )}`,
    'App.tsx postBossReveal wrapper'
  );

  fs.writeFileSync('src/App.tsx', app);
  console.log('Patched App.tsx post-boss slab transition & custom NODE_MAZE transition.');
}
