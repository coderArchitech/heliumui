// Storybook stories for ui-select, ui-option and ui-option-group (TDD §22). Args, controls and
// API tables come from the Custom Elements Manifest. Each story is also an axe test and a
// visual baseline.
//
// The button is in the select's shadow root, which Testing Library queries do not enter, so
// play functions reach it through the `control` part and pick options by their light-DOM text.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { getStorybookHelpers } from '@wc-toolkit/storybook-helpers';
import { html } from 'lit';
import { expect, fn, userEvent } from 'storybook/test';

import '../button/define.js';
import './define.js';
import type { UiSelect } from './select.js';

const { args, argTypes, template } = getStorybookHelpers('ui-select');

const fruits = html`
  <ui-option value="apple">Apple</ui-option>
  <ui-option value="banana">Banana</ui-option>
  <ui-option value="blueberry">Blueberry</ui-option>
  <ui-option value="cherry">Cherry</ui-option>
  <ui-option value="date">Date</ui-option>
`;

const meta: Meta = {
  title: 'Forms/Select',
  component: 'ui-select',
  args: { ...args, label: 'Fruit', name: 'fruit', placeholder: 'Choose a fruit' },
  argTypes,
  render: (a) => template(a, fruits),
};
export default meta;

type Story = StoryObj;

const host = (root: HTMLElement, index = 0) => root.querySelectorAll<UiSelect>('ui-select')[index]!;
const button = (el: UiSelect) =>
  el.shadowRoot!.querySelector<HTMLButtonElement>('[part="control"]')!;
const panel = (el: UiSelect) => el.shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;
const option = (el: UiSelect, value: string) =>
  el.options.find((candidate) => candidate.value === value)!;

/** Playground: change the controls. */
export const Default: Story = {};

/** `size="sm"`, `md` and `lg`, with a value. */
export const Sizes: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 20rem">
      <ui-select label="Small" size="sm" value="apple">${fruits}</ui-select>
      <ui-select label="Medium" value="banana">${fruits}</ui-select>
      <ui-select label="Large" size="lg" value="cherry">${fruits}</ui-select>
    </div>
  `,
};

/** Help text in `hint`, a rich label in the `label` slot, and a placeholder. */
export const WithHint: Story = {
  render: () => html`
    <ui-select hint="Used to calculate shipping." placeholder="Choose a country">
      <span slot="label">Country <small>(shipping)</small></span>
      <ui-option value="de">Germany</ui-option>
      <ui-option value="fr">France</ui-option>
      <ui-option value="jp">Japan</ui-option>
    </ui-select>
  `,
};

/** Options grouped under headings with `ui-option-group`; the list opens in `play`. */
export const OptionGroups: Story = {
  render: () => html`
    <ui-select label="Time zone" value="europe-berlin" style="max-inline-size: 20rem">
      <ui-option-group label="Europe">
        <ui-option value="europe-london">London</ui-option>
        <ui-option value="europe-berlin">Berlin</ui-option>
        <ui-option value="europe-athens">Athens</ui-option>
      </ui-option-group>
      <ui-option-group label="Asia">
        <ui-option value="asia-dubai">Dubai</ui-option>
        <ui-option value="asia-tokyo">Tokyo</ui-option>
      </ui-option-group>
      <ui-option-group label="Americas">
        <ui-option value="america-new-york">New York</ui-option>
        <ui-option value="america-sao-paulo">São Paulo</ui-option>
      </ui-option-group>
    </ui-select>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(button(el));
    await expect(option(el, 'europe-berlin')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect(option(el, 'asia-dubai')).toHaveFocus();
  },
};

/** Disabled options (skipped by the arrow keys and typeahead), and a disabled select. */
export const Disabled: Story = {
  render: () => html`
    <div style="display: grid; gap: var(--ui-space-gap-lg); max-inline-size: 20rem">
      <ui-select label="Disabled select" value="banana" disabled>${fruits}</ui-select>
      <ui-select label="Some fruit out of season" placeholder="Choose a fruit">
        <ui-option value="apple">Apple</ui-option>
        <ui-option value="banana" disabled>Banana (out of season)</ui-option>
        <ui-option value="cherry" disabled>Cherry (out of season)</ui-option>
        <ui-option value="date">Date</ui-option>
      </ui-select>
    </div>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement, 1);
    await userEvent.click(button(el));
    await expect(option(el, 'apple')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(option(el, 'date')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(el.value).toBe('date');
    await expect(el.shadowRoot!.activeElement).toBe(button(el));
  },
};

/** Read-only: shows the value; the list does not open. */
export const Readonly: Story = {
  args: { readonly: true, value: 'cherry' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(button(el));
    await expect(el.open).toBe(false);
    await expect(button(el)).toHaveAttribute('aria-readonly', 'true');
  },
};

/** `required`: the error shows after the user leaves the select with no value. */
export const Invalid: Story = {
  render: () =>
    html`<ui-select label="Fruit" placeholder="Choose a fruit" required>${fruits}</ui-select>`,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    button(el).focus();
    button(el).blur();
    await el.updateComplete;
    await expect(el.matches(':state(user-invalid)')).toBe(true);
    await expect(button(el)).toHaveAttribute('aria-invalid', 'true');
  },
};

/** The open list, placed below the button in the top layer. */
export const Open: Story = {
  args: { value: 'blueberry' },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(button(el));
    await expect(panel(el).matches(':popover-open')).toBe(true);
    await expect(button(el)).toHaveAttribute('aria-expanded', 'true');
    await expect(option(el, 'blueberry')).toHaveFocus();
  },
};

/** A long list scrolls inside the panel (`--ui-select-panel-max-height`); typing jumps. */
export const LongList: Story = {
  render: () => {
    const countries = new Intl.DisplayNames(['en'], { type: 'region' });
    const codes =
      'AR AT AU BE BR CA CH CL CN CO CZ DE DK EG ES FI FR GB GR HU ID IE IL IN IT JP KE KR MX MY NG NL NO NZ PE PH PL PT RO SA SE SG TH TR UA US VN ZA'.split(
        ' ',
      );
    const sorted = codes
      .map((code) => [code, countries.of(code)!] as const)
      .sort((a, b) => a[1].localeCompare(b[1], 'en'));
    return html`
      <ui-select label="Country" placeholder="Choose a country" style="max-inline-size: 20rem">
        ${sorted.map(([code, name]) => html`<ui-option value=${code}>${name}</ui-option>`)}
      </ui-select>
    `;
  },
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(button(el));
    await userEvent.keyboard('swi');
    await expect(option(el, 'CH')).toHaveFocus();
    await expect(panel(el).scrollTop).toBeGreaterThan(0);
    await userEvent.keyboard('{Enter}');
    await expect(el.value).toBe('CH');
  },
};

/** Inside a form: submit validates; picking a value submits it; reset restores `value`. */
export const InForm: Story = {
  args: { onSubmit: fn() },
  render: ({ onSubmit }) => html`
    <form
      style="display: grid; gap: var(--ui-space-gap-md); max-inline-size: 20rem"
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        (onSubmit as (data: FormData) => void)(new FormData(e.target as HTMLFormElement));
      }}
    >
      <ui-select label="Fruit" name="fruit" placeholder="Choose a fruit" required
        >${fruits}</ui-select
      >
      <ui-select label="Quantity" name="quantity" value="1">
        <ui-option value="1">1 kg</ui-option>
        <ui-option value="2">2 kg</ui-option>
        <ui-option value="5">5 kg</ui-option>
      </ui-select>
      <div style="display: flex; gap: var(--ui-space-gap-md)">
        <ui-button type="submit" variant="primary">Order</ui-button>
        <ui-button type="reset">Reset</ui-button>
      </div>
    </form>
  `,
  play: async ({ args, canvas, canvasElement }) => {
    const fruit = host(canvasElement);
    const quantity = host(canvasElement, 1);
    await userEvent.click(canvas.getByText('Order'));
    await expect(args.onSubmit).not.toHaveBeenCalled();
    await expect(fruit.matches(':state(user-invalid)')).toBe(true);
    await userEvent.click(button(fruit));
    await userEvent.click(option(fruit, 'cherry'));
    await userEvent.click(button(quantity));
    await userEvent.click(option(quantity, '5'));
    await userEvent.click(canvas.getByText('Order'));
    await expect(args.onSubmit).toHaveBeenCalledOnce();
    const data = (args.onSubmit as ReturnType<typeof fn>).mock.calls[0]![0] as FormData;
    await expect([...data.entries()]).toEqual([
      ['fruit', 'cherry'],
      ['quantity', '5'],
    ]);
    await userEvent.click(canvas.getByText('Reset'));
    await expect(fruit.value).toBe('');
    await expect(quantity.value).toBe('1');
  },
};

/** Typing on the closed select picks a value; arrows open the list; Enter picks and closes (Escape closes too, through native light dismiss, which synthetic test keys do not trigger). */
export const KeyboardInteraction: Story = {
  args: { onChange: fn() },
  render: ({ onChange }) => html`
    <ui-select label="Fruit" placeholder="Choose a fruit" @change=${onChange as () => void}
      >${fruits}</ui-select
    >
  `,
  play: async ({ args, canvasElement }) => {
    const el = host(canvasElement);
    button(el).focus();
    await userEvent.keyboard('c');
    await expect(el.value).toBe('cherry');
    await expect(el.open).toBe(false);
    await userEvent.keyboard('{ArrowDown}');
    await expect(option(el, 'cherry')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await expect(el.value).toBe('date');
    await expect(el.shadowRoot!.activeElement).toBe(button(el));
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    el.value = 'apple'; // from code: no event
    await el.updateComplete;
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** Right to left: the chevron sits at the inline end and the list aligns to the inline start. */
export const RTL: Story = {
  globals: { dir: 'rtl' },
  render: () => html`
    <ui-select label="الفاكهة" value="apple" style="max-inline-size: 20rem">
      <ui-option value="apple">تفاح</ui-option>
      <ui-option value="banana">موز</ui-option>
      <ui-option value="cherry">كرز</ui-option>
    </ui-select>
  `,
  play: async ({ canvasElement }) => {
    const el = host(canvasElement);
    await userEvent.click(button(el));
    await expect(option(el, 'apple')).toHaveFocus();
    const control = button(el).getBoundingClientRect();
    await expect(Math.round(panel(el).getBoundingClientRect().right)).toBe(
      Math.round(control.right),
    );
  },
};
