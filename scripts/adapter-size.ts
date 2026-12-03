/**
 * Adapter size budgets (PRD FR-FW-4, TDD §29 D1): each generated wrapper may add at most
 * 0.3 kB per component, plus a one-time shared adapter runtime of at most 1.5 kB.
 *
 * Wrappers are bundled with Rolldown from the adapter's built output, minified, with the
 * framework, `@heliumui/ui` and Lit left external, and measured with Brotli (as size-limit
 * does). A component's budgeted cost is marginal: all wrappers minus all but this one, which is
 * what an app pays for one more component; shared imports and helpers count once, in the shared
 * entry. The wrapper bundled alone (minus the shared helpers) is printed too, as an upper bound. Angular's partial-compiled output is linked first (the step an Angular app
 * build runs), and `ngDevMode` is folded to `false` as in a production build.
 *
 * Usage: node scripts/adapter-size.ts [--json]   (after `pnpm build`; part of `pnpm size`)
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { brotliCompressSync, constants } from 'node:zlib';

import type * as BabelCore from '@babel/core';
import { rolldown } from 'rolldown';

import { componentsOf } from '../packages/codegen/src/components.ts';
import type { Manifest } from '../packages/codegen/src/types.ts';
import { accessorFamilies } from '../packages/codegen/src/adapters/angular.ts';
import { baseName } from '../packages/codegen/src/adapters/shared.ts';
import { vueWrapperName } from '../packages/codegen/src/adapters/vue.ts';

const root = resolve(import.meta.dirname, '..');
const PER_COMPONENT = 300;
const SHARED = 1500;

interface Adapter {
  name: string;
  dir: string;
  /** Built module that exports everything. */
  entry: string;
  external: RegExp;
  /** Export names to measure per component. */
  exports: (manifest: Manifest) => { tag: string; name: string }[];
  /** The one-time runtime: an entry module's source, or nothing. */
  shared?: { label: string; source: (entry: string) => string };
  /** Runs before bundling, for example the Angular linker. */
  prepare?: (code: string, adapterDir: string) => Promise<string>;
  define?: Record<string, string>;
  /** Calls treated as pure, as the framework's own build does. */
  pure?: string[];
  /** The adapter's own helpers every wrapper shares (counted in the shared entry). */
  helpers?: string[];
}

const ADAPTERS: Adapter[] = [
  {
    name: 'react',
    dir: 'packages/react',
    entry: 'dist/index.js',
    external: /^(react|react-dom|@lit\/react|lit|@lit\/|@heliumui\/)/,
    exports: (m) => componentsOf(m).map((c) => ({ tag: c.tag, name: baseName(c.tag) })),
    shared: {
      label: '@lit/react createComponent',
      source: () => "export { createComponent } from '@lit/react';",
    },
  },
  {
    name: 'vue',
    dir: 'packages/vue',
    entry: 'dist/src/index.js',
    external: /^(vue|lit|@lit\/|@heliumui\/)/,
    // Only form controls get wrappers; the other elements are used natively.
    exports: (m) =>
      componentsOf(m)
        .filter((c) => c.declaration.model)
        .map((c) => ({ tag: c.tag, name: vueWrapperName(c.tag) })),
  },
  {
    name: 'angular',
    dir: 'packages/angular',
    entry: 'dist/fesm2022/heliumui-angular.mjs',
    external: /^(@angular\/|rxjs|tslib|lit|@lit\/|@heliumui\/)/,
    exports: (m) =>
      componentsOf(m).map((c) => ({ tag: c.tag, name: `Ui${baseName(c.tag)}Component` })),
    shared: {
      label: 'proxyInputs + value accessors (forms)',
      source: (entry) =>
        `export { proxyInputs, ${accessorFamilies(componentsOf(manifest))
          .map((f) => f.className)
          .join(', ')} } from '${entry}';`,
    },
    define: { ngDevMode: 'false', ngJitMode: 'false', ngI18nClosureMode: 'false' },
    prepare: linkAngular,
    pure: ['i0'],
    helpers: ['proxyInputs'],
  },
];

type Babel = typeof BabelCore;

/**
 * Wraps each top-level class that has static members in a `/* @__PURE__ *\/` IIFE, as the
 * Angular CLI's build optimizer does (`adjust-static-class-members`), so an unused component's
 * static `ɵcmp`/`ɵfac` definitions do not keep it in the bundle.
 */
function pureStaticClasses({ types: t }: { types: Babel['types'] }) {
  return {
    visitor: {
      ClassDeclaration(path: BabelCore.NodePath<BabelCore.types.ClassDeclaration>) {
        if (!path.parentPath.isProgram() || !path.node.id) return;
        const statics = path.node.body.body.some(
          (m) => t.isStaticBlock(m) || ('static' in m && m.static),
        );
        if (!statics) return;
        const id = path.node.id;
        const iife = t.callExpression(
          t.arrowFunctionExpression([], t.blockStatement([path.node, t.returnStatement(id)])),
          [],
        );
        t.addComment(iife, 'leading', '#__PURE__');
        path.replaceWith(
          t.variableDeclaration('let', [t.variableDeclarator(t.identifier(id.name), iife)]),
        );
      },
    },
  };
}

/** Runs the Angular linker on partial-compiled code, as an Angular app build does. */
async function linkAngular(code: string, adapterDir: string): Promise<string> {
  const require = createRequire(resolve(adapterDir, 'package.json'));
  const babel = (await import(require.resolve('@babel/core'))) as Babel;
  const { createEs2015LinkerPlugin } = (await import(
    require.resolve('@angular/compiler-cli/linker/babel')
  )) as { createEs2015LinkerPlugin: (options: object) => object };
  const { NodeJSFileSystem, ConsoleLogger, LogLevel } = (await import(
    require.resolve('@angular/compiler-cli')
  )) as {
    NodeJSFileSystem: new () => object;
    ConsoleLogger: new (level: number) => object;
    LogLevel: { warn: number };
  };
  const result = await babel.transformAsync(code, {
    filename: 'heliumui-angular.mjs',
    babelrc: false,
    configFile: false,
    compact: false,
    plugins: [
      createEs2015LinkerPlugin({
        fileSystem: new NodeJSFileSystem(),
        logger: new ConsoleLogger(LogLevel.warn),
        linkerJitMode: false,
      }),
      pureStaticClasses,
    ],
  });
  return result?.code ?? code;
}

const brotli = (code: string) =>
  brotliCompressSync(code, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;

async function bundle(source: string, adapter: Adapter, external: RegExp | null): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'adapter-size-'));
  const input = join(dir, 'entry.js');
  writeFileSync(input, source);
  try {
    const require = createRequire(resolve(root, adapter.dir, 'package.json'));
    const build = await rolldown({
      input,
      cwd: resolve(root, adapter.dir),
      external: external ? (id) => external.test(id) : undefined,
      resolve: { conditionNames: ['import', 'module', 'browser', 'default'] },
      transform: { define: { ...adapter.define } },
      // Angular's build optimizer marks the compiled static definitions pure so unused
      // components drop out; `i0` is the linker's namespace import of @angular/core.
      treeshake: { manualPureFunctions: adapter.pure ?? [] },
      // 'use client' is dropped from the measured bundle; that is expected.
      onLog: (level, log, handler) => {
        if (log.code !== 'MODULE_LEVEL_DIRECTIVE') handler(level, log);
      },
      plugins: [
        {
          name: 'resolve-from-adapter',
          resolveId(id) {
            if (id.startsWith('.') || id.startsWith('/') || (external && external.test(id))) {
              return null;
            }
            try {
              return require.resolve(id);
            } catch {
              return null;
            }
          },
        },
      ],
    });
    const { output } = await build.generate({ format: 'esm', minify: true });
    const code = output.map((o) => ('code' in o ? o.code : '')).join('');
    if (process.env.ADAPTER_SIZE_DEBUG) console.log(code);
    return code;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const { values } = parseArgs({ options: { json: { type: 'boolean', default: false } } });
const manifest = JSON.parse(
  readFileSync(resolve(root, 'packages/components/custom-elements.json'), 'utf8'),
) as Manifest;

interface Row {
  adapter: string;
  name: string;
  size: number;
  /** The wrapper bundled alone (minus shared helpers); reported, not budgeted. */
  isolated?: number;
  limit: number;
}
const rows: Row[] = [];

for (const adapter of ADAPTERS) {
  const entry = resolve(root, adapter.dir, adapter.entry);
  if (!existsSync(entry)) throw new Error(`adapter-size: ${entry} is missing; run pnpm build.`);
  let built = readFileSync(entry, 'utf8');
  if (adapter.prepare) built = await adapter.prepare(built, resolve(root, adapter.dir));
  const scratch = mkdtempSync(join(tmpdir(), 'adapter-size-src-'));
  const prepared = join(scratch, 'adapter.js');
  // Relative imports of the built entry (React and Vue emit one module per component).
  writeFileSync(
    prepared,
    built.replace(
      /(from\s*|import\s*)(['"])(\.\.?\/[^'"]+)\2/g,
      (_, kw: string, q: string, p: string) =>
        `${kw}${q}${resolve(entry, '..', p).replace(/\\/g, '/')}${q}`,
    ),
  );
  try {
    const all = adapter.exports(manifest);
    const size = async (names: string[]) =>
      brotli(
        await bundle(
          names.length ? `export { ${names.join(', ')} } from '${prepared}';` : '',
          adapter,
          adapter.external,
        ),
      );
    // Marginal (the budget): what the wrapper adds to a bundle that has every other wrapper, so
    // code it shares with them counts once. Isolated (reported): the wrapper alone, minus the
    // adapter helpers in the shared entry; it also pays the framework import line and boilerplate
    // that Brotli would share with the app.
    const helpers = adapter.helpers ?? [];
    const base = await size(helpers);
    const total = await size(all.map((e) => e.name));
    for (const entry of all) {
      const isolated = (await size([...helpers, entry.name])) - base;
      const marginal = total - (await size(all.filter((e) => e !== entry).map((e) => e.name)));
      rows.push({
        adapter: adapter.name,
        name: `${entry.name} (${entry.tag})`,
        size: marginal,
        isolated,
        limit: PER_COMPONENT,
      });
    }
    if (adapter.shared) {
      const code = await bundle(
        adapter.shared.source(prepared),
        adapter,
        /^(react|react-dom|vue|@angular\/|rxjs|lit|@lit\/reactive-element|lit-html|lit-element|@heliumui\/)/,
      );
      rows.push({
        adapter: adapter.name,
        name: `shared: ${adapter.shared.label}`,
        size: brotli(code),
        limit: SHARED,
      });
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

const over = rows.filter((r) => r.size > r.limit);
if (values.json) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  console.log('Adapter overhead (minified + brotli; framework, @heliumui/ui and Lit external)\n');
  for (const r of rows) {
    const mark = r.size > r.limit ? '✖' : '✔';
    console.log(
      `${mark} ${`${r.adapter}: ${r.name}`.padEnd(58)} ${String(r.size).padStart(5)} B / ${r.limit} B` +
        (r.isolated === undefined ? '' : `  (alone ${r.isolated} B)`),
    );
  }
}
if (over.length > 0) {
  console.error(
    `\nadapter-size: ${over.length} entr${over.length === 1 ? 'y' : 'ies'} over budget.`,
  );
  process.exitCode = 1;
}
