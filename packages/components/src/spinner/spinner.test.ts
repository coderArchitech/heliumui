// Browser tests for ui-spinner (TDD §8, §12, §17, §21): role and name, translated default
// label, sizes, custom properties and the spin animation.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';
import { en, registerTranslation } from '@heliumui/core/localize';

import './define.js';
import { UiSpinner } from './spinner.js';

registerTranslation({ ...en, $code: 'de', loading: 'Wird geladen' });

const bar = (el: UiSpinner) => el.shadowRoot!.querySelector<HTMLElement>('[role="progressbar"]')!;

// Unit tests load no token CSS; give the size tokens values.
const sizes = '--ui-icon-size-sm: 16px; --ui-icon-size-md: 20px; --ui-icon-size-lg: 24px';

afterEach(() => {
  document.documentElement.lang = '';
  vi.restoreAllMocks();
});

describe('ui-spinner', () => {
  describe('rendering', () => {
    test('defines ui-spinner with the documented defaults', async () => {
      const el = await fixture<UiSpinner>(html`<ui-spinner></ui-spinner>`);
      expect(customElements.get('ui-spinner')).toBe(UiSpinner);
      expect(el.size).toBe('md');
      expect(el.label).toBeUndefined();
      expect(el.getAttribute('size')).toBe('md');
      expect(getComputedStyle(el).display).toBe('inline-flex');
    });

    test('draws the core spinner glyph, which rotates', async () => {
      const el = await fixture<UiSpinner>(html`<ui-spinner></ui-spinner>`);
      const glyph = el.shadowRoot!.querySelector<HTMLElement>('[data-spinner]')!;
      expect(glyph.querySelector('svg')).not.toBeNull();
      expect(getComputedStyle(glyph).animationName).toBe('ui-glyph-spin');
      expect(getComputedStyle(glyph).animationIterationCount).toBe('infinite');
    });

    test.each([
      ['sm', 16],
      ['md', 20],
      ['lg', 24],
    ] as const)('size="%s" is %ipx square', async (size, px) => {
      const el = await fixture<UiSpinner>(
        html`<ui-spinner size=${size} style=${sizes}></ui-spinner>`,
      );
      const box = el.shadowRoot!.querySelector('svg')!.getBoundingClientRect();
      expect(box.width).toBe(px);
      expect(box.height).toBe(px);
    });

    test('reflects size and label', async () => {
      const el = await fixture<UiSpinner>(html`<ui-spinner></ui-spinner>`);
      el.size = 'lg';
      el.label = 'Loading invoices';
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe('lg');
      expect(el.getAttribute('label')).toBe('Loading invoices');
    });

    test('public custom properties set size and colour', async () => {
      const el = await fixture<UiSpinner>(
        html`<ui-spinner
          size="sm"
          style=${`${sizes}; --ui-spinner-size: 40px; --ui-spinner-color: rgb(1, 2, 3)`}
        ></ui-spinner>`,
      );
      const svg = el.shadowRoot!.querySelector('svg')!;
      expect(svg.getBoundingClientRect().width).toBe(40);
      expect(getComputedStyle(svg).stroke).toBe('rgb(1, 2, 3)');
    });

    test('follows the text colour by default', async () => {
      const el = await fixture<UiSpinner>(
        html`<ui-spinner style="color: rgb(9, 8, 7)"></ui-spinner>`,
      );
      expect(getComputedStyle(el.shadowRoot!.querySelector('svg')!).stroke).toBe('rgb(9, 8, 7)');
    });
  });

  describe('accessibility', () => {
    test('is an indeterminate progress bar named "Loading"', async () => {
      const el = await fixture<UiSpinner>(html`<ui-spinner></ui-spinner>`);
      await expect.element(page.getByRole('progressbar', { name: 'Loading' })).toBeVisible();
      expect(bar(el).hasAttribute('aria-valuenow')).toBe(false);
    });

    test('label replaces the default name', async () => {
      await fixture(html`<ui-spinner label="Loading invoices"></ui-spinner>`);
      await expect
        .element(page.getByRole('progressbar', { name: 'Loading invoices' }))
        .toBeVisible();
    });

    test('removing the label falls back to the translated default', async () => {
      const el = await fixture<UiSpinner>(html`<ui-spinner label="Saving"></ui-spinner>`);
      el.removeAttribute('label');
      await el.updateComplete;
      expect(bar(el).getAttribute('aria-label')).toBe('Loading');
    });

    test('the default name follows the page language', async () => {
      document.documentElement.lang = 'de';
      const el = await fixture<UiSpinner>(html`<ui-spinner></ui-spinner>`);
      await expect.element(page.getByRole('progressbar', { name: 'Wird geladen' })).toBeVisible();
      document.documentElement.lang = 'en';
      await expect.poll(() => bar(el).getAttribute('aria-label')).toBe('Loading');
    });

    test('the nearest lang attribute wins', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div lang="de"><ui-spinner></ui-spinner></div>`,
      );
      expect(bar(wrapper.querySelector('ui-spinner')!).getAttribute('aria-label')).toBe(
        'Wird geladen',
      );
    });

    test('the glyph is hidden from assistive technology', async () => {
      const el = await fixture<UiSpinner>(html`<ui-spinner></ui-spinner>`);
      expect(el.shadowRoot!.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    });

    test('is not focusable', async () => {
      const el = await fixture<UiSpinner>(html`<ui-spinner></ui-spinner>`);
      el.focus();
      expect(document.activeElement).not.toBe(el);
    });
  });
});
