// Storybook stories for ui-checkbox (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host with
// `canvasElement.querySelector` and reach the inner checkbox through its `control` part.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiCheckbox } from './checkbox.js';

const { args, argTypes, template } = getStorybookHelpers('ui-checkbox');

const meta: Meta = {
  title: 'Forms/Checkbox',
  component: 'ui-checkbox',
  args: { ...args, label: 'Email me about product updates' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const stack = (content: unknown) =>
  html`<div style="display: grid; gap: var(--ui-space-gap-md)">${content}</div>`;

const host = (root: HTMLElement, index = 0) =>
  root.querySelectorAll<UiCheckbox>('ui-checkbox')[index]!;
const control = (el: UiCheckbox) => el.shadowRoot!.querySelector('input')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Unchecked, checked and indeterminate. */
export const States: Story = {
  render: () =>
    stack(html`
      <ui-checkbox label="Unchecked"></ui-checkbox>
      <ui-checkbox label="Checked" checked></ui-checkbox>
      <ui-checkbox label="Indeterminate" indeterminate></ui-checkbox>
    `),
};

/** Sizes `sm`, `md` and `lg`. */
export const Sizes: Story = {
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-checkbox size=${s} label="Size ${s}" checked></ui-checkbox>`,
      ),
    ),
};

/** Help text goes in `hint`; the `label` slot takes rich content. */
export const WithHint: Story = {
  render: () =>
    stack(html`
      <ui-checkbox label="Weekly digest" hint="A summary of activity, every Monday."></ui-checkbox>
      <ui-checkbox>
        <span slot="label">I accept the <a href="#terms">terms of service</a></span>
      </ui-checkbox>
    `),
};

/** Disabled and read-only checkboxes, checked and unchecked. */
export const DisabledAndReadonly: Story = {
  render: () =>
    stack(html`
      <ui-checkbox label="Disabled" disabled></ui-checkbox>
      <ui-checkbox label="Disabled, checked" disabled checked></ui-checkbox>
      <ui-checkbox label="Read-only, checked" readonly checked></ui-checkbox>
    `),
};

/** A required checkbox shows its error after the user leaves it unchecked. */
export const Invalid: Story = {
  render: () => stack(html`<ui-checkbox label="I accept the terms" required></ui-checkbox>`),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    control(el).blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(control(el)).toHaveAttribute('aria-invalid', 'true');
  },
};

/** "Select all" pattern: the parent is indeterminate while some children are checked. */
export const SelectAll: Story = {
  render: () => {
    const sync = (e: Event) => {
      const group = (e.currentTarget as HTMLElement).closest('fieldset')!;
      const [all, ...items] = group.querySelectorAll('ui-checkbox');
      if (e.target === all) items.forEach((c) => (c.checked = all!.checked));
      const count = items.filter((c) => c.checked).length;
      all!.checked = count === items.length;
      all!.indeterminate = count > 0 && count < items.length;
    };
    return html`
      <fieldset @change=${sync} style="border: 0; padding: 0; margin: 0">
        <legend>Notifications</legend>
        <ui-checkbox label="All channels" indeterminate></ui-checkbox>
        <div style="padding-inline-start: var(--ui-space-6)">
          <ui-checkbox label="Email" checked></ui-checkbox>
          <ui-checkbox label="SMS"></ui-checkbox>
          <ui-checkbox label="Push"></ui-checkbox>
        </div>
      </fieldset>
    `;
  },
  play: async ({ canvasElement }) => {
    const [all, , sms, push] = canvasElement.querySelectorAll<UiCheckbox>('ui-checkbox');
    await userEvent.click(control(sms!));
    await userEvent.click(control(push!));
    await expect(all!.checked).toBe(true);
    await expect(all!.indeterminate).toBe(false);
    await userEvent.click(control(all!));
    await expect(push!.checked).toBe(false);
  },
};

/** Inside a form: the value is submitted only when checked; reset restores `checked`. */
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
      <ui-checkbox name="terms" label="I accept the terms" required></ui-checkbox>
      <ui-checkbox name="news" value="weekly" label="Send me the newsletter" checked></ui-checkbox>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Sign up</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const terms = host(canvasElement, 0);
    const news = host(canvasElement, 1);
    await userEvent.click(canvas.getByText('Sign up'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(terms.matches(':state(user-invalid)')).toBe(true);
    await expect(terms).toHaveFocus();
    await userEvent.keyboard(' ');
    await userEvent.click(control(news));
    await userEvent.click(canvas.getByText('Sign up'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.get('terms')).toBe('on');
    await expect(data.has('news')).toBe(false);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(terms.checked).toBe(false);
    await expect(news.checked).toBe(true);
  },
};

/** Space toggles the focused checkbox. */
export const KeyboardInteraction: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await expect(el).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(el.checked).toBe(true);
    await userEvent.keyboard(' ');
    await expect(el.checked).toBe(false);
  },
};

/** Compact density still gives each checkbox row at least a 24 px target (WCAG 2.5.8). */
export const CompactTargetSize: Story = {
  globals: { density: 'compact' },
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-checkbox size=${s} label="Size ${s}"></ui-checkbox>`,
      ),
    ),
  play: async ({ canvasElement }) => {
    for (const el of canvasElement.querySelectorAll('ui-checkbox')) {
      await el.updateComplete;
      const row = el.shadowRoot!.querySelector('label')!.getBoundingClientRect();
      await expect(row.height).toBeGreaterThanOrEqual(24);
      await expect(row.width).toBeGreaterThanOrEqual(24);
    }
  },
};

/** Right to left: the box sits at the inline start. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    stack(html`
      <ui-checkbox label="أوافق على الشروط" hint="مطلوب للمتابعة" checked></ui-checkbox>
    `),
};
