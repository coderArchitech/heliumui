// Storybook stories for ui-relative-time (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

import './define.js';

const { args, argTypes } = getStorybookHelpers('ui-relative-time');

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const MINUTE = 60_000;

const meta: Meta = {
  title: 'Data display/Relative time',
  component: 'ui-relative-time',
  args: { ...args },
  argTypes,
  render: (a) => html`
    <p>
      Last deployed
      <ui-relative-time
        .date=${ago(20_000)}
        format=${a.format ?? 'long'}
        numeric=${a.numeric ?? 'auto'}
      ></ui-relative-time>
    </p>
  `,
};
export default meta;

type Story = StoryObj;

/** Playground: counts up every second while shown. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('ui-relative-time')!;
    await waitFor(() => expect(el.shadowRoot!.textContent).toMatch(/seconds ago/));
  },
};

/** Units from seconds to years, past and future. */
export const Units: Story = {
  render: () => html`
    <ul>
      <li>Comment: <ui-relative-time .date=${ago(5 * MINUTE)}></ui-relative-time></li>
      <li>Build: <ui-relative-time .date=${ago(3 * 60 * MINUTE)}></ui-relative-time></li>
      <li>Invoice: <ui-relative-time .date=${ago(26 * 60 * MINUTE)}></ui-relative-time></li>
      <li>Renewal: <ui-relative-time .date=${ago(-20 * 24 * 60 * MINUTE)}></ui-relative-time></li>
      <li>Account: <ui-relative-time .date=${ago(400 * 24 * 60 * MINUTE)}></ui-relative-time></li>
    </ul>
  `,
};

/** `format` (`long`, `short`, `narrow`) and `numeric="always"`. */
export const Formats: Story = {
  render: () => html`
    <ul>
      <li><ui-relative-time .date=${ago(3 * MINUTE)}></ui-relative-time></li>
      <li><ui-relative-time format="short" .date=${ago(3 * MINUTE)}></ui-relative-time></li>
      <li><ui-relative-time format="narrow" .date=${ago(3 * MINUTE)}></ui-relative-time></li>
      <li>
        <ui-relative-time numeric="always" .date=${ago(24 * 60 * MINUTE)}></ui-relative-time>
      </li>
    </ul>
  `,
};

/** The nearest `lang` attribute picks the language. */
export const Languages: Story = {
  render: () => html`
    <ul>
      ${['en', 'de', 'es', 'ja', 'ar'].map(
        (lang) =>
          html`<li lang=${lang}>
            ${lang}: <ui-relative-time .date=${ago(2 * 60 * MINUTE)}></ui-relative-time>
          </li>`,
      )}
    </ul>
  `,
};
