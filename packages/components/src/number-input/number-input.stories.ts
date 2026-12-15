// Storybook stories for ui-number-input (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host with
// `canvasElement.querySelector` and reach the inner `<input>` through its `control` part.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getTranslation } from '@heliumui/core/localize';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiNumberInput } from './number-input.js';

const { args, argTypes, template } = getStorybookHelpers('ui-number-input');

const meta: Meta = {
  title: 'Forms/Number input',
  component: 'ui-number-input',
  args: { ...args, label: 'Quantity' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const stack = (content: unknown) =>
  html`<div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
    ${content}
  </div>`;

const host = (root: HTMLElement, index = 0) =>
  root.querySelectorAll<UiNumberInput>('ui-number-input')[index]!;
const control = (el: UiNumberInput) =>
  el.shadowRoot!.querySelector<HTMLInputElement>('[part="control"]')!;
const stepper = (el: UiNumberInput, name: string) =>
  el.shadowRoot!.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Sizes `sm`, `md` and `lg` follow the density's control heights. */
export const Sizes: Story = {
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-number-input size=${s} label="Size ${s}" value="12"></ui-number-input>`,
      ),
    ),
};

/** Help text in `hint`; prefix and suffix hold currency symbols or units. */
export const WithHintPrefixAndSuffix: Story = {
  render: () =>
    stack(html`
      <ui-number-input label="Seats" min="1" max="500" value="25" hint="Up to 500 per workspace.">
      </ui-number-input>
      <ui-number-input label="Weight" min="0" step="0.1" value="2.5">
        <span slot="suffix">kg</span>
      </ui-number-input>
      <ui-number-input min="0">
        <span slot="label">Budget <em>(per month)</em></span>
        <span slot="prefix" aria-hidden="true">€</span>
      </ui-number-input>
    `),
};

/**
 * The arrow keys step by `step`, Page Up and Page Down by ten steps, Home and End go to `min`
 * and `max`. The stepper buttons do the same with the pointer.
 */
export const Stepping: Story = {
  args: { onInput: fn() },
  render: ({ onInput }) =>
    html`<ui-number-input
      label="Quantity"
      min="0"
      max="50"
      step="5"
      value="10"
      @input=${onInput as () => void}
    ></ui-number-input>`,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    control(el).focus();
    await userEvent.keyboard('{ArrowUp}');
    await expect(el.value).toBe('15');
    await userEvent.keyboard('{PageUp}');
    await expect(el.value).toBe('50');
    await expect(stepper(el, 'Increase')).toBeDisabled();
    await userEvent.keyboard('{Home}');
    await expect(el.value).toBe('0');
    await userEvent.click(stepper(el, 'Increase'));
    await expect(el.value).toBe('5');
    await expect(args.onInput).toHaveBeenCalledTimes(4);
    el.value = '20'; // from code: no event
    await expect(args.onInput).toHaveBeenCalledTimes(4);
  },
};

/** The number shows in the page language's format and is typed the same way. `step="any"` allows the decimals. */
export const LocaleFormatting: Story = {
  render: () =>
    stack(html`
      <ui-number-input label="English" lang="en" value="1234567.891" step="any"></ui-number-input>
      <ui-number-input label="Deutsch" lang="de" value="1234567.891" step="any"></ui-number-input>
      <ui-number-input label="Français" lang="fr" value="1234567.891" step="any"></ui-number-input>
      <ui-number-input label="हिन्दी" lang="hi" value="1234567.891" step="any"></ui-number-input>
    `),
  play: async ({ canvasElement }) => {
    const de = host(canvasElement, 1);
    await expect(control(de).value).toBe('1.234.567,891');
    const all = { initialSelectionStart: 0, initialSelectionEnd: control(de).value.length };
    await userEvent.type(control(de), '2.500,75', all);
    await userEvent.tab();
    await expect(de.value).toBe('2500.75');
  },
};

/** `formatOptions` takes `Intl.NumberFormat` options, such as a currency or a unit. */
export const FormatOptions: Story = {
  render: () =>
    stack(html`
      <ui-number-input
        label="Price"
        min="0"
        step="0.01"
        value="1499"
        .formatOptions=${{ style: 'currency', currency: 'EUR' }}
      ></ui-number-input>
      <ui-number-input
        label="Distance"
        min="0"
        value="42.2"
        step="any"
        .formatOptions=${{ style: 'unit', unit: 'kilometer' }}
      ></ui-number-input>
      <ui-number-input
        label="Year"
        min="1900"
        max="2100"
        value="2026"
        .formatOptions=${{ useGrouping: false }}
      ></ui-number-input>
    `),
};

/** Disabled and read-only fields; the stepper buttons are disabled too. */
export const DisabledAndReadonly: Story = {
  render: () =>
    stack(html`
      <ui-number-input label="Disabled" value="3" disabled></ui-number-input>
      <ui-number-input label="Read-only" value="42" readonly></ui-number-input>
    `),
};

/** Text that is not a number, and values out of range or off step, show an error after blur. */
export const Invalid: Story = {
  render: () =>
    stack(html`
      <ui-number-input label="Quantity" required></ui-number-input>
      <ui-number-input label="Discount (%)" min="0" max="100" value="120"></ui-number-input>
    `),
  play: async ({ canvasElement }) => {
    const quantity = host(canvasElement, 0);
    const discount = host(canvasElement, 1);
    await expect(quantity.matches(':state(user-invalid)')).toBe(false);
    await userEvent.type(control(quantity), 'ten');
    await userEvent.tab();
    await expect(quantity.matches(':state(user-invalid)')).toBe(true);
    await expect(control(quantity)).toHaveAttribute('aria-invalid', 'true');
    await expect(quantity.shadowRoot!.querySelector('[part="error"]')!.textContent).toBe(
      'Enter a number.',
    );
    discount.reportValidity();
    await discount.updateComplete;
    await expect(discount.validity.rangeOverflow).toBe(true);
    await expect(control(discount)).toHaveAttribute('aria-invalid', 'true');
  },
};

/** Inside a form: submit validates, Enter submits, reset restores the initial values. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-number-input name="seats" label="Seats" min="1" required></ui-number-input>
      <ui-number-input name="months" label="Months" min="1" max="36" value="12"></ui-number-input>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Order</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const seats = host(canvasElement, 0);
    const months = host(canvasElement, 1);
    await userEvent.click(canvas.getByText('Order'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(seats.matches(':state(user-invalid)')).toBe(true);
    await expect(seats).toHaveFocus();
    await userEvent.type(control(seats), '1200{Enter}');
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.get('seats')).toBe('1200');
    await expect(data.get('months')).toBe('12');
    await expect(control(seats).value).toBe('1,200');
    await userEvent.click(canvas.getByText('Reset'));
    await expect(seats.value).toBe('');
    await expect(months.value).toBe('12');
  },
};

/** Compact density keeps the field and the stepper buttons at least 24 px (WCAG 2.5.8). */
export const CompactTargetSize: Story = {
  globals: { density: 'compact' },
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-number-input size=${s} label="Size ${s}"></ui-number-input>`,
      ),
    ),
  play: async ({ canvasElement }) => {
    for (const el of canvasElement.querySelectorAll('ui-number-input')) {
      await el.updateComplete;
      const targets = [
        el.shadowRoot!.querySelector('[part="field"]')!,
        ...el.shadowRoot!.querySelectorAll('button'),
      ];
      for (const t of targets) {
        const box = t.getBoundingClientRect();
        await expect(box.height).toBeGreaterThanOrEqual(24);
        await expect(box.width).toBeGreaterThanOrEqual(24);
      }
    }
  },
};

/** Right to left: the prefix sits at the right, the stepper buttons at the left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    stack(html`
      <ui-number-input label="الكمية" lang="ar" value="1250" min="0" hint="الحد الأقصى ٥٠٠٠">
        <span slot="suffix">كغ</span>
      </ui-number-input>
    `),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    const input = control(el).getBoundingClientRect();
    // The Arabic pack is registered in Storybook's preview; English when it is not.
    const plus = stepper(el, getTranslation('ar').increment).getBoundingClientRect();
    await expect(plus.right).toBeLessThanOrEqual(input.left);
  },
};
