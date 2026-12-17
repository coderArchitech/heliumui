// Browser tests for ui-date-range-picker (TDD §10, §11, §12, §17, §20, §21): typed ranges in the
// locale's order, the two-month calendar with its start/end picks, hover preview and Escape,
// presets, user-only events, validation, form association (two entries), focus and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiDateRangePicker, dateRangePickerKeyboard } from './date-range-picker.js';
import type { DateRangePreset } from './date-range-picker.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;
const control = (el: UiDateRangePicker) => part(el, 'control') as HTMLInputElement;
const toggle = (el: UiDateRangePicker) =>
  el.shadowRoot!.querySelector<HTMLButtonElement>('.toggle')!;
const cell = (el: UiDateRangePicker, iso: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`td[data-date="${iso}"]`)!;
const isOpen = (el: UiDateRangePicker) => part(el, 'panel').matches(':popover-open');
const titles = (el: UiDateRangePicker) =>
  [...el.shadowRoot!.querySelectorAll('.title')].map((t) => t.textContent!.trim());
const marked = (el: UiDateRangePicker, attr: string) =>
  [...el.shadowRoot!.querySelectorAll<HTMLElement>(`td[${attr}]`)].map((td) => td.dataset.date);

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}
const activeDate = () => (active() as HTMLElement | null)?.dataset?.date;

const presets: DateRangePreset[] = [
  { label: 'First week of December', start: '2026-12-01', end: '2026-12-07' },
  { label: 'Christmas', start: '2026-12-24', end: '2026-12-26' },
];

const field = (value = '') => html`
  <ui-date-range-picker label="Stay" name="stay" hint="Check-in to check-out" value=${value}>
  </ui-date-range-picker>
`;

async function picker(template = field()) {
  const el = await fixture<UiDateRangePicker>(template);
  await el.updateComplete;
  return el;
}

async function inForm(content: ReturnType<typeof html>) {
  const form = await fixture<HTMLFormElement>(html`<form>${content}</form>`);
  const el = form.querySelector('ui-date-range-picker')!;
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
});

describe('ui-date-range-picker', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults', async () => {
      const el = await picker(html`<ui-date-range-picker label="Stay"></ui-date-range-picker>`);
      expect(customElements.get('ui-date-range-picker')).toBe(UiDateRangePicker);
      expect(el.value).toBe('');
      expect([el.start, el.end]).toEqual(['', '']);
      expect(el.presets).toEqual([]);
      expect(el.open).toBe(false);
      expect(isOpen(el)).toBe(false);
      expect(part(el, 'presets')).toBeNull();
      expect(control(el).placeholder).toBe('MM/DD/YYYY – MM/DD/YYYY');
    });

    test('is a textbox named by its label, with a button that opens a dialog', async () => {
      await picker();
      await expect.element(page.getByRole('textbox', { name: 'Stay' })).toBeVisible();
      const button = page.getByRole('button', { name: 'Choose date' });
      await expect.element(button).toHaveAttribute('aria-haspopup', 'dialog');
      await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    });

    test('shows the range in the locale pattern and exposes start and end', async () => {
      const el = await picker(field('2026-11-26/2026-12-03'));
      expect(control(el).value).toBe('11/26/2026 – 12/03/2026');
      expect([el.start, el.end]).toEqual(['2026-11-26', '2026-12-03']);
      el.lang = 'de';
      el.requestUpdate();
      await el.updateComplete;
      expect(control(el).value).toBe('26.11.2026 – 03.12.2026');
    });

    test('shows two months side by side, starting with the first day of the range', async () => {
      const el = await picker(field('2026-11-26/2026-12-03'));
      el.show();
      await el.updateComplete;
      expect(titles(el)).toEqual(['November 2026', 'December 2026']);
      expect(el.shadowRoot!.querySelectorAll('[role="grid"]')).toHaveLength(2);
      expect(el.shadowRoot!.querySelectorAll('td[tabindex="0"]')).toHaveLength(1);
    });

    test('marks the first and last days and the days between', async () => {
      const el = await picker(field('2026-11-29/2026-12-02'));
      el.show();
      await el.updateComplete;
      expect(marked(el, 'aria-selected="true"')).toEqual([
        '2026-11-29',
        '2026-11-30',
        '2026-12-01',
        '2026-12-02',
      ]);
      expect(marked(el, 'data-start')).toEqual(['2026-11-29']);
      expect(marked(el, 'data-end')).toEqual(['2026-12-02']);
      expect(marked(el, 'data-range')).toEqual(['2026-11-30', '2026-12-01']);
    });
  });

  describe('typing', () => {
    test('Enter reads the typed range, in either order, and fires input and change once', async () => {
      const el = await picker();
      const log = record(el);
      await userEvent.click(control(el));
      await userEvent.type(control(el), '12/3/2026 - 11/26/2026');
      expect(log).toEqual([]); // a draft until read
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('2026-11-26/2026-12-03');
      await el.updateComplete;
      expect(control(el).value).toBe('11/26/2026 – 12/03/2026');
      expect(log).toEqual(['input', 'change']);
    });

    test('leaving the field reads an ISO interval', async () => {
      const el = await picker();
      await userEvent.click(control(el));
      await userEvent.type(control(el), '2026-01-05/2026-01-09');
      await userEvent.tab();
      expect(el.value).toBe('2026-01-05/2026-01-09');
    });

    test('text that is not a range keeps the text and shows an error', async () => {
      const el = await picker(field('2026-11-26/2026-12-03'));
      await userEvent.click(control(el));
      await userEvent.clear(control(el));
      await userEvent.type(control(el), '11/26/2026');
      await userEvent.tab();
      await el.updateComplete;
      expect(el.value).toBe('');
      expect(control(el).value).toBe('11/26/2026');
      expect(el.validity.customError).toBe(true);
      expect(part(el, 'error').textContent).toBe('Enter a valid date.');
    });

    test('setting value from code fires nothing and replaces typed text', async () => {
      const el = await picker();
      const log = record(el);
      await userEvent.type(control(el), '1/1');
      el.value = '2026-02-01/2026-02-03';
      await el.updateComplete;
      expect(control(el).value).toBe('02/01/2026 – 02/03/2026');
      expect(log).toEqual([]);
    });
  });

  describe('calendar', () => {
    test('two picks set the range, close and return focus to the button', async () => {
      const el = await picker();
      const log = record(el);
      await userEvent.click(toggle(el));
      expect(isOpen(el)).toBe(true);
      const first = activeDate()!; // today
      await userEvent.click(cell(el, first), { force: true });
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      expect(el.value).toBe('');
      expect(marked(el, 'data-start')).toEqual([first]);
      expect(log).toEqual(['ui-open']); // the first pick fires nothing
      const days = [...el.shadowRoot!.querySelectorAll<HTMLElement>('td[data-date]')];
      const second = days[days.findIndex((d) => d.dataset.date === first) + 2]!.dataset.date!;
      await userEvent.click(cell(el, second));
      expect(el.value).toBe(`${first}/${second}`);
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(toggle(el));
      expect(log).toEqual(['ui-open', 'input', 'change', 'ui-close:select']);
    });

    test('a last day before the first makes it the first', async () => {
      const el = await picker(field('2026-11-10/2026-11-12'));
      await userEvent.click(toggle(el));
      await userEvent.click(cell(el, '2026-11-20'));
      await userEvent.click(cell(el, '2026-11-16'));
      expect(el.value).toBe('2026-11-16/2026-11-20');
    });

    test('pointer hover previews the range being chosen', async () => {
      const el = await picker(field('2026-11-10/2026-11-12'));
      await userEvent.click(toggle(el));
      await userEvent.click(cell(el, '2026-11-26'));
      await userEvent.hover(cell(el, '2026-12-01'));
      await el.updateComplete;
      expect(marked(el, 'data-preview')).toEqual([
        '2026-11-27',
        '2026-11-28',
        '2026-11-29',
        '2026-11-30',
        '2026-12-01',
      ]);
      expect(marked(el, 'data-range')).toEqual([]); // the old range is not shown meanwhile
    });

    test('a pointer resting over the calendar does not override the keyboard preview', async () => {
      const el = await picker(field('2026-11-26/2026-11-27'));
      control(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      await userEvent.keyboard('{Enter}{ArrowDown}');
      await el.updateComplete;
      // Firefox fires pointerover (but no pointermove) when the days re-render under a
      // pointer that has not moved, as a previous test or a parked mouse leaves it.
      cell(el, '2026-12-01').dispatchEvent(
        new PointerEvent('pointerover', { bubbles: true, composed: true }),
      );
      await el.updateComplete;
      expect(marked(el, 'data-preview')).toHaveLength(7);
    });

    test('the keyboard previews too: Enter starts, arrows extend, Enter ends', async () => {
      const el = await picker(field('2026-11-26/2026-11-27'));
      const log = record(el, ['input', 'change']);
      control(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      expect(activeDate()).toBe('2026-11-26');
      await userEvent.keyboard('{Enter}{ArrowDown}');
      await el.updateComplete;
      expect(marked(el, 'data-preview')).toHaveLength(7);
      expect(log).toEqual([]);
      await userEvent.keyboard('{Enter}');
      expect(el.value).toBe('2026-11-26/2026-12-03');
      expect(active()).toBe(control(el));
      expect(log).toEqual(['input', 'change']);
    });

    test('Escape clears a started range and keeps the calendar open; again closes', async () => {
      const el = await picker(field('2026-11-26/2026-11-27'));
      const log = record(el);
      control(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      await userEvent.keyboard('{Enter}{ArrowRight}');
      await el.updateComplete;
      expect(marked(el, 'data-preview')).toEqual(['2026-11-27']);
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(isOpen(el)).toBe(true);
      expect(marked(el, 'data-preview')).toEqual([]);
      expect(marked(el, 'data-range')).toEqual([]);
      expect(marked(el, 'data-start')).toEqual(['2026-11-26']); // the value shows again
      expect(activeDate()).toBe('2026-11-27'); // focus stays in the grid
      await userEvent.keyboard('{Escape}');
      expect(isOpen(el)).toBe(false);
      expect(active()).toBe(control(el));
      expect(el.value).toBe('2026-11-26/2026-11-27');
      expect(log).toEqual(['ui-open', 'ui-close:light-dismiss']);
    });

    test('closing the calendar drops a started range', async () => {
      const el = await picker();
      await userEvent.click(toggle(el));
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;
      expect(marked(el, 'data-start')).toHaveLength(1);
      el.hide();
      await el.updateComplete;
      el.show();
      await el.updateComplete;
      expect(marked(el, 'data-start')).toEqual([]);
    });

    test('the next button shows the following month after both', async () => {
      const el = await picker(field('2026-11-26/2026-12-03'));
      await userEvent.click(toggle(el));
      const next = el.shadowRoot!.querySelectorAll<HTMLButtonElement>('.nav')[1]!;
      await userEvent.click(next);
      expect(titles(el)).toEqual(['December 2026', 'January 2027']);
      expect(el.shadowRoot!.querySelectorAll('.nav')).toHaveLength(2);
    });

    test('every key in the map acts', async () => {
      const el = await picker(field('2026-11-26/2026-11-27'));
      await testKeyboardMap(el, dateRangePickerKeyboard, {
        events: ['ui-open', 'ui-close'],
        setup: async ({ action }) => {
          el.hide();
          el.value = '';
          await el.updateComplete;
          el.value = '2026-11-26/2026-11-27';
          await el.updateComplete;
          control(el).focus();
          if (action.startsWith('Calendar')) {
            await userEvent.keyboard('{ArrowDown}');
            await el.updateComplete;
            expect(activeDate()).toBe('2026-11-26');
            if (action.includes('clear a started range')) await userEvent.keyboard('{Enter}');
          } else {
            await userEvent.clear(control(el));
            await userEvent.type(control(el), '12/1/2026 – 12/5/2026');
          }
        },
        expect: {
          Enter: async ({ action }) => {
            await el.updateComplete;
            if (action.startsWith('Field')) expect(el.value).toBe('2026-12-01/2026-12-05');
            else expect(marked(el, 'data-start')).toEqual(['2026-11-26']); // started
          },
          ' ': async () => {
            await el.updateComplete;
            expect([el.open, el.value]).toEqual([true, '2026-11-26/2026-11-27']);
            expect(marked(el, 'data-range')).toEqual([]);
          },
          ArrowDown: async ({ action }) => {
            await el.updateComplete;
            if (action.startsWith('Field')) {
              expect(el.open).toBe(true);
              expect(activeDate()).toBe('2026-12-01'); // the typed range was read first
            } else expect(activeDate()).toBe('2026-12-03');
          },
          ArrowRight: () => expect(activeDate()).toBe('2026-11-27'),
          ArrowLeft: () => expect(activeDate()).toBe('2026-11-25'),
          ArrowUp: () => expect(activeDate()).toBe('2026-11-19'),
          PageDown: () => expect(activeDate()).toBe('2026-12-26'),
          PageUp: () => expect(activeDate()).toBe('2026-10-26'),
          'Shift+PageDown': () => expect(activeDate()).toBe('2027-11-26'),
          'Shift+PageUp': () => expect(activeDate()).toBe('2025-11-26'),
          Escape: async () => {
            await el.updateComplete;
            expect(el.open).toBe(true); // a started range is cleared first
            expect(marked(el, 'data-preview')).toEqual([]);
          },
        },
      });
    });

    test('ArrowLeft and ArrowRight swap in RTL', async () => {
      const el = await picker(html`
        <ui-date-range-picker dir="rtl" label="Stay" value="2026-11-26/2026-11-27">
        </ui-date-range-picker>
      `);
      control(el).focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;
      await userEvent.keyboard('{ArrowLeft}');
      expect(activeDate()).toBe('2026-11-27');
    });

    test('in RTL the calendar opens below the field, aligned to its right edge', async () => {
      const el = await picker(html`
        <ui-date-range-picker
          dir="rtl"
          label="Stay"
          value="2026-11-26/2026-11-27"
          style="inline-size: 30rem; margin-inline-start: 20rem"
        ></ui-date-range-picker>
      `);
      await userEvent.click(toggle(el));
      const f = part(el, 'field').getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.right - f.right), JSON.stringify({ f, p })).toBeLessThan(3);
      expect(p.top).toBeGreaterThanOrEqual(f.bottom - 1);
      expect(p.top - f.bottom).toBeLessThan(12);
    });

    test('in LTR the calendar opens below the field, aligned to its left edge', async () => {
      const el = await picker(field('2026-11-26/2026-11-27'));
      await userEvent.click(toggle(el));
      const f = part(el, 'field').getBoundingClientRect();
      const p = part(el, 'panel').getBoundingClientRect();
      expect(Math.abs(p.left - f.left)).toBeLessThan(3);
      expect(p.top - f.bottom).toBeLessThan(12);
    });
  });

  describe('presets', () => {
    test('renders a labelled group of buttons; choosing one commits and closes', async () => {
      const el = await picker();
      el.presets = presets;
      const log = record(el);
      await userEvent.click(toggle(el));
      await expect.element(page.getByRole('group', { name: 'Presets' })).toBeVisible();
      await userEvent.click(page.getByRole('button', { name: 'Christmas' }));
      expect(el.value).toBe('2026-12-24/2026-12-26');
      expect(isOpen(el)).toBe(false);
      expect(log).toEqual(['ui-open', 'input', 'change', 'ui-close:select']);
      el.show();
      await el.updateComplete;
      await expect
        .element(page.getByRole('button', { name: 'Christmas' }))
        .toHaveAttribute('aria-pressed', 'true');
      await expect
        .element(page.getByRole('button', { name: 'First week of December' }))
        .toHaveAttribute('aria-pressed', 'false');
    });

    test('choosing the current preset again fires no events', async () => {
      const el = await picker(field('2026-12-24/2026-12-26'));
      el.presets = presets;
      const log = record(el, ['input', 'change']);
      await userEvent.click(toggle(el));
      await userEvent.click(page.getByRole('button', { name: 'Christmas' }));
      expect(log).toEqual([]);
    });
  });

  describe('focus', () => {
    test('a re-render while the calendar is open does not take focus from the text input', async () => {
      const el = await picker(field('2026-11-26/2026-11-27'));
      el.show();
      control(el).focus();
      await userEvent.type(control(el), '{Backspace}8'); // the end year 2028 is typed
      await el.updateComplete;
      await new Promise(requestAnimationFrame);
      expect(active()).toBe(control(el));
      el.value = '2026-01-05/2026-01-06';
      await el.updateComplete;
      await new Promise(requestAnimationFrame);
      expect(active()).toBe(control(el));
      expect(titles(el)).toEqual(['January 2026', 'February 2026']);
    });
  });

  describe('limits and unavailable dates', () => {
    test('min and max: days out of range cannot be picked; typed ones are invalid', async () => {
      const el = await picker(html`
        <ui-date-range-picker
          label="Stay"
          min="2026-11-10"
          max="2026-12-20"
          value="2026-11-26/2026-11-27"
        >
        </ui-date-range-picker>
      `);
      await userEvent.click(toggle(el));
      expect(cell(el, '2026-11-09').getAttribute('aria-disabled')).toBe('true');
      await userEvent.click(cell(el, '2026-11-09'), { force: true });
      await el.updateComplete;
      expect(marked(el, 'data-preview')).toEqual([]);
      el.hide();
      el.value = '2026-11-01/2026-11-12';
      await el.updateComplete;
      expect(el.validity.rangeUnderflow).toBe(true);
      el.value = '2026-12-01/2026-12-24';
      await el.updateComplete;
      expect(el.validity.rangeOverflow).toBe(true);
      el.value = '2026-12-01/2026-12-04';
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
    });

    test('isDateDisabled: a first or last day it rejects is invalid', async () => {
      const el = await picker(field('2026-11-26/2026-11-27'));
      el.isDateDisabled = (iso) => iso === '2026-11-28';
      el.value = '2026-11-25/2026-11-28';
      await el.updateComplete;
      expect(el.validity.customError).toBe(true);
      expect(el.validationMessage).toBe('This date is not available.');
      el.value = '2026-11-27/2026-11-29'; // inside the range is allowed
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
    });
  });

  describe('forms', () => {
    test('submits <name>-start and <name>-end; reset restores the value attribute', async () => {
      const { form, el } = await inForm(field('2026-11-26/2026-12-03'));
      expect([...new FormData(form)]).toEqual([
        ['stay-start', '2026-11-26'],
        ['stay-end', '2026-12-03'],
      ]);
      el.value = '2027-01-01/2027-01-02';
      await el.updateComplete;
      expect(new FormData(form).get('stay-end')).toBe('2027-01-02');
      form.reset();
      await el.updateComplete;
      expect(el.value).toBe('2026-11-26/2026-12-03');
      expect(control(el).value).toBe('11/26/2026 – 12/03/2026');
    });

    test('renames its entries when name is set later (as frameworks do)', async () => {
      const { form, el } = await inForm(html`
        <ui-date-range-picker label="Stay" value="2026-11-26/2026-12-03"></ui-date-range-picker>
      `);
      expect([...new FormData(form)]).toEqual([]);
      el.name = 'trip';
      await el.updateComplete;
      expect([...new FormData(form)]).toEqual([
        ['trip-start', '2026-11-26'],
        ['trip-end', '2026-12-03'],
      ]);
    });

    test('an empty range submits two empty entries, as native date inputs do', async () => {
      const { form } = await inForm(field());
      expect([...new FormData(form)]).toEqual([
        ['stay-start', ''],
        ['stay-end', ''],
      ]);
    });

    test('required: invalid when empty, error only after a submit attempt', async () => {
      const { form, el } = await inForm(html`
        <ui-date-range-picker label="Stay" name="stay" required></ui-date-range-picker>
      `);
      expect(el.validity.valueMissing).toBe(true);
      expect(el.matches(':state(user-invalid)')).toBe(false);
      expect(form.checkValidity()).toBe(false);
      await el.updateComplete;
      expect(el.matches(':state(user-invalid)')).toBe(true);
      expect(control(el).getAttribute('aria-invalid')).toBe('true');
      el.value = '2026-11-26/2026-11-27';
      await el.updateComplete;
      expect(el.validity.valid).toBe(true);
      expect(control(el).getAttribute('aria-invalid')).toBe('false');
    });

    test('restores its state from a JSON pair', async () => {
      const el = await picker();
      el.formStateRestoreCallback('["2026-03-01","2026-03-04"]');
      expect(el.value).toBe('2026-03-01/2026-03-04');
      el.formStateRestoreCallback('["",""]');
      expect(el.value).toBe('');
    });

    test('a disabled fieldset disables the field and drops it from FormData', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form><fieldset disabled>${field('2026-11-26/2026-11-27')}</fieldset></form>
      `);
      const el = form.querySelector('ui-date-range-picker')!;
      await el.updateComplete;
      expect(control(el).disabled).toBe(true);
      expect(toggle(el).disabled).toBe(true);
      expect([...new FormData(form)]).toEqual([]);
    });
  });

  test('shrinks to a narrow grid column instead of overflowing it (WCAG 1.4.10)', async () => {
    const root = await fixture<HTMLDivElement>(
      html`<div style="display: grid; inline-size: 160px">
        <ui-date-range-picker label="Period"></ui-date-range-picker>
      </div>`,
    );
    const el = root.querySelector<UiDateRangePicker>('ui-date-range-picker')!;
    await el.updateComplete;
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(160);
  });
});
