import { DEX } from './factoryDex';
import type { PrintId, Run } from './factoryRun';
import { MOVES } from './factoryMoves';
import { getTrainer } from './factoryTrainers';

/** Battle Factory: what is kept between visits. Every read copes with a missing, old or broken entry. */
const RUN_KEY = 'tb_factory_run_v1';
const REGISTRY_KEY = 'tb_factory_registry_v1';
const SPEED_KEY = 'tb_factory_speed_v1';
/** Written by the first version of this mode; the totals carry on from there */
const RECORDS_KEY = 'sacrificial_pit_factory_records_v1';
const BRAIN_WINS_KEY = 'tb_arena_brain_wins_v1';
const HISTORY_MAX = 24;

const read = (key: string): unknown => {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; }
};
const write = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private window or full: the run goes on unsaved */ }
};

// ---- The run under way -----------------------------------------------------------------------------------------
export const saveRun = (run: Run) => {
  if (run.phase === 'over' || run.phase === 'retired') return clearRun();
  write(RUN_KEY, run.battle ? { ...run, battle: { ...run.battle, events: [] } } : run);
};
export const clearRun = () => { try { localStorage.removeItem(RUN_KEY); } catch { /* nothing to clear */ } };
export const loadRun = (): Run | null => {
  const run = read(RUN_KEY) as Run | null;
  if (!run || run.v !== 2 || !Array.isArray(run.squad)) return null;
  // A run from before a creature or a move was renamed cannot go on
  const units = [...run.squad, ...run.offer, ...(run.foe?.team ?? []), ...(run.battle?.sides.flatMap(s => s.units) ?? [])];
  if (units.some(u => !DEX[u.sp]?.kits[u.kit] || u.moves.some(m => !MOVES[m.id]))) return null;
  if (run.foe && !getTrainer(run.foe.trainer)) return null;
  return run;
};

// ---- The registry ----------------------------------------------------------------------------------------------
/** 1 seen, 2 held */
export type Known = 1 | 2;
export type Registry = Record<string, Known>;
export const loadRegistry = (): Registry => {
  const raw = read(REGISTRY_KEY);
  return raw && typeof raw === 'object' ? Object.fromEntries(Object.entries(raw).filter(([id]) => DEX[id]).map(([id, k]) => [id, k === 1 ? 1 : 2])) : {};
};
export const noteSpecies = (prev: Registry, ids: string[], how: Known): Registry => {
  if (ids.every(id => (prev[id] ?? 0) >= how)) return prev;
  const next = { ...prev };
  for (const id of ids) next[id] = Math.max(next[id] ?? 0, how) as Known;
  write(REGISTRY_KEY, next);
  return next;
};

// ---- Records ---------------------------------------------------------------------------------------------------
export interface RunRecord { id: string; timestamp: string; result: 'VICTORY' | 'DEFEAT'; roundReached: number; fallenTo?: string; trades: number; totalKOs: number; team: { sp?: string; name: string; koCount: number }[] }
export interface Records { bestStreak: number; totalRuns: number; totalWins: number; totalTrades: number; prints: string[]; points: number; hallOfFame: RunRecord[]; runHistory: RunRecord[] }
export const loadRecords = (): Records => {
  const r = (read(RECORDS_KEY) ?? {}) as Partial<Records>;
  const n = (x: unknown) => Number(x) || 0;
  const list = (x: unknown) => (Array.isArray(x) ? (x as RunRecord[]).filter(e => e && Array.isArray(e.team)) : []);
  return { bestStreak: n(r.bestStreak), totalRuns: n(r.totalRuns), totalWins: n(r.totalWins), totalTrades: n(r.totalTrades), prints: Array.isArray(r.prints) ? r.prints : [], points: n(r.points), hallOfFame: list(r.hallOfFame), runHistory: list(r.runHistory) };
};
const entryOf = (run: Run, result: RunRecord['result']): RunRecord => ({
  id: `run-${run.seed}-${run.streak}`,
  timestamp: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
  result, roundReached: run.streak, trades: run.trades, totalKOs: run.kos,
  fallenTo: result === 'DEFEAT' && run.foe ? getTrainer(run.foe.trainer).name : undefined,
  team: run.squad.map(u => ({ sp: u.sp, name: u.name, koCount: u.kos })),
});

/** A round is won: its points, and if the Head was at the end of it the print and a place in the hall */
export const recordRound = (run: Run, points: number, print: PrintId | null): Records => {
  const r = loadRecords();
  const next: Records = {
    ...r, points: r.points + points, bestStreak: Math.max(r.bestStreak, run.streak),
    ...(print && { totalWins: r.totalWins + 1, prints: r.prints.includes(print) ? r.prints : [...r.prints, print], hallOfFame: [entryOf(run, 'VICTORY'), ...r.hallOfFame].slice(0, HISTORY_MAX) }),
  };
  write(RECORDS_KEY, next);
  return next;
};
/** A run is over, lost or walked away from */
export const recordEnd = (run: Run): Records => {
  const r = loadRecords();
  const next: Records = {
    ...r, totalRuns: r.totalRuns + 1, totalTrades: r.totalTrades + run.trades, bestStreak: Math.max(r.bestStreak, run.streak),
    runHistory: [entryOf(run, run.phase === 'retired' ? 'VICTORY' : 'DEFEAT'), ...r.runHistory].slice(0, HISTORY_MAX),
  };
  write(RECORDS_KEY, next);
  return next;
};

/** One more of the Vizier's messages let through: one for each round won, on from however many the first version counted */
export const countPacket = (): number => {
  const n = loadPacketCount() + 1;
  try { localStorage.setItem(BRAIN_WINS_KEY, String(n)); } catch { /* counted for this visit only */ }
  return n;
};
export const loadPacketCount = (): number => {
  try { return Math.max(0, parseInt(localStorage.getItem(BRAIN_WINS_KEY) || '0', 10) || 0); } catch { return 0; }
};

export const loadSpeed = (): 1 | 2 => (read(SPEED_KEY) === 2 ? 2 : 1);
export const saveSpeed = (n: 1 | 2) => write(SPEED_KEY, n);
