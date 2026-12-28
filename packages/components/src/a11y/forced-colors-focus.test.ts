/// <reference types="vite/client" />
// Focus visible in forced colours (WCAG 2.4.7 and 1.4.11, TDD §12): with Windows High Contrast
// emulated (`forced-colors: active`), every tab stop of every element shows an outline when it
// gets keyboard focus. Forced colours drop `box-shadow`, so a ring drawn only with a shadow
// fails here; the core `focusRing()` outline (Highlight in forced colours) passes.
//
// The fixtures are the light DOM of the committed server snapshots (`__snapshots__/ssr`, one
// representative fixture per element, kept complete by `ssr.node.test.ts`), so a new element is
// covered without editing this file. Visual baselines for a subset are in
// `visual/forced-colors.visual.test.ts`.
import '@heliumui/tokens/all.css';
import { emulateForcedColors } from 'test-utils/media';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import manifest from '../../custom-elements.json' with { type: 'json' };

const snapshots = import.meta.glob<string>('../__snapshots__/ssr/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const elements = manifest.modules.flatMap((mod) =>
  (mod.declarations as { tagName?: string; customElement?: boolean }[])
    .filter((d) => d.customElement && d.tagName)
    .map((d) => ({ tag: d.tagName!, dir: mod.path.split('/')[1]! })),
);

await Promise.all(
  [...new Set(elements.map((e) => e.dir))].map(
    (dir) => import(/* @vite-ignore */ `../${dir}/define.ts`),
  ),
);

/**
 * Parses markup into nodes for this document. For a server snapshot that leaves the author's
 * markup: its Declarative Shadow DOM, hydration attributes and Lit markers are removed.
 */
const parse = (markup: string): Node[] => {
  const doc = new DOMParser().parseFromString(`<body>${markup}</body>`, 'text/html');
  for (const t of doc.querySelectorAll('template[shadowrootmode]')) t.remove();
  for (const el of doc.querySelectorAll('[defer-hydration]')) el.removeAttribute('defer-hydration');
  const comments = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
  const found: ChildNode[] = [];
  while (comments.nextNode()) found.push(comments.currentNode as ChildNode);
  for (const c of found) c.remove();
  return [...doc.body.childNodes].map((node) => document.importNode(node, true));
};

const deepActive = (): Element | null => {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
};

/** Every element and pseudo-element under `root`, through shadow roots, that draws an outline. */
const outlined = (root: Element): Set<string> => {
  const found = new Set<string>();
  const ids = new Map<Element, number>();
  const visit = (el: Element) => {
    ids.set(el, ids.size);
    for (const pseudo of [null, '::before', '::after'] as const) {
      const style = getComputedStyle(el, pseudo);
      if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) {
        found.add(`${ids.get(el)}${pseudo ?? ''}`);
      }
    }
    for (const child of el.shadowRoot?.children ?? []) visit(child);
    for (const child of el.children) visit(child);
  };
  visit(root);
  return found;
};

/** `node` is inside `root`, through shadow roots. */
const within = (root: Node, node: Node): boolean => {
  for (let n: Node | null = node; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) {
    if (n === root) return true;
  }
  return false;
};

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const label = (el: Element) => {
  const host = (el.getRootNode() as ShadowRoot).host;
  const part = el.getAttribute('part');
  return `${host ? `${host.localName} >> ` : ''}${el.localName}${part ? `[part=${part}]` : ''}`;
};

/**
 * Stops checked across all fixtures: 86 when this was written (61 from the snapshots, 25 from
 * EXTRA). A lower count means fixtures stopped rendering their controls: the test fails rather
 * than passing with nothing checked.
 */
const MIN_STOPS = 80;

let supported = false;
beforeAll(async () => {
  supported = await emulateForcedColors(true);
  // Chromium supports the emulation; the other engines run the test where they do.
  if (server.browser === 'chromium') expect(supported, 'forced-colors emulation').toBe(true);
});
afterAll(async () => {
  await emulateForcedColors(false);
});

/**
 * Moves focus with `keys` (the first entry first, then the last one repeatedly) through the
 * stops inside `fixture`, until focus leaves it or comes back to a stop already seen. A stop
 * passes when some element or pseudo-element in the fixture draws an outline while it has
 * focus and not after it is blurred (the ring may be on the focused element, a wrapper or a
 * sibling part).
 */
async function stopsWithoutRing(fixture: Element, keys: readonly string[] = ['{Tab}']) {
  const seen = new Set<Element>();
  const missing: string[] = [];
  for (let i = 0; i < 40; i++) {
    await userEvent.keyboard(keys[Math.min(i, keys.length - 1)]!);
    const active = deepActive() as HTMLElement | null;
    if (!active || !within(fixture, active) || seen.has(active)) break;
    seen.add(active);
    await frame();
    const focused = outlined(fixture);
    active.blur();
    await frame();
    const blurred = outlined(fixture);
    active.focus({ focusVisible: true } as FocusOptions);
    await frame();
    if (![...focused].some((key) => !blurred.has(key))) missing.push(label(active));
  }
  expect(seen.size, 'the fixture has an end').toBeLessThan(40);
  return { stops: seen.size, missing };
}

/** Renders markup between two buttons, waits for its elements, and focuses the first button. */
async function mount(markup: string, setup?: (fixture: Element) => unknown) {
  const container = document.createElement('div');
  const fixture = document.createElement('div');
  fixture.append(...parse(markup));
  const edge = (text: string) =>
    Object.assign(document.createElement('button'), { textContent: text });
  container.append(edge('Before'), fixture, edge('After'));
  document.body.append(container);
  const settle = () =>
    Promise.all(
      [...fixture.querySelectorAll('*')].map(
        (el) => (el as Element & { updateComplete?: Promise<unknown> }).updateComplete,
      ),
    );
  await settle();
  container.querySelector('button')!.focus();
  await setup?.(fixture);
  await settle();
  await frame();
  return { container, fixture };
}

const people = [
  { id: '1', name: 'Ada Lovelace', role: 'Engineer' },
  { id: '2', name: 'Grace Hopper', role: 'Admiral' },
];
const columns = [
  { id: 'name', header: 'Name', sortable: true },
  { id: 'role', header: 'Role', sortable: true },
];
const withData = (fixture: Element) =>
  Object.assign(fixture.firstElementChild!, { columns, rows: people });
const opened = (fixture: Element) => {
  (fixture.firstElementChild as HTMLElement & { open: boolean }).open = true;
};

/**
 * Stops the snapshot fixtures do not reach: data set as properties, open overlays, and the
 * items of roving-tab-index composites (reached with arrow keys).
 */
const EXTRA: { name: string; markup: string; keys?: string[]; setup?: (f: Element) => unknown }[] =
  [
    {
      name: 'ui-data-grid with rows and selection (cells by arrow keys)',
      markup: `<ui-data-grid label="People" selection="multiple" style="--ui-data-grid-height: 12rem"></ui-data-grid>`,
      setup: withData,
      keys: ['{Tab}', '{ArrowDown}', '{ArrowRight}', '{ArrowRight}', '{ArrowRight}'],
    },
    {
      name: 'ui-table with selection and sortable headers',
      markup: `<ui-table label="People" selection="multiple"></ui-table>`,
      setup: withData,
    },
    {
      name: 'ui-tag selectable and removable',
      markup: `<ui-tag selectable>Open</ui-tag> <ui-tag removable>Europe</ui-tag>`,
    },
    {
      name: 'ui-tabs (tabs by arrow keys)',
      markup: `<ui-tabs label="Inbox"><ui-tab value="open">Open</ui-tab><ui-tab value="closed">Closed</ui-tab><ui-tab-panel value="open">Open.</ui-tab-panel><ui-tab-panel value="closed">Closed.</ui-tab-panel></ui-tabs>`,
      keys: ['{Tab}', '{ArrowRight}'],
    },
    {
      name: 'ui-radio-group (radios by arrow keys)',
      markup: `<ui-radio-group label="Plan" value="free"><ui-radio value="free" label="Free"></ui-radio><ui-radio value="pro" label="Pro"></ui-radio></ui-radio-group>`,
      keys: ['{Tab}', '{ArrowDown}'],
    },
    {
      name: 'ui-tree (items by arrow keys)',
      markup: `<ui-tree label="Files"><ui-tree-item value="src" label="src" expanded><ui-tree-item value="a" label="a.ts"></ui-tree-item></ui-tree-item><ui-tree-item value="b" label="b.ts"></ui-tree-item></ui-tree>`,
      keys: ['{Tab}', '{ArrowDown}'],
    },
    {
      name: 'ui-menu open (items by arrow keys)',
      markup: `<ui-menu><ui-button slot="trigger">Actions</ui-button><ui-menu-item value="edit">Edit</ui-menu-item><ui-menu-item value="copy">Copy</ui-menu-item></ui-menu>`,
      keys: ['{Tab}', '{ArrowDown}'],
    },
    {
      name: 'ui-segmented-control (segments by arrow keys)',
      markup: `<ui-segmented-control label="View" value="list"><ui-segment value="list">List</ui-segment><ui-segment value="grid">Grid</ui-segment></ui-segmented-control>`,
      keys: ['{Tab}', '{ArrowRight}'],
    },
    {
      name: 'ui-dialog open',
      markup: `<ui-dialog label="Rename"><ui-input label="Name"></ui-input><ui-button slot="footer">Save</ui-button></ui-dialog>`,
      setup: opened,
    },
    {
      name: 'ui-drawer open',
      markup: `<ui-drawer label="Filters"><ui-checkbox label="Open only"></ui-checkbox><ui-button slot="footer">Apply</ui-button></ui-drawer>`,
      setup: opened,
    },
  ];

let total = 0;

describe('forced colours: a visible focus ring on every tab stop', () => {
  test.for(elements)('$tag', async ({ tag }, context) => {
    if (!supported) context.skip(`no forced-colors emulation in ${server.browser}`);
    const { container, fixture } = await mount(snapshots[`../__snapshots__/ssr/${tag}.html`]!);
    try {
      const { stops, missing } = await stopsWithoutRing(fixture);
      total += stops;
      expect(missing, `${tag}: tab stops with no outline in forced colours`).toEqual([]);
    } finally {
      container.remove();
    }
  });

  test.for(EXTRA)('$name', async ({ markup, keys, setup }, context) => {
    if (!supported) context.skip(`no forced-colors emulation in ${server.browser}`);
    const { container, fixture } = await mount(markup, setup);
    try {
      const { stops, missing } = await stopsWithoutRing(fixture, keys);
      total += stops;
      expect(stops).toBeGreaterThan(0);
      expect(missing, 'tab stops with no outline in forced colours').toEqual([]);
    } finally {
      container.remove();
    }
  });

  test('the fixtures have tab stops to check', (context) => {
    if (!supported) context.skip();
    expect(total).toBeGreaterThanOrEqual(MIN_STOPS);
  });

  test('a ring drawn only with box-shadow is reported', async (context) => {
    if (!supported) context.skip();
    const { container, fixture } = await mount(`
      <style>
        .shadow:focus-visible { outline: none; box-shadow: 0 0 0 3px blue; }
        .outline:focus-visible { outline: 2px solid blue; }
      </style>
      <button class="shadow">Shadow</button><button class="outline">Outline</button>`);
    try {
      expect(await stopsWithoutRing(fixture)).toEqual({ stops: 2, missing: ['button'] });
    } finally {
      container.remove();
    }
  });
});
