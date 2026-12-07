// Storybook stories for ui-textarea (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host with
// `canvasElement.querySelector` and reach the inner textarea through its `control` part.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiTextarea } from './textarea.js';

const { args, argTypes, template } = getStorybookHelpers('ui-textarea');

const meta: Meta = {
  title: 'Forms/Textarea',
  component: 'ui-textarea',
  args: { ...args, label: 'Comments' },
  argTypes,
  render: (a) => html`<div style="max-inline-size: 32rem">${template(a)}</div>`,
};
export default meta;

type Story = StoryObj;

const stack = (content: unknown) =>
  html`<div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 32rem">
    ${content}
  </div>`;

const host = (root: HTMLElement, index = 0) =>
  root.querySelectorAll<UiTextarea>('ui-textarea')[index]!;
const control = (el: UiTextarea) => el.shadowRoot!.querySelector('textarea')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Sizes `sm`, `md` and `lg`. */
export const Sizes: Story = {
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-textarea size=${s} label="Size ${s}" rows="2"></ui-textarea>`,
      ),
    ),
};

/** Help text in `hint`; rich label and hint content through the slots. */
export const WithHint: Story = {
  render: () =>
    stack(html`
      <ui-textarea label="Description" hint="Shown on the public profile."></ui-textarea>
      <ui-textarea>
        <span slot="label">Notes <em>(internal)</em></span>
        <span slot="hint">Only your team sees these. <a href="#policy">Policy</a></span>
      </ui-textarea>
    `),
};

/** `maxlength` adds a character count under the field. */
export const CharacterCount: Story = {
  render: () =>
    stack(html`
      <ui-textarea
        label="Summary"
        hint="One or two sentences."
        maxlength="140"
        value="Quarterly numbers are in."
      ></ui-textarea>
    `),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.type(control(el), ' More soon.');
    const count = el.shadowRoot!.querySelector('[part="count"]')!;
    await expect(count.textContent!.trim()).toBe(`${el.value.length} of 140 characters`);
  },
};

/** `resize="auto"` grows with the content up to `--ui-textarea-max-height`, then scrolls. */
export const AutoResize: Story = {
  render: () =>
    stack(html`
      <ui-textarea
        label="Message"
        resize="auto"
        rows="2"
        style="--ui-textarea-max-height: 12rem"
      ></ui-textarea>
      <ui-textarea label="Fixed height" resize="none" rows="3"></ui-textarea>
    `),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    const area = control(el);
    const start = area.offsetHeight;
    await userEvent.type(area, 'One{Enter}Two{Enter}Three{Enter}Four');
    await el.updateComplete;
    await expect(area.offsetHeight).toBeGreaterThan(start);
  },
};

/** Disabled and read-only. */
export const DisabledAndReadonly: Story = {
  render: () =>
    stack(html`
      <ui-textarea label="Disabled" disabled value="Cannot edit"></ui-textarea>
      <ui-textarea label="Read-only" readonly value="Can select, cannot edit"></ui-textarea>
    `),
};

/** A required textarea shows its error after the user leaves it empty. */
export const Invalid: Story = {
  render: () => stack(html`<ui-textarea label="Reason for the change" required></ui-textarea>`),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    control(el).blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(control(el)).toHaveAttribute('aria-invalid', 'true');
  },
};

/** Inside a form: submit validates, the value is submitted, reset restores `value`. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 32rem"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-textarea name="feedback" label="Feedback" required maxlength="200"></ui-textarea>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Send</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(canvas.getByText('Send'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await userEvent.type(control(el), 'Great release');
    await userEvent.click(canvas.getByText('Send'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.get('feedback')).toBe('Great release');
    await userEvent.click(canvas.getByText('Reset'));
    await expect(el.value).toBe('');
  },
};

/** Right to left: the count sits at the inline end. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    stack(html`
      <ui-textarea label="ملاحظات" hint="اختياري" maxlength="100" value="مرحبا"></ui-textarea>
    `),
};
