// Storybook stories for ui-accordion (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, userEvent } from 'storybook/test';

import './define.js';
import type { UiAccordion } from './accordion.js';

const { args, argTypes, template } = getStorybookHelpers('ui-accordion');

const items = html`
  <ui-details label="How long does shipping take?" open>
    Orders ship within 2 business days.
  </ui-details>
  <ui-details label="Can I return an item?">Returns are free for 30 days.</ui-details>
  <ui-details label="Is there a warranty?">Every device has a 2-year warranty.</ui-details>
`;

const meta: Meta = {
  title: 'Navigation/Accordion',
  component: 'ui-accordion',
  args,
  argTypes,
  render: (a) => template(a, items),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiAccordion>('ui-accordion')!;
const summary = (el: UiAccordion, i: number) => el.items[i]!.shadowRoot!.querySelector('summary')!;

/** Playground: one item open at a time. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(summary(el, 1));
    await expect(el.items.map((item) => item.open)).toEqual([false, true, false]);
  },
};

/** `multiple`: items open and close independently. */
export const Multiple: Story = {
  args: { multiple: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(summary(el, 2));
    await expect(el.items.map((item) => item.open)).toEqual([true, false, true]);
  },
};

/** ArrowDown, ArrowUp, Home and End move between the summaries; disabled items are skipped. */
export const KeyboardInteraction: Story = {
  render: () => html`
    <ui-accordion>
      <ui-details label="Account">Name and email.</ui-details>
      <ui-details label="Security" disabled>Managed by your organisation.</ui-details>
      <ui-details label="Notifications">Email and push.</ui-details>
    </ui-accordion>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.items[0]!.focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(el.items[2]!.matches(':focus-within')).toBe(true);
    await userEvent.keyboard('{Home}');
    await expect(el.items[0]!.matches(':focus-within')).toBe(true);
  },
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-accordion>
      <ui-details label="الشحن" open>يتم الشحن خلال يومين.</ui-details>
      <ui-details label="الإرجاع">الإرجاع مجاني لمدة 30 يومًا.</ui-details>
    </ui-accordion>
  `,
};
