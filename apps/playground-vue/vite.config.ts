// Vite build of the Vue playground (dist/). `ui-*` tags are custom elements, not components.
import vue from '@vitejs/plugin-vue';
import { isCustomElement } from '@heliumui/vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue({ template: { compilerOptions: { isCustomElement } } })],
  build: { outDir: 'dist', emptyOutDir: true },
  // Bind IPv4 explicitly: in the CI container `localhost` resolves to ::1 and Playwright waits on 127.0.0.1.
  preview: { host: '127.0.0.1', port: 4206, strictPort: true },
  server: { port: 4206 },
});
