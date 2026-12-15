// Browser tests for ui-format-number (TDD §17, §21): Intl.NumberFormat in the nearest `lang`
// with options from attributes; nothing for missing or invalid input.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';

import './define.js';
import { UiFormatNumber } from './define.js';

// Some languages group digits with (narrow) no-break spaces.
const text = (el: HTMLElement) =>
  el.shadowRoot!.textContent!.trim().replace(/[\u00a0\u202f]/g, ' ');

afterEach(() => vi.restoreAllMocks());

describe('ui-format-number', () => {
  test('defines the tag and formats a decimal in the language', async () => {
    const el = await fixture<UiFormatNumber>(
      html`<ui-format-number lang="en" value="1234567.891"></ui-format-number>`,
    );
    expect(customElements.get('ui-format-number')).toBe(UiFormatNumber);
    expect(el.type).toBe('decimal');
    expect(text(el)).toBe('1,234,567.891');
    // The language is read on render; a change on the element itself needs a render.
    el.lang = 'de';
    el.requestUpdate();
    await el.updateComplete;
    expect(text(el)).toBe('1.234.567,891');
  });

  test('currency, percent, unit and compact notation', async () => {
    const el = await fixture<UiFormatNumber>(
      html`<ui-format-number
        lang="en-US"
        value="1234.5"
        type="currency"
        currency="EUR"
      ></ui-format-number>`,
    );
    expect(text(el)).toBe('€1,234.50');
    el.currencyDisplay = 'code';
    await el.updateComplete;
    expect(text(el)).toBe('EUR 1,234.50');
    el.type = 'percent';
    el.value = 0.256;
    el.maximumFractionDigits = 1;
    await el.updateComplete;
    expect(text(el)).toBe('25.6%');
    el.type = 'unit';
    el.unit = 'kilobyte';
    el.unitDisplay = 'long';
    el.value = 12;
    await el.updateComplete;
    expect(text(el)).toBe('12 kilobytes');
    el.type = 'decimal';
    el.notation = 'compact';
    el.value = 1_250_000;
    await el.updateComplete;
    expect(text(el)).toBe('1.3M');
  });

  test('grouping, digits and sign options', async () => {
    const el = await fixture<UiFormatNumber>(
      html`<ui-format-number
        lang="en"
        value="1234.5"
        no-grouping
        minimum-fraction-digits="2"
        minimum-integer-digits="6"
        sign-display="always"
      ></ui-format-number>`,
    );
    expect(text(el)).toBe('+001234.50');
  });

  test('shows nothing for a missing or invalid value, and warns for invalid options', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await fixture<UiFormatNumber>(html`<ui-format-number></ui-format-number>`);
    expect(text(el)).toBe('');
    el.setAttribute('value', 'abc');
    await el.updateComplete;
    expect(text(el)).toBe('');
    el.value = 5;
    el.type = 'currency';
    await el.updateComplete;
    expect(text(el)).toBe('');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-format-number>'));
  });
});
