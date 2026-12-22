import { isSupabaseConfigured, supabase } from '../../lib/supabaseClient';

export const TOB_IDB_NAME = 'caverns_of_tob_idb';
export const TOB_IDB_VERSION = 1;
export const TOB_IDB_STORE = 'saves';
export const TOB_META_KEY = 'caverns_of_tob_meta_v2';
export const TOB_CLOUD_HANDLE_KEY = 'caverns_of_tob_cloud_handle';

export interface TobCloudSyncResult {
  ok: boolean;
  message: string;
  savedAt?: number;
  payload?: any;
}

/**
 * One-time Supabase SQL setup for Cloud Sync:
 *
 * create table if not exists public.tob_saves (
 *   handle text primary key,
 *   meta jsonb not null default '{}'::jsonb,
 *   payload jsonb not null,
 *   updated_at timestamptz not null default now()
 * );
 * alter table public.tob_saves enable row level security;
 * create policy "tob_saves_anon_all" on public.tob_saves
 *   for all using (true) with check (true);
 * -- Without these grants PostgREST answers "permission denied for table tob_saves".
 * grant select, insert, update on public.tob_saves to anon, authenticated;
 */

function openTobDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(TOB_IDB_NAME, TOB_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(TOB_IDB_STORE)) {
          db.createObjectStore(TOB_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbWriteSave(slot: string, payload: unknown): Promise<boolean> {
  const db = await openTobDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TOB_IDB_STORE, 'readwrite');
      tx.objectStore(TOB_IDB_STORE).put(payload, slot);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbReadSave<T = any>(slot: string): Promise<T | null> {
  const db = await openTobDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TOB_IDB_STORE, 'readonly');
      const req = tx.objectStore(TOB_IDB_STORE).get(slot);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbDeleteSave(slot: string): Promise<void> {
  const db = await openTobDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(TOB_IDB_STORE, 'readwrite');
      tx.objectStore(TOB_IDB_STORE).delete(slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function normalizeCloudHandle(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
}

export function getStoredCloudHandle(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(TOB_CLOUD_HANDLE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredCloudHandle(handle: string): void {
  if (typeof window === 'undefined') return;
  try {
    const clean = normalizeCloudHandle(handle);
    if (clean) window.localStorage.setItem(TOB_CLOUD_HANDLE_KEY, clean);
    else window.localStorage.removeItem(TOB_CLOUD_HANDLE_KEY);
  } catch {}
}

export function isCloudSyncAvailable(): boolean {
  return Boolean(isSupabaseConfigured && supabase);
}

export async function pushTobSaveToSupabase(
  rawHandle: string,
  meta: Record<string, any>,
  payload: Record<string, any>
): Promise<TobCloudSyncResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase not configured in this build.' };
  }
  const handle = normalizeCloudHandle(rawHandle);
  if (handle.length < 2) {
    return { ok: false, message: 'Enter a sync handle (2+ letters/numbers).' };
  }
  try {
    const nowIso = new Date().toISOString();
    const { error } = await supabase
      .from('tob_saves')
      .upsert(
        {
          handle,
          meta,
          payload,
          updated_at: nowIso,
        },
        { onConflict: 'handle' }
      );
    if (error) {
      return { ok: false, message: `Cloud push failed: ${error.message}` };
    }
    setStoredCloudHandle(handle);
    return { ok: true, message: `Synced "${handle}" to cloud.`, savedAt: Date.now() };
  } catch (err: any) {
    return { ok: false, message: `Cloud push error: ${err?.message || 'network failure'}` };
  }
}

export async function pullTobSaveFromSupabase(rawHandle: string): Promise<TobCloudSyncResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, message: 'Supabase not configured in this build.' };
  }
  const handle = normalizeCloudHandle(rawHandle);
  if (handle.length < 2) {
    return { ok: false, message: 'Enter a sync handle (2+ letters/numbers).' };
  }
  try {
    const { data, error } = await supabase
      .from('tob_saves')
      .select('payload, meta, updated_at')
      .eq('handle', handle)
      .maybeSingle();
    if (error) {
      return { ok: false, message: `Cloud pull failed: ${error.message}` };
    }
    if (!data || !data.payload) {
      return { ok: false, message: `No cloud save found for "${handle}".` };
    }
    setStoredCloudHandle(handle);
    return {
      ok: true,
      message: `Pulled "${handle}" from cloud.`,
      savedAt: data.updated_at ? Date.parse(data.updated_at) : Date.now(),
      payload: data.payload,
    };
  } catch (err: any) {
    return { ok: false, message: `Cloud pull error: ${err?.message || 'network failure'}` };
  }
}

export function pushTobSaveKeepalive(
  rawHandle: string,
  meta: Record<string, any>,
  payload: Record<string, any>
): void {
  if (!isSupabaseConfigured || !supabase) return;
  const handle = normalizeCloudHandle(rawHandle);
  if (handle.length < 2) return;

  const body = JSON.stringify({
    handle,
    meta,
    payload,
    updated_at: new Date().toISOString(),
  });

  const sbAny = supabase as any;
  const baseUrl: string = sbAny.supabaseUrl || (import.meta as any).env?.VITE_SUPABASE_URL || '';
  const apiKey: string = sbAny.supabaseKey || (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

  // Browser keepalive cap is 64KB; use keepalive when under limit, else normal upsert
  if (baseUrl && apiKey && body.length < 60_000 && typeof fetch === 'function') {
    try {
      void fetch(`${baseUrl}/rest/v1/tob_saves?on_conflict=handle`, {
        method: 'POST',
        keepalive: true,
        headers: {
          apikey: apiKey,
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body,
      });
      return;
    } catch {}
  }

  void pushTobSaveToSupabase(handle, meta, payload);
}
