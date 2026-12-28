// Storybook stories for ui-app-shell (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline. The shell's
// minimum height is lowered so the stories fit the canvas.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiAppShell } from './app-shell.js';

const { args, argTypes, template } = getStorybookHelpers('ui-app-shell');

const linkStyle =
  'display: block; padding: var(--ui-space-2) var(--ui-space-3); border-radius: var(--ui-radius-control); color: var(--ui-color-text-link)';

const content = html`
  <strong slot="header" style="font: var(--ui-font-heading-sm)">Acme Orders</strong>
  <ul slot="nav" style="margin: 0; padding: 0; list-style: none">
    <li><a href="#orders" aria-current="page" style=${linkStyle}>Orders</a></li>
    <li><a href="#customers" style=${linkStyle}>Customers</a></li>
    <li><a href="#reports" style=${linkStyle}>Reports</a></li>
  </ul>
  <h1 style="margin-block-start: 0; font: var(--ui-font-heading-lg)">Orders</h1>
  <p>Twelve orders are waiting to ship.</p>
  <ui-button variant="primary">New order</ui-button>
  <span slot="footer">© 2026 Acme Inc.</span>
`;

const meta: Meta = {
  title: 'Layout/App shell',
  component: 'ui-app-shell',
  args: {
    ...args,
    navLabel: 'Main',
    skipLabel: 'Skip to main content',
    style: '--ui-app-shell-min-height: 22rem',
  },
  argTypes,
  // Full width of the canvas: side by side from 48rem of the shell's own width, one column
  // below that (see Collapsed), so the example reflows on a narrow screen.
  render: (a) => template(a, content),
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiAppShell>('ui-app-shell')!;
const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

/** Playground: header, side navigation, main content and footer, side by side from 48rem. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    // The layout follows the shell's own width (the canvas is 1200 px wide in the test run).
    const wide = el.getBoundingClientRect().width >= 48 * parseFloat(getComputedStyle(el).fontSize);
    await expect(part(el, 'nav').checkVisibility()).toBe(wide);
    await expect(part(el, 'control').checkVisibility()).toBe(!wide);
  },
};

/** Narrower than 48rem: the navigation hides behind a button in the header. */
export const Collapsed: Story = {
  render: (a) => html`<div style="max-inline-size: 30rem">${template(a, content)}</div>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await expect(part(el, 'control').checkVisibility()).toBe(true);
    await expect(part(el, 'nav').checkVisibility()).toBe(false);
  },
};

/** The button shows the navigation above the main content and fires `ui-open`; Escape hides it again. */
export const NavigationOpen: Story = {
  args: { onOpen: fn() },
  render: ({ onOpen, ...a }) =>
    html`<div style="max-inline-size: 30rem" @ui-open=${onOpen as () => void}>
      ${template(a, content)}
    </div>`,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(part(el, 'control'));
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(el.navOpen).toBe(true);
    await expect(part(el, 'control')).toHaveAttribute('aria-expanded', 'true');
    await expect(part(el, 'nav').checkVisibility()).toBe(true);
  },
};

/** Without navigation or footer: a header and the main content in one column. */
export const HeaderOnly: Story = {
  render: () => html`
    <ui-app-shell skip-label="Skip to main content" style="--ui-app-shell-min-height: 16rem">
      <strong slot="header" style="font: var(--ui-font-heading-sm)">Acme Orders</strong>
      <h1 style="margin-block-start: 0; font: var(--ui-font-heading-lg)">Settings</h1>
      <p>No side navigation on this page.</p>
    </ui-app-shell>
  `,
};

/** The skip link is the first tab stop; it shows while focused and moves focus to the main content. */
export const SkipLink: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    const link = el.shadowRoot!.querySelector<HTMLAnchorElement>('.skip')!;
    link.focus();
    await expect(link.getBoundingClientRect().width).toBeGreaterThan(20);
    await userEvent.keyboard('{Enter}');
    await expect(el.shadowRoot!.activeElement).toBe(part(el, 'body'));
    link.focus(); // show it in the final state
  },
};

/** Right to left: the navigation is on the right. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<ui-app-shell
      nav-label="رئيسي"
      skip-label="انتقل إلى المحتوى"
      style="--ui-app-shell-min-height: 18rem"
    >
      <strong slot="header">أكمي</strong>
      <ul slot="nav" style="margin: 0; padding: 0; list-style: none">
        <li><a href="#orders" style=${linkStyle}>الطلبات</a></li>
        <li><a href="#customers" style=${linkStyle}>العملاء</a></li>
      </ul>
      <h1 style="margin-block-start: 0; font: var(--ui-font-heading-lg)">الطلبات</h1>
    </ui-app-shell>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await expect(part(el, 'nav').checkVisibility()).toBe(true);
    await expect(part(el, 'nav').getBoundingClientRect().left).toBeGreaterThan(
      part(el, 'body').getBoundingClientRect().left,
    );
  },
};
