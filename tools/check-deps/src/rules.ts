/**
 * Package dependency rules from TDD §4. Pure functions over a workspace snapshot so they
 * can be tested without touching the file system (see `workspace.ts` for the loader).
 */
import { posix } from 'node:path';

export interface ImportRef {
  /** File path relative to the workspace root, POSIX separators. */
  file: string;
  specifier: string;
  /** `source` = shipped code under `src/`; `dev` = tests, stories, configs. */
  kind: 'source' | 'dev';
}

export interface WorkspacePackage {
  name: string;
  /** Directory relative to the workspace root, POSIX separators, e.g. `packages/core`. */
  dir: string;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  peerDependencies: Record<string, string>;
  optionalDependencies: Record<string, string>;
  imports: ImportRef[];
}

export interface Violation {
  rule: string;
  package: string;
  message: string;
}

export const CORE = '@heliumui/core';
export const UI = '@heliumui/ui';
export const TOKENS = '@heliumui/tokens';
export const ICONS = '@heliumui/icons';

/**
 * Tool packages that packages and apps may use from dev files only: listed in
 * `devDependencies` and imported from dev files (tests, stories, configs), never from shipped
 * code. TDD §21 puts the shared `fixture()` / `testKeyboardMap()` helpers in `tools/test`;
 * `minify-css` is the Vite plugin the core and components build configs run (R-10).
 */
export const DEV_TOOLS: readonly string[] = ['test-utils', 'minify-css'];

/** Adapter package → the framework packages it must take as peer dependencies. */
export const ADAPTERS: Record<string, string[]> = {
  '@heliumui/react': ['react'],
  '@heliumui/angular': ['@angular/core'],
  '@heliumui/vue': ['vue'],
};

const DEP_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
] as const;

/** `@scope/name/deep/path` → `@scope/name`; `lit/decorators.js` → `lit`. */
export function packageRoot(specifier: string): string {
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]!;
}

export function isRelative(specifier: string): boolean {
  return specifier === '.' || specifier === '..' || /^\.\.?\//.test(specifier);
}

/** `#name` subpath imports resolve through the package's own `imports` field. */
export function isSubpathImport(specifier: string): boolean {
  return specifier.startsWith('#');
}

/** Specifiers with a URL-like scheme (`virtual:`, `https:`) are not packages. */
function isScheme(specifier: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(specifier) && !specifier.startsWith('node:');
}

type Area = 'packages' | 'apps' | 'tools' | 'other';

function areaOf(dir: string): Area {
  const top = dir.split('/')[0];
  return top === 'packages' || top === 'apps' || top === 'tools' ? top : 'other';
}

/** May code in `from` depend on or import code in `to`? */
function areaAllowed(from: Area, to: Area): boolean {
  if (to === 'apps') return false; // nothing depends on an app
  if (to === 'tools') return from === 'tools'; // tools may share code; packages and apps may not
  return true;
}

function within(dir: string, file: string): boolean {
  return file === dir || file.startsWith(`${dir}/`);
}

function checkAllowedList(
  pkg: WorkspacePackage,
  field: 'dependencies' | 'peerDependencies' | 'optionalDependencies',
  allowed: readonly string[],
  out: Violation[],
  rule: string,
): void {
  for (const dep of Object.keys(pkg[field])) {
    if (!allowed.includes(dep)) {
      out.push({
        rule,
        package: pkg.name,
        message: `"${dep}" is not allowed in ${field} (allowed: ${allowed.join(', ') || 'none'}).`,
      });
    }
  }
}

function checkSourceImports(
  pkg: WorkspacePackage,
  allowedRoots: readonly string[],
  out: Violation[],
  rule: string,
): void {
  for (const ref of pkg.imports) {
    if (ref.kind !== 'source' || isRelative(ref.specifier) || isScheme(ref.specifier)) continue;
    if (isSubpathImport(ref.specifier)) continue;
    const root = packageRoot(ref.specifier);
    if (root !== pkg.name && !allowedRoots.includes(root)) {
      out.push({
        rule,
        package: pkg.name,
        message: `${ref.file} imports "${ref.specifier}"; shipped code may import only ${allowedRoots.join(', ')}.`,
      });
    }
  }
}

/** `@heliumui/core` depends only on `lit`. */
function coreRules(pkg: WorkspacePackage, out: Violation[]): void {
  const rule = 'core-only-lit';
  checkAllowedList(pkg, 'dependencies', ['lit'], out, rule);
  checkAllowedList(pkg, 'peerDependencies', [], out, rule);
  checkAllowedList(pkg, 'optionalDependencies', [], out, rule);
  checkSourceImports(pkg, ['lit'], out, rule);
}

/** `@heliumui/ui` depends on `lit` and core; tokens and icons are peers. */
function uiRules(pkg: WorkspacePackage, out: Violation[]): void {
  const rule = 'ui-dependencies';
  checkAllowedList(pkg, 'dependencies', ['lit', CORE], out, rule);
  checkAllowedList(pkg, 'peerDependencies', [TOKENS, ICONS], out, rule);
  checkAllowedList(pkg, 'optionalDependencies', [], out, rule);
  for (const required of ['lit', CORE]) {
    if (!(required in pkg.dependencies)) {
      out.push({ rule, package: pkg.name, message: `must list "${required}" in dependencies.` });
    }
  }
  checkSourceImports(pkg, ['lit', CORE, TOKENS, ICONS], out, rule);
}

/** Adapters depend on `@heliumui/ui` and take their framework as a peer dependency. */
function adapterRules(pkg: WorkspacePackage, frameworks: string[], out: Violation[]): void {
  const rule = 'adapter-dependencies';
  if (!(UI in pkg.dependencies)) {
    out.push({ rule, package: pkg.name, message: `must list "${UI}" in dependencies.` });
  }
  for (const fw of frameworks) {
    if (fw in pkg.dependencies) {
      out.push({
        rule,
        package: pkg.name,
        message: `"${fw}" must be a peer dependency, not a dependency.`,
      });
    }
    if (!(fw in pkg.peerDependencies)) {
      out.push({ rule, package: pkg.name, message: `must list "${fw}" in peerDependencies.` });
    }
  }
}

/**
 * Nothing depends on apps; only tools depend on tools (except the test helpers in
 * {@link DEV_TOOLS}, from dev files); no relative imports across packages.
 */
function boundaryRules(
  pkg: WorkspacePackage,
  byName: Map<string, WorkspacePackage>,
  out: Violation[],
): void {
  const rule = 'no-apps-or-tools';
  const from = areaOf(pkg.dir);

  for (const field of DEP_FIELDS) {
    for (const dep of Object.keys(pkg[field])) {
      const target = byName.get(dep);
      if (field === 'devDependencies' && DEV_TOOLS.includes(dep)) continue;
      if (target && !areaAllowed(from, areaOf(target.dir))) {
        out.push({
          rule,
          package: pkg.name,
          message: `${field} lists "${dep}" from ${target.dir}.`,
        });
      }
    }
  }

  for (const ref of pkg.imports) {
    if (isRelative(ref.specifier)) {
      const resolved = posix.normalize(posix.join(posix.dirname(ref.file), ref.specifier));
      if (within(pkg.dir, resolved)) continue;
      const targetArea = areaOf(resolved);
      if (!areaAllowed(from, targetArea)) {
        out.push({
          rule,
          package: pkg.name,
          message: `${ref.file} imports "${ref.specifier}" from ${targetArea}/.`,
        });
      } else if (from === 'packages') {
        out.push({
          rule: 'no-relative-cross-package',
          package: pkg.name,
          message: `${ref.file} imports "${ref.specifier}" outside its package; import the package by name.`,
        });
      }
      continue;
    }
    if (isScheme(ref.specifier) || isSubpathImport(ref.specifier)) continue;
    const target = byName.get(packageRoot(ref.specifier));
    if (ref.kind === 'dev' && target && DEV_TOOLS.includes(target.name)) continue;
    if (target && target !== pkg && !areaAllowed(from, areaOf(target.dir))) {
      out.push({
        rule,
        package: pkg.name,
        message: `${ref.file} imports "${ref.specifier}" from ${target.dir}.`,
      });
    }
  }
}

/** Every cycle in the workspace dependency graph (all dependency fields), each reported once. */
export function findCycles(packages: WorkspacePackage[]): string[][] {
  const names = new Set(packages.map((p) => p.name));
  const edges = new Map<string, string[]>();
  for (const p of packages) {
    const deps = new Set<string>();
    for (const field of DEP_FIELDS) {
      for (const dep of Object.keys(p[field])) if (names.has(dep) && dep !== p.name) deps.add(dep);
    }
    edges.set(p.name, [...deps].sort());
  }

  // Tarjan's strongly connected components; any component with more than one node is a cycle.
  let index = 0;
  const stack: string[] = [];
  const onStack = new Set<string>();
  const idx = new Map<string, number>();
  const low = new Map<string, number>();
  const cycles: string[][] = [];

  const visit = (v: string): void => {
    idx.set(v, index);
    low.set(v, index);
    index++;
    stack.push(v);
    onStack.add(v);
    for (const w of edges.get(v) ?? []) {
      if (!idx.has(w)) {
        visit(w);
        low.set(v, Math.min(low.get(v)!, low.get(w)!));
      } else if (onStack.has(w)) {
        low.set(v, Math.min(low.get(v)!, idx.get(w)!));
      }
    }
    if (low.get(v) === idx.get(v)) {
      const component: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack.delete(w);
        component.push(w);
      } while (w !== v);
      if (component.length > 1) cycles.push(component.sort());
    }
  };

  for (const name of [...edges.keys()].sort()) if (!idx.has(name)) visit(name);
  return cycles;
}

/** Package depending on itself (direct self-reference) is also a cycle. */
function selfDependency(pkg: WorkspacePackage, out: Violation[]): void {
  for (const field of DEP_FIELDS) {
    if (pkg.name in pkg[field]) {
      out.push({ rule: 'no-cycles', package: pkg.name, message: `lists itself in ${field}.` });
    }
  }
}

export function checkWorkspace(packages: WorkspacePackage[]): Violation[] {
  const out: Violation[] = [];
  const byName = new Map(packages.map((p) => [p.name, p]));

  for (const pkg of packages) {
    if (pkg.name === CORE) coreRules(pkg, out);
    else if (pkg.name === UI) uiRules(pkg, out);
    else if (pkg.name in ADAPTERS) adapterRules(pkg, ADAPTERS[pkg.name]!, out);
    boundaryRules(pkg, byName, out);
    selfDependency(pkg, out);
  }

  for (const cycle of findCycles(packages)) {
    out.push({
      rule: 'no-cycles',
      package: cycle[0]!,
      message: `dependency cycle: ${cycle.join(' <-> ')}.`,
    });
  }
  return out;
}
