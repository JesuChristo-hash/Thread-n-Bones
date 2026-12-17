import fs from 'node:fs';

// 1. Fix mangled useRef generic in ScrabbleScreen.tsx
{
  const filePath = 'src/components/ScrabbleScreen.tsx';
  const raw = fs.readFileSync(filePath, 'utf8');
  if (raw.includes('useRef>(new Map())')) {
    const fixed = raw.replace(
      'useRef>(new Map())',
      'useRef>(new Map())'
    );
    fs.writeFileSync(filePath, fixed, 'utf8');
    console.log('[ok]   ScrabbleScreen.tsx :: fixed pointersRef generic');
  } else {
    console.log('[skip] ScrabbleScreen.tsx :: pointersRef already typed');
  }
}

// 2. Move Scrabble trigger from top-left B3 tile to 4s hold on SideHustle red unlock button
{
  const filePath = 'src/components/SplashScreen.tsx';
  const raw = fs.readFileSync(filePath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let text = raw.replace(/\r\n/g, '\n');

  // Remove the top-left B3 button
  const b3Regex = /\s*\{\/\* Subtle Top-Left Bone & Tile \(Scrabble\) Entry \*\/\}\s*<button[\s\S]*?<\/button>\n*/;
  if (b3Regex.test(text)) {
    text = text.replace(b3Regex, '\n\n');
    console.log('[ok]   SplashScreen.tsx :: removed top-left B3 tile');
  } else {
    console.log('[skip] SplashScreen.tsx :: top-left B3 tile not found');
  }

  // Add 4-second hold state + handlers right alongside triggerSecretScrabble
  if (!text.includes('startScrabbleHold')) {
    const triggerAnchor =
      "  const triggerSecretScrabble = React.useCallback(() => {\n" +
      "    try { playSound('bone'); } catch {}\n" +
      "    setScreen('SCRABBLE');\n" +
      "  }, [setScreen]);";

    if (!text.includes(triggerAnchor)) {
      throw new Error('Could not find triggerSecretScrabble anchor in SplashScreen.tsx');
    }

    const holdBlock =
`  const [scrabbleHoldGlow, setScrabbleHoldGlow] = React.useState(0);
  const scrabbleHoldStartRef = React.useRef<number | null>(null);
  const scrabbleHoldRafRef = React.useRef<number | null>(null);
  const scrabbleHoldTriggeredRef = React.useRef(false);
  const scrabbleWasLongPressRef = React.useRef(false);

  const triggerSecretScrabble = React.useCallback(() => {
    try { playSound('bone'); } catch {}
    setShowDiscordPrompt(false);
    setDiscordError(false);
    setScreen('SCRABBLE');
  }, [setDiscordError, setScreen, setShowDiscordPrompt]);

  const cancelScrabbleHold = React.useCallback(() => {
    if (scrabbleHoldRafRef.current !== null) {
      window.cancelAnimationFrame(scrabbleHoldRafRef.current);
      scrabbleHoldRafRef.current = null;
    }
    scrabbleHoldStartRef.current = null;
    if (!scrabbleHoldTriggeredRef.current) {
      setScrabbleHoldGlow(0);
    }
  }, []);

  const startScrabbleHold = React.useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (scrabbleHoldRafRef.current !== null) {
      window.cancelAnimationFrame(scrabbleHoldRafRef.current);
    }
    scrabbleHoldTriggeredRef.current = false;
    scrabbleWasLongPressRef.current = false;
    scrabbleHoldStartRef.current = performance.now();
    setScrabbleHoldGlow(0);

    const step = (now: number) => {
      if (scrabbleHoldStartRef.current === null) return;
      const elapsed = now - scrabbleHoldStartRef.current;
      if (elapsed >= 350) scrabbleWasLongPressRef.current = true;
      if (elapsed >= 4000) {
        scrabbleHoldStartRef.current = null;
        scrabbleHoldRafRef.current = null;
        scrabbleHoldTriggeredRef.current = true;
        setScrabbleHoldGlow(0);
        triggerSecretScrabble();
        return;
      }
      if (elapsed >= 800) {
        const t = Math.min(1, (elapsed - 800) / 3200);
        setScrabbleHoldGlow(t * (0.25 + 0.75 * t));
      }
      scrabbleHoldRafRef.current = window.requestAnimationFrame(step);
    };
    scrabbleHoldRafRef.current = window.requestAnimationFrame(step);
  }, [triggerSecretScrabble]);

  React.useEffect(() => {
    if (!showDiscordPrompt) cancelScrabbleHold();
    return () => {
      if (scrabbleHoldRafRef.current !== null) {
        window.cancelAnimationFrame(scrabbleHoldRafRef.current);
      }
    };
  }, [showDiscordPrompt, cancelScrabbleHold]);`;

    text = text.replace(triggerAnchor, holdBlock);
    console.log('[ok]   SplashScreen.tsx :: added 4s scrabble hold handlers');
  } else {
    console.log('[skip] SplashScreen.tsx :: hold handlers already present');
  }

  // Wire hold events + glow onto the red ロック解除 button
  const unlockBtnRegex = /<button\s+type="submit"[^>]*>\s*ロック解除\s*<\/button>/;
  if (!text.includes('onPointerDown={startScrabbleHold}')) {
    if (!unlockBtnRegex.test(text)) {
      throw new Error('Could not find red ロック解除 submit button in SplashScreen.tsx');
    }
    const replacementBtn =
`<button
                type="submit"
                onPointerDown={startScrabbleHold}
                onPointerUp={cancelScrabbleHold}
                onPointerLeave={cancelScrabbleHold}
                onPointerCancel={cancelScrabbleHold}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  if (scrabbleWasLongPressRef.current || scrabbleHoldTriggeredRef.current) {
                    e.preventDefault();
                    e.stopPropagation();
                    scrabbleWasLongPressRef.current = false;
                  }
                }}
                style={
                  scrabbleHoldGlow > 0
                    ? {
                        boxShadow: \`0 0 \${(10 + scrabbleHoldGlow * 24).toFixed(1)}px rgba(251, 191, 36, \${(0.3 + scrabbleHoldGlow * 0.65).toFixed(2)}), 0 0 \${(16 + scrabbleHoldGlow * 34).toFixed(1)}px rgba(220, 38, 38, \${(0.35 + scrabbleHoldGlow * 0.6).toFixed(2)})\`,
                        filter: \`brightness(\${(1 + scrabbleHoldGlow * 0.65).toFixed(2)})\`,
                        transition: 'none',
                      }
                    : undefined
                }
                className="flex-1 py-2 px-4 bg-gradient-to-b from-[#3d1414] to-[#220909] hover:from-[#521a1a] hover:to-[#2e0c0c] border border-[#8f3028]/90 hover:border-[#d49a6a]/90 text-[#f3dfb8] hover:text-white font-['Cinzel',_serif] font-bold text-xs uppercase tracking-[0.22em] shadow-[0_4px_14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,200,160,0.12)] active:translate-y-[1px] transition-all cursor-pointer touch-none select-none"
              >
                ロック解除
              </button>`;
    text = text.replace(unlockBtnRegex, replacementBtn);
    console.log('[ok]   SplashScreen.tsx :: wired 4s hold onto red unlock button');
  } else {
    console.log('[skip] SplashScreen.tsx :: unlock button already wired');
  }

  fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
}
