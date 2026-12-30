/**
 * Runs the Custom Elements Manifest analyzer programmatically on a package, with the options of
 * its `custom-elements-manifest.config.mjs` (TDD §14).
 *
 * The analyzer CLI is not used because it swallows config errors, writes `customElements` into
 * `package.json` as a side effect and orders files by file-system order. Here files are sorted,
 * so the manifest is the same on every machine.
 *
 * @module
 */
import { globSync } from 'node:fs';
import { isAbsolute, matchesGlob, relative, resolve, sep } from 'node:path';

import type { Plugin } from '@custom-elements-manifest/analyzer';
import { create, ts } from '@custom-elements-manifest/analyzer/index.js';
import { litPlugin } from '@custom-elements-manifest/analyzer/src/features/framework-plugins/lit/lit.js';
import { getTsProgram } from '@wc-toolkit/type-parser';
import type { SourceFile } from 'typescript';

import type { Manifest } from './types.ts';

/** The analyzer config file format (`custom-elements-manifest.config.mjs`), as TDD §14 shows it. */
export interface AnalyzerConfig {
  globs: string[];
  exclude?: string[];
  litelement?: boolean;
  /** Ignored here: codegen decides where outputs go. Kept so the file also works with `cem analyze`. */
  outdir?: string;
  /**
   * Analyzer plugins. Typed loosely: plugin factories such as `typeParserPlugin()` may return
   * `undefined` (when skipped), and their hook parameter types differ from the analyzer's.
   */
  plugins?: readonly unknown[];
  /** The analyzer CLI hook. Ignored here: `analyze()` always builds a type-checked program. */
  overrideModuleCreation?: unknown;
  /** tsconfig used for the type checker (type-parser plugin). Default `tsconfig.json`. */
  tsconfig?: string;
}

/** The analyzer CLI always skips these. */
const ALWAYS_EXCLUDED = ['**/node_modules/**', '**/*.d.ts'];

const toPosix = (p: string) => p.split(sep).join('/');

/** Source files matched by the config, relative to `packageDir`, POSIX, sorted. */
export function listSourceFiles(packageDir: string, config: AnalyzerConfig): string[] {
  const exclude = [...ALWAYS_EXCLUDED, ...(config.exclude ?? [])];
  return [...new Set(globSync(config.globs, { cwd: packageDir }).map(toPosix))]
    .filter((file) => !exclude.some((pattern) => matchesGlob(file, pattern)))
    .sort();
}

/**
 * Builds the manifest. `process.cwd()` is switched to `packageDir` for the duration, because the
 * type-parser plugin resolves paths against it.
 */
export function analyze(packageDir: string, config: AnalyzerConfig): Manifest {
  const dir = resolve(packageDir);
  const files = listSourceFiles(dir, config);
  const previous = process.cwd();
  process.chdir(dir);
  try {
    let modules: SourceFile[] = [];
    if (files.length > 0) {
      const program = getTsProgram(ts, files, resolve(dir, config.tsconfig ?? 'tsconfig.json'));
      modules = files.map((file) => {
        const source = program.getSourceFile(resolve(dir, file));
        if (!source) throw new Error(`codegen: ${file} is not part of the TypeScript program.`);
        return source as unknown as SourceFile;
      });
    }
    const plugins = [
      ...(config.litelement ? litPlugin() : []),
      ...((config.plugins ?? []).filter(Boolean) as Plugin[]),
    ];
    const manifest = create({ modules, plugins, context: { dev: false } });
    return stableTypeText(inheritThroughLocalClasses(normalizePaths(manifest, dir)));
  } finally {
    process.chdir(previous);
  }
}

/**
 * Replaces TypeScript's internal names for well-known symbol keys in type text, such as
 * `__@iterator@358`, with `[Symbol.iterator]`. The number is a symbol id that changes whenever
 * the program changes, so without this an unrelated edit rewrote `parsedType` lines in the
 * manifest (the type parser plugin prints expanded types with `checker.typeToString`) and
 * failed the "generated files are committed" check.
 */
export function stableTypeText(manifest: Manifest): Manifest {
  const json = JSON.stringify(manifest).replace(/__@(\w+)@\d+/g, '[Symbol.$1]');
  return JSON.parse(json) as Manifest;
}

/**
 * Makes every module path in the manifest relative to the package, POSIX, without the leading
 * `/` the analyzer adds to resolved imports, and maps `./x.js` import paths back to the `x.ts`
 * module they point at.
 */
export function normalizePaths(manifest: Manifest, packageDir: string): Manifest {
  const fix = (p: string): string => {
    let out = isAbsolute(p) && !p.startsWith('/') ? relative(packageDir, p) : p;
    out = toPosix(out).replace(/^\/+/, '').replace(/^\.\//, '');
    return out;
  };
  for (const mod of manifest.modules) mod.path = fix(mod.path);
  const known = new Set(manifest.modules.map((m) => m.path));
  const fixModule = (p: string): string => {
    const out = fix(p);
    const asTs = out.replace(/\.js$/, '.ts');
    return !known.has(out) && known.has(asTs) ? asTs : out;
  };
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      for (const [key, child] of Object.entries(record)) {
        if (key === 'module' && typeof child === 'string') record[key] = fixModule(child);
        else walk(child);
      }
    }
  };
  walk(manifest.modules);
  return manifest;
}

type Inheritable = {
  name: string;
  static?: boolean;
  inheritedFrom?: { name: string; module?: string };
};
type ClassLike = {
  kind?: string;
  name: string;
  superclass?: { name: string; module?: string };
  members?: Inheritable[];
  attributes?: Inheritable[];
  events?: Inheritable[];
};

/**
 * Completes inheritance through classes of the same package. The analyzer copies a local
 * superclass's own members to the subclass, but not what that superclass inherited from its
 * mixins (`class UiDatePicker extends DateField`, where `DateField extends
 * FormAssociated(UiElement)`, lost `value`, `name` and the other form members). Members,
 * attributes and events the subclass does not declare are copied from the superclass, which
 * is completed first, keeping their original `inheritedFrom`.
 */
export function inheritThroughLocalClasses(manifest: Manifest): Manifest {
  const classes = new Map<string, ClassLike>();
  for (const mod of manifest.modules) {
    for (const decl of (mod.declarations ?? []) as ClassLike[]) {
      if (decl.kind === 'class') classes.set(`${mod.path}#${decl.name}`, decl);
    }
  }
  const done = new Set<ClassLike>();
  const complete = (decl: ClassLike): void => {
    if (done.has(decl)) return;
    done.add(decl);
    const ref = decl.superclass;
    const parent = ref?.module ? classes.get(`${ref.module}#${ref.name}`) : undefined;
    if (!parent) return;
    complete(parent);
    for (const key of ['members', 'attributes', 'events'] as const) {
      const own = (decl[key] ??= []);
      const has = new Set(own.map((m) => `${m.static ? 'static ' : ''}${m.name}`));
      for (const item of parent[key] ?? []) {
        if (has.has(`${item.static ? 'static ' : ''}${item.name}`)) continue;
        own.push({
          ...item,
          inheritedFrom: item.inheritedFrom ?? { name: parent.name, module: ref!.module },
        });
      }
      if (own.length === 0) delete decl[key];
    }
  };
  for (const mod of manifest.modules) {
    for (const decl of (mod.declarations ?? []) as ClassLike[]) {
      if (decl.kind === 'class') complete(decl);
    }
  }
  return manifest;
}
