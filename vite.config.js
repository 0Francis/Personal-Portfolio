import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { BUILD_DIR, DEV_DIR, buildContent } from './scripts/build-content.js';
import { ROOT } from './scripts/lib/content.js';

/** Dev only: re-render the pages and reload the browser when content or templates change. */
const contentReload = {
  name: 'content-reload',
  apply: 'serve',
  configureServer(server) {
    const watched = ['content', 'src'].map(folder => join(ROOT, folder));
    server.watcher.add(watched);
    server.watcher.on('all', (event, file) => {
      if (event.endsWith('Dir') || !watched.some(folder => file.startsWith(folder))) return;
      try {
        buildContent({ outDir: DEV_DIR });
        server.ws.send({ type: 'full-reload' });
      } catch (error) {
        server.config.logger.error(error.message);
      }
    });
  }
};

const htmlFiles = root => readdirSync(root, { recursive: true })
  .filter(file => file.endsWith('.html'))
  .map(file => join(root, file));

export default defineConfig(({ command, isPreview }) => {
  const dev = command === 'serve' && !isPreview;
  if (dev) buildContent({ outDir: DEV_DIR });
  const root = dev ? DEV_DIR : BUILD_DIR;
  return {
    root,
    plugins: [contentReload],
    build: {
      outDir: join(ROOT, 'dist'),
      emptyOutDir: true,
      rollupOptions: { input: command === 'build' ? htmlFiles(root) : undefined }
    }
  };
});
