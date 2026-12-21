import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { subscribeToScrabblePush, unsubscribeFromScrabblePush, triggerScrabblePush } from '../utils/scrabblePush';
import { lookupScrabbleDefinition, type WordDefinition } from '../utils/scrabbleDefinitions';
import {
  BOARD_SIZE,
  BONUS_GRID,
  BonusType,
  Placement,
  ScrabbleGameState,
  Tile,
  applyPassMove,
  applyPlayMove,
  applySwapMove,
  createInitialGameState,
  loadEnableDictionary,
  shuffleArray,
  validateAndScoreMove,
} from '../utils/scrabbleEngine';
import {
  ScrabbleRoomSnapshot,
  commitScrabbleState,
  createScrabbleRoom,
  fetchScrabbleRoom,
  subscribeScrabbleRoom,
} from '../utils/scrabbleSync';

export interface ScrabbleScreenProps {
  onExit: () => void;
  initialRoomCode?: string;
}

interface SavedRoomMeta {
  code: string;
  seat: 0 | 1;
  playerName: string;
  updatedAt: number;
}

interface RackDragState {
  tile: Tile;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  dragging: boolean;
  hoverCell: string | null;
  fromBoard?: { r: number; c: number };
}

type WordDict = Set<string>;
type PointerRecord = Record<number, { x: number; y: number }>;
type PlacementRecord = Record<string, Placement>;
type TileRecord = Record<string, Tile>;

const STORAGE_KEY = 'tnb_scrabble_recent_v1';

async function sendTurnNotification(title: string, body: string, tag: string) {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return;
  }
  try {
    if ('serviceWorker' in navigator) {
      const reg =
        (await navigator.serviceWorker.getRegistration('/sw.js')) ||
        (await navigator.serviceWorker.register('/sw.js'));
      await navigator.serviceWorker.ready;
      await reg.showNotification(title, { body, tag });
      return;
    }
  } catch {
    // fall through to desktop Notification constructor
  }
  try {
    new Notification(title, { body, tag });
  } catch {
    // ignore restricted contexts
  }
}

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
}
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const MIN_SCALE = 1;
const MAX_SCALE = 2.6;

function loadRecentRooms(): SavedRoomMeta[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecentRoom(entry: SavedRoomMeta): SavedRoomMeta[] {
  const existing = loadRecentRooms().filter((r) => r.code !== entry.code);
  const next = [entry, ...existing].slice(0, 6);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

function setTilesQueryParam(code: string | null) {
  try {
    const url = new URL(window.location.href);
    if (code) url.searchParams.set('tiles', code);
    else url.searchParams.delete('tiles');
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore history errors in sandboxed frames
  }
}

function bonusLabel(bonus: BonusType): string {
  switch (bonus) {
    case 'TW':
      return '3W';
    case 'DW':
      return '2W';
    case 'TL':
      return '3L';
    case 'DL':
      return '2L';
    case 'STAR':
      return '★';
    default:
      return '';
  }
}

function bonusCellClasses(bonus: BonusType): string {
  switch (bonus) {
    case 'TW':
      return 'bg-rose-950/90 text-rose-200 border-rose-800/70';
    case 'DW':
      return 'bg-amber-950/75 text-amber-200 border-amber-800/60';
    case 'TL':
      return 'bg-sky-950/90 text-sky-200 border-sky-800/70';
    case 'DL':
      return 'bg-cyan-950/70 text-cyan-200 border-cyan-800/50';
    case 'STAR':
      return 'bg-amber-900/70 text-amber-200 border-amber-600/70';
    default:
      return 'bg-stone-900/90 text-stone-600 border-stone-800/80';
  }
}

export default function ScrabbleScreen({ onExit, initialRoomCode }: ScrabbleScreenProps) {
  // Responsive HUD breakpoint (desktop >= 1024px & >= 580px tall vs mobile)
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px) and (min-height: 580px)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px) and (min-height: 580px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Live visualViewport height clamp so mobile Chrome address-bar collapse never pushes the dock off-screen
  const [vpHeight, setVpHeight] = useState(null as number | null);
  useEffect(() => {
    let t1: number | undefined;
    let t2: number | undefined;
    const syncVp = () => {
      const vals = [
        window.visualViewport?.height,
        window.innerHeight,
        document.documentElement.clientHeight,
      ].filter((v): v is number => typeof v === 'number' && v > 0);
      if (vals.length) {
        setVpHeight(Math.floor(Math.min(...vals)));
      }
    };
    const scheduleSync = () => {
      syncVp();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      t1 = window.setTimeout(syncVp, 150);
      t2 = window.setTimeout(syncVp, 350);
    };
    scheduleSync();
    window.addEventListener('resize', scheduleSync);
    window.addEventListener('orientationchange', scheduleSync);
    window.visualViewport?.addEventListener('resize', scheduleSync);
    window.visualViewport?.addEventListener('scroll', scheduleSync);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('orientationchange', scheduleSync);
      window.visualViewport?.removeEventListener('resize', scheduleSync);
      window.visualViewport?.removeEventListener('scroll', scheduleSync);
    };
  }, []);

  // Dictionary state
  const [dictionary, setDictionary] = useState<WordDict | null>(null);
  const [dictStatus, setDictStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  // Session mode & lobby state
  const [mode, setMode] = useState<'LOBBY' | 'ONLINE' | 'LOCAL'>('LOBBY');
  const [roomCode, setRoomCode] = useState<string>('');
  const [roomVersion, setRoomVersion] = useState<number>(1);
  const [mySeat, setMySeat] = useState<0 | 1>(0);
  const [gameState, setGameState] = useState<ScrabbleGameState | null>(null);
  const [recentRooms, setRecentRooms] = useState<SavedRoomMeta[]>(() => loadRecentRooms());

  // Lobby form inputs
  const [hostName, setHostName] = useState<string>('Ken');
  const [guestName, setGuestName] = useState<string>('Skye');
  const [joinCodeInput, setJoinCodeInput] = useState<string>(initialRoomCode?.toUpperCase() || '');
  const [strictDictOption, setStrictDictOption] = useState<boolean>(true);
  const [lobbyError, setLobbyError] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  // Seat picker when joining an existing room on an unrecognized device
  const [pendingJoinRoom, setPendingJoinRoom] = useState<ScrabbleRoomSnapshot | null>(null);
  const [claimNameInput, setClaimNameInput] = useState<string>('Skye');

  // Gameplay interaction state
  const [pendingPlacements, setPendingPlacements] = useState<Placement[]>([]);
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [rackOrder, setRackOrder] = useState<string[]>([]);
  const [blankTarget, setBlankTarget] = useState<{ r: number; c: number; tile: Tile } | null>(null);
  const [swapMode, setSwapMode] = useState<boolean>(false);
  const [swapTileIds, setSwapTileIds] = useState<string[]>([]);
  const [passConfirm, setPassConfirm] = useState<boolean>(false);
  const [passCurtain, setPassCurtain] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [dismissedGameOver, setDismissedGameOver] = useState<boolean>(false);
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() =>
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
  );
  const prevTurnNumberRef = useRef<number | null>(null);
  useEffect(() => {
    if (gameState?.status !== 'FINISHED') setDismissedGameOver(false);
  }, [gameState?.status, gameState?.turnNumber]);

  // Unified rack drag state (reorder in hand + drag straight onto board)
  const [rackDrag, setRackDrag] = useState<RackDragState | null>(null);
  const rackDragRef = useRef<RackDragState | null>(null);
  const rackContainerRef = useRef<HTMLDivElement | null>(null);
  const suppressRackClickUntilRef = useRef<number>(0);

  // Board zoom & pan state
  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef<number>(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointersRef = useRef<PointerRecord>({});
  const gestureRef = useRef<{
    startPan: { x: number; y: number };
    startPoint: { x: number; y: number };
    startDist: number;
    startScale: number;
    startMid: { x: number; y: number };
    dragged: boolean;
  }>({
    startPan: { x: 0, y: 0 },
    startPoint: { x: 0, y: 0 },
    startDist: 0,
    startScale: 1,
    startMid: { x: 0, y: 0 },
    dragged: false,
  });
  const suppressBoardClickUntilRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  // Load ENABLE dictionary once on mount
  useEffect(() => {
    let alive = true;
    loadEnableDictionary()
      .then((dict) => {
        if (!alive) return;
        setDictionary(dict);
        setDictStatus('ready');
      })
      .catch(() => {
        if (!alive) return;
        setDictStatus('error');
      });
    return () => {
      alive = false;
    };
  }, []);

  const clampPan = useCallback((nextX: number, nextY: number, nextScale: number) => {
    if (nextScale <= 1.01) return { x: 0, y: 0 };
    const rect = stageRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 360;
    const h = rect?.height ?? 360;
    const maxX = (w * (nextScale - 1)) / 2 + 28;
    const maxY = (h * (nextScale - 1)) / 2 + 28;
    return {
      x: Math.max(-maxX, Math.min(maxX, nextX)),
      y: Math.max(-maxY, Math.min(maxY, nextY)),
    };
  }, []);

  const applyZoom = useCallback(
    (targetScale: number) => {
      const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, Number(targetScale.toFixed(2))));
      setScale(clampedScale);
      setPan((prev) => clampPan(prev.x, prev.y, clampedScale));
    },
    [clampPan]
  );

  const resetView = useCallback(() => {
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // Auto-open room if navigated via ?tiles=ROOMCODE
  const openRoomByCode = useCallback(async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (clean.length < 4) {
      setLobbyError('Enter a 4-character room code.');
      return;
    }
    setBusy(true);
    setLobbyError('');
    const res = await fetchScrabbleRoom(clean);
    setBusy(false);
    if (res.error || !res.data) {
      setLobbyError(res.error || 'Could not load room.');
      return;
    }

    const remembered = loadRecentRooms().find((r) => r.code === res.data!.id);
    if (remembered) {
      setRoomCode(res.data.id);
      setRoomVersion(res.data.version);
      setGameState(res.data.state);
      setMySeat(remembered.seat);
      setMode('ONLINE');
      setPendingJoinRoom(null);
      setTilesQueryParam(res.data.id);
      return;
    }

    setPendingJoinRoom(res.data);
    setClaimNameInput(
      res.data.state.status === 'WAITING' ? 'Skye' : res.data.state.players[1].name
    );
  }, []);

  useEffect(() => {
    if (initialRoomCode && isSupabaseConfigured) {
      openRoomByCode(initialRoomCode);
    }
  }, [initialRoomCode, openRoomByCode]);

  // Auto-register push subscription for this room & auto-sync board on mobile app resume
  useEffect(() => {
    if (mode !== 'ONLINE' || !roomCode) return;
    if (notifyEnabled && 'Notification' in window && Notification.permission === 'granted') {
      subscribeToScrabblePush(roomCode, mySeat);
    }
    const handleResume = () => {
      if (document.visibilityState !== 'visible') return;
      fetchScrabbleRoom(roomCode).then((res) => {
        if (res.data) {
          setRoomVersion((prevVer) => {
            if (res.data!.version >= prevVer) {
              setGameState(res.data!.state);
              return res.data!.version;
            }
            return prevVer;
          });
        }
      });
    };
    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);
    return () => {
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
    };
  }, [mode, roomCode, mySeat, notifyEnabled]);

  // Subscribe to Realtime updates while in an online room
  useEffect(() => {
    if (mode !== 'ONLINE' || !roomCode) return;
    const unsubscribe = subscribeScrabbleRoom(roomCode, (snapshot) => {
      setRoomVersion((prevVer) => {
        if (snapshot.version >= prevVer) {
          setGameState(snapshot.state);
          return snapshot.version;
        }
        return prevVer;
      });
    });
    return unsubscribe;
  }, [mode, roomCode]);

  const handleToggleNotifications = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications not supported here.');
      return;
    }
    if (notifyEnabled) {
      setNotifyEnabled(false);
      if (mode === 'ONLINE' && roomCode) unsubscribeFromScrabblePush(roomCode, mySeat);
      showToast('Turn alerts muted.');
      return;
    }
    if (Notification.permission === 'granted') {
      setNotifyEnabled(true);
      showToast('Turn alerts enabled.');
      if (mode === 'ONLINE' && roomCode) {
          const res = await subscribeToScrabblePush(roomCode, mySeat);
          if (!res.ok) {
            showToast(`Push failed: ${res.reason}`);
            return;
          }
        }
        sendTurnNotification('Bone & Tile', 'Turn alerts are active.', 'scrabble-test');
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
        if (mode === 'ONLINE' && roomCode) {
          const res = await subscribeToScrabblePush(roomCode, mySeat);
          if (!res.ok) showToast(`Push failed: ${res.reason}`);
        }
        sendTurnNotification('Bone & Tile', 'Turn alerts are active.', 'scrabble-test');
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
          ? `${last.playerName} played ${last.words.join(', ')} (+${last.score})`
          : `${last.playerName}: ${last.words.join(', ')}`;
      showToast(gameState.status === 'FINISHED' ? `Game Over — ${summary}` : `${summary} — Your turn!`);

      if (notifyEnabled) {
        sendTurnNotification(
          gameState.status === 'FINISHED' ? 'Bone & Tile — Match Complete' : 'Bone & Tile — Your Turn',
          summary,
          `scrabble-${roomCode}`
        );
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

  // Clear temporary placements whenever turn advances
  const turnNumber = gameState?.turnNumber ?? 0;
  useEffect(() => {
    setPendingPlacements([]);
    setSelectedTileId(null);
    setSwapMode(false);
    setSwapTileIds([]);
    setPassConfirm(false);
    setBlankTarget(null);
    rackDragRef.current = null;
    setRackDrag(null);
  }, [turnNumber, mode, roomCode]);

  const activeSeat: 0 | 1 = useMemo(() => {
    if (!gameState) return 0;
    return mode === 'LOCAL' ? gameState.turn : mySeat;
  }, [gameState, mode, mySeat]);

  const isMyTurn = Boolean(
    gameState &&
      gameState.status !== 'FINISHED' &&
      (mode === 'LOCAL' || gameState.turn === mySeat)
  );

  const rawRack = useMemo(() => {
    if (!gameState) return [];
    return gameState.players[activeSeat].rack;
  }, [gameState, activeSeat]);

  // Keep local rack ordering synced with actual rack tiles
  useEffect(() => {
    const ids = rawRack.map((t) => t.id);
    setRackOrder((prev) => {
      const kept = prev.filter((id) => ids.includes(id));
      const added = ids.filter((id) => !kept.includes(id));
      return [...kept, ...added];
    });
  }, [rawRack]);

  const placedTileIds = useMemo(() => {
    const set: WordDict = new Set();
    for (const p of pendingPlacements) set.add(p.tile.id);
    return set;
  }, [pendingPlacements]);

  const visibleRackTiles = useMemo(() => {
    const byId: TileRecord = {};
    for (const t of rawRack) byId[t.id] = t;
    return rackOrder
      .map((id) => byId[id])
      .filter((t): t is Tile => Boolean(t && !placedTileIds.has(t.id)));
  }, [rawRack, rackOrder, placedTileIds]);

  const pendingByCell = useMemo<PlacementRecord>(() => {
    const rec: PlacementRecord = {};
    for (const p of pendingPlacements) rec[`${p.r},${p.c}`] = p;
    return rec;
  }, [pendingPlacements]);

  const [defWord, setDefWord] = useState<string | null>(null);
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

  const lastMoveCells = useMemo(() => {
    const set: WordDict = new Set();
    if (gameState?.lastMove?.cells) {
      for (const c of gameState.lastMove.cells) set.add(`${c.r},${c.c}`);
    }
    return set;
  }, [gameState?.lastMove]);

  const liveValidation = useMemo(() => {
    if (!gameState || pendingPlacements.length === 0) return null;
    const enforceDict = gameState.strictDictionary && dictStatus === 'ready';
    return validateAndScoreMove(gameState.board, pendingPlacements, dictionary, enforceDict);
  }, [gameState, pendingPlacements, dictionary, dictStatus]);

  // Place a rack tile onto a board cell
  const placeTileAt = useCallback(
    (tile: Tile, r: number, c: number) => {
      if (!gameState || !isMyTurn) return;
      if (gameState.board[r][c] !== null) return;
      if (pendingByCell[`${r},${c}`]) return;

      if (tile.isBlank) {
        setBlankTarget({ r, c, tile });
        setSelectedTileId(null);
        return;
      }

      setPendingPlacements((prev) => [
        ...prev.filter((p) => p.tile.id !== tile.id),
        { r, c, tile: { ...tile } },
      ]);
      setSelectedTileId(null);
    },
    [gameState, isMyTurn, pendingByCell]
  );

  // Refs for fresh closures inside global pointer drag listeners
  const dragContextRef = useRef({
    isMyTurn,
    swapMode,
    gameState,
    pendingByCell,
    placeTileAt,
  });
  dragContextRef.current = {
    isMyTurn,
    swapMode,
    gameState,
    pendingByCell,
    placeTileAt,
  };

  // Global pointer tracking for dragging tiles inside the rack & onto the board
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const current = rackDragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const dist = Math.hypot(e.clientX - current.startX, e.clientY - current.startY);
      if (!current.dragging && dist < 8) return;

      const { isMyTurn: canPlace, swapMode: inSwap, gameState: gs, pendingByCell: pMap } =
        dragContextRef.current;

      // Detect if hovering an empty board cell directly under pointer
      let hoverCell: string | null = null;
      if (canPlace && !inSwap && gs) {
        const els = document.elementsFromPoint(e.clientX, e.clientY);
        for (const el of els) {
          const cellKey = (el as HTMLElement).dataset?.boardCell;
          if (cellKey) {
            const [rs, cs] = cellKey.split(',');
            const r = Number(rs);
            const c = Number(cs);
            if (!Number.isNaN(r) && !Number.isNaN(c) && gs.board[r]?.[c] === null && !pMap[cellKey]) {
              hoverCell = cellKey;
            }
            break;
          }
        }
      }

      // Live-reorder tiles inside the rack when dragging within the hand band
      if (!hoverCell && rackContainerRef.current) {
        const containerRect = rackContainerRef.current.getBoundingClientRect();
        if (e.clientY >= containerRect.top - 56 && e.clientY <= containerRect.bottom + 72) {
          const slotEls = Array.from(
            rackContainerRef.current.querySelectorAll<HTMLElement>('[data-rack-tile-id]')
          );
          if (slotEls.length > 1) {
            const rects = slotEls.map((el) => ({
              id: el.dataset.rackTileId || '',
              rect: el.getBoundingClientRect(),
            }));

            let targetId: string | null = null;
            if (e.clientX < rects[0].rect.left) {
              targetId = rects[0].id;
            } else if (e.clientX > rects[rects.length - 1].rect.right) {
              targetId = rects[rects.length - 1].id;
            } else {
              for (const item of rects) {
                if (e.clientX >= item.rect.left && e.clientX <= item.rect.right) {
                  targetId = item.id;
                  break;
                }
              }
            }

            if (targetId && targetId !== current.tile.id) {
              const draggedId = current.tile.id;
              const destId = targetId;
              setRackOrder((prev) => {
                const fromIdx = prev.indexOf(draggedId);
                const toIdx = prev.indexOf(destId);
                if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
                const next = [...prev];
                const [moved] = next.splice(fromIdx, 1);
                next.splice(toIdx, 0, moved);
                return next;
              });
            }
          }
        }
      }

      const nextDrag: RackDragState = {
        ...current,
        x: e.clientX,
        y: e.clientY,
        dragging: true,
        hoverCell,
      };
      rackDragRef.current = nextDrag;
      setRackDrag(nextDrag);
      if (!current.dragging) {
        setSelectedTileId(null);
      }
    };

    const finishRackDrag = (e: PointerEvent) => {
      const current = rackDragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      if (current.dragging) {
        suppressRackClickUntilRef.current = Date.now() + 180;
        const { isMyTurn: canPlace, swapMode: inSwap, placeTileAt: place } =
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
              (el) => (el as HTMLElement).dataset?.boardCell === `${origR},${origC}`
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
        }
      }

      rackDragRef.current = null;
      setRackDrag(null);
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', finishRackDrag);
    window.addEventListener('pointercancel', finishRackDrag);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', finishRackDrag);
      window.removeEventListener('pointercancel', finishRackDrag);
    };
  }, []);

  const handleRackTilePointerDown = (e: React.PointerEvent<HTMLButtonElement>, tile: Tile) => {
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
  };

  // Create online room
  const handleCreateOnline = async () => {
    setBusy(true);
    setLobbyError('');
    const initial = createInitialGameState(hostName, 'Waiting...', strictDictOption, true);
    const res = await createScrabbleRoom(initial);
    setBusy(false);

    if (res.error || !res.data) {
      setLobbyError(res.error || 'Failed to create room.');
      return;
    }

    const updated = saveRecentRoom({
      code: res.data.id,
      seat: 0,
      playerName: initial.players[0].name,
      updatedAt: Date.now(),
    });
    setRecentRooms(updated);
    setRoomCode(res.data.id);
    setRoomVersion(res.data.version);
    setGameState(res.data.state);
    setMySeat(0);
    setMode('ONLINE');
    setTilesQueryParam(res.data.id);
    resetView();
    showToast(`Coin flip: ${initial.turn === 0 ? initial.players[0].name : 'Player 2'} goes first`);
  };

  // Claim a seat in a fetched online room
  const handleClaimSeat = async (seat: 0 | 1) => {
    if (!pendingJoinRoom) return;
    let snapshot = pendingJoinRoom;

    if (seat === 1 && snapshot.state.status === 'WAITING') {
      setBusy(true);
      const nextState: ScrabbleGameState = {
        ...snapshot.state,
        status: 'PLAYING',
        players: [
          snapshot.state.players[0],
          { ...snapshot.state.players[1], name: claimNameInput.trim() || 'Player 2' },
        ],
        updatedAt: Date.now(),
      };
      const res = await commitScrabbleState(snapshot.id, nextState, snapshot.version);
      setBusy(false);
      if (res.data) {
        snapshot = res.data;
      } else if (res.conflict) {
        const refreshed = await fetchScrabbleRoom(snapshot.id);
        if (refreshed.data) snapshot = refreshed.data;
      } else if (res.error) {
        setLobbyError(res.error);
        return;
      }
    }

    const updated = saveRecentRoom({
      code: snapshot.id,
      seat,
      playerName: snapshot.state.players[seat].name,
      updatedAt: Date.now(),
    });
    setRecentRooms(updated);
    setRoomCode(snapshot.id);
    setRoomVersion(snapshot.version);
    setGameState(snapshot.state);
    setMySeat(seat);
    setPendingJoinRoom(null);
    setMode('ONLINE');
    setTilesQueryParam(snapshot.id);
    resetView();
  };

  // Start local pass-and-play
  const handleStartLocal = () => {
    const initial = createInitialGameState(hostName, guestName, strictDictOption, false);
    setGameState(initial);
    setRoomCode('');
    setMode('LOCAL');
    setPassCurtain(false);
    setTilesQueryParam(null);
    resetView();
    showToast(`Coin flip: ${initial.players[initial.turn].name} goes first`);
  };

  // Commit state (online or local)
  const commitNextState = async (nextState: ScrabbleGameState, notice?: string) => {
    if (mode === 'LOCAL') {
      setGameState(nextState);
      if (nextState.status !== 'FINISHED') {
        setPassCurtain(true);
      }
      if (notice) showToast(notice);
      return;
    }

    setBusy(true);
    const res = await commitScrabbleState(roomCode, nextState, roomVersion);
    setBusy(false);

    if (res.data) {
      setGameState(res.data.state);
      setRoomVersion(res.data.version);
      const targetSeat: 0 | 1 = mySeat === 0 ? 1 : 0;
      const last = res.data.state.lastMove;
      const pushTitle =
        res.data.state.status === 'FINISHED' ? 'Bone & Tile — Match Complete' : 'Bone & Tile — Your Turn';
      const pushBody =
        last && last.score > 0
          ? `${last.playerName} played ${last.words.join(', ')} (+${last.score})`
          : notice || 'Your opponent made a move.';
      triggerScrabblePush(roomCode, targetSeat, pushTitle, pushBody);
      if (notice) showToast(notice);
      return;
    }

    if (res.conflict) {
      const latest = await fetchScrabbleRoom(roomCode);
      if (latest.data) {
        setGameState(latest.data.state);
        setRoomVersion(latest.data.version);
      }
      showToast('Board updated remotely — refreshed.');
      return;
    }

    showToast(res.error || 'Sync failed.');
  };

  const handleManualRefresh = async () => {
    if (mode !== 'ONLINE' || !roomCode) return;
    setBusy(true);
    const res = await fetchScrabbleRoom(roomCode);
    setBusy(false);
    if (res.data) {
      setGameState(res.data.state);
      setRoomVersion(res.data.version);
      showToast('Synced.');
    } else if (res.error) {
      showToast(res.error);
    }
  };

  const handleCopyInvite = async () => {
    if (!roomCode) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tiles', roomCode);
      await navigator.clipboard.writeText(url.toString());
      setCopiedCode(true);
      showToast(`Copied invite link (${roomCode})`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showToast(`Room code: ${roomCode}`);
    }
  };

  const handleAssignBlank = (letter: string) => {
    if (!blankTarget) return;
    const { r, c, tile } = blankTarget;
    setPendingPlacements((prev) => [
      ...prev.filter((p) => p.tile.id !== tile.id),
      { r, c, tile: { ...tile, letter } },
    ]);
    setBlankTarget(null);
  };

  const handleCellClick = (r: number, c: number) => {
    if (Date.now() < suppressBoardClickUntilRef.current) return;
    if (Date.now() < suppressRackClickUntilRef.current) return;
    if (!gameState || !isMyTurn || swapMode) return;

    const existingPending = pendingByCell[`${r},${c}`];
    if (existingPending) {
      setPendingPlacements((prev) => prev.filter((p) => !(p.r === r && p.c === c)));
      setSelectedTileId(null);
      return;
    }

    if (gameState.board[r][c] !== null) return;
    if (!selectedTileId) return;

    const tile = rawRack.find((t) => t.id === selectedTileId);
    if (!tile) return;
    placeTileAt(tile, r, c);
  };

  const handleRackTileClick = (tile: Tile) => {
    if (Date.now() < suppressRackClickUntilRef.current) return;
    if (swapMode) {
      if (!isMyTurn) return;
      setSwapTileIds((prev) =>
        prev.includes(tile.id) ? prev.filter((id) => id !== tile.id) : [...prev, tile.id]
      );
      return;
    }
    if (!isMyTurn) return;
    setSelectedTileId((prev) => (prev === tile.id ? null : tile.id));
  };

  const handleRecall = () => {
    setPendingPlacements([]);
    setSelectedTileId(null);
  };

  const handleShuffleRack = () => {
    setRackOrder((prev) => shuffleArray(prev));
  };

  const handlePlayWord = async () => {
    if (!gameState || !isMyTurn || pendingPlacements.length === 0) return;
    const enforceDict = gameState.strictDictionary && dictStatus === 'ready';
    const result = validateAndScoreMove(gameState.board, pendingPlacements, dictionary, enforceDict);
    if (!result.valid) {
      showToast(result.error || 'Invalid placement.');
      return;
    }
    const nextState = applyPlayMove(gameState, pendingPlacements, result);
    const label = result.words.map((w) => w.word).join(' + ');
    await commitNextState(
      nextState,
      `${label} (+${result.totalScore}${result.isBingo ? ' BINGO!' : ''})`
    );
  };

  const handleConfirmSwap = async () => {
    if (!gameState || !isMyTurn || swapTileIds.length === 0) return;
    if (gameState.bag.length < 7) {
      showToast('Need at least 7 tiles in the bag to swap.');
      return;
    }
    const nextState = applySwapMove(gameState, swapTileIds);
    setSwapMode(false);
    setSwapTileIds([]);
    await commitNextState(nextState, `Swapped ${swapTileIds.length} tile(s).`);
  };

  const handlePassTurn = async () => {
    if (!gameState || !isMyTurn) return;
    if (!passConfirm) {
      setPassConfirm(true);
      window.setTimeout(() => setPassConfirm(false), 3500);
      return;
    }
    setPassConfirm(false);
    const nextState = applyPassMove(gameState);
    await commitNextState(nextState, 'Passed turn.');
  };

  const handleRematch = async () => {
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
      ? `Rematch: ${starter} goes first`
      : `Coin flip: ${starter} goes first`;
    await commitNextState(fresh, notice);
  };

  const handleLeaveGame = () => {
    setMode('LOBBY');
    setGameState(null);
    setRoomCode('');
    setPendingJoinRoom(null);
    setTilesQueryParam(null);
    resetView();
  };

  const handleExitApp = () => {
    setTilesQueryParam(null);
    onExit();
  };

  // Board stage pointer-driven pinch zoom + pan
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (rackDragRef.current?.dragging) return;
    if (e.pointerType === 'mouse' && scaleRef.current <= 1.01) return;

    pointersRef.current[e.pointerId] = { x: e.clientX, y: e.clientY };
    const pts = Object.values(pointersRef.current);

    if (pts.length === 1) {
      gestureRef.current = {
        startPan: { ...panRef.current },
        startPoint: { x: pts[0].x, y: pts[0].y },
        startDist: 0,
        startScale: scaleRef.current,
        startMid: { x: pts[0].x, y: pts[0].y },
        dragged: false,
      };
    } else if (pts.length === 2) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      gestureRef.current = {
        startPan: { ...panRef.current },
        startPoint: mid,
        startDist: dist,
        startScale: scaleRef.current,
        startMid: mid,
        dragged: true,
      };
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!(e.pointerId in pointersRef.current)) return;
    pointersRef.current[e.pointerId] = { x: e.clientX, y: e.clientY };
    const pts = Object.values(pointersRef.current);

    if (pts.length >= 2 && gestureRef.current.startDist > 0) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const nextScale = Math.max(
        MIN_SCALE,
        Math.min(MAX_SCALE, gestureRef.current.startScale * (dist / gestureRef.current.startDist))
      );
      const dx = mid.x - gestureRef.current.startMid.x;
      const dy = mid.y - gestureRef.current.startMid.y;
      gestureRef.current.dragged = true;
      setScale(nextScale);
      setPan(
        clampPan(gestureRef.current.startPan.x + dx, gestureRef.current.startPan.y + dy, nextScale)
      );
      return;
    }

    if (pts.length === 1 && scaleRef.current > 1.01) {
      const dx = pts[0].x - gestureRef.current.startPoint.x;
      const dy = pts[0].y - gestureRef.current.startPoint.y;
      if (Math.hypot(dx, dy) > 7) {
        gestureRef.current.dragged = true;
      }
      if (gestureRef.current.dragged) {
        setPan(
          clampPan(
            gestureRef.current.startPan.x + dx,
            gestureRef.current.startPan.y + dy,
            scaleRef.current
          )
        );
      }
    }
  };

  const handleStagePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId in pointersRef.current) {
      if (gestureRef.current.dragged) {
        suppressBoardClickUntilRef.current = Date.now() + 240;
      }
      delete pointersRef.current[e.pointerId];
    }
    const pts = Object.values(pointersRef.current);
    if (pts.length === 1) {
      gestureRef.current.startPan = { ...panRef.current };
      gestureRef.current.startPoint = { x: pts[0].x, y: pts[0].y };
      gestureRef.current.startDist = 0;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    applyZoom(scaleRef.current + delta);
  };

  // =========================================================================
  // LOBBY VIEW
  // =========================================================================
  if (mode === 'LOBBY' || !gameState) {
    return (
      <div className="h-full w-full overflow-y-auto bg-stone-950 text-stone-100 flex flex-col items-center justify-center px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        <div className="w-full max-w-md bg-stone-900/90 border border-stone-700/80 rounded-xl p-5 shadow-2xl space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-3">
            <div>
              <h1 className="text-xl font-bold tracking-widest text-amber-200 uppercase">
                Bone &amp; Tile
              </h1>
              <p className="text-[11px] text-stone-400">
                Zero ads. Zero boosters.{' '}
                {dictStatus === 'ready'
                  ? '172k ENABLE dictionary loaded.'
                  : dictStatus === 'loading'
                    ? 'Loading dictionary...'
                    : 'Dictionary unavailable (house rules).'}
              </p>
            </div>
            <button
              onClick={handleExitApp}
              className="px-2.5 py-1 text-xs rounded border border-stone-700 text-stone-300 hover:bg-stone-800 cursor-pointer"
            >
              Exit
            </button>
          </div>

          {pendingJoinRoom ? (
            <div className="space-y-3 bg-stone-950/70 border border-amber-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-amber-300">
                  Room {pendingJoinRoom.id}
                </span>
                <button
                  onClick={() => setPendingJoinRoom(null)}
                  className="text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
                >
                  Back
                </button>
              </div>
              <p className="text-xs text-stone-300">Choose your seat in this match:</p>

              {pendingJoinRoom.state.status === 'WAITING' && (
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">Your Name</label>
                  <input
                    value={claimNameInput}
                    onChange={(e) => setClaimNameInput(e.target.value)}
                    maxLength={16}
                    className="w-full bg-stone-900 border border-stone-700 rounded px-3 py-2 text-sm text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  disabled={busy}
                  onClick={() => handleClaimSeat(0)}
                  className="py-2.5 px-3 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-xs font-semibold text-stone-100 cursor-pointer"
                >
                  Play as {pendingJoinRoom.state.players[0].name}
                  <div className="text-[10px] text-stone-400 font-normal">
                    Score: {pendingJoinRoom.state.players[0].score}
                  </div>
                </button>
                <button
                  disabled={busy}
                  onClick={() => handleClaimSeat(1)}
                  className="py-2.5 px-3 rounded-lg bg-amber-700 hover:bg-amber-600 text-xs font-semibold text-stone-950 cursor-pointer"
                >
                  {pendingJoinRoom.state.status === 'WAITING'
                    ? `Join as ${claimNameInput.trim() || 'Player 2'}`
                    : `Play as ${pendingJoinRoom.state.players[1].name}`}
                  <div className="text-[10px] text-stone-900/80 font-normal">
                    {pendingJoinRoom.state.status === 'WAITING'
                      ? 'Open Seat'
                      : `Score: ${pendingJoinRoom.state.players[1].score}`}
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <>
              {recentRooms.length > 0 && isSupabaseConfigured && (
                <div className="space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-stone-400">
                    Active Games
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentRooms.map((r) => (
                      <button
                        key={r.code}
                        disabled={busy}
                        onClick={() => openRoomByCode(r.code)}
                        className="px-3 py-1.5 rounded-lg bg-stone-800/90 hover:bg-stone-700 border border-amber-700/40 text-xs flex items-center gap-2 cursor-pointer"
                      >
                        <span className="font-mono font-bold text-amber-300">{r.code}</span>
                        <span className="text-stone-400">({r.playerName})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">Player 1</label>
                  <input
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    maxLength={16}
                    className="w-full bg-stone-950 border border-stone-700 rounded px-2.5 py-1.5 text-sm text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-400 mb-1">
                    Player 2 (Local)
                  </label>
                  <input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    maxLength={16}
                    className="w-full bg-stone-950 border border-stone-700 rounded px-2.5 py-1.5 text-sm text-stone-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between bg-stone-950/60 border border-stone-800 rounded-lg px-3 py-2 cursor-pointer">
                <span className="text-xs text-stone-300">Strict ENABLE Dictionary</span>
                <input
                  type="checkbox"
                  checked={strictDictOption}
                  onChange={(e) => setStrictDictOption(e.target.checked)}
                  className="accent-amber-500 h-4 w-4"
                />
              </label>

              <div className="space-y-2 pt-1 border-t border-stone-800">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="uppercase tracking-wider text-stone-400">
                    Online Async (Two Devices)
                  </span>
                  <span className={isSupabaseConfigured ? 'text-emerald-400' : 'text-rose-400'}>
                    {isSupabaseConfigured ? 'Relay Ready' : 'Missing Supabase Keys'}
                  </span>
                </div>

                <button
                  disabled={!isSupabaseConfigured || busy}
                  onClick={handleCreateOnline}
                  className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 font-bold text-sm tracking-wide transition cursor-pointer"
                >
                  {busy ? 'Opening Room...' : 'Create Online Match'}
                </button>

                <div className="flex gap-2">
                  <input
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="ROOM CODE"
                    maxLength={6}
                    className="flex-1 bg-stone-950 border border-stone-700 rounded-lg px-3 py-2 text-sm font-mono uppercase tracking-widest text-amber-200 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    disabled={!isSupabaseConfigured || busy || joinCodeInput.trim().length < 4}
                    onClick={() => openRoomByCode(joinCodeInput)}
                    className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 border border-stone-600 text-xs font-semibold uppercase tracking-wider cursor-pointer"
                  >
                    Join
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-800">
                <button
                  onClick={handleStartLocal}
                  className="w-full py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 font-semibold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Pass &amp; Play (Single Device)
                </button>
              </div>
            </>
          )}

          {lobbyError && (
            <div className="text-xs text-rose-300 bg-rose-950/60 border border-rose-800/70 rounded-lg px-3 py-2">
              {lobbyError}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE GAME VIEW — DEDICATED MOBILE HUD & DESKTOP HUD
  // =========================================================================
  const p0 = gameState.players[0];
  const p1 = gameState.players[1];
  const activePlayer = gameState.players[gameState.turn];

  const mobileBoardMaxH = vpHeight ? `${Math.max(240, vpHeight - 250)}px` : 'calc(100svh - 250px)';
  const boardDimension = isDesktop
    ? 'min(calc(100vh - 134px), calc(100vw - 388px), 760px)'
    : `min(96vw, ${mobileBoardMaxH}, 600px)`;

  const renderLiveStatusMessage = () => {
    if (gameState.status === 'FINISHED') {
      return (
        <span className="text-amber-300 font-semibold">
          Game Over —{' '}
          {gameState.winner === 'TIE'
            ? 'Tie Game'
            : `${gameState.players[gameState.winner ?? 0].name} wins!`}
        </span>
      );
    }
    if (swapMode) {
      return (
        <span className="text-amber-300">
          Tap tiles in your hand to swap ({swapTileIds.length} selected)
        </span>
      );
    }
    if (liveValidation) {
      return liveValidation.valid ? (
        <span className="text-emerald-300 font-semibold">
          {liveValidation.words.map((w) => `${w.word} (${w.score})`).join(' + ')}
          {liveValidation.isBingo ? ' +50 BINGO' : ''} ={' '}
          <span className="text-amber-200">+{liveValidation.totalScore}</span>
        </span>
      ) : (
        <span className="text-rose-300">{liveValidation.error}</span>
      );
    }
    if (selectedTileId) {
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
            ? `Rematch — ${starterLabel} goes first`
            : `Coin flip — ${starterLabel} goes first`}
        </span>
      );
    }
    return (
      <span className="text-stone-400">
        {isMyTurn
          ? 'Drag tiles in hand to spell • Drag or tap to place on board'
          : 'Drag tiles in hand to plan while waiting on opponent'}
      </span>
    );
  };

  const renderTileRack = () => (
    <div
      ref={rackContainerRef}
      className={`flex items-center justify-center gap-1.5 sm:gap-2 ${isDesktop ? 'min-h-[58px]' : 'min-h-[50px]'} touch-none`}
    >
      {visibleRackTiles.map((tile) => {
        const isSelected = selectedTileId === tile.id;
        const isMarkedSwap = swapTileIds.includes(tile.id);
        const isDraggingThis = rackDrag?.dragging && rackDrag.tile.id === tile.id;

        return (
          <button
            key={tile.id}
            type="button"
            data-rack-tile-id={tile.id}
            onPointerDown={(e) => handleRackTilePointerDown(e, tile)}
            onClick={() => handleRackTileClick(tile)}
            onContextMenu={(e) => e.preventDefault()}
            className={`relative ${isDesktop ? 'w-[54px] h-[58px]' : 'w-[min(12.5vw,48px)] h-[min(14vw,54px)]'} rounded-md border flex items-center justify-center transition-transform touch-none select-none ${
              isDraggingThis
                ? 'opacity-25 border-dashed border-amber-400/70 bg-stone-800/60 scale-95'
                : isSelected || isMarkedSwap
                  ? '-translate-y-1.5 bg-gradient-to-b from-[#fff2cc] via-[#f7da92] to-[#e4b65c] border-amber-400 text-[#261408] ring-2 ring-amber-400/80 shadow-[inset_0_1px_0_rgba(255,255,245,0.9),inset_0_-2px_0_rgba(146,84,22,0.5),0_6px_12px_rgba(0,0,0,0.65)] cursor-grab'
                  : 'bg-gradient-to-b from-[#f6e5c3] via-[#ebd09e] to-[#d9b377] border-[#a87c43] text-[#2a170a] shadow-[inset_0_1px_0_rgba(255,250,235,0.85),inset_0_-2px_0_rgba(120,76,28,0.48),0_2px_5px_rgba(0,0,0,0.6)] hover:brightness-105 cursor-grab active:cursor-grabbing'
            }`}
          >
            <span className="text-xl sm:text-2xl font-bold leading-none pointer-events-none drop-shadow-[0_1px_0_rgba(255,248,230,0.5)]">
              {tile.isBlank ? '★' : tile.letter}
            </span>
            <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-[#5a3719] leading-none pointer-events-none">
              {tile.isBlank ? '' : tile.points}
            </span>
          </button>
        );
      })}
      {visibleRackTiles.length === 0 && (
        <span className="text-xs text-stone-500 italic">All tiles placed on board</span>
      )}
    </div>
  );

  return (
    <div
      style={!isDesktop && vpHeight ? { height: `min(100%, ${vpHeight}px)` } : undefined}
      className={`h-full w-full overflow-hidden bg-stone-950 text-stone-100 flex ${isDesktop ? 'flex-row' : 'flex-col'} select-none`}
    >
      {/* =================================================================== */}
      {/* LEFT / MAIN COLUMN (Mobile Full Stack + Desktop Board & Rack Dock)  */}
      {/* =================================================================== */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        {/* MOBILE-ONLY FIXED TOP HUD */}
        <header
          className={`${isDesktop ? 'hidden' : 'flex'} shrink-0 bg-stone-900/95 border-b border-stone-800 px-2.5 pb-1.5 pt-[calc(0.375rem+env(safe-area-inset-top,0px))] items-center justify-between gap-2 z-20`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              onClick={handleLeaveGame}
              className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[11px] text-stone-300 border border-stone-700"
            >
              Lobby
            </button>
            {mode === 'ONLINE' && (
              <button
                onClick={handleCopyInvite}
                title="Copy shareable room link"
                className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-amber-700/50 text-[11px] font-mono text-amber-300"
              >
                {copiedCode ? 'COPIED' : roomCode}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {[p0, p1].map((player, idx) => {
              const turnHere = gameState.status !== 'FINISHED' && gameState.turn === idx;
              const isMe = mode === 'ONLINE' && mySeat === idx;
              return (
                <div
                  key={idx}
                  className={`px-2 py-0.5 rounded-md border text-xs flex items-center gap-1.5 transition ${
                    turnHere
                      ? 'bg-amber-900/50 border-amber-500/80 text-amber-100'
                      : 'bg-stone-950/60 border-stone-800 text-stone-400'
                  }`}
                >
                  <span className="max-w-[60px] truncate font-medium">
                    {player.name}
                    {isMe ? ' •' : ''}
                  </span>
                  <span className="font-mono font-bold text-stone-100">{player.score}</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {mode === 'ONLINE' && (
              <>
                <button
                  onClick={handleToggleNotifications}
                  title={notifyEnabled ? 'Mute turn alerts' : 'Enable turn alerts'}
                  className={`px-1.5 py-1 rounded border text-[11px] ${
                    notifyEnabled
                      ? 'bg-amber-900/50 border-amber-500/70 text-amber-200'
                      : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-400'
                  }`}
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
            )}
            <button
              onClick={() => setShowHistory((v) => !v)}
              className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700 text-[11px] text-stone-300"
            >
              Log
            </button>
          </div>
        </header>

        {/* MOBILE-ONLY FIXED STATUS & ZOOM STRIP */}
        <div
          className={`${isDesktop ? 'hidden' : 'flex'} shrink-0 bg-stone-950 border-b border-stone-800/80 px-2.5 py-1 items-center justify-between gap-2 text-[11px] z-20`}
        >
          <div className="flex items-center gap-2 min-w-0 text-stone-300">
            <span className="text-stone-400 whitespace-nowrap shrink-0">
              Bag: <strong className="text-stone-200">{gameState.bag.length}</strong>
            </span>
            <span className="text-stone-700 shrink-0">•</span>
            <div className="truncate">
            {gameState.status === 'FINISHED' ? (
              <span className="text-amber-300 font-semibold">
                {gameState.winner === 'TIE'
                  ? 'Tie Game'
                  : `${gameState.players[gameState.winner ?? 0].name} wins!`}
              </span>
            ) : isMyTurn ? (
              <span className="text-emerald-300 font-semibold">
                {mode === 'LOCAL' ? `${activePlayer.name}'s turn` : 'Your turn'}
              </span>
            ) : (
              <span className="text-stone-400">
                Waiting on <strong className="text-stone-200">{activePlayer.name}</strong>
              </span>
            )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => applyZoom(scale - 0.35)}
              disabled={scale <= MIN_SCALE}
              className="w-6 h-6 rounded bg-stone-900 hover:bg-stone-800 disabled:opacity-30 border border-stone-700 text-xs font-bold"
              title="Zoom out"
            >
              −
            </button>
            <button
              onClick={() => (scale > 1.05 ? resetView() : applyZoom(1.85))}
              className="px-2 h-6 rounded bg-stone-900 hover:bg-stone-800 border border-stone-700 text-[11px] font-mono text-amber-200"
              title="Toggle zoom"
            >
              {scale > 1.05 ? `${scale.toFixed(1)}×` : 'Zoom'}
            </button>
            <button
              onClick={() => applyZoom(scale + 0.35)}
              disabled={scale >= MAX_SCALE}
              className="w-6 h-6 rounded bg-stone-900 hover:bg-stone-800 disabled:opacity-30 border border-stone-700 text-xs font-bold"
              title="Zoom in"
            >
              +
            </button>
          </div>
        </div>

        {/* LAST-MOVE WORD DEFINITION STRIP */}
        {gameState.lastMove && gameState.lastMove.words.length > 0 && (
          <div className="shrink-0 flex items-center justify-center gap-1.5 px-2 py-1 bg-stone-950/90 border-b border-stone-800/80 text-[11px] text-stone-400 flex-wrap">
            <span className="text-stone-500">{gameState.lastMove.playerName}:</span>
            {gameState.lastMove.words.map((w, idx) => (
              <button
                key={`${w}-${idx}`}
                type="button"
                onClick={() => handleLookupWord(w)}
                className="px-1.5 py-0.5 rounded bg-stone-900 hover:bg-amber-950/70 border border-stone-700 hover:border-amber-600/70 text-amber-200 font-mono uppercase tracking-wider cursor-pointer transition-colors"
                title={`Define ${w}`}
              >
                {w}
              </button>
            ))}
            {gameState.lastMove.score > 0 && (
              <span className="text-amber-400/90 font-mono">+{gameState.lastMove.score}</span>
            )}
          </div>
        )}

        {/* ZOOMABLE 15x15 BOARD STAGE */}
        <main
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUpOrCancel}
          onPointerCancel={handleStagePointerUpOrCancel}
          onWheel={handleWheel}
          className="relative flex-1 min-h-0 overflow-hidden touch-none flex items-center justify-center bg-stone-950 p-1.5 sm:p-3"
        >
          <div
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
              transformOrigin: 'center center',
              width: boardDimension,
              height: boardDimension,
            }}
            className="relative shrink-0 aspect-square grid grid-cols-15 grid-rows-15 gap-[1px] sm:gap-[2px] bg-[#1e1510] p-[2px] sm:p-1 rounded-lg shadow-[0_14px_36px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,220,170,0.08)] border border-[#4a3324]/90 will-change-transform"
          >
            {Array.from({ length: BOARD_SIZE }).map((_, r) =>
              Array.from({ length: BOARD_SIZE }).map((__, c) => {
                const cellKey = `${r},${c}`;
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
                    key={`${r}-${c}`}
                    type="button"
                    data-board-cell={cellKey}
                    onPointerDown={pending ? (e) => handleBoardTilePointerDown(e, r, c, pending.tile) : undefined}
                    onClick={() => handleCellClick(r, c)}
                    onContextMenu={pending ? (e) => e.preventDefault() : undefined}
                    className={`relative w-full h-full flex items-center justify-center rounded-[2px] sm:rounded-[3px] border transition-colors ${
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
                          : `${bonusCellClasses(bonus)} ${
                              selectedTileId && canDropHere
                                ? 'hover:border-amber-400 hover:bg-stone-800/80 cursor-pointer'
                                : ''
                            }`
                    }`}
                  >
                    {tile ? (
                      <>
                        <span
                          className={`font-bold leading-none ${isDesktop ? 'text-[clamp(13px,1.5vw,22px)]' : 'text-[clamp(10px,2.5vw,20px)]'} pointer-events-none ${
                            tile.isBlank ? 'text-sky-800 underline decoration-dotted' : ''
                          }`}
                        >
                          {tile.letter}
                        </span>
                        {!tile.isBlank ? (
                          <span
                            className={`absolute bottom-[1px] right-[1.5px] ${isDesktop ? 'text-[9px]' : 'text-[clamp(6px,1.15vw,9px)]'} font-bold leading-none text-[#5a3719] pointer-events-none`}
                          >
                            {tile.points}
                          </span>
                        ) : (
                          <span
                            className={`absolute bottom-[1px] right-[1.5px] ${isDesktop ? 'text-[8px]' : 'text-[clamp(5px,1.05vw,8px)]'} font-bold leading-none text-sky-700 pointer-events-none`}
                          >
                            ★
                          </span>
                        )}
                      </>
                    ) : (
                      <span
                        className={`${isDesktop ? 'text-[10px]' : 'text-[clamp(6px,1.45vw,10px)]'} font-bold tracking-tighter opacity-90 pointer-events-none`}
                      >
                        {bonusLabel(bonus)}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {toast && (
            <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 bg-stone-900/95 border border-amber-500/70 text-amber-100 text-xs px-3.5 py-1.5 rounded-full shadow-lg z-30 whitespace-nowrap">
              {toast}
            </div>
          )}
        </main>

        {/* FIXED BOTTOM RACK DOCK (Shared Rack; Mobile includes Actions, Desktop stays Clean) */}
        <footer className="shrink-0 bg-stone-900/95 border-t border-stone-800 z-20">
          {/* Mobile live preview bar */}
          <div
            className={`${isDesktop ? 'hidden' : 'flex'} border-b border-stone-800/80 px-3 py-1 text-center text-xs min-h-[26px] items-center justify-center`}
          >
            {gameState.status === 'FINISHED' ? (
              <button
                onClick={handleRematch}
                disabled={busy}
                className="px-3 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs"
              >
                Deal Rematch
              </button>
            ) : (
              renderLiveStatusMessage()
            )}
          </div>

          <div
            className={
              isDesktop
                ? 'py-3 px-4'
                : 'px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] space-y-2'
            }
          >
            <div className={isDesktop ? 'flex items-center justify-center gap-4' : ''}>
              <span
                className={`${isDesktop ? 'inline-block' : 'hidden'} text-[10px] uppercase tracking-[0.2em] text-stone-500 font-semibold`}
              >
                Your Rack
              </span>
              {renderTileRack()}
              <span className={`${isDesktop ? 'inline-block' : 'hidden'} text-[10px] text-stone-500`}>
                Drag to arrange or place
              </span>
            </div>

            {/* MOBILE-ONLY ACTION BAR */}
            <div className={`${isDesktop ? 'hidden' : 'grid'} max-w-lg mx-auto grid-cols-5 gap-1.5`}>
              {swapMode ? (
                <>
                  <button
                    onClick={() => {
                      setSwapMode(false);
                      setSwapTileIds([]);
                    }}
                    className="col-span-2 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-stone-200 border border-stone-700"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={busy || swapTileIds.length === 0}
                    onClick={handleConfirmSwap}
                    className="col-span-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 text-xs font-bold uppercase tracking-wide"
                  >
                    Confirm Swap ({swapTileIds.length})
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleRecall}
                    disabled={pendingPlacements.length === 0}
                    className="py-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-35 border border-stone-700 text-xs font-semibold"
                  >
                    Recall
                  </button>
                  <button
                    onClick={handleShuffleRack}
                    className="py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-semibold"
                  >
                    Shuffle
                  </button>
                  <button
                    disabled={!isMyTurn || busy || !liveValidation?.valid}
                    onClick={handlePlayWord}
                    className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-bold uppercase tracking-wide"
                  >
                    Play{liveValidation?.valid ? ` +${liveValidation.totalScore}` : ''}
                  </button>
                  <button
                    disabled={!isMyTurn || busy || gameState.bag.length < 7}
                    onClick={() => {
                      handleRecall();
                      setSwapMode(true);
                      setSwapTileIds([]);
                    }}
                    className="py-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-35 border border-stone-700 text-xs font-semibold"
                  >
                    Swap
                  </button>
                  <button
                    disabled={!isMyTurn || busy}
                    onClick={handlePassTurn}
                    className={`py-2 rounded-lg border text-xs font-semibold ${
                      passConfirm
                        ? 'bg-rose-700 border-rose-500 text-white'
                        : 'bg-stone-800 hover:bg-stone-700 disabled:opacity-35 border-stone-700'
                    }`}
                  >
                    {passConfirm ? 'Sure?' : 'Pass'}
                  </button>
                </>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* =================================================================== */}
      {/* DESKTOP-ONLY FIXED RIGHT HUD SIDEBAR                                */}
      {/* =================================================================== */}
      <aside
        className={`${isDesktop ? 'flex' : 'hidden'} w-[340px] shrink-0 h-full bg-stone-900/95 border-l border-stone-800 flex-col z-20`}
      >
        {/* Top Bar */}
        <div className="p-3.5 border-b border-stone-800 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold tracking-[0.2em] text-amber-200 uppercase">
              Bone &amp; Tile
            </h2>
            <div className="text-[11px] text-stone-400">
              {mode === 'ONLINE' ? 'Async Relay' : 'Local Pass & Play'} • Bag:{' '}
              <strong className="text-stone-200">{gameState.bag.length}</strong>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {mode === 'ONLINE' && (
              <>
                <button
                  onClick={handleCopyInvite}
                  title="Copy shareable room link"
                  className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-amber-700/50 text-xs font-mono text-amber-300 cursor-pointer"
                >
                  {copiedCode ? 'COPIED' : roomCode}
                </button>
                <button
                  onClick={handleToggleNotifications}
                  title={notifyEnabled ? 'Mute turn alerts' : 'Enable turn alerts'}
                  className={`px-2 py-1 rounded border text-xs cursor-pointer ${
                    notifyEnabled
                      ? 'bg-amber-900/50 border-amber-500/70 text-amber-200'
                      : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-400'
                  }`}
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
                </button>
              </>
            )}
            <button
              onClick={handleLeaveGame}
              className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs text-stone-300 cursor-pointer"
            >
              Lobby
            </button>
          </div>
        </div>

        {/* Scoreboard */}
        <div className="p-3.5 border-b border-stone-800 grid grid-cols-2 gap-2.5">
          {[p0, p1].map((player, idx) => {
            const turnHere = gameState.status !== 'FINISHED' && gameState.turn === idx;
            const isMe = mode === 'ONLINE' && mySeat === idx;
            return (
              <div
                key={idx}
                className={`rounded-lg border p-2.5 transition ${
                  turnHere
                    ? 'bg-amber-950/45 border-amber-500/80 shadow-[0_0_16px_rgba(245,158,11,0.12)]'
                    : 'bg-stone-950/60 border-stone-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-stone-200 truncate">
                    {player.name}
                  </span>
                  {isMe && (
                    <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-stone-800 text-amber-300">
                      You
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-2xl font-mono font-bold text-stone-100">
                    {player.score}
                  </span>
                  {turnHere && (
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
                      Turn
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Fixed Live Readout Box */}
        <div className="px-3.5 py-2.5 border-b border-stone-800 bg-stone-950/60 min-h-[54px] flex items-center justify-center text-center text-xs leading-snug">
          {renderLiveStatusMessage()}
        </div>

        {/* Action Console */}
        <div className="p-3.5 border-b border-stone-800 space-y-2">
          {gameState.status === 'FINISHED' ? (
            <button
              onClick={handleRematch}
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              Deal Rematch
            </button>
          ) : swapMode ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  setSwapMode(false);
                  setSwapTileIds([]);
                }}
                className="py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-semibold cursor-pointer"
              >
                Cancel Swap
              </button>
              <button
                disabled={busy || swapTileIds.length === 0}
                onClick={handleConfirmSwap}
                className="py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 text-xs font-bold uppercase tracking-wide cursor-pointer"
              >
                Swap ({swapTileIds.length})
              </button>
            </div>
          ) : (
            <>
              <button
                disabled={!isMyTurn || busy || !liveValidation?.valid}
                onClick={handlePlayWord}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-bold uppercase tracking-wider transition cursor-pointer"
              >
                Play Word{liveValidation?.valid ? ` (+${liveValidation.totalScore})` : ''}
              </button>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  onClick={handleRecall}
                  disabled={pendingPlacements.length === 0}
                  className="py-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-35 border border-stone-700 text-xs font-semibold cursor-pointer"
                >
                  Recall
                </button>
                <button
                  onClick={handleShuffleRack}
                  className="py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-xs font-semibold cursor-pointer"
                >
                  Shuffle
                </button>
                <button
                  disabled={!isMyTurn || busy || gameState.bag.length < 7}
                  onClick={() => {
                    handleRecall();
                    setSwapMode(true);
                    setSwapTileIds([]);
                  }}
                  className="py-2 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-35 border border-stone-700 text-xs font-semibold cursor-pointer"
                >
                  Swap
                </button>
                <button
                  disabled={!isMyTurn || busy}
                  onClick={handlePassTurn}
                  className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    passConfirm
                      ? 'bg-rose-700 border-rose-500 text-white'
                      : 'bg-stone-800 hover:bg-stone-700 disabled:opacity-35 border-stone-700'
                  }`}
                >
                  {passConfirm ? 'Sure?' : 'Pass'}
                </button>
              </div>
            </>
          )}

          {/* Desktop Board Zoom Controls */}
          <div className="flex items-center justify-between pt-1 text-[11px] text-stone-400">
            <span>Board Zoom</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => applyZoom(scale - 0.3)}
                disabled={scale <= MIN_SCALE}
                className="w-6 h-6 rounded bg-stone-950 hover:bg-stone-800 disabled:opacity-30 border border-stone-700 text-xs font-bold cursor-pointer"
              >
                −
              </button>
              <button
                onClick={() => (scale > 1.05 ? resetView() : applyZoom(1.65))}
                className="px-2 h-6 rounded bg-stone-950 hover:bg-stone-800 border border-stone-700 font-mono text-amber-200 cursor-pointer"
              >
                {scale.toFixed(1)}×
              </button>
              <button
                onClick={() => applyZoom(scale + 0.3)}
                disabled={scale >= MAX_SCALE}
                className="w-6 h-6 rounded bg-stone-950 hover:bg-stone-800 disabled:opacity-30 border border-stone-700 text-xs font-bold cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Embedded Scrollable Move History */}
        <div className="flex-1 min-h-0 flex flex-col p-3.5">
          <div className="text-[10px] uppercase tracking-[0.2em] text-stone-400 font-semibold mb-2">
            Move History
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
            {gameState.history.length === 0 ? (
              <p className="text-stone-500 italic">No moves played yet.</p>
            ) : (
              gameState.history.map((m, i) => (
                <div
                  key={`${m.timestamp}-${i}`}
                  className="bg-stone-950/75 border border-stone-800 rounded px-2.5 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-stone-300 font-semibold truncate">{m.playerName}</div>
                    <div className="text-stone-400 truncate">{m.words.join(', ')}</div>
                  </div>
                  <div className="font-mono font-bold text-amber-300 shrink-0">
                    {m.score > 0 ? `+${m.score}` : '—'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>

      {/* FLOATING DRAGGED TILE GHOST */}
      {rackDrag?.dragging && (
        <div
          style={{
            left: rackDrag.x,
            top: rackDrag.y,
            transform: 'translate(-50%, -68%) scale(1.12)',
          }}
          className={`fixed pointer-events-none z-[70] ${isDesktop ? 'w-[56px] h-[60px]' : 'w-12 h-13'} rounded-md border-2 border-amber-400 bg-gradient-to-b from-[#fff2cc] via-[#f7da92] to-[#e4b65c] text-[#261408] shadow-[0_12px_28px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,245,0.9),inset_0_-2px_0_rgba(146,84,22,0.5)] flex items-center justify-center`}
        >
          <span className="text-2xl font-bold leading-none drop-shadow-[0_1px_0_rgba(255,248,230,0.5)]">
            {rackDrag.tile.isBlank ? (rackDrag.tile.letter || '★') : rackDrag.tile.letter}
          </span>
          {!rackDrag.tile.isBlank && (
            <span className="absolute bottom-0.5 right-1 text-[10px] font-bold text-[#5a3719] leading-none">
              {rackDrag.tile.points}
            </span>
          )}
        </div>
      )}

      {/* GAME OVER SUMMARY MODAL */}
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
                  : `${gameState.players[gameState.winner ?? 0].name} Wins!`}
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
                    className={`rounded-lg border p-3 ${
                      isWinner
                        ? 'bg-amber-950/50 border-amber-500/80'
                        : 'bg-stone-950/70 border-stone-800'
                    }`}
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
                        : `Left: ${player.rack.map((t) => (t.isBlank ? '★' : t.letter)).join(' ')}`}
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

      {/* BLANK TILE LETTER PICKER MODAL */}
      {blankTarget && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-stone-900 border border-amber-600/70 rounded-xl p-4 w-full max-w-sm space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-amber-200 uppercase tracking-wider">
                Choose Blank Letter
              </h2>
              <button
                onClick={() => setBlankTarget(null)}
                className="text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {ALPHABET.map((letter) => (
                <button
                  key={letter}
                  onClick={() => handleAssignBlank(letter)}
                  className="h-10 rounded bg-stone-200 hover:bg-amber-200 text-stone-950 font-bold text-base cursor-pointer"
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WORD DEFINITION MODAL */}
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

      {/* LOCAL PASS-AND-PLAY PRIVACY CURTAIN */}
      {mode === 'LOCAL' && passCurtain && (
        <div className="fixed inset-0 bg-stone-950/95 flex flex-col items-center justify-center p-6 z-50 text-center space-y-4">
          <p className="text-xs uppercase tracking-widest text-stone-400">Pass Device To</p>
          <h2 className="text-3xl font-bold text-amber-200">{activePlayer.name}</h2>
          {gameState.lastMove && (
            <p className="text-sm text-stone-400">
              {gameState.lastMove.playerName}: {gameState.lastMove.words.join(', ')}
              {gameState.lastMove.score > 0 ? ` (+${gameState.lastMove.score})` : ''}
            </p>
          )}
          <button
            onClick={() => setPassCurtain(false)}
            className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm uppercase tracking-wider cursor-pointer"
          >
            Tap to Reveal Rack
          </button>
        </div>
      )}

      {/* MOBILE MOVE HISTORY DRAWER */}
      {!isDesktop && showHistory && (
        <div
          onClick={() => setShowHistory(false)}
          className="fixed inset-0 bg-black/70 flex justify-end z-40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-stone-900 border-l border-stone-700 px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] flex flex-col"
          >
            <div className="flex items-center justify-between border-b border-stone-800 pb-2 mb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-200">
                Move History
              </h3>
              <button
                onClick={() => setShowHistory(false)}
                className="text-xs text-stone-400 hover:text-stone-100"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2 text-xs">
              {gameState.history.length === 0 ? (
                <p className="text-stone-500 italic">No moves yet.</p>
              ) : (
                gameState.history.map((m, i) => (
                  <div
                    key={`${m.timestamp}-${i}`}
                    className="bg-stone-950/70 border border-stone-800 rounded px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-stone-300 font-semibold truncate">{m.playerName}</div>
                      <div className="text-stone-400 truncate">{m.words.join(', ')}</div>
                    </div>
                    <div className="font-mono font-bold text-amber-300 shrink-0">
                      {m.score > 0 ? `+${m.score}` : '—'}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
