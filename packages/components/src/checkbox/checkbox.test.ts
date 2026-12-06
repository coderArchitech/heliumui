// Browser tests for ui-checkbox (TDD §10, §12, §21): rendering, props, events, forms,
// validation, keyboard and accessibility.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiCheckbox, checkboxKeyboard } from './checkbox.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const native = (el: UiCheckbox) => el.shadowRoot!.querySelector('input')!;

afterEach(() => vi.restoreAllMocks());

describe('ui-checkbox', () => {
  describe('rendering', () => {
    test('defines ui-checkbox with the documented defaults', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="Accept"></ui-checkbox>`);
      expect(customElements.get('ui-checkbox')).toBe(UiCheckbox);
      expect(el.checked).toBe(false);
      expect(el.indeterminate).toBe(false);
      expect(el.value).toBe('on');
      expect(el.size).toBe('md');
      expect(part(el, 'control')).toBe(native(el));
      expect(part(el, 'icon')).not.toBeNull();
    });

    test('writes no attributes for untouched defaults; removing one restores the default', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="Accept"></ui-checkbox>`);
      expect(el.getAttributeNames().sort()).toEqual(['label']);
      el.size = 'lg';
      el.indeterminate = true;
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe('lg');
      expect(el.hasAttribute('indeterminate')).toBe(true);
      el.removeAttribute('size');
      expect(el.size).toBe('md');
    });

    test('draws the glyph only when checked or indeterminate', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="Accept"></ui-checkbox>`);
      expect(part(el, 'icon')!.querySelector('svg')).toBeNull();
      el.checked = true;
      await el.updateComplete;
      expect(part(el, 'icon')!.querySelector('svg')).not.toBeNull();
      el.checked = false;
      el.indeterminate = true;
      await el.updateComplete;
      expect(part(el, 'icon')!.querySelector('svg')).not.toBeNull();
    });

    test('is a checkbox named by the label attribute', async () => {
      await fixture(html`<ui-checkbox label="Accept terms"></ui-checkbox>`);
      await expect.element(page.getByRole('checkbox', { name: 'Accept terms' })).not.toBeChecked();
    });

    test('takes its name from the label slot and its description from the hint', async () => {
      await fixture(html`
        <ui-checkbox hint="Weekly, no spam."><span slot="label">Newsletter</span></ui-checkbox>
      `);
      const box = page.getByRole('checkbox', { name: 'Newsletter' });
      await expect.element(box).toHaveAccessibleDescription('Weekly, no spam.');
    });

    test('hides the hint wrapper when there is no hint', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A"></ui-checkbox>`);
      expect(part(el, 'hint')!.hidden).toBe(true);
      el.append(Object.assign(document.createElement('span'), { slot: 'hint', textContent: 'H' }));
      await expect.poll(() => part(el, 'hint')!.hidden).toBe(false);
    });

    test('the checked attribute sets the initial state', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A" checked></ui-checkbox>`);
      expect(el.checked).toBe(true);
      expect(el.defaultChecked).toBe(true);
      expect(el.matches(':state(checked)')).toBe(true);
      await expect.element(page.getByRole('checkbox', { name: 'A' })).toBeChecked();
    });

    test('indeterminate shows the mixed state', async () => {
      const el = await fixture<UiCheckbox>(
        html`<ui-checkbox label="All" indeterminate></ui-checkbox>`,
      );
      expect(native(el).indeterminate).toBe(true);
      expect(el.matches(':state(indeterminate)')).toBe(true);
      await expect
        .element(page.getByRole('checkbox', { name: 'All' }))
        .toHaveAttribute('aria-invalid', 'false');
      expect(part(el, 'icon')!.querySelector('path')!.getAttribute('d')).toBe('M5 12h14');
    });

    test('warns in development when there is no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-checkbox></ui-checkbox>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-checkbox> needs a label'));
    });
  });

  describe('interaction and events', () => {
    test('clicking the label toggles it and fires input then change', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="Accept"></ui-checkbox>`);
      const events: string[] = [];
      const record = (e: Event) => events.push(`${e.type}:${(e.target as UiCheckbox).checked}`);
      document.addEventListener('input', record);
      document.addEventListener('change', record);
      await userEvent.click(el.shadowRoot!.querySelector('[part="label"]')!);
      document.removeEventListener('input', record);
      document.removeEventListener('change', record);
      expect(el.checked).toBe(true);
      expect(events).toEqual(['input:true', 'change:true']);
    });

    test('a user toggle clears indeterminate', async () => {
      const el = await fixture<UiCheckbox>(
        html`<ui-checkbox label="All" indeterminate></ui-checkbox>`,
      );
      await userEvent.click(page.getByRole('checkbox', { name: 'All' }));
      expect(el.indeterminate).toBe(false);
      expect(el.checked).toBe(true);
      expect(el.hasAttribute('indeterminate')).toBe(false);
    });

    test('setting checked or indeterminate from code fires no events', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A"></ui-checkbox>`);
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.checked = true;
      el.indeterminate = true;
      await el.updateComplete;
      expect(native(el).checked).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    test('disabled blocks toggling', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A" disabled></ui-checkbox>`);
      await expect.element(page.getByRole('checkbox', { name: 'A' })).toBeDisabled();
      await userEvent.click(el, { force: true });
      expect(el.checked).toBe(false);
    });

    test('readonly blocks toggling but stays focusable', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A" readonly></ui-checkbox>`);
      const box = page.getByRole('checkbox', { name: 'A' });
      await expect.element(box).toHaveAttribute('aria-readonly', 'true');
      await userEvent.click(box);
      el.focus();
      await userEvent.keyboard(' ');
      expect(el.checked).toBe(false);
      expect(el.shadowRoot!.activeElement).toBe(native(el));
    });

    test('every key in checkboxKeyboard toggles the box', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A"></ui-checkbox>`);
      await testKeyboardMap(el, checkboxKeyboard, {
        expect: { ' ': () => expect(el.checked).toBe(true) },
      });
    });

    test('focus() delegates to the native checkbox', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A"></ui-checkbox>`);
      el.focus();
      expect(el.shadowRoot!.activeElement).toBe(native(el));
    });
  });

  describe('forms and validation', () => {
    test('submits value when checked and nothing when unchecked', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-checkbox label="A" name="a" checked></ui-checkbox>
          <ui-checkbox label="B" name="b" value="yes" checked></ui-checkbox>
          <ui-checkbox label="C" name="c"></ui-checkbox>
        </form>
      `);
      await Promise.all([...form.querySelectorAll('ui-checkbox')].map((c) => c.updateComplete));
      const data = new FormData(form);
      expect(data.get('a')).toBe('on');
      expect(data.get('b')).toBe('yes');
      expect(data.has('c')).toBe(false);
      await userEvent.click(page.getByRole('checkbox', { name: 'C' }));
      expect(new FormData(form).get('c')).toBe('on');
    });

    test('value set from code is the value attribute and survives form.reset()', async () => {
      // As on native checkboxes; frameworks set `value` as a property (found by the e2e).
      const form = await fixture<HTMLFormElement>(html`
        <form><ui-checkbox label="A" name="a"></ui-checkbox></form>
      `);
      const el = form.querySelector('ui-checkbox')!;
      el.value = 'yes';
      expect(el.defaultValue).toBe('yes');
      await userEvent.click(page.getByRole('checkbox', { name: 'A' }));
      expect(new FormData(form).get('a')).toBe('yes');
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('yes');
      el.checked = true;
      await el.updateComplete;
      expect(new FormData(form).get('a')).toBe('yes');
    });

    test('form.reset() restores the checked attribute', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><ui-checkbox label="A" name="a" checked></ui-checkbox></form>
      `);
      const el = form.querySelector('ui-checkbox')!;
      await userEvent.click(page.getByRole('checkbox', { name: 'A' }));
      expect(el.checked).toBe(false);
      form.reset();
      await el.updateComplete;
      expect(el.checked).toBe(true);
      expect(new FormData(form).get('a')).toBe('on');
    });

    test('the checked attribute stops applying once checked was changed', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A"></ui-checkbox>`);
      el.checked = false;
      el.setAttribute('checked', '');
      await el.updateComplete;
      expect(el.checked).toBe(false);
      expect(el.defaultChecked).toBe(true);
    });

    test('required: invalid while unchecked, error only after the user leaves it', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-checkbox label="Accept" required></ui-checkbox></form>`,
      );
      const el = form.querySelector('ui-checkbox')!;
      await el.updateComplete;
      expect(el.validity.valueMissing).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error')!.textContent).toBe(el.validationMessage);
      await expect
        .element(page.getByRole('checkbox', { name: 'Accept' }))
        .toHaveAttribute('aria-invalid', 'true');
      await userEvent.click(page.getByRole('checkbox', { name: 'Accept' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
      expect(form.checkValidity()).toBe(true);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A"></ui-checkbox>`);
      el.setCustomValidity('Pick this one.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error')!.textContent).toBe('Pick this one.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled><ui-checkbox label="A" name="a" checked></ui-checkbox></fieldset>
        </form>
      `);
      await form.querySelector('ui-checkbox')!.updateComplete;
      await expect.element(page.getByRole('checkbox', { name: 'A' })).toBeDisabled();
      expect(new FormData(form).has('a')).toBe(false);
    });

    test('formStateRestoreCallback restores the checked state', async () => {
      const el = await fixture<UiCheckbox>(html`<ui-checkbox label="A"></ui-checkbox>`);
      el.formStateRestoreCallback('checked');
      await el.updateComplete;
      expect(el.checked).toBe(true);
      el.formStateRestoreCallback('');
      await el.updateComplete;
      expect(el.checked).toBe(false);
      el.formStateRestoreCallback(null);
      expect(el.checked).toBe(false);
    });
  });

  describe('RTL', () => {
    test('puts the box at the inline start under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl"><ui-checkbox label="Label"></ui-checkbox></div>`,
      );
      const el = wrapper.querySelector('ui-checkbox')!;
      await el.updateComplete;
      const box = native(el).getBoundingClientRect();
      const label = part(el, 'label')!.getBoundingClientRect();
      expect(box.left).toBeGreaterThan(label.left);
    });
  });
});
