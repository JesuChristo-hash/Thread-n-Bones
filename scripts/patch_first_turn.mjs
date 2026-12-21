import fs from 'node:fs';

function patchFile(filePath, ops) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let text = raw.replace(/\r\n/g, '\n');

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
}

// 1. src/utils/scrabbleEngine.ts
patchFile('src/utils/scrabbleEngine.ts', [
  {
    label: 'add firstTurnReason to ScrabbleGameState',
    guard: 'firstTurnReason?:',
    anchor: '  turn: 0 | 1;',
    replace: "  turn: 0 | 1;\n  firstTurnReason?: 'COIN_FLIP' | 'REMATCH_LOSER';",
  },
  {
    label: 'support coin flip or explicit firstTurn in createInitialGameState',
    guard: 'firstTurn?: 0 | 1',
    anchor: /export function createInitialGameState\(([^)]*)\):\s*ScrabbleGameState\s*\{/,
    replace: (_m, params) =>
      `export function createInitialGameState(${params.trim()}, firstTurn?: 0 | 1, firstTurnReason?: 'COIN_FLIP' | 'REMATCH_LOSER'): ScrabbleGameState {\n` +
      `  const chosenTurn: 0 | 1 = firstTurn ?? (Math.random() < 0.5 ? 0 : 1);\n` +
      `  const chosenReason: 'COIN_FLIP' | 'REMATCH_LOSER' = firstTurnReason ?? 'COIN_FLIP';`,
  },
  {
    label: 'assign chosenTurn and firstTurnReason on initial state',
    guard: 'turn: chosenTurn,',
    anchor: '    turn: 0,',
    replace: '    turn: chosenTurn,\n    firstTurnReason: chosenReason,',
  },
]);

// 2. src/components/ScrabbleScreen.tsx
patchFile('src/components/ScrabbleScreen.tsx', [
  {
    label: 'show coin flip toast on create online match',
    guard: "Coin flip: ${initial.turn === 0 ? initial.players[0].name : 'Player 2'} goes first",
    anchor:
`    setMode('ONLINE');
    setTilesQueryParam(res.data.id);
    resetView();`,
    replace:
`    setMode('ONLINE');
    setTilesQueryParam(res.data.id);
    resetView();
    showToast(\`Coin flip: \${initial.turn === 0 ? initial.players[0].name : 'Player 2'} goes first\`);`,
  },
  {
    label: 'show coin flip toast on local match start',
    guard: 'Coin flip: ${initial.players[initial.turn].name} goes first',
    anchor:
`    setPassCurtain(false);
    setTilesQueryParam(null);
    resetView();`,
    replace:
`    setPassCurtain(false);
    setTilesQueryParam(null);
    resetView();
    showToast(\`Coin flip: \${initial.players[initial.turn].name} goes first\`);`,
  },
  {
    label: 'give rematch opening turn to previous loser (or coin flip on tie)',
    guard: "const reason = hasLoser ? 'REMATCH_LOSER' : 'COIN_FLIP';",
    anchor:
`  const handleRematch = async () => {
    if (!gameState) return;
    const fresh = createInitialGameState(
      gameState.players[0].name,
      gameState.players[1].name,
      gameState.strictDictionary,
      false
    );
    await commitNextState(fresh, 'Fresh bag dealt.');
  };`,
    replace:
`  const handleRematch = async () => {
    if (!gameState) return;
    const hasLoser = gameState.winner === 0 || gameState.winner === 1;
    const nextFirst: 0 | 1 = hasLoser
      ? gameState.winner === 0
        ? 1
        : 0
      : Math.random() < 0.5
        ? 0
        : 1;
    const reason = hasLoser ? 'REMATCH_LOSER' : 'COIN_FLIP';
    const fresh = createInitialGameState(
      gameState.players[0].name,
      gameState.players[1].name,
      gameState.strictDictionary,
      false,
      nextFirst,
      reason
    );
    const starter = fresh.players[fresh.turn].name;
    const notice = hasLoser
      ? \`Rematch: \${starter} goes first\`
      : \`Coin flip: \${starter} goes first\`;
    await commitNextState(fresh, notice);
  };`,
  },
  {
    label: 'display first-turn choice in live status bar before Turn 1',
    guard: "gameState.firstTurnReason === 'REMATCH_LOSER'",
    anchor:
`    if (selectedTileId) {
      return <span className="text-amber-200">Tap an empty board square to place tile</span>;
    }
    return (`,
    replace:
`    if (selectedTileId) {
      return <span className="text-amber-200">Tap an empty board square to place tile</span>;
    }
    if (gameState.turnNumber === 0) {
      const starterLabel =
        gameState.status === 'WAITING' && gameState.turn === 1
          ? 'Player 2'
          : activePlayer.name;
      return (
        <span className="text-amber-200 font-medium">
          {gameState.firstTurnReason === 'REMATCH_LOSER'
            ? \`Rematch — \${starterLabel} goes first\`
            : \`Coin flip — \${starterLabel} goes first\`}
        </span>
      );
    }
    return (`,
  },
]);
