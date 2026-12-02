/**
 * React adapter generator (TDD §15): one `@lit/react` wrapper per element, so React sets
 * properties instead of attributes and exposes every documented event as an `on*` prop.
 *
 * `onInput` and `onChange` keep their DOM meaning (`change` fires on commit; TDD §29 D2).
 *
 * @module
 */
import { HEADER } from '../generators.ts';
import type { ComponentInfo } from '../types.ts';
import type { AdapterContext, AdapterFile } from './shared.ts';
import { baseName, doc, entryOf, eventProp, eventsOf, referencedTypes } from './shared.ts';

/** `ui-input` → `input`: the wrapper's module (and package subpath) name. */
export const reactModule = (tag: string, prefix = 'ui-') =>
  tag.startsWith(prefix) ? tag.slice(prefix.length) : tag;

export function reactWrapper(ctx: AdapterContext, c: ComponentInfo): string {
  const name = baseName(c.tag, ctx.tagPrefix);
  const events = eventsOf(c);
  const types = referencedTypes(
    c,
    events.map((e) => e.type),
  );
  const imports = [c.className, ...types.map((t) => `type ${t}`)].join(', ');
  let out = `// ${HEADER}\n'use client';\n`;
  out += "import * as React from 'react';\n";
  out += `import { createComponent${events.length ? ', type EventName' : ''} } from '@lit/react';\n`;
  out += `import { ${imports} } from '${entryOf(ctx, c)}';\n\n`;
  out += doc(`${c.declaration.description ?? ''} Wraps \`<${c.tag}>\`.`);
  out += `export const ${name} = createComponent({\n`;
  out += `  tagName: '${c.tag}',\n  elementClass: ${c.className},\n  react: React,\n  displayName: '${name}',\n`;
  out += '  events: {\n';
  for (const e of events) {
    out += doc(e.description, '    ');
    out += `    ${eventProp(e.name)}: '${e.name}' as EventName<${e.type} & { currentTarget: ${c.className} }>,\n`;
  }
  out += '  },\n});\n';
  return out;
}

export function reactAdapter(ctx: AdapterContext): AdapterFile[] {
  const prefix = ctx.tagPrefix ?? 'ui-';
  const files: AdapterFile[] = ctx.components.map((c) => ({
    path: `generated/${reactModule(c.tag, prefix)}.ts`,
    content: reactWrapper(ctx, c),
  }));
  let index = `// ${HEADER}\n`;
  for (const c of ctx.components) {
    index += `export { ${baseName(c.tag, prefix)} } from './${reactModule(c.tag, prefix)}.js';\n`;
  }
  if (ctx.components.length === 0) index += 'export {};\n';
  files.push({ path: 'generated/index.ts', content: index });
  return files;
}
