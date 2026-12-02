// CDN build for @heliumui/ui (TDD §5): Lit and @heliumui/core bundled into shared chunks,
// minified, one entry per component (`cdn/components/<name>.js`) plus `cdn/autoloader.js`.
// `cdn/` ships inside the npm tarball, so jsDelivr and unpkg serve it with no extra hosting.
// `cdn/sri.json` holds the Subresource Integrity hash of every script [FR-PKG-6].
//
// The tag list comes from the `define('ui-…', …)` calls in `src/<name>/define.ts`, not from
// custom-elements.json, because `build` runs before `codegen`. Component sources are read from
// the working directory (the package, when run by `pnpm build`); the codegen tests point it at a
// fixture.
import { createHash } from 'node:crypto';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { minifyCssPlugin } from 'codegen/minify-css';
import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };

const DEFINE_CALL = /\bdefine\(\s*['"](ui-[a-z0-9-]+)['"]/g;

const components = globSync('src/*/define.ts')
  .map((file) => file.split('\\').join('/'))
  .sort()
  .map((file) => ({
    dir: file.split('/')[1]!,
    file,
    tags: [...readFileSync(file, 'utf8').matchAll(DEFINE_CALL)].map((m) => m[1]!),
  }));

/** Tag → component directory, baked into the autoloader. */
const autoloadMap = Object.fromEntries(
  components.flatMap(({ dir, tags }) => tags.map((tag) => [tag, dir])).sort(),
);

const entries: Record<string, string> = {
  autoloader: fileURLToPath(new URL('src/autoloader.ts', import.meta.url)),
  ...Object.fromEntries(components.map(({ dir, file }) => [`components/${dir}`, file])),
};

/**
 * Writes `sri.json` (`{ "components/button.js": "sha384-…" }`) for every emitted script. Hashes
 * are taken from the files on disk, after the source map comment is appended.
 */
function sri(): Plugin {
  return {
    name: 'heliumui-sri',
    writeBundle(options, bundle) {
      const dir = options.dir!;
      const hashes: Record<string, string> = {};
      for (const fileName of Object.keys(bundle).sort()) {
        if (!fileName.endsWith('.js')) continue;
        const digest = createHash('sha384')
          .update(readFileSync(join(dir, fileName)))
          .digest('base64');
        hashes[fileName] = `sha384-${digest}`;
      }
      writeFileSync(join(dir, 'sri.json'), `${JSON.stringify(hashes, null, 2)}\n`);
    },
  };
}

export default defineConfig({
  define: {
    __VERSION__: JSON.stringify(pkg.version),
    __HELIUMUI_AUTOLOAD__: JSON.stringify(autoloadMap),
  },
  plugins: [minifyCssPlugin(), sri()],
  build: {
    outDir: 'cdn',
    emptyOutDir: true,
    target: 'es2022',
    minify: true,
    sourcemap: true,
    // An app build rather than library mode: library mode does not minify whitespace in ES
    // output. No HTML entry, so there is nothing to preload.
    modulePreload: false,
    rolldownOptions: {
      input: entries,
      // Keep each entry's exports (`cdn/components/button.js` exports `UiButton`).
      preserveEntrySignatures: 'strict',
      // Nothing external: Lit and core are bundled and shared between entries as chunks.
      output: {
        format: 'es',
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
      },
    },
  },
});
