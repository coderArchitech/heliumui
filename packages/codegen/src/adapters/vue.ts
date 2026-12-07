/**
 * Vue adapter generator (TDD §15, §29 D7): a wrapper component per form control so `v-model`
 * works the same for value and checked controls, plus template types for every raw `ui-*` tag
 * and `GlobalComponents` entries for the wrappers. Other elements are used natively.
 *
 * @module
 */
import { HEADER } from '../generators.ts';
import type { ComponentInfo } from '../types.ts';
import type { AdapterContext, AdapterFile } from './shared.ts';
import {
  baseName,
  doc,
  entryOf,
  eventsOf,
  forwardedProperties,
  referencedTypes,
} from './shared.ts';

/** `ui-input` → `UiInput` (the wrapper's name; TDD §15). */
export const vueWrapperName = (tag: string, prefix = 'ui-') => `Ui${baseName(tag, prefix)}`;

const RUNTIME_TYPE: Record<string, string> = {
  boolean: 'Boolean',
  number: 'Number',
  string: 'String',
};

export function vueWrapper(ctx: AdapterContext, c: ComponentInfo): string {
  const model = c.declaration.model!;
  const name = vueWrapperName(c.tag, ctx.tagPrefix);
  const el = `${c.className}Element`;
  const prop = forwardedProperties(c).find((p) => p.name === model.property);
  const valueType = `${el}[${JSON.stringify(model.property)}]`;
  const runtime = prop ? RUNTIME_TYPE[prop.kind] : undefined;
  const typeExpr = runtime
    ? `${runtime} as PropType<${valueType}>`
    : prop?.type.endsWith('[]')
      ? `Array as PropType<${valueType}>`
      : `null as unknown as PropType<${valueType}>`;
  const listener = `on${model.event[0]!.toUpperCase()}${model.event.slice(1).replace(/-(\w)/g, (_, ch: string) => ch.toUpperCase())}`;

  let out = `// ${HEADER}\n`;
  out += "import { defineComponent, h, mergeProps, type PropType } from 'vue';\n";
  out += `import '${entryOf(ctx, c)}';\n`;
  out += `import type { ${c.className} as ${el} } from '${entryOf(ctx, c)}';\n\n`;
  out += doc(
    `${c.declaration.description ?? ''} Wraps \`<${c.tag}>\` for \`v-model\` (\`${model.property}\`, updated on \`${model.event}\`); other attributes, listeners and slots pass through.`,
  );
  out += `export const ${name} = defineComponent({\n  name: '${name}',\n  inheritAttrs: false,\n  props: {\n`;
  out += doc(
    `The element's \`${model.property}\`. Leave unset for an uncontrolled control.`,
    '    ',
  );
  out += `    modelValue: { type: ${typeExpr}, default: undefined },\n  },\n`;
  out += `  emits: { 'update:modelValue': (_value: ${valueType}) => true },\n`;
  out += '  setup(props, { attrs, slots, emit }) {\n    return () =>\n      h(\n';
  out += `        '${c.tag}',\n        mergeProps(attrs, {\n`;
  out += `          // '.' sets the DOM property, not an attribute.\n`;
  out += `          ...(props.modelValue === undefined ? {} : { '.${model.property}': props.modelValue }),\n`;
  out += `          ${listener}: (event: Event) => {\n`;
  out += `            const target = event.currentTarget as ${el};\n`;
  out += `            if (event.target === target) emit('update:modelValue', target.${model.property});\n`;
  out += '          },\n        }),\n        slots.default?.(),\n      );\n  },\n});\n';
  return out;
}

/** Template types for one raw tag (`<ui-button variant="primary" @ui-x="...">`). */
function rawTagType(c: ComponentInfo, el: string): string {
  const props = forwardedProperties(c).map((p) => JSON.stringify(p.name));
  const events = eventsOf(c)
    .map((e) => `${JSON.stringify(e.name)}: ${e.type} & { currentTarget: ${el} }`)
    .join('; ');
  return `UiElementType<${el}, ${props.length ? props.join(' | ') : 'never'}, { ${events} }>`;
}

export function vueAdapter(ctx: AdapterContext): AdapterFile[] {
  const prefix = ctx.tagPrefix ?? 'ui-';
  const files: AdapterFile[] = [];
  const models = ctx.components.filter((c) => c.declaration.model);
  for (const c of models) {
    files.push({
      path: `generated/${vueWrapperName(c.tag, prefix)}.ts`,
      content: vueWrapper(ctx, c),
    });
  }

  let index = `// ${HEADER}\n`;
  if (ctx.components.length) index += "import type { UiElementType } from '../src/types.js';\n";
  // Components may re-export one shared type (`OverlayCloseDetail` from both `ui-popover` and
  // `ui-tooltip`); import each name once, from the first component that exports it.
  const imported = new Set<string>();
  for (const c of ctx.components) {
    const types = referencedTypes(
      c,
      eventsOf(c).map((e) => e.type),
    ).filter((type) => !imported.has(type) && !!imported.add(type));
    index += `import type { ${[`${c.className} as ${c.className}Element`, ...types].join(', ')} } from '${entryOf(ctx, c)}';\n`;
  }
  for (const c of models) {
    const name = vueWrapperName(c.tag, prefix);
    index += `import { ${name} } from './${name}.js';\n`;
  }
  index += '\n';
  for (const c of models) {
    const name = vueWrapperName(c.tag, prefix);
    index += `export { ${name} };\n`;
  }
  if (ctx.components.length) {
    index += "\ndeclare module 'vue' {\n  interface GlobalComponents {\n";
    for (const c of models) {
      const name = vueWrapperName(c.tag, prefix);
      index += doc(`\`v-model\` wrapper for \`<${c.tag}>\`.`, '    ');
      index += `    ${name}: typeof ${name};\n`;
    }
    for (const c of ctx.components) {
      index += doc(c.declaration.description ?? '', '    ');
      index += `    ${JSON.stringify(c.tag)}: ${rawTagType(c, `${c.className}Element`)};\n`;
    }
    index += '  }\n}\n';
  } else {
    index += 'export {};\n';
  }
  files.push({ path: 'generated/index.ts', content: index });
  return files;
}
