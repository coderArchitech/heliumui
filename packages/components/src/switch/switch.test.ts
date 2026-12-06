// Browser tests for ui-switch (TDD §10, §12, §21): rendering, props, events, forms,
// validation, keyboard, accessibility and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiSwitch, switchKeyboard } from './switch.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const native = (el: UiSwitch) => el.shadowRoot!.querySelector('input')!;

afterEach(() => vi.restoreAllMocks());

describe('ui-switch', () => {
  describe('rendering', () => {
    test('defines ui-switch with the documented defaults', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="Wi-Fi"></ui-switch>`);
      expect(customElements.get('ui-switch')).toBe(UiSwitch);
      expect(el.checked).toBe(false);
      expect(el.value).toBe('on');
      expect(el.size).toBe('md');
      expect(el.getAttributeNames()).toEqual(['label']);
      expect(part(el, 'control')).toBe(native(el));
      expect(part(el, 'icon')).not.toBeNull();
    });

    test('is a switch named by the label attribute', async () => {
      await fixture(html`<ui-switch label="Dark mode"></ui-switch>`);
      const control = page.getByRole('switch', { name: 'Dark mode' });
      await expect.element(control).not.toBeChecked();
      await expect.element(control).toHaveAttribute('aria-invalid', 'false');
    });

    test('takes its name from the label slot and its description from the hint', async () => {
      await fixture(html`
        <ui-switch hint="Applies at once."><span slot="label">Auto-save</span></ui-switch>
      `);
      await expect
        .element(page.getByRole('switch', { name: 'Auto-save' }))
        .toHaveAccessibleDescription('Applies at once.');
    });

    test('hides the hint wrapper when there is no hint', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      expect(part(el, 'hint')!.hidden).toBe(true);
    });

    test('the checked attribute sets the initial state', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A" checked></ui-switch>`);
      expect(el.checked).toBe(true);
      expect(el.defaultChecked).toBe(true);
      expect(el.matches(':state(checked)')).toBe(true);
      await expect.element(page.getByRole('switch', { name: 'A' })).toBeChecked();
    });

    test('reflects size; removing it restores the default', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      el.size = 'lg';
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe('lg');
      el.removeAttribute('size');
      expect(el.size).toBe('md');
    });

    test('warns in development when there is no label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-switch></ui-switch>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-switch> needs a label'));
    });
  });

  describe('interaction and events', () => {
    test('clicking the label turns it on and fires input then change', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="Wi-Fi"></ui-switch>`);
      const events: string[] = [];
      const record = (e: Event) => events.push(`${e.type}:${(e.target as UiSwitch).checked}`);
      document.addEventListener('input', record);
      document.addEventListener('change', record);
      await userEvent.click(part(el, 'label')!);
      document.removeEventListener('input', record);
      document.removeEventListener('change', record);
      expect(el.checked).toBe(true);
      expect(events).toEqual(['input:true', 'change:true']);
    });

    test('setting checked from code fires no events', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.checked = true;
      await el.updateComplete;
      expect(native(el).checked).toBe(true);
      expect(spy).not.toHaveBeenCalled();
    });

    test('Space and Enter toggle it (switchKeyboard)', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      await testKeyboardMap(el, switchKeyboard, {
        expect: {
          ' ': () => expect(el.checked).toBe(true),
          Enter: () => expect(el.checked).toBe(false),
        },
      });
    });

    test('a held Enter key does not flip it repeatedly', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      el.focus();
      native(el).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true }),
      );
      expect(el.checked).toBe(false);
    });

    test('disabled blocks toggling', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A" disabled></ui-switch>`);
      await expect.element(page.getByRole('switch', { name: 'A' })).toBeDisabled();
      await userEvent.click(el, { force: true });
      expect(el.checked).toBe(false);
    });

    test('readonly blocks toggling but stays focusable', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A" readonly></ui-switch>`);
      const control = page.getByRole('switch', { name: 'A' });
      await expect.element(control).toHaveAttribute('aria-readonly', 'true');
      await userEvent.click(control);
      el.focus();
      await userEvent.keyboard(' ');
      await userEvent.keyboard('{Enter}');
      expect(el.checked).toBe(false);
      expect(el.shadowRoot!.activeElement).toBe(native(el));
    });

    test('focus() delegates to the native control', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      el.focus();
      expect(el.shadowRoot!.activeElement).toBe(native(el));
    });
  });

  describe('forms and validation', () => {
    test('submits value when on and nothing when off', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <ui-switch label="A" name="a" checked></ui-switch>
          <ui-switch label="B" name="b" value="yes" checked></ui-switch>
          <ui-switch label="C" name="c"></ui-switch>
        </form>
      `);
      await Promise.all([...form.querySelectorAll('ui-switch')].map((s) => s.updateComplete));
      const data = new FormData(form);
      expect(data.get('a')).toBe('on');
      expect(data.get('b')).toBe('yes');
      expect(data.has('c')).toBe(false);
      await userEvent.click(page.getByRole('switch', { name: 'C' }));
      expect(new FormData(form).get('c')).toBe('on');
    });

    test('value set from code is the value attribute and survives form.reset()', async () => {
      // As on native checkboxes; frameworks set `value` as a property (found by the e2e).
      const form = await fixture<HTMLFormElement>(html`
        <form><ui-switch label="A" name="a"></ui-switch></form>
      `);
      const el = form.querySelector('ui-switch')!;
      el.value = 'yes';
      expect(el.defaultValue).toBe('yes');
      await userEvent.click(page.getByRole('switch', { name: 'A' }));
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
        <form><ui-switch label="A" name="a" checked></ui-switch></form>
      `);
      const el = form.querySelector('ui-switch')!;
      await userEvent.click(page.getByRole('switch', { name: 'A' }));
      expect(el.checked).toBe(false);
      form.reset();
      await el.updateComplete;
      expect(el.checked).toBe(true);
      expect(new FormData(form).get('a')).toBe('on');
    });

    test('the checked attribute stops applying once checked was changed', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      el.checked = false;
      el.setAttribute('checked', '');
      await el.updateComplete;
      expect(el.checked).toBe(false);
      expect(el.defaultChecked).toBe(true);
    });

    test('required: invalid while off, error only after the user leaves it', async () => {
      const form = await fixture<HTMLFormElement>(
        html`<form><ui-switch label="Accept" required></ui-switch></form>`,
      );
      const el = form.querySelector('ui-switch')!;
      await el.updateComplete;
      expect(el.validity.valueMissing).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab();
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error')!.textContent).toBe(el.validationMessage);
      await userEvent.click(page.getByRole('switch', { name: 'Accept' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
      expect(form.checkValidity()).toBe(true);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
      el.setCustomValidity('Turn this on first.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error')!.textContent).toBe('Turn this on first.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <fieldset disabled><ui-switch label="A" name="a" checked></ui-switch></fieldset>
        </form>
      `);
      await form.querySelector('ui-switch')!.updateComplete;
      await expect.element(page.getByRole('switch', { name: 'A' })).toBeDisabled();
      expect(new FormData(form).has('a')).toBe(false);
    });

    test('formStateRestoreCallback restores the state', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="A"></ui-switch>`);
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
    test('puts the track at the inline start and slides the thumb to the inline end', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl"><ui-switch label="تشغيل" checked></ui-switch></div>`,
      );
      const el = wrapper.querySelector('ui-switch')!;
      await el.updateComplete;
      const track = native(el).getBoundingClientRect();
      const label = part(el, 'label')!.getBoundingClientRect();
      expect(track.left).toBeGreaterThan(label.left);
      // On, the thumb sits at the inline end of the track: its left half in RTL.
      await expect
        .poll(() => {
          const thumb = part(el, 'icon')!.getBoundingClientRect();
          return thumb.left + thumb.width / 2 < track.left + track.width / 2;
        })
        .toBe(true);
    });

    test('in LTR the thumb of an on switch sits in the right half', async () => {
      const el = await fixture<UiSwitch>(html`<ui-switch label="On" checked></ui-switch>`);
      const track = native(el).getBoundingClientRect();
      await expect
        .poll(() => {
          const thumb = part(el, 'icon')!.getBoundingClientRect();
          return thumb.left + thumb.width / 2 > track.left + track.width / 2;
        })
        .toBe(true);
    });
  });
});
