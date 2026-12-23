// Library build for @heliumui/core (TDD §5): unbundled ESM, one output module per source module.
// `tsc -p tsconfig.build.json` emits the declarations afterwards.
import { globSync } from 'node:fs';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };
import { minifyCssPlugin } from 'minify-css';

const entries = Object.fromEntries(
  globSync('src/**/*.ts', { exclude: (f) => /\.(test|stories)\.ts$|\.d\.ts$/.test(f) }).map(
    (file) => {
      const posix = file.replaceAll('\\', '/');
      return [posix.replace(/^src\//, '').replace(/\.ts$/, ''), posix];
    },
  ),
);

export default defineConfig({
  define: { __VERSION__: JSON.stringify(pkg.version) },
  // Collapses whitespace in `css` templates (base and glyph styles ship in the base runtime,
  // TDD §25). Tests run the source unchanged.
  plugins: [minifyCssPlugin(/\/core\/src\/[^/]+\.ts$/)],
  build: {
    target: 'es2022',
    minify: false, // consumers minify; readable stack traces
    sourcemap: true,
    lib: { entry: entries, formats: ['es'] },
    rolldownOptions: {
      // `#env` stays a bare import so the consumer's bundler picks env.dev.js or env.prod.js
      // through the `development` condition in package.json `imports`.
      external: [/^lit($|\/)/, /^@lit\//, /^#env$/],
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
  },
});
