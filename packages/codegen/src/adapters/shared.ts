/**
 * What the React, Angular and Vue generators read from the manifest (TDD §15): names, the
 * properties an adapter forwards, the events it exposes and the types those reference.
 *
 * @module
 */
import type { ClassField } from 'custom-elements-manifest/schema.js';

import type { ComponentInfo, Manifest } from '../types.ts';

/** The inputs every adapter generator takes. */
export interface AdapterContext {
  manifest: Manifest;
  components: ComponentInfo[];
  /** The components package, for example `@heliumui/ui`. */
  uiPackage: string;
  /** Tag prefix stripped from names (`ui-input` → `Input`). Default `ui-`. */
  tagPrefix?: string;
}

export interface AdapterFile {
  /** Path relative to the adapter package. */
  path: string;
  content: string;
}

/** `ui-clear` → `UiClear`; `date-picker` → `DatePicker`. */
export const pascal = (kebab: string) =>
  kebab
    .split(/[-_]/)
    .filter(Boolean)
    .map((p) => p[0]!.toUpperCase() + p.slice(1))
    .join('');

/** `ui-clear` → `uiClear`. */
export const camel = (kebab: string) => {
  const p = pascal(kebab);
  return p[0]!.toLowerCase() + p.slice(1);
};

/** `ui-input` → `Input` (prefix stripped). */
export const baseName = (tag: string, prefix = 'ui-') =>
  pascal(tag.startsWith(prefix) ? tag.slice(prefix.length) : tag);

/** `input` → `onInput`, `ui-clear` → `onUiClear` (React and Vue listener props). */
export const eventProp = (event: string) => `on${pascal(event)}`;

/** Native events that adapters do not rename: frameworks bind them directly. */
export const NATIVE_EVENTS = new Set(['input', 'change']);

/** A property an adapter forwards to the element. */
export interface ForwardedProperty {
  name: string;
  /** TypeScript type as written in the manifest (`string`, `InputType`, `boolean`). */
  type: string;
  kind: 'boolean' | 'number' | 'string' | 'other';
  description: string;
}

function kindOf(type: string): ForwardedProperty['kind'] {
  const t = type
    .split('|')
    .map((part) => part.trim())
    .filter((part) => part !== 'undefined' && part !== 'null')
    .join(' | ');
  if (t === 'boolean') return 'boolean';
  if (t === 'number') return 'number';
  if (t === 'string') return 'string';
  return 'other';
}

/**
 * Public, writable instance fields (own and inherited from `FormAssociated`), in manifest order.
 * Read-only state (`form`, `validity`) and protected members are left out.
 */
export function forwardedProperties(c: ComponentInfo): ForwardedProperty[] {
  const out: ForwardedProperty[] = [];
  for (const m of c.declaration.members ?? []) {
    if (m.kind !== 'field') continue;
    const f = m as ClassField;
    if (f.static || f.readonly || (f.privacy && f.privacy !== 'public')) continue;
    if (f.name.startsWith('_') || f.name.startsWith('#')) continue;
    const type = f.type?.text ?? 'unknown';
    out.push({ name: f.name, type, kind: kindOf(type), description: f.description ?? '' });
  }
  return out;
}

export interface EventInfo {
  name: string;
  /** TypeScript type, `Event` when the manifest has none. */
  type: string;
  description: string;
}

export function eventsOf(c: ComponentInfo): EventInfo[] {
  const seen = new Set<string>();
  const out: EventInfo[] = [];
  for (const e of c.declaration.events ?? []) {
    if (!e.name || seen.has(e.name)) continue;
    seen.add(e.name);
    out.push({ name: e.name, type: e.type?.text ?? 'Event', description: e.description ?? '' });
  }
  return out.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

const GLOBAL_TYPE =
  /^(?:HTML\w*Element|SVG\w*Element|\w*Event|Event|Element|Node|Array|ReadonlyArray|Record|Partial|Readonly|Pick|Omit|Date|File|FileList|Blob|Map|Set|Promise|DOMRect|ValidityState|FormData)$/;

/**
 * Non-global type names an event type mentions (`CustomEvent<UiFooDetail>` → `UiFooDetail`).
 * Generators import them from the component's entry, which re-exports its class module, so a
 * detail type must be exported there.
 */
export function referencedTypes(c: ComponentInfo, types: string[]): string[] {
  const found = new Set<string>();
  for (const text of types) {
    // Skip property names in inline object types (`{ value: string }`).
    for (const [id] of text.replace(/\b\w+\??:/g, ' ').matchAll(/\b[A-Z][A-Za-z0-9_]*\b/g)) {
      if (id !== c.className && !GLOBAL_TYPE.test(id)) found.add(id);
    }
  }
  return [...found].sort();
}

/** One-line JSDoc, safe to embed. */
export const doc = (text: string, indent = '') =>
  text ? `${indent}/** ${text.replace(/\s+/g, ' ').replace(/\*\//g, '*\\/').trim()} */\n` : '';

/** The class's subpath in the components package: `@heliumui/ui/input`. */
export const entryOf = (ctx: AdapterContext, c: ComponentInfo) => `${ctx.uiPackage}/${c.dir}`;
