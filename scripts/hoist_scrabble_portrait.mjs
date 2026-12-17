import fs from 'node:fs';

const filePath = 'src/App.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

const guard = 'id="scrabble-viewport"';
const anchor = '    return (\n      <div\n        id="game-viewport"';

if (text.includes(guard)) {
  console.log('[skip] App.tsx :: scrabble-viewport early return already present');
} else {
  if (!text.includes(anchor)) {
    throw new Error('Could not find id="game-viewport" return anchor in src/App.tsx');
  }

  const earlyReturn =
`    if (screen === 'SCRABBLE') {
      return (
        <div
          id="scrabble-viewport"
          className="fixed inset-0 z-[10000] h-[100dvh] w-screen overflow-hidden bg-stone-950"
        >
          <React.Suspense
            fallback={
              <div className="h-full w-full flex items-center justify-center bg-stone-950 text-amber-200 font-mono text-xs tracking-widest uppercase">
                Loading Bone &amp; Tile...
              </div>
            }
          >
            <ScrabbleScreen
              initialRoomCode={initialScrabbleRoom}
              onExit={() => {
                setInitialScrabbleRoom(undefined);
                prevScreenRef.current = 'SCRABBLE';
                setScreen('SPLASH');
              }}
            />
          </React.Suspense>
        </div>
      );
    }

` + anchor;

  text = text.replace(anchor, earlyReturn);
  fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
  console.log('[ok]   App.tsx :: hoisted SCRABBLE above game-viewport and landscape blocker');
}
