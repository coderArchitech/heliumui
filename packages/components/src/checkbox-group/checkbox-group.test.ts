// Browser tests for ui-checkbox-group (TDD §10, §12, §21): group semantics, values, events,
// group validation, form association and keyboard.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { en, registerTranslation } from '@heliumui/core/localize';

import '../checkbox/define.js';
import './define.js';
import { UiCheckboxGroup, checkboxGroupKeyboard } from './checkbox-group.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

const toppings = () => html`
  <ui-checkbox-group label="Toppings" name="toppings">
    <ui-checkbox label="Cheese" value="cheese" checked></ui-checkbox>
    <ui-checkbox label="Olives" value="olives"></ui-checkbox>
    <ui-checkbox label="Basil" value="basil"></ui-checkbox>
  </ui-checkbox-group>
`;

async function group(template = toppings()) {
  const el = await fixture<UiCheckboxGroup>(template);
  await Promise.all(el.checkboxes.map((box) => box.updateComplete));
  await el.updateComplete;
  return el;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-checkbox-group')!;
  await Promise.all(el.checkboxes.map((box) => box.updateComplete));
  await el.updateComplete;
  return { form, el };
}

afterEach(() => vi.restoreAllMocks());

describe('ui-checkbox-group', () => {
  describe('rendering and semantics', () => {
    test('defines ui-checkbox-group with the documented defaults', async () => {
      const el = await group();
      expect(customElements.get('ui-checkbox-group')).toBe(UiCheckboxGroup);
      expect(el.orientation).toBe('vertical');
      expect(el.values).toEqual(['cheese']);
      expect(el.checkboxes).toHaveLength(3);
      expect(part(el, 'hint').hidden).toBe(true);
      expect(part(el, 'error').getAttribute('aria-live')).toBe('polite');
    });

    test('is a group named by its label; the checkboxes keep their own names', async () => {
      await group();
      await expect.element(page.getByRole('group', { name: 'Toppings' })).toBeVisible();
      await expect.element(page.getByRole('checkbox', { name: 'Olives' })).toBeVisible();
    });

    test('takes its name from the label slot and its description from the hint', async () => {
      await group(html`
        <ui-checkbox-group hint="Pick any.">
          <span slot="label">Extras</span>
          <ui-checkbox label="A" value="a"></ui-checkbox>
        </ui-checkbox-group>
      `);
      await expect
        .element(page.getByRole('group', { name: 'Extras' }))
        .toHaveAccessibleDescription('Pick any.');
    });

    test('finds checkboxes inside layout wrappers', async () => {
      const el = await group(html`
        <ui-checkbox-group label="L">
          <div><ui-checkbox label="A" value="a" checked></ui-checkbox></div>
          <input type="checkbox" aria-label="native" checked />
        </ui-checkbox-group>
      `);
      expect(el.values).toEqual(['a']);
    });

    test('shows the required marker', async () => {
      const el = await group(toppings());
      expect(part(el, 'label').querySelector('.required')).toBeNull();
      el.required = true;
      await el.updateComplete;
      expect(part(el, 'label').querySelector('.required')).not.toBeNull();
    });

    test('reflects orientation', async () => {
      const el = await group();
      el.orientation = 'horizontal';
      await el.updateComplete;
      expect(el.getAttribute('orientation')).toBe('horizontal');
      expect(getComputedStyle(part(el, 'body')).flexDirection).toBe('row');
    });

    test('warns in development without a label, and for named checkboxes', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await group(html`
        <ui-checkbox-group><ui-checkbox label="A" name="a"></ui-checkbox></ui-checkbox-group>
      `);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('<ui-checkbox-group> needs a label'),
      );
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('leave their `name` empty'));
    });
  });

  describe('values and events', () => {
    test('toggling a checkbox updates values and fires input and change from the group', async () => {
      const el = await group();
      const events: string[] = [];
      const record = (e: Event) => events.push(`${e.type}:${(e.target as HTMLElement).localName}`);
      document.addEventListener('input', record);
      document.addEventListener('change', record);
      await userEvent.click(page.getByRole('checkbox', { name: 'Basil' }));
      document.removeEventListener('input', record);
      document.removeEventListener('change', record);
      expect(el.values).toEqual(['cheese', 'basil']);
      expect(events).toEqual(['input:ui-checkbox-group', 'change:ui-checkbox-group']);
    });

    test('listeners on the group get one input and one change per toggle', async () => {
      // Found by the settings-form e2e: listeners on the host also saw the checkbox's events.
      const el = await group();
      const events: string[] = [];
      const record = (e: Event) => events.push(`${e.type}:${(e.target as HTMLElement).localName}`);
      el.addEventListener('input', record);
      el.addEventListener('change', record);
      await userEvent.click(page.getByRole('checkbox', { name: 'Basil' }));
      expect(events).toEqual(['input:ui-checkbox-group', 'change:ui-checkbox-group']);
    });

    test('the checkbox still fires its own events on itself', async () => {
      const el = await group();
      const own = vi.fn();
      el.checkboxes[1]!.addEventListener('change', own);
      await userEvent.click(page.getByRole('checkbox', { name: 'Olives' }));
      expect(own).toHaveBeenCalledOnce();
    });

    test('setting values from code checks those checkboxes and fires nothing', async () => {
      const el = await group();
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.values = ['olives', 'basil'];
      await el.updateComplete;
      expect(el.checkboxes.map((box) => box.checked)).toEqual([false, true, true]);
      expect(spy).not.toHaveBeenCalled();
    });

    test('values set before the checkboxes exist apply when they arrive', async () => {
      const el = await group(html`<ui-checkbox-group label="Late"></ui-checkbox-group>`);
      el.values = ['b'];
      el.append(
        ...['a', 'b'].map((value) =>
          Object.assign(document.createElement('ui-checkbox'), { label: value, value }),
        ),
      );
      await expect.poll(() => el.values).toEqual(['b']);
    });

    test('events from other elements inside pass through untouched', async () => {
      const el = await group(html`
        <ui-checkbox-group label="L">
          <ui-checkbox label="A" value="a"></ui-checkbox>
          <input aria-label="Other" />
        </ui-checkbox-group>
      `);
      const outer = vi.fn();
      document.addEventListener('input', outer);
      await userEvent.type(page.getByRole('textbox', { name: 'Other' }), 'x');
      document.removeEventListener('input', outer);
      expect(outer).toHaveBeenCalledOnce();
      expect((outer.mock.calls[0]![0] as Event).target).toBe(el.querySelector('input'));
    });

    test('every key in checkboxGroupKeyboard works', async () => {
      const el = await group();
      const [cheese, olives] = el.checkboxes;
      await testKeyboardMap(el, checkboxGroupKeyboard, {
        setup: () => olives!.focus(),
        expect: {
          Tab: () => expect(document.activeElement).toBe(el.checkboxes[2]),
          'Shift+Tab': () => expect(document.activeElement).toBe(cheese),
          ' ': () => expect(el.values).toEqual(['cheese', 'olives']),
        },
      });
    });

    test('focus() focuses the first checked checkbox, else the first enabled one', async () => {
      const el = await group();
      el.focus();
      expect(document.activeElement).toBe(el.checkboxes[0]);
      el.values = [];
      el.checkboxes[0]!.disabled = true;
      el.focus();
      expect(document.activeElement).toBe(el.checkboxes[1]);
    });
  });

  describe('disabled and readonly', () => {
    test('disabled disables every checkbox and restores only those it disabled', async () => {
      const el = await group(html`
        <ui-checkbox-group label="L">
          <ui-checkbox label="A" value="a"></ui-checkbox>
          <ui-checkbox label="B" value="b" disabled></ui-checkbox>
        </ui-checkbox-group>
      `);
      el.disabled = true;
      await el.updateComplete;
      expect(el.checkboxes.map((box) => box.disabled)).toEqual([true, true]);
      el.disabled = false;
      await el.updateComplete;
      expect(el.checkboxes.map((box) => box.disabled)).toEqual([false, true]);
    });

    test('readonly makes every checkbox read-only', async () => {
      const el = await group(toppings());
      el.readonly = true;
      await el.updateComplete;
      await userEvent.click(page.getByRole('checkbox', { name: 'Olives' }));
      expect(el.values).toEqual(['cheese']);
      el.readonly = false;
      await el.updateComplete;
      expect(el.checkboxes.every((box) => !box.readonly)).toBe(true);
    });
  });

  describe('forms and validation', () => {
    test('submits one entry per checked value under its name', async () => {
      const { form } = await inForm(toppings());
      expect(new FormData(form).getAll('toppings')).toEqual(['cheese']);
      await userEvent.click(page.getByRole('checkbox', { name: 'Olives' }));
      expect(new FormData(form).getAll('toppings')).toEqual(['cheese', 'olives']);
    });

    test('submits nothing without a name', async () => {
      const { form } = await inForm(html`
        <ui-checkbox-group label="L"
          ><ui-checkbox label="A" value="a" checked></ui-checkbox
        ></ui-checkbox-group>
      `);
      expect([...new FormData(form).keys()]).toEqual([]);
    });

    test('form.reset() restores the checked attributes and the form value', async () => {
      const { form, el } = await inForm(toppings());
      await userEvent.click(page.getByRole('checkbox', { name: 'Cheese' }));
      await userEvent.click(page.getByRole('checkbox', { name: 'Basil' }));
      expect(el.values).toEqual(['basil']);
      form.reset();
      expect(el.values).toEqual(['cheese']);
      expect(new FormData(form).getAll('toppings')).toEqual(['cheese']);
    });

    test('required: invalid with nothing checked, error after the user leaves the group', async () => {
      const { form, el } = await inForm(html`
        <ui-checkbox-group label="Channels" name="c" required>
          <ui-checkbox label="Email" value="email"></ui-checkbox>
          <ui-checkbox label="SMS" value="sms"></ui-checkbox>
        </ui-checkbox-group>
        <button>Send</button>
      `);
      expect(form.checkValidity()).toBe(false);
      expect(el.validity.valueMissing).toBe(true);
      form.reset();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab(); // to SMS: still inside
      expect(el.matches(':state(user-invalid)')).toBe(false);
      await userEvent.tab(); // out of the group
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error').textContent).toBe(el.validationMessage);
      await expect
        .element(page.getByRole('group', { name: 'Channels' }))
        .toHaveAccessibleDescription(el.validationMessage);
      await userEvent.click(page.getByRole('checkbox', { name: 'SMS' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
      expect(form.checkValidity()).toBe(true);
    });

    test('a missing choice has a translated message, in the page language', async () => {
      const { form, el } = await inForm(html`
        <ui-checkbox-group label="L" name="x" required>
          <ui-checkbox label="A" value="a"></ui-checkbox>
        </ui-checkbox-group>
      `);
      expect(el.validationMessage).toBe('Select at least one option.');
      form.requestSubmit();
      await el.updateComplete;
      expect(part(el, 'error').textContent).toBe('Select at least one option.');
      registerTranslation({ ...en, $code: 'xx-test', selectAtLeastOne: 'Wähle mindestens eine.' });
      const lang = document.documentElement.lang;
      document.documentElement.lang = 'xx-test'; // the controller watches <html lang>
      onTestFinished(() => {
        document.documentElement.lang = lang;
      });
      await expect.poll(() => part(el, 'error').textContent).toBe('Wähle mindestens eine.');
      expect(el.validationMessage).toBe('Wähle mindestens eine.');
      el.setCustomValidity('Custom.');
      expect(el.validationMessage).toBe('Custom.');
    });

    test('a submit attempt shows the group error', async () => {
      const { form, el } = await inForm(html`
        <ui-checkbox-group label="Channels" name="c" required>
          <ui-checkbox label="Email" value="email"></ui-checkbox>
        </ui-checkbox-group>
      `);
      form.requestSubmit();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await group();
      el.setCustomValidity('Pick at most two.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error').textContent).toBe('Pick at most two.');
    });

    test('a disabled fieldset leaves it out of FormData', async () => {
      const { form } = await inForm(html`<fieldset disabled>${toppings()}</fieldset>`);
      expect(new FormData(form).has('toppings')).toBe(false);
    });

    test('formStateRestoreCallback restores the checked values', async () => {
      const el = await group();
      el.formStateRestoreCallback('["olives"]');
      expect(el.values).toEqual(['olives']);
      el.formStateRestoreCallback('x');
      el.formStateRestoreCallback(null);
      expect(el.values).toEqual(['olives']);
    });
  });

  describe('lifecycle and RTL', () => {
    test('removes its host listener on disconnect', async () => {
      // The checkboxes' input and change are caught in the shadow root, on the slot.
      const el = await group();
      const spy = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(spy).toHaveBeenCalledWith('focusout', expect.any(Function));
    });

    test('flows horizontal checkboxes from the inline start under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl">
          <ui-checkbox-group label="خيارات" orientation="horizontal">
            <ui-checkbox label="أ" value="a"></ui-checkbox>
            <ui-checkbox label="ب" value="b"></ui-checkbox>
          </ui-checkbox-group>
        </div>
      `);
      const el = wrapper.querySelector('ui-checkbox-group')!;
      await el.updateComplete;
      const [a, b] = el.checkboxes;
      expect(a!.getBoundingClientRect().left).toBeGreaterThan(b!.getBoundingClientRect().left);
    });
  });
});
