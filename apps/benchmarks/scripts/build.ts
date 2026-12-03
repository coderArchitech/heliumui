/**
 * Bundles one page per Tachometer benchmark and implementation into `dist/<impl>/<name>.html`
 * (TDD §25). Usage: `node scripts/build.ts` (set `BENCH_BASE_DIR` to add `main`).
 *
 * @module
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';

import { BENCHMARKS, type Benchmark } from '../src/benchmarks.ts';
import { type Impl, hasComponent, heliumuiFrom, impls } from '../src/impl.ts';

export const BENCH_DIR = resolve(import.meta.dirname, '..');
export const DIST = join(BENCH_DIR, 'dist');

export interface BuiltPage {
  benchmark: Benchmark;
  impl: Impl;
  /** Page URL relative to `dist/`. */
  url: string;
}

export interface BuildResult {
  pages: BuiltPage[];
  /** Benchmarks that did not build, with the reason. */
  skipped: { benchmark: Benchmark; reason: string }[];
  impls: Impl[];
}

/** Why `benchmark` cannot run against `impl` yet, or `undefined` when it can. */
function missing(benchmark: Benchmark, impl: Impl): string | undefined {
  const absent = benchmark.components.filter((dir) => !hasComponent(impl.root, dir));
  if (absent.length === 0) return undefined;
  return benchmark.skip ?? `\`${absent.join('`, `')}\` not built`;
}

export async function buildPages(list: Impl[] = impls()): Promise<BuildResult> {
  rmSync(DIST, { recursive: true, force: true });
  const result: BuildResult = { pages: [], skipped: [], impls: list };
  for (const benchmark of BENCHMARKS.filter((b) => b.kind === 'tachometer')) {
    const reason = missing(benchmark, list[0]!);
    if (reason) {
      result.skipped.push({ benchmark, reason });
      continue;
    }
    for (const impl of list) {
      if (missing(benchmark, impl)) continue; // not on main yet: PR-only numbers
      const dir = join(DIST, impl.id);
      mkdirSync(dir, { recursive: true });
      const imports = benchmark.components.map((c) => `import('@heliumui/ui/${c}')`).join(', ');
      await build({
        stdin: {
          contents: `import run from ${JSON.stringify(join(BENCH_DIR, 'src/pages', benchmark.page!))};\nrun(() => Promise.all([${imports}]));\n`,
          resolveDir: BENCH_DIR,
          sourcefile: `${benchmark.name}.entry.js`,
        },
        bundle: true,
        minify: true,
        format: 'esm',
        target: 'es2022',
        conditions: ['production'],
        outfile: join(dir, `${benchmark.name}.js`),
        plugins: [heliumuiFrom(impl.root)],
        logLevel: 'error',
      });
      writeFileSync(
        join(dir, `${benchmark.name}.html`),
        `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><link rel="icon" href="data:,"><title>${benchmark.name} (${impl.id})</title></head>\n<body><script type="module" src="./${benchmark.name}.js"></script></body></html>\n`,
      );
      result.pages.push({ benchmark, impl, url: `${impl.id}/${benchmark.name}.html` });
    }
  }
  return result;
}

if (import.meta.main) {
  const { pages, skipped } = await buildPages();
  for (const p of pages) console.log(`built   ${p.url}`);
  for (const s of skipped) console.log(`skipped ${s.benchmark.name}: ${s.reason}`);
}
