// First of all, before anything can be saved: is this a fresh copy?
import './utils/lessonFlags';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import DesktopUpdater from './components/DesktopUpdater.tsx';
import './index.css';

// Guard against stale hashed chunk 404s if a new build is deployed while the tab idles.
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const reloadKey = 'tnb_chunk_reload_ts';
  const last = Number(sessionStorage.getItem(reloadKey) || '0');
  if (Date.now() - last > 15000) {
    sessionStorage.setItem(reloadKey, String(Date.now()));
    window.location.reload();
  }
});

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    const message = error instanceof Error ? error.message : String(error || 'Unexpected error');
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown) {
    const msg = error instanceof Error ? error.message : String(error || '');
    if (/Failed to fetch dynamically imported module|Importing a module script failed/i.test(msg)) {
      const reloadKey = 'tnb_chunk_reload_ts';
      const last = Number(sessionStorage.getItem(reloadKey) || '0');
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(reloadKey, String(Date.now()));
        window.location.reload();
      }
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: '#090708',
            color: '#e8dcc6',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
            fontFamily: 'Cinzel, serif',
            gap: '14px',
          }}
        >
          <div style={{ fontSize: '18px', letterSpacing: '0.18em', textTransform: 'uppercase', color: '#f2b880' }}>
            The Ritual Thread Snapped
          </div>
          <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#b5a28c', maxWidth: '420px' }}>
            {this.state.message || 'A new version may have been deployed while idling.'}
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              marginTop: '6px',
              padding: '10px 22px',
              background: '#3d100f',
              color: '#fcecd2',
              border: '1px solid #b55442',
              fontFamily: 'monospace',
              fontSize: '12px',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Reload Sanctuary
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
    <DesktopUpdater />
  </AppErrorBoundary>
);
