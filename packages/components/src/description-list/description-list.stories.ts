// Storybook stories for ui-description-list (TDD §22). Args, controls and API tables come from
// the Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect } from 'storybook/test';

import './define.js';

const { args, argTypes, template } = getStorybookHelpers('ui-description-list');

const invoice = html`<dt>Invoice</dt>
  <dd>INV-2041</dd>
  <dt>Customer</dt>
  <dd>Northwind Traders</dd>
  <dt>Issued</dt>
  <dd>3 December 2026</dd>
  <dt>Amount</dt>
  <dd>€ 4,250.00</dd>
  <dt>Status</dt>
  <dd>Paid</dd>`;

const meta: Meta = {
  title: 'Data display/Description list',
  component: 'ui-description-list',
  args,
  argTypes,
  render: (a) => html`<div style="max-inline-size: 32rem">${template(a, invoice)}</div>`,
};
export default meta;

type Story = StoryObj;

/** Playground: change the controls. */
export const Default: Story = {};

/** `horizontal` (the default): details beside their term. */
export const Horizontal: Story = {
  render: () =>
    html`<div style="max-inline-size: 32rem">
      <ui-description-list>${invoice}</ui-description-list>
    </div>`,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(5);
    await expect(canvas.getAllByRole('definition')).toHaveLength(5);
  },
};

/** `vertical`: details under their term, for narrow columns and side panels. */
export const Vertical: Story = {
  render: () =>
    html`<div style="max-inline-size: 16rem">
      <ui-description-list orientation="vertical">${invoice}</ui-description-list>
    </div>`,
};

/** A term can have several details; each goes on its own line. */
export const SeveralDetails: Story = {
  render: () =>
    html`<div style="max-inline-size: 32rem">
      <ui-description-list>
        <dt>Owners</dt>
        <dd>Ada Lovelace</dd>
        <dd>Grace Hopper</dd>
        <dt>Region</dt>
        <dd>EMEA</dd>
      </ui-description-list>
    </div>`,
};

/** Details can hold rich content: links, code, wrapped text. */
export const RichDetails: Story = {
  render: () =>
    html`<div style="max-inline-size: 32rem">
      <ui-description-list>
        <dt>Repository</dt>
        <dd><a href="#repo" style="color: var(--ui-color-text-link)">heliumui/heliumui</a></dd>
        <dt>Commit</dt>
        <dd><code style="font: var(--ui-font-code-md)">8325f34</code></dd>
        <dt>Description</dt>
        <dd>
          Adds the avatar and avatar group components, with stories, a docs page and a changeset for
          consumers.
        </dd>
        <dt>Webhook URL</dt>
        <dd>https://hooks.example.com/services/T000/B000/a-very-long-token-without-spaces</dd>
      </ui-description-list>
    </div>`,
};

/** Right to left: terms on the right. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () =>
    html`<div style="max-inline-size: 32rem">
      <ui-description-list>
        <dt>الفاتورة</dt>
        <dd>INV-2041</dd>
        <dt>العميل</dt>
        <dd>شركة نورثويند</dd>
        <dt>الحالة</dt>
        <dd>مدفوع</dd>
      </ui-description-list>
    </div>`,
};
