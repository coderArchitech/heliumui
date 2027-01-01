/// <reference types="vite/client" />
// Hydration (TDD §18): the server HTML of every element (`__snapshots__/ssr/<tag>.html`, written
// by `ssr.node.test.ts` with `@lit-labs/ssr`) is parsed with its Declarative Shadow DOM and
// hydrated by the client build. Lit's hydration throws on any mismatch between the server
// markup and the client's first render, which rejects the element's `updateComplete`; a
// mismatch warning in the console fails the test too. Runs in the `browser` Vitest project.
import { LitElement } from 'lit';
import '@lit-labs/ssr-client/lit-element-hydrate-support.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import manifest from '../custom-elements.json' with { type: 'json' };

// Apps load the hydrate support before `lit`. Here the test setup has already loaded `lit`, so
// apply the support to LitElement now, before any element is defined (it patches the prototype
// only once: it adds an own `observedAttributes` getter to LitElement).
const install = (globalThis as { litElementHydrateSupport?: (m: object) => void })
  .litElementHydrateSupport;
if (!Object.getOwnPropertyDescriptor(LitElement, 'observedAttributes')) install?.({ LitElement });

const snapshots = import.meta.glob<string>('./__snapshots__/ssr/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const elements = manifest.modules.flatMap((mod) =>
  (mod.declarations as { tagName?: string; customElement?: boolean; ssr?: string }[])
    .filter((d) => d.customElement && d.tagName)
    .map((d) => ({ tag: d.tagName!, dir: mod.path.split('/')[1]!, ssr: d.ssr! })),
);

// Every element module, so nested elements in a snapshot hydrate too.
await Promise.all(
  [...new Set(elements.map((e) => e.dir))].map(
    (dir) => import(/* @vite-ignore */ `./${dir}/define.ts`),
  ),
);

let container: HTMLElement;
let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  // The day the server snapshots were rendered on (ssr.node.test.ts): calendars show the month
  // of "today", so the client's first render must see the same day to match the markup.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  container = document.createElement('div');
  document.body.append(container);
  warn = vi.spyOn(console, 'warn');
  error = vi.spyOn(console, 'error');
});

afterEach(() => {
  container.remove();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const hydrationMessages = (spy: ReturnType<typeof vi.spyOn>) =>
  (spy.mock.calls as unknown[][])
    .map((args) => args.join(' '))
    .filter((text) => /hydrat/i.test(text));

describe('hydrating server-rendered HTML', () => {
  test('every element has a server snapshot', () => {
    for (const { tag } of elements) {
      expect(snapshots[`./__snapshots__/ssr/${tag}.html`], tag).toBeDefined();
    }
  });

  test.each(elements)('$tag ($ssr) hydrates without a mismatch', async ({ tag }) => {
    // setHTMLUnsafe is the only DOM API that parses Declarative Shadow DOM; the markup is the
    // committed server snapshot.
    // eslint-disable-next-line no-restricted-properties -- test-only DSD parsing of a snapshot
    container.setHTMLUnsafe(snapshots[`./__snapshots__/ssr/${tag}.html`]!);
    const all = [container, ...container.querySelectorAll('*')].flatMap((el) => [
      el,
      ...(el.shadowRoot?.querySelectorAll('*') ?? []),
    ]);
    const hosts = all.filter((el): el is LitElement => el instanceof LitElement);
    const host = container.querySelector<LitElement>(tag)!;
    expect(host, `${tag} upgraded`).toBeInstanceOf(LitElement);
    // A node the server rendered: hydration keeps it, a fresh render would replace it.
    const serverNode = host.shadowRoot!.querySelector(':not(style)');

    const results = await Promise.allSettled(hosts.map((el) => el.updateComplete));
    const failures = results
      .map((r, i) => (r.status === 'rejected' ? `${hosts[i]!.localName}: ${r.reason}` : ''))
      .filter(Boolean);
    expect(failures).toEqual([]);
    expect(hydrationMessages(warn)).toEqual([]);
    expect(hydrationMessages(error)).toEqual([]);
    if (serverNode) expect(host.shadowRoot!.contains(serverNode), 'server DOM kept').toBe(true);
  });
});
