/** Loads a workspace snapshot (package manifests and import specifiers) from disk. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import type { ImportRef, WorkspacePackage } from './rules.ts';

const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'cdn',
  'coverage',
  'storybook-static',
  'generated',
  '.turbo',
]);
const CODE_FILE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const DEV_FILE = /\.(?:test|spec|stories)\.[cm]?[jt]sx?$/;

const toPosix = (p: string): string => p.split(sep).join('/');

/**
 * Reads the `packages:` globs from `pnpm-workspace.yaml`. Only `dir/*` and plain `dir`
 * entries are supported, which is all this repo uses; anything else throws so the
 * checker never silently skips packages.
 */
export function readWorkspaceGlobs(root: string): string[] {
  const yaml = readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8');
  const globs: string[] = [];
  let inPackages = false;
  for (const line of yaml.split(/\r?\n/)) {
    if (/^packages:\s*$/.test(line)) {
      inPackages = true;
      continue;
    }
    if (!inPackages) continue;
    const item = /^\s+-\s+['"]?([^'"#\s]+)['"]?/.exec(line);
    if (item) globs.push(item[1]!);
    else if (/^\S/.test(line)) break;
  }
  for (const glob of globs) {
    if (!/^[\w.-]+(?:\/[\w.-]+)*(?:\/\*)?$/.test(glob)) {
      throw new Error(`check-deps: unsupported workspace glob "${glob}"`);
    }
  }
  return globs;
}

function packageDirs(root: string, globs: string[]): string[] {
  const dirs: string[] = [];
  for (const glob of globs) {
    if (glob.endsWith('/*')) {
      const parent = join(root, glob.slice(0, -2));
      if (!existsSync(parent)) continue;
      for (const entry of readdirSync(parent, { withFileTypes: true })) {
        if (entry.isDirectory() && existsSync(join(parent, entry.name, 'package.json'))) {
          dirs.push(join(parent, entry.name));
        }
      }
    } else if (existsSync(join(root, glob, 'package.json'))) {
      dirs.push(join(root, glob));
    }
  }
  return dirs.sort();
}

function walk(dir: string, files: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path, files);
    } else if (CODE_FILE.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      files.push(path);
    }
  }
  return files;
}

/** Removes comments so commented-out imports are ignored (strings are left alone). */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const IMPORT_PATTERNS = [
  // import x from 'y'; import type { x } from 'y'; export * from 'y'; import 'y'
  /\b(?:import|export)\s+(?:type\s+)?(?:[\w*{}\s,$]*?\s*from\s*)?['"]([^'"\n]+)['"]/g,
  // import('y')
  /\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
  // require('y')
  /\brequire\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
];

/** Extracts static import specifiers. A regex scan, not a parser: template-literal imports are not seen. */
export function extractImports(code: string): string[] {
  const clean = stripComments(code);
  const found = new Set<string>();
  for (const pattern of IMPORT_PATTERNS) {
    for (const match of clean.matchAll(pattern)) found.add(match[1]!);
  }
  return [...found];
}

export function loadWorkspace(root: string): WorkspacePackage[] {
  return packageDirs(root, readWorkspaceGlobs(root)).map((abs) => {
    const manifest = JSON.parse(readFileSync(join(abs, 'package.json'), 'utf8')) as Record<
      string,
      unknown
    >;
    const dir = toPosix(relative(root, abs));
    const imports: ImportRef[] = [];
    for (const file of walk(abs)) {
      // Read directly rather than stat first (no check-then-read race); a symlink to a
      // directory or a file that went away is skipped.
      let text: string;
      try {
        text = readFileSync(file, 'utf8');
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === 'EISDIR' || code === 'ENOENT') continue;
        throw error;
      }
      const rel = toPosix(relative(root, file));
      const inSrc = rel.startsWith(`${dir}/src/`);
      const kind = inSrc && !DEV_FILE.test(rel) ? 'source' : 'dev';
      for (const specifier of extractImports(text)) {
        imports.push({ file: rel, specifier, kind });
      }
    }
    const deps = (key: string) => (manifest[key] ?? {}) as Record<string, string>;
    return {
      name: typeof manifest.name === 'string' ? manifest.name : dir,
      dir,
      dependencies: deps('dependencies'),
      devDependencies: deps('devDependencies'),
      peerDependencies: deps('peerDependencies'),
      optionalDependencies: deps('optionalDependencies'),
      imports,
    };
  });
}
