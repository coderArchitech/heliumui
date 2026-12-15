// Browser tests for ui-relative-time (TDD §17, §21): Intl.RelativeTimeFormat in the nearest
// `lang`, unit choice, plain dates as whole days, and a timer that runs only while connected.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import './define.js';
import { UiRelativeTime } from './define.js';

const NOW = Date.UTC(2026, 11, 15, 12, 0, 0);
const text = (el: HTMLElement) => el.shadowRoot!.textContent!.trim();
const iso = (ms: number) => new Date(NOW + ms).toISOString();

async function rt(date: string, attrs = '') {
  const el = await fixture<UiRelativeTime>(
    html`<ui-relative-time lang="en" date=${date}></ui-relative-time>`,
  );
  for (const attr of attrs.match(/[\w-]+="[^"]*"/g) ?? []) {
    const [name, value] = attr.split('=');
    el.setAttribute(name!, value!.slice(1, -1));
  }
  await el.updateComplete;
  return el;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ui-relative-time', () => {
  test('defines the tag; picks the largest fitting unit', async () => {
    const el = await rt(iso(-3 * 60_000));
    expect(customElements.get('ui-relative-time')).toBe(UiRelativeTime);
    expect(el.format).toBe('long');
    expect(el.numeric).toBe('auto');
    expect(text(el)).toBe('3 minutes ago');
    expect(el.shadowRoot!.querySelector('time')!.getAttribute('datetime')).toBe(iso(-3 * 60_000));
    const cases: [number, string][] = [
      [0, 'now'],
      [-20_000, '20 seconds ago'],
      [2 * 3_600_000, 'in 2 hours'],
      [-26 * 3_600_000, 'yesterday'],
      [15 * 86_400_000, 'in 2 weeks'],
      [-70 * 86_400_000, '2 months ago'],
      [800 * 86_400_000, 'in 2 years'],
    ];
    for (const [ms, expected] of cases) {
      el.date = iso(ms);
      await el.updateComplete;
      expect(text(el)).toBe(expected);
    }
  });

  test('format, numeric and lang options', async () => {
    const el = await rt(iso(-86_400_000), 'numeric="always"');
    expect(text(el)).toBe('1 day ago');
    el.date = iso(-3 * 60_000);
    el.format = 'short';
    await el.updateComplete;
    expect(text(el)).toBe('3 min. ago');
    el.lang = 'de';
    el.format = 'long';
    await el.updateComplete;
    expect(text(el)).toBe('vor 3 Minuten');
  });

  test('a plain date counts whole days from today', async () => {
    const el = await rt('2026-12-14');
    expect(text(el)).toBe('yesterday');
    expect(el.shadowRoot!.querySelector('time')!.getAttribute('datetime')).toBe('2026-12-14');
    el.date = '2026-12-18';
    await el.updateComplete;
    expect(text(el)).toBe('in 3 days');
    el.date = '2027-01-15';
    await el.updateComplete;
    expect(text(el)).toBe('next month');
  });

  test('updates on a timer while connected', async () => {
    const el = await rt(iso(-30_000));
    expect(text(el)).toBe('30 seconds ago');
    await vi.advanceTimersByTimeAsync(1_000);
    await el.updateComplete;
    expect(text(el)).toBe('31 seconds ago');
    await vi.advanceTimersByTimeAsync(60_000);
    await el.updateComplete;
    expect(text(el)).toBe('2 minutes ago');
  });

  test('stops the timer on disconnect and catches up on reconnect', async () => {
    const el = await rt(iso(-30_000));
    const parent = el.parentElement!;
    el.remove();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(11 * 60_000);
    expect(text(el)).toBe('30 seconds ago');
    parent.append(el);
    await el.updateComplete;
    expect(text(el)).toBe('11 minutes ago');
    expect(vi.getTimerCount()).toBe(1);
  });

  test('shows nothing, keeps no timer and warns for an unreadable date', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await rt('whenever');
    expect(el.shadowRoot!.querySelector('time')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('cannot read the date'));
    el.date = '';
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('time')).toBeNull();
  });

  test('accepts a Date object', async () => {
    const el = await fixture<UiRelativeTime>(
      html`<ui-relative-time lang="en" .date=${new Date(NOW + 5 * 60_000)}></ui-relative-time>`,
    );
    expect(text(el)).toBe('in 5 minutes');
  });
});
