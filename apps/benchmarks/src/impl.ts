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

/**
 * One-sided Mann–Whitney U test (normal approximation with tie correction): the p-value for
 * "values in `a` tend to be larger than in `b`". Used so that a render regression has to be
 * both large (the median rule) and unlikely to be noise.
 */
export function mannWhitneyGreater(a: number[], b: number[]): number {
  const all = [...a.map((v) => ({ v, g: 0 })), ...b.map((v) => ({ v, g: 1 }))].sort(
    (x, y) => x.v - y.v,
  );
  const ranks = new Array<number>(all.length);
  let tieTerm = 0;
  for (let i = 0; i < all.length;) {
    let j = i;
    while (j + 1 < all.length && all[j + 1]!.v === all[i]!.v) j++;
    const t = j - i + 1;
    tieTerm += t ** 3 - t;
    for (let k = i; k <= j; k++) ranks[k] = (i + j) / 2 + 1;
    i = j + 1;
  }
  const n1 = a.length;
  const n2 = b.length;
  const r1 = all.reduce((sum, x, i) => (x.g === 0 ? sum + ranks[i]! : sum), 0);
  const u = r1 - (n1 * (n1 + 1)) / 2;
  const n = n1 + n2;
  const sigma = Math.sqrt(((n1 * n2) / 12) * (n + 1 - tieTerm / (n * (n - 1))));
  if (sigma === 0) return 1;
  const z = (u - (n1 * n2) / 2 - 0.5) / sigma; // continuity correction
  return 1 - normalCdf(z);
}

/**
 * The median of the paired ratios `a[i] / b[i]` and a distribution-free confidence interval
 * for it (the order statistics of the sign test). `a[i]` and `b[i]` must be measured back to
 * back in the same run, as the comparison does with a PR build and its base: pairing cancels
 * the drift in the machine's speed between runs, which an unpaired test (Mann–Whitney) reads
 * as a difference between the builds. With fewer than six pairs no 95% interval exists, and
 * the range of the ratios is returned instead.
 */
export function pairedRatioInterval(
  a: number[],
  b: number[],
  confidence = 0.95,
): { median: number; low: number; high: number } {
  if (a.length !== b.length || a.length === 0) {
    throw new Error(`pairedRatioInterval: ${a.length} and ${b.length} values`);
  }
  const ratios = a.map((v, i) => v / b[i]!).sort((x, y) => x - y);
  const n = ratios.length;
  // Largest k with P(X <= k - 1) <= alpha / 2 for X ~ Binomial(n, 1/2): the interval is
  // [ratios[k - 1], ratios[n - k]] (1-based ranks k and n + 1 - k).
  const tail = (1 - confidence) / 2;
  let k = 0;
  let cdf = 0;
  let term = 0.5 ** n; // P(X = 0)
  for (let j = 0; j < n / 2; j++) {
    cdf += term;
    if (cdf > tail) break;
    k = j + 1;
    term = (term * (n - j)) / (j + 1);
  }
  return {
    median: median(ratios),
    low: k ? ratios[k - 1]! : ratios[0]!,
    high: k ? ratios[n - k]! : ratios[n - 1]!,
  };
}

/** Standard normal CDF (Abramowitz–Stegun 7.1.26 via erf). */
function normalCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}
