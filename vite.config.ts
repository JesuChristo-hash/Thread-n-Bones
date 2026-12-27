import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'node:fs';
import {defineConfig, type Plugin} from 'vite';

/** A CRLF checkout of index.html came out of the build with doubled carriage returns; write it with plain LF. */
function plainLineEndings(): Plugin {
  let page = '';
  return {
    name: 'plain-line-endings',
    apply: 'build',
    configResolved(config) {
      page = path.resolve(config.root, config.build.outDir, 'index.html');
    },
    closeBundle() {
      if (!fs.existsSync(page)) return;
      const html = fs.readFileSync(page, 'utf8');
      if (html.includes('\r')) fs.writeFileSync(page, html.replace(/\r+\n/g, '\n'));
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss(), plainLineEndings()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      chunkSizeWarningLimit: 1500,
    },
  };
});