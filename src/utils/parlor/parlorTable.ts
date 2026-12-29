/**
 * What both parlor games share: who sits where, and how a chair changes hands.
 *
 * A chair belongs to a person by `playerId`. When they drop, the chair stays theirs (`away`) and the
 * house plays it; when they come back they take it up exactly as it stands. Somebody who leaves on
 * purpose is also `gone`, so a newcomer may have the chair instead.
 */
export type SeatKind = 'EMPTY' | 'HUMAN' | 'BOT';

export interface ParlorSeat {
  seat: number;
  kind: SeatKind;
  name: string;
  playerId?: string;
  /** Standing in the parlor (an index into RANKS), shown beside the name. */
  rank?: number;
  /** A person's chair, played by the house until they return. */
  away: boolean;
  /** Left on purpose: anybody may take the chair over. */
  gone: boolean;
  /** Counts this person's accepted moves, so a repeated or late one is refused. */
  moves: number;
  chips: number;
  /** Knocked out, or waiting for the next match. */
  out: boolean;
}

export interface ParlorTable {
  hostId: string;
  solo: boolean;
  phase: string;
  /** How many empty chairs the host wants bots in. */
  fill: number;
  seats: ParlorSeat[];
  log: string[];
}

export interface Who {
  playerId: string;
  name: string;
  rank: number;
}

/** The next thing the house does by itself. The same `key` means the same pending thing: do not restart its clock. */
export interface HouseStep<T> {
  key: string;
  ms: number;
  run: (t: T) => void;
}

export interface ParlorGame<T extends ParlorTable, A> {
  id: 'stud' | 'blackjack';
  join(t: T, who: Who): boolean;
  leave(t: T, playerId: string, onPurpose: boolean): void;
  /** False when the move is not allowed; the table must then be unchanged. */
  act(t: T, seat: number, action: A): boolean;
  next(t: T): HouseStep<T> | null;
  /** What goes over the relay (drops anything the next host can make again). */
  pack(t: T): T;
}

export const LOG_LINES = 30;

/** Somebody who gave no name plays alone as "You", and "You checks" is not a sentence. */
export const spoken = (line: string): string =>
  line.replace(/^You (is|goes|\w+s)\b/, (_, verb: string) => 'You ' + (verb === 'is' ? 'are' : verb === 'goes' ? 'go' : verb.slice(0, -1)));

export function say(t: ParlorTable, line: string) {
  t.log = [spoken(line), ...t.log].slice(0, LOG_LINES);
}

export const seatOf = (t: ParlorTable, playerId: string): number =>
  t.seats.findIndex((s) => s.kind === 'HUMAN' && s.playerId === playerId);

export const isPresent = (s: ParlorSeat): boolean => s.kind === 'HUMAN' && !s.away;
export const isHousePlayed = (s: ParlorSeat): boolean => s.kind === 'BOT' || (s.kind === 'HUMAN' && s.away);
export const presentHumans = (t: ParlorTable): ParlorSeat[] => t.seats.filter(isPresent);

/** Who runs the table if the host is lost, first to last. */
export const heirsOf = (t: ParlorTable): string[] =>
  presentHumans(t)
    .map((s) => s.playerId as string)
    .filter((id) => id !== t.hostId);

export const NAME_MAX = 14;
export const NO_NAME = 'Guest';

export function cleanName(raw: unknown): string {
  return String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX) || NO_NAME;
}

/** Two people called the same would be impossible to tell apart in the ledger. */
function freeName(t: ParlorTable, wanted: string, self: number): string {
  const taken = (n: string) => t.seats.some((s) => s.seat !== self && s.kind !== 'EMPTY' && s.name.toLowerCase() === n.toLowerCase());
  if (!taken(wanted)) return wanted;
  for (let i = 2; ; i++) {
    const next = `${wanted.slice(0, NAME_MAX - 2)} ${i}`;
    if (!taken(next)) return next;
  }
}

/**
 * Seat somebody. In order: the chair they already own, one they left under this name on another device,
 * one somebody gave up, then an empty one (`sit` fills that in). False when there is no room.
 */
export function joinTable<T extends ParlorTable>(t: T, who: Who, sit: (t: T, seat: number, who: Who) => void): boolean {
  const name = cleanName(who.name);
  const takeUp = (s: ParlorSeat, line: string) => {
    s.playerId = who.playerId;
    s.rank = who.rank;
    s.away = false;
    s.gone = false;
    s.moves++;
    say(t, line);
    return true;
  };

  const mine = t.seats[seatOf(t, who.playerId)];
  if (mine) {
    if (!mine.away) return true;
    return takeUp(mine, `${mine.name} takes their chair back.`);
  }
  const namesake =
    name === NO_NAME ? undefined : t.seats.find((s) => s.kind === 'HUMAN' && s.away && s.name.toLowerCase() === name.toLowerCase());
  if (namesake) return takeUp(namesake, `${namesake.name} takes their chair back.`);

  const given = t.seats.find((s) => s.kind === 'HUMAN' && s.gone && !s.out);
  if (given) {
    const before = given.name;
    given.name = freeName(t, name, given.seat);
    return takeUp(given, `${given.name} takes over from ${before}.`);
  }
  const free = t.seats.find((s) => s.kind === 'EMPTY') ?? t.seats.find((s) => s.kind === 'HUMAN' && s.gone);
  if (!free) return false;
  sit(t, free.seat, { ...who, name: freeName(t, name, free.seat) });
  return true;
}

/** Somebody dropped or walked out. Before the first deal the chair is simply free again. */
export function leaveTable(t: ParlorTable, playerId: string, onPurpose: boolean, vacate: (s: ParlorSeat) => void) {
  const s = t.seats[seatOf(t, playerId)];
  if (!s) return;
  if (t.phase === 'STAGING') {
    say(t, `${s.name} leaves the table.`);
    vacate(s);
    return;
  }
  if (s.away) {
    s.gone = s.gone || onPurpose;
    return;
  }
  s.away = true;
  s.gone = onPurpose;
  s.moves++;
  if (s.out) say(t, `${s.name} ${onPurpose ? 'leaves the table' : 'drops out'}.`);
  else say(t, `${s.name} ${onPurpose ? 'leaves' : 'drops out'}. The house plays their chair.`);
}
