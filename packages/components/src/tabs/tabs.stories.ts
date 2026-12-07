// Storybook stories for ui-tabs, ui-tab and ui-tab-panel (TDD §22). Args, controls and API
// tables come from the Custom Elements Manifest. Each story is also an axe test and a visual
// baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../badge/define.js';
import './define.js';
import type { UiTabs } from './tabs.js';

const { args, argTypes, template } = getStorybookHelpers('ui-tabs');

const content = html`
  <ui-tab value="general">General</ui-tab>
  <ui-tab value="billing">Billing</ui-tab>
  <ui-tab value="team">Team</ui-tab>
  <ui-tab-panel value="general">Workspace name, time zone and language.</ui-tab-panel>
  <ui-tab-panel value="billing">Plan, payment method and invoices.</ui-tab-panel>
  <ui-tab-panel value="team">Members, roles and invitations.</ui-tab-panel>
`;

const meta: Meta = {
  title: 'Navigation/Tabs',
  component: 'ui-tabs',
  args: { ...args, label: 'Settings' },
  argTypes,
  render: (a) => template(a, content),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiTabs>('ui-tabs')!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `activation="manual"`: the arrow keys move focus; Enter or Space selects. */
export const ManualActivation: Story = {
  args: { activation: 'manual' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(el.tabs[1]).toHaveFocus();
    await expect(el.value).toBe('general');
    await userEvent.keyboard('{Enter}');
    await expect(el.value).toBe('billing');
  },
};

/** `orientation="vertical"`: the strip sits beside the panels; ArrowUp and ArrowDown move. */
export const Vertical: Story = {
  args: { orientation: 'vertical' },
};

/** Icons in `prefix`, counts in `suffix`, and a disabled tab, which the arrow keys skip. */
export const WithSlots: Story = {
  render: () => html`
    <ui-tabs label="Inbox">
      <ui-tab value="open">Open <ui-badge slot="suffix">12</ui-badge></ui-tab>
      <ui-tab value="closed">Closed</ui-tab>
      <ui-tab value="spam" disabled>Spam</ui-tab>
      <ui-tab-panel value="open">12 open conversations.</ui-tab-panel>
      <ui-tab-panel value="closed">No closed conversations.</ui-tab-panel>
      <ui-tab-panel value="spam">Spam is turned off.</ui-tab-panel>
    </ui-tabs>
  `,
};

/** A visible label from the `label` slot names the tab list. */
export const VisibleLabel: Story = {
  render: () => html`
    <ui-tabs>
      <span slot="label">Report period</span>
      <ui-tab>Week</ui-tab>
      <ui-tab>Month</ui-tab>
      <ui-tab-panel>Last 7 days.</ui-tab-panel>
      <ui-tab-panel>Last 30 days.</ui-tab-panel>
    </ui-tabs>
  `,
};

/** More tabs than fit: the strip scrolls, with scroll buttons for pointer users. */
export const Overflow: Story = {
  render: () => html`
    <ui-tabs label="Regions" style="max-inline-size: 320px">
      ${['Europe', 'North America', 'South America', 'Africa', 'Asia', 'Oceania', 'Antarctica'].map(
        (name) => html`<ui-tab>${name}</ui-tab><ui-tab-panel>Sites in ${name}.</ui-tab-panel>`,
      )}
    </ui-tabs>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await userEvent.keyboard('{End}');
    await expect(el.tabs.at(-1)).toHaveFocus();
    await expect(el.value).toBe('6');
  },
};

/** A `<template>` child makes a lazy panel: its content is added the first time it is shown. */
export const LazyPanels: Story = {
  render: () => html`
    <ui-tabs label="Report">
      <ui-tab>Summary</ui-tab>
      <ui-tab>Details</ui-tab>
      <ui-tab-panel>Totals for the month.</ui-tab-panel>
      <ui-tab-panel
        ><template><p>Every transaction of the month.</p></template></ui-tab-panel
      >
    </ui-tabs>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await expect(el.panels[1]!.querySelector('p')).toBeNull();
    await userEvent.click(el.tabs[1]!);
    await expect(el.panels[1]!.querySelector('p')).not.toBeNull();
  },
};

/** One tab stop; the arrow keys select (automatic activation) and wrap; events on user action only. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <ui-tabs label="Settings" @ui-change=${onChange as () => void}>${content}</ui-tabs>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.tab();
    await expect(el.tabs[0]).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(el.value).toBe('team');
    await userEvent.tab();
    await expect(el.panels[2]).toHaveFocus();
    await expect(args.onChange).toHaveBeenCalledOnce();
    el.value = 'billing'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledOnce();
  },
};

/** Right to left: tabs flow from the inline start; ArrowLeft moves to the next tab. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-tabs label="الإعدادات">
      <ui-tab>عام</ui-tab>
      <ui-tab>الفوترة</ui-tab>
      <ui-tab-panel>اسم مساحة العمل.</ui-tab-panel>
      <ui-tab-panel>الخطة والفواتير.</ui-tab-panel>
    </ui-tabs>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    el.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(el.value).toBe('1');
  },
};
