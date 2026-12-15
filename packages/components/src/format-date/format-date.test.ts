// Browser tests for ui-format-date (TDD §17, §21): Intl.DateTimeFormat in the nearest `lang`,
// options from attributes, plain dates without time-zone shifts, `<time datetime>`, invalid input.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';

import './define.js';
import { UiFormatDate } from './define.js';

const text = (el: HTMLElement) => el.shadowRoot!.textContent!.trim();
const time = (el: HTMLElement) => el.shadowRoot!.querySelector('time');

afterEach(() => vi.restoreAllMocks());

describe('ui-format-date', () => {
  test('defines the tag; with no options it shows the medium date', async () => {
    const el = await fixture<UiFormatDate>(
      html`<ui-format-date lang="en-US" date="2026-12-15"></ui-format-date>`,
    );
    expect(customElements.get('ui-format-date')).toBe(UiFormatDate);
    expect(text(el)).toBe('Dec 15, 2026');
    expect(time(el)!.getAttribute('datetime')).toBe('2026-12-15');
  });

  test('a plain date is the same calendar day in every time zone', async () => {
    const el = await fixture<UiFormatDate>(
      html`<ui-format-date
        lang="en-US"
        date="2026-01-01"
        time-zone="Pacific/Honolulu"
        date-style="full"
      ></ui-format-date>`,
    );
    expect(text(el)).toBe('Thursday, January 1, 2026');
  });

  test('options come from attributes; times use time-zone and hour-format', async () => {
    const el = await fixture<UiFormatDate>(
      html`<ui-format-date
        lang="en-GB"
        date="2026-12-15T09:05:00Z"
        weekday="long"
        day="numeric"
        month="long"
        hour="2-digit"
        minute="2-digit"
        time-zone="UTC"
        hour-format="12"
      ></ui-format-date>`,
    );
    expect(text(el)).toBe('Tuesday 15 December at 09:05 am');
    expect(time(el)!.getAttribute('datetime')).toBe('2026-12-15T09:05:00.000Z');
    el.removeAttribute('weekday');
    el.removeAttribute('hour-format');
    el.timeStyle = undefined;
    el.month = undefined;
    el.day = undefined;
    el.hour = undefined;
    el.minute = undefined;
    el.dateStyle = 'short';
    el.timeStyle = 'short';
    await el.updateComplete;
    expect(text(el)).toBe('15/12/2026, 09:05');
  });

  test('follows the nearest lang, and <html lang> changes', async () => {
    const root = await fixture<HTMLDivElement>(
      html`<div lang="de">
        <ui-format-date date="2026-12-15" date-style="long"></ui-format-date>
      </div>`,
    );
    const el = root.querySelector('ui-format-date')!;
    await el.updateComplete;
    expect(text(el)).toBe('15. Dezember 2026');
    root.removeAttribute('lang');
    const before = document.documentElement.lang;
    document.documentElement.lang = 'fr';
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    expect(text(el)).toBe('15 décembre 2026');
    document.documentElement.lang = before;
  });

  test('accepts a Date object', async () => {
    const el = await fixture<UiFormatDate>(
      html`<ui-format-date
        lang="en-US"
        time-zone="UTC"
        .date=${new Date(Date.UTC(2026, 6, 4))}
      ></ui-format-date>`,
    );
    expect(text(el)).toBe('Jul 4, 2026');
  });

  test('shows nothing and warns for an unreadable date or invalid options', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await fixture<UiFormatDate>(html`<ui-format-date date="soon"></ui-format-date>`);
    expect(time(el)).toBeNull();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('cannot read the date "soon"'));
    el.date = '2026-12-15T10:00:00Z';
    el.timeZone = 'Mars/Olympus';
    await el.updateComplete;
    expect(time(el)).toBeNull();
    el.date = '';
    el.timeZone = undefined;
    await el.updateComplete;
    expect(time(el)).toBeNull();
  });
});
