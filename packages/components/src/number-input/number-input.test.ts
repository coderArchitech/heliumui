// Browser tests for ui-number-input (TDD §10, §12, §17, §21): rendering, locale formatting and
// parsing, the spinbutton keys and stepper buttons, events, forms, validation, focus and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../button/define.js';
import './define.js';
import { UiNumberInput, numberInputKeyboard } from './number-input.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const control = (el: UiNumberInput) => part(el, 'control') as HTMLInputElement;
const hidden = (el: UiNumberInput) =>
  el.shadowRoot!.querySelector<HTMLInputElement>('input[type="number"]')!;
const spin = (name = 'Quantity') => page.getByRole('spinbutton', { name });

/** Records `input` and `change` on the document as `type:value`. */
function record() {
  const events: string[] = [];
  const on = (e: Event) => events.push(`${e.type}:${(e.target as UiNumberInput).value}`);
  document.addEventListener('input', on);
  document.addEventListener('change', on);
  return {
    events,
    stop: () => {
      document.removeEventListener('input', on);
      document.removeEventListener('change', on);
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.lang = '';
});

describe('ui-number-input', () => {
  describe('rendering', () => {
    test('defines ui-number-input with the documented defaults', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity"></ui-number-input>`,
      );
      expect(customElements.get('ui-number-input')).toBe(UiNumberInput);
      expect([el.size, el.step, el.min, el.max, el.value]).toEqual([
        'md',
        1,
        undefined,
        undefined,
        '',
      ]);
      expect(el.valueAsNumber).toBeNaN();
      expect(el.getAttributeNames()).toEqual(['label']);
      expect(part(el, 'prefix')).toBeNull();
      expect(part(el, 'suffix')).toBeNull();
      expect(part(el, 'hint')!.hidden).toBe(true);
      expect(el.shadowRoot!.querySelectorAll('[part="icon"]')).toHaveLength(2);
    });

    test('is a spinbutton named by the label, with its range and value', async () => {
      await fixture(
        html`<ui-number-input label="Quantity" min="1" max="10" value="4"></ui-number-input>`,
      );
      const box = spin();
      await expect.element(box).toHaveValue('4');
      await expect.element(box).toHaveAttribute('aria-valuenow', '4');
      await expect.element(box).toHaveAttribute('aria-valuemin', '1');
      await expect.element(box).toHaveAttribute('aria-valuemax', '10');
      await expect.element(box).toHaveAttribute('inputmode', 'decimal');
      await expect.element(box).toHaveAttribute('aria-invalid', 'false');
    });

    test('takes its name from the label slot and its description from the hint', async () => {
      await fixture(html`
        <ui-number-input hint="Whole boxes only."><span slot="label">Boxes</span></ui-number-input>
      `);
      await expect.element(spin('Boxes')).toHaveAccessibleDescription('Whole boxes only.');
    });

    test('renders prefix and suffix parts and the required marker', async () => {
      const el = await fixture<UiNumberInput>(html`
        <ui-number-input label="Price" required>
          <span slot="prefix">$</span><span slot="suffix">USD</span>
        </ui-number-input>
      `);
      expect(part(el, 'prefix')).not.toBeNull();
      expect(part(el, 'suffix')).not.toBeNull();
      expect(part(el, 'label')!.querySelector('.required')).not.toBeNull();
    });

    test('uses a text keyboard when negative numbers are allowed', async () => {
      await fixture(html`<ui-number-input label="Quantity" min="-5"></ui-number-input>`);
      await expect.element(spin()).toHaveAttribute('inputmode', 'text');
    });

    test('names the stepper buttons and keeps them out of the tab order', async () => {
      await fixture(html`<ui-number-input label="Quantity"></ui-number-input>`);
      for (const name of ['Increase', 'Decrease']) {
        await expect.element(page.getByRole('button', { name })).toHaveAttribute('tabindex', '-1');
      }
    });

    test('warns in development when there is no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-number-input></ui-number-input>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-number-input> needs a label'));
    });
  });

  describe('locale formatting and parsing', () => {
    test('shows the value in the page language with every fraction digit', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" lang="de" value="1234.56789"></ui-number-input>`,
      );
      expect(control(el).value).toBe('1.234,56789');
      expect(control(el).getAttribute('aria-valuetext')).toBe('1.234,56789');
      expect(el.value).toBe('1234.56789');
    });

    test('reads typed text in the page language and formats it on blur', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" lang="de"></ui-number-input>`,
      );
      await userEvent.type(spin(), '1234,5');
      expect(el.value).toBe('1234.5');
      expect(control(el).value).toBe('1234,5'); // typed text stays while editing
      await userEvent.tab();
      await expect.poll(() => control(el).value).toBe('1.234,5');
    });

    test('applies formatOptions such as a currency, and reads them back', async () => {
      const el = await fixture<UiNumberInput>(html`
        <ui-number-input
          label="Price"
          lang="en-US"
          value="1500"
          .formatOptions=${{ style: 'currency', currency: 'USD' }}
        ></ui-number-input>
      `);
      expect(control(el).value).toBe('$1,500.00');
      await userEvent.clear(spin('Price'));
      await userEvent.type(spin('Price'), '$2,000.5');
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('2000.5');
      await expect.poll(() => control(el).value).toBe('$2,000.50');
    });

    test('re-renders in a new language when <html lang> changes', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" value="1000.5"></ui-number-input>`,
      );
      document.documentElement.lang = 'de';
      await expect.poll(() => control(el).value).toBe('1.000,5');
    });

    test('unreadable text empties the value and is invalid after blur', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" value="3"></ui-number-input>`,
      );
      await userEvent.clear(spin());
      await userEvent.type(spin(), '12abc');
      await el.updateComplete;
      expect(el.value).toBe('');
      expect(el.validity.customError).toBe(true);
      expect(el.validationMessage).toBe('Enter a number.');
      await userEvent.tab();
      await expect.element(spin()).toHaveAttribute('aria-invalid', 'true');
      expect(control(el).value).toBe('12abc'); // kept so the user can correct it
      expect(part(el, 'error')!.textContent).toBe('Enter a number.');
    });
  });

  describe('keyboard', () => {
    test('every key in the keyboard map does what it says', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form @submit=${(e: Event) => e.preventDefault()}>
          <ui-number-input label="Quantity" min="0" max="100" step="5"></ui-number-input>
        </form>
      `);
      const el = form.querySelector('ui-number-input')!;
      const submit = vi.fn((e: Event) => e.preventDefault());
      form.addEventListener('submit', submit);
      await testKeyboardMap(el, numberInputKeyboard, {
        setup: async () => {
          el.value = '50';
          await el.updateComplete;
          control(el).focus();
        },
        expect: {
          ArrowUp: () => expect(el.value).toBe('55'),
          ArrowDown: () => expect(el.value).toBe('45'),
          PageUp: () => expect(el.value).toBe('100'),
          PageDown: () => expect(el.value).toBe('0'),
          Home: () => expect(el.value).toBe('0'),
          End: () => expect(el.value).toBe('100'),
          Enter: () => expect(submit).toHaveBeenCalledOnce(),
        },
      });
    });

    test('arrow keys snap an off-step value to the next step, from min', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" min="1" step="0.5" value="2.2"></ui-number-input>`,
      );
      control(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('2.5');
      el.value = '2.2';
      await el.updateComplete;
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('2');
    });

    test('steps without floating-point noise and from typed text', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" step="0.1"></ui-number-input>`,
      );
      await userEvent.type(spin(), '0.2');
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('0.3');
      expect(control(el).value).toBe('0.3');
    });

    test('an empty field starts at 0, kept within min and max', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" min="3" max="9"></ui-number-input>`,
      );
      control(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('3');
      el.value = '';
      el.min = -9;
      el.max = -3;
      await el.updateComplete;
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('-3');
    });

    test('the maximum caps at the last step below it', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" max="10" step="3" value="8"></ui-number-input>`,
      );
      control(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('9');
    });

    test('step="any" steps by one and allows any value', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" step="any" value="1.25" max="2"></ui-number-input>`,
      );
      expect(el.step).toBe('any');
      expect(el.validity.valid).toBe(true);
      control(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('0.25');
      await userEvent.keyboard('{PageUp}');
      expect(el.value).toBe('2');
    });

    test('Home and End leave the caret alone without min and max', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" value="5"></ui-number-input>`,
      );
      control(el).focus();
      const spy = vi.fn();
      el.addEventListener('input', spy);
      await userEvent.keyboard('{Home}{End}');
      expect(spy).not.toHaveBeenCalled();
      expect(el.value).toBe('5');
    });

    test('reads min, max and step set as strings, as Vue sets attributes', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" value="4"></ui-number-input>`,
      );
      Object.assign(el, { min: '1', max: '9', step: '2' });
      await el.updateComplete;
      expect([el.min, el.max, el.step]).toEqual([1, 9, 2]);
      control(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('5');
      Object.assign(el, { min: '', step: 'any' });
      await el.updateComplete;
      expect([el.min, el.step]).toEqual([undefined, 'any']);
    });

    test('read-only and disabled fields do not step', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" value="5" readonly></ui-number-input>`,
      );
      control(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('5');
      expect(el.shadowRoot!.querySelector('button')!.disabled).toBe(true);
      el.readonly = false;
      el.disabled = true;
      await el.updateComplete;
      await expect.element(spin()).toBeDisabled();
    });
  });

  describe('stepper buttons', () => {
    test('step the value, fire input and change, and keep focus in the field', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" value="1"></ui-number-input>`,
      );
      control(el).focus();
      const { events, stop } = record();
      await userEvent.click(page.getByRole('button', { name: 'Increase' }));
      await userEvent.click(page.getByRole('button', { name: 'Increase' }));
      await userEvent.click(page.getByRole('button', { name: 'Decrease' }));
      stop();
      expect(el.value).toBe('2');
      expect(events).toEqual(['input:2', 'change:2', 'input:3', 'change:3', 'input:2', 'change:2']);
      expect(el.shadowRoot!.activeElement).toBe(control(el));
    });

    test('are disabled at the bounds', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" min="0" max="2" value="0"></ui-number-input>`,
      );
      await expect.element(page.getByRole('button', { name: 'Decrease' })).toBeDisabled();
      await expect.element(page.getByRole('button', { name: 'Increase' })).toBeEnabled();
      el.value = '2';
      await el.updateComplete;
      await expect.element(page.getByRole('button', { name: 'Increase' })).toBeDisabled();
    });

    test('use the translated names', async () => {
      const { registerTranslation, en } = await import('@heliumui/core/localize');
      registerTranslation({ ...en, $code: 'de', increment: 'Erhöhen', decrement: 'Verringern' });
      await fixture(html`<ui-number-input label="Menge" lang="de"></ui-number-input>`);
      await expect.element(page.getByRole('button', { name: 'Erhöhen' })).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Verringern' })).toBeVisible();
    });
  });

  describe('events', () => {
    test('typing fires input per keystroke, then change once on blur', async () => {
      await fixture(html`<ui-number-input label="Quantity"></ui-number-input>`);
      const { events, stop } = record();
      await userEvent.type(spin(), '42');
      await userEvent.tab();
      await userEvent.tab({ shift: true });
      await userEvent.tab(); // leaving again without an edit fires nothing
      stop();
      expect(events).toEqual(['input:4', 'input:42', 'change:42']);
    });

    test('Enter after typing fires change', async () => {
      await fixture(html`<ui-number-input label="Quantity"></ui-number-input>`);
      const { events, stop } = record();
      await userEvent.type(spin(), '7{Enter}');
      stop();
      expect(events).toEqual(['input:7', 'change:7']);
    });

    test('setting value or valueAsNumber from code fires nothing', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity"></ui-number-input>`,
      );
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.value = '3';
      await el.updateComplete;
      expect(control(el).value).toBe('3');
      el.valueAsNumber = 12.5;
      await el.updateComplete;
      expect(el.value).toBe('12.5');
      el.valueAsNumber = NaN;
      await el.updateComplete;
      expect(el.value).toBe('');
      el.min = 1;
      el.max = 9;
      el.step = 2;
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });

    test('a value set from code replaces typed text', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity"></ui-number-input>`,
      );
      await userEvent.type(spin(), '1.');
      el.value = '1'; // what the text reads: kept
      await el.updateComplete;
      expect(control(el).value).toBe('1.');
      el.value = '8';
      await el.updateComplete;
      expect(control(el).value).toBe('8');
      await userEvent.clear(spin());
      await userEvent.type(spin(), 'abc');
      el.value = ''; // the same value, as a framework re-render sets it: the text stays
      await el.updateComplete;
      expect(control(el).value).toBe('abc');
      el.value = '5';
      await el.updateComplete;
      expect(control(el).value).toBe('5');
      expect(el.validity.valid).toBe(true);
    });
  });

  describe('focus', () => {
    test('focus() lands on the text field, inside the field box', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity"></ui-number-input>`,
      );
      el.focus();
      expect(el.shadowRoot!.activeElement).toBe(control(el));
      expect(part(el, 'field')!.matches(':focus-within')).toBe(true);
    });

    test('Tab moves past the stepper buttons to the next control', async () => {
      await fixture(html`
        <div>
          <ui-number-input label="Quantity"></ui-number-input>
          <button>Next</button>
        </div>
      `);
      await userEvent.click(spin());
      await userEvent.tab();
      await expect.element(page.getByRole('button', { name: 'Next' })).toHaveFocus();
    });
  });

  describe('forms', () => {
    test('submits the plain number string under name', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-number-input label="Quantity" name="qty" lang="de" value="1234.5"></ui-number-input>
        </form>
      `);
      await form.querySelector('ui-number-input')!.updateComplete;
      expect(new FormData(form).get('qty')).toBe('1234.5');
    });

    test('a name set after the first render is used', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-number-input label="Quantity" value="3"></ui-number-input></form>`,
      );
      const el = form.querySelector('ui-number-input')!;
      expect([...new FormData(form).keys()]).toEqual([]);
      el.name = 'qty';
      await el.updateComplete;
      expect(new FormData(form).get('qty')).toBe('3');
    });

    test('form.reset() restores the value attribute, the text and hides errors', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-number-input label="Quantity" name="qty" value="2" required></ui-number-input>
        </form>
      `);
      const el = form.querySelector('ui-number-input')!;
      await userEvent.clear(spin());
      await userEvent.type(spin(), 'x');
      await userEvent.tab();
      await expect.element(spin()).toHaveAttribute('aria-invalid', 'true');
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('2');
      expect(control(el).value).toBe('2');
      expect(el.validity.valid).toBe(true);
      expect(el.hasAttribute('data-user-invalid')).toBe(false);
      expect(part(el, 'error')!.textContent).toBe('');
    });

    test('required: invalid, but no error until the user leaves the field', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" required></ui-number-input>`,
      );
      expect(el.validity.valueMissing).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error')!.textContent).toBe(el.validationMessage);
      await expect.element(spin()).toHaveAccessibleDescription(el.validationMessage);
    });

    test('mirrors min, max and step validity with the browser messages', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" min="2" max="10" step="2"></ui-number-input>`,
      );
      el.value = '1';
      await el.updateComplete;
      expect(el.validity.rangeUnderflow).toBe(true);
      el.value = '12';
      await el.updateComplete;
      expect(el.validity.rangeOverflow).toBe(true);
      el.value = '5';
      await el.updateComplete;
      expect(el.validity.stepMismatch).toBe(true);
      expect(el.validationMessage).toBe(hidden(el).validationMessage);
      el.value = '6';
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
    });

    test('a submit attempt shows the error and focuses the field', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-number-input label="Quantity" name="qty" required></ui-number-input>
          <ui-button type="submit">Send</ui-button>
        </form>
      `);
      const el = form.querySelector('ui-number-input')!;
      await userEvent.click(page.getByRole('button', { name: 'Send' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(document.activeElement).toBe(el);
    });

    test('Enter clicks the submit button', async () => {
      const submit = vi.fn((e: Event) => e.preventDefault());
      await fixture(html`
        <form @submit=${submit}>
          <ui-number-input label="Quantity" value="1"></ui-number-input>
          <button>Send</button>
        </form>
      `);
      await userEvent.type(spin(), '{Enter}');
      expect(submit).toHaveBeenCalledOnce();
    });

    test('Enter submits a form without a submit button when valid', async () => {
      const submit = vi.fn((e: Event) => e.preventDefault());
      await fixture(html`
        <form @submit=${submit}>
          <ui-number-input label="Quantity" value="1"></ui-number-input>
        </form>
      `);
      await userEvent.type(spin(), '{Enter}');
      expect(submit).toHaveBeenCalledOnce();
    });

    test('Enter in an invalid form without a submit button focuses the invalid field', async () => {
      const submit = vi.fn();
      const form = await fixture<HTMLFormElement>(html`
        <form @submit=${submit}>
          <ui-number-input label="Quantity"></ui-number-input>
          <ui-number-input label="Other" required></ui-number-input>
        </form>
      `);
      await userEvent.type(spin(), '{Enter}');
      expect(submit).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(form.querySelectorAll('ui-number-input')[1]);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity"></ui-number-input>`,
      );
      el.setCustomValidity('Out of stock.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error')!.textContent).toBe('Out of stock.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled>
            <ui-number-input label="Quantity" name="qty" value="1"></ui-number-input>
          </fieldset>
        </form>
      `);
      await form.querySelector('ui-number-input')!.updateComplete;
      await expect.element(spin()).toBeDisabled();
      expect(new FormData(form).has('qty')).toBe(false);
    });

    test('formStateRestoreCallback restores the value', async () => {
      const el = await fixture<UiNumberInput>(
        html`<ui-number-input label="Quantity" lang="en"></ui-number-input>`,
      );
      el.formStateRestoreCallback('1500', 'restore');
      await el.updateComplete;
      expect(el.value).toBe('1500');
      expect(control(el).value).toBe('1,500');
    });
  });

  describe('RTL', () => {
    test('puts the stepper buttons at the inline end and the prefix at the start', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl">
          <ui-number-input label="الكمية"><span slot="prefix">$</span></ui-number-input>
        </div>
      `);
      const el = wrapper.querySelector('ui-number-input')!;
      await el.updateComplete;
      const input = control(el).getBoundingClientRect();
      const prefix = part(el, 'prefix')!.getBoundingClientRect();
      const buttons = el.shadowRoot!.querySelectorAll('button');
      expect(prefix.left).toBeGreaterThan(input.left);
      for (const b of buttons)
        expect(b.getBoundingClientRect().right).toBeLessThanOrEqual(input.left);
    });

    test('ArrowUp still increases under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl"><ui-number-input label="الكمية" value="1"></ui-number-input></div>
      `);
      const el = wrapper.querySelector('ui-number-input')!;
      control(el).focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('2');
    });
  });

  test('shrinks to a narrow grid column instead of overflowing it (WCAG 1.4.10)', async () => {
    const root = await fixture<HTMLDivElement>(
      html`<div style="display: grid; inline-size: 160px">
        <ui-number-input label="Seats" value="12"></ui-number-input>
      </div>`,
    );
    const el = root.querySelector<UiNumberInput>('ui-number-input')!;
    await el.updateComplete;
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(160);
  });
});
