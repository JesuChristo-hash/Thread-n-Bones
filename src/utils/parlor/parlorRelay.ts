/**
 * The Supabase line under a parlor session: one broadcast channel per room, with acknowledged sends.
 *
 * The library rejoins by itself after most hiccups. This adds what it leaves out: a line that looks open
 * but confirms nothing is treated as down, and a channel that stays down is thrown away and opened again.
 */
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { Relay, RelayEvents, Wire } from './parlorSession';

const SEND_TIMEOUT_MS = 6000;
const REOPEN_MS = [1500, 3000, 6000, 10000];
/** This many sends in a row without a receipt, and the line is dead whatever it says. */
const DEAF_AFTER = 2;

export function openRelay(client: SupabaseClient, topic: string, playerId: string, on: RelayEvents): Relay {
  let channel: RealtimeChannel | null = null;
  let up = false;
  let closed = false;
  let failures = 0;
  let unconfirmed = 0;
  let reopen: ReturnType<typeof setTimeout> | undefined;

  const setUp = (next: boolean) => {
    if (next === up) return;
    up = next;
    on.status(next);
  };

  const later = () => {
    if (closed || reopen !== undefined) return;
    const wait = REOPEN_MS[Math.min(failures, REOPEN_MS.length - 1)];
    failures += 1;
    reopen = setTimeout(() => {
      reopen = undefined;
      if (!up) open();
    }, wait);
  };

  const drop = () => {
    const old = channel;
    channel = null;
    if (old) void client.removeChannel(old).catch(() => undefined);
  };

  function open() {
    drop();
    if (closed) return;
    const ch = client.channel(topic, { config: { broadcast: { self: false, ack: true }, presence: { key: playerId } } });
    channel = ch;
    ch.on('broadcast', { event: 'p' }, ({ payload }) => {
      if (ch === channel) on.message(payload as Wire);
    });
    ch.on('presence', { event: 'leave' }, ({ key }) => {
      if (ch === channel) on.dropped(String(key));
    });
    ch.subscribe((status) => {
      if (closed || ch !== channel) return;
      if (status === 'SUBSCRIBED') {
        failures = 0;
        unconfirmed = 0;
        clearTimeout(reopen);
        reopen = undefined;
        void ch.track({ at: Date.now() });
        setUp(true);
      } else {
        setUp(false);
        later();
      }
    });
  }

  const goneOffline = () => {
    if (!closed) {
      setUp(false);
      later();
    }
  };
  const backOnline = () => {
    if (closed || up) return;
    clearTimeout(reopen);
    reopen = undefined;
    failures = 0;
    open();
  };
  window.addEventListener('offline', goneOffline);
  window.addEventListener('online', backOnline);
  open();

  return {
    async send(m) {
      const ch = channel;
      if (!ch || !up) return false;
      const answer = await ch.send({ type: 'broadcast', event: 'p', payload: m }, { timeout: SEND_TIMEOUT_MS });
      if (ch !== channel) return false;
      if (answer === 'ok') {
        unconfirmed = 0;
        return true;
      }
      unconfirmed += 1;
      if (unconfirmed >= DEAF_AFTER && up) {
        setUp(false);
        later();
      }
      return false;
    },
    close() {
      closed = true;
      up = false;
      clearTimeout(reopen);
      window.removeEventListener('offline', goneOffline);
      window.removeEventListener('online', backOnline);
      drop();
    },
  };
}
