// Storybook stories for ui-button (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline, so every variant,
// size and state has one.
//
// Testing Library queries do not cross shadow roots, so play functions find the host by its
// slotted text and assert on it; with delegatesFocus the host is document.activeElement while
// its inner button has focus.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';
import type { UiButton } from './button.js';

const { args, argTypes, template } = getStorybookHelpers('ui-button');

const meta: Meta = {
  title: 'Actions/Button',
  component: 'ui-button',
  args,
  argTypes,
  render: (a) => template(a, html`Save changes`),
};
export default meta;

type Story = StoryObj;

const row = (content: unknown) =>
  html`<div
    style="display: flex; flex-wrap: wrap; gap: var(--ui-space-gap-md); align-items: center"
  >
    ${content}
  </div>`;

/** A decorative inline icon for the prefix and suffix examples (light DOM, aria-hidden). */
const plus = html`<svg
  aria-hidden="true"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
>
  <path d="M12 5v14M5 12h14" />
</svg>`;

const variants = ['primary', 'secondary', 'tertiary', 'danger', 'ghost'] as const;
const sizes = ['sm', 'md', 'lg'] as const;

/** Playground: change the controls. */
export const Default: Story = {};

/** Every variant. Use one `primary` per view; `danger` for destructive actions. */
export const Variants: Story = {
  render: () => row(variants.map((v) => html`<ui-button variant=${v}>${v}</ui-button>`)),
};

/** Every size, in each variant group. */
export const Sizes: Story = {
  render: () =>
    html`${['primary', 'secondary'].map((variant) =>
      row(sizes.map((s) => html`<ui-button variant=${variant} size=${s}>Size ${s}</ui-button>`)),
    )}`,
};

/** Icons or counts go in the `prefix` and `suffix` slots. */
export const WithPrefixAndSuffix: Story = {
  render: () =>
    row(html`
      <ui-button variant="primary"><span slot="prefix">${plus}</span>New project</ui-button>
      <ui-button>Inbox<span slot="suffix">(12)</span></ui-button>
    `),
};

/** Disabled buttons cannot be focused or activated. */
export const Disabled: Story = {
  render: () => row(variants.map((v) => html`<ui-button variant=${v} disabled>${v}</ui-button>`)),
};

/** Loading keeps focus but blocks activation and sets `aria-busy`. */
export const Loading: Story = {
  render: () =>
    row(html`
      <ui-button variant="primary" loading>Saving</ui-button>
      <ui-button loading>Loading</ui-button>
    `),
  play: async ({ canvas }) => {
    const host = canvas.getByText('Saving') as UiButton;
    const control = host.shadowRoot!.querySelector('[part="control"]')!;
    await expect(control).toHaveAttribute('aria-busy', 'true');
    await expect(control).toHaveAttribute('aria-disabled', 'true');
  },
};

/** With `href` the button renders a link, for navigation that looks like an action. */
export const AsLink: Story = {
  render: () =>
    row(html`
      <ui-button variant="primary" href="#">Get started</ui-button>
      <ui-button href="https://example.com" target="_blank">Open in a new tab</ui-button>
    `),
};

/** Long labels wrap rather than overflow. */
export const LongLabel: Story = {
  render: () =>
    html`<div style="max-inline-size: 16rem">
      <ui-button variant="primary"
        >Download the quarterly report with all attachments and comments</ui-button
      >
    </div>`,
};

/** Submit and reset inside a form. Submit validates first and focuses the first invalid field. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: flex; flex-wrap: wrap; gap: var(--ui-space-gap-md); align-items: end"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(
          new FormData(e.target as HTMLFormElement, e.submitter),
        );
      }}
    >
      <label>Project <input name="project" required /></label>
      <ui-button type="reset">Reset</ui-button>
      <ui-button type="submit" variant="primary" name="intent" value="create">Create</ui-button>
    </form>
  `,
  play: async ({ args, canvas }) => {
    const submit = canvas.getByText('Create');
    const input = canvas.getByRole('textbox', { name: 'Project' });
    await userEvent.click(submit);
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(input).toHaveFocus();
    await userEvent.type(input, 'Helium');
    await userEvent.click(submit);
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect(data.get('project')).toBe('Helium');
    await expect(data.get('intent')).toBe('create');
    await userEvent.click(canvas.getByText('Reset'));
    await expect(input).toHaveValue('');
  },
};

/** Enter and Space activate the focused button. */
export const KeyboardInteraction: Story = {
  args: { onClick: fn() },
  render: ({ onClick }) => html`<ui-button @click=${onClick}>Press me</ui-button>`,
  play: async ({ args, canvas }) => {
    const host = canvas.getByText('Press me');
    host.focus();
    await expect(host).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    await expect(args.onClick).toHaveBeenCalledTimes(2);
  },
};

/** Compact density still gives every button at least a 24 × 24 px target (WCAG 2.5.8). */
export const CompactTargetSize: Story = {
  globals: { density: 'compact' },
  render: () => row(sizes.map((s) => html`<ui-button size=${s}>${s}</ui-button>`)),
  play: async ({ canvasElement }) => {
    for (const host of canvasElement.querySelectorAll('ui-button')) {
      await host.updateComplete;
      const rect = host.shadowRoot!.querySelector('[part="control"]')!.getBoundingClientRect();
      await expect(rect.width).toBeGreaterThanOrEqual(24);
      await expect(rect.height).toBeGreaterThanOrEqual(24);
    }
  },
};

/** Right to left: the prefix stays at the inline start. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    row(html`
      <ui-button variant="primary"><span slot="prefix">${plus}</span>New project</ui-button>
      <ui-button>Inbox<span slot="suffix">(12)</span></ui-button>
    `),
};
