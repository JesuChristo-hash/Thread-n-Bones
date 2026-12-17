import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

const vpHookBlock = [
  "  const [vpHeight, setVpHeight] = useState(null as number | null);",
  "  useEffect(() => {",
  "    let t1: number | undefined;",
  "    let t2: number | undefined;",
  "    const syncVp = () => {",
  "      const vals = [",
  "        window.visualViewport?.height,",
  "        window.innerHeight,",
  "        document.documentElement.clientHeight,",
  "      ].filter((v): v is number => typeof v === 'number' && v > 0);",
  "      if (vals.length) {",
  "        setVpHeight(Math.floor(Math.min(...vals)));",
  "      }",
  "    };",
  "    const scheduleSync = () => {",
  "      syncVp();",
  "      window.clearTimeout(t1);",
  "      window.clearTimeout(t2);",
  "      t1 = window.setTimeout(syncVp, 150);",
  "      t2 = window.setTimeout(syncVp, 350);",
  "    };",
  "    scheduleSync();",
  "    window.addEventListener('resize', scheduleSync);",
  "    window.addEventListener('orientationchange', scheduleSync);",
  "    window.visualViewport?.addEventListener('resize', scheduleSync);",
  "    window.visualViewport?.addEventListener('scroll', scheduleSync);",
  "    return () => {",
  "      window.clearTimeout(t1);",
  "      window.clearTimeout(t2);",
  "      window.removeEventListener('resize', scheduleSync);",
  "      window.removeEventListener('orientationchange', scheduleSync);",
  "      window.visualViewport?.removeEventListener('resize', scheduleSync);",
  "      window.visualViewport?.removeEventListener('scroll', scheduleSync);",
  "    };",
  "  }, []);",
  "",
].join('\n');

const ops = [
  {
    label: 'add visualViewport height clamp listener',
    guard: 'const [vpHeight, setVpHeight]',
    anchor: '  // Dictionary state',
    replace: vpHookBlock + '  // Dictionary state',
  },
  {
    label: 'use h-full w-full on lobby wrapper',
    guard: 'className="h-full w-full overflow-y-auto bg-stone-950 text-stone-100 flex flex-col items-center justify-center p-4"',
    anchor: 'className="h-[100dvh] w-screen overflow-y-auto bg-stone-950 text-stone-100 flex flex-col items-center justify-center p-4"',
    replace: 'className="h-full w-full overflow-y-auto bg-stone-950 text-stone-100 flex flex-col items-center justify-center p-4"',
  },
  {
    label: 'replace 100dvh in boardDimension with live viewport height',
    guard: 'const mobileBoardMaxH =',
    anchor:
      "  const boardDimension = isDesktop\n" +
      "    ? 'min(calc(100dvh - 134px), calc(100vw - 388px), 760px)'\n" +
      "    : 'min(96vw, calc(100dvh - 210px), 600px)';",
    replace:
      "  const mobileBoardMaxH = vpHeight ? `${Math.max(240, vpHeight - 215)}px` : 'calc(100svh - 215px)';\n" +
      "  const boardDimension = isDesktop\n" +
      "    ? 'min(calc(100vh - 134px), calc(100vw - 388px), 760px)'\n" +
      "    : `min(96vw, ${mobileBoardMaxH}, 600px)`;",
  },
  {
    label: 'clamp active board container height instead of 100dvh',
    guard: "height: `min(100%, ${vpHeight}px)`",
    anchor: /return \(\n\s*<div[\s\S]*?>\n(\s*\{\/\* ===+ \*\/\}\n\s*\{\/\* LEFT \/ MAIN COLUMN)/,
    replace:
      "return (\n" +
      "    <div\n" +
      "      style={!isDesktop && vpHeight ? { height: `min(100%, ${vpHeight}px)` } : undefined}\n" +
      "      className={`h-full w-full overflow-hidden bg-stone-950 text-stone-100 flex ${isDesktop ? 'flex-row' : 'flex-col'} select-none`}\n" +
      "    >\n$1",
  },
  {
    label: 'preserve breathing room above safe-area-inset-bottom',
    guard: 'pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]',
    anchor: 'pb-[max(0.5rem,env(safe-area-inset-bottom))]',
    replace: 'pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]',
  },
];

for (const { label, guard, anchor, replace } of ops) {
  if (guard && text.includes(guard)) {
    console.log(`[skip] ${filePath} :: ${label}`);
    continue;
  }
  const matched = anchor instanceof RegExp ? anchor.test(text) : text.includes(anchor);
  if (!matched) {
    throw new Error(`Anchor not found in ${filePath} for "${label}"`);
  }
  text = text.replace(anchor, replace);
  console.log(`[ok]   ${filePath} :: ${label}`);
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
