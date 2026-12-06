// Library build for @heliumui/ui (TDD §5): unbundled ESM, one output module per source module,
// with lit and @heliumui/core left as external imports. `tsc -p tsconfig.build.json` emits the
// declarations afterwards. Entries are each component's modules (`src/<name>/*.ts`, styles are
// reached through imports) plus top-level modules such as `index.ts`. The CDN-only autoloader
// (`src/autoload*.ts`) and CDN-only component entries (`src/<name>/cdn.ts`) are built by
// `vite.cdn.config.ts` only.
import { globSync, readFileSync } from 'node:fs';
import { minifyCssPlugin } from 'codegen/minify-css';
import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };

const entries = Object.fromEntries(
  globSync(['src/*.ts', 'src/*/*.ts'])
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => !/\.(test|stories|styles)\.ts$|\.d\.ts$/.test(file))
    .filter((file) => !/^src\/autoload(er)?\.ts$/.test(file))
    // `src/<name>/cdn.ts` is a CDN-only entry (for example the icon resolver).
    .filter((file) => !/^src\/[^/]+\/cdn\.ts$/.test(file))
    .map((posix) => [posix.replace(/^src\//, '').replace(/\.ts$/, ''), posix]),
);

/**
 * Hand-written global stylesheets (`src/styles/*.css`, for example the `ui-stack` layout
 * classes) are copied to `dist/styles/` as they are; `global.css` next to them is generated
 * by codegen.
 */
const copyStylesheets = (): Plugin => ({
  name: 'heliumui-copy-stylesheets',
  generateBundle() {
    for (const file of globSync('src/styles/*.css')) {
      const name = file.replaceAll('\\', '/').replace(/^src\//, '');
      this.emitFile({ type: 'asset', fileName: name, source: readFileSync(file, 'utf8') });
    }
  },
});

export default defineConfig({
  // minifyCssPlugin collapses whitespace in css`` templates (size budgets).
  plugins: [minifyCssPlugin(), copyStylesheets()],
  define: { __VERSION__: JSON.stringify(pkg.version) },
  build: {
    target: 'es2022',
    minify: false, // consumers minify; readable stack traces
    sourcemap: true,
    lib: { entry: entries, formats: ['es'] },
    rolldownOptions: {
      external: [/^lit($|\/)/, /^@lit\//, /^@heliumui\/core($|\/)/],
      output: { preserveModules: true, preserveModulesRoot: 'src', entryFileNames: '[name].js' },
    },
  },
});
