// Storybook stories for ui-tag (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
//
// Testing Library queries do not cross shadow roots, so play functions find the host and assert
// on its shadow root.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';
import type { UiTag } from './tag.js';

const { args, argTypes, template } = getStorybookHelpers('ui-tag');

const meta: Meta = {
  title: 'Data display/Tag',
  component: 'ui-tag',
  args,
  argTypes,
  render: (a) => template(a, html`Design`),
};
export default meta;

type Story = StoryObj;

const row = 'display: flex; flex-wrap: wrap; align-items: center; gap: var(--ui-space-gap-sm)';
const tags = (canvasElement: HTMLElement) => [...canvasElement.querySelectorAll<UiTag>('ui-tag')];
const partOf = (host: UiTag, name: string) =>
  host.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

/** Playground: change the controls. */
export const Default: Story = {};

/** Sizes `sm`, `md` (the default) and `lg`. */
export const Sizes: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-tag size="sm" removable>Small</ui-tag>
      <ui-tag size="md" removable>Medium</ui-tag>
      <ui-tag size="lg" removable>Large</ui-tag>
    </div>`,
};

/**
 * `removable` adds a remove button named "Remove" plus the tag text ("Remove Design"). The tag fires `ui-remove`; the app
 * removes it and moves focus. Here the story removes it and focuses the next tag.
 */
export const Removable: Story = {
  args: { onRemove: fn() },
  render: ({ onRemove }) =>
    html`<div
      style=${row}
      @ui-remove=${(e: Event) => {
        const tag = e.target as UiTag;
        const next = (tag.nextElementSibling ?? tag.previousElementSibling) as UiTag | null;
        tag.remove();
        next?.focus();
        (onRemove as () => void)();
      }}
    >
      <ui-tag removable>Design</ui-tag>
      <ui-tag removable>Research</ui-tag>
      <ui-tag removable>Engineering</ui-tag>
    </div>`,
  play: async ({ args, canvasElement }) => {
    const [design, research] = tags(canvasElement);
    await userEvent.click(partOf(design!, 'icon'));
    await expect(args.onRemove).toHaveBeenCalledOnce();
    await expect(tags(canvasElement)).toHaveLength(2);
    await expect(research).toHaveFocus();
    await userEvent.keyboard('{Delete}');
    await expect(args.onRemove).toHaveBeenCalledTimes(2);
    await expect(tags(canvasElement)).toHaveLength(1);
  },
};

/** `selectable` makes a filter chip: a toggle button with `aria-pressed`. */
export const Selectable: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) =>
    html`<div style=${row} role="group" aria-label="Status filter" @ui-change=${onChange}>
      <ui-tag selectable selected>Open</ui-tag>
      <ui-tag selectable>In review</ui-tag>
      <ui-tag selectable>Closed</ui-tag>
    </div>`,
  play: async ({ args, canvasElement }) => {
    const [, review] = tags(canvasElement);
    const toggle = partOf(review!, 'control');
    await userEvent.click(toggle);
    await expect(review!.selected).toBe(true);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(args.onChange).toHaveBeenCalledOnce();
  },
};

/** Selectable and removable: two buttons, two tab stops. */
export const SelectableAndRemovable: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-tag selectable removable selected>Europe</ui-tag>
      <ui-tag selectable removable>Asia</ui-tag>
    </div>`,
};

/** Disabled tags cannot be selected or removed. */
export const Disabled: Story = {
  render: () =>
    html`<div style=${row}>
      <ui-tag disabled removable>Archived</ui-tag>
      <ui-tag disabled selectable selected>Archived</ui-tag>
    </div>`,
};

/** Long text is truncated to the available width. */
export const LongText: Story = {
  render: () =>
    html`<div style="inline-size: 12rem">
      <ui-tag removable>Customer success and account management</ui-tag>
    </div>`,
};

/** Right to left: the remove button sits at the inline end. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style=${row}>
      <ui-tag removable>تصميم</ui-tag>
      <ui-tag selectable selected>مفتوح</ui-tag>
    </div>`,
};
