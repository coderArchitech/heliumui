// Storybook stories for ui-dialog and its confirm()/alert() helpers (TDD §22). Args, controls
// and API tables come from the Custom Elements Manifest. Each story is also an axe test; stories
// that show the open dialog open it in `play`, so axe checks it too.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import '../checkbox/define.js';
import '../input/define.js';
import './define.js';
import { alert, confirm, type UiDialog } from './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-dialog');

const meta: Meta = {
  title: 'Overlays/Dialog',
  component: 'ui-dialog',
  args: { ...args, label: 'Edit profile' },
  argTypes,
  render: (a) => html`
    <ui-button
      @click=${(e: Event) => ((e.target as HTMLElement).nextElementSibling as UiDialog).show()}
      >Edit profile</ui-button
    >
    ${template(
      a,
      html`
        <ui-input label="Name" value="Ada Lovelace"></ui-input>
        <ui-button slot="footer" variant="secondary">Cancel</ui-button>
        <ui-button slot="footer" variant="primary">Save</ui-button>
      `,
    )}
  `,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiDialog>('ui-dialog')!;
const panel = (el: UiDialog) => el.shadowRoot!.querySelector('dialog')!;
/**
 * Waits for the panel's fade in or out, so axe checks the final colours. A transition the
 * engine cancels (the panel leaving the top layer) counts as done.
 */
async function settled(el: UiDialog) {
  await el.updateComplete;
  await Promise.allSettled(
    panel(el)
      .getAnimations()
      .map((a) => a.finished),
  );
}
/** Opens the dialog and waits for its fade-in. */
async function open(el: UiDialog) {
  el.show();
  await settled(el);
}

/** Playground: change the controls; the button opens the dialog. */
export const Default: Story = {};

/** Open: focus moves to the first field; the page behind is inert and does not scroll. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await open(el);
    await expect(panel(el).matches(':modal')).toBe(true);
    await expect(el.querySelector('ui-input')!.matches(':focus-within')).toBe(true);
  },
};

/** `size="sm"` and `lg`. */
export const Sizes: Story = {
  render: () => html`
    <ui-dialog label="Small dialog" size="sm">A short message.</ui-dialog>
    <ui-dialog label="Large dialog" size="lg">Room for a table or a long form.</ui-dialog>
  `,
  play: async ({ canvasElement }) => {
    await open(canvasElement.querySelectorAll<UiDialog>('ui-dialog')[1]!);
  },
};

/**
 * Long content scrolls inside the body; the title and footer stay put. Keep something focusable
 * in scrolling content (here the checkbox), so keyboard users can scroll it in every browser.
 */
export const LongContent: Story = {
  render: () => html`
    <ui-dialog label="Terms of service">
      ${Array.from(
        { length: 20 },
        (_, i) =>
          html`<p>
            Section ${i + 1}. The service is provided as is, without warranty of any kind.
          </p>`,
      )}
      <ui-checkbox label="I have read the terms"></ui-checkbox>
      <ui-button slot="footer" variant="primary">Accept</ui-button>
    </ui-dialog>
  `,
  play: async ({ canvasElement }) => {
    await open(host(canvasElement));
  },
};

/* eslint-disable lit-a11y/no-autofocus -- the least destructive action takes focus in an alert dialog (APG) */
/** `alert`: an alert dialog with no close button, for an urgent question. */
export const AlertDialog: Story = {
  render: () => html`
    <ui-dialog label="Discard changes?" alert>
      Your edits to this page have not been saved.
      <ui-button slot="footer" variant="secondary" autofocus>Keep editing</ui-button>
      <ui-button slot="footer" variant="danger">Discard</ui-button>
    </ui-dialog>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await open(el);
    await expect(panel(el)).toHaveAttribute('role', 'alertdialog');
  },
};

/* eslint-enable lit-a11y/no-autofocus */

/**
 * Escape, the close button and (with `light-dismiss`) a backdrop click fire a cancelable
 * `ui-close`. Opening from code fires nothing. (`play` uses the close button: Storybook's
 * synthetic key events do not reach the browser's dialog Escape handling.)
 */
export const KeyboardInteraction: Story = {
  args: { onClose: fn() },
  render: ({ onClose }) => html`
    <ui-dialog label="Rename" light-dismiss @ui-close=${onClose as () => void}>
      <ui-input label="Name"></ui-input>
    </ui-dialog>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await open(el);
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.click(el.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!);
    await expect(el.open).toBe(false);
    await expect(args.onClose).toHaveBeenCalledOnce();
    // Light dismiss starts the fade-out; axe runs after play, so let it finish first.
    await settled(el);
  },
};

/** `confirm()` and `alert()` open ready-made alert dialogs and return promises. */
export const Helpers: Story = {
  render: () => html`
    <div style="display: flex; gap: var(--ui-space-gap-md)">
      <ui-button
        @click=${async (e: Event) => {
          const ok = await confirm({
            label: 'Delete 3 files?',
            message: 'You cannot undo this.',
            confirmLabel: 'Delete',
            danger: true,
          });
          (e.target as HTMLElement).dataset.result = String(ok);
        }}
        >Delete files</ui-button
      >
      <ui-button
        @click=${() => alert({ label: 'Upload failed', message: 'The file is larger than 10 MB.' })}
        >Upload</ui-button
      >
    </div>
  `,
  play: async ({ canvasElement }) => {
    const button = canvasElement.querySelector('ui-button')!;
    await userEvent.click(button);
    const dialog = document.querySelector<UiDialog>('body > ui-dialog')!;
    await dialog.updateComplete;
    await Promise.all(
      panel(dialog)
        .getAnimations()
        .map((a) => a.finished),
    );
    await expect(panel(dialog)).toHaveAttribute('role', 'alertdialog');
    await userEvent.click(dialog.querySelector('ui-button')!); // Cancel
    await expect(button.dataset.result).toBe('false');
    await expect(document.querySelector('body > ui-dialog')).toBeNull();
  },
};

/** Right to left: the title starts on the right, the close button and footer actions sit on the left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-dialog label="تعديل الملف الشخصي">
      <ui-input label="الاسم"></ui-input>
      <ui-button slot="footer" variant="primary">حفظ</ui-button>
    </ui-dialog>
  `,
  play: async ({ canvasElement }) => {
    await open(host(canvasElement));
  },
};
