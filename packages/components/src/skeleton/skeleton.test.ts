// Browser tests for ui-skeleton (TDD §8, §12, §21): text lines, block and circle shapes, the
// pulse and reduced motion, hiding from assistive technology, and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { UiSkeleton } from './skeleton.js';

const lines = (el: UiSkeleton) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('span')];
const box = (el: Element) => el.getBoundingClientRect();

// Unit tests load no token CSS; give the tokens values.
const tokens =
  '--ui-color-border-subtle: rgb(10, 20, 30); --ui-radius-sm: 2px; --ui-radius-md: 6px; --ui-radius-full: 999px; --ui-space-8: 32px; --ui-space-16: 64px; --ui-motion-duration-slow: 300ms; --ui-motion-ease-standard: ease';

describe('ui-skeleton', () => {
  describe('rendering', () => {
    test('defines ui-skeleton with one text line by default', async () => {
      const el = await fixture<UiSkeleton>(html`<ui-skeleton style=${tokens}></ui-skeleton>`);
      expect(customElements.get('ui-skeleton')).toBe(UiSkeleton);
      expect(el.variant).toBe('text');
      expect(el.lines).toBe(1);
      expect(el.getAttribute('variant')).toBe('text');
      expect(getComputedStyle(el).display).toBe('block');
      expect(lines(el)).toHaveLength(1);
      expect(getComputedStyle(lines(el)[0]!).backgroundColor).toBe('rgb(10, 20, 30)');
      expect(box(lines(el)[0]!).width).toBe(box(el).width);
    });

    test('text lines take one line height each and follow the font size', async () => {
      const el = await fixture<UiSkeleton>(
        html`<ui-skeleton
          lines="3"
          style=${`${tokens}; font-size: 20px; line-height: 30px`}
        ></ui-skeleton>`,
      );
      expect(lines(el)).toHaveLength(3);
      expect(box(el).height).toBeCloseTo(90, 0);
      expect(box(lines(el)[0]!).height).toBeCloseTo(16, 0);
    });

    test('the last of several lines is shorter', async () => {
      const el = await fixture<UiSkeleton>(
        html`<ui-skeleton lines="2" style=${`${tokens}; inline-size: 200px`}></ui-skeleton>`,
      );
      const [first, last] = lines(el);
      expect(box(first!).width).toBe(200);
      expect(box(last!).width).toBe(120);
    });

    test('lines reflects; invalid values show one line', async () => {
      const el = await fixture<UiSkeleton>(html`<ui-skeleton></ui-skeleton>`);
      el.lines = 4;
      await el.updateComplete;
      expect(el.getAttribute('lines')).toBe('4');
      expect(lines(el)).toHaveLength(4);
      el.lines = 0;
      await el.updateComplete;
      expect(lines(el)).toHaveLength(1);
      el.setAttribute('lines', 'many');
      await el.updateComplete;
      expect(lines(el)).toHaveLength(1);
    });

    test('block fills the width with a default height and can be sized with CSS', async () => {
      const el = await fixture<UiSkeleton>(
        html`<ui-skeleton variant="block" style=${`${tokens}; inline-size: 300px`}></ui-skeleton>`,
      );
      expect(lines(el)).toHaveLength(0);
      expect([box(el).width, box(el).height]).toEqual([300, 64]);
      const style = getComputedStyle(el);
      expect(style.backgroundColor).toBe('rgb(10, 20, 30)');
      expect(style.borderStartStartRadius).toBe('6px');
      el.style.blockSize = '120px';
      expect(box(el).height).toBe(120);
    });

    test('circle is a round square of --ui-skeleton-size', async () => {
      const el = await fixture<UiSkeleton>(
        html`<ui-skeleton variant="circle" style=${tokens}></ui-skeleton>`,
      );
      expect([box(el).width, box(el).height]).toEqual([32, 32]);
      expect(getComputedStyle(el).borderStartStartRadius).toBe('999px');
      expect(getComputedStyle(el).display).toBe('inline-block');
      el.style.setProperty('--ui-skeleton-size', '48px');
      expect(box(el).width).toBe(48);
    });

    test('public custom properties set colour and radius', async () => {
      const el = await fixture<UiSkeleton>(
        html`<ui-skeleton
          style=${`${tokens}; --ui-skeleton-color: rgb(1, 2, 3); --ui-skeleton-radius: 0px`}
        ></ui-skeleton>`,
      );
      const line = getComputedStyle(lines(el)[0]!);
      expect(line.backgroundColor).toBe('rgb(1, 2, 3)');
      expect(line.borderStartStartRadius).toBe('0px');
    });
  });

  describe('motion', () => {
    test('pulses its opacity', async () => {
      const el = await fixture<UiSkeleton>(html`<ui-skeleton style=${tokens}></ui-skeleton>`);
      const style = getComputedStyle(el);
      expect(style.animationName).toBe('ui-skeleton-pulse');
      expect(style.animationDuration).toBe('1.5s');
      expect(style.animationIterationCount).toBe('infinite');
    });

    test('stays still under prefers-reduced-motion', async () => {
      // Emulating the media feature needs a Chromium-only protocol; read the rule from the
      // adopted stylesheets instead, which works in every engine.
      const el = await fixture<UiSkeleton>(html`<ui-skeleton style=${tokens}></ui-skeleton>`);
      const rules = el
        .shadowRoot!.adoptedStyleSheets.flatMap((sheet) => [...sheet.cssRules])
        .filter(
          (rule): rule is CSSMediaRule =>
            rule instanceof CSSMediaRule &&
            /prefers-reduced-motion: ?reduce/.test(rule.conditionText),
        );
      expect(rules).toHaveLength(1);
      const inner = rules[0]!.cssRules[0] as CSSStyleRule;
      expect(inner.selectorText).toBe(':host');
      expect(inner.style.animationName).toBe('none');
    });
  });

  describe('accessibility', () => {
    test('is hidden from assistive technology and not focusable', async () => {
      const el = await fixture<UiSkeleton>(
        html`<div aria-busy="true" role="region" aria-label="Invoices">
          <ui-skeleton lines="3"></ui-skeleton>
        </div>`,
      );
      const skeleton = el.querySelector('ui-skeleton')!;
      expect(skeleton.shadowRoot!.firstElementChild!.getAttribute('aria-hidden')).toBe('true');
      await expect
        .element(page.getByRole('region', { name: 'Invoices' }))
        .toHaveAccessibleName('Invoices');
      skeleton.focus();
      expect(document.activeElement).not.toBe(skeleton);
    });
  });

  describe('RTL', () => {
    test('the short last line starts at the inline start under dir="rtl"', async () => {
      const div = await fixture<HTMLDivElement>(
        html`<div dir="rtl" style="inline-size: 200px">
          <ui-skeleton lines="2" style=${tokens}></ui-skeleton>
        </div>`,
      );
      const el = div.querySelector('ui-skeleton')!;
      await el.updateComplete;
      const last = box(lines(el)[1]!);
      expect(last.right).toBe(box(el).right);
      expect(last.width).toBe(120);
    });
  });
});
