// Forced colours (Windows High Contrast) visual regression for a representative subset (TDD §12,
// §21: "plus forced colours for a subset"; ADR-010). Playwright emulates `forced-colors: active`
// for the page; each panel is captured in the light theme, left to right. Where an engine has no
// forced-colours emulation the test is skipped there, so it has no baseline for that engine.
// Baselines come only from the Playwright image, through the `update-snapshots` label
// (visual-update.yml): never commit captures taken elsewhere.
import '@heliumui/tokens/all.css';
import { html, type TemplateResult } from 'lit';
import { fixture } from 'test-utils/fixture';
import { emulateForcedColors } from 'test-utils/media';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { page, server, userEvent } from 'vitest/browser';

import '../button/define.js';
import '../checkbox/define.js';
import '../combobox/define.js';
import '../data-grid/define.js';
import '../dialog/define.js';
import '../input/define.js';
import '../menu/define.js';
import '../radio-group/define.js';
import '../select/define.js';
import '../switch/define.js';
import '../tabs/define.js';
import '../tooltip/define.js';

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** What to capture: the panel root (default), or an element the panel's `ready` returns. */
interface Panel {
  template: TemplateResult;
  /** Runs after render (open an overlay, focus a control); may return the element to capture. */
  ready?: (root: HTMLElement) => Promise<Element | void> | Element | void;
  /** Extra room under or around the controls, for overlays anchored to them. */
  style?: string;
}

const people = [
  { id: '1', name: 'Ada Lovelace', role: 'Engineer' },
  { id: '2', name: 'Grace Hopper', role: 'Admiral' },
  { id: '3', name: 'Alan Turing', role: 'Mathematician' },
];

const PANELS: Record<string, Panel> = {
  button: {
    template: html`
      <ui-button variant="primary">Save</ui-button>
      <ui-button>Cancel</ui-button>
      <ui-button variant="danger">Delete</ui-button>
      <ui-button disabled>Disabled</ui-button>
    `,
  },
  input: {
    template: html`
      <ui-input label="Name" value="Ada Lovelace"></ui-input>
      <ui-input label="Email" placeholder="you@example.com"></ui-input>
      <ui-input label="Disabled" value="Read only" disabled></ui-input>
    `,
  },
  checkbox: {
    template: html`
      <ui-checkbox label="Unchecked"></ui-checkbox>
      <ui-checkbox label="Checked" checked></ui-checkbox>
      <ui-checkbox label="Indeterminate" indeterminate></ui-checkbox>
      <ui-checkbox label="Disabled" disabled></ui-checkbox>
    `,
  },
  'radio-group': {
    template: html`
      <ui-radio-group label="Plan" value="pro">
        <ui-radio value="free" label="Free"></ui-radio>
        <ui-radio value="pro" label="Pro"></ui-radio>
        <ui-radio value="team" label="Team" disabled></ui-radio>
      </ui-radio-group>
    `,
  },
  switch: {
    template: html`
      <ui-switch label="Off"></ui-switch>
      <ui-switch label="On" checked></ui-switch>
      <ui-switch label="Small" size="sm" checked></ui-switch>
      <ui-switch label="Disabled" disabled></ui-switch>
    `,
  },
  select: {
    template: html`
      <ui-select label="Country" value="fr">
        <ui-option value="de">Germany</ui-option>
        <ui-option value="fr">France</ui-option>
      </ui-select>
      <ui-select label="Disabled" disabled>
        <ui-option value="de">Germany</ui-option>
      </ui-select>
    `,
  },
  combobox: {
    template: html`
      <ui-combobox label="Fruit" placeholder="Search">
        <ui-option value="apple">Apple</ui-option>
        <ui-option value="pear">Pear</ui-option>
      </ui-combobox>
    `,
  },
  tabs: {
    template: html`
      <ui-tabs label="Inbox">
        <ui-tab value="open">Open</ui-tab>
        <ui-tab value="closed">Closed</ui-tab>
        <ui-tab value="spam" disabled>Spam</ui-tab>
        <ui-tab-panel value="open">12 open conversations.</ui-tab-panel>
        <ui-tab-panel value="closed">No closed conversations.</ui-tab-panel>
        <ui-tab-panel value="spam">Spam is turned off.</ui-tab-panel>
      </ui-tabs>
    `,
  },
  dialog: {
    template: html`
      <ui-dialog label="Rename project">
        <ui-input label="Name" value="Apollo"></ui-input>
        <ui-button slot="footer" variant="primary">Save</ui-button>
      </ui-dialog>
    `,
    // A modal dialog is centred in the viewport: capture the dialog itself.
    ready: async (root) => {
      const dialog = root.querySelector<HTMLElement & { open: boolean }>('ui-dialog')!;
      dialog.open = true;
      await frame();
      return dialog.shadowRoot!.querySelector('[part="panel"]')!;
    },
  },
  menu: {
    template: html`
      <ui-menu>
        <ui-button slot="trigger">Actions</ui-button>
        <ui-menu-item value="edit">Edit</ui-menu-item>
        <ui-menu-item value="copy">Duplicate</ui-menu-item>
        <ui-menu-item value="delete" disabled>Delete</ui-menu-item>
      </ui-menu>
    `,
    style: 'min-block-size: 11rem',
    // Opened from the keyboard, so the first item shows its focus ring.
    ready: async (root) => {
      root.querySelector<HTMLElement>('ui-button')!.focus();
      await userEvent.keyboard('{ArrowDown}');
      await frame();
    },
  },
  tooltip: {
    template: html`
      <ui-tooltip content="Saves a draft you can finish later" open>
        <ui-button slot="trigger">Save draft</ui-button>
      </ui-tooltip>
    `,
    // Centred, so the tooltip (centred on its trigger) stays inside the panel.
    style: 'align-items: center; padding-block-start: 4rem',
  },
  'data-grid': {
    template: html`
      <ui-data-grid
        label="People"
        selection="multiple"
        style="--ui-data-grid-height: 12rem; inline-size: 100%"
        .columns=${[
          { id: 'name', header: 'Name', sortable: true },
          { id: 'role', header: 'Role' },
        ]}
        .rows=${people}
        .selected=${['2']}
      ></ui-data-grid>
    `,
    ready: async (root) => {
      const grid = root.querySelector('ui-data-grid')!;
      await expect
        .poll(() => grid.shadowRoot!.querySelectorAll('[role="gridcell"]').length)
        .toBeGreaterThan(0);
    },
  },
  'focus-ring': {
    template: html`
      <ui-button>Focused button</ui-button>
      <ui-checkbox label="Next stop"></ui-checkbox>
    `,
    // A keyboard focus ring (focus-visible), which forced colours draw in Highlight.
    ready: async (root) => {
      root.querySelector<HTMLElement>('ui-button')!.focus();
      await userEvent.tab();
      await userEvent.tab({ shift: true });
    },
  },
};

let supported = false;
beforeAll(async () => {
  supported = await emulateForcedColors(true);
  if (server.browser === 'chromium') expect(supported, 'forced-colors emulation').toBe(true);
});
afterAll(async () => {
  await emulateForcedColors(false);
});

describe.each(Object.keys(PANELS))('%s', (name) => {
  test('forced colours', async (context) => {
    if (!supported) context.skip(`no forced-colors emulation in ${server.browser}`);
    const doc = document.documentElement;
    doc.dataset.uiTheme = 'light';
    doc.dir = 'ltr';
    const { template, ready, style = '' } = PANELS[name]!;
    const root = await fixture<HTMLElement>(html`
      <div
        data-testid="story-root"
        style="display: flex; flex-direction: column; align-items: start; gap: 12px; padding: 16px; inline-size: 320px; background: var(--ui-color-surface-default); color: var(--ui-color-text-default); ${style}"
      >
        ${template}
      </div>
    `);
    await Promise.all(
      [...root.querySelectorAll('*')].map(
        (el) => (el as Element & { updateComplete?: Promise<unknown> }).updateComplete,
      ),
    );
    const target = (await ready?.(root)) ?? root;
    await document.fonts.ready;
    await frame();
    await expect.element(page.elementLocator(target)).toMatchScreenshot(`${name}-forced-colors`);
  });
});
