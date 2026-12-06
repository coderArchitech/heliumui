// Browser tests for ui-badge (TDD §8, §12, §21): rendering, count, dot, label and warnings.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { UiBadge } from './badge.js';

const visual = (el: UiBadge) => el.shadowRoot!.querySelector('span')!;
const hidden = (el: UiBadge) => el.shadowRoot!.querySelector<HTMLElement>('.vh');

afterEach(() => vi.restoreAllMocks());

describe('ui-badge', () => {
  describe('rendering', () => {
    test('defines ui-badge with the documented defaults', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge>Draft</ui-badge>`);
      expect(customElements.get('ui-badge')).toBe(UiBadge);
      expect(el.variant).toBe('neutral');
      expect(el.size).toBe('md');
      expect(el.max).toBe(99);
      expect(el.dot).toBe(false);
      expect(el.count).toBeUndefined();
      expect(el.getAttribute('variant')).toBe('neutral');
      expect(el.getAttribute('size')).toBe('md');
      expect(getComputedStyle(el).display).toBe('inline-flex');
    });

    test('shows the slotted text, exposed to screen readers', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge>Overdue</ui-badge>`);
      await expect.element(page.getByText('Overdue')).toBeVisible();
      expect(visual(el).hasAttribute('aria-hidden')).toBe(false);
      expect(hidden(el)).toBeNull();
    });

    test('reflects variant, size, count, max, dot and label', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge>A</ui-badge>`);
      el.variant = 'danger';
      el.size = 'sm';
      el.count = 3;
      el.max = 9;
      el.label = '3 errors';
      el.dot = true;
      await el.updateComplete;
      for (const [name, value] of [
        ['variant', 'danger'],
        ['size', 'sm'],
        ['count', '3'],
        ['max', '9'],
        ['label', '3 errors'],
        ['dot', ''],
      ])
        expect(el.getAttribute(name!)).toBe(value);
    });

    test.each([
      ['neutral', '--ui-color-surface-sunken'],
      ['info', '--ui-color-feedback-info-bg'],
      ['success', '--ui-color-feedback-success-bg'],
      ['warning', '--ui-color-feedback-warning-bg'],
      ['danger', '--ui-color-feedback-danger-bg'],
    ] as const)('the %s variant takes its background from %s', async (variant, token) => {
      // Unit tests load no token CSS; give the token a value the badge must pick up.
      const wrapper = await fixture<HTMLDivElement>(
        html`<div style="${token}: rgb(10, 20, 30)">
          <ui-badge variant=${variant}>A</ui-badge>
        </div>`,
      );
      const el = wrapper.querySelector('ui-badge')!;
      await el.updateComplete;
      expect(getComputedStyle(el).backgroundColor).toBe('rgb(10, 20, 30)');
    });

    test('public custom properties override the variant colours', async () => {
      const el = await fixture<UiBadge>(
        html`<ui-badge style="--ui-badge-bg: rgb(1, 2, 3); --ui-badge-color: rgb(4, 5, 6)"
          >A</ui-badge
        >`,
      );
      expect(getComputedStyle(el).backgroundColor).toBe('rgb(1, 2, 3)');
      expect(getComputedStyle(el).color).toBe('rgb(4, 5, 6)');
    });
  });

  describe('count', () => {
    test('shows count instead of the slotted text', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge count="5">ignored</ui-badge>`);
      expect(el.count).toBe(5);
      expect(visual(el).textContent).toBe('5');
      expect(visual(el).querySelector('slot')).toBeNull();
    });

    test('caps count above max as "max+"', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge count="120"></ui-badge>`);
      expect(visual(el).textContent).toBe('99+');
      el.max = 999;
      await el.updateComplete;
      expect(visual(el).textContent).toBe('120');
    });

    test('shows 0', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge count="0"></ui-badge>`);
      expect(visual(el).textContent).toBe('0');
    });

    test('falls back to the slot when count is removed or not a number', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge count="2">New</ui-badge>`);
      el.removeAttribute('count');
      await el.updateComplete;
      expect(visual(el).querySelector('slot')).not.toBeNull();
      el.setAttribute('count', 'many');
      await el.updateComplete;
      expect(visual(el).querySelector('slot')).not.toBeNull();
    });
  });

  describe('accessibility', () => {
    test('label replaces what screen readers hear', async () => {
      const el = await fixture<UiBadge>(
        html`<ui-badge count="3" label="3 unread messages"></ui-badge>`,
      );
      expect(visual(el).getAttribute('aria-hidden')).toBe('true');
      expect(hidden(el)!.textContent).toBe('3 unread messages');
      await expect.element(page.getByText('3 unread messages')).toBeInTheDocument();
    });

    test('a dot shows no content and is a small circle', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge dot label="Online">x</ui-badge>`);
      expect(visual(el).textContent).toBe('');
      const { inlineSize, blockSize } = getComputedStyle(el);
      expect(inlineSize).toBe(blockSize);
    });

    test('a dot without a label warns in development', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-badge dot></ui-badge>`);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('<ui-badge> with dot needs a label'),
      );
    });

    test('a labelled dot or a text badge does not warn', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-badge dot label="Online"></ui-badge>`);
      await fixture(html`<ui-badge>Draft</ui-badge>`);
      expect(warn).not.toHaveBeenCalled();
    });

    test('is not focusable and has no role', async () => {
      const el = await fixture<UiBadge>(html`<ui-badge>Draft</ui-badge>`);
      el.focus();
      expect(document.activeElement).not.toBe(el);
      expect(el.getAttribute('role')).toBeNull();
    });
  });
});
