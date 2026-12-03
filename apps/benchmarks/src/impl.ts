/**
 * Node-side helpers shared by the benchmarks and the competitor comparison: which heliumui
 * builds to measure (the PR checkout and, when `BENCH_BASE_DIR` points at a built checkout of
 * the base branch, `main`) and an esbuild plugin that resolves `@heliumui/*` imports into one
 * of them.
 *
 * @module
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'esbuild';

export interface Impl {
  /** `pr` (this checkout) or `main` (the base branch). */
  id: 'pr' | 'main';
  /** Workspace root of that checkout. */
  root: string;
}

/** Root of this checkout. */
export const REPO_ROOT = resolve(import.meta.dirname, '../../..');

/**
 * The implementations to measure. `main` is included only when `BENCH_BASE_DIR` is set and
 * that checkout has a built `@heliumui/ui` (the base branch may predate the components).
 */
export function impls(env: NodeJS.ProcessEnv = process.env): Impl[] {
  const list: Impl[] = [{ id: 'pr', root: REPO_ROOT }];
  const base = env.BENCH_BASE_DIR;
  if (base && existsSync(join(base, 'packages/components/dist'))) {
    list.push({ id: 'main', root: resolve(base) });
  }
  return list;
}

const PACKAGES: Record<string, string> = {
  '@heliumui/ui': 'packages/components',
  '@heliumui/core': 'packages/core',
};

type ExportTarget = string | { default?: string; import?: string } | undefined;

/**
 * Resolves `@heliumui/ui[/<entry>]` or `@heliumui/core` in the checkout at `root` through that
 * package's `exports` map, or returns `undefined` when the entry is missing or not built.
 */
export function resolveEntry(root: string, specifier: string): string | undefined {
  const match = /^(@heliumui\/[^/]+)(?:\/(.+))?$/.exec(specifier);
  const dir = match && PACKAGES[match[1]!];
  if (!dir) return undefined;
  const pkgPath = join(root, dir, 'package.json');
  if (!existsSync(pkgPath)) return undefined;
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {
    exports?: Record<string, ExportTarget>;
  };
  const target = pkg.exports?.[match[2] ? `./${match[2]}` : '.'];
  const file = typeof target === 'string' ? target : (target?.import ?? target?.default);
  if (!file) return undefined;
  const path = join(root, dir, file);
  return existsSync(path) ? path : undefined;
}

/** Whether the checkout at `root` has a built `@heliumui/ui/<dir>` entry. */
export const hasComponent = (root: string, dir: string) =>
  resolveEntry(root, `@heliumui/ui/${dir}`) !== undefined;

/**
 * esbuild plugin: bare `@heliumui/*` imports resolve into the checkout at `root`. Imports
 * inside that build (Lit, core) then resolve from its own `node_modules`, so `main` is
 * measured with the dependencies it ships with.
 */
export function heliumuiFrom(root: string): Plugin {
  return {
    name: 'heliumui-from',
    setup(build) {
      build.onResolve({ filter: /^@heliumui\// }, (args) => {
        const path = resolveEntry(root, args.path);
        if (!path) return { errors: [{ text: `${args.path} is not built in ${root}` }] };
        return { path };
      });
    },
  };
}

/** Median of a list of numbers. */
export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}
