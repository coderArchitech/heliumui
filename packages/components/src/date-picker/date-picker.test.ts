// Browser tests for ui-date-picker (TDD §10, §11, §12, §17, §20, §21): typed entry in the
// locale's order, the calendar popover and its keys, user-only events, validation, form
// association, focus handling and RTL placement.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { today, toISODate } from '@heliumui/core/date';
import './define.js';
import { UiDatePicker, datePickerKeyboard } from './date-picker.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const control = (el: UiDatePicker) => part(el, 'control') as HTMLInputElement;
const toggle = (el: UiDatePicker) => el.shadowRoot!.querySelector<HTMLButtonElement>('.toggle')!;
const cell = (el: UiDatePicker, iso: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`td[data-date="${iso}"]`)!;
const isOpen = (el: UiDatePicker) => part(el, 'panel').matches(':popover-open');

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}
const activeDate = () => (active() as HTMLElement | null)?.dataset?.date;

const field = (value = '') => html`
  <ui-date-picker label="Start" name="start" hint="The first day" value=${value}></ui-date-picker>
`;

async function picker(template = field()) {
  const el = await fixture<UiDatePicker>(template);
  await el.updateComplete;
  return el;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-date-picker')!;
  await el.updateComplete;
  return { form, el };
}

/** Records events the element fires, in order. */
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

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('lang');
});

describe('ui-date-picker', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults', async () => {
      const el = await picker(html`<ui-date-picker label="Start"></ui-date-picker>`);
      expect(customElements.get('ui-date-picker')).toBe(UiDatePicker);
      expect(el.value).toBe('');
      expect(el.open).toBe(false);
      expect(el.size).toBe('md');
      expect(isOpen(el)).toBe(false);
      expect(part(el, 'hint').hidden).toBe(true);
      expect(part(el, 'error').getAttribute('aria-live')).toBe('polite');
      expect(part(el, 'panel').getAttribute('popover')).toBe('auto');
      expect(control(el).placeholder).toBe('MM/DD/YYYY');
    });

    test('is a textbox named by its label, with a button that opens a dialog', async () => {
      await picker();
      const box = page.getByRole('textbox', { name: 'Start' });
      await expect.element(box).toHaveAccessibleDescription('The first day');
      const button = page.getByRole('button', { name: 'Choose date' });
      await expect.element(button).toHaveAttribute('aria-haspopup', 'dialog');
      await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    });

    test('shows the value in the locale pattern', async () => {
      const el = await picker(field('2026-11-26'));
      expect(control(el).value).toBe('11/26/2026');
      el.lang = 'de'; // lang on the element is read on the next update (TDD §17)
      el.requestUpdate();
      await el.updateComplete;
      expect(control(el).value).toBe('26.11.2026');
      expect(control(el).placeholder).toBe('DD.MM.YYYY');
    });

    test('focus() focuses the text input', async () => {
      const el = await picker();
      el.focus();
      expect(active()).toBe(control(el));
    });

    test('warns without a label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await picker(html`<ui-date-picker></ui-date-picker>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a label'));
    });
  });

  describe('typing', () => {
    test('Enter reads the typed date and fires input and change once', async () => {
      const el = await picker();
      const log = record(el);
      await userEvent.type(control(el), '11/26/2026');
      expect(el.value).toBe(''); // not read while typing
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('2026-11-26');
      expect(log).toEqual(['input', 'change']);
      await el.updateComplete;
      expect(control(el).value).toBe('11/26/2026');
    });

    test('leaving the field reads the date in the locale order and reformats it', async () => {
      const el = await picker(html`<ui-date-picker label="Start" lang="de"></ui-date-picker>`);
      await userEvent.type(control(el), '3.7.26');
      await userEvent.tab();
      expect(el.value).toBe('2026-07-03');
      await el.updateComplete;
      expect(control(el).value).toBe('03.07.2026');
    });

    test('text that is not a date clears the value, keeps the text and shows an error', async () => {
      const el = await picker(field('2026-11-26'));
      const log = record(el);
      await userEvent.clear(control(el));
      await userEvent.type(control(el), '31/31/2026');
      await userEvent.tab();
      expect(el.value).toBe('');
      expect(log).toEqual(['input', 'change']);
      await el.updateComplete;
      expect(control(el).value).toBe('31/31/2026');
      expect(el.validity.customError).toBe(true);
      await expect.element(part(el, 'error')).toHaveTextContent('Enter a valid date.');
      expect(control(el).getAttribute('aria-invalid')).toBe('true');
    });

    test('clearing the text clears the value', async () => {
      const el = await picker(field('2026-11-26'));
      await userEvent.clear(control(el));
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('');
    });

    test('setting value from code fires nothing and replaces typed text', async () => {
      const el = await picker();
      const log = record(el);
      await userEvent.type(control(el), '1/2/2026');
      el.value = '2026-12-24';
      await el.updateComplete;
      expect(control(el).value).toBe('12/24/2026');
      await userEvent.keyboard('{Enter}');
      await userEvent.click(document.body);
      expect(el.value).toBe('2026-12-24');
      expect(log).toEqual([]);
    });

    test('reset clears typed text that was not read', async () => {
      const { form, el } = await inForm(field('2026-11-26'));
      await userEvent.clear(control(el));
      await userEvent.type(control(el), 'nonsense');
      form.reset();
      await el.updateComplete;
      expect(control(el).value).toBe('11/26/2026');
      expect(el.validity.valid).toBe(true);
    });
  });

  describe('calendar', () => {
    test('the button opens the calendar on the value and focuses that day', async () => {
      const el = await picker(field('2026-11-26'));
      const log = record(el);
      await userEvent.click(toggle(el));
      expect(isOpen(el)).toBe(true);
      expect(el.open).toBe(true);
      expect(el.matches(':state(open)')).toBe(true);
      expect(log).toEqual(['ui-open']);
      await el.updateComplete;
      expect(activeDate()).toBe('2026-11-26');
      await expect.element(page.getByRole('dialog', { name: 'Choose date' })).toBeVisible();
      await expect
        .element(page.getByRole('button', { name: 'Choose date' }))
        .toHaveAttribute('aria-expanded', 'true');
    });

    test('opens on today when empty', async () => {
      const el = await picker();
      await userEvent.click(toggle(el));
      await el.updateComplete;
      expect(activeDate()).toBe(toISODate(today()));
    });

    test('picking a day sets the value, closes and returns focus to the button', async () => {
      const el = await picker(field('2026-11-26'));
      await userEvent.click(toggle(el));
      const log = record(el);
      await userEvent.click(cell(el, '2026-11-10'));
      expect(el.value).toBe('2026-11-10');
      expect(log).toEqual(['input', 'change', 'ui-close:select']);
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(toggle(el));
      await el.updateComplete;
      expect(control(el).value).toBe('11/10/2026');
    });

    test('ArrowDown in the field opens; Escape closes and returns focus to the field', async () => {
      const el = await picker(field('2026-11-26'));
      control(el).focus();
      const log = record(el);
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      expect(activeDate()).toBe('2026-11-26');
      await userEvent.keyboard('{ArrowRight}{Escape}');
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(control(el));
      expect(el.value).toBe('2026-11-26');
      expect(log).toEqual(['ui-open', 'ui-close:light-dismiss']);
    });

    test('the button closes an open calendar; cancelling ui-close keeps it open', async () => {
      const el = await picker(field('2026-11-26'));
      el.addEventListener('ui-close', (e) => e.preventDefault(), { once: true });
      toggle(el).focus();
      await userEvent.keyboard('{Enter}');
      expect(isOpen(el)).toBe(true);
      toggle(el).focus();
      await userEvent.keyboard('{Enter}'); // cancelled
      expect(isOpen(el)).toBe(true);
      toggle(el).focus();
      await userEvent.keyboard('{Enter}');
      expect(isOpen(el)).toBe(false);
    });

    test('tabbing out of the calendar closes it', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>${field('2026-11-26')}<button>After</button></div>
      `);
      const el = wrapper.querySelector('ui-date-picker')!;
      await el.updateComplete;
      const log = record(el);
      await userEvent.click(toggle(el));
      await el.updateComplete;
      await userEvent.tab();
      expect(isOpen(el)).toBe(false);
      expect(log).toEqual(['ui-open', 'ui-close:blur']);
    });

    test('open set from code shows the calendar without events or focus', async () => {
      const el = await picker(field('2026-11-26'));
      const log = record(el);
      el.open = true;
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      expect(active()).toBe(document.body);
      el.hide();
      await el.updateComplete;
      expect(isOpen(el)).toBe(false);
      el.show();
      expect(isOpen(el)).toBe(true);
      expect(log).toEqual([]);
    });

    test('every key in the map acts', async () => {
      const el = await picker(field('2026-11-26'));
      await testKeyboardMap(el, datePickerKeyboard, {
        events: ['ui-open', 'ui-close'],
        setup: async ({ action }) => {
          el.hide();
          el.value = '';
          await el.updateComplete;
          el.value = '2026-11-26';
          await el.updateComplete;
          control(el).focus();
          if (action.startsWith('Calendar')) {
            await userEvent.keyboard('{ArrowDown}');
            await el.updateComplete;
            expect(activeDate()).toBe('2026-11-26');
          } else {
            await userEvent.clear(control(el));
            await userEvent.type(control(el), '12/1/2026');
          }
        },
        expect: {
          Enter: async ({ action }) => {
            if (action.startsWith('Field')) expect(el.value).toBe('2026-12-01');
            else expect([el.open, el.value]).toEqual([false, '2026-11-26']);
          },
          ' ': () => expect([el.open, el.value]).toEqual([false, '2026-11-26']),
          ArrowDown: async ({ action }) => {
            await el.updateComplete;
            if (action.startsWith('Field')) {
              expect(el.open).toBe(true);
              expect(activeDate()).toBe('2026-12-01'); // the typed date was read first
            } else expect(activeDate()).toBe('2026-12-03');
          },
          ArrowRight: () => expect(activeDate()).toBe('2026-11-27'),
          ArrowLeft: () => expect(activeDate()).toBe('2026-11-25'),
          ArrowUp: () => expect(activeDate()).toBe('2026-11-19'),
          PageDown: () => expect(activeDate()).toBe('2026-12-26'),
          PageUp: () => expect(activeDate()).toBe('2026-10-26'),
          'Shift+PageDown': () => expect(activeDate()).toBe('2027-11-26'),
          'Shift+PageUp': () => expect(activeDate()).toBe('2025-11-26'),
          Escape: () => {
            expect(el.open).toBe(false);
            expect(active()).toBe(control(el));
          },
        },
      });
    });

    test('ArrowLeft and ArrowRight swap in RTL', async () => {
      const el = await picker(html`
        <ui-date-picker dir="rtl" label="Start" value="2026-11-26"></ui-date-picker>
      `);
      control(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      await userEvent.keyboard('{ArrowLeft}');
      expect(activeDate()).toBe('2026-11-27');
    });

    test('in RTL the calendar opens below the field, aligned to its right edge', async () => {
      const el = await picker(html`
        <ui-date-picker
          dir="rtl"
          label="Start"
          value="2026-11-26"
          style="inline-size: 30rem; margin-inline-start: 10rem"
        ></ui-date-picker>
      `);
      await userEvent.click(toggle(el));
      const f = part(el, 'field').getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.right - f.right), JSON.stringify({ f, p })).toBeLessThan(3);
      expect(p.top).toBeGreaterThanOrEqual(f.bottom - 1);
      expect(p.top - f.bottom).toBeLessThan(12);
    });

    test('in LTR the calendar opens below the field, aligned to its left edge', async () => {
      const el = await picker(field('2026-11-26'));
      await userEvent.click(toggle(el));
      const f = part(el, 'field').getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.left - f.left)).toBeLessThan(3);
      expect(p.top - f.bottom).toBeLessThan(12);
    });
  });

  describe('focus', () => {
    test('a re-render while the calendar is open does not take focus from the text input', async () => {
      const el = await picker(field('2026-11-26'));
      el.show();
      control(el).focus();
      await userEvent.type(control(el), '{Backspace}7'); // 11/26/2027 moves the calendar
      await el.updateComplete;
      await new Promise(requestAnimationFrame);
      expect(active()).toBe(control(el));
      expect(el.shadowRoot!.querySelector('.title')!.textContent!.trim()).toBe('November 2027');
      el.value = '2026-01-05';
      await el.updateComplete;
      await new Promise(requestAnimationFrame);
      expect(active()).toBe(control(el));
    });

    test('typing in the field never moves focus into the calendar', async () => {
      const el = await picker();
      await userEvent.click(control(el));
      await userEvent.type(control(el), '12/24/2026');
      await el.updateComplete;
      await new Promise(requestAnimationFrame);
      expect(active()).toBe(control(el));
    });
  });

  describe('limits and unavailable dates', () => {
    test('min and max: days out of range cannot be picked; typed ones are invalid', async () => {
      const { el } = await inForm(html`
        <ui-date-picker
          label="Start"
          min="2026-11-05"
          max="2026-11-20"
          value="2026-11-10"
        ></ui-date-picker>
      `);
      await userEvent.click(toggle(el));
      expect(cell(el, '2026-11-21').getAttribute('aria-disabled')).toBe('true');
      await userEvent.click(cell(el, '2026-11-21'), { force: true });
      expect(el.value).toBe('2026-11-10');
      await userEvent.keyboard('{Escape}');
      await userEvent.clear(control(el));
      await userEvent.type(control(el), '11/30/2026{Enter}');
      expect(el.value).toBe('2026-11-30');
      expect(el.validity.rangeOverflow).toBe(true);
      await userEvent.clear(control(el));
      await userEvent.type(control(el), '11/01/2026{Enter}');
      expect(el.validity.rangeUnderflow).toBe(true);
    });

    test('isDateDisabled: unavailable in the calendar and invalid when typed', async () => {
      const el = await picker(field('2026-11-26'));
      el.isDateDisabled = (iso) => iso === '2026-11-27';
      await el.updateComplete;
      await userEvent.click(toggle(el));
      expect(cell(el, '2026-11-27').getAttribute('aria-disabled')).toBe('true');
      await userEvent.keyboard('{ArrowRight}{Enter}');
      expect(el.value).toBe('2026-11-26');
      expect(isOpen(el)).toBe(true);
      await userEvent.keyboard('{Escape}');
      await userEvent.clear(control(el));
      await userEvent.type(control(el), '11/27/2026');
      await userEvent.tab();
      expect(el.validity.customError).toBe(true);
      await expect.element(part(el, 'error')).toHaveTextContent('This date is not available.');
    });

    test('readonly: the calendar does not open and the text cannot change', async () => {
      const el = await picker(html`
        <ui-date-picker label="Start" readonly value="2026-11-26"></ui-date-picker>
      `);
      expect(toggle(el).disabled).toBe(true);
      expect(control(el).readOnly).toBe(true);
      control(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(isOpen(el)).toBe(false);
      el.open = true;
      await el.updateComplete;
      expect(el.open).toBe(false);
    });
  });

  describe('forms', () => {
    test('submits the ISO value under name; reset restores the value attribute', async () => {
      const { form, el } = await inForm(field('2026-11-26'));
      expect(new FormData(form).get('start')).toBe('2026-11-26');
      await userEvent.click(toggle(el));
      await userEvent.click(cell(el, '2026-11-03'));
      expect(new FormData(form).get('start')).toBe('2026-11-03');
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('2026-11-26');
      expect(control(el).value).toBe('11/26/2026');
    });

    test('required: invalid when empty, error only after a submit attempt', async () => {
      const { form, el } = await inForm(html`
        <ui-date-picker label="Start" name="start" required></ui-date-picker>
      `);
      expect(el.validity.valueMissing).toBe(true);
      expect(part(el, 'error').textContent).toBe('');
      expect(el.matches(':state(user-invalid)')).toBe(false);
      expect(form.checkValidity()).toBe(false);
      form.requestSubmit();
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(el.hasAttribute('data-user-invalid')).toBe(true);
      expect(part(el, 'error').textContent).not.toBe('');
      await expect
        .element(page.getByRole('textbox', { name: 'Start' }))
        .toHaveAttribute('aria-required', 'true');
    });

    test('setCustomValidity surfaces the message', async () => {
      const { form, el } = await inForm(field('2026-11-26'));
      el.setCustomValidity('Pick a later day');
      form.requestSubmit();
      await el.updateComplete;
      await expect.element(part(el, 'error')).toHaveTextContent('Pick a later day');
    });

    test('a disabled fieldset disables the field and drops it from FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><fieldset disabled>${field('2026-11-26')}</fieldset></form>
      `);
      const el = form.querySelector('ui-date-picker')!;
      await el.updateComplete;
      expect(control(el).disabled).toBe(true);
      expect(toggle(el).disabled).toBe(true);
      expect(new FormData(form).has('start')).toBe(false);
    });
  });

  test('shrinks to a narrow grid column instead of overflowing it (WCAG 1.4.10)', async () => {
    const root = await fixture<HTMLDivElement>(
      html`<div style="display: grid; inline-size: 160px">
        <ui-date-picker label="Start"></ui-date-picker>
      </div>`,
    );
    const el = root.querySelector<UiDatePicker>('ui-date-picker')!;
    await el.updateComplete;
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(160);
  });
});
