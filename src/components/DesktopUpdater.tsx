import React, { useEffect, useState } from 'react';
import {
  checkAndDownloadDesktopUpdate,
  isDesktopApp,
  relaunchDesktopApp,
  toggleDesktopFullscreen,
  type DesktopUpdateProgress,
} from '../utils/desktopRuntime';

export default function DesktopUpdater() {
  const [status, setStatus] = useState<DesktopUpdateProgress | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isDesktopApp()) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'F11' || (event.altKey && event.key === 'Enter')) {
        event.preventDefault();
        void toggleDesktopFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const timer = window.setTimeout(() => {
      void checkAndDownloadDesktopUpdate((progress) => {
        setStatus(progress);
      });
    }, 1500);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, []);

  if (!isDesktopApp() || !status || dismissed) return null;

  const pct =
    status.total && status.total > 0 && status.downloaded !== undefined
      ? Math.min(100, Math.round((status.downloaded / status.total) * 100))
      : null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-3 bottom-3 z-[9999] flex items-center gap-3 px-3.5 py-2 bg-[#0b0706]/95 border border-[#7a5a32]/85 text-[#e6d2b1] shadow-[0_8px_28px_rgba(0,0,0,0.75)] rounded-[2px] font-mono text-[11px] tracking-wide"
    >
      {status.phase === 'downloading' ? (
        <span>
          Updating to v{status.version}…{pct !== null ? ` ${pct}%` : ''}
        </span>
      ) : (
        <>
          <span>Update v{status.version} ready</span>
          <button
            type="button"
            onClick={() => void relaunchDesktopApp()}
            className="px-2 py-0.5 bg-[#3d100f] hover:bg-[#571917] border border-[#b55442] text-[#fcecd2] uppercase tracking-[0.14em] text-[10px] font-bold cursor-pointer rounded-[2px]"
          >
            Restart
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="px-1.5 py-0.5 bg-[#120b0a] hover:bg-[#221610] border border-[#4a372a] text-[#9c8b78] uppercase tracking-[0.12em] text-[10px] cursor-pointer rounded-[2px]"
          >
            Later
          </button>
        </>
      )}
    </div>
  );
}
