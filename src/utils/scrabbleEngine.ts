export type BonusType = 'TW' | 'DW' | 'TL' | 'DL' | 'STAR' | null;

export interface Tile {
  id: string;
  letter: string; // 'A'-'Z', or '' for an unassigned blank
  points: number;
  isBlank: boolean;
}

export interface BoardTile extends Tile {
  letter: string; // Always 'A'-'Z' once placed on board
}

export interface Placement {
  r: number;
  c: number;
  tile: BoardTile;
}

export interface PlayerState {
  name: string;
  rack: Tile[];
  score: number;
}

export interface MoveRecord {
  playerIndex: 0 | 1;
  playerName: string;
  action: 'PLAY' | 'SWAP' | 'PASS';
  words: string[];
  score: number;
  cells: { r: number; c: number }[];
  timestamp: number;
}

export interface ScrabbleGameState {
  board: (BoardTile | null)[][];
  bag: Tile[];
  players: [PlayerState, PlayerState];
  turn: 0 | 1;
  firstTurnReason?: 'COIN_FLIP' | 'REMATCH_LOSER';
  turnNumber: number;
  consecutivePasses: number;
  strictDictionary: boolean;
  status: 'WAITING' | 'PLAYING' | 'FINISHED';
  winner: 0 | 1 | 'TIE' | null;
  lastMove: MoveRecord | null;
  history: MoveRecord[];
  updatedAt: number;
}

export interface MoveValidationResult {
  valid: boolean;
  error?: string;
  invalidWords?: string[];
  words: { word: string; score: number }[];
  totalScore: number;
  isBingo: boolean;
}

export const BOARD_SIZE = 15;

const TW_COORDS = [
  [0, 0], [0, 7], [0, 14],
  [7, 0], [7, 14],
  [14, 0], [14, 7], [14, 14],
];

const DW_COORDS = [
  [1, 1], [2, 2], [3, 3], [4, 4],
  [1, 13], [2, 12], [3, 11], [4, 10],
  [13, 1], [12, 2], [11, 3], [10, 4],
  [13, 13], [12, 12], [11, 11], [10, 10],
];

const TL_COORDS = [
  [1, 5], [1, 9],
  [5, 1], [5, 5], [5, 9], [5, 13],
  [9, 1], [9, 5], [9, 9], [9, 13],
  [13, 5], [13, 9],
];

const DL_COORDS = [
  [0, 3], [0, 11],
  [2, 6], [2, 8],
  [3, 0], [3, 7], [3, 14],
  [6, 2], [6, 6], [6, 8], [6, 12],
  [7, 3], [7, 11],
  [8, 2], [8, 6], [8, 8], [8, 12],
  [11, 0], [11, 7], [11, 14],
  [12, 6], [12, 8],
  [14, 3], [14, 11],
];

export const BONUS_GRID: BonusType[][] = (() => {
  const grid: BonusType[][] = Array.from({ length: BOARD_SIZE }, () =>
    Array<BonusType>(BOARD_SIZE).fill(null)
  );
  for (const [r, c] of TW_COORDS) grid[r][c] = 'TW';
  for (const [r, c] of DW_COORDS) grid[r][c] = 'DW';
  for (const [r, c] of TL_COORDS) grid[r][c] = 'TL';
  for (const [r, c] of DL_COORDS) grid[r][c] = 'DL';
  grid[7][7] = 'STAR';
  return grid;
})();

const TILE_DISTRIBUTION: { letter: string; count: number; points: number; isBlank?: boolean }[] = [
  { letter: 'A', count: 9, points: 1 },
  { letter: 'B', count: 2, points: 3 },
  { letter: 'C', count: 2, points: 3 },
  { letter: 'D', count: 4, points: 2 },
  { letter: 'E', count: 12, points: 1 },
  { letter: 'F', count: 2, points: 4 },
  { letter: 'G', count: 3, points: 2 },
  { letter: 'H', count: 2, points: 4 },
  { letter: 'I', count: 9, points: 1 },
  { letter: 'J', count: 1, points: 8 },
  { letter: 'K', count: 1, points: 5 },
  { letter: 'L', count: 4, points: 1 },
  { letter: 'M', count: 2, points: 3 },
  { letter: 'N', count: 6, points: 1 },
  { letter: 'O', count: 8, points: 1 },
  { letter: 'P', count: 2, points: 3 },
  { letter: 'Q', count: 1, points: 10 },
  { letter: 'R', count: 6, points: 1 },
  { letter: 'S', count: 4, points: 1 },
  { letter: 'T', count: 6, points: 1 },
  { letter: 'U', count: 4, points: 1 },
  { letter: 'V', count: 2, points: 4 },
  { letter: 'W', count: 2, points: 4 },
  { letter: 'X', count: 1, points: 8 },
  { letter: 'Y', count: 2, points: 4 },
  { letter: 'Z', count: 1, points: 10 },
  { letter: '', count: 2, points: 0, isBlank: true },
];

let cachedDictionary: Set<string> | null = null;
let dictionaryPromise: Promise<Set<string>> | null = null;

export async function loadEnableDictionary(): Promise<Set<string>> {
  if (cachedDictionary) return cachedDictionary;
  if (dictionaryPromise) return dictionaryPromise;

  const base = ((import.meta as any).env?.BASE_URL as string | undefined) || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;

  dictionaryPromise = fetch(`${normalizedBase}data/enable1.txt`)
    .then((res) => {
      if (!res.ok) throw new Error(`Dictionary HTTP ${res.status}`);
      return res.text();
    })
    .then((text) => {
      const set = new Set<string>();
      for (const line of text.split(/\r?\n/)) {
        const w = line.trim().toLowerCase();
        if (w.length >= 2) set.add(w);
      }
      cachedDictionary = set;
      return set;
    })
    .catch((err) => {
      dictionaryPromise = null;
      throw err;
    });

  return dictionaryPromise;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createTileBag(): Tile[] {
  const tiles: Tile[] = [];
  let seq = 0;
  for (const spec of TILE_DISTRIBUTION) {
    for (let i = 0; i < spec.count; i++) {
      tiles.push({
        id: `t_${seq++}_${spec.isBlank ? 'BLK' : spec.letter}`,
        letter: spec.letter,
        points: spec.points,
        isBlank: Boolean(spec.isBlank),
      });
    }
  }
  return shuffleArray(tiles);
}

export function drawTiles(bag: Tile[], count: number): { drawn: Tile[]; remainingBag: Tile[] } {
  const take = Math.min(count, bag.length);
  return {
    drawn: bag.slice(0, take),
    remainingBag: bag.slice(take),
  };
}

export function createInitialGameState(p1Name = 'Player 1',
  p2Name = 'Player 2',
  strictDictionary = true,
  isOnlineLobby = false, firstTurn?: 0 | 1, firstTurnReason?: 'COIN_FLIP' | 'REMATCH_LOSER'): ScrabbleGameState {
  const chosenTurn: 0 | 1 = firstTurn ?? (Math.random() < 0.5 ? 0 : 1);
  const chosenReason: 'COIN_FLIP' | 'REMATCH_LOSER' = firstTurnReason ?? 'COIN_FLIP';
  const fullBag = createTileBag();
  const p1Draw = drawTiles(fullBag, 7);
  const p2Draw = drawTiles(p1Draw.remainingBag, 7);

  return {
    board: Array.from({ length: BOARD_SIZE }, () => Array<BoardTile | null>(BOARD_SIZE).fill(null)),
    bag: p2Draw.remainingBag,
    players: [
      { name: p1Name.trim() || 'Player 1', rack: p1Draw.drawn, score: 0 },
      { name: p2Name.trim() || 'Player 2', rack: p2Draw.drawn, score: 0 },
    ],
    turn: chosenTurn,
    firstTurnReason: chosenReason,
    turnNumber: 1,
    consecutivePasses: 0,
    strictDictionary,
    status: isOnlineLobby ? 'WAITING' : 'PLAYING',
    winner: null,
    lastMove: null,
    history: [],
    updatedAt: Date.now(),
  };
}

function isBoardEmpty(board: (BoardTile | null)[][]): boolean {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c] !== null) return false;
    }
  }
  return true;
}

export function validateAndScoreMove(
  board: (BoardTile | null)[][],
  placements: Placement[],
  dictionary: Set<string> | null,
  strictDictionary: boolean
): MoveValidationResult {
  const fail = (error: string, invalidWords?: string[]): MoveValidationResult => ({
    valid: false,
    error,
    invalidWords,
    words: [],
    totalScore: 0,
    isBingo: false,
  });

  if (placements.length === 0) {
    return fail('Place at least one tile.');
  }

  const placedMap = new Map<string, Placement>();
  for (const p of placements) {
    if (p.r < 0 || p.r >= BOARD_SIZE || p.c < 0 || p.c >= BOARD_SIZE) {
      return fail('Placement out of bounds.');
    }
    if (board[p.r][p.c] !== null) {
      return fail('Cannot place a tile on an occupied square.');
    }
    const key = `${p.r},${p.c}`;
    if (placedMap.has(key)) {
      return fail('Duplicate placement on the same square.');
    }
    if (!p.tile.letter || !/^[A-Z]$/.test(p.tile.letter)) {
      return fail('Assign a letter to every blank tile.');
    }
    placedMap.set(key, p);
  }

  const sameRow = placements.every((p) => p.r === placements[0].r);
  const sameCol = placements.every((p) => p.c === placements[0].c);
  if (!sameRow && !sameCol) {
    return fail('Tiles must lie in a single row or column.');
  }

  const emptyBoard = isBoardEmpty(board);
  if (emptyBoard) {
    if (placements.length < 2) {
      return fail('Opening word must be at least 2 letters.');
    }
    if (!placedMap.has('7,7')) {
      return fail('Opening word must cover the center star.');
    }
  } else {
    const touchesExisting = placements.some(({ r, c }) => {
      const neighbors = [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ];
      return neighbors.some(
        ([nr, nc]) =>
          nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE && board[nr][nc] !== null
      );
    });
    if (!touchesExisting) {
      return fail('New tiles must connect to an existing word.');
    }
  }

  const getTileAt = (r: number, c: number): BoardTile | null => {
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return null;
    return placedMap.get(`${r},${c}`)?.tile ?? board[r][c];
  };

  // Contiguity check across the span of placed tiles
  if (placements.length > 1) {
    if (sameRow) {
      const r = placements[0].r;
      const minC = Math.min(...placements.map((p) => p.c));
      const maxC = Math.max(...placements.map((p) => p.c));
      for (let c = minC; c <= maxC; c++) {
        if (!getTileAt(r, c)) return fail('Tiles must form a continuous line with no gaps.');
      }
    } else {
      const c = placements[0].c;
      const minR = Math.min(...placements.map((p) => p.r));
      const maxR = Math.max(...placements.map((p) => p.r));
      for (let r = minR; r <= maxR; r++) {
        if (!getTileAt(r, c)) return fail('Tiles must form a continuous line with no gaps.');
      }
    }
  }

  const extractAndScoreLine = (
    startR: number,
    startC: number,
    dr: number,
    dc: number
  ): { word: string; score: number } | null => {
    let r = startR;
    let c = startC;
    while (getTileAt(r - dr, c - dc)) {
      r -= dr;
      c -= dc;
    }

    const letters: string[] = [];
    let wordScore = 0;
    let wordMult = 1;

    while (true) {
      const tile = getTileAt(r, c);
      if (!tile) break;

      letters.push(tile.letter);
      const isNew = placedMap.has(`${r},${c}`);
      let letterScore = tile.isBlank ? 0 : tile.points;

      if (isNew) {
        const bonus = BONUS_GRID[r][c];
        if (bonus === 'DL') letterScore *= 2;
        else if (bonus === 'TL') letterScore *= 3;
        else if (bonus === 'DW' || bonus === 'STAR') wordMult *= 2;
        else if (bonus === 'TW') wordMult *= 3;
      }

      wordScore += letterScore;
      r += dr;
      c += dc;
    }

    if (letters.length < 2) return null;
    return { word: letters.join(''), score: wordScore * wordMult };
  };

  const words: { word: string; score: number }[] = [];

  if (placements.length === 1) {
    const p = placements[0];
    const horiz = extractAndScoreLine(p.r, p.c, 0, 1);
    const vert = extractAndScoreLine(p.r, p.c, 1, 0);
    if (horiz) words.push(horiz);
    if (vert) words.push(vert);
  } else if (sameRow) {
    const main = extractAndScoreLine(placements[0].r, placements[0].c, 0, 1);
    if (main) words.push(main);
    for (const p of placements) {
      const cross = extractAndScoreLine(p.r, p.c, 1, 0);
      if (cross) words.push(cross);
    }
  } else {
    const main = extractAndScoreLine(placements[0].r, placements[0].c, 1, 0);
    if (main) words.push(main);
    for (const p of placements) {
      const cross = extractAndScoreLine(p.r, p.c, 0, 1);
      if (cross) words.push(cross);
    }
  }

  if (words.length === 0) {
    return fail('No valid word formed.');
  }

  if (strictDictionary && dictionary) {
    const invalidWords = words
      .map((w) => w.word)
      .filter((w) => !dictionary.has(w.toLowerCase()));
    if (invalidWords.length > 0) {
      const unique = Array.from(new Set(invalidWords));
      return fail(`Not in dictionary: ${unique.join(', ')}`, unique);
    }
  }

  const isBingo = placements.length === 7;
  const totalScore = words.reduce((sum, w) => sum + w.score, 0) + (isBingo ? 50 : 0);

  return { valid: true, words, totalScore, isBingo };
}

function rackPointValue(rack: Tile[]): number {
  return rack.reduce((sum, t) => sum + (t.isBlank ? 0 : t.points), 0);
}

function finalizeGame(
  state: ScrabbleGameState,
  emptiedByPlayer: 0 | 1 | null
): ScrabbleGameState {
  const players: [PlayerState, PlayerState] = [
    { ...state.players[0] },
    { ...state.players[1] },
  ];

  let endRecord: MoveRecord | null = null;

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
        words: [`End bonus (${players[other].name}'s rack: -${leftover})`],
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
        words: [`Rack deductions: ${players[0].name} -${d0}, ${players[1].name} -${d1}`],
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
  };
}

export function applyPlayMove(
  state: ScrabbleGameState,
  placements: Placement[],
  validation: MoveValidationResult
): ScrabbleGameState {
  const nextBoard = state.board.map((row) => [...row]);
  for (const p of placements) {
    nextBoard[p.r][p.c] = { ...p.tile };
  }

  const activeIdx = state.turn;
  const usedIds = new Set(placements.map((p) => p.tile.id));
  const remainingRack = state.players[activeIdx].rack.filter((t) => !usedIds.has(t.id));
  const { drawn, remainingBag } = drawTiles(state.bag, 7 - remainingRack.length);
  const newRack = [...remainingRack, ...drawn];

  const players: [PlayerState, PlayerState] = [
    { ...state.players[0] },
    { ...state.players[1] },
  ];
  players[activeIdx] = {
    ...players[activeIdx],
    rack: newRack,
    score: players[activeIdx].score + validation.totalScore,
  };

  const record: MoveRecord = {
    playerIndex: activeIdx,
    playerName: players[activeIdx].name,
    action: 'PLAY',
    words: validation.words.map((w) => w.word),
    score: validation.totalScore,
    cells: placements.map((p) => ({ r: p.r, c: p.c })),
    timestamp: Date.now(),
  };

  const nextState: ScrabbleGameState = {
    ...state,
    board: nextBoard,
    bag: remainingBag,
    players,
    turn: activeIdx === 0 ? 1 : 0,
    turnNumber: state.turnNumber + 1,
    consecutivePasses: 0,
    status: state.status === 'WAITING' ? 'WAITING' : 'PLAYING',
    lastMove: record,
    history: [record, ...state.history].slice(0, 40),
    updatedAt: Date.now(),
  };

  if (newRack.length === 0 && remainingBag.length === 0) {
    return finalizeGame(nextState, activeIdx);
  }
  return nextState;
}

export function applySwapMove(state: ScrabbleGameState, tileIds: string[]): ScrabbleGameState {
  if (tileIds.length === 0 || state.bag.length < 7) return state;

  const activeIdx = state.turn;
  const swapSet = new Set(tileIds);
  const currentRack = state.players[activeIdx].rack;
  const kept = currentRack.filter((t) => !swapSet.has(t.id));
  const returned = currentRack
    .filter((t) => swapSet.has(t.id))
    .map((t) => (t.isBlank ? { ...t, letter: '' } : t));

  const { drawn, remainingBag } = drawTiles(state.bag, returned.length);
  const nextBag = shuffleArray([...remainingBag, ...returned]);

  const players: [PlayerState, PlayerState] = [
    { ...state.players[0] },
    { ...state.players[1] },
  ];
  players[activeIdx] = { ...players[activeIdx], rack: [...kept, ...drawn] };

  const record: MoveRecord = {
    playerIndex: activeIdx,
    playerName: players[activeIdx].name,
    action: 'SWAP',
    words: [`Swapped ${returned.length}`],
    score: 0,
    cells: [],
    timestamp: Date.now(),
  };

  const consecutivePasses = state.consecutivePasses + 1;
  const nextState: ScrabbleGameState = {
    ...state,
    bag: nextBag,
    players,
    turn: activeIdx === 0 ? 1 : 0,
    turnNumber: state.turnNumber + 1,
    consecutivePasses,
    lastMove: record,
    history: [record, ...state.history].slice(0, 40),
    updatedAt: Date.now(),
  };

  return consecutivePasses >= 6 ? finalizeGame(nextState, null) : nextState;
}

export function applyPassMove(state: ScrabbleGameState): ScrabbleGameState {
  const activeIdx = state.turn;
  const record: MoveRecord = {
    playerIndex: activeIdx,
    playerName: state.players[activeIdx].name,
    action: 'PASS',
    words: ['Passed'],
    score: 0,
    cells: [],
    timestamp: Date.now(),
  };

  const consecutivePasses = state.consecutivePasses + 1;
  const nextState: ScrabbleGameState = {
    ...state,
    turn: activeIdx === 0 ? 1 : 0,
    turnNumber: state.turnNumber + 1,
    consecutivePasses,
    lastMove: record,
    history: [record, ...state.history].slice(0, 40),
    updatedAt: Date.now(),
  };

  return consecutivePasses >= 6 ? finalizeGame(nextState, null) : nextState;
}