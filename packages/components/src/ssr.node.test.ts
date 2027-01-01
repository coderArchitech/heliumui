// Server rendering (TDD §18): every element renders with `@lit-labs/ssr` into Declarative Shadow
// DOM without throwing, and its server HTML is kept as a file snapshot in
// `__snapshots__/ssr/<tag>.html`. `ssr-hydration.test.ts` loads those snapshots in a browser and
// hydrates them, failing on any hydration mismatch. The `@ssr` JSDoc level (full, shell, client)
// comes from the manifest and is shown on each docs page. Runs in the `node` Vitest project.
//
// Update the snapshots after a template change: `pnpm exec vitest run --project=node -u
// packages/components/src/ssr.node.test.ts`.
import { render } from '@lit-labs/ssr';
import { collectResultSync } from '@lit-labs/ssr/lib/render-result.js';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { registerTranslation } from '@heliumui/core/localize';
import manifest from '../custom-elements.json' with { type: 'json' };
import de from './translations/de.js';

interface Declaration {
  tagName?: string;
  customElement?: boolean;
  ssr?: string;
}

/** Every element with its component directory and `@ssr` level. */
const elements = manifest.modules.flatMap((mod) =>
  ((mod.declarations ?? []) as Declaration[])
    .filter((d) => d.customElement && d.tagName)
    .map((d) => ({ tag: d.tagName!, dir: mod.path.split('/')[1]!, ssr: d.ssr ?? '' })),
);

/**
 * Representative markup per element: what a page would server-render. Children that are
 * elements render too (each with its own shadow root). Elements not listed get a label and
 * text.
 */
const FIXTURES: Record<string, string> = {
  'ui-accordion':
    '<ui-accordion><ui-details label="Shipping">Ships in 2 days.</ui-details><ui-details label="Returns">30 days.</ui-details></ui-accordion>',
  'ui-alert': '<ui-alert variant="success" label="Saved">Your changes were saved.</ui-alert>',
  'ui-app-shell':
    '<ui-app-shell nav-label="Main" skip-label="Skip to content"><strong slot="header">Acme</strong><ui-side-nav slot="nav" label="Main"><ui-side-nav-item href="/" current>Home</ui-side-nav-item></ui-side-nav><p>Content</p></ui-app-shell>',
  'ui-avatar-group':
    '<ui-avatar-group label="Team" max="2"><ui-avatar label="Ada Lovelace"></ui-avatar><ui-avatar label="Alan Turing"></ui-avatar><ui-avatar label="Grace Hopper"></ui-avatar></ui-avatar-group>',
  'ui-avatar': '<ui-avatar label="Ada Lovelace"></ui-avatar>',
  'ui-badge': '<ui-badge>New</ui-badge>',
  'ui-breadcrumbs':
    '<ui-breadcrumbs label="Breadcrumb"><ui-breadcrumb-item href="/">Home</ui-breadcrumb-item><ui-breadcrumb-item href="/projects">Projects</ui-breadcrumb-item><ui-breadcrumb-item>Apollo</ui-breadcrumb-item></ui-breadcrumbs>',
  'ui-breadcrumb-item': '<ui-breadcrumb-item href="/">Home</ui-breadcrumb-item>',
  'ui-button-group':
    '<ui-button-group label="Text style"><ui-button>Bold</ui-button><ui-button>Italic</ui-button></ui-button-group>',
  'ui-button': '<ui-button variant="primary">Save</ui-button>',
  'ui-calendar': '<ui-calendar value="2026-11-26"></ui-calendar>',
  'ui-card': '<ui-card><h3 slot="header">Plan</h3>Body</ui-card>',
  'ui-checkbox-group':
    '<ui-checkbox-group label="Topics"><ui-checkbox value="news" label="News" checked></ui-checkbox><ui-checkbox value="events" label="Events"></ui-checkbox></ui-checkbox-group>',
  'ui-checkbox': '<ui-checkbox label="Accept the terms" checked></ui-checkbox>',
  'ui-combobox':
    '<ui-combobox label="Country"><ui-option value="de">Germany</ui-option><ui-option value="jp">Japan</ui-option></ui-combobox>',
  'ui-data-grid': '<ui-data-grid label="Orders"></ui-data-grid>',
  'ui-date-picker': '<ui-date-picker label="Start date" value="2026-11-26"></ui-date-picker>',
  'ui-date-range-picker': '<ui-date-range-picker label="Stay"></ui-date-range-picker>',
  'ui-description-list':
    '<ui-description-list><dt>Status</dt><dd>Active</dd><dt>Owner</dt><dd>Ada</dd></ui-description-list>',
  'ui-details': '<ui-details label="Details" open>More information.</ui-details>',
  'ui-dialog': '<ui-dialog label="Delete project">This cannot be undone.</ui-dialog>',
  'ui-divider': '<ui-divider></ui-divider>',
  'ui-drawer': '<ui-drawer label="Filters">Filter form</ui-drawer>',
  'ui-empty-state':
    '<ui-empty-state label="No projects">Create your first project.</ui-empty-state>',
  'ui-field': '<ui-field label="Card number" hint="16 digits"><input name="card" /></ui-field>',
  'ui-file-upload': '<ui-file-upload label="Attachments" multiple></ui-file-upload>',
  'ui-format-date': '<ui-format-date date="2026-11-26" lang="en"></ui-format-date>',
  'ui-format-number': '<ui-format-number value="1234.5" lang="en"></ui-format-number>',
  'ui-grid': '<ui-grid columns="3"><div>One</div><div>Two</div><div>Three</div></ui-grid>',
  'ui-icon-button': '<ui-icon-button label="Close" name="close"></ui-icon-button>',
  'ui-icon': '<ui-icon name="check" label="Done"></ui-icon>',
  'ui-input': '<ui-input label="Email" type="email" value="ada@example.com"></ui-input>',
  'ui-link': '<ui-link href="/docs">Docs</ui-link>',
  'ui-list': '<ui-list label="Files"></ui-list>',
  'ui-menu':
    '<ui-menu label="Actions"><ui-button slot="trigger">Actions</ui-button><ui-menu-item value="edit">Edit</ui-menu-item><ui-menu-group label="Danger"><ui-menu-item value="delete">Delete</ui-menu-item></ui-menu-group></ui-menu>',
  'ui-menu-group': '<ui-menu-group label="Danger"></ui-menu-group>',
  'ui-menu-item': '<ui-menu-item value="edit">Edit</ui-menu-item>',
  'ui-multi-select':
    '<ui-multi-select label="Tags"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></ui-multi-select>',
  'ui-number-input': '<ui-number-input label="Quantity" value="3" min="0"></ui-number-input>',
  'ui-option': '<ui-option value="de">Germany</ui-option>',
  'ui-option-group': '<ui-option-group label="Europe"></ui-option-group>',
  'ui-pagination': '<ui-pagination total="248" page="3"></ui-pagination>',
  'ui-popover':
    '<ui-popover label="Details"><ui-button slot="trigger">Info</ui-button>Panel content</ui-popover>',
  'ui-progress': '<ui-progress label="Upload" value="40"></ui-progress>',
  'ui-radio-group':
    '<ui-radio-group label="Plan"><ui-radio value="free" label="Free"></ui-radio><ui-radio value="pro" label="Pro"></ui-radio></ui-radio-group>',
  'ui-radio': '<ui-radio value="free" label="Free"></ui-radio>',
  'ui-relative-time': '<ui-relative-time date="2026-11-26" lang="en"></ui-relative-time>',
  'ui-segmented-control':
    '<ui-segmented-control label="View"><ui-segment value="list">List</ui-segment><ui-segment value="grid">Grid</ui-segment></ui-segmented-control>',
  'ui-segment': '<ui-segment value="list">List</ui-segment>',
  'ui-select':
    '<ui-select label="Country"><ui-option value="de">Germany</ui-option><ui-option value="jp">Japan</ui-option></ui-select>',
  'ui-side-nav':
    '<ui-side-nav label="Main"><ui-side-nav-item href="/" current>Home</ui-side-nav-item><ui-side-nav-group label="Settings"><ui-side-nav-item href="/profile">Profile</ui-side-nav-item></ui-side-nav-group></ui-side-nav>',
  'ui-side-nav-group': '<ui-side-nav-group label="Settings"></ui-side-nav-group>',
  'ui-side-nav-item': '<ui-side-nav-item href="/">Home</ui-side-nav-item>',
  'ui-skeleton': '<ui-skeleton lines="2"></ui-skeleton>',
  'ui-spinner': '<ui-spinner label="Loading"></ui-spinner>',
  'ui-split-button':
    '<ui-split-button label="Save" menu-label="More save options"><ui-menu-item value="draft">Save as draft</ui-menu-item></ui-split-button>',
  'ui-stack': '<ui-stack gap="md"><div>One</div><div>Two</div></ui-stack>',
  'ui-stat': '<ui-stat label="Revenue" value="$12,400" change="+4%" trend="up"></ui-stat>',
  'ui-stepper':
    '<ui-stepper label="Checkout" value="ship"><ui-step value="cart">Cart</ui-step><ui-step value="ship">Shipping</ui-step><ui-step value="pay">Payment</ui-step></ui-stepper>',
  'ui-step': '<ui-step value="cart">Cart</ui-step>',
  'ui-switch': '<ui-switch label="Notifications" checked></ui-switch>',
  'ui-table': '<ui-table label="Orders"></ui-table>',
  'ui-tabs':
    '<ui-tabs label="Settings" value="profile"><ui-tab value="profile">Profile</ui-tab><ui-tab value="billing">Billing</ui-tab><ui-tab-panel value="profile">Profile form</ui-tab-panel><ui-tab-panel value="billing">Invoices</ui-tab-panel></ui-tabs>',
  'ui-tab': '<ui-tab value="profile">Profile</ui-tab>',
  'ui-tab-panel': '<ui-tab-panel value="profile">Profile form</ui-tab-panel>',
  'ui-tag': '<ui-tag>Design</ui-tag>',
  'ui-textarea': '<ui-textarea label="Bio" maxlength="200" value="Hello"></ui-textarea>',
  'ui-theme': '<ui-theme data-ui-theme="dark"><p>Dark section</p></ui-theme>',
  'ui-toast-region': '<ui-toast-region></ui-toast-region>',
  'ui-toast': '<ui-toast label="Saved">Your changes were saved.</ui-toast>',
  'ui-tooltip':
    '<ui-tooltip content="Copy link"><ui-icon-button slot="trigger" label="Copy" name="copy"></ui-icon-button></ui-tooltip>',
  'ui-tree':
    '<ui-tree label="Files"><ui-tree-item label="src" expanded><ui-tree-item label="index.ts"></ui-tree-item></ui-tree-item></ui-tree>',
  'ui-tree-item': '<ui-tree-item label="index.ts"></ui-tree-item>',
  'ui-virtual-list': '<ui-virtual-list label="Messages" item-size="40"></ui-virtual-list>',
  'ui-visually-hidden': '<ui-visually-hidden>Skip to content</ui-visually-hidden>',
};

/** Static markup as a template, so `@lit-labs/ssr` renders the elements in it. */
const template = (markup: string) => staticHtml`${unsafeStatic(markup)}`;

/**
 * The server HTML without the serialised component styles (they are covered by the style tests
 * and would make every snapshot change with any CSS edit).
 */
const withoutStyles = (out: string) => out.replace(/<style>[\s\S]*?<\/style>/g, '<style></style>');

const renderToString = (markup: string) => collectResultSync(render(template(markup)));

describe('server rendering with @lit-labs/ssr', () => {
  // `ui-relative-time` and `ui-calendar` read today's date: pin it so snapshots are stable.
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z')); // ssr-hydration.test.ts uses the same day
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  test('every element has an @ssr level and a fixture', () => {
    for (const { tag, ssr } of elements) {
      expect(['full', 'shell', 'client'], tag).toContain(ssr);
      expect(FIXTURES[tag], `fixture for ${tag}`).toBeDefined();
    }
    expect(Object.keys(FIXTURES).sort()).toEqual(elements.map((e) => e.tag).sort());
  });

  test.each(elements)('$tag ($ssr) renders Declarative Shadow DOM', async ({ tag, dir }) => {
    await import(/* @vite-ignore */ `./${dir}/define.ts`);
    const out = renderToString(FIXTURES[tag]!);
    // The element itself gets an open shadow root template, with Lit's hydration markers.
    expect(out).toMatch(
      new RegExp(`<${tag}[^>]*>\\s*<template shadowroot="open" shadowrootmode="open"`),
    );
    expect(out).toContain('<!--lit-part');
    // render() is a pure function of properties: the same input gives the same HTML.
    expect(renderToString(FIXTURES[tag]!)).toBe(out);
    await expect(withoutStyles(out)).toMatchFileSnapshot(`./__snapshots__/ssr/${tag}.html`);
  });

  test("built-in strings follow the element's own lang on the server", async () => {
    await import('./pagination/define.js');
    registerTranslation(de);
    const out = renderToString('<ui-pagination lang="de" total="248" page="3"></ui-pagination>');
    expect(out).toContain('aria-label="Seitennavigation"');
    // Without a lang on the element the server has no ancestors to ask: English.
    expect(renderToString('<ui-pagination total="248"></ui-pagination>')).toContain(
      'aria-label="Pagination"',
    );
  });
});
