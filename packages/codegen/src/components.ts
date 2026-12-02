/**
 * The component list every generator works from: one entry per `define()` call, sorted by tag.
 *
 * @module
 */
import { elementsOf } from './completeness.ts';
import type { ComponentInfo, ElementDoc, Manifest } from './types.ts';

/** `src/button/button.ts` → `button/button` (the `dist/` path without extension). */
export function distStem(sourceModule: string): string {
  return sourceModule.replace(/^src\//, '').replace(/\.[cm]?[jt]sx?$/, '');
}

const DEFINE_MODULE = /^src\/([a-z][a-z0-9-]*)\/define\.ts$/;

export function componentsOf(manifest: Manifest): ComponentInfo[] {
  const byClass = new Map<string, { module: string; element: ElementDoc }>();
  for (const entry of elementsOf(manifest)) {
    byClass.set(`${entry.module}#${entry.element.name}`, entry);
  }
  const out: ComponentInfo[] = [];
  for (const mod of manifest.modules) {
    for (const exp of mod.exports ?? []) {
      if (exp.kind !== 'custom-element-definition') continue;
      const classModule = exp.declaration.module ?? mod.path;
      const found = byClass.get(`${classModule}#${exp.declaration.name}`);
      if (!found) continue; // not one of ours (a package import), or not a documented element
      const match = DEFINE_MODULE.exec(mod.path);
      if (!match) {
        throw new Error(
          `codegen: <${exp.name}> is defined in ${mod.path}; define elements in src/<name>/define.ts (TDD §5).`,
        );
      }
      out.push({
        tag: exp.name,
        className: exp.declaration.name,
        dir: match[1]!,
        classModule,
        defineModule: mod.path,
        declaration: found.element,
      });
    }
  }
  return out.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));
}

/** Component directories (one entry point each), sorted, with the components each defines. */
export function entryPointsOf(components: ComponentInfo[]): Map<string, ComponentInfo[]> {
  const dirs = new Map<string, ComponentInfo[]>();
  for (const c of [...components].sort((a, b) => (a.dir < b.dir ? -1 : a.dir > b.dir ? 1 : 0))) {
    dirs.set(c.dir, [...(dirs.get(c.dir) ?? []), c]);
  }
  return dirs;
}
