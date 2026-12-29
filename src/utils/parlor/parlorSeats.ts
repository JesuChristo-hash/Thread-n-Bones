/**
 * Who this browser is at a parlor table, and which chair it may go back to.
 *
 * The id must survive a reload and a closed tab, yet two tabs of one browser must be two players. So a
 * tab holds a lock on its id while it lives; a second tab finds the first id locked and takes a new one.
 */
import type { SavedTable } from './parlorSession';

const ID_KEY = 'parlor_me_v1';
const SEATS_KEY = 'parlor_seats_v1';
export const NAME_KEY = 'bone_stud_alias';
/** A chair older than this is not offered any more. */
export const SEAT_KEPT_MS = 2 * 60 * 60 * 1000;
const MAX_SEATS = 3;

export type ParlorGameId = 'stud' | 'blackjack';

export interface SavedSeat extends SavedTable {
  room: string;
  game: ParlorGameId;
  at: number;
}

const newId = (): string => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

const read = (store: () => Storage, key: string): string | null => {
  try {
    return store().getItem(key);
  } catch {
    return null;
  }
};
const write = (store: () => Storage, key: string, value: string) => {
  try {
    store().setItem(key, value);
  } catch {}
};
const local = () => localStorage;
const tab = () => sessionStorage;

/** Resolves true, and keeps the lock until this tab closes, when nobody else holds it. */
function holdLock(id: string): Promise<boolean> {
  return new Promise((done) => {
    navigator.locks
      .request(`parlor:${id}`, { ifAvailable: true }, (lock) => {
        done(Boolean(lock));
        return lock ? new Promise<void>(() => {}) : undefined;
      })
      .catch(() => done(false));
  });
}

let mine: Promise<string> | null = null;

export function myPlayerId(): Promise<string> {
  mine ??= (async () => {
    const inTab = read(tab, ID_KEY);
    // Without locks (plain http) two tabs cannot tell each other apart, so an id lasts as long as its tab.
    if (!navigator.locks) {
      const id = inTab ?? newId();
      write(tab, ID_KEY, id);
      return id;
    }
    for (const id of [inTab, read(local, ID_KEY)]) {
      if (id && (await holdLock(id))) {
        write(tab, ID_KEY, id);
        return id;
      }
    }
    const id = newId();
    await holdLock(id);
    write(tab, ID_KEY, id);
    if (!read(local, ID_KEY)) write(local, ID_KEY, id);
    return id;
  })();
  return mine;
}

export function savedSeats(): SavedSeat[] {
  try {
    const all = JSON.parse(read(local, SEATS_KEY) ?? '[]') as SavedSeat[];
    return all.filter((s) => s && typeof s.room === 'string' && Date.now() - s.at < SEAT_KEPT_MS);
  } catch {
    return [];
  }
}

export function saveSeat(seat: Omit<SavedSeat, 'at'>) {
  const others = savedSeats().filter((s) => s.room !== seat.room || s.game !== seat.game);
  write(local, SEATS_KEY, JSON.stringify([{ ...seat, at: Date.now() }, ...others].slice(0, MAX_SEATS)));
}

export function forgetSeat(room: string, game: ParlorGameId) {
  write(local, SEATS_KEY, JSON.stringify(savedSeats().filter((s) => s.room !== room || s.game !== game)));
}

export const savedName = (): string => read(local, NAME_KEY) ?? '';
export const keepName = (name: string) => write(local, NAME_KEY, name);

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** The first half of a code says which game it is for, so a friend cannot knock at the wrong table. */
const PREFIX: Record<ParlorGameId, string> = { stud: 'BONE', blackjack: 'JACK' };

export function newRoomCode(game: ParlorGameId): string {
  let code = PREFIX[game] + '-';
  for (let i = 0; i < 4; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

/** Accepts any case, with or without the dash, and the last four letters alone for the game in front of you. */
export function readRoomCode(typed: string, game: ParlorGameId): { game: ParlorGameId; room: string } | null {
  const bare = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (bare.length === 4) return { game, room: `${PREFIX[game]}-${bare}` };
  const named = (Object.keys(PREFIX) as ParlorGameId[]).find((g) => bare.startsWith(PREFIX[g]));
  return named && bare.length === 8 ? { game: named, room: `${PREFIX[named]}-${bare.slice(4)}` } : null;
}

/** A room belongs to one game; the version keeps players on an older build out of a table they cannot read. */
export const topicOf = (game: ParlorGameId, room: string): string => `parlor-v2:${game}:${room}`;
