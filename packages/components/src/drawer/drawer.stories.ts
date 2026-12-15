// Storybook stories for ui-drawer (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test; stories that show the open drawer open it
// in `play` and wait for the slide-in, so axe checks it too.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import '../checkbox/define.js';
import '../input/define.js';
import '../stack/define.js';
import './define.js';
import type { UiDrawer } from './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-drawer');

const filters = html`
  <ui-stack gap="md">
    <ui-input label="Search" type="search"></ui-input>
    <ui-checkbox label="Only open orders" checked></ui-checkbox>
    <ui-checkbox label="Include archived"></ui-checkbox>
  </ui-stack>
  <ui-button slot="footer" variant="secondary">Reset</ui-button>
  <ui-button slot="footer" variant="primary">Apply</ui-button>
`;

const meta: Meta = {
  title: 'Overlays/Drawer',
  component: 'ui-drawer',
  args: { ...args, label: 'Filters' },
  argTypes,
  render: (a) => html`
    <ui-button
      @click=${(e: Event) => ((e.target as HTMLElement).nextElementSibling as UiDrawer).show()}
      >Filters</ui-button
    >
    ${template(a, filters)}
  `,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiDrawer>('ui-drawer')!;
const panel = (el: UiDrawer) => el.shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;
/** Opens the drawer and waits for its slide-in, so axe checks the final position and colours. */
async function open(el: UiDrawer) {
  el.show();
  await el.updateComplete;
  await Promise.all(
    panel(el)
      .getAnimations()
      .map((a) => a.finished),
  );
}

/** Playground: change the controls; the button opens the drawer. */
export const Default: Story = {};

/** Open (modal, at the end edge): focus moves to the first field; the page behind is inert. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await open(el);
    await expect(panel(el).matches(':modal')).toBe(true);
    await expect(el.querySelector('ui-input')!.matches(':focus-within')).toBe(true);
  },
};

/** `placement="start"`: slides in from the start edge, for navigation. */
export const Start: Story = {
  render: () => html`
    <ui-drawer label="Menu" placement="start">
      <ui-button variant="ghost">Orders</ui-button>
      <ui-button variant="ghost">Customers</ui-button>
      <ui-button variant="ghost">Reports</ui-button>
    </ui-drawer>
  `,
  play: async ({ canvasElement }) => {
    await open(host(canvasElement));
  },
};

/** `placement="bottom"`: a sheet along the bottom edge, as tall as its content. */
export const Bottom: Story = {
  render: () => html`
    <ui-drawer label="Share" placement="bottom">
      <p>Anyone with the link can view this report.</p>
      <ui-button slot="footer" variant="primary">Copy link</ui-button>
    </ui-drawer>
  `,
  play: async ({ canvasElement }) => {
    await open(host(canvasElement));
  },
};

/**
 * `non-modal`: the page stays usable while the drawer is open (no backdrop, no scroll lock);
 * Tab moves on to the page after the drawer's last control, and Escape still closes it.
 */
export const NonModal: Story = {
  render: () => html`
    <ui-button>A control on the page</ui-button>
    <ui-drawer label="Details" non-modal>
      <p>Order 1042, placed today.</p>
      <ui-button slot="footer" variant="primary">Open order</ui-button>
    </ui-drawer>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await open(el);
    await expect(panel(el).matches(':popover-open')).toBe(true);
    await expect(panel(el).matches(':modal')).toBe(false);
    await expect(panel(el)).toHaveAttribute('role', 'dialog');
  },
};

/**
 * Long content scrolls inside the body; the title and footer stay put. Keep something focusable
 * in scrolling content (here the checkbox), so keyboard users can scroll it in every browser.
 */
export const LongContent: Story = {
  render: () => html`
    <ui-drawer label="Activity">
      ${Array.from(
        { length: 30 },
        (_, i) => html`<p>Event ${i + 1}: the order status changed.</p>`,
      )}
      <ui-checkbox label="Show system events"></ui-checkbox>
    </ui-drawer>
  `,
  play: async ({ canvasElement }) => {
    await open(host(canvasElement));
  },
};

/**
 * Escape, the close button and (with `light-dismiss`) a backdrop click fire a cancelable
 * `ui-close`. Opening from code fires nothing. (`play` uses the close button: Storybook's
 * synthetic key events do not reach the browser's dialog Escape handling.)
 */
export const KeyboardInteraction: Story = {
  args: { onClose: fn() },
  render: ({ onClose }) => html`
    <ui-drawer label="Rename" light-dismiss @ui-close=${onClose as () => void}>
      <ui-input label="Name"></ui-input>
    </ui-drawer>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await open(el);
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.click(el.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!);
    await expect(el.open).toBe(false);
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** Right to left: the end drawer sits at the left edge and slides in from there. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-drawer label="عوامل التصفية">
      <ui-input label="بحث"></ui-input>
      <ui-button slot="footer" variant="primary">تطبيق</ui-button>
    </ui-drawer>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await open(el);
    // The page box's left edge: the scroll lock keeps the scrollbar gutter, on the left in RTL.
    const left = document.documentElement.getBoundingClientRect().left;
    await expect(Math.abs(panel(el).getBoundingClientRect().left - left)).toBeLessThan(1);
  },
};
