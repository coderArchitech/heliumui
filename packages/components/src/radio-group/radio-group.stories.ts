// Storybook stories for ui-radio-group and ui-radio (TDD §22). Args, controls and API tables
// come from the Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// The radios carry their role on the host, but Testing Library computes names without crossing
// shadow roots (the label is in the radio's), so play functions pick radios from `radios`.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiRadioGroup } from './radio-group.js';

const { args, argTypes, template } = getStorybookHelpers('ui-radio-group');

const options = html`
  <ui-radio label="Free" value="free"></ui-radio>
  <ui-radio label="Pro" value="pro"></ui-radio>
  <ui-radio label="Team" value="team"></ui-radio>
`;

const meta: Meta = {
  title: 'Forms/Radio group',
  component: 'ui-radio-group',
  args: { ...args, label: 'Plan', name: 'plan', value: 'pro' },
  argTypes,
  render: (a) => template(a, options),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiRadioGroup>('ui-radio-group')!;
/** The radio with `value` in the first group of the story. */
const radio = (root: HTMLElement, value: string) =>
  root.querySelector<HTMLElement>(`ui-radio[value="${value}"]`)!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `orientation="horizontal"` flows short options in a row that wraps. */
export const Horizontal: Story = {
  args: { orientation: 'horizontal', label: 'Billing', name: 'billing', value: 'monthly' },
  render: (a) =>
    template(
      a,
      html`
        <ui-radio label="Monthly" value="monthly"></ui-radio>
        <ui-radio label="Yearly" value="yearly"></ui-radio>
      `,
    ),
};

/** Help text in `hint`, and rich radio labels in the `label` slot. */
export const WithHint: Story = {
  render: () => html`
    <ui-radio-group label="Plan" hint="You can change it at any time." value="pro">
      <ui-radio value="free"
        ><span slot="label">Free <small>(1 user)</small></span></ui-radio
      >
      <ui-radio value="pro"
        ><span slot="label">Pro <small>(5 users)</small></span></ui-radio
      >
    </ui-radio-group>
  `,
};

/** Disabled group, and a group with one disabled option, which the arrow keys skip. */
export const Disabled: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg)">
      <ui-radio-group label="Disabled group" value="pro" disabled>${options}</ui-radio-group>
      <ui-radio-group label="One option unavailable" value="free">
        <ui-radio label="Free" value="free"></ui-radio>
        <ui-radio label="Pro (sold out)" value="pro" disabled></ui-radio>
        <ui-radio label="Team" value="team"></ui-radio>
      </ui-radio-group>
    </div>
  `,
};

/** Read-only: the arrow keys move focus but do not change the choice. */
export const Readonly: Story = {
  args: { readonly: true },
  play: async ({ canvasElement }) => {
    radio(canvasElement, 'pro').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(radio(canvasElement, 'team')).toHaveFocus();
    await expect(radio(canvasElement, 'pro')).toBeChecked();
  },
};

/** `required`: the error shows after the user leaves the group with nothing checked. */
export const Invalid: Story = {
  render: () => html` <ui-radio-group label="Plan" required>${options}</ui-radio-group> `,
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
      <ui-radio-group label="Plan" name="plan" required>${options}</ui-radio-group>
      <ui-radio-group label="Billing" name="billing" value="monthly" orientation="horizontal">
        <ui-radio label="Monthly" value="monthly"></ui-radio>
        <ui-radio label="Yearly" value="yearly"></ui-radio>
      </ui-radio-group>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Save</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const plan = host(canvasElement);
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(plan.matches(':state(user-invalid)')).toBe(true);
    await userEvent.click(radio(canvasElement, 'team'));
    await userEvent.click(radio(canvasElement, 'yearly'));
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect([...data.entries()]).toEqual([
      ['plan', 'team'],
      ['billing', 'yearly'],
    ]);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(plan.value).toBe('');
    await expect(radio(canvasElement, 'monthly')).toBeChecked();
  },
};

/** One tab stop; the arrow keys move and check, and wrap; Space checks the focused radio. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <ui-radio-group label="Plan" @change=${onChange as () => void}>${options}</ui-radio-group>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.tab();
    await expect(radio(canvasElement, 'free')).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(el.value).toBe('free');
    await userEvent.keyboard('{ArrowUp}');
    await expect(el.value).toBe('team');
    await expect(radio(canvasElement, 'team')).toHaveFocus();
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    el.value = 'pro'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** Right to left: options flow from the inline start; ArrowLeft moves to the next option. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-radio-group label="الخطة" orientation="horizontal" value="free">
      <ui-radio label="مجاني" value="free"></ui-radio>
      <ui-radio label="احترافي" value="pro"></ui-radio>
    </ui-radio-group>
  `,
  play: async ({ canvasElement }) => {
    radio(canvasElement, 'free').focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(host(canvasElement).value).toBe('pro');
  },
};
