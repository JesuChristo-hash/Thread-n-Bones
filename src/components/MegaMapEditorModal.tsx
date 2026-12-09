import React, { useState, useCallback, useEffect } from 'react';

export interface MegaMapEditorData {
  grid: number[][];
  floorH: number[][];
  ceilH: number[][];
  ceilTopH: number[][];
}

interface MegaMapEditorModalProps {
  layoutId: string;
  title: string;
  playerPos: { x: number; y: number };
  initialData: MegaMapEditorData;
  onApply: (data: MegaMapEditorData) => void;
  onClose: () => void;
}

type PaintMode = 'WALL' | 'FLOOR' | 'CEIL';

const WALL_BRUSHES: Array<{ code: number; label: string; color: string; tag?: string }> = [
  { code: 0, label: '0 Open', color: '#1c1917' },
  { code: 1, label: '1 Wall', color: '#d6d3d1' },
  { code: 4, label: '4 BH-A', color: '#f59e0b', tag: 'A' },
  { code: 5, label: '5 Vent', color: '#78716c', tag: '5' },
  { code: 6, label: '6 Term', color: '#22c55e', tag: 'T' },
  { code: 7, label: '7 Light', color: '#fde047', tag: '7' },
  { code: 8, label: '8 Frame', color: '#a8a29e', tag: '8' },
  { code: 9, label: '9 BH-B', color: '#ef4444', tag: 'B' },
  { code: 10, label: '10 Cyan', color: '#06b6d4', tag: 'C' },
];

const FLOOR_BRUSHES: Array<{ elev: number; label: string; color: string; tag?: string }> = [
  { elev: -12.0, label: '-12 Abyss', color: '#050505', tag: '×' },
  { elev: -1.2, label: '-1.2 Basin', color: '#312e81', tag: '-2' },
  { elev: -0.6, label: '-0.6 Pit', color: '#2563eb', tag: '-1' },
  { elev: 0.0, label: '0.0 Ground', color: '#1c1917' },
  { elev: 0.35, label: '+0.35 Step', color: '#65a30d', tag: '+1' },
  { elev: 0.7, label: '+0.70 Mid', color: '#d97706', tag: '+2' },
  { elev: 1.05, label: '+1.05 High', color: '#ea580c', tag: '+3' },
  { elev: 1.4, label: '+1.40 Deck', color: '#e11d48', tag: '+4' },
];

const CEIL_BRUSHES: Array<{ h: number; top: number; label: string; color: string; tag?: string }> = [
  { h: 99, top: 99, label: 'Open Sky', color: '#1c1917' },
  { h: 1.8, top: 99, label: '1.8m Low Roof', color: '#d946ef', tag: '1.8' },
  { h: 2.4, top: 3.2, label: '2.4m Beam', color: '#8b5cf6', tag: '2.4' },
  { h: 3.0, top: 4.0, label: '3.0m Viaduct', color: '#38bdf8', tag: '3.0' },
];

function clone2D(m: number[][]): number[][] {
  return m.map((row) => row.slice());
}

function getWallColor(code: number): string {
  const found = WALL_BRUSHES.find((b) => b.code === code);
  return found ? found.color : '#64748b';
}

function getFloorMeta(elev: number): { color: string; tag?: string } {
  if (elev <= -5.0) return { color: '#050505', tag: '×' };
  if (elev <= -0.9) return { color: '#312e81', tag: '-2' };
  if (elev < -0.1) return { color: '#2563eb', tag: '-1' };
  if (elev < 0.15) return { color: '#1c1917' };
  if (elev < 0.5) return { color: '#65a30d', tag: '+1' };
  if (elev < 0.85) return { color: '#d97706', tag: '+2' };
  if (elev < 1.2) return { color: '#ea580c', tag: '+3' };
  return { color: '#e11d48', tag: '+4' };
}

function getCeilMeta(h: number): { color: string; tag?: string } {
  if (h >= 90) return { color: '#1c1917' };
  if (h <= 2.0) return { color: '#d946ef', tag: '1.8' };
  if (h <= 2.7) return { color: '#8b5cf6', tag: '2.4' };
  return { color: '#38bdf8', tag: '3.0' };
}

export default function MegaMapEditorModal({
  layoutId,
  title,
  playerPos,
  initialData,
  onApply,
  onClose,
}: MegaMapEditorModalProps) {
  const [grid, setGrid] = useState<number[][]>(() => clone2D(initialData.grid));
  const [floorH, setFloorH] = useState<number[][]>(() => clone2D(initialData.floorH));
  const [ceilH, setCeilH] = useState<number[][]>(() => clone2D(initialData.ceilH));
  const [ceilTopH, setCeilTopH] = useState<number[][]>(() => clone2D(initialData.ceilTopH));

  const [mode, setMode] = useState<PaintMode>('WALL');
  const [wallBrush, setWallBrush] = useState<number>(1);
  const [floorBrush, setFloorBrush] = useState<number>(0.35);
  const [ceilBrushIdx, setCeilBrushIdx] = useState<number>(2);
  const [isPainting, setIsPainting] = useState<boolean>(false);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const draftKey = `tb_mega_map_draft_${layoutId}`;

  useEffect(() => {
    const onUp = () => setIsPainting(false);
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  const paintCell = useCallback(
    (x: number, y: number, erase = false) => {
      if (mode === 'WALL') {
        const val = erase ? 0 : wallBrush;
        setGrid((prev) => {
          if (prev[y][x] === val) return prev;
          const next = prev.slice();
          next[y] = prev[y].slice();
          next[y][x] = val;
          return next;
        });
      } else if (mode === 'FLOOR') {
        const val = erase ? 0.0 : floorBrush;
        setFloorH((prev) => {
          if (prev[y][x] === val) return prev;
          const next = prev.slice();
          next[y] = prev[y].slice();
          next[y][x] = val;
          return next;
        });
      } else {
        const brush = erase ? CEIL_BRUSHES[0] : CEIL_BRUSHES[ceilBrushIdx];
        setCeilH((prev) => {
          if (prev[y][x] === brush.h) return prev;
          const next = prev.slice();
          next[y] = prev[y].slice();
          next[y][x] = brush.h;
          return next;
        });
        setCeilTopH((prev) => {
          if (prev[y][x] === brush.top) return prev;
          const next = prev.slice();
          next[y] = prev[y].slice();
          next[y][x] = brush.top;
          return next;
        });
      }
    },
    [mode, wallBrush, floorBrush, ceilBrushIdx]
  );

  const handleApplyAndWalk = () => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ grid, floorH, ceilH, ceilTopH }));
    } catch {}
    onApply({
      grid: clone2D(grid),
      floorH: clone2D(floorH),
      ceilH: clone2D(ceilH),
      ceilTopH: clone2D(ceilTopH),
    });
    onClose();
  };

  const handleLoadDraft = () => {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) {
        setStatusMsg('No saved draft for this sector.');
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.grid) && Array.isArray(parsed?.floorH)) {
        setGrid(clone2D(parsed.grid));
        setFloorH(clone2D(parsed.floorH));
        if (Array.isArray(parsed?.ceilH)) setCeilH(clone2D(parsed.ceilH));
        if (Array.isArray(parsed?.ceilTopH)) setCeilTopH(clone2D(parsed.ceilTopH));
        setStatusMsg('Loaded saved draft from localStorage.');
      }
    } catch {
      setStatusMsg('Failed to parse saved draft.');
    }
  };

  const handleCopyExport = async () => {
    const payload = JSON.stringify({ layoutId, grid, floorH, ceilH, ceilTopH });
    try {
      await navigator.clipboard.writeText(payload);
      setStatusMsg('Copied JSON export to clipboard.');
    } catch {
      setStatusMsg('Clipboard blocked — check browser permissions.');
    }
  };

  const H = grid.length;
  const W = grid[0]?.length || 32;
  const px = Math.floor(playerPos.x);
  const py = Math.floor(playerPos.y);

  return (
    <div
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="absolute inset-0 z-50 bg-black/88 flex items-center justify-center p-2 sm:p-4 font-mono select-none overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full max-w-5xl max-h-full flex flex-col bg-[#0a0e13] border border-[#334155] border-l-2 border-l-[#10b981] p-3 sm:p-4 shadow-[0_0_36px_rgba(0,0,0,0.95)] overflow-hidden"
      >
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] pb-2.5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#34d399]">
              DEV // 2D SECTOR PAINTER ({W}x{H})
            </div>
            <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">
              {title}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleLoadDraft}
              className="px-2.5 py-1.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.12em] text-[#cbd5e1] cursor-pointer"
            >
              LOAD DRAFT
            </button>
            <button
              type="button"
              onClick={handleCopyExport}
              className="px-2.5 py-1.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.12em] text-[#e0f2fe] cursor-pointer"
            >
              COPY JSON
            </button>
            <button
              type="button"
              onClick={handleApplyAndWalk}
              className="px-3 py-1.5 bg-[#065f46] hover:bg-[#047857] border border-[#34d399] text-[10px] font-bold uppercase tracking-[0.14em] text-[#ecfdf5] cursor-pointer"
            >
              APPLY &amp; WALK
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.12em] text-[#94a3b8] cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>

        <div className="mt-3 flex-1 min-h-0 flex flex-col lg:flex-row gap-3 overflow-y-auto">
          {/* Left: 32x32 Interactive Grid */}
          <div className="flex-1 flex flex-col items-center justify-center min-w-0">
            <div
              className="grid border border-[#334155] bg-[#020617]"
              style={{
                gridTemplateColumns: `repeat(${W}, minmax(0, 1fr))`,
                gridTemplateRows: `repeat(${H}, minmax(0, 1fr))`,
                width: 'min(70vh, 100%)',
                aspectRatio: '1 / 1',
              }}
            >
              {grid.map((row, y) =>
                row.map((tile, x) => {
                  const elev = floorH[y]?.[x] ?? 0;
                  const ch = ceilH[y]?.[x] ?? 99;
                  const isPlayer = x === px && y === py;
                  const wallMeta = WALL_BRUSHES.find((b) => b.code === tile);
                  const floorMeta = getFloorMeta(elev);
                  const ceilMeta = getCeilMeta(ch);
                  const isWall = tile !== 0;
                  let bg = isWall ? getWallColor(tile) : floorMeta.color;
                  let tag = isWall ? wallMeta?.tag : floorMeta.tag;
                  if (mode === 'CEIL' && ch < 90) {
                    bg = ceilMeta.color;
                    tag = ceilMeta.tag;
                  }
                  return (
                    <div
                      key={`${x}-${y}`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        setIsPainting(true);
                        paintCell(x, y, e.button === 2);
                      }}
                      onPointerEnter={(e) => {
                        setHoverCell({ x, y });
                        if (isPainting) paintCell(x, y, e.buttons === 2);
                      }}
                      className={`border-[0.5px] relative cursor-crosshair flex items-center justify-center overflow-hidden ${
                        isWall ? 'border-black/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)]' : 'border-white/10'
                      }`}
                      style={{ backgroundColor: bg }}
                    >
                      {tag && !isPlayer && (
                        <span className="absolute inset-0 flex items-center justify-center text-[7px] leading-none font-black tracking-tighter text-black/85 drop-shadow-[0_0_1px_rgba(255,255,255,0.85)] pointer-events-none">
                          {tag}
                        </span>
                      )}
                      {ch < 90 && mode !== 'CEIL' && (
                        <div
                          className="absolute top-0 right-0 w-1.5 h-1.5 pointer-events-none"
                          style={{ backgroundColor: ceilMeta.color }}
                        />
                      )}
                      {isPlayer && (
                        <div className="absolute inset-0.5 rounded-full bg-[#fde047] border border-black pointer-events-none" />
                      )}
                    </div>
                  );
                })
              )}
            </div>
            <div className="mt-1.5 text-[10px] text-[#94a3b8] flex flex-wrap gap-3">
              <span>LMB: Paint | RMB: Erase | Yellow dot: Player ({px}, {py})</span>
              {hoverCell && (
                <span className="text-[#38bdf8]">
                  Cursor: ({hoverCell.x}, {hoverCell.y}) | Tile={grid[hoverCell.y][hoverCell.x]} | Floor={floorH[hoverCell.y][hoverCell.x]}m | Ceil={ceilH[hoverCell.y][hoverCell.x] >= 90 ? 'Open' : ceilH[hoverCell.y][hoverCell.x] + 'm'}
                </span>
              )}
            </div>
          </div>

          {/* Right: Mode & Brush Palette */}
          <div className="w-full lg:w-64 shrink-0 flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-1">
              {(['WALL', 'FLOOR', 'CEIL'] as PaintMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] border cursor-pointer ${
                    mode === m
                      ? 'bg-[#064e3b] border-[#34d399] text-[#ecfdf5]'
                      : 'bg-[#0f172a] border-[#334155] text-[#94a3b8]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {mode === 'WALL' && (
              <div className="grid grid-cols-2 gap-1.5">
                {WALL_BRUSHES.map((b) => (
                  <button
                    key={b.code}
                    type="button"
                    onClick={() => setWallBrush(b.code)}
                    className={`flex items-center gap-2 px-2 py-1.5 text-[10px] font-bold uppercase border cursor-pointer ${
                      wallBrush === b.code
                        ? 'bg-[#1e293b] border-[#38bdf8] text-[#f8fafc]'
                        : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                    }`}
                  >
                    <span className="w-3 h-3 shrink-0 border border-white/30" style={{ backgroundColor: b.color }} />
                    <span className="truncate">{b.label}</span>
                  </button>
                ))}
              </div>
            )}

            {mode === 'FLOOR' && (
              <div className="grid grid-cols-2 gap-1.5">
                {FLOOR_BRUSHES.map((b) => (
                  <button
                    key={b.elev}
                    type="button"
                    onClick={() => setFloorBrush(b.elev)}
                    className={`flex items-center gap-2 px-2 py-1.5 text-[10px] font-bold uppercase border cursor-pointer ${
                      floorBrush === b.elev
                        ? 'bg-[#1e293b] border-[#2dd4bf] text-[#f8fafc]'
                        : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                    }`}
                  >
                    <span className="w-3 h-3 shrink-0 border border-white/30" style={{ backgroundColor: b.color }} />
                    <span className="truncate">{b.label}</span>
                  </button>
                ))}
              </div>
            )}

            {mode === 'CEIL' && (
              <div className="flex flex-col gap-1.5">
                {CEIL_BRUSHES.map((b, idx) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setCeilBrushIdx(idx)}
                    className={`flex items-center gap-2 px-2 py-1.5 text-[10px] font-bold uppercase border cursor-pointer ${
                      ceilBrushIdx === idx
                        ? 'bg-[#1e293b] border-[#c084fc] text-[#f8fafc]'
                        : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                    }`}
                  >
                    <span className="w-3 h-3 shrink-0 border border-white/30" style={{ backgroundColor: b.color }} />
                    <span className="truncate">{b.label}</span>
                  </button>
                ))}
              </div>
            )}

            {statusMsg && (
              <div className="px-2.5 py-2 bg-[#0f172a] border border-[#38bdf8]/50 text-[10px] text-[#7dd3fc]">
                {statusMsg}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
