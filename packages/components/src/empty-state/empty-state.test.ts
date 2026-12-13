// Browser tests for ui-empty-state (TDD §8, §12, §21): sections and pruning, the title as
// attribute or slotted heading, sizes, actions and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { describe, expect, test } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiEmptyState } from './empty-state.js';

const part = (el: UiEmptyState, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

// Unit tests load no token CSS; give the layout tokens values.
const tokens =
  '--ui-space-8: 32px; --ui-space-12: 48px; --ui-space-16: 64px; --ui-space-gap-md: 16px; --ui-space-gap-sm: 8px; --ui-space-gap-lg: 24px';

const icon = html`<svg slot="icon" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true">
  <circle cx="12" cy="12" r="10" />
</svg>`;

describe('ui-empty-state', () => {
  describe('rendering', () => {
    test('defines ui-empty-state as a centred column with the documented defaults', async () => {
      const el = await fixture<UiEmptyState>(
        html`<ui-empty-state label="No invoices yet"></ui-empty-state>`,
      );
      expect(customElements.get('ui-empty-state')).toBe(UiEmptyState);
      expect(el.size).toBe('md');
      expect(el.getAttribute('size')).toBe('md');
      const style = getComputedStyle(el);
      expect(style.display).toBe('flex');
      expect(style.flexDirection).toBe('column');
      expect(style.alignItems).toBe('center');
      expect(style.textAlign).toBe('center');
    });

    test('renders only the sections that have content', async () => {
      const el = await fixture<UiEmptyState>(
        html`<ui-empty-state label="No invoices yet"></ui-empty-state>`,
      );
      expect(part(el, 'label').hidden).toBe(false);
      for (const name of ['icon', 'body', 'footer']) {
        expect(part(el, name).hidden).toBe(true);
        expect(getComputedStyle(part(el, name)).display).toBe('none');
      }
    });

    test('shows icon, title, message and actions in that order', async () => {
      const el = await fixture<UiEmptyState>(
        html`<ui-empty-state label="No invoices yet">
          <button slot="actions">Create invoice</button>
          Invoices you create appear here. ${icon}
        </ui-empty-state>`,
      );
      const sections = ['icon', 'label', 'body', 'footer'].map((n) => part(el, n));
      for (const s of sections) expect(s.hidden).toBe(false);
      const tops = sections.map((s) => s.getBoundingClientRect().top);
      expect([...tops].sort((a, b) => a - b)).toEqual(tops);
      expect(getComputedStyle(part(el, 'footer')).display).toBe('flex');
    });

    test('adding content later shows its section', async () => {
      const el = await fixture<UiEmptyState>(html`<ui-empty-state label="Empty"></ui-empty-state>`);
      const button = Object.assign(document.createElement('button'), {
        slot: 'actions',
        textContent: 'Add',
      });
      el.append(button);
      await expect.poll(() => part(el, 'footer').hidden).toBe(false);
    });

    test('a slotted heading loses its default margins and takes the title font', async () => {
      const el = await fixture<UiEmptyState>(
        html`<ui-empty-state style="--ui-font-heading-sm: 600 20px serif"
          ><h2 slot="label">No results</h2></ui-empty-state
        >`,
      );
      const h2 = el.querySelector('h2')!;
      expect(getComputedStyle(h2).marginBlockStart).toBe('0px');
      expect(getComputedStyle(h2).fontSize).toBe('20px');
      expect(part(el, 'label').hidden).toBe(false);
    });

    test.each([
      ['sm', '32px'],
      ['md', '48px'],
      ['lg', '64px'],
    ])('size %s sets the icon to %s', async (size, px) => {
      const el = await fixture<UiEmptyState>(
        html`<ui-empty-state size=${size} style=${tokens}>${icon}</ui-empty-state>`,
      );
      expect(getComputedStyle(part(el, 'icon')).fontSize).toBe(px);
      expect(el.querySelector('svg')!.getBoundingClientRect().width).toBe(parseFloat(px));
    });

    test('public custom properties set the icon and line length', async () => {
      const el = await fixture<UiEmptyState>(
        html`<ui-empty-state
          label="Empty"
          style="--ui-empty-state-icon-size: 20px; --ui-empty-state-icon-color: rgb(1, 2, 3); --ui-empty-state-max-width: 100px"
          >${icon} A message that is long enough to wrap onto several lines.</ui-empty-state
        >`,
      );
      expect(getComputedStyle(part(el, 'icon')).fontSize).toBe('20px');
      expect(getComputedStyle(part(el, 'icon')).color).toBe('rgb(1, 2, 3)');
      expect(part(el, 'body').getBoundingClientRect().width).toBeLessThanOrEqual(100);
    });
  });

  describe('accessibility', () => {
    test('a slotted heading is exposed as a heading', async () => {
      await fixture(
        html`<ui-empty-state
          ><h2 slot="label">No results</h2>
          Try another search.</ui-empty-state
        >`,
      );
      await expect
        .element(page.getByRole('heading', { level: 2, name: 'No results' }))
        .toBeVisible();
      await expect.element(page.getByText('Try another search.')).toBeVisible();
    });

    test('the label attribute is plain text, not a heading', async () => {
      await fixture(html`<ui-empty-state label="No invoices yet"></ui-empty-state>`);
      await expect.element(page.getByText('No invoices yet')).toBeVisible();
      await expect.element(page.getByRole('heading')).not.toBeInTheDocument();
    });

    test('actions stay keyboard reachable', async () => {
      await fixture(
        html`<ui-empty-state label="Empty"
          ><button slot="actions">Create</button
          ><a slot="actions" href="#docs">Docs</a></ui-empty-state
        >`,
      );
      await userEvent.tab();
      await expect.element(page.getByRole('button', { name: 'Create' })).toHaveFocus();
      await userEvent.tab();
      await expect.element(page.getByRole('link', { name: 'Docs' })).toHaveFocus();
    });

    test('has no role and is not focusable itself', async () => {
      const el = await fixture<UiEmptyState>(html`<ui-empty-state label="Empty"></ui-empty-state>`);
      expect(el.hasAttribute('role')).toBe(false);
      el.focus();
      expect(document.activeElement).not.toBe(el);
    });
  });

  describe('RTL', () => {
    test('actions run from right to left under dir="rtl"', async () => {
      const div = await fixture<HTMLDivElement>(
        html`<div dir="rtl">
          <ui-empty-state label="لا توجد فواتير"
            ><button slot="actions">إنشاء</button
            ><button slot="actions">استيراد</button></ui-empty-state
          >
        </div>`,
      );
      const el = div.querySelector('ui-empty-state')!;
      await el.updateComplete;
      const [first, second] = el.querySelectorAll('button');
      expect(first!.getBoundingClientRect().left).toBeGreaterThan(
        second!.getBoundingClientRect().left,
      );
      expect(getComputedStyle(part(el, 'footer')).direction).toBe('rtl');
    });
  });
});
