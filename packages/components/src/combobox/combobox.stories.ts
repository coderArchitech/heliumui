// Storybook stories for ui-combobox (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline. Options are
// fixed data and the async loader resolves from memory, so the stories do not change between
// runs; play functions reach the inner input through the shadow root.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { ComboboxOption, UiCombobox } from './combobox.js';

const { args, argTypes, template } = getStorybookHelpers('ui-combobox');

const countries: ComboboxOption[] = [
  { value: 'at', label: 'Austria' },
  { value: 'be', label: 'Belgium' },
  { value: 'dk', label: 'Denmark' },
  { value: 'fi', label: 'Finland' },
  { value: 'fr', label: 'France' },
  { value: 'de', label: 'Germany' },
  { value: 'gr', label: 'Greece' },
  { value: 'ie', label: 'Ireland' },
  { value: 'it', label: 'Italy' },
  { value: 'nl', label: 'Netherlands' },
  { value: 'pl', label: 'Poland' },
  { value: 'pt', label: 'Portugal' },
  { value: 'es', label: 'Spain' },
  { value: 'se', label: 'Sweden' },
];

const meta: Meta = {
  title: 'Forms/Combobox',
  component: 'ui-combobox',
  args: { ...args, label: 'Country', value: 'de', options: countries },
  argTypes,
  render: (a) =>
    html`<div style="max-inline-size: 20rem; min-block-size: 24rem">${template(a)}</div>`,
  parameters: {
    a11y: {
      config: {
        rules: [
          // Accepted exception (RFC-0037, TDD §20): the open list scrolls by moving
          // aria-activedescendant while focus stays in the input, as the APG combobox
          // pattern specifies. Making the list focusable would add a tab stop. Only
          // this one rule is off, and only for the combobox stories.
          { id: 'scrollable-region-focusable', enabled: false },
        ],
      },
    },
  },
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, i = 0) => root.querySelectorAll<UiCombobox>('ui-combobox')[i]!;
const input = (el: UiCombobox) => el.shadowRoot!.querySelector<HTMLInputElement>('#control')!;
const replace = { initialSelectionStart: 0, initialSelectionEnd: Number.MAX_SAFE_INTEGER };

/** Playground: change the controls. */
export const Default: Story = {};

/** Empty, with a placeholder and a hint. */
export const WithHint: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem">
      <ui-combobox
        label="Country"
        hint="Where the goods are shipped"
        placeholder="Type to search"
        .options=${countries}
      ></ui-combobox>
    </div>
  `,
};

/** Sizes `sm`, `md` and `lg`. */
export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 20rem">
      <ui-combobox label="Small" size="sm" value="fr" .options=${countries}></ui-combobox>
      <ui-combobox label="Medium" value="fr" .options=${countries}></ui-combobox>
      <ui-combobox label="Large" size="lg" value="fr" .options=${countries}></ui-combobox>
    </div>
  `,
};

/** Typing filters the list and marks the match; the first match is active. */
export const Filtering: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 16rem">
      <ui-combobox label="Country" .options=${countries}></ui-combobox>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.type(input(el), 'land');
    await expect(el.open).toBe(true);
    // Finland, Ireland, Netherlands, Poland
    await expect(el.shadowRoot!.querySelectorAll('[role="option"]')).toHaveLength(4);
  },
};

/** Nothing matches: the list says so. */
export const NoResults: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 10rem">
      <ui-combobox label="Country" .options=${countries}></ui-combobox>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.type(input(el), 'Atlantis');
    await expect(el.shadowRoot!.querySelector('.status')).toHaveTextContent('No results');
  },
};

/** 10,000 options: only the rows in view are rendered. */
export const LongList: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 24rem">
      <ui-combobox
        label="Product"
        value="p5000"
        .options=${Array.from({ length: 10_000 }, (_, i) => ({
          value: `p${i}`,
          label: `Product ${String(i).padStart(5, '0')}`,
        }))}
      ></ui-combobox>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(input(el));
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() =>
      expect(el.shadowRoot!.querySelector('[data-active]')).toHaveTextContent('Product 05000'),
    );
    await expect(el.shadowRoot!.querySelectorAll('[role="option"]').length).toBeLessThan(80);
  },
};

/** `loadOptions` loads options for the typed text (here from memory, after 300 ms). */
export const Async: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 24rem">
      <ui-combobox
        label="Country"
        hint="Loaded as you type"
        .loadOptions=${async (query: string, signal: AbortSignal) => {
          await new Promise((resolve) => setTimeout(resolve, 300));
          signal.throwIfAborted();
          return countries.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));
        }}
      ></ui-combobox>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.type(input(el), 'sw');
    await waitFor(() => expect(el.shadowRoot!.querySelectorAll('[role="option"]')).toHaveLength(1));
  },
};

/** `free-text`: any text is a value; options are suggestions. */
export const FreeText: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 16rem">
      <ui-combobox
        label="Job title"
        free-text
        value="Product designer"
        .options=${['Engineer', 'Product designer', 'Product manager', 'Researcher'].map((t) => ({
          value: t,
          label: t,
        }))}
      ></ui-combobox>
    </div>
  `,
};

/** `disabled`, `readonly` and a disabled option. */
export const DisabledAndReadonly: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 20rem">
      <ui-combobox label="Disabled" disabled value="fr" .options=${countries}></ui-combobox>
      <ui-combobox label="Read-only" readonly value="fr" .options=${countries}></ui-combobox>
    </div>
  `,
};

/** Required and empty: the error shows once the user leaves the field. */
export const Invalid: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem">
      <ui-combobox label="Country" required .options=${countries}></ui-combobox>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    input(el).focus();
    input(el).blur();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(input(el)).toHaveAttribute('aria-invalid', 'true');
  },
};

/** The keys: arrows, Enter, Escape. `input`/`change` fire on user actions only. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <div style="max-inline-size: 20rem; min-block-size: 24rem">
      <ui-combobox
        label="Country"
        value="de"
        .options=${countries}
        @change=${onChange as () => void}
      ></ui-combobox>
    </div>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(input(el));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    await expect(el.value).toBe('gr');
    await expect(el.open).toBe(false);
    await userEvent.type(input(el), 'spa{Enter}', replace);
    await expect(el.value).toBe('es');
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    el.value = 'de'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** In a form: `required`, submit, pick, reset. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 20rem; min-block-size: 26rem; align-content: start"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-combobox label="Country" name="country" required .options=${countries}></ui-combobox>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Save</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await userEvent.type(input(el), 'ital{Enter}');
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    await expect((args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0].get('country')).toBe(
      'it',
    );
    await userEvent.click(canvas.getByText('Reset'));
    await expect(el.value).toBe('');
  },
};

/** Right to left: the list aligns to the field's right edge. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="max-inline-size: 20rem; min-block-size: 24rem">
      <ui-combobox label="Country" value="de" .options=${countries}></ui-combobox>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(input(el));
    await expect(el.open).toBe(true);
  },
};
