// Storybook stories for ui-breadcrumbs and ui-breadcrumb-item (TDD §22). Args, controls and
// API tables come from the Custom Elements Manifest. Each story is also an axe test. Testing
// Library queries do not cross shadow roots, so play functions find the item hosts and assert
// on their shadow parts.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, userEvent } from 'storybook/test';

import './define.js';
import type { UiBreadcrumbItem } from './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-breadcrumbs');

/** Links go to `#` targets, so clicking one in Storybook does not leave the story. */
const items = html`
  <ui-breadcrumb-item href="#home">Home</ui-breadcrumb-item>
  <ui-breadcrumb-item href="#products">Products</ui-breadcrumb-item>
  <ui-breadcrumb-item href="#laptops">Laptops</ui-breadcrumb-item>
  <ui-breadcrumb-item href="#pro-14">Pro 14</ui-breadcrumb-item>
  <ui-breadcrumb-item>Reviews</ui-breadcrumb-item>
`;

const meta: Meta = {
  title: 'Navigation/Breadcrumbs',
  component: 'ui-breadcrumbs',
  subcomponents: { 'ui-breadcrumb-item': 'ui-breadcrumb-item' },
  args: { ...args, label: 'Breadcrumb' },
  argTypes,
  render: (a) => template(a, items),
};
export default meta;

type Story = StoryObj;

const itemsOf = (root: HTMLElement) => [
  ...root.querySelectorAll<UiBreadcrumbItem>('ui-breadcrumb-item'),
];
/** The item's link or current-page text (`part="control"`). */
const control = (item: UiBreadcrumbItem) =>
  item.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!;
/** The collapsed-items button, in the first item's shadow root. */
const expander = async (root: HTMLElement) => {
  const first = itemsOf(root)[0]!;
  await first.updateComplete;
  return first.shadowRoot!.querySelector('button')!;
};

/** Playground: change the controls. The last item is the current page. */
export const Default: Story = {};

/** A short trail: a link to the parent page and the current page. */
export const Short: Story = {
  render: () => html`
    <ui-breadcrumbs label="Breadcrumb">
      <ui-breadcrumb-item href="#settings">Settings</ui-breadcrumb-item>
      <ui-breadcrumb-item>Notifications</ui-breadcrumb-item>
    </ui-breadcrumbs>
  `,
};

/**
 * `max-items="3"`: the middle items collapse behind a button after the first item. Activating
 * it shows them all and moves focus to the first one it revealed.
 */
export const Collapsed: Story = {
  args: { maxItems: 3, expandLabel: 'Show all' },
  play: async ({ canvasElement }) => {
    const items = itemsOf(canvasElement);
    await expect(items.map((item) => item.hidden)).toEqual([false, true, true, false, false]);
    const button = await expander(canvasElement);
    await expect(button).toHaveAccessibleName('Show all');
    await userEvent.click(button);
    await expect(items.some((item) => item.hidden)).toBe(false);
    await expect(items[1]!.shadowRoot!.activeElement).toBe(control(items[1]!));
  },
};

/** Without `expand-label`, the button is named by the collapsed items. */
export const CollapsedDefaultName: Story = {
  args: { maxItems: 2 },
  play: async ({ canvasElement }) => {
    await expect(await expander(canvasElement)).toHaveAccessibleName('Products, Laptops, Pro 14');
  },
};

/** A linked current page is still marked with `aria-current="page"`. */
export const LinkedCurrentPage: Story = {
  render: () => html`
    <ui-breadcrumbs label="Breadcrumb">
      <ui-breadcrumb-item href="#home">Home</ui-breadcrumb-item>
      <ui-breadcrumb-item href="#orders">Orders</ui-breadcrumb-item>
    </ui-breadcrumbs>
  `,
  play: async ({ canvasElement }) => {
    const last = itemsOf(canvasElement)[1]!;
    await last.updateComplete;
    await expect(control(last).localName).toBe('a');
    await expect(control(last)).toHaveAttribute('aria-current', 'page');
  },
};

/**
 * Long page names are cut off at `--ui-breadcrumb-item-max-width` (16rem) and the trail wraps
 * onto more lines in a narrow container.
 */
export const LongNames: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem">
      <ui-breadcrumbs label="Breadcrumb">
        <ui-breadcrumb-item href="#home">Home</ui-breadcrumb-item>
        <ui-breadcrumb-item href="#customers">Customers and partners in Europe</ui-breadcrumb-item>
        <ui-breadcrumb-item href="#acme">
          Acme Corporation International Holding Limited
        </ui-breadcrumb-item>
        <ui-breadcrumb-item>Invoice 2026-000418 for the third quarter</ui-breadcrumb-item>
      </ui-breadcrumbs>
    </div>
  `,
};

/** Right to left: the trail starts on the right. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-breadcrumbs label="مسار التنقل">
      <ui-breadcrumb-item href="#home">الرئيسية</ui-breadcrumb-item>
      <ui-breadcrumb-item href="#products">المنتجات</ui-breadcrumb-item>
      <ui-breadcrumb-item>المراجعات</ui-breadcrumb-item>
    </ui-breadcrumbs>
  `,
};
