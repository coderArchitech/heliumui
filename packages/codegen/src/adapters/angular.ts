/**
 * Angular adapter generator (TDD §15): a standalone proxy directive per element whose selector
 * is the element's own tag (any directive on the tag is enough for Angular to accept it without
 * `CUSTOM_ELEMENTS_SCHEMA`, and a directive costs about half of a component), one `ControlValueAccessor` family per `@model` signature, and a
 * `UiModule` for NgModule apps.
 *
 * Inputs are listed once, in the decorator's `inputs`, and forwarded by `proxyInputs()` from
 * `src/proxy.ts` (which also coerces boolean and number attribute strings, using the Lit
 * element's own property declarations); no signal inputs, so the
 * package works from Angular 17 (TDD §29 default). The TDD's one setter per input is about
 * twice the size and missed the 0.3 kB budget (docs/contributing/adapters.md).
 *
 * @module
 */
import { HEADER } from '../generators.ts';
import type { ComponentInfo } from '../types.ts';
import type { AdapterContext, AdapterFile } from './shared.ts';
import {
  baseName,
  camel,
  doc,
  entryOf,
  eventsOf,
  forwardedProperties,
  NATIVE_EVENTS,
  pascal,
  referencedTypes,
} from './shared.ts';

/** A value accessor family: every element with the same `@model` pair shares one directive. */
export interface AccessorFamily {
  className: string;
  property: string;
  event: string;
  /** TypeScript type of the model value. */
  type: string;
  /** Written when the form control's value is `null`. */
  empty: string;
  tags: string[];
}

/** Known `@model` pairs and their names (TDD §15 table). Others get a name from the pair. */
const FAMILIES: Record<string, Omit<AccessorFamily, 'property' | 'event' | 'tags'>> = {
  'value input': { className: 'UiTextValueAccessor', type: 'string', empty: "''" },
  'checked change': { className: 'UiBooleanValueAccessor', type: 'boolean', empty: 'false' },
  'value change': { className: 'UiSelectValueAccessor', type: 'string', empty: "''" },
  'values change': { className: 'UiMultiValueAccessor', type: 'string[]', empty: '[]' },
  'valueAsNumber input': { className: 'UiNumberValueAccessor', type: 'number', empty: 'NaN' },
  'files change': { className: 'UiFileValueAccessor', type: 'File[]', empty: '[]' },
};

export function accessorFamilies(components: ComponentInfo[]): AccessorFamily[] {
  const byKey = new Map<string, AccessorFamily>();
  for (const c of components) {
    const model = c.declaration.model;
    if (!model) continue;
    const key = `${model.property} ${model.event}`;
    const known = FAMILIES[key] ?? {
      className: `Ui${pascal(model.property)}${pascal(model.event)}ValueAccessor`,
      type: 'unknown',
      empty: 'null',
    };
    const family = byKey.get(key) ?? { ...known, ...model, tags: [] };
    family.tags.push(c.tag);
    byKey.set(key, family);
  }
  return [...byKey.values()].sort((a, b) => (a.className < b.className ? -1 : 1));
}

/**
 * `ui-input` → `UiInputComponent`. The proxy is a directive (no view, so children stay light
 * DOM without `<ng-content>`), but keeps the TDD's component name so apps need no change if it
 * ever becomes a component again.
 */
export const angularComponentName = (tag: string, prefix = 'ui-') =>
  `Ui${baseName(tag, prefix)}Component`;

export function angularProxy(ctx: AdapterContext, c: ComponentInfo): string {
  const name = angularComponentName(c.tag, ctx.tagPrefix);
  const el = `${c.className}Element`;
  const props = forwardedProperties(c);
  const outputs = eventsOf(c).filter((e) => !NATIVE_EVENTS.has(e.name));
  const types = referencedTypes(
    c,
    outputs.map((e) => e.type),
  );
  const ng = ['Directive', 'ElementRef', 'inject'];
  if (outputs.length) ng.push('EventEmitter', 'NgZone', 'Output');
  const list = (kind?: string) =>
    props.filter((p) => !kind || p.kind === kind).map((p) => `'${p.name}'`);
  const plain = props.filter((p) => p.kind !== 'boolean' && p.kind !== 'number');
  const coerced = (kind: string) => (list(kind).length ? list(kind).join(' | ') : 'never');

  let out = `// ${HEADER}\n`;
  out += `import { ${ng.sort().join(', ')} } from '@angular/core';\n`;
  out += `import '${entryOf(ctx, c)}';\n`;
  out += `import type { ${[`${c.className} as ${el}`, ...types].join(', ')} } from '${entryOf(ctx, c)}';\n\n`;
  if (props.length) {
    out += "import { proxyInputs } from '../proxy';\n";
    out += "import type { ProxyInputs } from '../proxy';\n\n";
    out += `const inputs = [${list().join(', ')}];\n\n`;
  }
  out += doc(
    `${c.declaration.description ?? ''} Proxy for \`<${c.tag}>\`: inputs set the element's properties.`,
  );
  out += `@Directive({\n  selector: '${c.tag}',\n  standalone: true,\n`;
  if (props.length) out += '  inputs,\n';
  out += '})\n';
  out += `export class ${name} {\n`;
  out += `  protected readonly el = inject<ElementRef<${el}>>(ElementRef).nativeElement;\n`;
  for (const e of outputs) {
    out += `\n${doc(e.description, '  ')}`;
    out += `  @Output() readonly ${camel(e.name)} = new EventEmitter<${e.type}>();\n`;
  }
  if (outputs.length) {
    out += '\n  constructor() {\n    const zone = inject(NgZone);\n';
    for (const e of outputs) {
      out += `    this.el.addEventListener('${e.name}', (event) =>\n      zone.run(() => this.${camel(e.name)}.emit(event as ${e.type})),\n    );\n`;
    }
    out += '  }\n';
  }
  if (props.length) out += '\n  static {\n    proxyInputs(this, inputs);\n  }\n';
  out += '}\n';
  if (props.length) {
    out += `\n/** Inputs: each sets the element property of the same name. Boolean and number inputs also take attribute strings. */\n`;
    out += `export interface ${name}\n  extends ProxyInputs<${el}, ${plain.length ? plain.map((p) => `'${p.name}'`).join(' | ') : 'never'}, ${coerced('boolean')}, ${coerced('number')}> {}\n`;
  }
  return out;
}

export function angularAccessors(families: AccessorFamily[]): string {
  let out = `// ${HEADER}\n`;
  if (families.length === 0) return `${out}export {};\n`;
  out += "import { Directive, forwardRef } from '@angular/core';\n";
  out += "import { NG_VALUE_ACCESSOR } from '@angular/forms';\n\n";
  out += "import { UiValueAccessor } from '../value-accessor';\n";
  for (const f of families) {
    const selector = f.tags
      .flatMap((t) => [`${t}[formControlName]`, `${t}[formControl]`, `${t}[ngModel]`])
      .join(',');
    out += `\n/** Reactive Forms and \`ngModel\` for ${f.tags.map((t) => `\`<${t}>\``).join(', ')}: writes \`${f.property}\`, reads it on \`${f.event}\`. */\n`;
    out += `@Directive({\n  selector: '${selector}',\n  standalone: true,\n`;
    out += `  providers: [\n    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ${f.className}), multi: true },\n  ],\n`;
    out += `  host: { '(${f.event})': 'handleEvent($event)', '(focusout)': 'onTouched()' },\n})\n`;
    out += `export class ${f.className} extends UiValueAccessor<${f.type}> {\n`;
    out += `  protected readonly property = '${f.property}';\n  protected readonly empty: ${f.type} = ${f.empty};\n}\n`;
  }
  return out;
}

export function angularAdapter(ctx: AdapterContext): AdapterFile[] {
  const prefix = ctx.tagPrefix ?? 'ui-';
  const files: AdapterFile[] = [];
  const families = accessorFamilies(ctx.components);
  const fileOf = (tag: string) => (tag.startsWith(prefix) ? tag.slice(prefix.length) : tag);
  for (const c of ctx.components) {
    files.push({ path: `src/generated/${fileOf(c.tag)}.ts`, content: angularProxy(ctx, c) });
  }
  files.push({ path: 'src/generated/value-accessors.ts', content: angularAccessors(families) });

  const proxies = ctx.components.map((c) => angularComponentName(c.tag, prefix));
  const accessors = families.map((f) => f.className);
  let index = `// ${HEADER}\n`;
  for (const c of ctx.components) {
    index += `import { ${angularComponentName(c.tag, prefix)} } from './${fileOf(c.tag)}';\n`;
  }
  if (accessors.length) index += `import { ${accessors.join(', ')} } from './value-accessors';\n`;
  index += '\n';
  for (const c of ctx.components) {
    index += `export { ${angularComponentName(c.tag, prefix)} } from './${fileOf(c.tag)}';\n`;
  }
  if (accessors.length) index += `export { ${accessors.join(', ')} } from './value-accessors';\n`;
  index += `\n/** Every proxy component, for a standalone component's \`imports\`. */\nexport const UI_COMPONENTS = [${proxies.join(', ')}] as const;\n`;
  index += `\n/** Every value accessor, for a standalone component's \`imports\`. */\nexport const UI_VALUE_ACCESSORS = [${accessors.join(', ')}] as const;\n`;
  files.push({ path: 'src/generated/index.ts', content: index });

  let mod = `// ${HEADER}\nimport { NgModule } from '@angular/core';\n\n`;
  mod += "import { UI_COMPONENTS, UI_VALUE_ACCESSORS } from './index';\n\n";
  mod += '/** Every proxy and value accessor, for NgModule-based apps. */\n';
  mod +=
    '@NgModule({\n  imports: [...UI_COMPONENTS, ...UI_VALUE_ACCESSORS],\n  exports: [...UI_COMPONENTS, ...UI_VALUE_ACCESSORS],\n})\nexport class UiModule {}\n';
  files.push({ path: 'src/generated/ui.module.ts', content: mod });
  return files;
}
