// Browser tests for ui-stack (TDD §8, §21): defaults, every prop, RTL, and parity with the
// CSS classes in styles/layout.css.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';

import '../styles/layout.css';
import './define.js';
import { UiStack } from './stack.js';

// Unit tests load no token CSS; give the gap tokens distinct values.
const tokens = '--ui-space-gap-sm: 4px; --ui-space-gap-md: 8px; --ui-space-gap-lg: 16px';

const layout = (el: Element) => {
  const s = getComputedStyle(el);
  return {
    display: s.display,
    flexDirection: s.flexDirection,
    flexWrap: s.flexWrap,
    alignItems: flexValue(s.alignItems),
    justifyContent: flexValue(s.justifyContent),
    gap: s.rowGap,
  };
};

// Recent Chromium reports `flex-start`/`flex-end` as `flow-start`/`flow-end`.
const flexValue = (value: string) => value.replace(/^flow-/, 'flex-');

const stack = async (attrs: string) => {
  const wrapper = await fixture<HTMLDivElement>(html`<div style=${tokens}></div>`);
  const el = document.createElement('ui-stack');
  for (const [, name, value] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g))
    el.setAttribute(name!, value ?? '');
  for (const text of ['A', 'B'])
    el.append(Object.assign(document.createElement('span'), { textContent: text }));
  wrapper.append(el);
  await el.updateComplete;
  return el;
};

describe('ui-stack', () => {
  describe('rendering', () => {
    test('defines ui-stack with the documented defaults', async () => {
      const el = await stack('');
      expect(customElements.get('ui-stack')).toBe(UiStack);
      expect(el.direction).toBe('column');
      expect(el.gap).toBe('md');
      expect(el.wrap).toBe(false);
      expect(el.align).toBe('stretch');
      expect(el.justify).toBe('start');
      expect(layout(el)).toEqual({
        display: 'flex',
        flexDirection: 'column',
        flexWrap: 'nowrap',
        alignItems: 'stretch',
        justifyContent: 'flex-start',
        gap: '8px',
      });
    });

    test('reflects every property', async () => {
      const el = await stack('');
      el.direction = 'row';
      el.gap = 'lg';
      el.wrap = true;
      el.align = 'center';
      el.justify = 'between';
      await el.updateComplete;
      for (const [name, value] of [
        ['direction', 'row'],
        ['gap', 'lg'],
        ['wrap', ''],
        ['align', 'center'],
        ['justify', 'between'],
      ])
        expect(el.getAttribute(name!)).toBe(value);
    });

    test('slotted children are the flex items', async () => {
      const el = await stack('direction="row" gap="lg"');
      const [a, b] = el.querySelectorAll('span');
      const gap = b!.getBoundingClientRect().left - a!.getBoundingClientRect().right;
      expect(gap).toBe(16);
    });

    test.each([
      ['none', '0px'],
      ['sm', '4px'],
      ['md', '8px'],
      ['lg', '16px'],
    ])('gap="%s" is %s', async (gap, px) => {
      expect(layout(await stack(`gap="${gap}"`)).gap).toBe(px);
    });

    test('--ui-stack-gap overrides gap', async () => {
      const el = await stack('gap="sm" style="--ui-stack-gap: 21px"');
      expect(layout(el).gap).toBe('21px');
    });

    test('wrap lets children wrap', async () => {
      expect(layout(await stack('wrap')).flexWrap).toBe('wrap');
    });

    test.each([
      ['start', 'flex-start'],
      ['center', 'center'],
      ['end', 'flex-end'],
      ['stretch', 'stretch'],
      ['baseline', 'baseline'],
    ])('align="%s" is align-items: %s', async (align, value) => {
      expect(layout(await stack(`align="${align}"`)).alignItems).toBe(value);
    });

    test.each([
      ['start', 'flex-start'],
      ['center', 'center'],
      ['end', 'flex-end'],
      ['between', 'space-between'],
    ])('justify="%s" is justify-content: %s', async (justify, value) => {
      expect(layout(await stack(`justify="${justify}"`)).justifyContent).toBe(value);
    });

    test('has no role and is not focusable', async () => {
      const el = await stack('');
      expect(el.getAttribute('role')).toBeNull();
      el.focus();
      expect(document.activeElement).not.toBe(el);
    });
  });

  describe('RTL', () => {
    test('a row runs from the inline start under dir="rtl"', async () => {
      const el = await stack('direction="row" dir="rtl"');
      const [a, b] = el.querySelectorAll('span');
      expect(a!.getBoundingClientRect().left).toBeGreaterThan(b!.getBoundingClientRect().left);
    });
  });

  describe('CSS classes (styles/layout.css)', () => {
    const cases: [attrs: string, classes: string][] = [
      ['', ''],
      ['direction="row"', 'ui-stack-row'],
      ['wrap', 'ui-stack-wrap'],
      ['gap="none"', 'ui-stack-gap-none'],
      ['gap="sm"', 'ui-stack-gap-sm'],
      ['gap="md"', 'ui-stack-gap-md'],
      ['gap="lg"', 'ui-stack-gap-lg'],
      ['align="start"', 'ui-stack-align-start'],
      ['align="center"', 'ui-stack-align-center'],
      ['align="end"', 'ui-stack-align-end'],
      ['align="stretch"', 'ui-stack-align-stretch'],
      ['align="baseline"', 'ui-stack-align-baseline'],
      ['justify="start"', 'ui-stack-justify-start'],
      ['justify="center"', 'ui-stack-justify-center'],
      ['justify="end"', 'ui-stack-justify-end'],
      ['justify="between"', 'ui-stack-justify-between'],
      [
        'direction="row" wrap gap="sm" align="center" justify="between"',
        'ui-stack-row ui-stack-wrap ui-stack-gap-sm ui-stack-align-center ui-stack-justify-between',
      ],
    ];

    test.each(cases)('<ui-stack %s> matches class="ui-stack %s"', async (attrs, classes) => {
      const el = await stack(attrs);
      const div = document.createElement('div');
      div.className = `ui-stack ${classes}`;
      el.parentElement!.append(div);
      expect(layout(div)).toEqual(layout(el));
    });

    test('the classes honour --ui-stack-gap', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div style=${tokens}>
          <div class="ui-stack ui-stack-gap-lg" style="--ui-stack-gap: 3px"></div>
        </div>`,
      );
      expect(layout(wrapper.firstElementChild!).gap).toBe('3px');
    });

    test('the classes sit in the ui.utilities layer, so unlayered app CSS wins', async () => {
      const style = document.createElement('style');
      style.textContent = '.app-override { flex-direction: row-reverse; }';
      document.head.append(style);
      const wrapper = await fixture<HTMLDivElement>(
        html`<div class="ui-stack ui-stack-row app-override"></div>`,
      );
      expect(getComputedStyle(wrapper).flexDirection).toBe('row-reverse');
      style.remove();
    });
  });
});
