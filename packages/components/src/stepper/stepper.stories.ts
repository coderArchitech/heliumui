// Storybook stories for ui-stepper and ui-step (TDD §22). Args, controls and API tables come
// from the Custom Elements Manifest. Each story is also an axe test. Testing Library queries do
// not cross shadow roots, so play functions find the hosts and assert on their shadow parts.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import '../input/define.js';
import './define.js';
import type { UiStep, UiStepper } from './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-stepper');

const steps = html`
  <ui-step value="cart" status="complete" description="Done">Cart</ui-step>
  <ui-step value="shipping">Shipping</ui-step>
  <ui-step value="payment">Payment</ui-step>
  <ui-step value="review">Review</ui-step>
`;

const meta: Meta = {
  title: 'Navigation/Stepper',
  component: 'ui-stepper',
  args: { ...args, label: 'Checkout', value: 'shipping' },
  argTypes,
  render: (a) => template(a, steps),
};
export default meta;

type Story = StoryObj;

const stepper = (root: HTMLElement) => root.querySelector<UiStepper>('ui-stepper')!;
const control = (step: UiStep) =>
  step.shadowRoot!.querySelector<HTMLButtonElement>('[part="control"]')!;

/** Playground: change the controls. "Cart" is complete and "Shipping" is the current step. */
export const Default: Story = {};

/**
 * Statuses: `complete` shows a check mark, `error` an exclamation mark. The description says
 * the status in words, for screen readers and for people who do not tell the icons apart.
 */
export const Statuses: Story = {
  render: () => html`
    <ui-stepper label="Onboarding" value="team">
      <ui-step status="complete" description="Done">Account</ui-step>
      <ui-step status="error" description="2 fields need attention">Company</ui-step>
      <ui-step value="team" description="Optional">Team</ui-step>
      <ui-step disabled description="Available after approval">Billing</ui-step>
    </ui-stepper>
  `,
  play: async ({ canvasElement }) => {
    const [account, company, team, billing] = stepper(canvasElement).steps;
    await team!.updateComplete;
    await expect(control(account!)).toHaveAccessibleName('Account Done');
    await expect(control(company!)).toHaveAccessibleName('Company 2 fields need attention');
    await expect(control(team!)).toHaveAttribute('aria-current', 'step');
    await expect(control(billing!)).toBeDisabled();
  },
};

/**
 * A linear wizard. The app shows the current step's content, validates it on "Next", marks
 * the step `complete` and calls `next()`. Steps after the first incomplete one are disabled.
 * Choosing an earlier step fires a cancelable `ui-change`.
 */
export const Linear: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => {
    const next = (event: Event) => {
      const root = (event.target as HTMLElement).closest('.wizard')!;
      const el = root.querySelector<UiStepper>('ui-stepper')!;
      const input = root.querySelector<HTMLElement & { value: string }>('ui-input')!;
      const step = el.steps.find((s) => s.value === el.value)!;
      if (el.value === 'name' && !input.value) {
        step.status = 'error';
        step.description = 'Enter a name';
        return;
      }
      step.status = 'complete';
      step.description = 'Done';
      el.next();
      show(el);
    };
    const show = (el: UiStepper) => {
      for (const panel of el.parentElement!.querySelectorAll<HTMLElement>('[data-step]')) {
        panel.hidden = panel.dataset.step !== el.value;
      }
    };
    return html`
      <div class="wizard" style="display: grid; gap: var(--ui-space-4); max-inline-size: 40rem">
        <ui-stepper
          label="New project"
          linear
          @ui-change=${(e: Event) => {
            (onChange as (e: Event) => void)(e);
            const el = e.currentTarget as UiStepper;
            requestAnimationFrame(() => show(el));
          }}
        >
          <ui-step value="name">Name</ui-step>
          <ui-step value="members">Members</ui-step>
          <ui-step value="confirm">Confirm</ui-step>
        </ui-stepper>
        <div data-step="name"><ui-input label="Project name"></ui-input></div>
        <p data-step="members" hidden>Invite the people who work on the project.</p>
        <p data-step="confirm" hidden>Check the details and create the project.</p>
        <div><ui-button variant="primary" @click=${next}>Next</ui-button></div>
      </div>
    `;
  },
  play: async ({ args, canvasElement }) => {
    const el = stepper(canvasElement);
    const [name, members, confirm] = el.steps;
    await name!.updateComplete;
    await expect(control(members!)).toBeDisabled();
    const nextButton = canvasElement.querySelector('ui-button')!;
    await userEvent.click(nextButton);
    await expect(name!.status).toBe('error');
    await expect(el.value).toBe('name');
    const input = canvasElement.querySelector<HTMLElement & { value: string }>('ui-input')!;
    input.value = 'Atlas';
    await userEvent.click(nextButton);
    await expect(el.value).toBe('members');
    await expect(args.onChange).not.toHaveBeenCalled();
    await confirm!.updateComplete;
    await expect(control(confirm!)).toBeDisabled();
    await userEvent.click(control(name!));
    await expect(args.onChange).toHaveBeenCalledOnce();
    await expect(el.value).toBe('name');
  },
};

/** `orientation="vertical"`: a column of steps, for a sidebar beside the content. */
export const Vertical: Story = {
  args: { orientation: 'vertical' },
  render: (a) => html`<div style="max-inline-size: 16rem">${template(a, steps)}</div>`,
};

/** Right to left: the steps run from right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-stepper label="الدفع" value="shipping">
      <ui-step value="cart" status="complete" description="تم">السلة</ui-step>
      <ui-step value="shipping">الشحن</ui-step>
      <ui-step value="payment">الدفع</ui-step>
    </ui-stepper>
  `,
};
