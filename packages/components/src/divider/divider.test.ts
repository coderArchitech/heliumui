// Browser tests for ui-divider (TDD §8, §12, §21): role, orientation, label and layout.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { UiDivider } from './divider.js';

const separator = (el: UiDivider) =>
  el.shadowRoot!.querySelector<HTMLElement>('[role="separator"]')!;
const label = (el: UiDivider) => el.shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;
const lineOf = (el: UiDivider, which: '::before' | '::after') =>
  getComputedStyle(separator(el), which);

describe('ui-divider', () => {
  describe('rendering', () => {
    test('defines ui-divider with the documented defaults', async () => {
      const el = await fixture<UiDivider>(html`<ui-divider></ui-divider>`);
      expect(customElements.get('ui-divider')).toBe(UiDivider);
      expect(el.orientation).toBe('horizontal');
      expect(el.label).toBeUndefined();
      expect(el.getAttribute('orientation')).toBe('horizontal');
      expect(getComputedStyle(el).display).toBe('block');
    });

    test('reflects orientation and label', async () => {
      const el = await fixture<UiDivider>(html`<ui-divider></ui-divider>`);
      el.orientation = 'vertical';
      el.label = 'or';
      await el.updateComplete;
      expect(el.getAttribute('orientation')).toBe('vertical');
      expect(el.getAttribute('label')).toBe('or');
    });

    test('a horizontal divider spans the width and draws a line', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        // Unit tests load no token CSS; give the line tokens values.
        html`<div
          style="inline-size: 200px; --ui-border-width: 1px; --ui-color-border-subtle: gray"
        >
          <ui-divider></ui-divider>
        </div>`,
      );
      const el = wrapper.querySelector('ui-divider')!;
      await el.updateComplete;
      expect(el.getBoundingClientRect().width).toBe(200);
      expect(lineOf(el, '::before').borderTopStyle).toBe('solid');
      expect(label(el).hidden).toBe(true);
    });

    test('a vertical divider stretches to the height of a flex row', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div
          style="display: flex; block-size: 40px; --ui-border-width: 1px; --ui-color-border-subtle: gray"
        >
          <span>A</span><ui-divider orientation="vertical"></ui-divider><span>B</span>
        </div>`,
      );
      const el = wrapper.querySelector('ui-divider')!;
      await el.updateComplete;
      expect(el.getBoundingClientRect().height).toBe(40);
      expect(separator(el).getBoundingClientRect().height).toBe(40);
      expect(lineOf(el, '::before').borderLeftStyle).toBe('solid');
      expect(lineOf(el, '::before').borderTopStyle).toBe('none');
    });

    test('a vertical divider in running text is at least one line high', async () => {
      const p = await fixture<HTMLParagraphElement>(
        html`<p style="line-height: 20px">
          Edit <ui-divider orientation="vertical"></ui-divider> Delete
        </p>`,
      );
      const el = p.querySelector('ui-divider')!;
      await el.updateComplete;
      expect(separator(el).getBoundingClientRect().height).toBeGreaterThanOrEqual(16);
    });

    test('public custom properties set colour and thickness', async () => {
      const el = await fixture<UiDivider>(
        html`<ui-divider
          style="--ui-divider-color: rgb(1, 2, 3); --ui-divider-width: 3px"
        ></ui-divider>`,
      );
      expect(lineOf(el, '::after').borderTopColor).toBe('rgb(1, 2, 3)');
      expect(lineOf(el, '::after').borderTopWidth).toBe('3px');
    });
  });

  describe('accessibility', () => {
    test('is a horizontal separator without aria-orientation', async () => {
      const el = await fixture<UiDivider>(html`<ui-divider></ui-divider>`);
      await expect.element(page.getByRole('separator')).toBeInTheDocument();
      expect(separator(el).hasAttribute('aria-orientation')).toBe(false);
      expect(separator(el).hasAttribute('aria-labelledby')).toBe(false);
    });

    test('a vertical divider sets aria-orientation', async () => {
      const el = await fixture<UiDivider>(html`<ui-divider orientation="vertical"></ui-divider>`);
      expect(separator(el).getAttribute('aria-orientation')).toBe('vertical');
    });

    test('the label attribute shows in the middle and names the separator', async () => {
      const el = await fixture<UiDivider>(html`<ui-divider label="or"></ui-divider>`);
      await expect.element(page.getByRole('separator', { name: 'or' })).toBeInTheDocument();
      expect(label(el).hidden).toBe(false);
      const line = separator(el).getBoundingClientRect();
      const text = label(el).getBoundingClientRect();
      expect(text.left).toBeGreaterThan(line.left);
      expect(text.right).toBeLessThan(line.right);
    });

    test('the label slot names the separator and wins over the attribute', async () => {
      await fixture(
        html`<ui-divider label="plain"
          ><span slot="label">Rich <b>label</b></span></ui-divider
        >`,
      );
      await expect.element(page.getByRole('separator', { name: 'Rich label' })).toBeInTheDocument();
    });

    test('adding label content later shows the label', async () => {
      const el = await fixture<UiDivider>(html`<ui-divider></ui-divider>`);
      const span = document.createElement('span');
      span.slot = 'label';
      span.textContent = 'Later';
      el.append(span);
      await expect.element(page.getByRole('separator', { name: 'Later' })).toBeInTheDocument();
      expect(label(el).hidden).toBe(false);
    });

    test('is not focusable', async () => {
      const el = await fixture<UiDivider>(html`<ui-divider label="or"></ui-divider>`);
      el.focus();
      expect(document.activeElement).not.toBe(el);
    });
  });

  describe('RTL', () => {
    test('a vertical divider draws its line on the inline start edge under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div
          dir="rtl"
          style="display: flex; block-size: 20px; --ui-border-width: 1px; --ui-color-border-subtle: gray"
        >
          <ui-divider orientation="vertical"></ui-divider>
        </div>`,
      );
      const el = wrapper.querySelector('ui-divider')!;
      await el.updateComplete;
      expect(lineOf(el, '::before').borderRightStyle).toBe('solid');
    });
  });
});
