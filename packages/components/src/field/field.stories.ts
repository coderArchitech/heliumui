// Storybook stories for ui-field (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiField } from './field.js';

const { args, argTypes, template } = getStorybookHelpers('ui-field');

const select = html`<select name="country">
  <option value="">Choose a country</option>
  <option value="no">Norway</option>
  <option value="se">Sweden</option>
</select>`;

const meta: Meta = {
  title: 'Forms/Field',
  component: 'ui-field',
  args: { ...args, label: 'Country', hint: 'Where the company is registered.' },
  argTypes,
  render: (a) => template(a, select),
};
export default meta;

type Story = StoryObj;

const stack = (content: unknown) =>
  html`<div style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 24rem">
    ${content}
  </div>`;

const host = (root: HTMLElement, index = 0) => root.querySelectorAll<UiField>('ui-field')[index]!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Native controls: a select, a date input and a range slider, each labelled by its field. */
export const NativeControls: Story = {
  render: () =>
    stack(html`
      <ui-field label="Country" required>${select}</ui-field>
      <ui-field label="Start date" hint="The first day of the contract."
        ><input type="date"
      /></ui-field>
      <ui-field label="Volume"><input type="range" min="0" max="10" /></ui-field>
    `),
};

/** Rich label and hint content through the slots. */
export const WithSlots: Story = {
  render: () =>
    stack(html`
      <ui-field>
        <span slot="label">Cost centre <small>(optional)</small></span>
        <input />
        <span slot="hint">See the <a href="#finance">finance handbook</a>.</span>
      </ui-field>
    `),
};

/** An error from the app (for example the server) shows at once through `error`. */
export const WithError: Story = {
  render: () =>
    stack(html`
      <ui-field label="Username" error="This username is already taken."
        ><input value="ada"
      /></ui-field>
    `),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(el.querySelector('input')).toHaveAttribute('aria-invalid', 'true');
  },
};

/** The control's own validation message shows after the user leaves it. */
export const Invalid: Story = {
  render: () =>
    stack(
      html`<ui-field label="Country"
        ><select required>
          <option value="">Choose a country</option>
          <option value="no">Norway</option>
        </select></ui-field
      >`,
    ),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    el.querySelector('select')!.blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
  },
};

/** Inside a form: submitting shows the inline error; choosing a value clears it; reset hides it. */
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
      <ui-field label="Country"
        ><select name="country" required>
          <option value="">Choose a country</option>
          <option value="no">Norway</option>
        </select></ui-field
      >
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Save</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const el = host(canvasElement);
    const control = el.querySelector('select')!;
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await userEvent.selectOptions(control, 'no');
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(false);
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByText('Reset'));
    await expect(control.value).toBe('');
  },
};

/** Right to left: label, control and hint align to the inline start. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    stack(html`
      <ui-field label="البلد" hint="مكان تسجيل الشركة" required
        ><select>
          <option>النرويج</option>
        </select></ui-field
      >
    `),
};
