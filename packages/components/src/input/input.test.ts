// Browser tests for ui-input (TDD §8, §10, §21): rendering, props, events, forms, validation,
// keyboard and accessibility.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import '../button/define.js';
import './define.js';
import { UiInput, inputKeyboard } from './input.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const native = (el: UiInput) => el.shadowRoot!.querySelector('input')!;

afterEach(() => vi.restoreAllMocks());

describe('ui-input', () => {
  describe('rendering', () => {
    test('defines ui-input with the documented defaults', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name"></ui-input>`);
      expect(customElements.get('ui-input')).toBe(UiInput);
      expect(el.type).toBe('text');
      expect(el.size).toBe('md');
      expect(el.value).toBe('');
      expect(el.clearable).toBe(false);
      expect(native(el).type).toBe('text');
    });

    test('is a textbox named by the label attribute', async () => {
      await fixture(html`<ui-input label="Full name"></ui-input>`);
      await expect.element(page.getByRole('textbox', { name: 'Full name' })).toBeVisible();
    });

    test('takes its name from the label slot', async () => {
      await fixture(html`<ui-input><span slot="label">Rich label</span></ui-input>`);
      await expect.element(page.getByRole('textbox', { name: 'Rich label' })).toBeVisible();
    });

    test('describes the field with the hint', async () => {
      await fixture(html`<ui-input label="Email" hint="We never share it."></ui-input>`);
      await expect
        .element(page.getByRole('textbox', { name: 'Email' }))
        .toHaveAccessibleDescription('We never share it.');
    });

    test('hides the hint and affixes when empty, and shows slotted ones', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Price"></ui-input>`);
      expect(part(el, 'hint')!.hidden).toBe(true);
      expect(part(el, 'prefix')).toBeNull();
      expect(part(el, 'suffix')).toBeNull();
      for (const [slot, text] of [
        ['prefix', '$'],
        ['suffix', 'USD'],
        ['hint', 'Net'],
      ]) {
        el.append(Object.assign(document.createElement('span'), { slot, textContent: text }));
      }
      await expect.poll(() => part(el, 'prefix')).not.toBeNull();
      await expect.poll(() => part(el, 'suffix')).not.toBeNull();
      await expect.poll(() => part(el, 'hint')!.hidden).toBe(false);
    });

    test('passes attributes through to the native input', async () => {
      const el = await fixture<UiInput>(html`
        <ui-input
          label="Code"
          type="email"
          placeholder="you@example.com"
          minlength="3"
          maxlength="20"
          pattern=".+@.+"
          autocomplete="email"
          inputmode="numeric"
          readonly
        ></ui-input>
      `);
      const input = native(el);
      expect(input.type).toBe('email');
      expect(input.placeholder).toBe('you@example.com');
      expect(input.minLength).toBe(3);
      expect(input.maxLength).toBe(20);
      expect(input.pattern).toBe('.+@.+');
      // The attribute, not the IDL property: Firefox reports `autocomplete` as '' on a read-only input.
      expect(input.getAttribute('autocomplete')).toBe('email');
      expect(input.inputMode).toBe('numeric');
      expect(input.readOnly).toBe(true);
      expect(el.getAttribute('maxlength')).toBe('20');
    });

    test('marks required fields visually without changing the name', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name" required></ui-input>`);
      expect(el.shadowRoot!.querySelector('.required')).not.toBeNull();
      await expect.element(page.getByRole('textbox', { name: 'Name' })).toBeRequired();
    });

    test('warns in development when there is no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-input></ui-input>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-input> needs a label'));
    });

    test('does not warn when aria-label names it', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-input aria-label="Search"></ui-input>`);
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('value and events', () => {
    test('typing updates value and fires input for each edit, change on commit', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name"></ui-input>`);
      const onInput = vi.fn();
      const onChange = vi.fn();
      document.addEventListener('input', onInput);
      document.addEventListener('change', onChange);
      await userEvent.type(page.getByRole('textbox', { name: 'Name' }), 'Ada');
      expect(el.value).toBe('Ada');
      expect(onInput).toHaveBeenCalledTimes(3);
      await userEvent.tab();
      document.removeEventListener('input', onInput);
      document.removeEventListener('change', onChange);
      expect(onChange).toHaveBeenCalledOnce();
      expect(onChange.mock.calls[0]![0].target).toBe(el);
    });

    test('setting value from code updates the field and fires no events', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name"></ui-input>`);
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.value = 'Grace';
      await el.updateComplete;
      expect(native(el).value).toBe('Grace');
      expect(spy).not.toHaveBeenCalled();
    });

    test('the value attribute sets the initial value until the value is changed', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name" value="Ada"></ui-input>`);
      expect(el.value).toBe('Ada');
      el.value = 'Grace';
      el.setAttribute('value', 'Linus');
      await el.updateComplete;
      expect(el.value).toBe('Grace');
      expect(el.defaultValue).toBe('Linus');
    });
  });

  describe('clearable', () => {
    test('the clear button empties the field and fires input and change', async () => {
      const el = await fixture<UiInput>(
        html`<ui-input label="Search" clearable value="cats"></ui-input>`,
      );
      const events: string[] = [];
      el.addEventListener('input', () => events.push('input'));
      el.addEventListener('change', () => events.push('change'));
      const clear = el.shadowRoot!.querySelector<HTMLButtonElement>('.clear')!;
      expect(clear.getAttribute('aria-hidden')).toBe('true');
      await userEvent.click(clear);
      expect(el.value).toBe('');
      expect(events).toEqual(['input', 'change']);
      expect(el.shadowRoot!.activeElement).toBe(native(el));
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector('.clear')).toBeNull();
    });

    test('has no clear button when empty, disabled or read-only', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Search" clearable></ui-input>`);
      expect(el.shadowRoot!.querySelector('.clear')).toBeNull();
      el.value = 'x';
      el.disabled = true;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector('.clear')).toBeNull();
      el.disabled = false;
      el.readonly = true;
      await el.updateComplete;
      expect(el.shadowRoot!.querySelector('.clear')).toBeNull();
    });

    test('Escape without clearable leaves the value and lets the key through', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name" value="x"></ui-input>`);
      const onKey = vi.fn();
      document.addEventListener('keydown', onKey);
      el.focus();
      await userEvent.keyboard('{Escape}');
      document.removeEventListener('keydown', onKey);
      expect(el.value).toBe('x');
      expect(onKey).toHaveBeenCalled();
    });
  });

  describe('keyboard', () => {
    test('every key in inputKeyboard works', async () => {
      const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
      const form = await fixture<HTMLFormElement>(
        html`<form @submit=${onSubmit}><ui-input label="Q" clearable></ui-input></form>`,
      );
      const el = form.querySelector('ui-input')!;
      await el.updateComplete;
      await testKeyboardMap(el, inputKeyboard, {
        setup: async ({ el }) => {
          el.value = 'abc';
          await el.updateComplete;
          el.focus();
        },
        expect: {
          Enter: () => expect(onSubmit).toHaveBeenCalledOnce(),
          Escape: () => expect(el.value).toBe(''),
        },
      });
    });

    test('Enter clicks the form’s first submit button', async () => {
      const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
      const onClick = vi.fn();
      await fixture<HTMLFormElement>(html`
        <form @submit=${onSubmit}>
          <ui-input label="Q"></ui-input>
          <ui-button type="submit" @click=${onClick}>Go</ui-button>
        </form>
      `);
      await userEvent.type(page.getByRole('textbox', { name: 'Q' }), 'x{Enter}');
      expect(onClick).toHaveBeenCalledOnce();
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    test('Enter does not submit when the default button is disabled', async () => {
      const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
      await fixture<HTMLFormElement>(html`
        <form @submit=${onSubmit}>
          <ui-input label="Q"></ui-input>
          <button type="submit" disabled>Go</button>
        </form>
      `);
      await userEvent.type(page.getByRole('textbox', { name: 'Q' }), 'x{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('Enter in an invalid form without a submit button focuses the first invalid field', async () => {
      const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
      const form = await fixture<HTMLFormElement>(html`
        <form @submit=${onSubmit}>
          <ui-input label="First" required></ui-input>
          <ui-input label="Second"></ui-input>
        </form>
      `);
      await userEvent.type(page.getByRole('textbox', { name: 'Second' }), 'x{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(form.querySelector('ui-input'));
    });

    test('Enter outside a form does nothing', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Q"></ui-input>`);
      await userEvent.type(page.getByRole('textbox', { name: 'Q' }), 'x{Enter}');
      expect(el.value).toBe('x');
    });

    test('focus() delegates to the native input', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name"></ui-input>`);
      el.focus();
      expect(el.shadowRoot!.activeElement).toBe(native(el));
    });
  });

  describe('forms and validation', () => {
    test('a value set from code after typing replaces the typed text', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Code" value="a"></ui-input>`);
      const control = page.getByRole('textbox', { name: 'Code' });
      await userEvent.type(control, 'bc');
      el.value = 'a';
      await el.updateComplete;
      await expect.element(control).toHaveValue('a');
    });

    test('minlength is checked by constraint validation after typing', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Code" minlength="5"></ui-input>`);
      await userEvent.type(page.getByRole('textbox', { name: 'Code' }), 'abc');
      expect(el.validity.tooShort).toBe(true);
    });

    test('submits its value under name', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-input label="Name" name="name" value="Ada"></ui-input></form>`,
      );
      await form.querySelector('ui-input')!.updateComplete;
      expect(new FormData(form).get('name')).toBe('Ada');
    });

    test('form.reset() restores the value attribute and hides errors', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-input label="Name" name="name" value="Ada" required></ui-input></form>`,
      );
      const el = form.querySelector('ui-input')!;
      await userEvent.clear(page.getByRole('textbox', { name: 'Name' }));
      await userEvent.tab();
      await expect
        .element(page.getByRole('textbox', { name: 'Name' }))
        .toHaveAttribute('aria-invalid', 'true');
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('Ada');
      expect(el.hasAttribute('data-user-invalid')).toBe(false);
      expect(part(el, 'error')!.textContent).toBe('');
    });

    test('required: invalid, but no error until the user leaves the field', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-input label="Name" name="name" required></ui-input></form>`,
      );
      const el = form.querySelector('ui-input')!;
      await el.updateComplete;
      expect(el.validity.valueMissing).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      expect(part(el, 'error')!.textContent).toBe('');
      el.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(el.hasAttribute('data-user-invalid')).toBe(true);
      expect(part(el, 'error')!.textContent).toBe(el.validationMessage);
      expect(form.checkValidity()).toBe(false);
      await expect
        .element(page.getByRole('textbox', { name: 'Name' }))
        .toHaveAccessibleDescription(el.validationMessage);
    });

    test('a submit attempt shows the error without a native bubble', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-input label="Name" name="name" required></ui-input>
          <ui-button type="submit">Send</ui-button>
        </form>
      `);
      const el = form.querySelector('ui-input')!;
      await userEvent.click(page.getByRole('button', { name: 'Send' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(document.activeElement).toBe(el);
    });

    test('typing a valid value clears the error', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-input label="Name" required></ui-input></form>`,
      );
      const el = form.querySelector('ui-input')!;
      el.reportValidity();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      await userEvent.type(page.getByRole('textbox', { name: 'Name' }), 'Ada');
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
    });

    test('mirrors native constraints such as type="email"', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Email" type="email"></ui-input>`);
      el.value = 'not-an-email';
      await el.updateComplete;
      expect(el.validity.typeMismatch).toBe(true);
      expect(el.checkValidity()).toBe(false);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="User"></ui-input>`);
      el.setCustomValidity('That name is taken.');
      el.reportValidity();
      await el.updateComplete;
      expect(el.validationMessage).toBe('That name is taken.');
      expect(part(el, 'error')!.textContent).toBe('That name is taken.');
      el.setCustomValidity('');
      expect(el.checkValidity()).toBe(true);
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled><ui-input label="Name" name="name" value="Ada"></ui-input></fieldset>
        </form>
      `);
      const el = form.querySelector('ui-input')!;
      await el.updateComplete;
      await expect.element(page.getByRole('textbox', { name: 'Name' })).toBeDisabled();
      expect(new FormData(form).has('name')).toBe(false);
      expect(el.disabled).toBe(false);
    });

    test('formStateRestoreCallback restores the value', async () => {
      const el = await fixture<UiInput>(html`<ui-input label="Name"></ui-input>`);
      el.formStateRestoreCallback('restored', 'restore');
      await el.updateComplete;
      expect(native(el).value).toBe('restored');
    });
  });

  describe('RTL', () => {
    test('puts the prefix at the inline start under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl">
          <ui-input label="Price"><span slot="prefix">$</span></ui-input>
        </div>
      `);
      const el = wrapper.querySelector('ui-input')!;
      await el.updateComplete;
      const prefix = part(el, 'prefix')!.getBoundingClientRect();
      const control = native(el).getBoundingClientRect();
      expect(prefix.left).toBeGreaterThan(control.left);
    });
  });

  test('shrinks to a narrow grid column instead of overflowing it (WCAG 1.4.10)', async () => {
    const root = await fixture<HTMLDivElement>(
      html`<div style="display: grid; inline-size: 160px">
        <ui-input label="Price" value="120"
          ><span slot="prefix">$</span><span slot="suffix">USD</span></ui-input
        >
      </div>`,
    );
    const el = root.querySelector<UiInput>('ui-input')!;
    await el.updateComplete;
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(160);
  });
});
