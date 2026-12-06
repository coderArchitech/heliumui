// Storybook stories for ui-switch (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host with
// `canvasElement.querySelector` and reach the inner switch through its `control` part.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiSwitch } from './switch.js';

const { args, argTypes, template } = getStorybookHelpers('ui-switch');

const meta: Meta = {
  title: 'Forms/Switch',
  component: 'ui-switch',
  args: { ...args, label: 'Email notifications' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const stack = (content: unknown) =>
  html`<div style="display: grid; gap: var(--ui-space-gap-md)">${content}</div>`;

const host = (root: HTMLElement, index = 0) => root.querySelectorAll<UiSwitch>('ui-switch')[index]!;
const control = (el: UiSwitch) => el.shadowRoot!.querySelector('input')!;
const thumbCentre = (el: UiSwitch) => {
  const thumb = el.shadowRoot!.querySelector('[part="icon"]')!.getBoundingClientRect();
  const track = control(el).getBoundingClientRect();
  return (thumb.left + thumb.width / 2 - track.left) / track.width;
};

/** Playground: change the controls. */
export const Default: Story = {};

/** Off and on. The thumb slides to the inline end when on. */
export const States: Story = {
  render: () =>
    stack(html`
      <ui-switch label="Off"></ui-switch>
      <ui-switch label="On" checked></ui-switch>
    `),
  play: async ({ canvasElement }) => {
    const [off, on] = [host(canvasElement, 0), host(canvasElement, 1)];
    await expect(thumbCentre(off)).toBeLessThan(0.5);
    await expect(thumbCentre(on)).toBeGreaterThan(0.5);
  },
};

/** Sizes `sm`, `md` and `lg`. */
export const Sizes: Story = {
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-switch size=${s} label="Size ${s}" checked></ui-switch>`,
      ),
    ),
};

/** Help text in `hint`; rich label content through the `label` slot. */
export const WithHint: Story = {
  render: () =>
    stack(html`
      <ui-switch label="Auto-save" hint="Saves every change as you type."></ui-switch>
      <ui-switch
        ><span slot="label">Share usage data (<a href="#privacy">privacy</a>)</span></ui-switch
      >
    `),
};

/** Disabled and read-only, on and off. */
export const DisabledAndReadonly: Story = {
  render: () =>
    stack(html`
      <ui-switch label="Disabled" disabled></ui-switch>
      <ui-switch label="Disabled, on" disabled checked></ui-switch>
      <ui-switch label="Read-only, on" readonly checked></ui-switch>
    `),
};

/** A required switch shows its error after the user leaves it off. */
export const Invalid: Story = {
  render: () => stack(html`<ui-switch label="I agree to the data policy" required></ui-switch>`),
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    control(el).blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(control(el)).toHaveAttribute('aria-invalid', 'true');
  },
};

/** Inside a form: the value is submitted only when on; reset restores `checked`. */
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
      <ui-switch name="beta" label="Join the beta programme"></ui-switch>
      <ui-switch name="digest" value="weekly" label="Weekly digest" checked></ui-switch>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Save</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const beta = host(canvasElement, 0);
    const digest = host(canvasElement, 1);
    await userEvent.click(control(beta));
    await userEvent.click(control(digest));
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.get('beta')).toBe('on');
    await expect(data.has('digest')).toBe(false);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(beta.checked).toBe(false);
    await expect(digest.checked).toBe(true);
  },
};

/** Space and Enter toggle the focused switch. */
export const KeyboardInteraction: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await expect(el).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(el.checked).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect(el.checked).toBe(false);
  },
};

/** Compact density still gives each switch row at least a 24 px target (WCAG 2.5.8). */
export const CompactTargetSize: Story = {
  globals: { density: 'compact' },
  render: () =>
    stack(
      (['sm', 'md', 'lg'] as const).map(
        (s) => html`<ui-switch size=${s} label="Size ${s}"></ui-switch>`,
      ),
    ),
  play: async ({ canvasElement }) => {
    for (const el of canvasElement.querySelectorAll('ui-switch')) {
      await el.updateComplete;
      const row = el.shadowRoot!.querySelector('label')!.getBoundingClientRect();
      await expect(row.height).toBeGreaterThanOrEqual(24);
      await expect(row.width).toBeGreaterThanOrEqual(24);
    }
  },
};

/** Right to left: the track sits at the inline start and the thumb slides to the left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    stack(html` <ui-switch label="الإشعارات" hint="يمكنك تغييرها لاحقا" checked></ui-switch> `),
  play: async ({ canvasElement }) => {
    await expect(thumbCentre(host(canvasElement))).toBeLessThan(0.5);
  },
};
