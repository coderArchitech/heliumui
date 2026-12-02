// Storybook stories for ui-input (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host with
// `canvasElement.querySelector` and reach the inner `<input>` through its `control` part.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiInput } from './input.js';

const { args, argTypes, template } = getStorybookHelpers('ui-input');

const meta: Meta = {
  title: 'Forms/Input',
  component: 'ui-input',
  args: { ...args, label: 'Full name' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const stack = (content: unknown) =>
  html`<div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
    ${content}
  </div>`;

const host = (root: HTMLElement, index = 0) => root.querySelectorAll<UiInput>('ui-input')[index]!;
const control = (el: UiInput) => el.shadowRoot!.querySelector('input')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Sizes `sm`, `md` and `lg` follow the density's control heights. */
export const Sizes: Story = {
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-input size=${s} label="Size ${s}" placeholder="Placeholder"></ui-input>`,
      ),
    ),
};

/** Help text goes in `hint`; prefix and suffix hold icons or units. */
export const WithHintPrefixAndSuffix: Story = {
  render: () =>
    stack(html`
      <ui-input label="Work email" type="email" hint="We'll send the invite here."></ui-input>
      <ui-input label="Price" value="120">
        <span slot="prefix" aria-hidden="true">$</span>
        <span slot="suffix">USD</span>
      </ui-input>
      <ui-input>
        <span slot="label">Username <em>(public)</em></span>
        <span slot="hint">Letters and digits only. <a href="#rules">Naming rules</a></span>
      </ui-input>
    `),
};

/** Input types for text-like values. */
export const Types: Story = {
  render: () =>
    stack(html`
      <ui-input label="Email" type="email" autocomplete="email"></ui-input>
      <ui-input label="Password" type="password" autocomplete="current-password"></ui-input>
      <ui-input label="Search" type="search" clearable value="lit"></ui-input>
      <ui-input label="Phone" type="tel" autocomplete="tel"></ui-input>
      <ui-input label="Website" type="url" placeholder="https://"></ui-input>
    `),
};

/** `clearable` shows a clear button while there is a value; Escape clears too. */
export const Clearable: Story = {
  args: { label: 'Search', clearable: true, value: 'quarterly report' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await userEvent.keyboard('{Escape}');
    await expect(el.value).toBe('');
  },
};

/** Disabled and read-only fields. Read-only values can be selected and copied. */
export const DisabledAndReadonly: Story = {
  render: () =>
    stack(html`
      <ui-input label="Disabled" value="Cannot edit" disabled></ui-input>
      <ui-input label="Read-only" value="INV-2026-0042" readonly></ui-input>
    `),
};

/** The error shows after the user leaves an invalid field, in a polite live region. */
export const Invalid: Story = {
  render: () =>
    stack(
      html`<ui-input label="Work email" type="email" required value="not-an-email"></ui-input>`,
    ),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await expect(el.matches(':state(user-invalid)')).toBe(false);
    el.focus();
    control(el).blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(control(el)).toHaveAttribute('aria-invalid', 'true');
    await expect(el.shadowRoot!.querySelector('[part="error"]')!.textContent).not.toBe('');
  },
};

/** Long values scroll inside the field; long labels and hints wrap. */
export const LongContent: Story = {
  render: () =>
    stack(html`
      <ui-input
        label="A long label that explains exactly which billing address this field is for"
        hint="A long hint that wraps onto several lines without overlapping the field or the error message below it."
        value="Flat 4, 221B Baker Street, Marylebone, London NW1 6XE, United Kingdom"
      ></ui-input>
    `),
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
      <ui-input name="name" label="Full name" required></ui-input>
      <ui-input name="team" label="Team" value="Platform"></ui-input>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Invite</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const name = host(canvasElement, 0);
    const team = host(canvasElement, 1);
    await userEvent.click(canvas.getByText('Invite'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(name.matches(':state(user-invalid)')).toBe(true);
    await expect(name).toHaveFocus();
    await userEvent.type(control(name), 'Ada Lovelace{Enter}');
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.get('name')).toBe('Ada Lovelace');
    await expect(data.get('team')).toBe('Platform');
    await userEvent.click(canvas.getByText('Reset'));
    await expect(name.value).toBe('');
    await expect(team.value).toBe('Platform');
  },
};

/** Compact density still gives the field at least a 24 px target (WCAG 2.5.8). */
export const CompactTargetSize: Story = {
  globals: { density: 'compact' },
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-input size=${s} label="Size ${s}"></ui-input>`,
      ),
    ),
  play: async ({ canvasElement }) => {
    for (const el of canvasElement.querySelectorAll('ui-input')) {
      await el.updateComplete;
      const field = el.shadowRoot!.querySelector('[part="field"]')!.getBoundingClientRect();
      await expect(field.height).toBeGreaterThanOrEqual(24);
    }
  },
};

/** Right to left: prefix, text and suffix follow the inline direction. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    stack(html`
      <ui-input label="السعر" value="120" hint="بالدولار الأمريكي" clearable>
        <span slot="prefix" aria-hidden="true">$</span>
        <span slot="suffix">USD</span>
      </ui-input>
    `),
};
