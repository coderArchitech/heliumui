// Storybook stories for ui-checkbox-group (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions reach the checkboxes'
// native inputs through their `control` part.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import '../checkbox/define.js';
import './define.js';
import type { UiCheckboxGroup } from './checkbox-group.js';

const { args, argTypes, template } = getStorybookHelpers('ui-checkbox-group');

const options = html`
  <ui-checkbox label="Email" value="email" checked></ui-checkbox>
  <ui-checkbox label="SMS" value="sms"></ui-checkbox>
  <ui-checkbox label="Push notification" value="push"></ui-checkbox>
`;

const meta: Meta = {
  title: 'Forms/Checkbox group',
  component: 'ui-checkbox-group',
  args: { ...args, label: 'Notify me by', name: 'channels' },
  argTypes,
  render: (a) => template(a, options),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiCheckboxGroup>('ui-checkbox-group')!;
const control = (el: Element) => el.shadowRoot!.querySelector('input')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `orientation="horizontal"` flows short options in a row that wraps. */
export const Horizontal: Story = {
  args: { orientation: 'horizontal', label: 'Days' },
  render: (a) =>
    template(
      a,
      html`${['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(
        (d) => html`<ui-checkbox label=${d} value=${d.toLowerCase()}></ui-checkbox>`,
      )}`,
    ),
};

/** Help text in `hint`; each checkbox can have its own hint too. */
export const WithHint: Story = {
  render: () => html`
    <ui-checkbox-group label="Reports" hint="Sent to the account owner.">
      <ui-checkbox label="Weekly summary" hint="Every Monday morning." value="weekly"></ui-checkbox>
      <ui-checkbox label="Monthly invoice" value="invoice" checked></ui-checkbox>
    </ui-checkbox-group>
  `,
};

/** Disabled group, and a group with one disabled option. */
export const Disabled: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg)">
      <ui-checkbox-group label="Disabled group" disabled>${options}</ui-checkbox-group>
      <ui-checkbox-group label="One option unavailable">
        <ui-checkbox label="Email" value="email"></ui-checkbox>
        <ui-checkbox label="SMS (not in your region)" value="sms" disabled></ui-checkbox>
      </ui-checkbox-group>
    </div>
  `,
};

/** `required`: the group error shows after the user leaves it with nothing checked. */
export const Invalid: Story = {
  render: () => html`
    <ui-checkbox-group label="Notify me by" required>
      <ui-checkbox label="Email" value="email"></ui-checkbox>
      <ui-checkbox label="SMS" value="sms"></ui-checkbox>
    </ui-checkbox-group>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    (document.activeElement as HTMLElement).blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
  },
};

/** Inside a form: one entry per checked value; submit validates; reset restores `checked`. */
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
      <ui-checkbox-group label="Notify me by" name="channels" required>
        <ui-checkbox label="Email" value="email"></ui-checkbox>
        <ui-checkbox label="SMS" value="sms"></ui-checkbox>
        <ui-checkbox label="Push notification" value="push" checked></ui-checkbox>
      </ui-checkbox-group>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Save</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const el = host(canvasElement);
    const [email, sms, push] = el.checkboxes;
    await userEvent.click(control(push!));
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await userEvent.click(control(email!));
    await userEvent.click(control(sms!));
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.getAll('channels')).toEqual(['email', 'sms']);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(el.values).toEqual(['push']);
  },
};

/** Each checkbox is a tab stop; Space toggles the focused one. */
export const KeyboardInteraction: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await expect(el.checkboxes[0]).toHaveFocus();
    el.checkboxes[1]!.focus();
    await userEvent.keyboard(' ');
    await expect(el.values).toEqual(['email', 'sms']);
  },
};

/** Right to left: horizontal options flow from the inline start. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-checkbox-group label="أبلغني عبر" orientation="horizontal" hint="اختر واحدا على الأقل">
      <ui-checkbox label="البريد" value="email" checked></ui-checkbox>
      <ui-checkbox label="رسالة نصية" value="sms"></ui-checkbox>
    </ui-checkbox-group>
  `,
};
