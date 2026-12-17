import fs from 'node:fs';

const filePath = 'src/App.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

// 1. Add portrait-hold state, refs, and unmount cleanup right after screen state
if (!text.includes('portraitHoldGlow')) {
  const screenRegex = /const \[screen, setScreenRaw\] = useState[\s\S]*?\}\);/;
  if (!screenRegex.test(text)) {
    throw new Error('Could not find screen useState declaration in src/App.tsx');
  }
  text = text.replace(screenRegex, (match) => {
    return (
      match +
      `\n  const [portraitHoldGlow, setPortraitHoldGlow] = useState(0);\n` +
      `  const portraitHoldStartRef = useRef(null as number | null);\n` +
      `  const portraitHoldRafRef = useRef(null as number | null);\n` +
      `  useEffect(() => {\n` +
      `    return () => {\n` +
      `      if (portraitHoldRafRef.current !== null) {\n` +
      `        window.cancelAnimationFrame(portraitHoldRafRef.current);\n` +
      `        portraitHoldRafRef.current = null;\n` +
      `      }\n` +
      `    };\n` +
      `  }, []);`
    );
  });
  console.log('[ok]   App.tsx :: added portraitHoldGlow state & refs');
} else {
  console.log('[skip] App.tsx :: portraitHoldGlow already present');
}

// 2. Add start/cancel hold handlers right above the hoisted SCRABBLE return
if (!text.includes('startPortraitScrabbleHold')) {
  const hoistAnchor = "    if (screen === 'SCRABBLE') {";
  if (!text.includes(hoistAnchor)) {
    throw new Error('Could not find hoisted SCRABBLE block in src/App.tsx');
  }

  const handlers =
`    const cancelPortraitScrabbleHold = () => {
      if (portraitHoldRafRef.current !== null) {
        window.cancelAnimationFrame(portraitHoldRafRef.current);
        portraitHoldRafRef.current = null;
      }
      portraitHoldStartRef.current = null;
      setPortraitHoldGlow(0);
    };

    const startPortraitScrabbleHold = (e: React.PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (portraitHoldRafRef.current !== null) {
        window.cancelAnimationFrame(portraitHoldRafRef.current);
      }
      portraitHoldStartRef.current = performance.now();
      setPortraitHoldGlow(0);

      const step = (now: number) => {
        if (portraitHoldStartRef.current === null) return;
        if (window.innerWidth > window.innerHeight) {
          cancelPortraitScrabbleHold();
          return;
        }
        const elapsed = now - portraitHoldStartRef.current;
        if (elapsed >= 4000) {
          portraitHoldStartRef.current = null;
          portraitHoldRafRef.current = null;
          setPortraitHoldGlow(0);
          setScreen('SCRABBLE');
          return;
        }
        if (elapsed >= 800) {
          const t = Math.min(1, (elapsed - 800) / 3200);
          setPortraitHoldGlow(t * (0.25 + 0.75 * t));
        }
        portraitHoldRafRef.current = window.requestAnimationFrame(step);
      };
      portraitHoldRafRef.current = window.requestAnimationFrame(step);
    };

`;

  text = text.replace(hoistAnchor, handlers + hoistAnchor);
  console.log('[ok]   App.tsx :: added portrait hold handlers');
} else {
  console.log('[skip] App.tsx :: portrait hold handlers already present');
}

// 3. Wire 4-second hold + subtle glow ramp onto the Mobile Orientation Blocker
if (!text.includes('onPointerDown={startPortraitScrabbleHold}')) {
  const blockerRegex =
    /\{\/\* Mobile Orientation Blocker \*\/\}\s*<div[^>]*>[\s\S]*?Rotate your device to begin your ritual[\s\S]*?<\/div>/;
  if (!blockerRegex.test(text)) {
    throw new Error('Could not find Mobile Orientation Blocker in src/App.tsx');
  }

  const replacement =
`{/* Mobile Orientation Blocker (Secret 4s Hold Bone & Tile Entry) */}
      <div
        onPointerDown={startPortraitScrabbleHold}
        onPointerUp={cancelPortraitScrabbleHold}
        onPointerLeave={cancelPortraitScrabbleHold}
        onPointerCancel={cancelPortraitScrabbleHold}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed inset-0 z-[9999] bg-[#04060a] flex flex-col items-center justify-center text-amber-100 p-6 text-center portrait:flex landscape:hidden select-none touch-none pointer-events-auto"
      >
        <div
          className="text-4xl mb-4 font-mono animate-pulse"
          style={
            portraitHoldGlow > 0
              ? {
                  filter: \`drop-shadow(0 0 \${(8 + portraitHoldGlow * 22).toFixed(1)}px rgba(251, 191, 36, \${(0.35 + portraitHoldGlow * 0.65).toFixed(2)})) drop-shadow(0 0 \${(14 + portraitHoldGlow * 30).toFixed(1)}px rgba(220, 38, 38, \${(0.25 + portraitHoldGlow * 0.65).toFixed(2)}))\`,
                  transform: \`scale(\${(1 + portraitHoldGlow * 0.14).toFixed(3)})\`,
                  transition: 'none',
                }
              : { transition: 'filter 220ms ease-out, transform 220ms ease-out' }
          }
        >
          ⤹ 📱
        </div>
        <p
          className="font-serif text-sm tracking-[0.2em] uppercase text-stone-300 mb-2"
          style={
            portraitHoldGlow > 0
              ? {
                  color: '#fde68a',
                  textShadow: \`0 0 \${(8 + portraitHoldGlow * 18).toFixed(1)}px rgba(251, 191, 36, \${(0.35 + portraitHoldGlow * 0.6).toFixed(2)})\`,
                }
              : undefined
          }
        >
          Ritual Requires Landscape
        </p>
        <p className="font-mono text-[10px] tracking-widest uppercase text-stone-500">
          Rotate your device to begin your ritual
        </p>
      </div>`;

  text = text.replace(blockerRegex, replacement);
  console.log('[ok]   App.tsx :: wired 4s hold onto Mobile Orientation Blocker');
} else {
  console.log('[skip] App.tsx :: Mobile Orientation Blocker already wired');
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
