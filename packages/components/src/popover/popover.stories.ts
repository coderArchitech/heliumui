// Storybook stories for ui-popover (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline; stories that
// show the open panel open it in `play`, so axe checks the panel too.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import '../checkbox/define.js';
import '../input/define.js';
import './define.js';
import type { UiPopover } from './popover.js';

const { args, argTypes, template } = getStorybookHelpers('ui-popover');

const meta: Meta = {
  title: 'Overlays/Popover',
  component: 'ui-popover',
  args: { ...args, label: 'Shipping details' },
  argTypes,
  render: (a) =>
    template(
      a,
      html`
        <ui-button slot="trigger">Shipping</ui-button>
        <p style="margin: 0">Orders placed before 2 pm ship the same day.</p>
      `,
    ),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, index = 0) =>
  root.querySelectorAll<UiPopover>('ui-popover')[index]!;
const panel = (el: UiPopover) => el.shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;
const trigger = (el: UiPopover) =>
  el.querySelector('[slot="trigger"]')!.shadowRoot?.querySelector('button') ??
  el.querySelector<HTMLElement>('[slot="trigger"]')!;

/** Playground: change the controls; click the trigger to open the panel. */
export const Default: Story = {};

/** Open: the panel in the top layer below the trigger, with focus moved into it. */
export const Open: Story = {
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await expect(panel(el).matches(':popover-open')).toBe(true);
    await expect(trigger(el)).toHaveAttribute('aria-expanded', 'true');
    await expect(el.shadowRoot!.activeElement).toBe(panel(el));
  },
};

/** The four placements, each opened from code. The panel flips when there is no room. */
export const Placements: Story = {
  render: () => html`
    <div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); justify-items: center; max-inline-size: 48rem; gap: 9rem 2rem; padding-block: 6rem"
    >
      ${(['block-start', 'block-end', 'inline-start', 'inline-end'] as const).map(
        (placement) => html`
          <ui-popover label=${placement} placement=${placement} open>
            <ui-button slot="trigger">${placement}</ui-button>
            <p style="margin: 0">Opens on the ${placement} side.</p>
          </ui-popover>
        `,
      )}
    </div>
  `,
};

/* eslint-disable lit-a11y/no-autofocus -- autofocus inside the panel is where the popover moves focus on open, like a dialog */
/** A visible heading in the `label` slot names the panel; a small form with `autofocus`. */
export const WithHeadingAndForm: Story = {
  render: () => html`
    <ui-popover>
      <ui-button slot="trigger">Filter</ui-button>
      <span slot="label">Filter orders</span>
      <div style="display: grid; gap: var(--ui-space-gap-md); min-inline-size: 16rem">
        <ui-input label="Customer" autofocus></ui-input>
        <ui-checkbox label="Only open orders"></ui-checkbox>
        <ui-button variant="primary">Apply</ui-button>
      </div>
    </ui-popover>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await expect(panel(el)).toHaveAttribute('aria-labelledby', 'label');
    await expect(el.querySelector('ui-input')!.matches(':focus-within')).toBe(true);
  },
};

/* eslint-enable lit-a11y/no-autofocus */

/** Long content wraps at `--ui-popover-max-width`. */
export const LongContent: Story = {
  render: () => html`
    <ui-popover label="About retention" open>
      <ui-button slot="trigger">Retention</ui-button>
      <p style="margin: 0">
        Deleted projects stay in the trash for 30 days. After that, they are removed with their
        files, comments and history, and cannot be restored by support. Export anything you want to
        keep before deleting it.
      </p>
    </ui-popover>
  `,
};

/** Clicking the trigger opens it and moves focus into the panel; Escape closes it and returns focus; `ui-close` can be cancelled. Opening from code fires nothing. */
export const KeyboardInteraction: Story = {
  args: { onOpen: fn(), onClose: fn() },
  render: ({ onOpen, onClose }) => html`
    <ui-popover
      label="Shipping details"
      @ui-open=${onOpen as () => void}
      @ui-close=${onClose as () => void}
    >
      <ui-button slot="trigger">Shipping</ui-button>
      <ui-button>Track order</ui-button>
    </ui-popover>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    await expect(el.open).toBe(true);
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(el.shadowRoot!.activeElement).toBe(panel(el));
    await userEvent.keyboard('{Escape}');
    await expect(el.open).toBe(false);
    await expect(args.onClose).toHaveBeenCalledOnce();
    await expect(el.querySelector('[slot="trigger"]')).toHaveFocus();
    el.show(); // from code: no event
    el.hide();
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** Right to left: `block-end` aligns with the trigger's right edge; `inline-end` opens to the left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div>
      <ui-popover label="تفاصيل الشحن" placement="inline-end">
        <ui-button slot="trigger">الشحن</ui-button>
        <p style="margin: 0">يتم شحن الطلبات في نفس اليوم.</p>
      </ui-popover>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(trigger(el));
    const anchor = el.querySelector('ui-button')!.getBoundingClientRect();
    await expect(panel(el).getBoundingClientRect().right).toBeLessThanOrEqual(anchor.left);
  },
};
