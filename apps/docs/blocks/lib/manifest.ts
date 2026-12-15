/**
 * Custom Elements Manifest helpers for the doc blocks and the MDX check (TDD §14, §22). Pure
 * functions over the manifest JSON; the fields added by the `heliumui-tags` codegen plugin
 * (`status`, `size`, `model`, `keyboardMap`, …) are typed here structurally, so the docs app
 * does not depend on the codegen package.
 *
 * @module
 */

export interface TypeDoc {
  text: string;
}

export interface MemberDoc {
  kind: 'field' | 'method';
  name: string;
  privacy?: 'public' | 'private' | 'protected';
  static?: boolean;
  readonly?: boolean;
  type?: TypeDoc;
  default?: string;
  description?: string;
  summary?: string;
  attribute?: string;
  reflects?: boolean;
  deprecated?: boolean | string;
  parameters?: { name: string; type?: TypeDoc; optional?: boolean; description?: string }[];
  return?: { type?: TypeDoc; description?: string };
}

export interface AttributeDoc {
  name: string;
  fieldName?: string;
  type?: TypeDoc;
  default?: string;
  description?: string;
  summary?: string;
}

export interface EventDoc {
  name: string;
  type?: TypeDoc;
  description?: string;
  summary?: string;
}

export interface NamedDoc {
  name: string;
  description?: string;
  summary?: string;
  default?: string;
  syntax?: string;
}

export interface KeyboardEntry {
  keys: readonly string[];
  action: string;
}

export interface ElementDoc {
  kind: string;
  name: string;
  tagName?: string;
  customElement?: boolean;
  description?: string;
  summary?: string;
  members?: MemberDoc[];
  attributes?: AttributeDoc[];
  events?: EventDoc[];
  slots?: NamedDoc[];
  cssParts?: NamedDoc[];
  cssProperties?: NamedDoc[];
  cssStates?: NamedDoc[];
  status?: string;
  since?: string;
  size?: string;
  /** `@ssr full|shell|client` (TDD §18). */
  ssr?: string;
  model?: { property: string; event: string };
  keyboardMap?: { name: string; module: string; entries: KeyboardEntry[] };
}

export interface ManifestLike {
  modules: { path: string; declarations?: { kind: string; name: string }[] }[];
}

export interface ElementInfo {
  tag: string;
  /** Component directory under `src/`, for example `button` (the docs page is `docs/button.mdx`). */
  dir: string;
  module: string;
  element: ElementDoc;
}

/** `src/date-picker/date-picker.ts` → `date-picker`; a module directly in `src/` → its stem. */
export function dirOf(modulePath: string): string {
  const parts = modulePath.replace(/^\.?\/?src\//, '').split('/');
  return parts.length > 1 ? parts[0]! : parts[0]!.replace(/\.[cm]?[jt]s$/, '');
}

/** Every custom element with a tag, in manifest order. */
export function elementsOf(manifest: ManifestLike): ElementInfo[] {
  const out: ElementInfo[] = [];
  for (const mod of manifest.modules) {
    for (const decl of mod.declarations ?? []) {
      const element = decl as ElementDoc;
      if (decl.kind === 'class' && element.customElement && element.tagName) {
        out.push({ tag: element.tagName, dir: dirOf(mod.path), module: mod.path, element });
      }
    }
  }
  return out;
}

export function findElement(manifest: ManifestLike, tag: string): ElementInfo | undefined {
  return elementsOf(manifest).find((e) => e.tag === tag);
}

/** Public API members as the docs show them: no private, protected, static, `_` or `#` names. */
export function isPublicMember(member: MemberDoc): boolean {
  return (
    (member.privacy === undefined || member.privacy === 'public') &&
    !member.static &&
    !member.name.startsWith('_') &&
    !member.name.startsWith('#')
  );
}

export const describe = (doc: { description?: string; summary?: string }): string =>
  (doc.summary || doc.description || '').trim();
