import fs from 'node:fs';

function patchFile(filePath, ops) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let text = raw.replace(/\r\n/g, '\n');
  let changed = false;

  for (const { label, guard, anchor, replace } of ops) {
    if (guard && text.includes(guard)) {
      console.log(`[skip] ${filePath} :: ${label}`);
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

// 1. src/utils/scrabbleEngine.ts
patchFile('src/utils/scrabbleEngine.ts', [
  {
    label: 'log end-game rack adjustments in finalizeGame history',
    guard: 'End bonus (',
    anchor:
`  if (emptiedByPlayer !== null) {
    const other: 0 | 1 = emptiedByPlayer === 0 ? 1 : 0;
    const leftover = rackPointValue(players[other].rack);
    players[emptiedByPlayer].score += leftover;
    players[other].score = Math.max(0, players[other].score - leftover);
  } else {
    players[0].score = Math.max(0, players[0].score - rackPointValue(players[0].rack));
    players[1].score = Math.max(0, players[1].score - rackPointValue(players[1].rack));
  }

  let winner: 0 | 1 | 'TIE' = 'TIE';
  if (players[0].score > players[1].score) winner = 0;
  else if (players[1].score > players[0].score) winner = 1;

  return {
    ...state,
    players,
    status: 'FINISHED',
    winner,
    updatedAt: Date.now(),
  };`,
    replace:
`  let endRecord: MoveRecord | null = null;

  if (emptiedByPlayer !== null) {
    const other: 0 | 1 = emptiedByPlayer === 0 ? 1 : 0;
    const leftover = rackPointValue(players[other].rack);
    players[emptiedByPlayer].score += leftover;
    players[other].score = Math.max(0, players[other].score - leftover);
    if (leftover > 0) {
      endRecord = {
        playerIndex: emptiedByPlayer,
        playerName: players[emptiedByPlayer].name,
        action: 'PLAY',
        words: [\`End bonus (\${players[other].name}'s rack: -\${leftover})\`],
        score: leftover,
        cells: [],
        timestamp: Date.now(),
      };
    }
  } else {
    const d0 = rackPointValue(players[0].rack);
    const d1 = rackPointValue(players[1].rack);
    players[0].score = Math.max(0, players[0].score - d0);
    players[1].score = Math.max(0, players[1].score - d1);
    if (d0 > 0 || d1 > 0) {
      endRecord = {
        playerIndex: state.turn,
        playerName: 'Endgame',
        action: 'PASS',
        words: [\`Rack deductions: \${players[0].name} -\${d0}, \${players[1].name} -\${d1}\`],
        score: 0,
        cells: [],
        timestamp: Date.now(),
      };
    }
  }

  let winner: 0 | 1 | 'TIE' = 'TIE';
  if (players[0].score > players[1].score) winner = 0;
  else if (players[1].score > players[0].score) winner = 1;

  return {
    ...state,
    players,
    status: 'FINISHED',
    winner,
    history: endRecord ? [endRecord, ...state.history].slice(0, 40) : state.history,
    updatedAt: Date.now(),
  };`,
  },
  {
    label: 'preserve WAITING status until seat 2 actually joins',
    guard: "status: state.status === 'WAITING' ? 'WAITING' : 'PLAYING',",
    anchor: "    status: 'PLAYING',",
    replace: "    status: state.status === 'WAITING' ? 'WAITING' : 'PLAYING',",
  },
]);

// 2. src/components/ScrabbleScreen.tsx
patchFile('src/components/ScrabbleScreen.tsx', [
  {
    label: 'add dismissedGameOver modal toggle state',
    guard: 'dismissedGameOver',
    anchor: '  const [copiedCode, setCopiedCode] = useState<boolean>(false);',
    replace:
      '  const [copiedCode, setCopiedCode] = useState<boolean>(false);\n' +
      '  const [dismissedGameOver, setDismissedGameOver] = useState<boolean>(false);\n' +
      '  useEffect(() => {\n' +
      "    if (gameState?.status !== 'FINISHED') setDismissedGameOver(false);\n" +
      '  }, [gameState?.status, gameState?.turnNumber]);',
  },
  {
    label: 'add star corner badge on played blank tiles',
    guard: 'text-sky-700 pointer-events-none',
    anchor:
`                        {!tile.isBlank && (
                          <span
                            className={\`absolute bottom-[1px] right-[1.5px] \${isDesktop ? 'text-[9px]' : 'text-[clamp(6px,1.15vw,9px)]'} font-bold leading-none text-stone-700 pointer-events-none\`}
                          >
                            {tile.points}
                          </span>
                        )}`,
    replace:
`                        {!tile.isBlank ? (
                          <span
                            className={\`absolute bottom-[1px] right-[1.5px] \${isDesktop ? 'text-[9px]' : 'text-[clamp(6px,1.15vw,9px)]'} font-bold leading-none text-stone-700 pointer-events-none\`}
                          >
                            {tile.points}
                          </span>
                        ) : (
                          <span
                            className={\`absolute bottom-[1px] right-[1.5px] \${isDesktop ? 'text-[8px]' : 'text-[clamp(5px,1.05vw,8px)]'} font-bold leading-none text-sky-700 pointer-events-none\`}
                          >
                            ★
                          </span>
                        )}`,
  },
  {
    label: 'add Game Over summary modal with rack breakdown',
    guard: 'GAME OVER SUMMARY MODAL',
    anchor: '      {/* BLANK TILE LETTER PICKER MODAL */}',
    replace:
`      {/* GAME OVER SUMMARY MODAL */}
      {gameState.status === 'FINISHED' && !dismissedGameOver && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-stone-900 border border-amber-500/75 rounded-xl p-5 w-full max-w-sm space-y-4 shadow-2xl text-center">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-[0.28em] text-amber-400/90 font-semibold">
                Match Complete
              </p>
              <h2 className="text-2xl font-bold text-amber-100">
                {gameState.winner === 'TIE'
                  ? 'Tie Game'
                  : \`\${gameState.players[gameState.winner ?? 0].name} Wins!\`}
              </h2>
              <p className="text-xs text-stone-400">
                {gameState.consecutivePasses >= 6
                  ? 'Ended after 6 consecutive scoreless turns.'
                  : 'Bag emptied and final rack played.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-left">
              {[p0, p1].map((player, idx) => {
                const isWinner = gameState.winner === idx;
                return (
                  <div
                    key={idx}
                    className={\`rounded-lg border p-3 \${
                      isWinner
                        ? 'bg-amber-950/50 border-amber-500/80'
                        : 'bg-stone-950/70 border-stone-800'
                    }\`}
                  >
                    <div className="text-xs font-semibold text-stone-200 truncate">
                      {player.name}
                    </div>
                    <div className="text-2xl font-mono font-bold text-amber-200 mt-0.5">
                      {player.score}
                    </div>
                    <div className="text-[10px] text-stone-400 mt-1.5">
                      {player.rack.length === 0
                        ? 'Rack cleared'
                        : \`Left: \${player.rack.map((t) => (t.isBlank ? '★' : t.letter)).join(' ')}\`}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => setDismissedGameOver(true)}
                className="py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-semibold text-stone-200 cursor-pointer"
              >
                View Board
              </button>
              <button
                onClick={handleRematch}
                disabled={busy}
                className="py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Deal Rematch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BLANK TILE LETTER PICKER MODAL */}`,
  },
]);
