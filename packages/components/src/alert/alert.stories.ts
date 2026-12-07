// Storybook stories for ui-alert (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host and assert
// on its shadow root.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiAlert } from './alert.js';

const { args, argTypes, template } = getStorybookHelpers('ui-alert');

const meta: Meta = {
  title: 'Feedback/Alert',
  component: 'ui-alert',
  args: { ...args, label: 'Scheduled maintenance' },
  argTypes,
  render: (a) => template(a, html`The service is unavailable on Sunday from 02:00 to 04:00 UTC.`),
};
export default meta;

type Story = StoryObj;

const column = 'display: grid; gap: var(--ui-space-gap-md); max-inline-size: 40rem';
const host = (root: HTMLElement, index = 0) => root.querySelectorAll<UiAlert>('ui-alert')[index]!;
const partOf = (el: UiAlert, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

/** Playground: change the controls. */
export const Default: Story = {};

/**
 * The four variants. `warning` and `danger` are announced at once (`role="alert"`), `info` and
 * `success` politely (`role="status"`). The title says what happened, so the meaning never
 * depends on the colour or the icon.
 */
export const Variants: Story = {
  render: () => html`
    <div style=${column}>
      <ui-alert variant="info" label="New version">Version 2.4 is available.</ui-alert>
      <ui-alert variant="success" label="Changes saved">Your profile is up to date.</ui-alert>
      <ui-alert variant="warning" label="Storage almost full">
        You have used 95% of your storage.
      </ui-alert>
      <ui-alert variant="danger" label="Payment failed">
        The card was declined. Check the details or use another card.
      </ui-alert>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const roles = [0, 1, 2, 3].map((i) =>
      host(canvasElement, i).shadowRoot!.querySelector('[role]')!.getAttribute('role'),
    );
    await expect(roles).toEqual(['status', 'status', 'alert', 'alert']);
  },
};

/** Without a title: a one-line message. */
export const MessageOnly: Story = {
  render: () => html`<ui-alert variant="success">Invitation sent to the team.</ui-alert>`,
};

/** Actions below the message, in the `actions` slot. */
export const WithActions: Story = {
  render: () => html`
    <ui-alert variant="danger" label="Upload failed" style="max-inline-size: 40rem">
      The file is larger than 25 MB.
      <ui-button slot="actions" size="sm" variant="secondary">Try again</ui-button>
      <ui-button slot="actions" size="sm" variant="ghost">Choose another file</ui-button>
    </ui-alert>
  `,
};

/**
 * `dismissible` adds a "Close" button. A click fires `ui-close` and the alert hides itself;
 * `preventDefault()` keeps it. Setting properties from code fires nothing.
 */
export const Dismissible: Story = {
  args: { onClose: fn() },
  render: ({ onClose }) => html`
    <ui-alert
      variant="info"
      label="Tip"
      dismissible
      style="max-inline-size: 40rem"
      @ui-close=${onClose as () => void}
    >
      Press <kbd>/</kbd> to search.
    </ui-alert>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    el.variant = 'success'; // from code: no event
    await el.updateComplete;
    await expect(args.onClose).not.toHaveBeenCalled();
    await userEvent.click(partOf(el, 'control'));
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(el.hidden).toBe(true);
    el.hidden = false;
    el.variant = 'info';
  },
};

/** A rich title in the `label` slot and a custom icon in the `icon` slot. */
export const CustomIconAndTitle: Story = {
  render: () => html`
    <ui-alert style="max-inline-size: 40rem">
      <svg
        slot="icon"
        aria-hidden="true"
        width="1em"
        height="1em"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M12 3v3m6.4-.4-2.1 2.1M21 12h-3M3 12h3m-.4-6.4 2.1 2.1M8 16a4 4 0 1 1 8 0Z" />
      </svg>
      <span slot="label">Daylight saving time starts on <time>29 March</time></span>
      Meetings after that date show in the new local time.
    </ui-alert>
  `,
};

/** Right to left: the icon is on the right and the dismiss button on the left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-alert variant="warning" label="تنبيه" dismissible style="max-inline-size: 40rem">
      ستنتهي صلاحية كلمة المرور خلال ثلاثة أيام.
    </ui-alert>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    const icon = partOf(el, 'icon').getBoundingClientRect();
    await expect(icon.left).toBeGreaterThan(partOf(el, 'control').getBoundingClientRect().left);
  },
};
