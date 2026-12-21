import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

// 1. Import lookupScrabbleDefinition
if (!text.includes('scrabbleDefinitions')) {
  const pushImport = text.match(/^import .*scrabblePush.*;$/m);
  if (!pushImport) throw new Error('Could not find scrabblePush import anchor');
  text = text.replace(
    pushImport[0],
    `${pushImport[0]}\nimport { lookupScrabbleDefinition, type WordDefinition } from '../utils/scrabbleDefinitions';`
  );
  console.log('[ok]   ScrabbleScreen.tsx :: imported scrabbleDefinitions');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: scrabbleDefinitions already imported');
}

// 2. Add definition lookup state + handler right above lastMoveCells
if (!text.includes('handleLookupWord')) {
  const stateAnchor = '  const lastMoveCells = useMemo(() => {';
  if (!text.includes(stateAnchor)) throw new Error('Could not find lastMoveCells anchor');

  const defStateBlock =
`  const [defWord, setDefWord] = useState<string | null>(null);
  const [defLoading, setDefLoading] = useState(false);
  const [defResult, setDefResult] = useState<WordDefinition | null>(null);

  const handleLookupWord = useCallback(async (word: string) => {
    const clean = word.trim().toUpperCase();
    if (!clean) return;
    setDefWord(clean);
    setDefLoading(true);
    setDefResult(null);
    const res = await lookupScrabbleDefinition(clean);
    setDefResult(res);
    setDefLoading(false);
  }, []);

`;
  text = text.replace(stateAnchor, defStateBlock + stateAnchor);
  console.log('[ok]   ScrabbleScreen.tsx :: added definition state & lookup handler');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: handleLookupWord already present');
}

// 3. Add clickable last-move word strip right above the board stage
if (!text.includes('LAST-MOVE WORD DEFINITION STRIP')) {
  const boardAnchor = '        {/* ZOOMABLE 15x15 BOARD STAGE */}';
  if (!text.includes(boardAnchor)) throw new Error('Could not find ZOOMABLE 15x15 BOARD STAGE anchor');

  const stripBlock =
`        {/* LAST-MOVE WORD DEFINITION STRIP */}
        {gameState.lastMove && gameState.lastMove.words.length > 0 && (
          <div className="shrink-0 flex items-center justify-center gap-1.5 px-2 py-1 bg-stone-950/90 border-b border-stone-800/80 text-[11px] text-stone-400 flex-wrap">
            <span className="text-stone-500">{gameState.lastMove.playerName}:</span>
            {gameState.lastMove.words.map((w, idx) => (
              <button
                key={\`\${w}-\${idx}\`}
                type="button"
                onClick={() => handleLookupWord(w)}
                className="px-1.5 py-0.5 rounded bg-stone-900 hover:bg-amber-950/70 border border-stone-700 hover:border-amber-600/70 text-amber-200 font-mono uppercase tracking-wider cursor-pointer transition-colors"
                title={\`Define \${w}\`}
              >
                {w}
              </button>
            ))}
            {gameState.lastMove.score > 0 && (
              <span className="text-amber-400/90 font-mono">+{gameState.lastMove.score}</span>
            )}
          </div>
        )}

`;
  text = text.replace(boardAnchor, stripBlock + boardAnchor);
  console.log('[ok]   ScrabbleScreen.tsx :: added clickable last-move word strip');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: last-move word strip already present');
}

// 4. Add dismissible definition popover right above the local privacy curtain
if (!text.includes('WORD DEFINITION MODAL')) {
  const modalAnchor = '      {/* LOCAL PASS-AND-PLAY PRIVACY CURTAIN */}';
  if (!text.includes(modalAnchor)) throw new Error('Could not find LOCAL PASS-AND-PLAY PRIVACY CURTAIN anchor');

  const modalBlock =
`      {/* WORD DEFINITION MODAL */}
      {defWord && (
        <div
          onClick={() => setDefWord(null)}
          className="fixed inset-0 bg-black/65 flex items-center justify-center p-4 z-50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-xl bg-stone-950 border border-amber-700/60 shadow-2xl p-4 space-y-2 text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold font-mono tracking-wider text-amber-200">
                  {defWord}
                </span>
                {defResult?.partOfSpeech && (
                  <span className="text-xs italic text-stone-400">{defResult.partOfSpeech}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDefWord(null)}
                className="px-2 py-0.5 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-xs text-stone-300 cursor-pointer"
              >
                ✕
              </button>
            </div>
            {defLoading ? (
              <p className="text-xs text-stone-400">Looking up definition…</p>
            ) : defResult ? (
              <>
                <p className="text-sm text-stone-200 leading-relaxed">{defResult.definition}</p>
                <p className="text-[10px] uppercase tracking-wider text-stone-500">
                  Source: {defResult.source}
                </p>
              </>
            ) : (
              <p className="text-xs text-stone-400">
                Valid ENABLE1 word — no definition listed.
              </p>
            )}
          </div>
        </div>
      )}

`;
  text = text.replace(modalAnchor, modalBlock + modalAnchor);
  console.log('[ok]   ScrabbleScreen.tsx :: added definition modal');
} else {
  console.log('[skip] ScrabbleScreen.tsx :: definition modal already present');
}

fs.writeFileSync(filePath, text.replace(/\n/g, eol), 'utf8');
