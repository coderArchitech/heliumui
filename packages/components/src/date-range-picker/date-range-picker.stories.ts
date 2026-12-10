// Storybook stories for ui-date-range-picker (TDD §22). Args, controls and API tables come from
// the Custom Elements Manifest. Each story is also an axe test and a visual baseline. Values and
// presets are fixed dates so the stories do not change from day to day; play functions reach the
// inner input and the calendar through the shadow root.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { DateRangePreset, UiDateRangePicker } from './date-range-picker.js';

const { args, argTypes, template } = getStorybookHelpers('ui-date-range-picker');

const meta: Meta = {
  title: 'Forms/Date range picker',
  component: 'ui-date-range-picker',
  args: { ...args, label: 'Stay', value: '2026-11-26/2026-12-03' },
  argTypes,
  render: (a) => html`<div style="max-inline-size: 24rem">${template(a)}</div>`,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, i = 0) =>
  root.querySelectorAll<UiDateRangePicker>('ui-date-range-picker')[i]!;
const input = (el: UiDateRangePicker) => el.shadowRoot!.querySelector<HTMLInputElement>('input')!;
const toggle = (el: UiDateRangePicker) =>
  el.shadowRoot!.querySelector<HTMLButtonElement>('.toggle')!;
const day = (el: UiDateRangePicker, iso: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[data-date="${iso}"]`)!;
/**
 * Replaces the input's text: user-event's clear() cannot focus an input in a shadow root, so
 * type over a full selection instead.
 */
const replace = { initialSelectionStart: 0, initialSelectionEnd: Number.MAX_SAFE_INTEGER };

/** Fixed presets; an app computes "Last 7 days" or "This quarter" from today. */
const presets: DateRangePreset[] = [
  { label: 'Last 7 days', start: '2026-11-20', end: '2026-11-26' },
  { label: 'Last 30 days', start: '2026-10-28', end: '2026-11-26' },
  { label: 'This quarter', start: '2026-10-01', end: '2026-12-31' },
];

/** Playground: change the controls. */
export const Default: Story = {};

/** Empty, with a hint; the placeholder shows the locale's pattern twice. */
export const WithHint: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem">
      <ui-date-range-picker label="Stay" hint="Check-in to check-out"></ui-date-range-picker>
    </div>
  `,
};

/** Sizes `sm`, `md` and `lg`. */
export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
      <ui-date-range-picker label="Small" size="sm" value="2026-11-26/2026-12-03">
      </ui-date-range-picker>
      <ui-date-range-picker label="Medium" value="2026-11-26/2026-12-03"></ui-date-range-picker>
      <ui-date-range-picker label="Large" size="lg" value="2026-11-26/2026-12-03">
      </ui-date-range-picker>
    </div>
  `,
};

/** The calendar open on two months, with presets beside them. */
export const WithPresets: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem; min-block-size: 24rem">
      <ui-date-range-picker
        label="Report period"
        value="2026-11-20/2026-11-26"
        max="2026-12-31"
        .presets=${presets}
      ></ui-date-range-picker>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(toggle(el));
    await expect(el.open).toBe(true);
    const pressed = el.shadowRoot!.querySelector('[part="preset"][aria-pressed="true"]');
    await expect(pressed).toHaveTextContent('Last 7 days');
  },
};

/** German: day-month-year order, Monday first. */
export const Localized: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem">
      <ui-date-range-picker lang="de" label="Aufenthalt" value="2026-11-26/2026-12-03">
      </ui-date-range-picker>
    </div>
  `,
};

/** `disabled` and `readonly`. */
export const DisabledAndReadonly: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
      <ui-date-range-picker label="Disabled" disabled value="2026-11-26/2026-12-03">
      </ui-date-range-picker>
      <ui-date-range-picker label="Read-only" readonly value="2026-11-26/2026-12-03">
      </ui-date-range-picker>
    </div>
  `,
};

/** Picking a range: the first day, a hover preview, the last day. Escape clears a started range. */
export const PickRange: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <div style="max-inline-size: 24rem; min-block-size: 24rem">
      <ui-date-range-picker
        label="Stay"
        value="2026-11-26/2026-11-27"
        @change=${onChange as () => void}
      ></ui-date-range-picker>
    </div>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(input(el));
    await userEvent.keyboard('{ArrowDown}');
    await expect(el.open).toBe(true);
    await userEvent.keyboard('{Enter}{ArrowRight}{Escape}'); // started, then cleared
    await expect(el.open).toBe(true);
    await userEvent.click(day(el, '2026-12-01'));
    await userEvent.hover(day(el, '2026-12-04'));
    await expect(day(el, '2026-12-03').hasAttribute('data-preview')).toBe(true);
    await userEvent.click(day(el, '2026-12-04'));
    await expect(el.value).toBe('2026-12-01/2026-12-04');
    await expect(el.open).toBe(false);
    await userEvent.type(input(el), '1/4/2027 - 1/8/2027{Enter}', replace);
    await expect([el.start, el.end]).toEqual(['2027-01-04', '2027-01-08']);
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    el.value = '2026-11-26/2026-11-27'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** In a form: `required`, submit as `stay-start` and `stay-end`, a preset, reset. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 24rem; min-block-size: 30rem; align-content: start"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: string) => void)(
          new URLSearchParams(new FormData(e.target as HTMLFormElement) as never).toString(),
        );
      }}
    >
      <ui-date-range-picker
        label="Report period"
        name="period"
        value="2026-11-20/2026-11-26"
        required
        .presets=${presets}
      ></ui-date-range-picker>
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
    const quarter = [...el.shadowRoot!.querySelectorAll<HTMLElement>('[part="preset"]')][2]!;
    await userEvent.click(quarter);
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledWith(
      'period-start=2026-10-01&period-end=2026-12-31',
    );
    await userEvent.click(canvas.getByText('Reset'));
    await expect(el.value).toBe('2026-11-20/2026-11-26');
  },
};

/** Right to left: the calendar aligns to the field's right edge and the months run right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="max-inline-size: 24rem; min-block-size: 24rem">
      <ui-date-range-picker label="Stay" value="2026-11-26/2026-12-03" .presets=${presets}>
      </ui-date-range-picker>
    </div>
  `,
  play: async ({ canvasElement }) => {
    await userEvent.click(toggle(host(canvasElement)));
  },
};
