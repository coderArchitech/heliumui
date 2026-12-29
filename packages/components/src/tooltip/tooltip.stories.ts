// Storybook stories for ui-tooltip (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline; stories that
// show the tooltip set `open`, so axe and the baseline include it.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import '../button/define.js';
import '../icon-button/define.js';
import './define.js';
import type { UiTooltip } from './tooltip.js';

const { args, argTypes, template } = getStorybookHelpers('ui-tooltip');

const meta: Meta = {
  title: 'Overlays/Tooltip',
  component: 'ui-tooltip',
  args: { ...args, content: 'Saves a draft you can finish later' },
  argTypes,
  render: (a) => html`
    <div style="padding-block: 3rem">
      ${template(a, html`<ui-button slot="trigger">Save draft</ui-button>`)}
    </div>
  `,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, index = 0) =>
  root.querySelectorAll<UiTooltip>('ui-tooltip')[index]!;
const panel = (el: UiTooltip) => el.shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;
const innerButton = (el: UiTooltip) =>
  el.querySelector('[slot="trigger"]')!.shadowRoot!.querySelector('button')!;

/** Playground: hover or focus the button. */
export const Default: Story = {};

/** Shown: the tooltip above its trigger. The description is on the button inside `ui-button`. */
export const Open: Story = {
  args: { open: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await expect(panel(el).matches(':popover-open')).toBe(true);
    await waitFor(() =>
      expect(innerButton(el)).toHaveAttribute(
        'aria-description',
        'Saves a draft you can finish later',
      ),
    );
  },
};

/** An icon-only button keeps its own `label` as the name; the tooltip adds a description. */
export const IconButton: Story = {
  render: () => html`
    <div style="padding-block: 3rem">
      <ui-tooltip content="Moves the file to the trash for 30 days" open>
        <ui-icon-button slot="trigger" label="Delete">
          <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor">
            <path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" />
          </svg>
        </ui-icon-button>
      </ui-tooltip>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const button = innerButton(host(canvasElement));
    await waitFor(() =>
      expect(button).toHaveAttribute('aria-description', 'Moves the file to the trash for 30 days'),
    );
    await expect(button).toHaveTextContent('Delete');
  },
};

/** The four placements, shown together. The tooltip flips when there is no room. */
export const Placements: Story = {
  render: () => html`
    <div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); justify-items: center; max-inline-size: 48rem; gap: 5rem 2rem; padding-block: 3rem"
    >
      ${(['block-start', 'block-end', 'inline-start', 'inline-end'] as const).map(
        (placement) => html`
          <ui-tooltip content=${placement} placement=${placement} open>
            <ui-button slot="trigger">${placement}</ui-button>
          </ui-tooltip>
        `,
      )}
    </div>
  `,
};

/** Text with markup in the default slot, and a long text that wraps at `--ui-tooltip-max-width`. */
export const RichAndLongText: Story = {
  render: () => html`
    <div
      style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); justify-items: center; gap: 2rem; max-inline-size: 48rem; padding-block: 5rem"
    >
      <ui-tooltip open>
        <ui-button slot="trigger">Shortcut</ui-button>
        Press <kbd>Ctrl</kbd>+<kbd>S</kbd>
      </ui-tooltip>
      <ui-tooltip
        open
        placement="block-end"
        content="Archived projects are read-only. Anyone with access can still open them, but nobody can change them until an owner restores the project."
      >
        <ui-button slot="trigger">Archive</ui-button>
      </ui-tooltip>
    </div>
  `,
};

/** Hovering shows it after `delay`; leaving hides it. Events fire for user actions only. */
export const HoverInteraction: Story = {
  args: { delay: 0, onOpen: fn(), onClose: fn() },
  render: ({ delay, onOpen, onClose }) => html`
    <div style="padding-block: 3rem">
      <ui-tooltip
        content="Saves a draft you can finish later"
        delay=${delay as number}
        @ui-open=${onOpen as () => void}
        @ui-close=${onClose as () => void}
      >
        <ui-button slot="trigger">Save draft</ui-button>
      </ui-tooltip>
    </div>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.hover(el);
    await waitFor(() => expect(el.open).toBe(true));
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await userEvent.unhover(el);
    await waitFor(() => expect(el.open).toBe(false));
    await expect(args.onClose).toHaveBeenCalledOnce();
    el.open = true; // from code: no event
    await el.updateComplete;
    el.open = false;
    await el.updateComplete;
    await expect(args.onOpen).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

/** `disabled`: never shows, and adds no description. */
export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.hover(el);
    await expect(el.open).toBe(false);
    await expect(innerButton(el)).not.toHaveAttribute('aria-description');
  },
};

/** Right to left: `inline-end` shows on the left of the trigger. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="padding-block: 2rem">
      <ui-tooltip content="حفظ المسودة" placement="inline-end" open>
        <ui-button slot="trigger">حفظ</ui-button>
      </ui-tooltip>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    const trigger = el.querySelector('ui-button')!.getBoundingClientRect();
    await expect(panel(el).getBoundingClientRect().right).toBeLessThanOrEqual(trigger.left);
  },
};
