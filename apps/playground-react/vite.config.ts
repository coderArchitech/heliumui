// Vite build of the React playground. `vite build` uses React 19 (dist/react19);
// `vite build --mode react18` aliases react and react-dom to the React 18 copies installed as
// `react18` / `react-dom18` (dist/react18), so one app covers both majors (TDD §15 matrix).
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const require = createRequire(import.meta.url);
const dir = (pkg: string) => dirname(require.resolve(`${pkg}/package.json`));

export default defineConfig(({ mode }) => {
  const react18 = mode === 'react18';
  return {
    plugins: [react()],
    resolve: {
      alias: react18
        ? [
            { find: /^react-dom(\/.*)?$/, replacement: `${dir('react-dom18')}$1` },
            { find: /^react(\/.*)?$/, replacement: `${dir('react18')}$1` },
          ]
        : [],
    },
    build: { outDir: react18 ? 'dist/react18' : 'dist/react19', emptyOutDir: true },
    // Bind IPv4 explicitly: in the CI container `localhost` resolves to ::1 and Playwright waits on 127.0.0.1.
    preview: { host: '127.0.0.1', port: react18 ? 4202 : 4201, strictPort: true },
    server: { port: 4201 },
  };
});
