/**
 * Adapter size budgets (PRD FR-FW-4, TDD §29 D1): each generated wrapper may add at most
 * 0.3 kB per component, plus a one-time shared adapter runtime of at most 1.5 kB.
 *
 * Each export is bundled on its own with Rolldown from the adapter's built output, minified,
 * with the framework, `@heliumui/ui` and Lit left external, and measured with Brotli (as
 * size-limit does). Angular's partial-compiled output is linked first (the step an Angular app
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

import { rolldown } from 'rolldown';

import { componentsOf } from '../packages/codegen/src/components.ts';
import type { Manifest } from '../packages/codegen/src/types.ts';
import { baseName } from '../packages/codegen/src/adapters/shared.ts';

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
];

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
    return output.map((o) => ('code' in o ? o.code : '')).join('');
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
      /(from\s*|import\s*)(['"])\.\/([^'"]+)\2/g,
      (_, kw: string, q: string, p: string) =>
        `${kw}${q}${resolve(entry, '..', p).replace(/\\/g, '/')}${q}`,
    ),
  );
  try {
    for (const { tag, name } of adapter.exports(manifest)) {
      const code = await bundle(
        `export { ${name} } from '${prepared}';`,
        adapter,
        adapter.external,
      );
      rows.push({
        adapter: adapter.name,
        name: `${name} (${tag})`,
        size: brotli(code),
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
      `${mark} ${`${r.adapter}: ${r.name}`.padEnd(58)} ${String(r.size).padStart(5)} B / ${r.limit} B`,
    );
  }
}
if (over.length > 0) {
  console.error(
    `\nadapter-size: ${over.length} entr${over.length === 1 ? 'y' : 'ies'} over budget.`,
  );
  process.exitCode = 1;
}
