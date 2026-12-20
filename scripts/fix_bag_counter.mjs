import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

const headerBag =
`            <span className="text-[11px] text-stone-400 whitespace-nowrap">
              Bag: <strong className="text-stone-200">{gameState.bag.length}</strong>
            </span>\n`;

if (text.includes(headerBag)) {
  text = text.replace(headerBag, '');
  console.log('[ok]   ScrabbleScreen.tsx :: removed Bag counter from crowded top header');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: Bag counter already removed from top header');
}

const statusAnchor =
`        {/* MOBILE-ONLY FIXED STATUS & ZOOM STRIP */}
        <div
          className={\`\${isDesktop ? 'hidden' : 'flex'} shrink-0 bg-stone-950 border-b border-stone-800/80 px-2.5 py-1 items-center justify-between gap-2 text-[11px] z-20\`}
        >
          <div className="truncate text-stone-300">`;

const statusReplacement =
`        {/* MOBILE-ONLY FIXED STATUS & ZOOM STRIP */}
        <div
          className={\`\${isDesktop ? 'hidden' : 'flex'} shrink-0 bg-stone-950 border-b border-stone-800/80 px-2.5 py-1 items-center justify-between gap-2 text-[11px] z-20\`}
        >
          <div className="flex items-center gap-2 min-w-0 text-stone-300">
            <span className="text-stone-400 whitespace-nowrap shrink-0">
              Bag: <strong className="text-stone-200">{gameState.bag.length}</strong>
            </span>
            <span className="text-stone-700 shrink-0">•</span>
            <div className="truncate">`;

if (!text.includes('<span className="text-stone-700 shrink-0">•</span>')) {
  if (!text.includes(statusAnchor)) {
    throw new Error('Could not find MOBILE-ONLY FIXED STATUS & ZOOM STRIP anchor');
  }
  text = text.replace(statusAnchor, statusReplacement);

  // Close the extra wrapper div right before the zoom controls
  const zoomAnchor = `          </div>\n\n          <div className="flex items-center gap-1 shrink-0">`;
  if (!text.includes(zoomAnchor)) {
    throw new Error('Could not find zoom controls closing anchor');
  }
  text = text.replace(
    zoomAnchor,
    `            </div>\n          </div>\n\n          <div className="flex items-center gap-1 shrink-0">`
  );
  console.log('[ok]   ScrabbleScreen.tsx :: placed Bag counter in status strip');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: Bag counter already in status strip');
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
