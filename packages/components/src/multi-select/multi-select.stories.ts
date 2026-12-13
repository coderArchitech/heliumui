// Storybook stories for ui-multi-select (TDD §22). Args, controls and API tables come from the
// Custom Elements Manifest. Each story is also an axe test and a visual baseline. Options are
// fixed data and the async loader resolves from memory, so the stories do not change between
// runs; play functions reach the inner input through the shadow root.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { ComboboxOption, UiMultiSelect } from './multi-select.js';

const { args, argTypes, template } = getStorybookHelpers('ui-multi-select');

const skills: ComboboxOption[] = [
  { value: 'a11y', label: 'Accessibility' },
  { value: 'angular', label: 'Angular' },
  { value: 'css', label: 'CSS' },
  { value: 'design', label: 'Design systems' },
  { value: 'go', label: 'Go' },
  { value: 'java', label: 'Java' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'python', label: 'Python' },
  { value: 'react', label: 'React' },
  { value: 'rust', label: 'Rust' },
  { value: 'swift', label: 'Swift' },
  { value: 'ts', label: 'TypeScript' },
  { value: 'vue', label: 'Vue' },
];

const meta: Meta = {
  title: 'Forms/Multi-select',
  component: 'ui-multi-select',
  args: { ...args, label: 'Skills', options: skills, defaultValues: ['css', 'ts'] },
  argTypes,
  render: (a) =>
    html`<div style="max-inline-size: 24rem; min-block-size: 26rem">${template(a)}</div>`,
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

const host = (root: HTMLElement, i = 0) =>
  root.querySelectorAll<UiMultiSelect>('ui-multi-select')[i]!;
const input = (el: UiMultiSelect) => el.shadowRoot!.querySelector<HTMLInputElement>('#control')!;
const chips = (el: UiMultiSelect) =>
  [...el.shadowRoot!.querySelectorAll('.chip-text')].map((c) => c.textContent!.trim());
const removeButton = (el: UiMultiSelect, name: string) =>
  el.shadowRoot!.querySelector<HTMLButtonElement>(`.chip button[aria-label="${name}"]`)!;
// user-event tracks the text it typed; after a pick clears the field from code, start over.
const replace = { initialSelectionStart: 0, initialSelectionEnd: Number.MAX_SAFE_INTEGER };

/** Playground: change the controls. */
export const Default: Story = {};

/** Empty, with a placeholder and a hint. */
export const WithHint: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem">
      <ui-multi-select
        label="Skills"
        hint="Pick all that apply"
        placeholder="Type to search"
        .options=${skills}
      ></ui-multi-select>
    </div>
  `,
};

/** Sizes `sm`, `md` and `lg`. */
export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
      <ui-multi-select
        label="Small"
        size="sm"
        .defaultValues=${['css', 'ts']}
        .options=${skills}
      ></ui-multi-select>
      <ui-multi-select
        label="Medium"
        .defaultValues=${['css', 'ts']}
        .options=${skills}
      ></ui-multi-select>
      <ui-multi-select
        label="Large"
        size="lg"
        .defaultValues=${['css', 'ts']}
        .options=${skills}
      ></ui-multi-select>
    </div>
  `,
};

/** Many chips wrap onto several lines; long labels are truncated. */
export const ManyValues: Story = {
  render: () => html`
    <div style="max-inline-size: 20rem">
      <ui-multi-select
        label="Skills"
        .defaultValues=${skills.map((s) => s.value).slice(0, 9)}
        .options=${skills}
      ></ui-multi-select>
      <ui-multi-select
        label="Team"
        .defaultValues=${['long']}
        .options=${[
          { value: 'long', label: 'Platform infrastructure and developer experience guild' },
        ]}
      ></ui-multi-select>
    </div>
  `,
};

/** Picking keeps the list open; each pick becomes a chip and the typed text clears. */
export const Picking: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem; min-block-size: 26rem">
      <ui-multi-select label="Skills" .options=${skills}></ui-multi-select>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.type(input(el), 'type{Enter}');
    await userEvent.type(input(el), 'rea{Enter}', replace);
    await expect(el.values).toEqual(['ts', 'react']);
    await expect(chips(el)).toEqual(['TypeScript', 'React']);
    await expect(el.open).toBe(true);
    await expect(input(el)).toHaveValue('');
  },
};

/** Backspace in the empty field removes the last chip; each chip has a remove button. */
export const RemovingChips: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <div style="max-inline-size: 24rem">
      <ui-multi-select
        label="Skills"
        .defaultValues=${['css', 'react', 'ts']}
        .options=${skills}
        @change=${onChange as () => void}
      ></ui-multi-select>
    </div>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    input(el).focus();
    await userEvent.keyboard('{Backspace}');
    await expect(el.values).toEqual(['css', 'react']);
    await userEvent.click(removeButton(el, 'Remove CSS'));
    await expect(el.values).toEqual(['react']);
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** `loadOptions` loads options for the typed text (here from memory, after 300 ms). */
export const Async: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem; min-block-size: 26rem">
      <ui-multi-select
        label="Skills"
        hint="Loaded as you type"
        .loadOptions=${async (query: string, signal: AbortSignal) => {
          await new Promise((resolve) => setTimeout(resolve, 300));
          signal.throwIfAborted();
          return skills.filter((s) => s.label.toLowerCase().includes(query.toLowerCase()));
        }}
      ></ui-multi-select>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.type(input(el), 'sw');
    await waitFor(() => expect(el.shadowRoot!.querySelectorAll('[role="option"]')).toHaveLength(1));
  },
};

/** `disabled` and `readonly`: the chips stay, without remove buttons. */
export const DisabledAndReadonly: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 24rem">
      <ui-multi-select
        label="Disabled"
        disabled
        .defaultValues=${['css', 'ts']}
        .options=${skills}
      ></ui-multi-select>
      <ui-multi-select
        label="Read-only"
        readonly
        .defaultValues=${['css', 'ts']}
        .options=${skills}
      ></ui-multi-select>
    </div>
  `,
};

/** Required and empty: the error shows once the user leaves the field. */
export const Invalid: Story = {
  render: () => html`
    <div style="max-inline-size: 24rem">
      <ui-multi-select label="Skills" required .options=${skills}></ui-multi-select>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    input(el).focus();
    input(el).blur();
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(input(el)).toHaveAttribute('aria-invalid', 'true');
    await expect(el.shadowRoot!.querySelector('[part="error"]')).toHaveTextContent(
      'Select at least one option.',
    );
  },
};

/** The keys: arrows, Enter toggles, Escape, Backspace. Events fire on user actions only. */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <div style="max-inline-size: 24rem; min-block-size: 26rem">
      <ui-multi-select
        label="Skills"
        .defaultValues=${['css']}
        .options=${skills}
        @change=${onChange as () => void}
      ></ui-multi-select>
    </div>
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    input(el).focus();
    await userEvent.keyboard('{ArrowDown}'); // opens on CSS, the selected option
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(el.values).toEqual(['css', 'design']);
    await expect(el.open).toBe(true);
    await userEvent.keyboard('{ArrowUp}{Enter}'); // CSS again: deselects it
    await expect(el.values).toEqual(['design']);
    await userEvent.keyboard('{Escape}{Backspace}');
    await expect(el.values).toEqual([]);
    await expect(args.onChange).toHaveBeenCalledTimes(3);
    el.values = ['go']; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(3);
  },
};

/** In a form: `required`, submit, pick, reset. One FormData entry per value. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 24rem; min-block-size: 28rem; align-content: start"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-multi-select label="Skills" name="skills" required .options=${skills}></ui-multi-select>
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
    await userEvent.type(input(el), 'go{Enter}');
    await userEvent.type(input(el), 'rust{Enter}', replace);
    await userEvent.click(canvas.getByText('Save'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    await expect(
      (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0].getAll('skills'),
    ).toEqual(['go', 'rust']);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(el.values).toEqual([]);
  },
};

/** Right to left: chips start at the right; the list aligns to the field's right edge. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <div style="max-inline-size: 24rem; min-block-size: 26rem">
      <ui-multi-select
        label="Skills"
        .defaultValues=${['css', 'ts']}
        .options=${skills}
      ></ui-multi-select>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(input(el));
    await expect(el.open).toBe(true);
  },
};
