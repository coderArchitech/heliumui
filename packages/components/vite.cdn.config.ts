// CDN build for @heliumui/ui (TDD §5): Lit and @heliumui/core bundled into shared chunks,
// minified, one entry per component (`cdn/components/<name>.js`) plus `cdn/autoloader.js`.
// `cdn/` ships inside the npm tarball, so jsDelivr and unpkg serve it with no extra hosting.
// `cdn/sri.json` holds the Subresource Integrity hash of every script [FR-PKG-6]. `cdn/icons/`
// holds the @heliumui/icons SVG files for ui-icon's CDN resolver.
//
// The tag list comes from the `define('ui-…', …)` calls in `src/<name>/define.ts`, not from
// custom-elements.json, because `build` runs before `codegen`. Component sources are read from
// the working directory (the package, when run by `pnpm build`); the codegen tests point it at a
// fixture.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, globSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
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
    // A component may have a CDN-only entry that wraps define.ts (ui-icon sets its resolver).
    entry: existsSync(file.replace(/define\.ts$/, 'cdn.ts'))
      ? file.replace(/define\.ts$/, 'cdn.ts')
      : file,
    tags: [...readFileSync(file, 'utf8').matchAll(DEFINE_CALL)].map((m) => m[1]!),
  }));

/** Tag → component directory, baked into the autoloader. */
const autoloadMap = Object.fromEntries(
  components.flatMap(({ dir, tags }) => tags.map((tag) => [tag, dir])).sort(),
);

const entries: Record<string, string> = {
  autoloader: fileURLToPath(new URL('src/autoloader.ts', import.meta.url)),
  ...Object.fromEntries(components.map(({ dir, entry }) => [`components/${dir}`, entry])),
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

/**
 * package.json `sideEffects` lists the built `define.js` files, but this build reads the sources, so a
 * CDN-only entry (`src/<name>/cdn.ts`) that re-exports `define.ts` would lose its `define()`
 * call. Marks every `define.ts` as having side effects (a transform result overrides the
 * package.json flag the resolver sets).
 */
function defineSideEffects(): Plugin {
  return {
    name: 'heliumui-define-side-effects',
    transform(_code, id) {
      return /[\\/]define\.ts$/.test(id) ? { moduleSideEffects: true } : undefined;
    },
  };
}

/**
 * Copies the `@heliumui/icons` SVG files to `cdn/icons/<name>.svg`, where the CDN build of
 * `ui-icon` resolves icon names (TDD §16). The files were checked by the icons build.
 */
function icons(): Plugin {
  return {
    name: 'heliumui-cdn-icons',
    writeBundle(options) {
      const svg = join(
        dirname(createRequire(import.meta.url).resolve('@heliumui/icons/package.json')),
        'dist/svg',
      );
      cpSync(svg, join(options.dir!, 'icons'), { recursive: true });
    },
  };
}

export default defineConfig({
  define: {
    __VERSION__: JSON.stringify(pkg.version),
    __HELIUMUI_AUTOLOAD__: JSON.stringify(autoloadMap),
  },
  plugins: [minifyCssPlugin(), defineSideEffects(), sri(), icons()],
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
