const fs = require('fs');
let app = fs.readFileSync('src/App.tsx', 'utf8');

function replaceExact(target, replacement, label) {
  if (!app.includes(target)) throw new Error(`Missing anchor: ${label}`);
  app = app.replace(target, replacement);
}

// 1. Add mazeTransition state
replaceExact(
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
  'postBossReveal state'
);

// 2. Add triggerMazeTransition helper
replaceExact(
  `  const setScreen = useCallback((next: ScreenState | ((prev: ScreenState) => ScreenState)) => {`,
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
  'setScreen anchor'
);

// 3. Tune postBossReveal timers & clear smoke
replaceExact(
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
  'postBossReveal timers'
);

// 4. Custom NODE_MAZE entry
replaceExact(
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
  'NODE_MAZE entry'
);

// 5. Custom NODE_MAZE exit
replaceExact(
  `              } else if (activeSession?.mode === 'NODE_MAZE') {
                preDuelMapRef.current = null;
                setScreen('EVENT_CROSSROADS');
              } else {
                setScreen('DEV_MENU');
              }`,
  `              } else if (activeSession?.mode === 'NODE_MAZE') {
                triggerMazeTransition('EXIT', 'EVENT_CROSSROADS', () => {
                  preDuelMapRef.current = null;
                });
              } else {
                setScreen('DEV_MENU');
              }`,
  'NODE_MAZE exit'
);

// 6. Hide scaled stage while full-viewport screens are active
replaceExact(
  `          visibility: actCutscene !== null ? 'hidden' : 'visible',`,
  `          visibility: (actCutscene !== null || screen === 'FIRST_PERSON_TEST' || screen === 'CREATURE_ARENA' || screen === 'BONE_STUD') ? 'hidden' : 'visible',`,
  'game-container visibility'
);

// 7. Extract original postBossReveal JSX block and replace with zoom/dissolve + mazeTransition
const portalStart = app.indexOf('        {postBossReveal && (');
const portalEnd = app.indexOf('        {/* Active Stage Screen Container */}');
if (portalStart === -1 || portalEnd === -1) throw new Error('postBossReveal JSX markers not found');
app = app.slice(0, portalStart) + app.slice(portalEnd);

// 8. Extract FIRST_PERSON_TEST, CREATURE_ARENA, BONE_STUD mounts
const screensStart = app.indexOf("      {screen === 'FIRST_PERSON_TEST' && (");
const screensEnd = app.indexOf('      {/* =========================================================================\n          DUEL BATTLEFIELD SCREEN');
if (screensStart === -1 || screensEnd === -1) throw new Error('Full-viewport screen markers not found');
const screensBlock = app.slice(screensStart, screensEnd);
app = app.slice(0, screensStart) + app.slice(screensEnd);

const hoistedOverlays = `      {postBossReveal && (
        <div
          className="fixed inset-0 z-[92] overflow-hidden pointer-events-none transition-all duration-[1150ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            opacity: postBossReveal.phase === 'SLIDE' ? 0 : 1,
            transform: postBossReveal.phase === 'SLIDE' ? 'scale(1.16)' : 'scale(1)',
            transitionDelay: postBossReveal.phase === 'SLIDE' ? '280ms' : '0ms',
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
      )}

${screensBlock}
    `;

const blockerAnchor = '    {/* Mobile Orientation Blocker */}';
const blockerIdx = app.indexOf(blockerAnchor);
if (blockerIdx === -1) throw new Error('Mobile Orientation Blocker not found');
app = app.slice(0, blockerIdx) + hoistedOverlays + app.slice(blockerIdx);

fs.writeFileSync('src/App.tsx', app);
console.log('Cleanly patched src/App.tsx.');
