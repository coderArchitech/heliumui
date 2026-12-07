// Storybook stories for ui-toast, ui-toast-region and toast() (TDD §22). Args, controls and API
// tables come from the Custom Elements Manifest. Each story is also an axe test. Static stories
// set `duration="0"` so the toasts stay for the visual baseline; stories that use `toast()`
// dismiss their toasts at the end of `play`.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import '../dialog/define.js';
import './define.js';
import type { UiDialog } from '../dialog/define.js';
import { toast, type UiToast, type UiToastRegion } from './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-toast');

const meta: Meta = {
  title: 'Feedback/Toast',
  component: 'ui-toast',
  args: { ...args, label: 'Saved', duration: 0 },
  argTypes,
  render: (a) => template(a, html`Your changes are saved.`),
};
export default meta;

type Story = StoryObj;

const region = () => document.querySelector<UiToastRegion>('ui-toast-region')!;
const regionPanel = () => region().shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;
/** Waits for the dialog's fade, so axe checks the final colours. */
async function settled(dialog: UiDialog) {
  await dialog.updateComplete;
  const panel = dialog.shadowRoot!.querySelector('dialog')!;
  await Promise.all(panel.getAnimations().map((a) => a.finished.catch(() => undefined)));
}
const dismissAll = () => document.querySelectorAll<UiToast>('ui-toast').forEach((t) => t.dismiss());

/** Playground: change the controls. Shown in place here; on a page, `toast()` stacks them in a corner. */
export const Default: Story = {};

/** `variant` sets the stripe colour; `warning` and `danger` are announced assertively. */
export const Variants: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-sm)">
      <ui-toast duration="0" label="Heads up">A new version is available.</ui-toast>
      <ui-toast duration="0" variant="success" label="Saved">Your changes are saved.</ui-toast>
      <ui-toast duration="0" variant="warning" label="Storage almost full"
        >90% of 5 GB used.</ui-toast
      >
      <ui-toast duration="0" variant="danger" label="Not sent">The connection was lost.</ui-toast>
    </div>
  `,
};

/** An action ("Undo") in the `actions` slot. A toast with actions does not close by itself. */
export const WithAction: Story = {
  render: () => html`
    <ui-toast label="File deleted"
      >report.pdf was moved to the bin.
      <ui-button slot="actions" size="sm" variant="secondary">Undo</ui-button>
    </ui-toast>
  `,
};

/**
 * `toast()` shows a toast in the bottom inline-end corner. Hovering or focusing the stack
 * pauses the timers; Alt+T moves focus to it. At most three show at once.
 */
export const ToastFunction: Story = {
  args: { onClose: fn() },
  render: ({ onClose }) => html`
    <ui-button
      @click=${() => {
        const { element } = toast({
          label: 'Message sent',
          message: 'Your message is on its way.',
          variant: 'success',
        });
        element.addEventListener('ui-close', onClose as () => void);
      }}
      >Send</ui-button
    >
  `,
  play: async ({ args, canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('ui-button')!);
    await region().updateComplete;
    await expect(regionPanel().matches(':popover-open')).toBe(true);
    const element = region().toasts[0]!;
    await userEvent.click(element.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!);
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(element.isConnected).toBe(false);
  },
};

/** Five toasts at once: three show, two wait until earlier ones close. */
export const Queue: Story = {
  render: () => html`
    <ui-button
      @click=${() => {
        for (let i = 1; i <= 5; i++) toast({ message: `Upload ${i} of 5 finished`, duration: 0 });
      }}
      >Upload 5 files</ui-button
    >
  `,
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('ui-button')!);
    await expect(region().toasts).toHaveLength(3);
    dismissAll();
  },
};

/**
 * While a modal dialog is open the toast region moves into it, so its toasts stay above the
 * dialog and usable (the page outside a modal dialog is inert).
 */
export const AboveDialog: Story = {
  render: () => html`
    <ui-button
      @click=${(e: Event) => ((e.target as HTMLElement).nextElementSibling as UiDialog).show()}
      >Edit profile</ui-button
    >
    <ui-dialog label="Edit profile">
      <p>Save to see a toast above the dialog.</p>
      <ui-button
        slot="footer"
        variant="primary"
        @click=${() => toast({ message: 'Profile saved', variant: 'success', duration: 0 })}
        >Save</ui-button
      >
    </ui-dialog>
  `,
  play: async ({ canvasElement }) => {
    const dialog = canvasElement.querySelector<UiDialog>('ui-dialog')!;
    dialog.show();
    await settled(dialog);
    await userEvent.click(dialog.querySelector('ui-button')!);
    await region().updateComplete;
    await expect(region().parentElement).toBe(dialog);
    const element = region().toasts[0]!;
    await userEvent.click(element.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!);
    await expect(element.isConnected).toBe(false);
    dialog.hide();
    await settled(dialog);
  },
};

/** Right to left: the stripe is on the right and the stack sits in the bottom-left corner. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<ui-toast duration="0" variant="success" label="تم الحفظ">تم حفظ التغييرات.</ui-toast>`,
};
