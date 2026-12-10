// Browser tests for ui-calendar (TDD §12, §17, §20, §21): APG date grid semantics, the
// keyboard map, limits and unavailable days, user-only events, localisation and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { today, toISODate } from '@heliumui/core/date';
import './define.js';
import { UiCalendar, calendarKeyboard } from './calendar.js';

const shadow = (el: HTMLElement) => el.shadowRoot!;
const cell = (el: UiCalendar, iso: string) =>
  shadow(el).querySelector<HTMLElement>(`td[data-date="${iso}"]`)!;
const tabbable = (el: UiCalendar) =>
  [...shadow(el).querySelectorAll<HTMLElement>('td[tabindex="0"]')].map((td) => td.dataset.date);
const titles = (el: UiCalendar) =>
  [...shadow(el).querySelectorAll('.title')].map((t) => t.textContent!.trim());
const nav = (el: UiCalendar, which: 0 | 1) =>
  shadow(el).querySelectorAll<HTMLButtonElement>('.nav')[which]!;

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const activeDate = () => (active() as HTMLElement | null)?.dataset.date;

async function calendar(template = html`<ui-calendar value="2026-11-26"></ui-calendar>`) {
  const el = await fixture<UiCalendar>(template);
  await el.updateComplete;
  return el;
}

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('lang');
});

describe('ui-calendar', () => {
  describe('rendering and semantics', () => {
    test('defines the tag with the documented defaults', async () => {
      const el = await calendar(html`<ui-calendar></ui-calendar>`);
      expect(customElements.get('ui-calendar')).toBe(UiCalendar);
      expect(el.value).toBe('');
      expect(el.disabled).toBe(false);
      expect(el.readonly).toBe(false);
      // Opens on today's month, today tabbable and marked as the current date.
      const now = toISODate(today());
      expect(tabbable(el)).toEqual([now]);
      expect(cell(el, now).getAttribute('aria-current')).toBe('date');
      expect(shadow(el).querySelector('[part="label"]')!.hasAttribute('hidden')).toBe(true);
    });

    test('is a grid named by the month title, with a full date as each day name', async () => {
      const el = await calendar();
      await expect.element(page.getByRole('grid', { name: 'November 2026' })).toBeVisible();
      const day = page.getByRole('gridcell', { name: 'Thursday, November 26, 2026' });
      await expect.element(day).toHaveAttribute('aria-selected', 'true');
      await expect.element(day).toHaveAttribute('tabindex', '0');
      // Six weeks always, so the height does not jump between months; days of other months are empty.
      const rows = shadow(el).querySelectorAll('tbody tr');
      expect(rows).toHaveLength(6);
      expect(shadow(el).querySelectorAll('td[data-date]')).toHaveLength(30);
      expect(shadow(el).querySelectorAll('[aria-selected]')).toHaveLength(1);
      expect(shadow(el).querySelectorAll('th[abbr]')[0]!.getAttribute('scope')).toBe('col');
    });

    test('the label names a group around the grid', async () => {
      await calendar(html`<ui-calendar label="Delivery day" value="2026-11-26"></ui-calendar>`);
      await expect.element(page.getByRole('group', { name: 'Delivery day' })).toBeVisible();
    });

    test('previous and next month buttons are named by the localiser', async () => {
      await calendar();
      await expect.element(page.getByRole('button', { name: 'Previous month' })).toBeVisible();
      await expect.element(page.getByRole('button', { name: 'Next month' })).toBeVisible();
    });
  });

  describe('picking', () => {
    test('a click picks the day and fires a bubbling, composed ui-change', async () => {
      const el = await calendar();
      const spy = vi.fn((e: CustomEvent) => [e.detail, e.bubbles, e.composed, e.cancelable]);
      document.addEventListener('ui-change', spy as never);
      await userEvent.click(cell(el, '2026-11-10'));
      document.removeEventListener('ui-change', spy as never);
      expect(spy).toHaveReturnedWith([{ value: '2026-11-10' }, true, true, true]);
      expect(el.value).toBe('2026-11-10');
      await el.updateComplete;
      expect(cell(el, '2026-11-10').getAttribute('aria-selected')).toBe('true');
      expect(cell(el, '2026-11-26').hasAttribute('aria-selected')).toBe(false);
    });

    test('cancelling ui-change keeps the value', async () => {
      const el = await calendar();
      el.addEventListener('ui-change', (e) => e.preventDefault());
      await userEvent.click(cell(el, '2026-11-10'));
      expect(el.value).toBe('2026-11-26');
    });

    test('picking the selected day again fires nothing', async () => {
      const el = await calendar();
      const spy = vi.fn();
      el.addEventListener('ui-change', spy);
      await userEvent.click(cell(el, '2026-11-26'));
      expect(spy).not.toHaveBeenCalled();
    });

    test('setting value from code fires nothing and shows that month', async () => {
      const el = await calendar();
      const spy = vi.fn();
      el.addEventListener('ui-change', spy);
      el.value = '2027-02-14';
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
      expect(titles(el)).toEqual(['February 2027']);
      expect(tabbable(el)).toEqual(['2027-02-14']);
    });

    test('readonly days can be focused but not picked', async () => {
      const el = await calendar(html`<ui-calendar readonly value="2026-11-26"></ui-calendar>`);
      const spy = vi.fn();
      el.addEventListener('ui-change', spy);
      await userEvent.click(cell(el, '2026-11-10'));
      await userEvent.keyboard('{Enter}');
      expect(spy).not.toHaveBeenCalled();
      expect(el.value).toBe('2026-11-26');
    });

    test('disabled: nothing is tabbable or pickable', async () => {
      const el = await calendar(html`<ui-calendar disabled value="2026-11-26"></ui-calendar>`);
      expect(tabbable(el)).toEqual([]);
      expect(nav(el, 0).disabled).toBe(true);
      expect(shadow(el).querySelector('table')!.getAttribute('aria-disabled')).toBe('true');
      el.focus();
      await el.updateComplete;
      expect(active()).not.toBe(cell(el, '2026-11-26'));
      cell(el, '2026-11-10').click();
      expect(el.value).toBe('2026-11-26');
    });
  });

  describe('keyboard', () => {
    test('every key in the map moves focus or picks', async () => {
      const el = await calendar();
      await testKeyboardMap(el, calendarKeyboard, {
        events: ['ui-change'],
        setup: async () => {
          el.value = '';
          await el.updateComplete;
          el.value = '2026-11-26'; // a new value moves the tabbable day back
          await el.updateComplete;
          el.focus();
          await el.updateComplete;
          expect(activeDate()).toBe('2026-11-26');
        },
        expect: {
          ArrowRight: () => expect(activeDate()).toBe('2026-11-27'),
          ArrowLeft: () => expect(activeDate()).toBe('2026-11-25'),
          ArrowDown: () => expect(activeDate()).toBe('2026-12-03'),
          ArrowUp: () => expect(activeDate()).toBe('2026-11-19'),
          // en-US weeks start on Sunday (Monday where the engine has no week info).
          Home: () => expect(['2026-11-22', '2026-11-23']).toContain(activeDate()),
          End: () => expect(['2026-11-28', '2026-11-29']).toContain(activeDate()),
          PageDown: () => expect(activeDate()).toBe('2026-12-26'),
          PageUp: () => expect(activeDate()).toBe('2026-10-26'),
          'Shift+PageDown': () => expect(activeDate()).toBe('2027-11-26'),
          'Shift+PageUp': () => expect(activeDate()).toBe('2025-11-26'),
          Enter: ({ effects }) => expect(effects.defaultPrevented).toBe(true),
          ' ': ({ effects }) => expect(effects.defaultPrevented).toBe(true),
        },
      });
    });

    test('Enter and Space pick the focused day', async () => {
      const el = await calendar();
      el.focus();
      await el.updateComplete;
      await userEvent.keyboard('{ArrowRight}{Enter}');
      expect(el.value).toBe('2026-11-27');
      await userEvent.keyboard('{ArrowRight} ');
      expect(el.value).toBe('2026-11-28');
    });

    test('moving past the month shows the next month, keeping one tabbable day', async () => {
      const el = await calendar(html`<ui-calendar value="2026-11-30"></ui-calendar>`);
      el.focus();
      await el.updateComplete;
      await userEvent.keyboard('{ArrowRight}');
      expect(titles(el)).toEqual(['December 2026']);
      expect(activeDate()).toBe('2026-12-01');
      expect(tabbable(el)).toEqual(['2026-12-01']);
    });

    test('ArrowLeft and ArrowRight swap in RTL', async () => {
      const el = await calendar(html`<ui-calendar dir="rtl" value="2026-11-26"></ui-calendar>`);
      el.focus();
      await el.updateComplete;
      await userEvent.keyboard('{ArrowLeft}');
      expect(activeDate()).toBe('2026-11-27');
      await userEvent.keyboard('{ArrowRight}{ArrowRight}');
      expect(activeDate()).toBe('2026-11-25');
    });

    test('in RTL the first day of the week is on the right', async () => {
      const el = await calendar(
        html`<ui-calendar dir="rtl" first-day-of-week="1" value="2026-11-26"></ui-calendar>`,
      );
      const monday = cell(el, '2026-11-23').getBoundingClientRect();
      const tuesday = cell(el, '2026-11-24').getBoundingClientRect();
      expect(monday.left).toBeGreaterThan(tuesday.left);
    });

    test('keys stay within min and max', async () => {
      const el = await calendar(
        html`<ui-calendar min="2026-11-20" max="2026-11-28" value="2026-11-26"></ui-calendar>`,
      );
      el.focus();
      await el.updateComplete;
      await userEvent.keyboard('{PageDown}');
      expect(activeDate()).toBe('2026-11-28');
      await userEvent.keyboard('{ArrowUp}');
      expect(activeDate()).toBe('2026-11-21');
      await userEvent.keyboard('{ArrowUp}');
      expect(activeDate()).toBe('2026-11-20');
    });
  });

  describe('limits and unavailable days', () => {
    test('days outside min and max are unavailable and the buttons stop there', async () => {
      const el = await calendar(
        html`<ui-calendar min="2026-11-05" max="2026-11-20" value="2026-11-10"></ui-calendar>`,
      );
      expect(cell(el, '2026-11-04').getAttribute('aria-disabled')).toBe('true');
      expect(cell(el, '2026-11-21').getAttribute('aria-disabled')).toBe('true');
      expect(cell(el, '2026-11-05').hasAttribute('aria-disabled')).toBe(false);
      expect([nav(el, 0).disabled, nav(el, 1).disabled]).toEqual([true, true]);
      await userEvent.click(cell(el, '2026-11-21'), { force: true });
      expect(el.value).toBe('2026-11-10');
    });

    test('isDateDisabled marks days the user cannot pick, by click or key', async () => {
      const el = await calendar();
      const weekend = vi.fn((iso: string) => [0, 6].includes(new Date(`${iso}T00:00`).getDay()));
      el.isDateDisabled = weekend;
      await el.updateComplete;
      expect(weekend).toHaveBeenCalledWith('2026-11-28');
      expect(cell(el, '2026-11-28').getAttribute('aria-disabled')).toBe('true');
      await userEvent.click(cell(el, '2026-11-28'), { force: true });
      expect(el.value).toBe('2026-11-26');
      // Still focusable, as APG allows, but Enter does nothing.
      el.focus();
      await el.updateComplete;
      await userEvent.keyboard('{ArrowRight}{ArrowRight}{Enter}');
      expect(activeDate()).toBe('2026-11-28');
      expect(el.value).toBe('2026-11-26');
    });
  });

  describe('month buttons and focus', () => {
    test('the month buttons change the month and keep focus on the button', async () => {
      const el = await calendar();
      await userEvent.click(nav(el, 1));
      expect(titles(el)).toEqual(['December 2026']);
      expect(tabbable(el)).toEqual(['2026-12-26']);
      expect(active()).toBe(nav(el, 1));
      await userEvent.click(nav(el, 0));
      await userEvent.click(nav(el, 0));
      expect(titles(el)).toEqual(['October 2026']);
      expect(active()).toBe(nav(el, 0));
    });

    test('Tab reaches the buttons, then the one tabbable day', async () => {
      const el = await calendar();
      nav(el, 0).focus();
      await userEvent.tab();
      expect(active()).toBe(nav(el, 1));
      await userEvent.tab();
      expect(activeDate()).toBe('2026-11-26');
    });

    test('a re-render does not take focus from a control outside the grid', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div><input aria-label="Other" /><ui-calendar value="2026-11-26"></ui-calendar></div>
      `);
      const el = wrapper.querySelector('ui-calendar')!;
      const input = wrapper.querySelector('input')!;
      input.focus();
      el.value = '2026-12-24';
      await el.updateComplete;
      el.requestUpdate();
      await el.updateComplete;
      await new Promise(requestAnimationFrame);
      expect(document.activeElement).toBe(input);
    });
  });

  describe('localisation', () => {
    test('month and weekday names, and the first day of the week, follow lang', async () => {
      const el = await calendar(html`<ui-calendar lang="de" value="2026-11-26"></ui-calendar>`);
      expect(titles(el)).toEqual(['November 2026']);
      const heads = [...shadow(el).querySelectorAll('th')].map((th) => th.getAttribute('abbr'));
      expect(heads[0]).toBe('Montag');
      await expect
        .element(page.getByRole('gridcell', { name: 'Donnerstag, 26. November 2026' }))
        .toBeVisible();
    });

    test('first-day-of-week overrides the locale', async () => {
      const el = await calendar(
        html`<ui-calendar lang="de" first-day-of-week="0" value="2026-11-26"></ui-calendar>`,
      );
      expect(shadow(el).querySelector('th')!.getAttribute('abbr')).toBe('Sonntag');
      el.firstDayOfWeek = 9; // out of range: the locale's day
      await el.updateComplete;
      expect(shadow(el).querySelector('th')!.getAttribute('abbr')).toBe('Montag');
    });

    test('re-renders when <html lang> changes', async () => {
      const el = await calendar();
      document.documentElement.lang = 'fr';
      await new Promise(requestAnimationFrame);
      await el.updateComplete;
      expect(titles(el)).toEqual(['novembre 2026']);
    });
  });
});
