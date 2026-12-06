// Browser tests for ui-progress (TDD §8, §12, §21): determinate and indeterminate states, value
// clamping, label and name, the filled width, RTL and warnings.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page } from 'vitest/browser';

import './define.js';
import { UiProgress } from './progress.js';

const track = (el: UiProgress) =>
  el.shadowRoot!.querySelector<HTMLElement>('[role="progressbar"]')!;
const bar = (el: UiProgress) => el.shadowRoot!.querySelector<HTMLElement>('.bar')!;
const label = (el: UiProgress) => el.shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;

// Unit tests load no token CSS; give the bar a size and colours, and no transition.
const tokens =
  'inline-size: 200px; --ui-space-2: 8px; --ui-color-surface-sunken: gray; --ui-color-action-primary-bg: blue; --ui-motion-duration-base: 0s';

/** Filled width in px, from the bar's transform. */
const filled = (el: UiProgress) => bar(el).getBoundingClientRect().width;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ui-progress', () => {
  describe('rendering', () => {
    test('defines ui-progress with the documented defaults', async () => {
      const el = await fixture<UiProgress>(html`<ui-progress label="Upload"></ui-progress>`);
      expect(customElements.get('ui-progress')).toBe(UiProgress);
      expect(el.value).toBeUndefined();
      expect(el.max).toBe(100);
      expect(el.getAttribute('max')).toBe('100');
      expect(el.hasAttribute('value')).toBe(false);
      expect(getComputedStyle(el).display).toBe('block');
    });

    test('reflects value, max and label', async () => {
      const el = await fixture<UiProgress>(html`<ui-progress></ui-progress>`);
      el.value = 3;
      el.max = 5;
      el.label = 'Steps';
      await el.updateComplete;
      expect(el.getAttribute('value')).toBe('3');
      expect(el.getAttribute('max')).toBe('5');
      expect(el.getAttribute('label')).toBe('Steps');
    });

    test('fills the track in proportion to value / max', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Upload" value="25" style=${tokens}></ui-progress>`,
      );
      expect(track(el).getBoundingClientRect().width).toBe(200);
      expect(track(el).getBoundingClientRect().height).toBe(8);
      expect(filled(el)).toBe(50);
      el.max = 50;
      await el.updateComplete;
      expect(filled(el)).toBe(100);
    });

    test('the filled part starts at the inline start edge', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Upload" value="50" style=${tokens}></ui-progress>`,
      );
      expect(bar(el).getBoundingClientRect().left).toBe(track(el).getBoundingClientRect().left);
    });

    test('clamps value to 0…max', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Upload" value="150" style=${tokens}></ui-progress>`,
      );
      expect(filled(el)).toBe(200);
      expect(track(el).getAttribute('aria-valuenow')).toBe('100');
      el.value = -5;
      await el.updateComplete;
      expect(filled(el)).toBe(0);
      expect(track(el).getAttribute('aria-valuenow')).toBe('0');
    });

    test('a max that is not positive falls back to 100', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Upload" value="50" max="0" style=${tokens}></ui-progress>`,
      );
      expect(track(el).getAttribute('aria-valuemax')).toBe('100');
      expect(filled(el)).toBe(100);
    });

    test('without value the bar is indeterminate and animates', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Upload" style=${tokens}></ui-progress>`,
      );
      expect(bar(el).classList.contains('indeterminate')).toBe(true);
      expect(getComputedStyle(bar(el)).animationName).toBe('ui-progress-slide');
      expect(track(el).hasAttribute('aria-valuenow')).toBe(false);
    });

    test('removing value, or NaN, makes a determinate bar indeterminate', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Upload" value="40" style=${tokens}></ui-progress>`,
      );
      expect(bar(el).classList.contains('indeterminate')).toBe(false);
      expect(getComputedStyle(bar(el)).animationName).toBe('none');
      el.removeAttribute('value');
      await el.updateComplete;
      expect(bar(el).classList.contains('indeterminate')).toBe(true);
      el.value = Number.NaN;
      await el.updateComplete;
      expect(track(el).hasAttribute('aria-valuenow')).toBe(false);
    });

    test('public custom properties set height and colours', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress
          label="Upload"
          value="50"
          style="--ui-progress-height: 12px; --ui-progress-track-color: rgb(1, 2, 3); --ui-progress-indicator-color: rgb(4, 5, 6); --ui-progress-radius: 2px"
        ></ui-progress>`,
      );
      const style = getComputedStyle(track(el));
      expect(style.height).toBe('12px');
      expect(style.backgroundColor).toBe('rgb(1, 2, 3)');
      expect(style.borderTopLeftRadius).toBe('2px');
      expect(getComputedStyle(bar(el)).backgroundColor).toBe('rgb(4, 5, 6)');
    });
  });

  describe('accessibility', () => {
    test('is a progress bar named by the label attribute, with its value', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Uploading report.pdf" value="40"></ui-progress>`,
      );
      await expect
        .element(page.getByRole('progressbar', { name: 'Uploading report.pdf' }))
        .toBeInTheDocument();
      expect(track(el).getAttribute('aria-valuemin')).toBe('0');
      expect(track(el).getAttribute('aria-valuemax')).toBe('100');
      expect(track(el).getAttribute('aria-valuenow')).toBe('40');
      expect(label(el).hidden).toBe(false);
    });

    test('the label slot names the bar and wins over the attribute', async () => {
      await fixture(
        html`<ui-progress label="plain" value="1"
          ><span slot="label">Importing <b>contacts</b></span></ui-progress
        >`,
      );
      await expect
        .element(page.getByRole('progressbar', { name: 'Importing contacts' }))
        .toBeInTheDocument();
    });

    test('adding label content later shows the label', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiProgress>(html`<ui-progress value="1"></ui-progress>`);
      expect(label(el).hidden).toBe(true);
      const span = document.createElement('span');
      span.slot = 'label';
      span.textContent = 'Later';
      el.append(span);
      await expect.element(page.getByRole('progressbar', { name: 'Later' })).toBeInTheDocument();
      expect(label(el).hidden).toBe(false);
    });

    test('value changes from code update aria-valuenow and fire no event', async () => {
      const el = await fixture<UiProgress>(
        html`<ui-progress label="Sync" value="10"></ui-progress>`,
      );
      const spy = vi.fn();
      el.addEventListener('change', spy);
      el.addEventListener('input', spy);
      el.value = 60;
      await el.updateComplete;
      expect(track(el).getAttribute('aria-valuenow')).toBe('60');
      expect(spy).not.toHaveBeenCalled();
    });

    test('is not focusable', async () => {
      const el = await fixture<UiProgress>(html`<ui-progress label="Sync"></ui-progress>`);
      el.focus();
      expect(document.activeElement).not.toBe(el);
    });

    test('without a label it warns in development', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-progress value="5"></ui-progress>`);
      expect(warn).toHaveBeenCalledWith(
        '<ui-progress> needs a label (attribute or slot) to name the progress bar.',
      );
    });

    test('a labelled bar does not warn', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-progress label="Sync"></ui-progress>`);
      await fixture(html`<ui-progress><span slot="label">Sync</span></ui-progress>`);
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('RTL', () => {
    test('the filled part starts at the right edge under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-progress label="رفع" value="25" style=${tokens}></ui-progress>
        </div>`,
      );
      const el = wrapper.querySelector('ui-progress')!;
      await el.updateComplete;
      const t = track(el).getBoundingClientRect();
      const b = bar(el).getBoundingClientRect();
      expect(b.right).toBe(t.right);
      expect(b.width).toBe(50);
    });
  });
});
