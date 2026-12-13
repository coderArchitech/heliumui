// Storybook stories for ui-stat (TDD §22). Args, controls and API tables come from the Custom
// Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';
import type { UiStat } from './stat.js';

const { args, argTypes, template } = getStorybookHelpers('ui-stat');

const meta: Meta = {
  title: 'Data display/Stat',
  component: 'ui-stat',
  args: {
    ...args,
    label: 'Revenue',
    value: '€ 48,200',
    change: '+12%',
    trend: 'up',
    hint: 'vs. last month',
  },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const grid =
  'display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: var(--ui-space-gap-lg)';

/** Playground: change the controls. */
export const Default: Story = {};

/** Up is green, down is red, flat is muted. */
export const Trends: Story = {
  render: () =>
    html`<div style=${grid}>
      <ui-stat label="Revenue" value="€ 48,200" change="+12%" trend="up"></ui-stat>
      <ui-stat label="Active users" value="1,204" change="−3%" trend="down"></ui-stat>
      <ui-stat label="Open tickets" value="37" change="0%" trend="flat"></ui-stat>
    </div>`,
};

/** For figures where less is better, set `sentiment`: falling costs are good news. */
export const Sentiment: Story = {
  render: () =>
    html`<div style=${grid}>
      <ui-stat
        label="Cloud costs"
        value="€ 9,870"
        change="−8%"
        trend="down"
        sentiment="positive"
      ></ui-stat>
      <ui-stat
        label="Churn"
        value="2.4%"
        change="+0.6 pt"
        trend="up"
        sentiment="negative"
      ></ui-stat>
      <ui-stat label="Headcount" value="212" change="+4" trend="up" sentiment="neutral"></ui-stat>
    </div>`,
};

/** `change-label` says the change in words for screen readers; the visual text stays short. */
export const ChangeLabel: Story = {
  render: () =>
    html`<ui-stat
      label="Conversion rate"
      value="3.8%"
      change="+0.4 pt"
      trend="up"
      change-label="Up 0.4 points from last week"
      hint="vs. last week"
    ></ui-stat>`,
  play: async ({ canvasElement }) => {
    const stat = canvasElement.querySelector<UiStat>('ui-stat')!;
    await expect(stat.shadowRoot!.querySelector('.vh')).toHaveTextContent(
      'Up 0.4 points from last week',
    );
  },
};

/** Rich content through the default, `label` and `hint` slots. */
export const Slots: Story = {
  render: () =>
    html`<ui-stat change="+18" trend="up">
      <span slot="label">Deals won <abbr title="quarter to date">QTD</abbr></span>
      <span>64 <small style="font: var(--ui-font-body-md)">of 80</small></span>
      <a slot="hint" href="#pipeline" style="color: var(--ui-color-text-link)">See pipeline</a>
    </ui-stat>`,
};

/** A dashboard row: label and value only, without changes. */
export const Plain: Story = {
  render: () =>
    html`<div style=${grid}>
      <ui-stat label="Invoices" value="1,482"></ui-stat>
      <ui-stat label="Overdue" value="23"></ui-stat>
      <ui-stat label="Average payment time" value="18 days"></ui-stat>
    </div>`,
};

/** Right to left: the change follows the value on its left; arrows still point up or down. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style=${grid}>
      <ui-stat
        label="الإيرادات"
        value="٤٨٬٢٠٠ €"
        change="+١٢٪"
        trend="up"
        hint="مقارنة بالشهر الماضي"
      ></ui-stat>
      <ui-stat label="المستخدمون النشطون" value="١٬٢٠٤" change="−٣٪" trend="down"></ui-stat>
    </div>`,
};
