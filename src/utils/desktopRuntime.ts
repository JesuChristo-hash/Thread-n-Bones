export function isDesktopApp(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/** A page outside the game, in the player's own browser. In the desktop app `window.open` and `target="_blank"` do nothing. */
export function openInBrowser(url: string): void {
  if (!isDesktopApp()) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  import('@tauri-apps/api/core')
    .then(({ invoke }) => invoke('open_in_browser', { url }))
    .catch((e) => console.warn('Could not open the browser:', e));
}

/** The number of the release that is running; nothing on the web, which is always the newest */
export async function getDesktopVersion(): Promise<string | null> {
  if (!isDesktopApp()) return null;
  try {
    const { getVersion } = await import('@tauri-apps/api/app');
    return await getVersion();
  } catch {
    return null;
  }
}

export async function getDesktopFullscreen(): Promise<boolean> {
  if (!isDesktopApp()) return false;
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    return await getCurrentWindow().isFullscreen();
  } catch {
    return false;
  }
}

export async function toggleDesktopFullscreen(): Promise<boolean> {
  if (!isDesktopApp()) return false;
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    const next = !(await win.isFullscreen());
    await win.setFullscreen(next);
    return next;
  } catch {
    return false;
  }
}

export interface DesktopUpdateProgress {
  phase: 'downloading' | 'ready';
  version: string;
  downloaded?: number;
  total?: number;
}

export async function checkAndDownloadDesktopUpdate(
  onProgress?: (progress: DesktopUpdateProgress) => void
): Promise<string | null> {
  if (!isDesktopApp()) return null;
  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check();
    if (!update) return null;

    let downloaded = 0;
    let total: number | undefined;
    onProgress?.({ phase: 'downloading', version: update.version, downloaded, total });

    await update.downloadAndInstall((event) => {
      if (event.event === 'Started') {
        total = event.data.contentLength;
        onProgress?.({ phase: 'downloading', version: update.version, downloaded, total });
      } else if (event.event === 'Progress') {
        downloaded += event.data.chunkLength;
        onProgress?.({ phase: 'downloading', version: update.version, downloaded, total });
      }
    });

    onProgress?.({ phase: 'ready', version: update.version, downloaded, total });
    return update.version;
  } catch {
    return null;
  }
}

export async function relaunchDesktopApp(): Promise<void> {
  if (!isDesktopApp()) return;
  try {
    const { relaunch } = await import('@tauri-apps/plugin-process');
    await relaunch();
  } catch {}
}
