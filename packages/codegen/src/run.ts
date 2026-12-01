/**
 * The codegen pipeline for one package: analyze → completeness check → generators → format →
 * write (or compare, with `check`).
 *
 * @module
 */
import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import * as prettier from 'prettier';

import { analyze } from './analyze.ts';
import type { AnalyzerConfig } from './analyze.ts';
import { checkCompleteness, formatProblems } from './completeness.ts';
import type { Problem } from './completeness.ts';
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

  const stale: string[] = [];
  if (mode === 'check') {
    for (const file of files.filter((f) => f.committed)) {
      const current = existsSync(file.path) ? lf(readFileSync(file.path, 'utf8')) : undefined;
      if (current !== file.content)
        stale.push(relative(workspaceRoot, file.path).split(sep).join('/'));
    }
  } else if (mode === 'write') {
    for (const file of files) {
      mkdirSync(dirname(file.path), { recursive: true });
      const current = existsSync(file.path) ? readFileSync(file.path, 'utf8') : undefined;
      if (current !== file.content) writeFileSync(file.path, file.content);
    }
  }
  return { manifest, files, problems, stale, workspaceRoot };
}

export { formatProblems };
