// Browser tests for ui-multi-select (TDD §10, §12, §20, §21): the editable combobox of
// ComboboxBase with a multi-selectable list, chips in the field, Backspace removing the last
// chip, events on user actions only, FormData with one entry per value, and RTL placement.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiMultiSelect, multiSelectKeyboard, type ComboboxOption } from './multi-select.js';

const toppings: ComboboxOption[] = [
  { value: 'basil', label: 'Basil' },
  { value: 'cheese', label: 'Cheese' },
  { value: 'ham', label: 'Ham' },
  { value: 'mushrooms', label: 'Mushrooms', disabled: true },
  { value: 'olives', label: 'Olives' },
  { value: 'onion', label: 'Onion' },
];

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const input = (el: UiMultiSelect) => part(el, 'control') as HTMLInputElement;
const isOpen = (el: UiMultiSelect) => part(el, 'panel').matches(':popover-open');
const rows = (el: UiMultiSelect) => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]'),
];
const chips = (el: UiMultiSelect) =>
  [...el.shadowRoot!.querySelectorAll('.chip-text')].map((c) => c.textContent!.trim());
const activeRow = (el: UiMultiSelect) => {
  const id = input(el).getAttribute('aria-activedescendant');
  return id ? el.shadowRoot!.getElementById(id) : null;
};
const activeLabel = (el: UiMultiSelect) => activeRow(el)?.textContent!.trim();
const box = () => page.getByRole('combobox', { name: 'Toppings' });

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const frame = () => new Promise(requestAnimationFrame);

async function multiSelect(values: string[] = []) {
  return fixture<UiMultiSelect>(html`
    <ui-multi-select
      label="Toppings"
      name="toppings"
      .defaultValues=${values}
      .options=${toppings}
    ></ui-multi-select>
  `);
}

/** Records the events the element fires, in order. */
function record(el: HTMLElement, types = ['input', 'change', 'ui-open', 'ui-close']) {
  const log: string[] = [];
  for (const type of types) {
    el.addEventListener(type, (e) => {
      const source = (e as CustomEvent<{ source?: string }>).detail?.source;
      log.push(source ? `${type}:${source}` : type);
    });
  }
  return log;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-multi-select')!;
  await el.updateComplete;
  return { form, el };
}

afterEach(() => vi.restoreAllMocks());

describe('ui-multi-select', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults', async () => {
      const el = await fixture<UiMultiSelect>(
        html`<ui-multi-select label="Toppings"></ui-multi-select>`,
      );
      expect(customElements.get('ui-multi-select')).toBe(UiMultiSelect);
      expect(el.values).toEqual([]);
      expect(el.defaultValues).toEqual([]);
      expect(el.open).toBe(false);
      expect(el.size).toBe('md');
      expect(el.options).toEqual([]);
      for (const name of ['label', 'field', 'control', 'panel', 'hint', 'error']) {
        expect(part(el, name), name).not.toBeNull();
      }
      expect(chips(el)).toEqual([]);
    });

    test('is a list-autocomplete combobox named by its label, its list multi-selectable', async () => {
      const el = await multiSelect();
      const control = box();
      await expect.element(control).toHaveAttribute('aria-expanded', 'false');
      await expect.element(control).toHaveAttribute('aria-autocomplete', 'list');
      el.show();
      await el.updateComplete;
      await expect
        .element(page.getByRole('listbox', { name: 'Toppings' }))
        .toHaveAttribute('aria-multiselectable', 'true');
    });

    test('defaultValues show as chips and as selected options', async () => {
      const el = await multiSelect(['ham', 'basil']);
      expect(el.values).toEqual(['ham', 'basil']);
      expect(chips(el)).toEqual(['Ham', 'Basil']); // in the order picked
      el.show();
      await el.updateComplete;
      await expect
        .element(page.getByRole('option', { name: 'Ham' }))
        .toHaveAttribute('aria-selected', 'true');
      await expect
        .element(page.getByRole('option', { name: 'Cheese' }))
        .toHaveAttribute('aria-selected', 'false');
      expect(rows(el)[2]!.querySelector('svg')).not.toBeNull(); // check mark
    });

    test('the field is described by the number selected, then the hint', async () => {
      const el = await fixture<UiMultiSelect>(html`
        <ui-multi-select
          label="Toppings"
          hint="Up to three"
          .defaultValues=${['ham', 'basil']}
          .options=${toppings}
        ></ui-multi-select>
      `);
      await expect.element(box()).toHaveAccessibleDescription('2 items selected Up to three');
      el.values = [];
      await el.updateComplete;
      await expect.element(box()).toHaveAccessibleDescription('Up to three');
    });

    test('each chip has a remove button named after its option, outside the tab order', async () => {
      await multiSelect(['cheese']);
      const remove = page.getByRole('button', { name: 'Remove Cheese' });
      await expect.element(remove).toHaveAttribute('tabindex', '-1');
    });

    test('a value with no known option shows the value itself', async () => {
      const el = await multiSelect(['anchovies']);
      expect(chips(el)).toEqual(['anchovies']);
    });

    test('the placeholder still shows with chips', async () => {
      const el = await fixture<UiMultiSelect>(html`
        <ui-multi-select
          label="Toppings"
          placeholder="Add a topping"
          .defaultValues=${['ham']}
          .options=${toppings}
        ></ui-multi-select>
      `);
      expect(input(el).placeholder).toBe('Add a topping');
      expect(input(el).value).toBe('');
    });

    test('readonly and disabled hide the remove buttons', async () => {
      const el = await multiSelect(['ham']);
      el.readonly = true;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector('.chip button')).toBeNull();
      expect(chips(el)).toEqual(['Ham']);
      expect(el.shadowRoot!.querySelector('.chip')!.hasAttribute('aria-disabled')).toBe(false);
      el.readonly = false;
      el.disabled = true;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector('.chip button')).toBeNull();
      // Inactive, like the disabled native input (no contrast requirement, WCAG 1.4.3).
      expect(el.shadowRoot!.querySelector('.chip')!.getAttribute('aria-disabled')).toBe('true');
    });

    test('warns in development without a label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-multi-select></ui-multi-select>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a label'));
    });
  });

  describe('picking and removing', () => {
    test('Enter adds the active option, keeps the list open and clears the typed text', async () => {
      const el = await multiSelect();
      const log = record(el);
      await userEvent.type(input(el), 'ch{Enter}');
      await el.updateComplete;
      expect(el.values).toEqual(['cheese']);
      expect(chips(el)).toEqual(['Cheese']);
      expect(input(el).value).toBe('');
      expect(isOpen(el)).toBe(true);
      expect(rows(el)).toHaveLength(toppings.length); // the full list again
      expect(activeLabel(el)).toBe('Cheese'); // still on the picked option
      expect(active()).toBe(input(el));
      expect(log).toEqual(['ui-open', 'input', 'change']);
    });

    test('Enter on a selected option removes it', async () => {
      const el = await multiSelect(['ham']);
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}'); // opens on the first selected option
      await el.updateComplete;
      expect(activeLabel(el)).toBe('Ham');
      const log = record(el, ['input', 'change']);
      await userEvent.keyboard('{Enter}');
      expect(el.values).toEqual([]);
      expect(isOpen(el)).toBe(true);
      expect(log).toEqual(['input', 'change']);
    });

    test('several picks keep their order', async () => {
      const el = await multiSelect();
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}{ArrowUp}{ArrowUp}{Enter}');
      expect(el.values).toEqual(['ham', 'basil']);
      expect(chips(el)).toEqual(['Ham', 'Basil']);
    });

    test('clicking an option toggles it and keeps focus in the field', async () => {
      const el = await multiSelect();
      await userEvent.click(input(el));
      const log = record(el);
      await userEvent.click(page.getByRole('option', { name: 'Olives' }));
      await el.updateComplete;
      expect(el.values).toEqual(['olives']);
      expect(isOpen(el)).toBe(true);
      expect(active()).toBe(input(el));
      await userEvent.click(page.getByRole('option', { name: 'Olives' }));
      expect(el.values).toEqual([]);
      expect(log).toEqual(['input', 'change', 'input', 'change']);
    });

    test('a disabled option cannot be picked', async () => {
      const el = await multiSelect();
      el.show();
      await el.updateComplete;
      // aria-disabled: Playwright would wait for it to be enabled.
      await userEvent.click(rows(el)[3]!, { force: true });
      expect(el.values).toEqual([]);
    });

    test('a chip remove button removes the value and focuses the field', async () => {
      const el = await multiSelect(['ham', 'basil']);
      const log = record(el);
      await userEvent.click(page.getByRole('button', { name: 'Remove Ham' }));
      await el.updateComplete;
      expect(el.values).toEqual(['basil']);
      expect(chips(el)).toEqual(['Basil']);
      expect(active()).toBe(input(el));
      expect(isOpen(el)).toBe(false); // the chip handles its own click
      expect(log).toEqual(['input', 'change']);
    });

    test('removing a chip announces how many are left', async () => {
      const el = await multiSelect(['ham', 'basil']);
      await userEvent.click(page.getByRole('button', { name: 'Remove Basil' }));
      await el.updateComplete;
      const region = document.querySelector('[data-ui-announcer="polite"]')!;
      await expect.poll(() => region.textContent).toBe('1 item selected');
    });

    test('Backspace in an empty field removes the last chip', async () => {
      const el = await multiSelect(['ham', 'basil']);
      input(el).focus();
      const log = record(el, ['input', 'change']);
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;
      expect(el.values).toEqual(['ham']);
      await userEvent.keyboard('{Backspace}{Backspace}');
      expect(el.values).toEqual([]);
      expect(log).toEqual(['input', 'change', 'input', 'change']);
    });

    test('Backspace with typed text only erases text', async () => {
      const el = await multiSelect(['ham']);
      await userEvent.type(input(el), 'ol{Backspace}');
      await el.updateComplete;
      expect(input(el).value).toBe('o');
      expect(el.values).toEqual(['ham']);
    });

    test('a held Backspace (auto-repeat) does not remove chips', async () => {
      const el = await multiSelect(['ham', 'basil']);
      input(el).focus();
      const repeat = new KeyboardEvent('keydown', {
        key: 'Backspace',
        repeat: true,
        bubbles: true,
        composed: true,
        cancelable: true,
      });
      input(el).dispatchEvent(repeat);
      await el.updateComplete;
      expect(el.values).toEqual(['ham', 'basil']);
      expect(repeat.defaultPrevented).toBe(false);
    });

    test('readonly: no picks, no Backspace removal', async () => {
      const el = await multiSelect(['ham']);
      el.readonly = true;
      await el.updateComplete;
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}{Backspace}');
      await userEvent.click(input(el));
      expect(isOpen(el)).toBe(false);
      expect(el.values).toEqual(['ham']);
    });

    test('clicking the field toggles the list; clicking a chip does not', async () => {
      const el = await multiSelect(['ham']);
      await userEvent.click(part(el, 'field').querySelector('.toggle')!);
      expect(isOpen(el)).toBe(true);
      await userEvent.click(part(el, 'field').querySelector('.toggle')!);
      expect(isOpen(el)).toBe(false);
      await userEvent.click(el.shadowRoot!.querySelector<HTMLElement>('.chip-text')!);
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(input(el)); // not the chip's remove button
    });
  });

  describe('keyboard', () => {
    test('ArrowDown opens on the first selected option, ArrowUp on the last option', async () => {
      const el = await multiSelect(['olives', 'cheese']);
      input(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      expect(activeLabel(el)).toBe('Cheese'); // first in list order
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await el.updateComplete;
      expect(activeLabel(el)).toBe('Olives'); // Mushrooms is disabled
      await userEvent.keyboard('{Escape}{ArrowUp}');
      await el.updateComplete;
      expect(activeLabel(el)).toBe('Onion');
    });

    test('ArrowLeft and ArrowRight move the caret, not between chips', async () => {
      const el = await multiSelect(['ham']);
      await userEvent.type(input(el), 'on');
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
      expect(active()).toBe(input(el));
      expect(input(el).selectionStart).toBe(0);
    });

    test('Escape closes the list, then clears typed text and keeps the selection', async () => {
      const el = await multiSelect(['ham']);
      await userEvent.type(input(el), 'ol');
      const outer = vi.fn();
      document.addEventListener('keydown', outer);
      const log = record(el);
      await userEvent.keyboard('{Escape}');
      expect(isOpen(el)).toBe(false);
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(input(el).value).toBe('');
      expect(el.values).toEqual(['ham']);
      expect(log).toEqual(['ui-close:escape']);
      expect(outer).not.toHaveBeenCalled();
      await userEvent.keyboard('{Escape}'); // nothing to clear: Escape goes on
      expect(outer).toHaveBeenCalledOnce();
      document.removeEventListener('keydown', outer);
    });

    test('every key in multiSelectKeyboard works', async () => {
      const el = await multiSelect(['cheese']);
      await testKeyboardMap(el, multiSelectKeyboard, {
        events: ['ui-open', 'ui-close'],
        setup: async ({ key }) => {
          el.values = ['cheese'];
          el.hide();
          await el.updateComplete;
          input(el).value = '';
          input(el).focus();
          if (['Enter', 'Alt+ArrowUp', 'Escape'].includes(key)) {
            await userEvent.keyboard('{ArrowDown}');
          }
        },
        expect: {
          ArrowDown: async () => {
            await el.updateComplete;
            expect(activeLabel(el)).toBe('Cheese'); // the selected option
          },
          ArrowUp: async () => {
            await el.updateComplete;
            expect(activeLabel(el)).toBe('Onion'); // the last option
          },
          'Alt+ArrowDown': async () => {
            await el.updateComplete;
            expect(isOpen(el)).toBe(true);
            expect(activeRow(el)).toBeNull();
          },
          'Alt+ArrowUp': () => expect(isOpen(el)).toBe(false),
          Enter: async () => {
            await el.updateComplete;
            expect(el.values).toEqual([]); // Cheese was active and selected: deselected
            expect(isOpen(el)).toBe(true);
          },
          Escape: () => {
            expect(isOpen(el)).toBe(false);
            expect(el.values).toEqual(['cheese']);
          },
          Backspace: async () => {
            await el.updateComplete;
            expect(el.values).toEqual([]);
          },
          a: async () => {
            await el.updateComplete;
            expect(isOpen(el)).toBe(true);
            expect(activeLabel(el)).toBe('Basil'); // the first match for "a"
            expect(el.values).toEqual(['cheese']);
          },
        },
      });
    });
  });

  describe('values from code', () => {
    test('setting values fires nothing and updates chips and options', async () => {
      const el = await multiSelect();
      const log = record(el);
      el.values = ['olives', 'ham'];
      await el.updateComplete;
      expect(chips(el)).toEqual(['Olives', 'Ham']);
      el.values = [];
      await el.updateComplete;
      expect(chips(el)).toEqual([]);
      expect(log).toEqual([]);
    });

    test('values are copied and de-duplicated; null clears', async () => {
      const el = await multiSelect();
      const given = ['ham', 'ham', 'basil'];
      el.values = given;
      expect(el.values).toEqual(['ham', 'basil']);
      given.push('olives');
      expect(el.values).toEqual(['ham', 'basil']);
      el.values = null;
      expect(el.values).toEqual([]);
    });

    test('defaultValues set after a user pick does not replace the selection', async () => {
      const el = await multiSelect();
      await userEvent.type(input(el), 'ham{Enter}');
      el.defaultValues = ['basil'];
      await el.updateComplete;
      expect(el.values).toEqual(['ham']);
    });

    test('options set after the values label the chips', async () => {
      const el = await fixture<UiMultiSelect>(html`
        <ui-multi-select label="Toppings" .defaultValues=${['ham']}></ui-multi-select>
      `);
      expect(chips(el)).toEqual(['ham']);
      el.options = toppings;
      await el.updateComplete;
      expect(chips(el)).toEqual(['Ham']);
    });
  });

  describe('forms and validation', () => {
    test('submits one FormData entry per value under its name', async () => {
      const { form, el } = await inForm(html`
        <ui-multi-select
          label="Toppings"
          name="toppings"
          .defaultValues=${['cheese']}
          .options=${toppings}
        ></ui-multi-select>
      `);
      expect(new FormData(form).getAll('toppings')).toEqual(['cheese']);
      await userEvent.type(input(el), 'oli{Enter}');
      expect(new FormData(form).getAll('toppings')).toEqual(['cheese', 'olives']);
    });

    test('submits nothing without a name, or with nothing selected', async () => {
      const { form, el } = await inForm(html`
        <ui-multi-select label="Toppings" .defaultValues=${['ham']}></ui-multi-select>
      `);
      expect([...new FormData(form).keys()]).toEqual([]);
      el.name = 'toppings';
      el.values = [];
      await el.updateComplete;
      expect([...new FormData(form).keys()]).toEqual([]);
    });

    test('a name set after the first render is used (as frameworks set it)', async () => {
      const { form, el } = await inForm(html`
        <ui-multi-select
          label="Toppings"
          .defaultValues=${['ham', 'basil']}
          .options=${toppings}
        ></ui-multi-select>
      `);
      el.name = 'toppings';
      await el.updateComplete;
      expect(new FormData(form).getAll('toppings')).toEqual(['ham', 'basil']);
    });

    test('form.reset() restores defaultValues without events', async () => {
      const { form, el } = await inForm(html`
        <ui-multi-select
          label="Toppings"
          name="toppings"
          .defaultValues=${['cheese']}
          .options=${toppings}
        ></ui-multi-select>
      `);
      await userEvent.type(input(el), 'oni{Enter}');
      input(el).focus();
      await userEvent.keyboard('{Escape}{Backspace}{Backspace}');
      await userEvent.type(input(el), 'zz');
      expect(el.values).toEqual([]);
      const log = record(el, ['input', 'change']);
      form.reset();
      await el.updateComplete;
      expect(el.values).toEqual(['cheese']);
      expect(chips(el)).toEqual(['Cheese']);
      expect(input(el).value).toBe('');
      expect(new FormData(form).getAll('toppings')).toEqual(['cheese']);
      expect(log).toEqual([]);
    });

    test('required: invalid with nothing selected, translated message after the user leaves', async () => {
      const { form, el } = await inForm(html`
        <ui-multi-select
          label="Toppings"
          name="toppings"
          required
          .options=${toppings}
        ></ui-multi-select>
      `);
      expect(el.validity.valueMissing).toBe(true);
      expect(el.validationMessage).toBe('Select at least one option.');
      expect(el.matches(':state(user-invalid)')).toBe(false);
      expect(part(el, 'error').textContent).toBe('');
      expect(input(el).getAttribute('aria-required')).toBe('true');
      input(el).focus();
      input(el).blur();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(input(el).getAttribute('aria-invalid')).toBe('true');
      expect(part(el, 'error').textContent).toBe('Select at least one option.');
      expect(form.checkValidity()).toBe(false);
      await userEvent.type(input(el), 'bas{Enter}');
      expect(form.checkValidity()).toBe(true);
      expect(part(el, 'error').textContent).toBe('');
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;
      expect(el.validity.valueMissing).toBe(true);
    });

    test('a submit attempt shows the error', async () => {
      const { form, el } = await inForm(html`
        <ui-multi-select label="Toppings" name="t" required></ui-multi-select>
      `);
      form.requestSubmit();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error').textContent).toBe('Select at least one option.');
    });

    test('setCustomValidity() surfaces a custom message over valueMissing', async () => {
      const { el } = await inForm(html`
        <ui-multi-select label="Toppings" name="t" required></ui-multi-select>
      `);
      el.setCustomValidity('Pick toppings we have.');
      el.reportValidity();
      await el.updateComplete;
      expect(el.validationMessage).toBe('Pick toppings we have.');
      expect(part(el, 'error').textContent).toBe('Pick toppings we have.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled>
            <ui-multi-select
              label="Toppings"
              name="toppings"
              .defaultValues=${['ham']}
              .options=${toppings}
            ></ui-multi-select>
          </fieldset>
        </form>
      `);
      const el = form.querySelector('ui-multi-select')!;
      await el.updateComplete;
      expect(input(el).disabled).toBe(true);
      expect(new FormData(form).has('toppings')).toBe(false);
    });

    test('restore state is the JSON array of values, and restoring it fires nothing', async () => {
      const el = await multiSelect();
      const setFormValue = vi.spyOn(
        (el as unknown as { internals: ElementInternals }).internals,
        'setFormValue',
      );
      el.values = ['olives', 'ham'];
      await el.updateComplete;
      expect(setFormValue).toHaveBeenLastCalledWith(expect.any(FormData), '["olives","ham"]');
      const log = record(el);
      el.formStateRestoreCallback('["basil","onion"]');
      await el.updateComplete;
      expect(el.values).toEqual(['basil', 'onion']);
      expect(chips(el)).toEqual(['Basil', 'Onion']);
      el.formStateRestoreCallback('not json');
      expect(el.values).toEqual(['basil', 'onion']);
      expect(log).toEqual([]);
    });
  });

  describe('focus', () => {
    test('focus() focuses the text input, not the first chip button', async () => {
      const el = await multiSelect(['ham', 'basil']);
      el.focus();
      expect(active()).toBe(input(el));
    });

    test('the field is one tab stop: chips are skipped', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <button type="button">Before</button>
          <ui-multi-select
            label="Toppings"
            .defaultValues=${['ham', 'basil']}
            .options=${toppings}
          ></ui-multi-select>
          <button type="button">After</button>
        </form>
      `);
      const el = form.querySelector('ui-multi-select')!;
      await el.updateComplete;
      form.querySelector('button')!.focus();
      await userEvent.tab();
      expect(active()).toBe(input(el));
      await userEvent.tab();
      expect(active()).toBe(form.querySelectorAll('button')[1]);
    });

    test('re-renders while open (a pick, new options, values from code) keep focus in the input', async () => {
      const el = await multiSelect(['ham']);
      await userEvent.type(input(el), 'o{Enter}');
      await el.updateComplete;
      await frame();
      expect(active()).toBe(input(el));
      el.options = [...toppings, { value: 'peppers', label: 'Peppers' }];
      el.values = ['basil'];
      await el.updateComplete;
      await frame();
      expect(active()).toBe(input(el));
      expect(isOpen(el)).toBe(true);
    });

    test('changing values from code never takes focus from a control outside', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-multi-select
            label="Toppings"
            .defaultValues=${['ham', 'basil']}
            .options=${toppings}
          ></ui-multi-select>
          <input aria-label="Notes" />
        </form>
      `);
      const el = form.querySelector('ui-multi-select')!;
      const notes = form.querySelector('input')!;
      await el.updateComplete;
      notes.focus();
      el.values = ['ham'];
      await el.updateComplete;
      await frame();
      expect(document.activeElement).toBe(notes);
      form.reset();
      await el.updateComplete;
      await frame();
      expect(document.activeElement).toBe(notes);
    });

    test('tabbing out closes the list, clears typed text and marks the field touched', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-multi-select label="Toppings" required .options=${toppings}></ui-multi-select>
          <button type="button">Next</button>
        </form>
      `);
      const el = form.querySelector('ui-multi-select')!;
      await el.updateComplete;
      const log = record(el, ['ui-close', 'input', 'change']);
      await userEvent.type(input(el), 'g');
      await userEvent.tab();
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      expect(input(el).value).toBe('');
      expect(log).toEqual(['ui-close:blur']);
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });
  });

  describe('RTL and lifecycle', () => {
    test('in RTL the chips start at the right and the list opens below, aligned to the right edge', async () => {
      const el = await fixture<UiMultiSelect>(html`
        <ui-multi-select
          dir="rtl"
          label="Toppings"
          .defaultValues=${['ham']}
          .options=${toppings}
          style="inline-size: 20rem; margin-inline-start: 10rem"
        ></ui-multi-select>
      `);
      el.show();
      await el.updateComplete;
      const f = part(el, 'field').getBoundingClientRect();
      const chip = el.shadowRoot!.querySelector('.chip')!.getBoundingClientRect();
      const control = input(el).getBoundingClientRect();
      expect(f.right - chip.right).toBeLessThan(12);
      expect(control.right).toBeLessThanOrEqual(chip.left + 1); // the input follows the chip
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.right - f.right), JSON.stringify({ f, p })).toBeLessThan(3);
      expect(p.top).toBeGreaterThanOrEqual(f.bottom - 1);
      expect(p.top - f.bottom).toBeLessThan(12);
    });

    test('in LTR the list opens below the field, aligned to its left edge', async () => {
      const el = await fixture<UiMultiSelect>(html`
        <ui-multi-select
          label="Toppings"
          .options=${toppings}
          style="inline-size: 20rem; margin-inline-start: 10rem"
        ></ui-multi-select>
      `);
      el.show();
      await el.updateComplete;
      const f = part(el, 'field').getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.left - f.left)).toBeLessThan(3);
      expect(p.top - f.bottom).toBeLessThan(12);
    });

    test('chip remove buttons are at least 24 × 24 px', async () => {
      const el = await multiSelect(['ham']);
      const rect = el.shadowRoot!.querySelector('.chip button')!.getBoundingClientRect();
      expect(rect.width).toBeGreaterThanOrEqual(24);
      expect(rect.height).toBeGreaterThanOrEqual(24);
    });

    test('removes its listeners on disconnect', async () => {
      const el = await multiSelect();
      const remove = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(remove).toHaveBeenCalledWith('focusout', expect.any(Function));
    });
  });
});
