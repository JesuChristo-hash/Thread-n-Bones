/**
 * A sitting at one parlor table, for either game, alone or over the relay.
 *
 * One player is the host and holds the only real table. Everybody else sends what they want to do
 * (`act`) and shows the last table the host sent (`snap`). Nothing is worked out twice, so two screens
 * cannot drift apart, and a lost message is repaired by the next one.
 *
 * Who is there: the host sends a `beat` every few seconds and each guest answers `here`. A guest who
 * stops answering is `away`: the house plays their chair until they are back. If the host goes quiet,
 * the first guest in seat order takes over with the table they were last sent, which is whole, so the
 * hand goes on. Every takeover raises `epoch`; the table with the higher epoch is the true one, and a
 * host who meets a higher epoch steps down and takes their old chair back as a guest.
 *
 * Nobody declares anybody lost without first proving their own line works (`send` resolves true only
 * when the relay confirms it), or a player whose own wifi dropped would "win" the table by themselves.
 *
 * No React and no Supabase here: `scripts/check-parlor.ts` runs whole matches over a bad fake relay.
 */
import { heirsOf, isPresent, presentHumans, say, seatOf } from './parlorTable';
import type { HouseStep, ParlorGame, ParlorTable, Who } from './parlorTable';

export type Wire =
  | { k: 'snap'; h: string; e: number; n: number; d: string }
  | { k: 'beat'; h: string; e: number; n: number }
  | { k: 'here'; p: string }
  | { k: 'who'; p: string }
  | { k: 'join'; p: string; name: string; rank: number }
  | { k: 'full'; p: string }
  | { k: 'act'; p: string; m: number; a: unknown }
  | { k: 'bye'; p: string };

export interface RelayEvents {
  /** The line to the relay is up or down. */
  status(up: boolean): void;
  message(m: Wire): void;
  /** The relay says this player's line closed. A hint only: they may be reloading. */
  dropped(playerId: string): void;
}

export interface Relay {
  /** True only once the relay confirms it has the message. */
  send(m: Wire): Promise<boolean>;
  close(): void;
}

export type RelayFactory = (on: RelayEvents) => Relay;

export interface Clock {
  now(): number;
  set(fn: () => void, ms: number): unknown;
  clear(id: unknown): void;
}

const realClock: Clock = {
  now: () => Date.now(),
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

export const TICK_MS = 1000;
export const BEAT_MS = 3000;
/** A guest silent this long has their chair played by the house. */
export const GUEST_LOST_MS = 14000;
/** A host silent this long is replaced (each further heir waits HEIR_STEP_MS more). */
export const HOST_LOST_MS = 15000;
/** After the relay reports a closed line, how long to wait for a sign of life. */
export const DROPPED_MS = 4500;
export const HEIR_STEP_MS = 5000;
export const RETRY_MS = 2000;
/** With no answer in a room we hold a saved table for, how long until we open it again ourselves. */
export const RESUME_MS = 7000;
/** With no answer and no saved table, when to say so (it keeps trying). */
export const SILENT_MS = 12000;
/** A longer gap between two ticks means this device slept: judge nobody by the time that passed. */
const SLEPT_MS = 10000;

export type SessionStatus = 'solo' | 'joining' | 'silent' | 'full' | 'live' | 'offline';

export interface SavedTable {
  sealed: string;
  epoch: number;
  hostId: string;
}

export interface SessionOptions<T extends ParlorTable, A> {
  game: ParlorGame<T, A>;
  me: Who;
  /** The table to start with: a solo game, or a room we are opening. */
  table?: T;
  room?: string;
  openRelay?: RelayFactory;
  resume?: SavedTable | null;
  onSave?: (saved: SavedTable) => void;
  clock?: Clock;
}

function scramble(bytes: Uint8Array, key: string): Uint8Array {
  for (let i = 0; i < bytes.length; i++) bytes[i] ^= (key.charCodeAt(i % key.length) + i * 7) & 255;
  return bytes;
}

/** Scrambles the table on the wire so nobody reads the others' cards by accident. It is not security. */
export function seal(value: unknown, key: string): string {
  const bytes = scramble(new TextEncoder().encode(JSON.stringify(value)), key);
  let out = '';
  for (let i = 0; i < bytes.length; i += 4096) out += String.fromCharCode(...bytes.subarray(i, i + 4096));
  return btoa(out);
}

export function unseal<V>(sealed: string, key: string): V | null {
  try {
    const raw = atob(sealed);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(scramble(bytes, key))) as V;
  } catch {
    return null;
  }
}

export class ParlorSession<T extends ParlorTable, A extends { type: string }> {
  table: T | null = null;
  status: SessionStatus;
  /** A move sent to the host and not yet answered: the buttons wait for it. */
  pending = false;

  /** Goes up whenever anything a screen shows has changed. */
  version = 0;

  readonly me: Who;
  readonly room: string;
  readonly online: boolean;

  private game: ParlorGame<T, A>;
  private clock: Clock;
  private relay: Relay | null = null;
  private listeners = new Set<() => void>();
  private onSave?: (s: SavedTable) => void;
  private resume: SavedTable | null;

  private sealed: { of: T | null; text: string } = { of: null, text: '' };
  private epoch = 0;
  private hostId = '';
  private count = 0;
  private up = false;
  private closed = false;

  private stepKey = '';
  private stepTimer: unknown = null;
  private stepRun: ((t: T) => void) | null = null;
  private stepDue = 0;
  private tickTimer: unknown = null;
  private lastTick = 0;
  private lastBeat = 0;
  private lastAsk = 0;
  private lastJoin = 0;
  private startedAt = 0;

  // Host: when each guest was last heard, and who the relay says dropped.
  private heard = new Map<string, number>();
  private droppedAt = new Map<string, number>();
  // Guest: the same about the host.
  private hostHeard = 0;
  private hostDroppedAt = 0;
  private asksUnanswered = 0;
  private claiming = false;
  private sent: { m: number; a: A; at: number; tries: number } | null = null;

  constructor(o: SessionOptions<T, A>) {
    this.game = o.game;
    this.me = o.me;
    this.room = o.room ?? '';
    this.online = Boolean(o.openRelay);
    this.clock = o.clock ?? realClock;
    this.onSave = o.onSave;
    this.resume = o.resume ?? null;
    this.status = this.online ? 'joining' : 'solo';
    this.startedAt = this.lastTick = this.hostHeard = this.clock.now();
    if (o.table) {
      this.table = o.table;
      this.hostId = o.me.playerId;
      this.epoch = 1;
    }
    if (o.openRelay) {
      this.relay = o.openRelay({
        status: (up) => this.onStatus(up),
        message: (m) => this.onMessage(m),
        dropped: (p) => this.onDropped(p),
      });
      this.tickTimer = this.clock.set(this.tick, TICK_MS);
    } else {
      this.up = true;
    }
    this.pump();
  }

  get isHost(): boolean {
    return this.hostId === this.me.playerId;
  }

  get mySeat(): number {
    return this.table ? seatOf(this.table, this.me.playerId) : -1;
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  /** Try a move. The host's own is judged at once; a guest's when the host answers. */
  act(a: A) {
    if (this.closed || !this.table || this.mySeat < 0) return;
    if (this.isHost) {
      if (this.up) this.play(this.mySeat, a);
      return;
    }
    if (this.sent) return;
    this.sent = { m: this.table.seats[this.mySeat].moves, a, at: this.clock.now(), tries: 1 };
    this.pending = true;
    this.sendAct();
    this.tell();
  }

  /** Leave on purpose. A host hands the table to the next player, whole, so nobody waits for a timeout. */
  leave() {
    if (this.closed) return;
    this.closed = true;
    this.stopStep();
    this.clock.clear(this.tickTimer);
    const relay = this.relay;
    if (!relay) return;
    let last: Promise<boolean> = Promise.resolve(true);
    if (this.up && this.table) {
      if (this.isHost) {
        const heir = heirsOf(this.table)[0];
        if (heir) {
          this.change((t) => {
            this.game.leave(t, this.me.playerId, true);
            t.hostId = heir;
            say(t, `${t.seats[seatOf(t, heir)].name} keeps the table now.`);
          });
          this.hostId = heir;
          this.epoch += 1;
          last = this.sendSnap();
        }
      } else {
        last = relay.send({ k: 'bye', p: this.me.playerId });
      }
    }
    // Give the last word a moment to go out before the line closes.
    const shut = () => relay.close();
    let done = false;
    const once = () => {
      if (!done) shut();
      done = true;
    };
    last.then(once, once);
    this.clock.set(once, 1500);
  }

  // ---------------------------------------------------------------- the table

  private tell() {
    this.version += 1;
    for (const fn of [...this.listeners]) fn();
  }

  private change(edit: (t: T) => void) {
    const t = JSON.parse(JSON.stringify(this.table)) as T;
    edit(t);
    this.table = t;
    this.count += 1;
  }

  /** The host changed the table: show it, send it, and see what the house does next. */
  private commit(edit: (t: T) => void) {
    this.change(edit);
    if (this.online) {
      this.save();
      void this.sendSnap();
    }
    this.pump();
    this.tell();
  }

  private play(seat: number, a: A): boolean {
    const t = JSON.parse(JSON.stringify(this.table)) as T;
    if (!this.game.act(t, seat, a)) return false;
    this.commit((x) => {
      Object.assign(x, t);
      if (x.seats[seat].kind === 'HUMAN') x.seats[seat].moves += 1;
    });
    return true;
  }

  private stopStep() {
    this.clock.clear(this.stepTimer);
    this.stepTimer = null;
    this.stepRun = null;
    this.stepKey = '';
  }

  /** Bots, stand-ins, the Dealer and the deal: one pending step at a time, run by the host alone. */
  private pump() {
    const step: HouseStep<T> | null =
      this.table && this.isHost && this.up && !this.closed ? this.game.next(this.table) : null;
    if (!step) return this.stopStep();
    if (step.key === this.stepKey) return;
    this.stopStep();
    this.stepKey = step.key;
    this.stepDue = this.clock.now() + step.ms;
    this.stepRun = step.run;
    this.stepTimer = this.clock.set(this.runStep, step.ms);
  }

  private runStep = () => {
    const run = this.stepRun;
    this.stopStep();
    if (run && !this.closed && this.isHost && this.up) this.commit(run);
  };

  /** Browsers starve the timers of a hidden tab, but not its messages: let those keep the house moving. */
  private runLateStep() {
    if (this.stepRun && this.clock.now() > this.stepDue + 500) this.runStep();
  }

  private sealTable(): string {
    if (this.sealed.of !== this.table) this.sealed = { of: this.table, text: seal(this.game.pack(this.table as T), this.room) };
    return this.sealed.text;
  }

  private save() {
    if (!this.onSave || !this.table) return;
    this.onSave({ sealed: this.sealTable(), epoch: this.epoch, hostId: this.hostId });
  }

  // ---------------------------------------------------------------- the relay

  private send(m: Wire): Promise<boolean> {
    if (!this.relay || !this.up) return Promise.resolve(false);
    return this.relay.send(m).catch(() => false);
  }

  private sendSnap(): Promise<boolean> {
    if (!this.table) return Promise.resolve(false);
    return this.send({ k: 'snap', h: this.hostId, e: this.epoch, n: this.count, d: this.sealTable() });
  }

  private sendJoin() {
    this.lastJoin = this.clock.now();
    void this.send({ k: 'join', p: this.me.playerId, name: this.me.name, rank: this.me.rank });
  }

  private sendAct() {
    if (this.sent) void this.send({ k: 'act', p: this.me.playerId, m: this.sent.m, a: this.sent.a });
  }

  private ask() {
    this.lastAsk = this.clock.now();
    this.asksUnanswered += 1;
    void this.send({ k: 'who', p: this.me.playerId });
  }

  private onStatus(up: boolean) {
    if (this.closed || up === this.up) return;
    this.up = up;
    this.fresh();
    if (up) {
      if (this.isHost) {
        this.status = 'live';
        void this.sendSnap();
      } else {
        this.status = this.mySeat >= 0 ? 'live' : 'joining';
        this.sendJoin();
      }
    } else if (this.status === 'live') {
      this.status = 'offline';
    }
    this.pump();
    this.tell();
  }

  /** Forget how long everybody has been quiet: we were the ones not listening. */
  private fresh() {
    const now = this.clock.now();
    for (const p of this.heard.keys()) this.heard.set(p, now);
    this.droppedAt.clear();
    this.hostHeard = now;
    this.hostDroppedAt = 0;
    this.asksUnanswered = 0;
  }

  private onDropped(p: string) {
    if (this.closed || p === this.me.playerId) return;
    const now = this.clock.now();
    if (this.isHost) {
      this.droppedAt.set(p, now);
      this.beat();
    } else if (p === this.hostId) {
      this.hostDroppedAt = now;
      this.ask();
    }
  }

  private beat() {
    this.lastBeat = this.clock.now();
    void this.send({ k: 'beat', h: this.hostId, e: this.epoch, n: this.count });
  }

  private onMessage(m: Wire) {
    if (this.closed || !m || typeof m !== 'object') return;
    this.runLateStep();
    if (m.k === 'snap' || m.k === 'beat') return this.fromHost(m);
    if (m.k === 'full') {
      if (m.p === this.me.playerId && !this.isHost && this.mySeat < 0) {
        this.status = 'full';
        this.tell();
      }
      return;
    }
    if (this.isHost && this.table && m.p && m.p !== this.me.playerId) this.fromGuest(m);
  }

  private fromHost(m: Extract<Wire, { k: 'snap' | 'beat' }>) {
    if (m.h === this.me.playerId && m.k === 'beat') return;
    const mine = { e: this.epoch, h: this.hostId };
    const newer = m.e > mine.e || (m.e === mine.e && mine.h !== '' && m.h < mine.h);
    const same = m.e === mine.e && m.h === mine.h;

    if (this.isHost && !newer) {
      // Somebody still thinks they run this table: show them the true one.
      if (!same) void this.sendSnap();
      return;
    }
    if (!newer && !same) return;
    if (same) {
      this.hostHeard = this.clock.now();
      this.hostDroppedAt = 0;
      this.asksUnanswered = 0;
    }
    if (m.k === 'beat') {
      if (newer || m.n > this.count || !this.table) this.ask();
      if (this.mySeat >= 0) void this.send({ k: 'here', p: this.me.playerId });
      return;
    }
    if (same && this.table && m.n <= this.count) {
      // The very table we already have: the host turned our move down.
      if (m.n === this.count && this.sent) {
        this.settleSent();
        this.tell();
      }
      return;
    }
    const table = unseal<T>(m.d, this.room);
    if (!table || !Array.isArray(table.seats)) return;

    this.hostHeard = this.clock.now();
    this.hostDroppedAt = 0;
    this.asksUnanswered = 0;
    this.table = table;
    this.sealed = { of: table, text: m.d };
    this.epoch = m.e;
    this.hostId = m.h;
    this.count = m.n;
    this.resume = null;
    const me = table.seats[this.mySeat];
    if (this.sent && (!me || me.moves !== this.sent.m)) this.settleSent();
    if (this.isHost) {
      // The last host handed the table over to us.
      this.takeHost();
      return;
    }
    this.stopStep();
    if (me && !me.away) {
      this.status = 'live';
    } else {
      if (this.status !== 'full') this.status = 'joining';
      if (this.clock.now() - this.lastJoin > 400) this.sendJoin();
    }
    this.save();
    this.tell();
  }

  private fromGuest(m: Extract<Wire, { p: string }>) {
    const t = this.table as T;
    const p = m.p;
    this.heard.set(p, this.clock.now());
    this.droppedAt.delete(p);
    const seat = seatOf(t, p);

    if (m.k === 'who') {
      void this.sendSnap();
    } else if (m.k === 'bye') {
      this.heard.delete(p);
      if (seat >= 0) this.commit((x) => this.game.leave(x, p, true));
    } else if (m.k === 'join') {
      const who: Who = { playerId: p, name: String(m.name ?? ''), rank: Math.max(0, Math.floor(Number(m.rank)) || 0) };
      const x = JSON.parse(JSON.stringify(t)) as T;
      if (!this.game.join(x, who)) void this.send({ k: 'full', p });
      else this.commit((y) => Object.assign(y, x));
    } else if (m.k === 'act') {
      const s = t.seats[seat];
      const a = m.a as A;
      const ok = Boolean(s && !s.away && s.moves === m.m && a && typeof a === 'object' && this.play(seat, a));
      // Refused, late or repeated: the table as it is tells them so.
      if (!ok) void this.sendSnap();
    }
  }

  private settleSent() {
    this.sent = null;
    this.pending = false;
  }

  /** We run the table from here on. Everybody gets a fair chance to be heard before being called absent. */
  private takeHost() {
    const now = this.clock.now();
    this.heard.clear();
    for (const s of presentHumans(this.table as T)) if (s.playerId !== this.me.playerId) this.heard.set(s.playerId as string, now);
    this.droppedAt.clear();
    this.settleSent();
    this.status = 'live';
    this.save();
    void this.sendSnap();
    this.pump();
    this.tell();
  }

  /** The host is lost. Take their place, but only if the relay proves our own line is good. */
  private async claim(saved?: SavedTable) {
    if (this.claiming) return;
    this.claiming = true;
    const epoch = this.epoch;
    const proof = await this.send({ k: 'who', p: this.me.playerId });
    // The real answer to that question, if there is a host, gets a moment to arrive.
    await new Promise<void>((done) => this.clock.set(done, 1200));
    this.claiming = false;
    if (!proof || this.closed || !this.up || this.isHost || this.epoch !== epoch) return;
    if (saved) {
      if (this.table) return;
      const table = unseal<T>(saved.sealed, this.room);
      this.resume = null;
      if (!table || seatOf(table, this.me.playerId) < 0) return;
      this.table = table;
      this.epoch = saved.epoch;
    } else if (this.asksUnanswered === 0) {
      return;
    }
    const lost = this.hostId;
    if (!saved && !this.game.join(JSON.parse(JSON.stringify(this.table)) as T, this.me)) return;
    this.change((t) => {
      if (saved) for (const s of t.seats) if (isPresent(s) && s.playerId !== this.me.playerId) this.game.leave(t, s.playerId as string, false);
      if (!saved) this.game.leave(t, lost, false);
      this.game.join(t, this.me);
      t.hostId = this.me.playerId;
      say(t, `${t.seats[seatOf(t, this.me.playerId)].name} keeps the table now.`);
    });
    this.hostId = this.me.playerId;
    this.epoch += 1;
    this.takeHost();
  }

  // ---------------------------------------------------------------- the watch

  private tick = () => {
    if (this.closed) return;
    this.tickTimer = this.clock.set(this.tick, TICK_MS);
    const now = this.clock.now();
    const slept = now - this.lastTick > SLEPT_MS;
    this.lastTick = now;
    if (slept) this.fresh();
    if (!this.up) return;
    if (this.isHost) this.watchGuests(now);
    else this.watchHost(now);
  };

  private watchGuests(now: number) {
    if (now - this.lastBeat >= BEAT_MS) this.beat();
    const lost = presentHumans(this.table as T)
      .map((s) => s.playerId as string)
      .filter((p) => {
        if (p === this.me.playerId) return false;
        if (!this.heard.has(p)) this.heard.set(p, now);
        const dropped = this.droppedAt.get(p);
        return now - (this.heard.get(p) as number) > GUEST_LOST_MS || (dropped !== undefined && now - dropped > DROPPED_MS);
      });
    if (!lost.length || this.claiming) return;
    this.claiming = true;
    void this.send({ k: 'beat', h: this.hostId, e: this.epoch, n: this.count }).then((proof) => {
      this.claiming = false;
      if (this.closed || !this.isHost) return;
      if (!proof) return this.fresh();
      const still = lost.filter((p) => {
        const dropped = this.droppedAt.get(p);
        return this.clock.now() - (this.heard.get(p) ?? 0) > GUEST_LOST_MS || dropped !== undefined;
      });
      if (!still.length) return;
      for (const p of still) this.droppedAt.delete(p);
      this.commit((t) => still.forEach((p) => this.game.leave(t, p, false)));
    });
  }

  private watchHost(now: number) {
    if (this.sent && now - this.sent.at >= RETRY_MS) {
      if (this.sent.tries >= 4) {
        this.settleSent();
        this.tell();
      } else {
        this.sent.tries += 1;
        this.sent.at = now;
        this.sendAct();
      }
    }
    if (this.status === 'full') return;
    if (!this.table) {
      if (now - this.lastJoin >= RETRY_MS) this.sendJoin();
      const quiet = now - this.startedAt;
      if (this.resume && quiet >= RESUME_MS) void this.claim(this.resume);
      else if (!this.resume && quiet >= SILENT_MS && this.status === 'joining') {
        this.status = 'silent';
        this.tell();
      }
      return;
    }
    const me = this.table.seats[this.mySeat];
    if ((!me || me.away) && now - this.lastJoin >= RETRY_MS) this.sendJoin();
    const quiet = now - this.hostHeard;
    if ((quiet >= BEAT_MS * 2 || this.hostDroppedAt) && now - this.lastAsk >= RETRY_MS) this.ask();
    // Somebody marked away, or not yet seated, may still be the only one left: they come after every heir.
    const heirs = heirsOf(this.table);
    const at = heirs.indexOf(this.me.playerId);
    const turn = at >= 0 ? at : heirs.length;
    const late = turn * HEIR_STEP_MS;
    const gone = this.hostDroppedAt > 0 && now - this.hostDroppedAt > DROPPED_MS + late;
    if ((gone || quiet > HOST_LOST_MS + late) && this.asksUnanswered >= 2) void this.claim();
  }
}
