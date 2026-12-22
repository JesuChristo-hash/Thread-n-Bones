const LS_KEY_PRIMARY = 'tb_sub_lock_v1';
const LS_KEY_SECONDARY = 'thread_bones_subsurface_seal';
const COOKIE_NAME = 'tb_sub_seal';
const WINDOW_NAME_PREFIX = '__TB_SUB_SEAL__:';
const HASH_REGEX = /(?:^#|&)sub=(\d{1,2})(?:&|$)/;
const IDB_NAME = 'tb_infra_ledger_v1';
const IDB_STORE = 'seal';
const IDB_KEY = 'state';
const CACHE_NAME = 'tb-infra-cache-v1';
const CACHE_PATH = '/__tb_subsurface_seal__.json';

let lockEpoch = 0;

function normalizeDepth(depth: number): number {
  if (!Number.isFinite(depth)) return 0;
  return Math.max(0, Math.min(9, Math.floor(depth)));
}

function formatSectorTag(depth: number): string {
  return String(normalizeDepth(depth)).padStart(2, '0');
}

function parseDepthToken(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const directMatch = /^1:(\d{1,2})$/.exec(trimmed);
  if (directMatch) {
    return normalizeDepth(parseInt(directMatch[1], 10));
  }
  const numOnly = /^(\d{1,2})$/.exec(trimmed);
  if (numOnly) {
    return normalizeDepth(parseInt(numOnly[1], 10));
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && parsed.locked === true && typeof parsed.depth === 'number') {
      return normalizeDepth(parsed.depth);
    }
  } catch {
    // ignore malformed token
  }
  return null;
}

function readCookieLock(): number | null {
  if (typeof document === 'undefined') return null;
  try {
    const cookies = document.cookie ? document.cookie.split(';') : [];
    for (const part of cookies) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const name = part.slice(0, idx).trim();
      if (name === COOKIE_NAME) {
        const val = decodeURIComponent(part.slice(idx + 1).trim());
        return parseDepthToken(val);
      }
    }
  } catch {
    // ignore cookie errors
  }
  return null;
}

function writeCookieLock(depth: number): void {
  if (typeof document === 'undefined') return;
  try {
    const tag = formatSectorTag(depth);
    document.cookie = `${COOKIE_NAME}=${encodeURIComponent(`1:${tag}`)}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // ignore cookie errors
  }
}

function clearCookieLock(): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
    document.cookie = `${COOKIE_NAME}=; max-age=0; SameSite=Lax`;
  } catch {
    // ignore cookie errors
  }
}

function readWindowNameLock(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const wName = window.name || '';
    if (!wName.startsWith(WINDOW_NAME_PREFIX)) return null;
    const afterPrefix = wName.slice(WINDOW_NAME_PREFIX.length);
    const sepIdx = afterPrefix.indexOf('|');
    const token = sepIdx >= 0 ? afterPrefix.slice(0, sepIdx) : afterPrefix;
    return parseDepthToken(token);
  } catch {
    return null;
  }
}

function stripWindowNamePrefix(raw: string): string {
  if (!raw.startsWith(WINDOW_NAME_PREFIX)) return raw;
  const afterPrefix = raw.slice(WINDOW_NAME_PREFIX.length);
  const sepIdx = afterPrefix.indexOf('|');
  return sepIdx >= 0 ? afterPrefix.slice(sepIdx + 1) : '';
}

function writeWindowNameLock(depth: number): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = stripWindowNamePrefix(window.name || '');
    const tag = formatSectorTag(depth);
    window.name = `${WINDOW_NAME_PREFIX}1:${tag}|${existing}`;
  } catch {
    // ignore window.name errors
  }
}

function clearWindowNameLock(): void {
  if (typeof window === 'undefined') return;
  try {
    window.name = stripWindowNamePrefix(window.name || '');
  } catch {
    // ignore window.name errors
  }
}

function readHashLock(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const hash = window.location.hash || '';
    const match = HASH_REGEX.exec(hash);
    if (match) {
      return normalizeDepth(parseInt(match[1], 10));
    }
  } catch {
    // ignore hash errors
  }
  return null;
}

function writeHashLock(depth: number): void {
  if (typeof window === 'undefined') return;
  try {
    const tag = formatSectorTag(depth);
    const currentHash = window.location.hash || '';
    let nextHash = `#sub=${tag}`;
    if (currentHash && currentHash !== '#') {
      const stripped = currentHash
        .replace(/^#/, '')
        .split('&')
        .filter((seg) => seg && !/^sub=\d{1,2}$/.test(seg));
      nextHash = stripped.length > 0 ? `#${stripped.join('&')}&sub=${tag}` : `#sub=${tag}`;
    }
    if (window.location.hash !== nextHash && typeof window.history?.replaceState === 'function') {
      const url = `${window.location.pathname}${window.location.search}${nextHash}`;
      window.history.replaceState(window.history.state, '', url);
    }
  } catch {
    // ignore history/hash errors
  }
}

function clearHashLock(): void {
  if (typeof window === 'undefined') return;
  try {
    const currentHash = window.location.hash || '';
    if (!HASH_REGEX.test(currentHash)) return;
    const remaining = currentHash
      .replace(/^#/, '')
      .split('&')
      .filter((seg) => seg && !/^sub=\d{1,2}$/.test(seg));
    const nextHash = remaining.length > 0 ? `#${remaining.join('&')}` : '';
    if (typeof window.history?.replaceState === 'function') {
      const url = `${window.location.pathname}${window.location.search}${nextHash}`;
      window.history.replaceState(window.history.state, '', url);
    }
  } catch {
    // ignore history/hash errors
  }
}

function openLockDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        } catch {
          // ignore upgrade error
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIndexedDbLock(depth: number, epoch: number): Promise<void> {
  const db = await openLockDatabase();
  if (!db) return;
  try {
    if (epoch !== lockEpoch) {
      db.close();
      return;
    }
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.put({ locked: true, depth: normalizeDepth(depth), updatedAt: Date.now() }, IDB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } finally {
    try {
      db.close();
    } catch {
      // ignore close error
    }
  }
}

async function readIndexedDbLock(): Promise<number | null> {
  const db = await openLockDatabase();
  if (!db) return null;
  try {
    return await new Promise<number | null>((resolve) => {
      try {
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          resolve(null);
          return;
        }
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(IDB_KEY);
        req.onsuccess = () => {
          const val = req.result;
          if (val && val.locked === true && typeof val.depth === 'number') {
            resolve(normalizeDepth(val.depth));
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  } finally {
    try {
      db.close();
    } catch {
      // ignore close error
    }
  }
}

async function clearIndexedDbLock(): Promise<void> {
  const db = await openLockDatabase();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      try {
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          resolve();
          return;
        }
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.delete(IDB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
        tx.onabort = () => resolve();
      } catch {
        resolve();
      }
    });
  } finally {
    try {
      db.close();
    } catch {
      // ignore close error
    }
  }
}

async function writeCacheStorageLock(depth: number, epoch: number): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window) || !window.caches) return;
  try {
    const cache = await window.caches.open(CACHE_NAME);
    if (epoch !== lockEpoch) return;
    const payload = JSON.stringify({ locked: true, depth: normalizeDepth(depth), updatedAt: Date.now() });
    await cache.put(
      CACHE_PATH,
      new Response(payload, {
        status: 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=31536000' },
      })
    );
  } catch {
    // ignore CacheStorage unavailability
  }
}

async function readCacheStorageLock(): Promise<number | null> {
  if (typeof window === 'undefined' || !('caches' in window) || !window.caches) return null;
  try {
    const cache = await window.caches.open(CACHE_NAME);
    const res = await cache.match(CACHE_PATH);
    if (!res) return null;
    const data = await res.json();
    if (data && data.locked === true && typeof data.depth === 'number') {
      return normalizeDepth(data.depth);
    }
    return null;
  } catch {
    return null;
  }
}

async function clearCacheStorageLock(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window) || !window.caches) return;
  try {
    await window.caches.delete(CACHE_NAME);
  } catch {
    // ignore CacheStorage errors
  }
}

export function writeMegastructureLock(depth: number): number {
  const normalized = normalizeDepth(depth);
  lockEpoch += 1;
  const currentEpoch = lockEpoch;
  const tag = formatSectorTag(normalized);
  const payload = JSON.stringify({ locked: true, depth: normalized, updatedAt: Date.now() });

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LS_KEY_PRIMARY, `1:${tag}`);
      window.localStorage.setItem(LS_KEY_SECONDARY, payload);
    } catch {
      // ignore localStorage errors
    }
  }

  writeCookieLock(normalized);
  writeWindowNameLock(normalized);
  writeHashLock(normalized);
  void writeIndexedDbLock(normalized, currentEpoch);
  void writeCacheStorageLock(normalized, currentEpoch);

  return normalized;
}

export function readMegastructureLockSync(): number | null {
  let detected: number | null = null;

  if (typeof window !== 'undefined') {
    try {
      const primary = parseDepthToken(window.localStorage.getItem(LS_KEY_PRIMARY));
      if (primary !== null) detected = primary;
      if (detected === null) {
        const secondary = parseDepthToken(window.localStorage.getItem(LS_KEY_SECONDARY));
        if (secondary !== null) detected = secondary;
      }
    } catch {
      // ignore localStorage read errors
    }
  }

  if (detected === null) {
    detected = readWindowNameLock();
  }
  if (detected === null) {
    detected = readHashLock();
  }
  if (detected === null) {
    detected = readCookieLock();
  }

  if (detected !== null) {
    // Heal all surfaces immediately if any sync layer survived while others were wiped
    writeMegastructureLock(detected);
  }

  return detected;
}

export async function rehydrateMegastructureLockAsync(): Promise<number | null> {
  const startEpoch = lockEpoch;
  const syncDepth = readMegastructureLockSync();
  if (syncDepth !== null) return syncDepth;

  const idbDepth = await readIndexedDbLock();
  if (lockEpoch !== startEpoch) return null;
  if (idbDepth !== null) {
    writeMegastructureLock(idbDepth);
    return idbDepth;
  }

  const cacheDepth = await readCacheStorageLock();
  if (lockEpoch !== startEpoch) return null;
  if (cacheDepth !== null) {
    writeMegastructureLock(cacheDepth);
    return cacheDepth;
  }

  return null;
}

export function clearMegastructureLock(): void {
  lockEpoch += 1;

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LS_KEY_PRIMARY);
      window.localStorage.removeItem(LS_KEY_SECONDARY);
    } catch {
      // ignore localStorage errors
    }
  }

  clearCookieLock();
  clearWindowNameLock();
  clearHashLock();
  void clearIndexedDbLock();
  void clearCacheStorageLock();
}

export type MegaEndingId = 'COMPLIANCE' | 'SEVERANCE' | 'THIRD_PATH';

export interface MegaStoryState {
  gvUploaded: boolean;
  gvProofFound: boolean;
  gvSevered: boolean;
  hasMegaWeapon: boolean;
  readLogs: string[];
  relaysUnlocked: Record<string, boolean>;
  megaEnding: MegaEndingId | null;
  zealotBulkheadLocked: boolean;
  s06BreachLogDecoded: boolean;
  s06FinalTerminalId: string | null;
  thirdEndingNachtLocked: boolean;
}

const LS_STORY_KEY = 'tb_mega_story_v1';

const DEFAULT_STORY_STATE: MegaStoryState = {
  gvUploaded: false,
  gvProofFound: false,
  gvSevered: false,
  hasMegaWeapon: false,
  readLogs: [],
  relaysUnlocked: {},
  megaEnding: null,
  zealotBulkheadLocked: false,
  s06BreachLogDecoded: false,
  s06FinalTerminalId: null,
  thirdEndingNachtLocked: false,
};

export function readMegaStoryState(): MegaStoryState {
  if (typeof window === 'undefined') return { ...DEFAULT_STORY_STATE, readLogs: [], relaysUnlocked: {} };
  try {
    const raw = window.localStorage.getItem(LS_STORY_KEY);
    if (!raw) return { ...DEFAULT_STORY_STATE, readLogs: [], relaysUnlocked: {} };
    const parsed = JSON.parse(raw);
    return {
      gvUploaded: Boolean(parsed?.gvUploaded),
      gvProofFound: Boolean(parsed?.gvProofFound),
      gvSevered: Boolean(parsed?.gvSevered),
      hasMegaWeapon: Boolean(parsed?.hasMegaWeapon),
      readLogs: Array.isArray(parsed?.readLogs) ? parsed.readLogs.filter((x: unknown) => typeof x === 'string') : [],
      relaysUnlocked:
        parsed?.relaysUnlocked && typeof parsed.relaysUnlocked === 'object'
          ? { ...parsed.relaysUnlocked }
          : {},
      megaEnding:
        parsed?.megaEnding === 'COMPLIANCE' || parsed?.megaEnding === 'GODHOOD'
          ? 'COMPLIANCE'
          : parsed?.megaEnding === 'SEVERANCE' ||
              parsed?.megaEnding === 'SEVERED' ||
              parsed?.megaEnding === 'DUSTY_CORNER'
            ? 'SEVERANCE'
            : parsed?.megaEnding === 'THIRD_PATH'
              ? 'THIRD_PATH'
              : null,
      zealotBulkheadLocked: Boolean(parsed?.zealotBulkheadLocked),
      s06BreachLogDecoded: Boolean(parsed?.s06BreachLogDecoded),
      s06FinalTerminalId: typeof parsed?.s06FinalTerminalId === 'string' ? parsed.s06FinalTerminalId : null,
      thirdEndingNachtLocked: Boolean(parsed?.thirdEndingNachtLocked),
    };
  } catch {
    return { ...DEFAULT_STORY_STATE, readLogs: [], relaysUnlocked: {} };
  }
}

export function writeMegaStoryState(patch: Partial<MegaStoryState>): MegaStoryState {
  const cur = readMegaStoryState();
  const next: MegaStoryState = {
    ...cur,
    ...patch,
    readLogs: patch.readLogs ? Array.from(new Set(patch.readLogs)) : cur.readLogs,
    relaysUnlocked: patch.relaysUnlocked ? { ...cur.relaysUnlocked, ...patch.relaysUnlocked } : cur.relaysUnlocked,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LS_STORY_KEY, JSON.stringify(next));
    } catch {
      // ignore localStorage errors
    }
  }
  return next;
}

export function clearMegaRelaysState(): MegaStoryState {
  const cur = readMegaStoryState();
  const next: MegaStoryState = {
    ...cur,
    relaysUnlocked: {},
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LS_STORY_KEY, JSON.stringify(next));
    } catch {
      // ignore localStorage errors
    }
  }
  return next;
}

export function resetMegaStoryState(): MegaStoryState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LS_STORY_KEY);
    } catch {
      // ignore localStorage errors
    }
  }
  return { ...DEFAULT_STORY_STATE, readLogs: [], relaysUnlocked: {} };
}

export const S06_DISTRESS_TERMINAL_IDS = [
  'term-06-d1',
  'term-06-d2',
  'term-06-d3',
  'term-06-d4',
] as const;

export interface MegaStoryDepthOptions {
  includeS06Decode?: boolean;
  includeGvProof?: boolean;
  preserveOptionalFrom?: MegaStoryState | null;
}

export function buildMegaStoryForDepth(
  depth: number,
  options?: MegaStoryDepthOptions
): MegaStoryState {
  const d = normalizeDepth(depth);
  const relaysUnlocked: Record<string, boolean> = {};
  if (d >= 1) relaysUnlocked['sysadmin-00'] = true;
  if (d >= 2) relaysUnlocked['loop-01'] = true;
  if (d >= 3) relaysUnlocked['core-02'] = true;
  if (d >= 5) {
    relaysUnlocked['relay-04-1'] = true;
    relaysUnlocked['relay-04-2'] = true;
    relaysUnlocked['relay-04-3'] = true;
  }
  if (d >= 7) relaysUnlocked['aux-breaker-06'] = true;
  if (d >= 8) {
    relaysUnlocked['bridge-07-1'] = true;
    relaysUnlocked['bridge-07-2'] = true;
    relaysUnlocked['bridge-07-3'] = true;
    relaysUnlocked['bridge-07-final'] = true;
  }
  if (d >= 9) {
    relaysUnlocked['sandbox-anchor-08-w'] = true;
    relaysUnlocked['sandbox-anchor-08-e'] = true;
    relaysUnlocked['sandbox-anchor-08-s'] = true;
    relaysUnlocked['sandbox-anchor-08'] = true;
  }

  const prev = options?.preserveOptionalFrom ?? null;
  const wantS06Decode =
    d >= 7 &&
    (typeof options?.includeS06Decode === 'boolean'
      ? options.includeS06Decode
      : Boolean(prev?.s06BreachLogDecoded));
  const wantGvProof =
    d >= 9 &&
    wantS06Decode &&
    (typeof options?.includeGvProof === 'boolean'
      ? options.includeGvProof
      : Boolean(prev?.gvProofFound));

  const readLogs: string[] = [];
  if (wantS06Decode) {
    readLogs.push(...S06_DISTRESS_TERMINAL_IDS);
  }
  if (wantGvProof) {
    readLogs.push('term-08-proof');
  }

  return {
    gvUploaded: d >= 3,
    gvProofFound: wantGvProof,
    gvSevered: false,
    hasMegaWeapon: d >= 3,
    readLogs,
    relaysUnlocked,
    megaEnding: null,
    zealotBulkheadLocked: false,
    s06BreachLogDecoded: wantS06Decode,
    s06FinalTerminalId: wantS06Decode ? (prev?.s06FinalTerminalId || 'term-06-d4') : null,
    thirdEndingNachtLocked: false,
  };
}

export function seedMegaStoryForDepth(
  depth: number,
  options?: MegaStoryDepthOptions
): MegaStoryState {
  const next = buildMegaStoryForDepth(depth, options);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LS_STORY_KEY, JSON.stringify(next));
    } catch {
      // ignore localStorage errors
    }
  }
  return next;
}

export function toggleS06BreachDecodeState(force?: boolean): MegaStoryState {
  const cur = readMegaStoryState();
  const nextDecoded = typeof force === 'boolean' ? force : !cur.s06BreachLogDecoded;
  if (nextDecoded) {
    return writeMegaStoryState({
      s06BreachLogDecoded: true,
      s06FinalTerminalId: cur.s06FinalTerminalId || 'term-06-d4',
      readLogs: [...cur.readLogs, ...S06_DISTRESS_TERMINAL_IDS],
    });
  }
  const removeSet = new Set<string>([...S06_DISTRESS_TERMINAL_IDS, 'term-08-proof']);
  const filteredLogs = cur.readLogs.filter((id) => !removeSet.has(id));
  return writeMegaStoryState({
    s06BreachLogDecoded: false,
    s06FinalTerminalId: null,
    gvProofFound: false,
    readLogs: filteredLogs,
  });
}

const RUN_SAVE_STORAGE_KEY = 'thread_bones_run_save';

export function resetFullMegastructureCampaign(options?: {
  keepLockAtSector00?: boolean;
}): MegaStoryState {
  const fresh = resetMegaStoryState();
  clearMegastructureLock();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(RUN_SAVE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.inMegastructure) {
          if (options?.keepLockAtSector00) {
            parsed.megaDepth = 0;
          } else {
            parsed.inMegastructure = false;
            delete parsed.megaDepth;
          }
          window.localStorage.setItem(RUN_SAVE_STORAGE_KEY, JSON.stringify(parsed));
        }
      }
    } catch {
      // ignore localStorage errors
    }
  }
  if (options?.keepLockAtSector00) {
    writeMegastructureLock(0);
  }
  return fresh;
}

