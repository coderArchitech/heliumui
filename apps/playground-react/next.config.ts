import type { NextConfig } from 'next';

// The Next.js build of the React playground (`next build`, `.next/`). Its own tsconfig keeps
// Next from rewriting the one the Vite build and `typecheck` use.
const config: NextConfig = {
  typescript: { tsconfigPath: 'tsconfig.next.json' },
  outputFileTracingRoot: new URL('../..', import.meta.url).pathname,
};

export default config;
