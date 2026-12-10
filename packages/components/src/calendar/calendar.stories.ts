// Storybook stories for ui-calendar (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline. Values are
// fixed dates so the stories do not change from day to day.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import './define.js';
import type { UiCalendar } from './calendar.js';

const { args, argTypes, template } = getStorybookHelpers('ui-calendar');

const meta: Meta = {
  title: 'Forms/Calendar',
  component: 'ui-calendar',
  args: { ...args, value: '2026-11-26', label: 'Delivery day' },
  argTypes,
  render: (a) => template(a),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement) => root.querySelector<UiCalendar>('ui-calendar')!;
const weekend = (iso: string) => [0, 6].includes(new Date(`${iso}T00:00`).getDay());

/** Playground: change the controls. */
export const Default: Story = {};

/** `min`, `max` and `isDateDisabled` (weekends): unavailable days are struck through. */
export const Limits: Story = {
  render: () => html`
    <ui-calendar
      label="Delivery day"
      value="2026-11-26"
      min="2026-11-09"
      max="2026-12-18"
      .isDateDisabled=${weekend}
    ></ui-calendar>
  `,
};

/** German: month and weekday names, and weeks from Monday. `first-day-of-week` overrides. */
export const Localized: Story = {
  render: () => html`
    <ui-calendar lang="de" label="Liefertag" value="2026-11-26"></ui-calendar>
    <ui-calendar label="Sunday first" first-day-of-week="0" value="2026-11-26"></ui-calendar>
  `,
};

/** `disabled`: nothing can be focused or picked. */
export const Disabled: Story = { args: { disabled: true } };

/** `readonly`: days can be focused but not picked. */
export const Readonly: Story = { args: { readonly: true } };

/** Arrow keys, Page Up/Down and Enter; `ui-change` fires on user actions only. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <ui-calendar
      label="Delivery day"
      value="2026-11-26"
      @ui-change=${onChange as () => void}
    ></ui-calendar>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    const root = el.shadowRoot!;
    await userEvent.click(root.querySelector<HTMLElement>('[data-date="2026-11-26"]')!);
    await userEvent.keyboard('{ArrowRight}{ArrowDown}{Enter}');
    await expect(el.value).toBe('2026-12-04');
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await userEvent.keyboard('{PageUp}');
    await expect(root.querySelector('.title')).toHaveTextContent('November 2026');
    el.value = '2026-11-01'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

/** Right to left: the week runs from the right and the arrows swap. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`<ui-calendar label="Delivery day" value="2026-11-26"></ui-calendar>`,
};
