import React, { useState, useCallback, useEffect } from 'react';
import type { DungeonSceneryProp, MegaTerminal } from '../data/dungeonLayouts';

export interface MegaEditorEnemySpawn {
  kind: 'SPECIMEN' | 'CONSTRUCT';
  x: number;
  y: number;
}

export interface MegaMapEditorData {
  grid: number[][];
  floorH: number[][];
  ceilH: number[][];
  ceilTopH: number[][];
  scenery?: DungeonSceneryProp[];
  enemies?: MegaEditorEnemySpawn[];
  terminals?: MegaTerminal[];
  start?: { x: number; y: number; dir: number };
  ascentStart?: { x: number; y: number; dir: number };
}

interface MegaMapEditorModalProps {
  layoutId: string;
  title: string;
  playerPos: { x: number; y: number };
  initialData: MegaMapEditorData;
  onApply: (data: MegaMapEditorData) => void;
  onClose: () => void;
}

type PaintMode = 'WALL' | 'FLOOR' | 'CEIL' | 'OBJ';
type PaintTool = 'BRUSH' | 'FILL';
type ObjBrushKind =
  | 'SPECIMEN'
  | 'CONSTRUCT'
  | 'SIGNAL_PYLON'
  | 'MEGA_CHAIN'
  | 'CONDUIT_STACK'
  | 'CARD_MONUMENT'
  | 'OBS_BOOTH'
  | 'SPAWN_START'
  | 'SPAWN_ASCENT'
  | `TERM:${string}`;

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
  { code: 11, label: '11 Med', color: '#10b981', tag: 'M' },
];

const FLOOR_BRUSHES: Array<{ elev: number; label: string; color: string; tag?: string }> = [
  { elev: -12.0, label: '-12 Abyss', color: '#050505', tag: '×' },
  { elev: -1.4, label: '-1.40 Deep', color: '#4c1d95', tag: '-4' },
  { elev: -1.05, label: '-1.05 Low', color: '#3730a3', tag: '-3' },
  { elev: -0.7, label: '-0.70 Mid', color: '#1d4ed8', tag: '-2' },
  { elev: -0.35, label: '-0.35 Step', color: '#0284c7', tag: '-1' },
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

const OBJ_BRUSHES: Array<{ kind: ObjBrushKind; label: string; color: string; tag: string }> = [
  { kind: 'SPECIMEN', label: 'Specimen Spawn', color: '#ef4444', tag: 'SP' },
  { kind: 'CONSTRUCT', label: 'Construct Spawn', color: '#38bdf8', tag: 'CN' },
  { kind: 'SIGNAL_PYLON', label: 'Signal Pylon', color: '#f97316', tag: 'PY' },
  { kind: 'MEGA_CHAIN', label: 'Mega Chain', color: '#94a3b8', tag: 'CH' },
  { kind: 'CONDUIT_STACK', label: 'Conduit Stack', color: '#64748b', tag: 'CD' },
  { kind: 'CARD_MONUMENT', label: 'Card Frame', color: '#22d3ee', tag: 'CF' },
  { kind: 'OBS_BOOTH', label: 'Obs Booth', color: '#a3e635', tag: 'OB' },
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
  if (elev <= -1.2) return { color: '#4c1d95', tag: '-4' };
  if (elev <= -0.85) return { color: '#3730a3', tag: '-3' };
  if (elev <= -0.5) return { color: '#1d4ed8', tag: '-2' };
  if (elev < -0.15) return { color: '#0284c7', tag: '-1' };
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
  const [scenery, setScenery] = useState<DungeonSceneryProp[]>(() =>
    (initialData.scenery || []).map((s) => ({ ...s }))
  );
  const [enemies, setEnemies] = useState<MegaEditorEnemySpawn[]>(() =>
    (initialData.enemies || []).map((e) => ({ ...e }))
  );
  const [terminals, setTerminals] = useState<MegaTerminal[]>(() =>
    (initialData.terminals || []).map((t) => ({ ...t }))
  );
  const [startSpawn, setStartSpawn] = useState<{ x: number; y: number; dir: number }>(() =>
    initialData.start ? { ...initialData.start } : { x: Math.floor(playerPos.x), y: Math.floor(playerPos.y), dir: 0 }
  );
  const [ascentSpawn, setAscentSpawn] = useState<{ x: number; y: number; dir: number }>(() =>
    initialData.ascentStart
      ? { ...initialData.ascentStart }
      : initialData.start
        ? { ...initialData.start }
        : { x: Math.floor(playerPos.x), y: Math.floor(playerPos.y), dir: 0 }
  );

  const [mode, setMode] = useState<PaintMode>('WALL');
  const [tool, setTool] = useState<PaintTool>('BRUSH');
  const [wallBrush, setWallBrush] = useState<number>(1);
  const [floorBrush, setFloorBrush] = useState<number>(0.35);
  const [ceilBrushIdx, setCeilBrushIdx] = useState<number>(2);
  const [objBrush, setObjBrush] = useState<ObjBrushKind>('SPECIMEN');
  const [isPainting, setIsPainting] = useState<boolean>(false);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [confirmWipe, setConfirmWipe] = useState<boolean>(false);

  const draftKey = `tb_mega_map_draft_${layoutId}`;

  useEffect(() => {
    const onUp = () => setIsPainting(false);
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

  const floodFill2D = (src: number[][], sx: number, sy: number, newVal: number): number[][] => {
    const h = src.length;
    const w = src[0]?.length || 0;
    const targetVal = src[sy]?.[sx];
    if (targetVal === undefined || targetVal === newVal) return src;
    const next = clone2D(src);
    const q: Array<[number, number]> = [[sx, sy]];
    next[sy][sx] = newVal;
    while (q.length > 0) {
      const [cx, cy] = q.pop()!;
      const dirs: Array<[number, number]> = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && next[ny][nx] === targetVal) {
          next[ny][nx] = newVal;
          q.push([nx, ny]);
        }
      }
    }
    return next;
  };

  const paintCell = useCallback(
    (x: number, y: number, erase = false) => {
      if (mode === 'WALL') {
        const val = erase ? 0 : wallBrush;
        setGrid((prev) => {
          if (tool === 'FILL') return floodFill2D(prev, x, y, val);
          if (prev[y][x] === val) return prev;
          const next = prev.slice();
          next[y] = prev[y].slice();
          next[y][x] = val;
          return next;
        });
      } else if (mode === 'FLOOR') {
        const val = erase ? 0.0 : floorBrush;
        setFloorH((prev) => {
          if (tool === 'FILL') return floodFill2D(prev, x, y, val);
          if (prev[y][x] === val) return prev;
          const next = prev.slice();
          next[y] = prev[y].slice();
          next[y][x] = val;
          return next;
        });
      } else if (mode === 'CEIL') {
        const brush = erase ? CEIL_BRUSHES[0] : CEIL_BRUSHES[ceilBrushIdx];
        if (tool === 'FILL') {
          const targetH = ceilH[y]?.[x];
          if (targetH !== undefined && targetH !== brush.h) {
            const h = ceilH.length;
            const w = ceilH[0]?.length || 0;
            const nextH = clone2D(ceilH);
            const nextTop = clone2D(ceilTopH);
            const q: Array<[number, number]> = [[x, y]];
            nextH[y][x] = brush.h;
            nextTop[y][x] = brush.top;
            while (q.length > 0) {
              const [cx, cy] = q.pop()!;
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const nx = cx + dx;
                const ny = cy + dy;
                if (nx >= 0 && ny >= 0 && nx < w && ny < h && nextH[ny][nx] === targetH) {
                  nextH[ny][nx] = brush.h;
                  nextTop[ny][nx] = brush.top;
                  q.push([nx, ny]);
                }
              }
            }
            setCeilH(nextH);
            setCeilTopH(nextTop);
          }
          return;
        }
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
      } else {
        // OBJ mode: enemies, scenery props, or relocating terminals
        if (erase) {
          setEnemies((prev) => prev.filter((e) => Math.floor(e.x) !== x || Math.floor(e.y) !== y));
          setScenery((prev) => prev.filter((s) => s.x !== x || s.y !== y));
          return;
        }
        if (objBrush === 'SPAWN_START') {
          setStartSpawn((prev) => ({ ...prev, x, y }));
          setStatusMsg(`Descent / Range spawn set to (${x}, ${y}).`);
        } else if (objBrush === 'SPAWN_ASCENT') {
          setAscentSpawn((prev) => ({ ...prev, x, y }));
          setStatusMsg(`Ascent spawn set to (${x}, ${y}).`);
        } else if (objBrush === 'SPECIMEN' || objBrush === 'CONSTRUCT') {
          setEnemies((prev) => {
            const filtered = prev.filter((e) => Math.floor(e.x) !== x || Math.floor(e.y) !== y);
            return [...filtered, { kind: objBrush, x: x + 0.5, y: y + 0.5 }];
          });
        } else if (objBrush.startsWith('TERM:')) {
          const termId = objBrush.slice(5);
          const targetTerm = terminals.find((t) => t.id === termId);
          if (!targetTerm) return;
          const oldX = targetTerm.x;
          const oldY = targetTerm.y;
          const tileCode =
            targetTerm.kind === 'WEAPON_CACHE' ? 10 : targetTerm.kind === 'MED_STATION' ? 11 : 6;
          setGrid((prev) => {
            const next = clone2D(prev);
            if (next[oldY]?.[oldX] === 6 || next[oldY]?.[oldX] === 10 || next[oldY]?.[oldX] === 11) {
              next[oldY][oldX] = 0;
            }
            next[y][x] = tileCode;
            return next;
          });
          setTerminals((prev) => prev.map((t) => (t.id === termId ? { ...t, x, y } : t)));
        } else {
          const propKind = objBrush as DungeonSceneryProp['kind'];
          setScenery((prev) => {
            const filtered = prev.filter((s) => s.x !== x || s.y !== y);
            return [...filtered, { x, y, kind: propKind }];
          });
        }
      }
    },
    [mode, tool, wallBrush, floorBrush, ceilBrushIdx, ceilH, ceilTopH, objBrush, terminals]
  );

  const handleApplyAndWalk = () => {
    const payload: MegaMapEditorData = {
      grid: clone2D(grid),
      floorH: clone2D(floorH),
      ceilH: clone2D(ceilH),
      ceilTopH: clone2D(ceilTopH),
      scenery: scenery.map((s) => ({ ...s })),
      enemies: enemies.map((e) => ({ ...e })),
      terminals: terminals.map((t) => ({ ...t })),
      start: { ...startSpawn },
      ascentStart: { ...ascentSpawn },
    };
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(payload));
    } catch {}
    onApply(payload);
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
        if (Array.isArray(parsed?.scenery)) setScenery(parsed.scenery);
        if (Array.isArray(parsed?.enemies)) setEnemies(parsed.enemies);
        if (Array.isArray(parsed?.terminals)) setTerminals(parsed.terminals);
        if (parsed?.start) setStartSpawn(parsed.start);
        if (parsed?.ascentStart) setAscentSpawn(parsed.ascentStart);
        setStatusMsg('Loaded saved draft from localStorage.');
      }
    } catch {
      setStatusMsg('Failed to parse saved draft.');
    }
  };

  const handleWipeMap = () => {
    if (!confirmWipe) {
      setConfirmWipe(true);
      setStatusMsg('Click CONFIRM WIPE to clear interior, floors, ceilings, props & spawns.');
      return;
    }
    const h = grid.length;
    const w = grid[0]?.length || 32;
    const cleanGrid = Array.from({ length: h }, (_, y) =>
      Array.from({ length: w }, (_, x) => (y === 0 || y === h - 1 || x === 0 || x === w - 1 ? 1 : 0))
    );
    const cleanFloor = Array.from({ length: h }, () => Array(w).fill(0));
    const cleanCeil = Array.from({ length: h }, () => Array(w).fill(99));
    const cleanCeilTop = Array.from({ length: h }, () => Array(w).fill(99));
    setGrid(cleanGrid);
    setFloorH(cleanFloor);
    setCeilH(cleanCeil);
    setCeilTopH(cleanCeilTop);
    setScenery([]);
    setEnemies([]);
    setConfirmWipe(false);
    setStatusMsg('Map wiped clean (perimeter walls & terminal list preserved).');
  };

  const handleCopyExport = async () => {
    const payload = JSON.stringify({ layoutId, grid, floorH, ceilH, ceilTopH, scenery, enemies, terminals, start: startSpawn, ascentStart: ascentSpawn });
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

  // Fast lookup maps for rendering overlays
  const enemyMap = new Map<string, MegaEditorEnemySpawn>();
  for (const e of enemies) enemyMap.set(`${Math.floor(e.x)},${Math.floor(e.y)}`, e);
  const propMap = new Map<string, DungeonSceneryProp>();
  for (const s of scenery) propMap.set(`${s.x},${s.y}`, s);
  const termMap = new Map<string, MegaTerminal>();
  for (const t of terminals) termMap.set(`${t.x},${t.y}`, t);

  return (
    <div
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="absolute inset-0 z-[200] bg-black/92 flex items-center justify-center p-2 font-mono select-none overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        className="w-full h-full max-w-[1160px] flex flex-col bg-[#0a0e13] border border-[#334155] border-l-2 border-l-[#10b981] p-2.5 shadow-[0_0_36px_rgba(0,0,0,0.95)] overflow-hidden"
      >
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#1e293b] pb-2">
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
              onClick={handleWipeMap}
              onMouseLeave={() => setConfirmWipe(false)}
              className={`px-2.5 py-1 border text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer ${
                confirmWipe
                  ? 'bg-[#991b1b] hover:bg-[#b91c1c] border-[#f87171] text-[#fef2f2]'
                  : 'bg-[#450a0a] hover:bg-[#7f1d1d] border-[#ef4444]/70 text-[#fecaca]'
              }`}
            >
              {confirmWipe ? 'CONFIRM WIPE' : 'WIPE MAP'}
            </button>
            <button
              type="button"
              onClick={handleLoadDraft}
              className="px-2.5 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.12em] text-[#cbd5e1] cursor-pointer"
            >
              LOAD DRAFT
            </button>
            <button
              type="button"
              onClick={handleCopyExport}
              className="px-2.5 py-1 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.12em] text-[#e0f2fe] cursor-pointer"
            >
              COPY JSON
            </button>
            <button
              type="button"
              onClick={handleApplyAndWalk}
              className="px-3 py-1 bg-[#065f46] hover:bg-[#047857] border border-[#34d399] text-[10px] font-bold uppercase tracking-[0.14em] text-[#ecfdf5] cursor-pointer"
            >
              APPLY &amp; WALK
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.12em] text-[#94a3b8] cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>

        <div className="mt-2 flex-1 min-h-0 flex flex-col lg:flex-row-reverse items-stretch justify-center gap-4 overflow-hidden">
          {/* Left: 32x32 Interactive Grid — sized purely in % of stage height so CSS scale never clips it */}
          <div className="flex-1 min-h-0 min-w-0 flex flex-col items-center justify-center overflow-hidden">
            <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
              <div
                className="grid border border-[#334155] bg-[#020617] h-full max-w-full aspect-square"
                style={{
                  gridTemplateColumns: `repeat(${W}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${H}, minmax(0, 1fr))`,
                }}
              >
              {grid.map((row, y) =>
                row.map((tile, x) => {
                  const key = `${x},${y}`;
                  const elev = floorH[y]?.[x] ?? 0;
                  const ch = ceilH[y]?.[x] ?? 99;
                  const isPlayer = x === px && y === py;
                  const en = enemyMap.get(key);
                  const prop = propMap.get(key);
                  const term = termMap.get(key);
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
                  const propMeta = prop ? OBJ_BRUSHES.find((b) => b.kind === prop.kind) : null;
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
                        if (isPainting && tool === 'BRUSH' && !objBrush.startsWith('TERM:') && objBrush !== 'SPAWN_START' && objBrush !== 'SPAWN_ASCENT') {
                          paintCell(x, y, e.buttons === 2);
                        }
                      }}
                      className={`border-[0.5px] relative cursor-crosshair flex items-center justify-center overflow-hidden ${
                        isWall ? 'border-black/60 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.28)]' : 'border-white/10'
                      }`}
                      style={{ backgroundColor: bg }}
                    >
                      {tag && !isPlayer && !en && !propMeta && (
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
                      {propMeta && !en && (
                        <span
                          className="absolute inset-[1px] flex items-center justify-center text-[7px] leading-none font-black text-black pointer-events-none rounded-[2px]"
                          style={{ backgroundColor: propMeta.color }}
                        >
                          {propMeta.tag}
                        </span>
                      )}
                      {en && (
                        <span
                          className="absolute inset-[1px] flex items-center justify-center text-[7px] leading-none font-black text-white pointer-events-none rounded-full border border-black"
                          style={{ backgroundColor: en.kind === 'SPECIMEN' ? '#dc2626' : '#0284c7' }}
                        >
                          {en.kind === 'SPECIMEN' ? 'S' : 'C'}
                        </span>
                      )}
                      {term && (
                        <div className="absolute bottom-0 left-0 w-1.5 h-1.5 bg-[#4ade80] border border-black pointer-events-none" />
                      )}
                      {startSpawn.x === x && startSpawn.y === y && (
                        <span className="absolute inset-[1px] flex items-center justify-center text-[7px] leading-none font-black text-black bg-[#4ade80] border border-black pointer-events-none">
                          D0
                        </span>
                      )}
                      {ascentSpawn.x === x && ascentSpawn.y === y && (startSpawn.x !== x || startSpawn.y !== y) && (
                        <span className="absolute inset-[1px] flex items-center justify-center text-[7px] leading-none font-black text-black bg-[#fbbf24] border border-black pointer-events-none">
                          A0
                        </span>
                      )}
                      {isPlayer && (
                        <div className="absolute inset-1 rounded-full bg-[#fde047] border border-black pointer-events-none" />
                      )}
                    </div>
                  );
                })
              )}
            </div>
            </div>
            <div className="mt-1 text-[10px] text-[#94a3b8] flex flex-wrap gap-3 shrink-0">
              <span>LMB: Paint | RMB: Erase | Yellow: Player ({px},{py}) | S/C: Enemies</span>
              {hoverCell && (
                <span className="text-[#38bdf8]">
                  ({hoverCell.x},{hoverCell.y}) Tile={grid[hoverCell.y][hoverCell.x]} Floor={floorH[hoverCell.y][hoverCell.x]}m Ceil={ceilH[hoverCell.y][hoverCell.x] >= 90 ? 'Open' : ceilH[hoverCell.y][hoverCell.x] + 'm'}
                </span>
              )}
            </div>
          </div>

          {/* Left: Mode & Brush Palette (clear of right-edge SYS // DEV) */}
          <div className="w-full lg:w-72 shrink-0 flex flex-col gap-2.5 overflow-y-auto pr-1">
            <div className="grid grid-cols-4 gap-1">
              {(['WALL', 'FLOOR', 'CEIL', 'OBJ'] as PaintMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] border cursor-pointer ${
                    mode === m
                      ? 'bg-[#064e3b] border-[#34d399] text-[#ecfdf5]'
                      : 'bg-[#0f172a] border-[#334155] text-[#94a3b8]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {mode !== 'OBJ' && (
              <div className="grid grid-cols-2 gap-1">
                {(['BRUSH', 'FILL'] as PaintTool[]).map((tl) => (
                  <button
                    key={tl}
                    type="button"
                    onClick={() => setTool(tl)}
                    className={`py-1 text-[10px] font-bold uppercase tracking-[0.14em] border cursor-pointer ${
                      tool === tl
                        ? 'bg-[#082f49] border-[#38bdf8] text-[#e0f2fe]'
                        : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                    }`}
                  >
                    {tl === 'BRUSH' ? 'BRUSH' : 'BUCKET FILL'}
                  </button>
                ))}
              </div>
            )}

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

            {mode === 'OBJ' && (
              <div className="flex flex-col gap-2">
                <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#4ade80]">
                  PLAYER SPAWNS
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setObjBrush('SPAWN_START')}
                    className={`flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-bold uppercase border cursor-pointer ${
                      objBrush === 'SPAWN_START'
                        ? 'bg-[#064e3b] border-[#4ade80] text-[#ecfdf5]'
                        : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                    }`}
                  >
                    <span className="w-4 h-4 shrink-0 flex items-center justify-center text-[8px] font-black text-black bg-[#4ade80] border border-black">
                      D0
                    </span>
                    <span className="truncate">Descent ({startSpawn.x},{startSpawn.y})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setObjBrush('SPAWN_ASCENT')}
                    className={`flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-bold uppercase border cursor-pointer ${
                      objBrush === 'SPAWN_ASCENT'
                        ? 'bg-[#451a03] border-[#fbbf24] text-[#fef3c7]'
                        : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                    }`}
                  >
                    <span className="w-4 h-4 shrink-0 flex items-center justify-center text-[8px] font-black text-black bg-[#fbbf24] border border-black">
                      A0
                    </span>
                    <span className="truncate">Ascent ({ascentSpawn.x},{ascentSpawn.y})</span>
                  </button>
                </div>

                <div className="text-[9px] font-bold uppercase tracking-[0.16em] text-[#94a3b8]">
                  ENEMIES &amp; PROPS (RMB ERASES)
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {OBJ_BRUSHES.map((b) => (
                    <button
                      key={b.kind}
                      type="button"
                      onClick={() => setObjBrush(b.kind)}
                      className={`flex items-center gap-2 px-2 py-1.5 text-[10px] font-bold uppercase border cursor-pointer ${
                        objBrush === b.kind
                          ? 'bg-[#1e293b] border-[#38bdf8] text-[#f8fafc]'
                          : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                      }`}
                    >
                      <span
                        className="w-4 h-4 shrink-0 flex items-center justify-center text-[8px] font-black text-black border border-white/30"
                        style={{ backgroundColor: b.color }}
                      >
                        {b.tag}
                      </span>
                      <span className="truncate">{b.label}</span>
                    </button>
                  ))}
                </div>

                {terminals.length > 0 && (
                  <>
                    <div className="mt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-[#4ade80]">
                      MOVE TERMINAL (ANY ELEVATION)
                    </div>
                    <div className="flex flex-col gap-1">
                      {terminals.map((t) => {
                        const tk: ObjBrushKind = `TERM:${t.id}`;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setObjBrush(tk)}
                            className={`text-left px-2 py-1.5 text-[9px] font-bold uppercase border cursor-pointer truncate ${
                              objBrush === tk
                                ? 'bg-[#064e3b] border-[#4ade80] text-[#ecfdf5]'
                                : 'bg-[#090d12] border-[#1e293b] text-[#94a3b8]'
                            }`}
                          >
                            [{t.x},{t.y}] {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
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
