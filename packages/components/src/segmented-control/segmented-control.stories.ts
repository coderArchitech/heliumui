// Storybook stories for ui-segmented-control and ui-segment (TDD §22). Args, controls and API
// tables come from the Custom Elements Manifest. Each story is also an axe test and a visual
// baseline.
//
// Segments carry their role on the host, but Testing Library computes names without crossing
// shadow roots (the label is in the segment's), so play functions pick segments by `value`.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';
import { calendar, layoutGrid, menu } from '@heliumui/icons';

import '../button/define.js';
import '../icon/define.js';
import { registerIcons } from '../icon/icon.js';
import './define.js';
import type { UiSegmentedControl } from './segmented-control.js';

registerIcons({ calendar, menu, 'layout-grid': layoutGrid });

const { args, argTypes, template } = getStorybookHelpers('ui-segmented-control');

const periods = html`
  <ui-segment label="Day" value="day"></ui-segment>
  <ui-segment label="Week" value="week"></ui-segment>
  <ui-segment label="Month" value="month"></ui-segment>
`;

const meta: Meta = {
  title: 'Forms/Segmented control',
  component: 'ui-segmented-control',
  args: { ...args, label: 'Period', name: 'period', value: 'week' },
  argTypes,
  render: (a) => template(a, periods),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiSegmentedControl>('ui-segmented-control')!;
/** The segment with `value` in the first control of the story. */
const segment = (root: HTMLElement, value: string) =>
  root.querySelector<HTMLElement>(`ui-segment[value="${value}"]`)!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `size` `sm`, `md` (default) and `lg`. */
export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); justify-items: start">
      ${(['sm', 'md', 'lg'] as const).map(
        (size) => html`
          <ui-segmented-control label=${`Period (${size})`} size=${size} value="day">
            ${periods}
          </ui-segmented-control>
        `,
      )}
    </div>
  `,
};

/** An icon in each segment's `icon` slot, before the label. */
export const WithIcons: Story = {
  render: () => html`
    <ui-segmented-control label="View" value="board">
      <ui-segment label="List" value="list"><ui-icon slot="icon" name="menu"></ui-icon></ui-segment>
      <ui-segment label="Board" value="board"
        ><ui-icon slot="icon" name="layout-grid"></ui-icon
      ></ui-segment>
      <ui-segment label="Calendar" value="calendar"
        ><ui-icon slot="icon" name="calendar"></ui-icon
      ></ui-segment>
    </ui-segmented-control>
  `,
};

/** Icon-only segments: each is named by `aria-label` on the segment. */
export const IconOnly: Story = {
  render: () => html`
    <ui-segmented-control label="Layout" value="list">
      <ui-segment aria-label="List" value="list"
        ><ui-icon slot="icon" name="menu"></ui-icon
      ></ui-segment>
      <ui-segment aria-label="Grid" value="grid"
        ><ui-icon slot="icon" name="layout-grid"></ui-icon
      ></ui-segment>
    </ui-segmented-control>
  `,
};

/** `orientation="vertical"` stacks the segments at one width. */
export const Vertical: Story = {
  args: { orientation: 'vertical' },
};

/** Help text in `hint`. */
export const WithHint: Story = {
  args: { hint: 'Applies to every chart on this page.' },
};

/** A disabled control, and one with a disabled segment, which the arrow keys skip. */
export const Disabled: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); justify-items: start">
      <ui-segmented-control label="Disabled control" value="week" disabled
        >${periods}</ui-segmented-control
      >
      <ui-segmented-control label="One option unavailable" value="day">
        <ui-segment label="Day" value="day"></ui-segment>
        <ui-segment label="Week" value="week" disabled></ui-segment>
        <ui-segment label="Month" value="month"></ui-segment>
      </ui-segmented-control>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const second = canvasElement.querySelectorAll('ui-segmented-control')[1]!;
    (second.querySelector('ui-segment[value="day"]') as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect((second as UiSegmentedControl).value).toBe('month');
  },
};

/** `required`: the error shows after the user leaves the control with nothing checked. */
export const Invalid: Story = {
  render: () =>
    html`<ui-segmented-control label="Period" required>${periods}</ui-segmented-control>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    (document.activeElement as HTMLElement).blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
  },
};

/** Inside a form: submits the checked value; submit validates; reset restores `value`. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-md); justify-items: start"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-segmented-control label="Period" name="period" required>${periods}</ui-segmented-control>
      <ui-segmented-control label="Chart" name="chart" value="bar" size="sm">
        <ui-segment label="Bar" value="bar"></ui-segment>
        <ui-segment label="Line" value="line"></ui-segment>
      </ui-segmented-control>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Apply</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const period = host(canvasElement);
    await userEvent.click(canvas.getByText('Apply'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(period.matches(':state(user-invalid)')).toBe(true);
    await userEvent.click(segment(canvasElement, 'month'));
    await userEvent.click(segment(canvasElement, 'line'));
    await userEvent.click(canvas.getByText('Apply'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect([...data.entries()]).toEqual([
      ['period', 'month'],
      ['chart', 'line'],
    ]);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(period.value).toBe('');
    await expect(segment(canvasElement, 'bar')).toBeChecked();
  },
};

/** One tab stop; the arrow keys move and check, and wrap. Setting `value` from code fires nothing. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <ui-segmented-control label="Period" value="day" @change=${onChange as () => void}
      >${periods}</ui-segmented-control
    >
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.tab();
    await expect(segment(canvasElement, 'day')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(el.value).toBe('week');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect(el.value).toBe('month');
    await expect(segment(canvasElement, 'month')).toHaveFocus();
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    el.value = 'week'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    el.focus(); // focus() goes to the checked segment
    await expect(segment(canvasElement, 'week')).toHaveFocus();
  },
};

/** Right to left: segments run from the right; ArrowLeft moves to the next one. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-segmented-control label="الفترة" value="day">
      <ui-segment label="يوم" value="day"></ui-segment>
      <ui-segment label="أسبوع" value="week"></ui-segment>
      <ui-segment label="شهر" value="month"></ui-segment>
    </ui-segmented-control>
  `,
  play: async ({ canvasElement }) => {
    segment(canvasElement, 'day').focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(host(canvasElement).value).toBe('week');
    await expect(segment(canvasElement, 'day').getBoundingClientRect().left).toBeGreaterThan(
      segment(canvasElement, 'week').getBoundingClientRect().left,
    );
  },
};
