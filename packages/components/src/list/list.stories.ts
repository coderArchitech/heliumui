// Storybook stories for ui-list (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, userEvent, waitFor } from 'storybook/test';

import './define.js';
import type { ListItem, UiList } from './list.js';

const { args, argTypes } = getStorybookHelpers('ui-list');

const people: ListItem[] = [
  { value: 'ada', label: 'Ada Lovelace', description: 'Analyst' },
  { value: 'grace', label: 'Grace Hopper', description: 'Compiler engineer' },
  { value: 'alan', label: 'Alan Turing', description: 'Mathematician' },
  { value: 'katherine', label: 'Katherine Johnson', description: 'Orbital mechanics' },
  { value: 'linus', label: 'Linus Torvalds', description: 'On leave', disabled: true },
  { value: 'margaret', label: 'Margaret Hamilton', description: 'Flight software' },
];

const many: ListItem[] = Array.from({ length: 10_000 }, (_, i) => ({
  value: `file-${i + 1}`,
  label: `report-${String(i + 1).padStart(5, '0')}.csv`,
}));

const meta: Meta = {
  title: 'Data display/List',
  component: 'ui-list',
  args: { ...args, label: 'Team', selection: 'single' },
  argTypes,
  render: (a) => html`
    <ui-list label=${a.label} selection=${a.selection} .items=${people}></ui-list>
  `,
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiList>('ui-list')!;
const body = (root: HTMLElement) =>
  host(root).shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
const options = (root: HTMLElement) =>
  host(root).shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]');

/** Playground: single selection. Arrow keys move, Space selects. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    body(canvasElement).focus();
    await userEvent.keyboard('{ArrowDown} ');
    await waitFor(() => expect(host(canvasElement).selected).toEqual(['grace']));
  },
};

/** `selection="multiple"`: a check mark per selected item; Ctrl+A selects every item. */
export const Multiple: Story = {
  render: () => html`
    <ui-list
      label="Reviewers"
      selection="multiple"
      .selected=${['ada', 'alan']}
      .items=${people}
    ></ui-list>
  `,
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(options(canvasElement)[0]?.getAttribute('aria-selected')).toBe('true'),
    );
  },
};

/** `selection="none"`: items are actions; a click or Enter fires `ui-item-activate`. */
export const Actionable: Story = {
  render: () => html` <ui-list label="Recent projects" .items=${people.slice(0, 4)}></ui-list> `,
};

/** 10,000 items: only the items in view are rendered. */
export const Virtualised: Story = {
  render: () => html` <ui-list label="Files" selection="multiple" .items=${many}></ui-list> `,
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(options(canvasElement).length).toBeGreaterThan(0));
    await expect(options(canvasElement).length).toBeLessThan(60);
    body(canvasElement).focus();
    await userEvent.keyboard('{End}');
    await waitFor(() =>
      expect(body(canvasElement).getAttribute('aria-activedescendant')).toBe('i9999'),
    );
  },
};

/** A visible label from the `label` slot and items drawn by `renderItem`. */
export const CustomItems: Story = {
  render: () => html`
    <ui-list
      selection="single"
      .items=${people}
      .renderItem=${(item: ListItem) =>
        html`<span class="text"><strong>${item.label}</strong> · ${item.description}</span>`}
    >
      <span slot="label">Assign to</span>
    </ui-list>
  `,
};

/** Right to left. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
};
