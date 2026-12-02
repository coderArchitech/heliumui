import { gzipSync } from 'node:zlib';

import type { Manifest } from '../src/diff.ts';

/** A manifest with one module per element declaration. */
export function manifest(...elements: Array<Record<string, unknown>>): Manifest {
  return {
    schemaVersion: '2.1.0',
    modules: elements.map((el) => ({
      kind: 'javascript-module',
      path: `src/${String(el.tagName)}.ts`,
      declarations: [{ kind: 'class', name: 'X', customElement: true, ...el }],
    })),
  } as Manifest;
}

/** A small ui-button declaration to derive variants from. */
export function button(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    tagName: 'ui-button',
    name: 'UiButton',
    description: 'A button.',
    status: 'stable',
    members: [
      {
        kind: 'field',
        name: 'variant',
        type: { text: "'primary' | 'secondary'" },
        default: "'secondary'",
        attribute: 'variant',
        reflects: true,
      },
      {
        kind: 'field',
        name: 'disabled',
        type: { text: 'boolean' },
        default: 'false',
        attribute: 'disabled',
      },
      { kind: 'field', name: 'internals', privacy: 'private' },
      { kind: 'field', name: 'styles', static: true },
      {
        kind: 'method',
        name: 'focus',
        parameters: [{ name: 'options', optional: true, type: { text: 'FocusOptions' } }],
      },
    ],
    attributes: [
      {
        name: 'variant',
        type: { text: "'primary' | 'secondary'" },
        default: "'secondary'",
        fieldName: 'variant',
      },
      { name: 'disabled', type: { text: 'boolean' }, fieldName: 'disabled' },
    ],
    events: [{ name: 'ui-press', type: { text: 'CustomEvent<{ source: string }>' } }],
    slots: [{ name: '' }, { name: 'start' }],
    cssParts: [{ name: 'base' }],
    cssProperties: [
      { name: '--ui-button-radius', syntax: '<length>', default: 'var(--ui-radius-md)' },
    ],
    cssStates: [{ name: 'pressed' }],
    ...overrides,
  };
}

/** Builds an uncompressed tar archive (ustar headers; `pax` adds a PAX `path` record). */
export function tar(entries: Array<{ name: string; content: string; pax?: boolean }>): Buffer {
  const blocks: Buffer[] = [];
  const header = (name: string, size: number, type: string) => {
    const h = Buffer.alloc(512);
    h.write(name.slice(0, 100), 0);
    h.write('0000644\0', 100);
    h.write('0000000\0', 108);
    h.write('0000000\0', 116);
    h.write(`${size.toString(8).padStart(11, '0')}\0`, 124);
    h.write('00000000000\0', 136);
    h.write('        ', 148);
    h.write(type, 156);
    h.write('ustar\0' + '00', 257);
    let sum = 0;
    for (const b of h) sum += b;
    h.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148);
    return h;
  };
  const pad = (data: Buffer) =>
    Buffer.concat([data, Buffer.alloc((512 - (data.length % 512)) % 512)]);
  for (const entry of entries) {
    const data = Buffer.from(entry.content);
    if (entry.pax) {
      const body = `path=${entry.name}\n`;
      let length = body.length + 2;
      while (String(length).length + 1 + body.length !== length)
        length = String(length).length + 1 + body.length;
      const record = Buffer.from(`${length} ${body}`);
      blocks.push(header('PaxHeader', record.length, 'x'), pad(record));
      blocks.push(header('ignored-short-name', data.length, '0'), pad(data));
    } else {
      blocks.push(header(entry.name, data.length, '0'), pad(data));
    }
  }
  blocks.push(Buffer.alloc(1024));
  return Buffer.concat(blocks);
}

export const tgz = (entries: Parameters<typeof tar>[0]) => gzipSync(tar(entries));

/** A fake `fetch` serving fixed responses by URL. */
export function fakeFetch(
  routes: Record<string, Response | Error | (() => Response)>,
): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input);
    const route = routes[url];
    if (route instanceof Error) throw route;
    if (typeof route === 'function') return route();
    return route ?? new Response('not found', { status: 404 });
  }) as typeof fetch;
}
