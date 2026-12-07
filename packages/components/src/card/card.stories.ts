// Storybook stories for ui-card (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';
import type { UiCard } from './card.js';

const { args, argTypes, template } = getStorybookHelpers('ui-card');

/** A decorative media block (no image download, so stories stay deterministic). */
const picture = html`<div
  slot="media"
  role="img"
  aria-label="Abstract pattern"
  style="block-size: 8rem; background: linear-gradient(135deg, var(--ui-color-selection-bg), var(--ui-color-surface-sunken))"
></div>`;

const button = (text: string, variant = 'secondary') =>
  html`<button
    style="min-block-size: var(--ui-control-height-sm); padding-inline: var(--ui-space-inline-sm); border: var(--ui-border-width) solid var(--ui-color-action-secondary-border); border-radius: var(--ui-radius-control); background: var(--ui-color-action-${variant}-bg); color: var(--ui-color-action-${variant}-fg); font: var(--ui-font-label-md)"
  >
    ${text}
  </button>`;

const meta: Meta = {
  title: 'Layout/Card',
  component: 'ui-card',
  args,
  argTypes,
  render: (a) =>
    html`<div style="max-inline-size: 22rem">
      ${template(
        a,
        html`<h3 slot="header">Quarterly report</h3>
          <p style="margin: 0">
            Revenue grew 12% over the last quarter, driven by the EMEA region.
          </p>
          <span slot="footer" style="color: var(--ui-color-text-muted)">Updated 2 days ago</span>`,
      )}
    </div>`,
};
export default meta;

type Story = StoryObj;

const linkOf = (canvasElement: HTMLElement, index = 0) =>
  canvasElement
    .querySelectorAll<UiCard>('ui-card')
    [index]!.shadowRoot!.querySelector<HTMLAnchorElement>('[part="control"]')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Media at the top, then header, body and footer actions. */
export const WithMedia: Story = {
  render: () =>
    html`<div style="max-inline-size: 22rem">
      <ui-card>
        ${picture}
        <h3 slot="header">Design system workshop</h3>
        <p style="margin: 0">Two days on tokens, theming and accessible components.</p>
        <div slot="footer">${button('Register', 'primary')}${button('Details')}</div>
      </ui-card>
    </div>`,
};

/** Only the sections with content are rendered. */
export const Sections: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 22rem">
      <ui-card><p style="margin: 0">Body only.</p></ui-card>
      <ui-card><h3 slot="header">Header only</h3></ui-card>
      <ui-card>
        <h3 slot="header">Header and footer</h3>
        <span slot="footer">${button('Edit')}</span>
      </ui-card>
    </div>`,
};

/**
 * `href` makes the whole card a link named by its header. Footer controls stay separate.
 * Clicking the body follows the link; clicking a footer button does not.
 */
export const Clickable: Story = {
  render: () =>
    html`<div style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 22rem">
      <ui-card href="#enterprise">
        ${picture}
        <h3 slot="header">Enterprise plan</h3>
        <p style="margin: 0">SSO, audit logs and a dedicated success manager.</p>
        <div slot="footer">${button('Compare plans')}</div>
      </ui-card>
    </div>`,
  play: async ({ canvasElement }) => {
    const link = linkOf(canvasElement);
    await expect(link).toHaveAttribute('href', '#enterprise');
    const followed = fn((e: Event) => e.preventDefault());
    link.addEventListener('click', followed);
    const footerButton = canvasElement.querySelector('button')!;
    await userEvent.click(footerButton);
    await expect(followed).not.toHaveBeenCalled();
    link.removeEventListener('click', followed);
  },
};

/** Keyboard: Tab moves to the card's link, and the focus ring surrounds the whole card. */
export const KeyboardFocus: Story = {
  render: () =>
    html`<div style="max-inline-size: 22rem">
      <ui-card href="#settings">
        <h3 slot="header">Workspace settings</h3>
        <p style="margin: 0">Members, roles and billing.</p>
      </ui-card>
    </div>`,
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<UiCard>('ui-card')!;
    // user-event's tab() does not enter shadow roots; the unit tests press a real Tab.
    linkOf(canvasElement).focus();
    await expect(card.shadowRoot!.activeElement).toBe(linkOf(canvasElement));
    await expect(card).toHaveProperty('href', '#settings');
  },
};

/** A grid of cards with uneven content: bodies stretch, so footers line up. */
export const Grid: Story = {
  render: () =>
    html`<div
      style="display: grid; grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr)); gap: var(--ui-space-gap-md)"
    >
      ${['Starter', 'Team', 'Business'].map(
        (name, i) =>
          html`<ui-card href=${`#${name.toLowerCase()}`}>
            <h3 slot="header">${name}</h3>
            <p style="margin: 0">${'Everything in the previous plan, and more. '.repeat(i + 1)}</p>
            <span slot="footer" style="color: var(--ui-color-text-muted)"
              >${(i + 1) * 10} € a month</span
            >
          </ui-card>`,
      )}
    </div>`,
};

/** Long content wraps; the card never scrolls horizontally. */
export const LongContent: Story = {
  render: () =>
    html`<div style="max-inline-size: 16rem">
      <ui-card>
        <h3 slot="header">
          An exceptionally long card title that needs to wrap onto several lines
        </h3>
        <p style="margin: 0; overflow-wrap: anywhere">
          https://example.com/a/very/long/url/without/any/spaces/that/must/wrap/inside/the/card
        </p>
      </ui-card>
    </div>`,
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style="max-inline-size: 22rem">
      <ui-card href="#rtl">
        <h3 slot="header">تقرير ربع سنوي</h3>
        <p style="margin: 0">نما الإيراد بنسبة ١٢٪ في الربع الأخير.</p>
        <span slot="footer">${button('مشاركة')}</span>
      </ui-card>
    </div>`,
};
