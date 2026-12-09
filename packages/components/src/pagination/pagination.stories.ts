// Storybook stories for ui-pagination (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';
import type { UiPagination } from './pagination.js';

const { args, argTypes, template } = getStorybookHelpers('ui-pagination');

const meta: Meta = {
  title: 'Navigation/Pagination',
  component: 'ui-pagination',
  args: { ...args, total: 248, page: 3 },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiPagination>('ui-pagination')!;
const button = (root: HTMLElement, label: string) =>
  host(root).shadowRoot!.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Few pages: every page is listed. */
export const FewPages: Story = { args: { total: 42, page: 1 } };

/** With `pageSizes`, a select changes the page size. */
export const WithPageSizes: Story = {
  render: () => html`
    <ui-pagination total="248" page="12" .pageSizes=${[10, 25, 50, 100]}></ui-pagination>
  `,
};

/** `disabled`, for example while a page loads. */
export const Disabled: Story = { args: { disabled: true } };

/** No items: one empty page and no range. */
export const Empty: Story = { args: { total: 0, page: 1 } };

/** Buttons are reached with Tab; `ui-change` fires on user actions only. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <ui-pagination total="100" page="1" @ui-change=${onChange as () => void}></ui-pagination>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(button(canvasElement, 'Next page'));
    await expect(el.page).toBe(2);
    await userEvent.click(button(canvasElement, 'Page 5'));
    await expect(el.page).toBe(5);
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    el.page = 1; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** Right to left: previous points to the inline start. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`<ui-pagination total="248" page="3"></ui-pagination>`,
};
