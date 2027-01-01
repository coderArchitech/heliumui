/**
 * The codegen pipeline for one package: analyze → completeness check → generators → format →
 * write (or compare, with `check`).
 *
 * @module
 */
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

import * as prettier from 'prettier';

import { ADAPTERS } from './adapters/index.ts';
import type { Framework } from './adapters/index.ts';
import { analyze } from './analyze.ts';
import type { AnalyzerConfig } from './analyze.ts';
import { checkCompleteness, formatProblems } from './completeness.ts';
import type { Problem } from './completeness.ts';
import { componentsOf } from './components.ts';
import { generateAll } from './generators.ts';
import type { GeneratedFile, GeneratorOptions } from './generators.ts';
import type { Manifest } from './types.ts';

export const CONFIG_FILE = 'custom-elements-manifest.config.mjs';

/** The package's analyzer config, plus generator options under `codegen`. */
export interface CodegenConfig extends AnalyzerConfig {
  codegen?: GeneratorOptions & { tagPrefix?: string };
}

export interface RunOptions {
  packageDir: string;
  /** Defaults to the nearest parent with `pnpm-workspace.yaml`. */
  workspaceRoot?: string;
  /** Config object; default: import `custom-elements-manifest.config.mjs` from the package. */
  config?: CodegenConfig;
  /** `write` (default) writes every file; `check` compares committed files; `none` only returns them. */
  mode?: 'write' | 'check' | 'none';
}

export interface RunResult {
  manifest: Manifest;
  files: GeneratedFile[];
  /** JSDoc completeness problems. Non-empty means nothing was written. */
  problems: Problem[];
  /** Committed files whose content differs from what codegen produces (`check` mode). */
  stale: string[];
  workspaceRoot: string;
}

export function findWorkspaceRoot(from: string): string {
  let dir = resolve(from);
  while (!existsSync(resolve(dir, 'pnpm-workspace.yaml'))) {
    const parent = dirname(dir);
    if (parent === dir) throw new Error(`codegen: no pnpm-workspace.yaml above ${from}.`);
    dir = parent;
  }
  return dir;
}

export async function loadConfig(packageDir: string): Promise<CodegenConfig> {
  const file = resolve(packageDir, CONFIG_FILE);
  const mod = (await import(pathToFileURL(file).href)) as { default: CodegenConfig };
  return mod.default;
}

const lf = (s: string) => s.replace(/\r\n/g, '\n');

async function format(file: GeneratedFile): Promise<GeneratedFile> {
  const config = (await prettier.resolveConfig(file.path)) ?? {};
  const content = await prettier.format(file.content, { ...config, filepath: file.path });
  return { ...file, content: lf(content) };
}

/** Writes, compares (`check`) or only returns formatted files; returns the stale ones. */
/** The file's text, or undefined when it does not exist (one read: no check-then-read race). */
function readIfExists(path: string): string | undefined {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}

async function emit(
  files: GeneratedFile[],
  mode: 'write' | 'check' | 'none',
  workspaceRoot: string,
): Promise<string[]> {
  const stale: string[] = [];
  if (mode === 'check') {
    for (const file of files.filter((f) => f.committed)) {
      const found = readIfExists(file.path);
      const current = found === undefined ? undefined : lf(found);
      if (current !== file.content)
        stale.push(relative(workspaceRoot, file.path).split(sep).join('/'));
    }
  } else if (mode === 'write') {
    for (const file of files) {
      mkdirSync(dirname(file.path), { recursive: true });
      const current = readIfExists(file.path);
      if (current !== file.content) writeFileSync(file.path, file.content);
    }
  }
  return stale;
}

export async function run(options: RunOptions): Promise<RunResult> {
  const packageDir = resolve(options.packageDir);
  const workspaceRoot = resolve(options.workspaceRoot ?? findWorkspaceRoot(packageDir));
  const config = options.config ?? (await loadConfig(packageDir));
  const mode = options.mode ?? 'write';

  const manifest = analyze(packageDir, config);
  const problems = checkCompleteness(manifest, { tagPrefix: config.codegen?.tagPrefix });
  if (problems.length > 0) return { manifest, files: [], problems, stale: [], workspaceRoot };

  const sourceFiles = globSync('src/**/*.ts', { cwd: packageDir })
    .map((f) => f.split(sep).join('/'))
    .filter((f) => !/\.(test|stories|test-d)\.ts$|\.d\.ts$/.test(f))
    .sort();
  const packageJson = JSON.parse(
    readFileSync(resolve(packageDir, 'package.json'), 'utf8'),
  ) as Record<string, unknown>;
  const raw = await generateAll({
    manifest,
    packageDir,
    workspaceRoot,
    packageJson,
    sourceFiles,
    options: config.codegen ?? {},
  });
  const files = await Promise.all(raw.map(format));
  const stale = await emit(files, mode, workspaceRoot);
  return { manifest, files, problems, stale, workspaceRoot };
}

export interface AdapterRunOptions {
  /** The adapter package directory, for example `packages/react`. */
  packageDir: string;
  framework: Framework;
  /** Components package whose manifest the adapter wraps. Default `@heliumui/ui`. */
  uiPackage?: string;
  /** Manifest object; default: `<uiPackage>/custom-elements.json` resolved from the adapter. */
  manifest?: Manifest;
  workspaceRoot?: string;
  tagPrefix?: string;
  mode?: 'write' | 'check' | 'none';
}

/** Generates one framework adapter's sources from the components package's manifest (TDD §15). */
export async function runAdapter(options: AdapterRunOptions): Promise<Omit<RunResult, 'problems'>> {
  const packageDir = resolve(options.packageDir);
  const workspaceRoot = resolve(options.workspaceRoot ?? findWorkspaceRoot(packageDir));
  const uiPackage = options.uiPackage ?? '@heliumui/ui';
  const manifest =
    options.manifest ??
    (JSON.parse(
      readFileSync(
        createRequire(resolve(packageDir, 'package.json')).resolve(
          `${uiPackage}/custom-elements.json`,
        ),
        'utf8',
      ),
    ) as Manifest);
  const raw = ADAPTERS[options.framework]({
    manifest,
    components: componentsOf(manifest),
    uiPackage,
    tagPrefix: options.tagPrefix,
  });
  const files = await Promise.all(
    raw.map((f) =>
      format({ path: resolve(packageDir, f.path), content: f.content, committed: true }),
    ),
  );
  const stale = await emit(files, options.mode ?? 'write', workspaceRoot);
  return { manifest, files, stale, workspaceRoot };
}

export { formatProblems };
