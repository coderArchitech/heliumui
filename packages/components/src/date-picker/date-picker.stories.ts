// Storybook stories for ui-date-picker (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline. Values are
// fixed dates so the stories do not change from day to day; play functions reach the inner
// input and the calendar through the shadow root.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiDatePicker } from './date-picker.js';

const { args, argTypes, template } = getStorybookHelpers('ui-date-picker');

const meta: Meta = {
  title: 'Forms/Date picker',
  component: 'ui-date-picker',
  args: { ...args, label: 'Start date', value: '2026-11-26' },
  argTypes,
  render: (a) => html`<div style="max-inline-size: 20rem">${template(a)}</div>`,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, i = 0) =>
  root.querySelectorAll<UiDatePicker>('ui-date-picker')[i]!;
const input = (el: UiDatePicker) => el.shadowRoot!.querySelector<HTMLInputElement>('input')!;
/**
 * Replaces the input's text: user-event's clear() cannot focus an input in a shadow root, so
 * type over a full selection instead.
 */
const replace = { initialSelectionStart: 0, initialSelectionEnd: Number.MAX_SAFE_INTEGER };
const toggle = (el: UiDatePicker) => el.shadowRoot!.querySelector<HTMLButtonElement>('.toggle')!;
const day = (el: UiDatePicker, iso: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[data-date="${iso}"]`)!;
const weekend = (iso: string) => [0, 6].includes(new Date(`${iso}T00:00`).getDay());

/** Playground: change the controls. */
export const Default: Story = {};

/** Empty, with a hint; the placeholder shows the locale's pattern. */
export const WithHint: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem">
      <ui-date-picker label="Start date" hint="The first day of the contract"></ui-date-picker>
    </div>
  `,
};

/** Sizes `sm`, `md` and `lg`. */
export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 20rem">
      <ui-date-picker label="Small" size="sm" value="2026-11-26"></ui-date-picker>
      <ui-date-picker label="Medium" value="2026-11-26"></ui-date-picker>
      <ui-date-picker label="Large" size="lg" value="2026-11-26"></ui-date-picker>
    </div>
  `,
};

/** The calendar open, with `min`, `max` and weekends unavailable (`isDateDisabled`). */
export const Open: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 24rem">
      <ui-date-picker
        label="Delivery date"
        value="2026-11-26"
        min="2026-11-09"
        max="2026-12-18"
        .isDateDisabled=${weekend}
      ></ui-date-picker>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(toggle(el));
    await expect(el.open).toBe(true);
  },
};

/** German: typed and shown as `DD.MM.YYYY`, weeks from Monday. */
export const Localized: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem">
      <ui-date-picker lang="de" label="Startdatum" value="2026-11-26"></ui-date-picker>
    </div>
  `,
};

/** `disabled` and `readonly`. */
export const DisabledAndReadonly: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 20rem">
      <ui-date-picker label="Disabled" disabled value="2026-11-26"></ui-date-picker>
      <ui-date-picker label="Read-only" readonly value="2026-11-26"></ui-date-picker>
    </div>
  `,
};

/** Text that is not a date shows an error once the user leaves the field. */
export const Invalid: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem">
      <ui-date-picker label="Start date"></ui-date-picker>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    // Enter commits the text (the browser's own `change` on blur ignores synthetic typing);
    // user-event's tab() does not see focus inside a shadow root, so blur directly.
    await userEvent.type(input(el), '31/31/2026{Enter}');
    input(el).blur();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(el.shadowRoot!.querySelector('[part="error"]')).toHaveTextContent(
      'Enter a valid date.',
    );
  },
};

/** Typing, the calendar keys and picking; `input`/`change` fire on user actions only. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <div style="max-inline-size: 20rem; min-block-size: 24rem">
      <ui-date-picker
        label="Start date"
        value="2026-11-26"
        @change=${onChange as () => void}
      ></ui-date-picker>
    </div>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(input(el));
    await userEvent.keyboard('{ArrowDown}');
    await expect(el.open).toBe(true);
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    await expect(el.value).toBe('2026-12-04');
    await expect(el.open).toBe(false);
    await userEvent.type(input(el), '1/15/2027{Enter}', replace);
    await expect(el.value).toBe('2027-01-15');
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    el.value = '2026-11-26'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** In a form: `required`, submit, pick, reset. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 20rem; min-block-size: 30rem; align-content: start"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-date-picker label="Start date" name="start" value="2026-11-26" required></ui-date-picker>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Save</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.type(input(el), '{Backspace}{Enter}', replace);
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await userEvent.click(toggle(el));
    await userEvent.click(day(el, toISO(el)));
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByText('Reset'));
    await expect(el.value).toBe('2026-11-26');
  },
};

/** The tabbable day of the open calendar (today, as the field is empty). */
const toISO = (el: UiDatePicker) =>
  el.shadowRoot!.querySelector<HTMLElement>('td[tabindex="0"]')!.dataset.date!;

/** Right to left: the calendar aligns to the field's right edge and the arrows swap. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 24rem">
      <ui-date-picker label="Start date" value="2026-11-26"></ui-date-picker>
    </div>
  `,
  play: async ({ canvasElement }) => {
    await userEvent.click(toggle(host(canvasElement)));
  },
};
