import fs from 'node:fs';

const filePath = 'src/components/ScrabbleScreen.tsx';
const raw = fs.readFileSync(filePath, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let text = raw.replace(/\r\n/g, '\n');

const ops = [
  {
    label: 'extend RackDragState with fromBoard origin',
    guard: 'fromBoard?: { r: number; c: number }',
    anchor:
`interface RackDragState {
  tile: Tile;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  dragging: boolean;
  hoverCell: string | null;
}`,
    replace:
`interface RackDragState {
  tile: Tile;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  dragging: boolean;
  hoverCell: string | null;
  fromBoard?: { r: number; c: number };
}`,
  },
  {
    label: 'add wooden turn chime helper',
    guard: 'function playTurnChime()',
    anchor: "const STORAGE_KEY = 'tnb_scrabble_recent_v1';",
    replace:
`const STORAGE_KEY = 'tnb_scrabble_recent_v1';

function playTurnChime() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.11 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore audio autoplay restrictions
  }
}`,
  },
  {
    label: 'add online turn notification state and listeners',
    guard: 'const [notifyEnabled, setNotifyEnabled]',
    anchor: '  const [dismissedGameOver, setDismissedGameOver] = useState<boolean>(false);',
    replace:
`  const [dismissedGameOver, setDismissedGameOver] = useState<boolean>(false);
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() =>
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
  );
  const prevTurnNumberRef = useRef<number | null>(null);`,
  },
  {
    label: 'fire chime, toast, tab title, and notification on opponent move',
    guard: 'handleToggleNotifications',
    anchor: '  // Clear temporary placements whenever turn advances',
    replace:
`  const handleToggleNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications not supported here.');
      return;
    }
    if (notifyEnabled) {
      setNotifyEnabled(false);
      showToast('Turn alerts muted.');
      return;
    }
    if (Notification.permission === 'granted') {
      setNotifyEnabled(true);
      showToast('Turn alerts enabled.');
      return;
    }
    if (Notification.permission === 'denied') {
      showToast('Notifications blocked in browser settings.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        setNotifyEnabled(true);
        showToast('Turn alerts enabled.');
      } else {
        showToast('Notifications not granted.');
      }
    } catch {
      showToast('Could not enable notifications.');
    }
  }, [notifyEnabled, showToast]);

  // Notify player when opponent plays a turn in an online match
  useEffect(() => {
    if (mode !== 'ONLINE' || !gameState) {
      prevTurnNumberRef.current = null;
      return;
    }
    const prev = prevTurnNumberRef.current;
    prevTurnNumberRef.current = gameState.turnNumber;
    if (prev === null || gameState.turnNumber <= prev) return;

    const last = gameState.lastMove;
    const isNowMyTurn = gameState.status !== 'FINISHED' && gameState.turn === mySeat;
    const opponentMoved = last && last.playerIndex !== mySeat;

    if (opponentMoved && (isNowMyTurn || gameState.status === 'FINISHED')) {
      playTurnChime();
      const summary =
        last.score > 0
          ? \`\${last.playerName} played \${last.words.join(', ')} (+\${last.score})\`
          : \`\${last.playerName}: \${last.words.join(', ')}\`;
      showToast(gameState.status === 'FINISHED' ? \`Game Over — \${summary}\` : \`\${summary} — Your turn!\`);

      if (notifyEnabled && 'Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification(
            gameState.status === 'FINISHED' ? 'Bone & Tile — Match Complete' : 'Bone & Tile — Your Turn',
            { body: summary, tag: \`scrabble-\${roomCode}\` }
          );
        } catch {
          // ignore notification constructor errors on restricted mobile contexts
        }
      }
    }
  }, [mode, gameState, mySeat, notifyEnabled, roomCode, showToast]);

  // Sync browser tab title with online turn state
  useEffect(() => {
    if (mode !== 'ONLINE' || !gameState) return;
    const prevTitle = document.title;
    if (gameState.status !== 'FINISHED' && gameState.turn === mySeat) {
      document.title = '● Your Turn — Bone & Tile';
    } else {
      document.title = 'Bone & Tile';
    }
    return () => {
      document.title = prevTitle;
    };
  }, [mode, gameState, mySeat]);

  // Clear temporary placements whenever turn advances`,
  },
  {
    label: 'support dragging pending board tiles to move or return to rack',
    guard: 'if (current.fromBoard)',
    anchor:
`        const { isMyTurn: canPlace, swapMode: inSwap, placeTileAt: place } =
          dragContextRef.current;
        if (current.hoverCell && canPlace && !inSwap) {
          const [rs, cs] = current.hoverCell.split(',');
          const r = Number(rs);
          const c = Number(cs);
          if (!Number.isNaN(r) && !Number.isNaN(c)) {
            place(current.tile, r, c);
          }
        }`,
    replace:
`        const { isMyTurn: canPlace, swapMode: inSwap, placeTileAt: place } =
          dragContextRef.current;
        if (current.fromBoard) {
          const { r: origR, c: origC } = current.fromBoard;
          if (current.hoverCell && canPlace && !inSwap) {
            const [rs, cs] = current.hoverCell.split(',');
            const r = Number(rs);
            const c = Number(cs);
            if (!Number.isNaN(r) && !Number.isNaN(c)) {
              setPendingPlacements((prev) => [
                ...prev.filter((p) => p.tile.id !== current.tile.id),
                { r, c, tile: { ...current.tile } },
              ]);
            }
          } else {
            // Dropped outside valid empty squares: check if still over original square, otherwise return to rack
            const els = document.elementsFromPoint(e.clientX, e.clientY);
            const overOrig = els.some(
              (el) => (el as HTMLElement).dataset?.boardCell === \`\${origR},\${origC}\`
            );
            if (!overOrig) {
              setPendingPlacements((prev) => prev.filter((p) => p.tile.id !== current.tile.id));
            }
          }
        } else if (current.hoverCell && canPlace && !inSwap) {
          const [rs, cs] = current.hoverCell.split(',');
          const r = Number(rs);
          const c = Number(cs);
          if (!Number.isNaN(r) && !Number.isNaN(c)) {
            place(current.tile, r, c);
          }
        }`,
  },
  {
    label: 'add handleBoardTilePointerDown for pending board tiles',
    guard: 'handleBoardTilePointerDown',
    anchor:
`  const handleRackTilePointerDown = (e: React.PointerEvent<HTMLButtonElement>, tile: Tile) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (swapMode) return;
    rackDragRef.current = {
      tile,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      dragging: false,
      hoverCell: null,
    };
  };`,
    replace:
`  const handleRackTilePointerDown = (e: React.PointerEvent<HTMLButtonElement>, tile: Tile) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (swapMode) return;
    rackDragRef.current = {
      tile,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      dragging: false,
      hoverCell: null,
    };
  };

  const handleBoardTilePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    r: number,
    c: number,
    tile: Tile
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!isMyTurn || swapMode) return;
    e.stopPropagation();
    rackDragRef.current = {
      tile,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      dragging: false,
      hoverCell: null,
      fromBoard: { r, c },
    };
  };`,
  },
  {
    label: 'tap pending board tile to pull it cleanly back to rack',
    guard: 'if (Date.now() < suppressRackClickUntilRef.current) return;\n    if (!gameState || !isMyTurn || swapMode) return;',
    anchor:
`  const handleCellClick = (r: number, c: number) => {
    if (Date.now() < suppressBoardClickUntilRef.current) return;
    if (!gameState || !isMyTurn || swapMode) return;

    const existingPending = pendingByCell[\`\${r},\${c}\`];
    if (existingPending) {
      setPendingPlacements((prev) => prev.filter((p) => !(p.r === r && p.c === c)));
      setSelectedTileId(existingPending.tile.id);
      return;
    }`,
    replace:
`  const handleCellClick = (r: number, c: number) => {
    if (Date.now() < suppressBoardClickUntilRef.current) return;
    if (Date.now() < suppressRackClickUntilRef.current) return;
    if (!gameState || !isMyTurn || swapMode) return;

    const existingPending = pendingByCell[\`\${r},\${c}\`];
    if (existingPending) {
      setPendingPlacements((prev) => prev.filter((p) => !(p.r === r && p.c === c)));
      setSelectedTileId(null);
      return;
    }`,
  },
  {
    label: 'style rack tiles as carved maple wood',
    guard: 'from-[#f6e5c3] via-[#ebd09e] to-[#d9b377]',
    anchor:
`            className={\`relative \${isDesktop ? 'w-[54px] h-[58px]' : 'w-[min(12.5vw,48px)] h-[min(14vw,54px)]'} rounded-md border-2 flex items-center justify-center shadow-md transition-transform touch-none select-none \${
              isDraggingThis
                ? 'opacity-25 border-dashed border-amber-400/70 bg-stone-800/60 scale-95'
                : isSelected || isMarkedSwap
                  ? '-translate-y-1.5 bg-amber-200 border-amber-500 text-stone-950 ring-2 ring-amber-400/70 cursor-grab'
                  : 'bg-stone-200 border-stone-400 text-stone-950 hover:bg-amber-100 cursor-grab active:cursor-grabbing'
            }\`}
          >
            <span className="text-xl sm:text-2xl font-bold leading-none pointer-events-none">
              {tile.isBlank ? '★' : tile.letter}
            </span>
            <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-stone-700 leading-none pointer-events-none">`,
    replace:
`            className={\`relative \${isDesktop ? 'w-[54px] h-[58px]' : 'w-[min(12.5vw,48px)] h-[min(14vw,54px)]'} rounded-md border flex items-center justify-center transition-transform touch-none select-none \${
              isDraggingThis
                ? 'opacity-25 border-dashed border-amber-400/70 bg-stone-800/60 scale-95'
                : isSelected || isMarkedSwap
                  ? '-translate-y-1.5 bg-gradient-to-b from-[#fff2cc] via-[#f7da92] to-[#e4b65c] border-amber-400 text-[#261408] ring-2 ring-amber-400/80 shadow-[inset_0_1px_0_rgba(255,255,245,0.9),inset_0_-2px_0_rgba(146,84,22,0.5),0_6px_12px_rgba(0,0,0,0.65)] cursor-grab'
                  : 'bg-gradient-to-b from-[#f6e5c3] via-[#ebd09e] to-[#d9b377] border-[#a87c43] text-[#2a170a] shadow-[inset_0_1px_0_rgba(255,250,235,0.85),inset_0_-2px_0_rgba(120,76,28,0.48),0_2px_5px_rgba(0,0,0,0.6)] hover:brightness-105 cursor-grab active:cursor-grabbing'
            }\`}
          >
            <span className="text-xl sm:text-2xl font-bold leading-none pointer-events-none drop-shadow-[0_1px_0_rgba(255,248,230,0.5)]">
              {tile.isBlank ? '★' : tile.letter}
            </span>
            <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-[#5a3719] leading-none pointer-events-none">`,
  },
  {
    label: 'add bell notification toggle to mobile header',
    guard: "title={notifyEnabled ? 'Mute turn alerts' : 'Enable turn alerts'}",
    anchor:
`            {mode === 'ONLINE' && (
              <button
                onClick={handleManualRefresh}
                disabled={busy}
                title="Refresh board"
                className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700 text-[11px] text-stone-300"
              >
                ↻
              </button>
            )}`,
    replace:
`            {mode === 'ONLINE' && (
              <>
                <button
                  onClick={handleToggleNotifications}
                  title={notifyEnabled ? 'Mute turn alerts' : 'Enable turn alerts'}
                  className={\`px-1.5 py-1 rounded border text-[11px] \${
                    notifyEnabled
                      ? 'bg-amber-900/50 border-amber-500/70 text-amber-200'
                      : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-400'
                  }\`}
                >
                  {notifyEnabled ? '🔔' : '🔕'}
                </button>
                <button
                  onClick={handleManualRefresh}
                  disabled={busy}
                  title="Refresh board"
                  className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700 text-[11px] text-stone-300"
                >
                  ↻
                </button>
              </>
            )}`,
  },
  {
    label: 'polish walnut board tray and wooden board tiles with drag-to-move',
    guard: 'onPointerDown={pending ? (e) => handleBoardTilePointerDown(e, r, c, pending.tile) : undefined}',
    anchor:
`            className="relative shrink-0 aspect-square grid grid-cols-15 grid-rows-15 gap-[1px] sm:gap-[2px] bg-stone-800 p-[2px] sm:p-1 rounded-lg shadow-2xl border border-stone-700/80 will-change-transform"
          >
            {Array.from({ length: BOARD_SIZE }).map((_, r) =>
              Array.from({ length: BOARD_SIZE }).map((__, c) => {
                const cellKey = \`\${r},\${c}\`;
                const committed = gameState.board[r][c];
                const pending = pendingByCell[cellKey];
                const tile = pending?.tile ?? committed;
                const bonus = BONUS_GRID[r][c];
                const isLastMove = lastMoveCells.has(cellKey);
                const canDropHere = isMyTurn && !committed && !pending && !swapMode;
                const isDragTarget = rackDrag?.dragging && rackDrag.hoverCell === cellKey;

                return (
                  <button
                    key={\`\${r}-\${c}\`}
                    type="button"
                    data-board-cell={cellKey}
                    onClick={() => handleCellClick(r, c)}
                    className={\`relative w-full h-full flex items-center justify-center rounded-[2px] sm:rounded-[3px] border transition-colors \${
                      tile
                        ? pending
                          ? 'bg-amber-200 text-stone-950 border-amber-400 ring-1 ring-amber-300 z-10 cursor-pointer'
                          : isLastMove
                            ? 'bg-amber-100 text-stone-950 border-emerald-400 ring-1 ring-emerald-400/80'
                            : 'bg-stone-200 text-stone-950 border-stone-400'
                        : isDragTarget
                          ? 'bg-amber-500/35 border-amber-300 ring-2 ring-amber-300 z-10'
                          : \`\${bonusCellClasses(bonus)} \${
                              selectedTileId && canDropHere
                                ? 'hover:border-amber-400 hover:bg-stone-800/80 cursor-pointer'
                                : ''
                            }\`
                    }\`}
                  >`,
    replace:
`            className="relative shrink-0 aspect-square grid grid-cols-15 grid-rows-15 gap-[1px] sm:gap-[2px] bg-[#1e1510] p-[2px] sm:p-1 rounded-lg shadow-[0_14px_36px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,220,170,0.08)] border border-[#4a3324]/90 will-change-transform"
          >
            {Array.from({ length: BOARD_SIZE }).map((_, r) =>
              Array.from({ length: BOARD_SIZE }).map((__, c) => {
                const cellKey = \`\${r},\${c}\`;
                const committed = gameState.board[r][c];
                const pending = pendingByCell[cellKey];
                const tile = pending?.tile ?? committed;
                const bonus = BONUS_GRID[r][c];
                const isLastMove = lastMoveCells.has(cellKey);
                const canDropHere = isMyTurn && !committed && !pending && !swapMode;
                const isDragTarget = rackDrag?.dragging && rackDrag.hoverCell === cellKey;
                const isDraggingThisPending = Boolean(
                  pending && rackDrag?.dragging && rackDrag.tile.id === pending.tile.id
                );

                return (
                  <button
                    key={\`\${r}-\${c}\`}
                    type="button"
                    data-board-cell={cellKey}
                    onPointerDown={pending ? (e) => handleBoardTilePointerDown(e, r, c, pending.tile) : undefined}
                    onClick={() => handleCellClick(r, c)}
                    onContextMenu={pending ? (e) => e.preventDefault() : undefined}
                    className={\`relative w-full h-full flex items-center justify-center rounded-[2px] sm:rounded-[3px] border transition-colors \${
                      tile
                        ? isDraggingThisPending
                          ? 'opacity-30 border-dashed border-amber-400/70 bg-stone-900/60'
                          : pending
                            ? 'bg-gradient-to-b from-[#fff2cc] via-[#f7da92] to-[#e4b65c] text-[#261408] border-amber-400 ring-1 ring-amber-300 shadow-[inset_0_1px_0_rgba(255,255,245,0.9),inset_0_-1.5px_0_rgba(146,84,22,0.5),0_0_8px_rgba(251,191,36,0.3)] z-10 cursor-grab active:cursor-grabbing touch-none'
                            : isLastMove
                              ? 'bg-gradient-to-b from-[#f6e6c4] via-[#ebd19f] to-[#d8b476] text-[#261408] border-emerald-400 ring-1 ring-emerald-400/80 shadow-[inset_0_1px_0_rgba(255,250,235,0.8),inset_0_-1.5px_0_rgba(110,68,24,0.45)]'
                              : 'bg-gradient-to-b from-[#f4e2be] via-[#e7ca96] to-[#d4ad6f] text-[#261408] border-[#9c703a] shadow-[inset_0_1px_0_rgba(255,248,230,0.75),inset_0_-1.5px_0_rgba(110,68,24,0.45)]'
                        : isDragTarget
                          ? 'bg-amber-500/35 border-amber-300 ring-2 ring-amber-300 z-10'
                          : \`\${bonusCellClasses(bonus)} \${
                              selectedTileId && canDropHere
                                ? 'hover:border-amber-400 hover:bg-stone-800/80 cursor-pointer'
                                : ''
                            }\`
                    }\`}
                  >`,
  },
  {
    label: 'warm walnut ink for board tile points',
    guard: 'font-bold leading-none text-[#5a3719] pointer-events-none',
    anchor: 'font-bold leading-none text-stone-700 pointer-events-none',
    replace: 'font-bold leading-none text-[#5a3719] pointer-events-none',
  },
  {
    label: 'add bell notification toggle to desktop sidebar',
    guard: 'className={`px-2 py-1 rounded border text-xs cursor-pointer',
    anchor:
`                <button
                  onClick={handleManualRefresh}
                  disabled={busy}
                  title="Refresh board"
                  className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs text-stone-300 cursor-pointer"
                >
                  ↻
                </button>`,
    replace:
`                <button
                  onClick={handleToggleNotifications}
                  title={notifyEnabled ? 'Mute turn alerts' : 'Enable turn alerts'}
                  className={\`px-2 py-1 rounded border text-xs cursor-pointer \${
                    notifyEnabled
                      ? 'bg-amber-900/50 border-amber-500/70 text-amber-200'
                      : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-400'
                  }\`}
                >
                  {notifyEnabled ? '🔔' : '🔕'}
                </button>
                <button
                  onClick={handleManualRefresh}
                  disabled={busy}
                  title="Refresh board"
                  className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs text-stone-300 cursor-pointer"
                >
                  ↻
                </button>`,
  },
  {
    label: 'style floating drag ghost as wooden tile',
    guard: 'from-[#fff2cc] via-[#f7da92] to-[#e4b65c] text-[#261408] shadow-[0_12px_28px_rgba(0,0,0,0.72)',
    anchor:
`          className={\`fixed pointer-events-none z-[70] \${isDesktop ? 'w-[56px] h-[60px]' : 'w-12 h-13'} rounded-md border-2 border-amber-400 bg-amber-200 text-stone-950 shadow-[0_12px_28px_rgba(0,0,0,0.65)] flex items-center justify-center\`}
        >
          <span className="text-2xl font-bold leading-none">
            {rackDrag.tile.isBlank ? '★' : rackDrag.tile.letter}
          </span>
          {!rackDrag.tile.isBlank && (
            <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-stone-700 leading-none">`,
    replace:
`          className={\`fixed pointer-events-none z-[70] \${isDesktop ? 'w-[56px] h-[60px]' : 'w-12 h-13'} rounded-md border-2 border-amber-400 bg-gradient-to-b from-[#fff2cc] via-[#f7da92] to-[#e4b65c] text-[#261408] shadow-[0_12px_28px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,245,0.9),inset_0_-2px_0_rgba(146,84,22,0.5)] flex items-center justify-center\`}
        >
          <span className="text-2xl font-bold leading-none drop-shadow-[0_1px_0_rgba(255,248,230,0.5)]">
            {rackDrag.tile.isBlank ? (rackDrag.tile.letter || '★') : rackDrag.tile.letter}
          </span>
          {!rackDrag.tile.isBlank && (
            <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-[#5a3719] leading-none">`,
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
