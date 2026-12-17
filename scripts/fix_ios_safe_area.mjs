import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

const ops = [
  {
    label: 'pad mobile header below iOS Dynamic Island / status bar',
    guard: 'pt-[calc(0.375rem+env(safe-area-inset-top,0px))]',
    anchor: "className={`${isDesktop ? 'hidden' : 'flex'} shrink-0 bg-stone-900/95 border-b border-stone-800 px-2.5 py-1.5 items-center justify-between gap-2 z-20`}",
    replace: "className={`${isDesktop ? 'hidden' : 'flex'} shrink-0 bg-stone-900/95 border-b border-stone-800 px-2.5 pb-1.5 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] items-center justify-between gap-2 z-20`}",
  },
  {
    label: 'pad lobby wrapper for iOS top/bottom safe areas',
    guard: 'pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]',
    anchor: 'className="h-full w-full overflow-y-auto bg-stone-950 text-stone-100 flex flex-col items-center justify-center p-4"',
    replace: 'className="h-full w-full overflow-y-auto bg-stone-950 text-stone-100 flex flex-col items-center justify-center px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]"',
  },
  {
    label: 'pad mobile move history drawer below status bar',
    guard: 'w-72 max-w-[85vw] h-full bg-stone-900 border-l border-stone-700 px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top,0px))]',
    anchor: 'className="w-72 max-w-[85vw] h-full bg-stone-900 border-l border-stone-700 p-4 flex flex-col"',
    replace: 'className="w-72 max-w-[85vw] h-full bg-stone-900 border-l border-stone-700 px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] flex flex-col"',
  },
  {
    label: 'account for top safe area in mobileBoardMaxH',
    guard: 'vpHeight - 250',
    anchor: "const mobileBoardMaxH = vpHeight ? `${Math.max(240, vpHeight - 215)}px` : 'calc(100svh - 215px)';",
    replace: "const mobileBoardMaxH = vpHeight ? `${Math.max(240, vpHeight - 250)}px` : 'calc(100svh - 250px)';",
  },
];

for (const { label, guard, anchor, replace } of ops) {
  if (guard && text.includes(guard)) {
    console.log(`[skip] ${filePath} :: ${label}`);
    continue;
  }
  if (!text.includes(anchor)) {
    throw new Error(`Anchor not found in ${filePath} for "${label}"`);
  }
  text = text.replace(anchor, replace);
  console.log(`[ok]   ${filePath} :: ${label}`);
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
