// Multi-page Vite build of the examples (dist/). Each page is a plain HTML entry that imports
// the heliumui modules it uses, as an app would from npm.
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const pages = ['index', 'catalog', 'operations', 'analytics', 'team', 'checkout'];

export default defineConfig({
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p, resolve(import.meta.dirname, `${p}.html`)])),
    },
  },
  preview: { host: '127.0.0.1', port: 4210, strictPort: true },
  server: { port: 4210 },
});
