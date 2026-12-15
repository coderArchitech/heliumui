// Storybook stories for ui-format-date (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, waitFor } from 'storybook/test';

import './define.js';

const { args, argTypes } = getStorybookHelpers('ui-format-date');

const meta: Meta = {
  title: 'Data display/Format date',
  component: 'ui-format-date',
  args: { ...args, date: '2026-12-15T09:30:00Z' },
  argTypes,
  render: (a) => html`
    <p>
      Invoice sent
      <ui-format-date
        date=${a.date}
        date-style=${a['date-style'] ?? a.dateStyle ?? ''}
        time-style=${a['time-style'] ?? a.timeStyle ?? ''}
      ></ui-format-date>
    </p>
  `,
};
export default meta;

type Story = StoryObj;

/** Playground: the medium date when no option is set. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const el = canvasElement.querySelector('ui-format-date')!;
    await waitFor(() => expect(el.shadowRoot!.querySelector('time')).not.toBeNull());
  },
};

/** Styles and single fields. */
export const Formats: Story = {
  render: () => html`
    <ul>
      <li><ui-format-date date="2026-12-15" date-style="full"></ui-format-date></li>
      <li><ui-format-date date="2026-12-15" date-style="short"></ui-format-date></li>
      <li>
        <ui-format-date
          date="2026-12-15T09:30:00Z"
          date-style="medium"
          time-style="short"
          time-zone="UTC"
        ></ui-format-date>
      </li>
      <li>
        <ui-format-date
          date="2026-12-15T09:30:00Z"
          weekday="long"
          hour="numeric"
          minute="2-digit"
          time-zone="America/New_York"
          time-zone-name="short"
        ></ui-format-date>
      </li>
      <li>
        <ui-format-date
          date="2026-12-15T21:30:00Z"
          hour="numeric"
          minute="2-digit"
          hour-format="24"
          time-zone="UTC"
        ></ui-format-date>
      </li>
    </ul>
  `,
};

/** The nearest `lang` attribute picks the language. */
export const Languages: Story = {
  render: () => html`
    <ul>
      ${['en-US', 'en-GB', 'de', 'fr', 'ja', 'ar-EG'].map(
        (lang) =>
          html`<li lang=${lang}>
            ${lang}: <ui-format-date date="2026-12-15" date-style="long"></ui-format-date>
          </li>`,
      )}
    </ul>
  `,
};
