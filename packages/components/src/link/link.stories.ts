// Storybook stories for ui-link (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host and assert
// on its shadow root; with delegatesFocus the host is document.activeElement while its inner
// link has focus.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';
import type { UiLink } from './link.js';

const { args, argTypes, template } = getStorybookHelpers('ui-link');

const meta: Meta = {
  title: 'Navigation/Link',
  component: 'ui-link',
  args: { ...args, href: '#' },
  argTypes,
  render: (a) => template(a, html`Read the release notes`),
};
export default meta;

type Story = StoryObj;

const hostOf = (canvasElement: HTMLElement, index = 0) =>
  canvasElement.querySelectorAll<UiLink>('ui-link')[index]!;
const anchorOf = (host: UiLink) => host.shadowRoot!.querySelector('a')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `inline` (the default) sits in running text, underlined, in the surrounding font. */
export const Inline: Story = {
  render: () =>
    html`<p style="font: var(--ui-font-body-md); max-inline-size: 40ch">
      Invoices are sent on the first working day of the month. Read
      <ui-link href="#billing">how billing periods work</ui-link> before you change your plan, or
      <ui-link href="#support">contact support</ui-link>.
    </p>`,
};

/** `standalone` links stand on their own, in the label font, underlined on hover. */
export const Standalone: Story = {
  render: () =>
    html`<div style="display: flex; flex-direction: column; gap: var(--ui-space-gap-md)">
      <ui-link variant="standalone" href="#all">View all invoices</ui-link>
      <ui-link variant="standalone" href="#settings">Billing settings</ui-link>
    </div>`,
};

/**
 * `external` shows the external-link icon and opens in a new tab; screen readers hear
 * "opens in a new tab", translated with the page language.
 */
export const External: Story = {
  render: () =>
    html`<p style="font: var(--ui-font-body-md)">
      Payments are processed by
      <ui-link href="https://example.com" external>our payment partner</ui-link>.
    </p>`,
  play: async ({ canvasElement }) => {
    const a = anchorOf(hostOf(canvasElement));
    await expect(a).toHaveAttribute('target', '_blank');
    await expect(a).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(a.textContent).toContain('opens in a new tab');
  },
};

/** Long link text wraps with the paragraph. */
export const LongText: Story = {
  render: () =>
    html`<p style="font: var(--ui-font-body-md); max-inline-size: 24ch">
      See
      <ui-link href="#policy" external
        >the data processing agreement and its annexes for enterprise customers</ui-link
      >.
    </p>`,
};

/** Enter follows the focused link. */
export const KeyboardInteraction: Story = {
  args: { onClick: fn() },
  render: ({ onClick }) =>
    html`<ui-link
      href="#keyboard"
      @click=${(e: Event) => {
        e.preventDefault();
        (onClick as () => void)();
      }}
      >Keyboard link</ui-link
    >`,
  play: async ({ args, canvasElement }) => {
    const host = hostOf(canvasElement);
    host.focus();
    await expect(host).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

/** Right to left: the external icon sits at the inline end. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<p style="font: var(--ui-font-body-md)">
      <ui-link href="https://example.com" external>موقع الشريك</ui-link>
    </p>`,
};
