/**
 * Compares the public API of two Custom Elements Manifests and classifies each change by the
 * minimum semver bump it needs (TDD §24, PRD "Versioning and deprecation").
 *
 * | Change | Bump |
 * | --- | --- |
 * | Removed tag, property, attribute, event, slot, part, CSS property, CSS state or method | major |
 * | Changed type that narrows accepted values; changed default; property became read-only | major |
 * | New tag, property, attribute, event, slot, part, CSS property, state or method; widened type; new deprecation | minor |
 * | Description, summary, status or `@since` change | patch |
 *
 * A rename shows up as a removal plus an addition, so it is major. Only custom element
 * declarations with a `tagName` are compared; private, protected, `#private` and static members
 * are not public API.
 *
 * @module
 */

export type Bump = 'major' | 'minor' | 'patch';
/** `none`: the two manifests have the same public API and docs. */
export type BumpOrNone = Bump | 'none';

export const BUMP_ORDER: readonly BumpOrNone[] = ['none', 'patch', 'minor', 'major'];

/** The highest of the given bumps. */
export function maxBump(...bumps: BumpOrNone[]): BumpOrNone {
  return bumps.reduce<BumpOrNone>(
    (a, b) => (BUMP_ORDER.indexOf(b) > BUMP_ORDER.indexOf(a) ? b : a),
    'none',
  );
}

/** The parts of an element's API that the diff compares. */
export type ApiKind =
  | 'tag'
  | 'property'
  | 'attribute'
  | 'event'
  | 'slot'
  | 'part'
  | 'css-property'
  | 'css-state'
  | 'method';

export interface ApiChange {
  bump: Bump;
  tag: string;
  kind: ApiKind;
  /** Member name; for `tag` changes, the tag. The default slot is `(default)`. */
  name: string;
  /** Human-readable explanation, e.g. `type narrowed from "a" | "b" to "a"`. */
  message: string;
}

export interface DiffResult {
  changes: ApiChange[];
  bump: BumpOrNone;
}

// Minimal manifest shape (custom-elements-manifest schema 2.x). Kept local so the tool has no
// dependencies and accepts manifests from any analyzer version.
interface Type {
  text: string;
}
interface Documented {
  name: string;
  summary?: string;
  description?: string;
  deprecated?: boolean | string;
}
interface Member extends Documented {
  kind: 'field' | 'method';
  type?: Type;
  default?: string;
  readonly?: boolean;
  static?: boolean;
  privacy?: 'public' | 'private' | 'protected';
  attribute?: string;
  reflects?: boolean;
  parameters?: Array<{ name: string; type?: Type; optional?: boolean; rest?: boolean }>;
  return?: { type?: Type };
}
interface Attribute extends Documented {
  type?: Type;
  default?: string;
  fieldName?: string;
}
interface CssProperty extends Documented {
  syntax?: string;
  default?: string;
}
interface Declaration extends Omit<Documented, 'name'> {
  kind: string;
  name: string;
  customElement?: boolean;
  tagName?: string;
  members?: Member[];
  attributes?: Attribute[];
  events?: Array<Documented & { type?: Type }>;
  slots?: Documented[];
  cssParts?: Documented[];
  cssProperties?: CssProperty[];
  cssStates?: Documented[];
  // heliumui-tags plugin fields (packages/codegen)
  status?: string;
  since?: string;
  model?: { property: string; event: string };
}
export interface Manifest {
  schemaVersion?: string;
  modules?: Array<{ path?: string; declarations?: Declaration[] }>;
}

/** Custom elements by tag. When a tag is declared twice the first declaration wins. */
export function elementsByTag(manifest: Manifest): Map<string, Declaration> {
  const out = new Map<string, Declaration>();
  for (const mod of manifest.modules ?? []) {
    for (const decl of mod.declarations ?? []) {
      if (decl.customElement && decl.tagName && !out.has(decl.tagName)) out.set(decl.tagName, decl);
    }
  }
  return out;
}

const isPublic = (m: Member) =>
  !m.static && (m.privacy ?? 'public') === 'public' && !m.name.startsWith('#');

const byName = <T extends { name: string }>(
  items: readonly T[] | undefined,
  rename = (n: string) => n,
) => new Map((items ?? []).map((item) => [rename(item.name), item]));

/**
 * Top-level members of a union type, normalised (whitespace collapsed, quotes unified), or
 * `null` when the text is not a plain union (generics, object types and functions are compared
 * as whole strings).
 */
export function unionMembers(text: string): string[] | null {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  let quote = '';
  for (const ch of text) {
    if (quote) {
      current += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      current += ch;
      continue;
    }
    if ('<({['.includes(ch)) depth++;
    if ('>)}]'.includes(ch)) depth--;
    if (ch === '|' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  const normalised = parts.map((p) => normaliseType(p)).filter((p) => p !== '');
  return normalised.length > 0 ? normalised : null;
}

/** Collapses whitespace and turns `"x"` into `'x'`, so formatting changes are not API changes. */
export function normaliseType(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/"([^"'\\]*)"/g, "'$1'");
}

/**
 * Classifies a type change for a value the consumer passes in (property, attribute, CSS
 * property syntax). A widened union (every old member still accepted) is minor; anything else
 * may reject values that used to work, so it is major. `undefined` means no change.
 */
export function classifyInputType(
  before: string | undefined,
  after: string | undefined,
): { bump: Bump; message: string } | undefined {
  const a = before === undefined ? undefined : normaliseType(before);
  const b = after === undefined ? undefined : normaliseType(after);
  if (a === b) return undefined;
  if (a === undefined) return { bump: 'minor', message: `type documented as \`${b}\`` };
  if (b === undefined) return { bump: 'major', message: `type \`${a}\` removed from the manifest` };
  const ua = unionMembers(a);
  const ub = unionMembers(b);
  if (ua && ub) {
    const setA = new Set(ua);
    const setB = new Set(ub);
    if (setA.size === setB.size && ua.every((m) => setB.has(m))) return undefined; // reordered
    if (ua.every((m) => setB.has(m))) {
      return { bump: 'minor', message: `type widened from \`${a}\` to \`${b}\`` };
    }
  }
  return { bump: 'major', message: `type changed from \`${a}\` to \`${b}\`` };
}

/**
 * Classifies a type change for a value the library hands out (event detail, method return).
 * Any change can break a consumer that reads it, so every change is major.
 */
function classifyOutputType(before: string | undefined, after: string | undefined) {
  const a = before === undefined ? undefined : normaliseType(before);
  const b = after === undefined ? undefined : normaliseType(after);
  if (a === b) return undefined;
  if (a === undefined) return { bump: 'minor' as const, message: `type documented as \`${b}\`` };
  return { bump: 'major' as const, message: `type changed from \`${a}\` to \`${b ?? '(none)'}\`` };
}

const signature = (m: Member) =>
  `(${(m.parameters ?? [])
    .map(
      (p) =>
        `${p.rest ? '...' : ''}${p.name}${p.optional ? '?' : ''}: ${normaliseType(p.type?.text ?? 'unknown')}`,
    )
    .join(', ')}) => ${normaliseType(m.return?.type?.text ?? 'void')}`;

const docText = (d: { summary?: string; description?: string }) =>
  `${d.summary ?? ''}\n${d.description ?? ''}`.trim();

/** Compares two manifests and returns every public API change with its minimum bump. */
export function diffManifests(base: Manifest, head: Manifest): DiffResult {
  const changes: ApiChange[] = [];
  const before = elementsByTag(base);
  const after = elementsByTag(head);

  for (const [tag] of before) {
    if (!after.has(tag)) {
      changes.push({ bump: 'major', tag, kind: 'tag', name: tag, message: 'component removed' });
    }
  }
  for (const [tag, decl] of after) {
    const old = before.get(tag);
    if (!old) {
      changes.push({ bump: 'minor', tag, kind: 'tag', name: tag, message: 'component added' });
      continue;
    }
    changes.push(...diffElement(tag, old, decl));
  }

  const order = (c: ApiChange) => -BUMP_ORDER.indexOf(c.bump);
  changes.sort(
    (a, b) =>
      order(a) - order(b) ||
      a.tag.localeCompare(b.tag) ||
      a.kind.localeCompare(b.kind) ||
      a.name.localeCompare(b.name),
  );
  return { changes, bump: maxBump(...changes.map((c) => c.bump)) };
}

function diffElement(tag: string, a: Declaration, b: Declaration): ApiChange[] {
  const changes: ApiChange[] = [];
  const add = (bump: Bump, kind: ApiKind, name: string, message: string) =>
    changes.push({ bump, tag, kind, name, message });

  // Element-level metadata.
  if (docText(a) !== docText(b)) add('patch', 'tag', tag, 'description changed');
  if ((a.status ?? '') !== (b.status ?? '')) {
    add(
      'patch',
      'tag',
      tag,
      `status changed from ${a.status ?? '(none)'} to ${b.status ?? '(none)'}`,
    );
  }
  if ((a.since ?? '') !== (b.since ?? '')) add('patch', 'tag', tag, '`@since` changed');
  diffDeprecation(a, b, (bump, message) => add(bump, 'tag', tag, message));
  const model = (d: Declaration) => (d.model ? `${d.model.property}/${d.model.event}` : '');
  if (model(a) !== model(b)) {
    add(
      model(a) ? 'major' : 'minor',
      'tag',
      tag,
      model(a)
        ? `\`@model\` changed from ${model(a) || '(none)'} to ${model(b) || '(none)'}`
        : `\`@model\` added (${model(b)})`,
    );
  }

  // Properties.
  const fields = (d: Declaration) =>
    byName((d.members ?? []).filter((m) => m.kind === 'field' && isPublic(m)));
  compareNamed(fields(a), fields(b), 'property', add, (x, y, report) => {
    const type = classifyInputType(x.type?.text, y.type?.text);
    if (type) report(type.bump, type.message);
    if ((x.default ?? '') !== (y.default ?? '')) {
      report(
        'major',
        `default changed from \`${x.default ?? '(none)'}\` to \`${y.default ?? '(none)'}\``,
      );
    }
    if (!x.readonly && y.readonly) report('major', 'became read-only');
    if (x.readonly && !y.readonly) report('minor', 'became writable');
    if ((x.attribute ?? '') !== (y.attribute ?? '')) {
      report(
        x.attribute ? 'major' : 'minor',
        `attribute changed from \`${x.attribute ?? '(none)'}\` to \`${y.attribute ?? '(none)'}\``,
      );
    }
    if (!!x.reflects !== !!y.reflects) {
      report(
        x.reflects ? 'major' : 'minor',
        y.reflects ? 'now reflects to its attribute' : 'no longer reflects to its attribute',
      );
    }
  });

  // Methods.
  const methods = (d: Declaration) =>
    byName((d.members ?? []).filter((m) => m.kind === 'method' && isPublic(m)));
  compareNamed(methods(a), methods(b), 'method', add, (x, y, report) => {
    const sx = signature(x);
    const sy = signature(y);
    if (sx !== sy) report('major', `signature changed from \`${sx}\` to \`${sy}\``);
  });

  // Attributes.
  compareNamed(byName(a.attributes), byName(b.attributes), 'attribute', add, (x, y, report) => {
    const type = classifyInputType(x.type?.text, y.type?.text);
    if (type) report(type.bump, type.message);
    if ((x.default ?? '') !== (y.default ?? '')) {
      report(
        'major',
        `default changed from \`${x.default ?? '(none)'}\` to \`${y.default ?? '(none)'}\``,
      );
    }
    if ((x.fieldName ?? '') !== (y.fieldName ?? '')) {
      report(
        x.fieldName ? 'major' : 'minor',
        `property changed from \`${x.fieldName ?? '(none)'}\` to \`${y.fieldName ?? '(none)'}\``,
      );
    }
  });

  // Events.
  compareNamed(byName(a.events), byName(b.events), 'event', add, (x, y, report) => {
    const type = classifyOutputType(x.type?.text, y.type?.text);
    if (type) report(type.bump, type.message);
  });

  // Slots, parts, states: names only.
  const slotName = (n: string) => n || '(default)';
  compareNamed(byName(a.slots, slotName), byName(b.slots, slotName), 'slot', add);
  compareNamed(byName(a.cssParts), byName(b.cssParts), 'part', add);
  compareNamed(byName(a.cssStates), byName(b.cssStates), 'css-state', add);

  // CSS custom properties.
  compareNamed(
    byName(a.cssProperties),
    byName(b.cssProperties),
    'css-property',
    add,
    (x, y, report) => {
      const syntax = classifyInputType(x.syntax, y.syntax);
      if (syntax) report(syntax.bump, syntax.message.replace('type', 'syntax'));
      if ((x.default ?? '') !== (y.default ?? '')) {
        report(
          'major',
          `default changed from \`${x.default ?? '(none)'}\` to \`${y.default ?? '(none)'}\``,
        );
      }
    },
  );

  return changes;
}

type Report = (bump: Bump, message: string) => void;

function diffDeprecation(a: Documented | Declaration, b: Documented | Declaration, report: Report) {
  const da = a.deprecated !== undefined && a.deprecated !== false;
  const db = b.deprecated !== undefined && b.deprecated !== false;
  if (!da && db) report('minor', 'deprecated');
  else if (da && !db) report('minor', 'no longer deprecated');
  else if (da && db && a.deprecated !== b.deprecated) report('patch', 'deprecation note changed');
}

function compareNamed<T extends Documented>(
  before: Map<string, T>,
  after: Map<string, T>,
  kind: ApiKind,
  add: (bump: Bump, kind: ApiKind, name: string, message: string) => void,
  compare?: (a: T, b: T, report: Report) => void,
): void {
  for (const name of before.keys()) {
    if (!after.has(name)) add('major', kind, name, 'removed');
  }
  for (const [name, item] of after) {
    const old = before.get(name);
    if (!old) {
      add('minor', kind, name, 'added');
      continue;
    }
    const report: Report = (bump, message) => add(bump, kind, name, message);
    compare?.(old, item, report);
    diffDeprecation(old, item, report);
    if (docText(old) !== docText(item)) report('patch', 'description changed');
  }
}
