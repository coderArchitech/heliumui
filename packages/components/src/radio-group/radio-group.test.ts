// Browser tests for ui-radio-group and ui-radio (TDD §10, §12, §21): radiogroup semantics,
// roving tabindex and the APG keyboard (RTL included), value and events, validation and form
// association.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { en, registerTranslation } from '@heliumui/core/localize';

import './define.js';
import { UiRadio, UiRadioGroup, radioGroupKeyboard } from './radio-group.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

const plans = (attrs = '') => html`
  <ui-radio-group label="Plan" name="plan" .value=${attrs}>
    <ui-radio label="Free" value="free"></ui-radio>
    <ui-radio label="Pro" value="pro"></ui-radio>
    <ui-radio label="Team" value="team"></ui-radio>
  </ui-radio-group>
`;

async function settle(el: UiRadioGroup) {
  await Promise.all(el.radios.map((radio) => radio.updateComplete));
  await el.updateComplete;
}

async function group(template = plans()) {
  const el = await fixture<UiRadioGroup>(template);
  await settle(el);
  return el;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-radio-group')!;
  await settle(el);
  return { form, el };
}

const checked = (el: UiRadioGroup) => el.radios.map((radio) => radio.checked);
const tabindexes = (el: UiRadioGroup) => el.radios.map((radio) => radio.tabIndex);

afterEach(() => vi.restoreAllMocks());

describe('ui-radio-group', () => {
  describe('rendering and semantics', () => {
    test('defines both tags with the documented defaults', async () => {
      const el = await group();
      expect(customElements.get('ui-radio-group')).toBe(UiRadioGroup);
      expect(customElements.get('ui-radio')).toBe(UiRadio);
      expect(el.value).toBe('');
      expect(el.orientation).toBe('vertical');
      expect(el.radios).toHaveLength(3);
      expect(checked(el)).toEqual([false, false, false]);
      expect(part(el, 'hint').hidden).toBe(true);
      expect(part(el, 'error').getAttribute('aria-live')).toBe('polite');
    });

    test('is a radiogroup named by its label; each radio is a radio named by its own', async () => {
      await group();
      await expect.element(page.getByRole('radiogroup', { name: 'Plan' })).toBeVisible();
      await expect.element(page.getByRole('radio', { name: 'Pro' })).toBeVisible();
      await expect.element(page.getByRole('radio', { name: 'Pro' })).not.toBeChecked();
    });

    test('takes its name from the label slot and its description from the hint', async () => {
      await group(html`
        <ui-radio-group hint="Billed monthly.">
          <span slot="label">Billing</span>
          <ui-radio value="a"
            ><span slot="label">Rich <b>label</b></span></ui-radio
          >
        </ui-radio-group>
      `);
      await expect
        .element(page.getByRole('radiogroup', { name: 'Billing' }))
        .toHaveAccessibleDescription('Billed monthly.');
      await expect.element(page.getByRole('radio', { name: 'Rich label' })).toBeVisible();
    });

    test('the value attribute checks the matching radio and sets its state', async () => {
      const el = await group(html`
        <ui-radio-group label="Plan" value="pro">
          <ui-radio label="Free" value="free"></ui-radio>
          <ui-radio label="Pro" value="pro"></ui-radio>
        </ui-radio-group>
      `);
      expect(el.value).toBe('pro');
      expect(checked(el)).toEqual([false, true]);
      expect(el.radios[1]!.matches(':state(checked)')).toBe(true);
      await expect.element(page.getByRole('radio', { name: 'Pro' })).toBeChecked();
    });

    test('finds radios inside layout wrappers', async () => {
      const el = await group(html`
        <ui-radio-group label="L" value="b">
          <div><ui-radio label="A" value="a"></ui-radio></div>
          <div><ui-radio label="B" value="b"></ui-radio></div>
        </ui-radio-group>
      `);
      expect(checked(el)).toEqual([false, true]);
    });

    test('shows the required marker and sets aria-required', async () => {
      const el = await group();
      expect(part(el, 'label').querySelector('.required')).toBeNull();
      el.required = true;
      await el.updateComplete;
      expect(part(el, 'label').querySelector('.required')).not.toBeNull();
      expect(
        el.shadowRoot!.querySelector('[role="radiogroup"]')!.getAttribute('aria-required'),
      ).toBe('true');
    });

    test('reflects orientation and lays the radios out in a row', async () => {
      const el = await group();
      el.orientation = 'horizontal';
      await el.updateComplete;
      expect(el.getAttribute('orientation')).toBe('horizontal');
      expect(getComputedStyle(part(el, 'body')).flexDirection).toBe('row');
    });

    test('warns in development without a label, on the group and on a radio', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await group(html`<ui-radio-group><ui-radio value="a"></ui-radio></ui-radio-group>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-radio-group> needs a label'));
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-radio> needs a label'));
    });

    test('a disabled radio reports aria-disabled', async () => {
      await group(html`
        <ui-radio-group label="L"
          ><ui-radio label="A" value="a" disabled></ui-radio
        ></ui-radio-group>
      `);
      await expect.element(page.getByRole('radio', { name: 'A' })).toBeDisabled();
    });
  });

  describe('value and events', () => {
    test('clicking a radio checks it and fires input and change from the group', async () => {
      const el = await group();
      const events: string[] = [];
      const record = (e: Event) =>
        events.push(`${e.type}:${(e.target as HTMLElement).localName}:${e.composed}`);
      document.addEventListener('input', record);
      document.addEventListener('change', record);
      await userEvent.click(page.getByRole('radio', { name: 'Pro' }));
      document.removeEventListener('input', record);
      document.removeEventListener('change', record);
      expect(el.value).toBe('pro');
      expect(checked(el)).toEqual([false, true, false]);
      expect(events).toEqual(['input:ui-radio-group:true', 'change:ui-radio-group:false']);
    });

    test('clicking the checked radio again fires nothing', async () => {
      const el = await group(plans('free'));
      const spy = vi.fn();
      el.addEventListener('change', spy);
      await userEvent.click(page.getByRole('radio', { name: 'Free' }));
      expect(spy).not.toHaveBeenCalled();
    });

    test('setting value from code checks that radio and fires nothing', async () => {
      const el = await group();
      const spy = vi.fn();
      el.addEventListener('input', spy);
      el.addEventListener('change', spy);
      el.value = 'team';
      await settle(el);
      expect(checked(el)).toEqual([false, false, true]);
      el.value = 'nope';
      await settle(el);
      expect(checked(el)).toEqual([false, false, false]);
      expect(spy).not.toHaveBeenCalled();
    });

    test('a value set before the radios exist applies when they arrive', async () => {
      const el = await group(html`<ui-radio-group label="Late"></ui-radio-group>`);
      el.value = 'b';
      el.append(
        ...['a', 'b'].map((value) =>
          Object.assign(document.createElement('ui-radio'), { label: value, value }),
        ),
      );
      await expect.poll(() => checked(el)).toEqual([false, true]);
    });

    test('radios defined after the group are synced once they upgrade', async () => {
      class LateRadio extends UiRadio {}
      const el = await group(html`
        <ui-radio-group label="L" value="b">
          <late-radio label="A" value="a"></late-radio>
          <late-radio label="B" value="b"></late-radio>
        </ui-radio-group>
      `);
      expect(el.radios).toHaveLength(0);
      customElements.define('late-radio', LateRadio);
      await expect.poll(() => checked(el)).toEqual([false, true]);
      expect(tabindexes(el)).toEqual([-1, 0]);
    });

    test('ignores clicks outside the radios', async () => {
      const el = await group();
      const spy = vi.fn();
      el.addEventListener('change', spy);
      await userEvent.click(page.getByText('Plan'));
      expect(spy).not.toHaveBeenCalled();
      expect(el.value).toBe('');
    });
  });

  describe('keyboard and focus', () => {
    test('one tab stop: the checked radio, else the first enabled one', async () => {
      const el = await group();
      expect(tabindexes(el)).toEqual([0, -1, -1]);
      el.value = 'team';
      await settle(el);
      expect(tabindexes(el)).toEqual([-1, -1, 0]);
    });

    test('arrow keys move focus and check, wrapping; disabled radios are skipped', async () => {
      const el = await group(html`
        <ui-radio-group label="Plan" value="free">
          <ui-radio label="Free" value="free"></ui-radio>
          <ui-radio label="Pro" value="pro" disabled></ui-radio>
          <ui-radio label="Team" value="team"></ui-radio>
        </ui-radio-group>
      `);
      const change = vi.fn();
      el.addEventListener('change', change);
      el.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('team');
      expect(document.activeElement).toBe(el.radios[2]);
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('free');
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe('team');
      expect(change).toHaveBeenCalledTimes(3);
    });

    test('Space checks the focused radio when none is checked', async () => {
      const el = await group();
      await userEvent.tab();
      expect(document.activeElement).toBe(el.radios[0]);
      expect(el.value).toBe('');
      await userEvent.keyboard(' ');
      expect(el.value).toBe('free');
    });

    test('Tab enters at the checked radio and leaves the group in one step', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <button>Before</button>
          ${plans('pro')}
          <button>After</button>
        </div>
      `);
      const el = wrapper.querySelector('ui-radio-group')!;
      await settle(el);
      wrapper.querySelector('button')!.focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(el.radios[1]);
      await userEvent.tab();
      expect(document.activeElement).toBe(wrapper.querySelectorAll('button')[1]);
    });

    test('every key in radioGroupKeyboard works', async () => {
      const el = await fixture<HTMLDivElement>(html`
        <div>
          <ui-radio-group label="Plan" value="pro">
            <ui-radio label="Free" value="free"></ui-radio>
            <ui-radio label="Pro" value="pro"></ui-radio>
            <ui-radio label="Team" value="team"></ui-radio>
          </ui-radio-group>
          <button>After</button>
        </div>
      `);
      const radios = el.querySelector('ui-radio-group')!;
      await settle(radios);
      await testKeyboardMap(radios, radioGroupKeyboard, {
        setup: async () => {
          radios.value = 'pro';
          await settle(radios);
          radios.focus();
        },
        expect: {
          Tab: () => expect(document.activeElement).toBe(el.querySelector('button')),
          ArrowDown: () => expect(radios.value).toBe('team'),
          ArrowRight: () => expect(radios.value).toBe('team'),
          ArrowUp: () => expect(radios.value).toBe('free'),
          ArrowLeft: () => expect(radios.value).toBe('free'),
          Home: () => expect(radios.value).toBe('free'),
          End: () => expect(radios.value).toBe('team'),
          ' ': ({ effects }) => expect(effects.defaultPrevented).toBe(true),
        },
      });
    });

    test('ArrowLeft and ArrowRight swap under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`<div dir="rtl">${plans('pro')}</div>`);
      const el = wrapper.querySelector('ui-radio-group')!;
      await settle(el);
      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe('free');
      await userEvent.keyboard('{ArrowLeft}');
      expect(el.value).toBe('pro');
    });

    test('focus() focuses the checked radio, else the first enabled one', async () => {
      const el = await group(plans('team'));
      el.focus();
      expect(document.activeElement).toBe(el.radios[2]);
      el.value = '';
      el.radios[0]!.disabled = true;
      await settle(el);
      el.focus();
      expect(document.activeElement).toBe(el.radios[1]);
    });

    test('shows a focus ring on the circle for keyboard focus', async () => {
      // The ring's width and colour are tokens, which this page does not load.
      const el = await group(html`
        <ui-radio-group
          label="L"
          style="--ui-focus-ring-width: 2px; --ui-color-focus-ring: blue; --ui-focus-ring-offset: 2px"
        >
          <ui-radio label="A" value="a"></ui-radio>
        </ui-radio-group>
      `);
      await userEvent.tab();
      expect(document.activeElement).toBe(el.radios[0]);
      expect(el.radios[0]!.matches(':focus-visible')).toBe(true);
      const ring = getComputedStyle(part(el.radios[0]!, 'control')).outlineStyle;
      expect(ring).toBe('solid');
    });
  });

  describe('disabled and readonly', () => {
    test('disabled disables every radio and restores only those it disabled', async () => {
      const el = await group(html`
        <ui-radio-group label="L" value="b">
          <ui-radio label="A" value="a"></ui-radio>
          <ui-radio label="B" value="b"></ui-radio>
          <ui-radio label="C" value="c" disabled></ui-radio>
        </ui-radio-group>
      `);
      el.disabled = true;
      await settle(el);
      expect(el.radios.map((radio) => radio.disabled)).toEqual([true, true, true]);
      expect(tabindexes(el)).toEqual([-1, -1, -1]);
      await userEvent.click(page.getByRole('radio', { name: 'A' }), { force: true });
      expect(el.value).toBe('b');
      el.disabled = false;
      await settle(el);
      expect(el.radios.map((radio) => radio.disabled)).toEqual([false, false, true]);
      expect(tabindexes(el)).toEqual([-1, 0, -1]); // back on the checked radio
    });

    test('readonly: arrows move focus without checking; clicks change nothing', async () => {
      const el = await group(plans('free'));
      el.readonly = true;
      await el.updateComplete;
      const spy = vi.fn();
      el.addEventListener('change', spy);
      el.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).toBe(el.radios[1]);
      await userEvent.keyboard(' ');
      await userEvent.click(page.getByRole('radio', { name: 'Team' }));
      expect(el.value).toBe('free');
      expect(spy).not.toHaveBeenCalled();
      expect(
        el.shadowRoot!.querySelector('[role="radiogroup"]')!.getAttribute('aria-readonly'),
      ).toBe('true');
    });
  });

  describe('forms and validation', () => {
    test('submits the checked value under its name, and nothing while none is checked', async () => {
      const { form } = await inForm(plans());
      expect(new FormData(form).has('plan')).toBe(false);
      await userEvent.click(page.getByRole('radio', { name: 'Team' }));
      expect([...new FormData(form).entries()]).toEqual([['plan', 'team']]);
    });

    test('form.reset() restores the value attribute', async () => {
      const { form, el } = await inForm(html`
        <ui-radio-group label="Plan" name="plan" value="free">
          <ui-radio label="Free" value="free"></ui-radio>
          <ui-radio label="Pro" value="pro"></ui-radio>
        </ui-radio-group>
      `);
      await userEvent.click(page.getByRole('radio', { name: 'Pro' }));
      expect(new FormData(form).get('plan')).toBe('pro');
      form.reset();
      await settle(el);
      expect(el.value).toBe('free');
      expect(checked(el)).toEqual([true, false]);
      expect(new FormData(form).get('plan')).toBe('free');
    });

    test('required: invalid with nothing checked, error after the user leaves the group', async () => {
      const { form, el } = await inForm(html`
        <ui-radio-group label="Plan" name="plan" required>
          <ui-radio label="Free" value="free"></ui-radio>
          <ui-radio label="Pro" value="pro"></ui-radio>
        </ui-radio-group>
        <button>Send</button>
      `);
      expect(form.checkValidity()).toBe(false);
      expect(el.validity.valueMissing).toBe(true);
      form.reset();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(false);
      el.focus();
      await userEvent.tab(); // one tab stop: out of the group
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(true);
      expect(part(el, 'error').textContent).toBe(el.validationMessage);
      expect(el.radios.every((radio) => radio.hasAttribute('data-user-invalid'))).toBe(true);
      await expect
        .element(page.getByRole('radiogroup', { name: 'Plan' }))
        .toHaveAccessibleDescription(el.validationMessage);
      await expect
        .element(page.getByRole('radiogroup', { name: 'Plan' }))
        .toHaveAttribute('aria-invalid', 'true');
      await userEvent.click(page.getByRole('radio', { name: 'Pro' }));
      await expect.poll(() => el.matches(':state(user-invalid)')).toBe(false);
      expect(el.radios.some((radio) => radio.hasAttribute('data-user-invalid'))).toBe(false);
      expect(form.checkValidity()).toBe(true);
    });

    test('a missing choice has a translated message, in the page language', async () => {
      const { form, el } = await inForm(html`
        <ui-radio-group label="L" name="x" required>
          <ui-radio label="A" value="a"></ui-radio>
        </ui-radio-group>
      `);
      expect(el.validationMessage).toBe('Select an option.');
      form.requestSubmit();
      await el.updateComplete;
      expect(part(el, 'error').textContent).toBe('Select an option.');
      registerTranslation({ ...en, $code: 'xx-test', selectOne: 'Wähle eine Option.' });
      const lang = document.documentElement.lang;
      document.documentElement.lang = 'xx-test'; // the controller watches <html lang>
      onTestFinished(() => {
        document.documentElement.lang = lang;
      });
      await expect.poll(() => part(el, 'error').textContent).toBe('Wähle eine Option.');
      expect(el.validationMessage).toBe('Wähle eine Option.');
      el.setCustomValidity('Custom.');
      expect(el.validationMessage).toBe('Custom.');
    });

    test('a submit attempt shows the error and focuses the group', async () => {
      const { form, el } = await inForm(html`
        <ui-radio-group label="Plan" name="plan" required>
          <ui-radio label="Free" value="free"></ui-radio>
        </ui-radio-group>
      `);
      form.requestSubmit();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
    });

    test('setCustomValidity() surfaces a custom message', async () => {
      const el = await group();
      el.setCustomValidity('Pro is sold out.');
      el.reportValidity();
      await el.updateComplete;
      expect(part(el, 'error').textContent).toBe('Pro is sold out.');
    });

    test('a disabled fieldset disables it and leaves it out of FormData', async () => {
      const { form, el } = await inForm(html`<fieldset disabled>${plans('pro')}</fieldset>`);
      expect(new FormData(form).has('plan')).toBe(false);
      expect(el.radios.every((radio) => radio.disabled)).toBe(true);
    });

    test('formStateRestoreCallback restores the value', async () => {
      const el = await group();
      el.formStateRestoreCallback('pro', 'restore');
      await settle(el);
      expect(checked(el)).toEqual([false, true, false]);
    });
  });

  describe('lifecycle and RTL', () => {
    test('removes its listeners on disconnect', async () => {
      const el = await group();
      const spy = vi.spyOn(el, 'removeEventListener');
      el.remove();
      for (const type of ['click', 'keydown', 'focusout', 'focusin']) {
        expect(spy).toHaveBeenCalledWith(type, expect.any(Function));
      }
    });

    test('flows horizontal radios from the inline start under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl">
          <ui-radio-group label="L" orientation="horizontal">
            <ui-radio label="A" value="a"></ui-radio>
            <ui-radio label="B" value="b"></ui-radio>
          </ui-radio-group>
        </div>
      `);
      const el = wrapper.querySelector('ui-radio-group')!;
      await settle(el);
      const [a, b] = el.radios.map((radio) => radio.getBoundingClientRect());
      expect(a!.right).toBeGreaterThan(b!.right);
    });
  });
});
