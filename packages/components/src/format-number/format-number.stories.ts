// Storybook stories for ui-format-number (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

import './define.js';

const { args, argTypes } = getStorybookHelpers('ui-format-number');

const meta: Meta = {
  title: 'Data display/Format number',
  component: 'ui-format-number',
  args: { ...args, value: 1234567.891 },
  argTypes,
  render: (a) => html`
    <p>
      Rows processed:
      <ui-format-number value=${a.value} type=${a.type ?? 'decimal'}></ui-format-number>
    </p>
  `,
};
export default meta;

type Story = StoryObj;

/** Playground: grouping and decimals in the page language. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('ui-format-number')!;
    await waitFor(() => expect(el.shadowRoot!.textContent).toContain('1,234,567.891'));
  },
};

/** Currencies, percentages, units and compact notation. */
export const Formats: Story = {
  render: () => html`
    <ul>
      <li>
        Price: <ui-format-number value="1234.5" type="currency" currency="EUR"></ui-format-number>
      </li>
      <li>
        Refund:
        <ui-format-number
          value="-42"
          type="currency"
          currency="USD"
          currency-display="code"
        ></ui-format-number>
      </li>
      <li>
        Conversion:
        <ui-format-number
          value="0.256"
          type="percent"
          maximum-fraction-digits="1"
        ></ui-format-number>
      </li>
      <li>
        Upload:
        <ui-format-number
          value="12.5"
          type="unit"
          unit="megabyte"
          unit-display="short"
        ></ui-format-number>
      </li>
      <li>Followers: <ui-format-number value="1250000" notation="compact"></ui-format-number></li>
      <li>Change: <ui-format-number value="3.2" sign-display="always"></ui-format-number></li>
      <li>
        Order:
        <ui-format-number value="42" no-grouping minimum-integer-digits="6"></ui-format-number>
      </li>
    </ul>
  `,
};

/** The nearest `lang` attribute picks separators and digits. */
export const Languages: Story = {
  render: () => html`
    <ul>
      ${['en', 'de', 'fr', 'hi', 'ar-EG'].map(
        (lang) =>
          html`<li lang=${lang}>
            ${lang}:
            <ui-format-number value="1234567.891" type="currency" currency="EUR"></ui-format-number>
          </li>`,
      )}
    </ul>
  `,
};
