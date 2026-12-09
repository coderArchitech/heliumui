// Storybook stories for ui-details (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../badge/define.js';
import './define.js';
import type { UiDetails } from './details.js';

const { args, argTypes, template } = getStorybookHelpers('ui-details');

const meta: Meta = {
  title: 'Navigation/Details',
  component: 'ui-details',
  args: { ...args, label: 'Shipping and delivery' },
  argTypes,
  render: (a) => template(a, html`Orders ship within 2 business days from our warehouse.`),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiDetails>('ui-details')!;
const summary = (root: HTMLElement) => host(root).shadowRoot!.querySelector('summary')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `open`: the content is shown. */
export const Open: Story = { args: { open: true } };

/** `disabled`: the summary stays focusable but does not toggle. */
export const Disabled: Story = { args: { disabled: true } };

/** Rich summary in the `label` slot and a count in `suffix`. */
export const WithSlots: Story = {
  render: () => html`
    <ui-details>
      <span slot="label">Open issues</span>
      <ui-badge slot="suffix">4</ui-badge>
      Four issues need a reply.
    </ui-details>
  `,
};

/** Click, Enter or Space on the summary toggles; `ui-open` and `ui-close` fire on user actions only. */
export const KeyboardInteraction: Story = {
  args: { onOpen: fn(), onClose: fn() },
  render: ({ onOpen, onClose }) => html`
    <ui-details
      label="Shipping and delivery"
      @ui-open=${onOpen as () => void}
      @ui-close=${onClose as () => void}
      >Orders ship within 2 business days.</ui-details
    >
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await expect(el.shadowRoot!.activeElement).toBe(summary(canvasElement));
    // Enter on the summary is native activation (browser tests cover it); Testing Library's
    // simulated keys do not activate a <summary>, so the story clicks.
    await userEvent.click(summary(canvasElement));
    await expect(el.open).toBe(true);
    await userEvent.click(summary(canvasElement));
    await expect(el.open).toBe(false);
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
    el.open = true; // from code: no event
    await el.updateComplete;
    await expect(args.onOpen).toHaveBeenCalledOnce();
  },
};

/** Right to left: the chevron sits at the inline end. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`<ui-details label="الشحن والتوصيل" open>يتم الشحن خلال يومين.</ui-details>`,
};
