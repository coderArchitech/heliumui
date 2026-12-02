/**
 * Code samples for `<FrameworkTabs>` (TDD §22): the same element and args as plain HTML,
 * React (`@heliumui/react`), Angular (`@heliumui/angular`) and Vue (`@heliumui/vue`), following
 * the adapter shapes in TDD §15. Pure, so it is unit-tested in Node.
 *
 * @module
 */
import type { ElementDoc } from './manifest.ts';

export type Framework = 'html' | 'react' | 'angular' | 'vue';

export const FRAMEWORKS: readonly { id: Framework; label: string; language: string }[] = [
  { id: 'html', label: 'HTML', language: 'html' },
  { id: 'react', label: 'React', language: 'tsx' },
  { id: 'angular', label: 'Angular', language: 'html' },
  { id: 'vue', label: 'Vue', language: 'html' },
];

export interface CodeInput {
  tag: string;
  /** Component directory, for the `@heliumui/ui/<dir>` import. */
  dir: string;
  element: ElementDoc;
  /** Story args, keyed by attribute name or property name (`@wc-toolkit/storybook-helpers`). */
  args?: Record<string, unknown>;
  /** Default-slot content (plain text or markup). Falls back to the `default-slot` arg. */
  content?: string;
}

interface Attr {
  attribute: string;
  property: string;
  value: string | number | boolean;
}

const PACKAGE = '@heliumui';

/** `ui-date-picker` → `DatePicker`. */
export function pascalName(tag: string): string {
  return tag
    .replace(/^ui-/, '')
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
}

/** `ui-clear` → `UiClear`; `change` → `Change`. */
const eventPascal = (event: string) =>
  event
    .split('-')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');

const camel = (name: string) => name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

const escapeAttr = (v: string) =>
  v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** A manifest default (`'md'`, `false`, `0`) as a value, or undefined when it is not a literal. */
function literal(text: string | undefined): unknown {
  if (text === undefined) return undefined;
  const t = text.trim();
  if (t === 'true' || t === 'false') return t === 'true';
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  const quoted = /^(['"`])(.*)\1$/s.exec(t);
  return quoted ? quoted[2] : undefined;
}

/** Attributes whose arg differs from the default, in manifest order. */
export function attributesFrom(element: ElementDoc, args: Record<string, unknown> = {}): Attr[] {
  const out: Attr[] = [];
  for (const attr of element.attributes ?? []) {
    const property = attr.fieldName ?? camel(attr.name);
    const raw = attr.name in args ? args[attr.name] : args[property];
    if (raw === undefined || raw === null || raw === '' || raw === false) continue;
    if (typeof raw !== 'string' && typeof raw !== 'number' && typeof raw !== 'boolean') continue;
    const fallback =
      literal(attr.default) ?? literal(element.members?.find((m) => m.name === property)?.default);
    if (raw === fallback) continue;
    out.push({ attribute: attr.name, property, value: raw });
  }
  return out;
}

function contentOf(input: CodeInput): string {
  const fromArgs = input.args?.['default-slot'];
  return (input.content ?? (typeof fromArgs === 'string' ? fromArgs : '')).trim();
}

/** The model property is bound by the framework, so it is not repeated as a static attribute. */
function withoutModel(attrs: Attr[], element: ElementDoc): Attr[] {
  return element.model ? attrs.filter((a) => a.property !== element.model!.property) : attrs;
}

const close = (open: string, tag: string, content: string, selfClose: boolean) =>
  content ? `${open}>${content}</${tag}>` : selfClose ? `${open} />` : `${open}></${tag}>`;

const indent = (text: string, spaces: number) =>
  text
    .split('\n')
    .map((line) => ' '.repeat(spaces) + line)
    .join('\n');

/** A JSX element; more than two props go one per line. */
function jsxElement(name: string, props: string[], content: string): string {
  if (props.length <= 2)
    return close(`<${name}${props.map((p) => ` ${p}`).join('')}`, name, content, true);
  const open = `<${name}\n${props.map((p) => `  ${p}`).join('\n')}\n`;
  return content ? `${open}>\n  ${content}\n</${name}>` : `${open}/>`;
}

export function htmlCode(input: CodeInput): string {
  const attrs = attributesFrom(input.element, input.args)
    .map((a) =>
      a.value === true ? ` ${a.attribute}` : ` ${a.attribute}="${escapeAttr(String(a.value))}"`,
    )
    .join('');
  const markup = close(`<${input.tag}${attrs}`, input.tag, contentOf(input), false);
  return [
    '<script type="module">',
    `  import '${PACKAGE}/ui/${input.dir}';`,
    '</script>',
    '',
    markup,
  ].join('\n');
}

export function reactCode(input: CodeInput): string {
  const { element } = input;
  const name = pascalName(input.tag);
  const props = withoutModel(attributesFrom(element, input.args), element).map((a) =>
    a.value === true
      ? a.property
      : typeof a.value === 'number'
        ? `${a.property}={${a.value}}`
        : `${a.property}="${escapeAttr(String(a.value))}"`,
  );
  const lines = [`import { ${name} } from '${PACKAGE}/react';`];
  const model = element.model;
  if (model) {
    lines.unshift(`import { useState } from 'react';`);
    props.push(
      `${model.property}={${model.property}}`,
      `on${eventPascal(model.event)}={(e) => set${pascalName(model.property)}(e.currentTarget.${model.property})}`,
    );
  }
  const jsx = indent(jsxElement(name, props, contentOf(input)), 4);
  const body = model
    ? [
        `  const [${model.property}, set${pascalName(model.property)}] = useState(${JSON.stringify(input.args?.[model.property] ?? '')});`,
        `  return (\n${jsx}\n  );`,
      ]
    : [`  return (\n${jsx}\n  );`];
  return [...lines, '', 'export function Example() {', ...body, '}'].join('\n');
}

export function angularCode(input: CodeInput): string {
  const { element } = input;
  const component = `Ui${pascalName(input.tag)}Component`;
  const attrs = withoutModel(attributesFrom(element, input.args), element).map((a) =>
    a.value === true
      ? a.attribute
      : typeof a.value === 'number'
        ? `[${a.property}]="${a.value}"`
        : `${a.attribute}="${escapeAttr(String(a.value))}"`,
  );
  const imports = [component];
  if (element.model) {
    attrs.push(`[(ngModel)]="${element.model.property}"`);
    imports.push('FormsModule');
  }
  const markup = close(
    `<${input.tag}${attrs.map((a) => ` ${a}`).join('')}`,
    input.tag,
    contentOf(input),
    false,
  );
  return [
    `<!-- Component imports: ${imports.join(', ')} (${element.model ? `'${PACKAGE}/angular', '@angular/forms'` : `'${PACKAGE}/angular'`}) -->`,
    markup,
  ].join('\n');
}

export function vueCode(input: CodeInput): string {
  const { element } = input;
  const attrs = withoutModel(attributesFrom(element, input.args), element).map((a) =>
    a.value === true
      ? a.attribute
      : typeof a.value === 'number'
        ? `:${a.attribute}="${a.value}"`
        : `${a.attribute}="${escapeAttr(String(a.value))}"`,
  );
  const content = contentOf(input);
  if (element.model) {
    // Form controls use the generated wrapper, so v-model works (TDD §15).
    const name = `Ui${pascalName(input.tag)}`;
    const markup = close(
      `<${name} v-model="${element.model.property}"${attrs.map((a) => ` ${a}`).join('')}`,
      name,
      content,
      true,
    );
    return [
      '<script setup lang="ts">',
      `import { ref } from 'vue';`,
      `import { ${name} } from '${PACKAGE}/vue';`,
      `const ${element.model.property} = ref(${JSON.stringify(input.args?.[element.model.property] ?? '')});`,
      '</script>',
      '',
      '<template>',
      `  ${markup}`,
      '</template>',
    ].join('\n');
  }
  // Other elements are used natively; the app marks ui-* as custom elements (TDD §15).
  const markup = close(
    `<${input.tag}${attrs.map((a) => ` ${a}`).join('')}`,
    input.tag,
    content,
    false,
  );
  return [
    '<script setup lang="ts">',
    `import '${PACKAGE}/ui/${input.dir}';`,
    '</script>',
    '',
    '<template>',
    `  ${markup}`,
    '</template>',
  ].join('\n');
}

export function frameworkCode(input: CodeInput): Record<Framework, string> {
  return {
    html: htmlCode(input),
    react: reactCode(input),
    angular: angularCode(input),
    vue: vueCode(input),
  };
}
