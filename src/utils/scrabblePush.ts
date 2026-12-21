import { supabase } from '../lib/supabaseClient';

const VAPID_PUBLIC_KEY =
  (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) ||
  'BGqtPR4vkmcqLD4S6Y7E1fWoO5wGtse6v3Bd9SRp_XCINetdpsTY5twBo_vcMn5ggo8UrIKRFqMkYYjXBFLc5UQ';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function subscribeToScrabblePush(
  roomId: string,
  seat: 0 | 1
): Promise<{ ok: boolean; reason?: string }> {
  if (!supabase) return { ok: false, reason: 'Supabase not configured' };
  if (!('serviceWorker' in navigator)) return { ok: false, reason: 'No ServiceWorker support' };
  if (!('PushManager' in window)) return { ok: false, reason: 'Push not supported (add to Home Screen on iOS)' };

  try {
    const reg =
      (await navigator.serviceWorker.getRegistration('/sw.js')) ||
      (await navigator.serviceWorker.register('/sw.js'));
    await navigator.serviceWorker.ready;

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }

    const json = sub.toJSON();
    const { error } = await supabase.from('scrabble_push_subs').upsert(
      {
        room_id: roomId,
        seat,
        endpoint: sub.endpoint,
        subscription: json,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'room_id,seat,endpoint' }
    );
    if (error) return { ok: false, reason: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err) };
  }
}

export async function unsubscribeFromScrabblePush(roomId: string, seat: 0 | 1): Promise<void> {
  if (!supabase || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) return;
    await supabase
      .from('scrabble_push_subs')
      .delete()
      .eq('room_id', roomId)
      .eq('seat', seat)
      .eq('endpoint', sub.endpoint);
  } catch {
    // ignore cleanup errors
  }
}

export async function triggerScrabblePush(
  roomId: string,
  targetSeat: 0 | 1,
  title: string,
  body: string
): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.functions.invoke('send-scrabble-push', {
      body: { roomId, targetSeat, title, body, url: `/?tiles=${roomId}` },
    });
  } catch {
    // non-fatal if push relay fails
  }
}
