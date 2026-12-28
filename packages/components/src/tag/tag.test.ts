// Browser tests for ui-tag (TDD §8, §12, §17, §21): rendering, removing, selecting, events,
// keyboard, focus, translated strings and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { highlightPaint, withForcedHighlight } from 'test-utils/media';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { en, registerTranslation } from '@heliumui/core/localize';

import './define.js';
import { UiTag, tagKeyboard } from './tag.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

registerTranslation({ ...en, $code: 'de', remove: 'Entfernen' });

afterEach(() => {
  document.documentElement.lang = '';
  vi.restoreAllMocks();
});

describe('ui-tag', () => {
  describe('rendering', () => {
    test('defines ui-tag with the documented defaults', async () => {
      const el = await fixture<UiTag>(html`<ui-tag>Design</ui-tag>`);
      expect(customElements.get('ui-tag')).toBe(UiTag);
      expect(el.size).toBe('md');
      expect(el.removable).toBe(false);
      expect(el.selectable).toBe(false);
      expect(el.selected).toBe(false);
      expect(el.disabled).toBe(false);
      expect(el.getAttribute('size')).toBe('md');
      expect(getComputedStyle(el).display).toBe('inline-flex');
    });

    test('a plain tag is text: no buttons, label part only', async () => {
      const el = await fixture<UiTag>(html`<ui-tag>Design</ui-tag>`);
      await expect.element(page.getByText('Design')).toBeVisible();
      expect(el.shadowRoot!.querySelector('button')).toBeNull();
      expect(part(el, 'label')).not.toBeNull();
      expect(part(el, 'control')).toBeNull();
      expect(part(el, 'icon')).toBeNull();
    });

    test('reflects size, removable, selectable, selected and disabled', async () => {
      const el = await fixture<UiTag>(html`<ui-tag>A</ui-tag>`);
      el.size = 'lg';
      el.removable = true;
      el.selectable = true;
      el.selected = true;
      el.disabled = true;
      await el.updateComplete;
      expect(el.getAttribute('size')).toBe('lg');
      for (const name of ['removable', 'selectable', 'selected', 'disabled'])
        expect(el.getAttribute(name)).toBe('');
    });

    test('long text is truncated inside the available width', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div style="inline-size: 120px">
          <ui-tag removable>A very long tag text that cannot fit in the box</ui-tag>
        </div>`,
      );
      const el = wrapper.querySelector('ui-tag')!;
      await el.updateComplete;
      expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(120);
      const label = part(el, 'label')!;
      expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    });

    test('the remove button is at least 24 × 24 px', async () => {
      const el = await fixture<UiTag>(html`<ui-tag removable size="sm">A</ui-tag>`);
      const { width, height } = part(el, 'icon')!.getBoundingClientRect();
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    });
  });

  describe('removable', () => {
    test('renders a remove button named after the tag', async () => {
      const el = await fixture<UiTag>(html`<ui-tag removable>Design</ui-tag>`);
      await expect.element(page.getByRole('button', { name: 'Remove Design' })).toBeVisible();
      expect(part(el, 'icon')!.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    });

    test('the remove button name follows the tag text', async () => {
      const el = await fixture<UiTag>(html`<ui-tag removable>Design</ui-tag>`);
      el.textContent = 'Research';
      await expect.element(page.getByRole('button', { name: 'Remove Research' })).toBeVisible();
    });

    test('the remove button name follows the page language', async () => {
      document.documentElement.lang = 'de';
      await fixture(html`<ui-tag removable>Design</ui-tag>`);
      await expect.element(page.getByRole('button', { name: 'Entfernen Design' })).toBeVisible();
    });

    test('clicking remove fires ui-remove, bubbling and composed; the tag stays', async () => {
      const el = await fixture<UiTag>(html`<ui-tag removable>Design</ui-tag>`);
      const onDocument = vi.fn();
      document.addEventListener('ui-remove', onDocument);
      await userEvent.click(page.getByRole('button', { name: 'Remove Design' }));
      document.removeEventListener('ui-remove', onDocument);
      expect(onDocument).toHaveBeenCalledOnce();
      const event = onDocument.mock.calls[0]![0] as CustomEvent;
      expect(event.bubbles && event.composed).toBe(true);
      expect(event.cancelable).toBe(false);
      expect(event.target).toBe(el);
      expect(el.isConnected).toBe(true);
    });

    test('a disabled tag cannot be removed', async () => {
      const el = await fixture<UiTag>(html`<ui-tag removable disabled>Design</ui-tag>`);
      const spy = vi.fn();
      el.addEventListener('ui-remove', spy);
      await expect.element(page.getByRole('button', { name: 'Remove Design' })).toBeDisabled();
      await userEvent.click(part(el, 'icon')!, { force: true });
      expect(spy).not.toHaveBeenCalled();
    });

    test('Delete does nothing on a tag that is not removable', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable>Design</ui-tag>`);
      const spy = vi.fn();
      el.addEventListener('ui-remove', spy);
      el.focus();
      await userEvent.keyboard('{Delete}');
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('selectable', () => {
    test('renders a toggle button with aria-pressed', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable>Open</ui-tag>`);
      const toggle = page.getByRole('button', { name: 'Open' });
      await expect.element(toggle).toHaveAttribute('aria-pressed', 'false');
      el.selected = true;
      await expect.element(toggle).toHaveAttribute('aria-pressed', 'true');
      expect(part(el, 'label')).toBeNull();
    });

    test('clicking toggles selected and fires ui-change with the new state', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable>Open</ui-tag>`);
      const spy = vi.fn();
      document.addEventListener('ui-change', spy);
      await userEvent.click(page.getByRole('button', { name: 'Open' }));
      expect(el.selected).toBe(true);
      await userEvent.click(page.getByRole('button', { name: 'Open' }));
      document.removeEventListener('ui-change', spy);
      expect(el.selected).toBe(false);
      expect(spy.mock.calls.map(([e]) => (e as CustomEvent).detail)).toEqual([
        { selected: true },
        { selected: false },
      ]);
      const event = spy.mock.calls[0]![0] as CustomEvent;
      expect(event.bubbles && event.composed && event.cancelable).toBe(true);
    });

    test('preventDefault() on ui-change keeps the old state', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable>Open</ui-tag>`);
      el.addEventListener('ui-change', (e) => e.preventDefault());
      await userEvent.click(page.getByRole('button', { name: 'Open' }));
      expect(el.selected).toBe(false);
      expect(el.hasAttribute('selected')).toBe(false);
    });

    test('a disabled selectable tag cannot be toggled', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable disabled>Open</ui-tag>`);
      await expect.element(page.getByRole('button', { name: 'Open' })).toBeDisabled();
      await userEvent.click(part(el, 'control')!, { force: true });
      expect(el.selected).toBe(false);
    });

    test('selectable and removable: two buttons, two tab stops', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable removable>Open</ui-tag>`);
      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'control'));
      await userEvent.tab();
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'icon'));
    });

    test('Backspace on the toggle removes a removable tag without toggling it', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable removable>Open</ui-tag>`);
      const spy = vi.fn();
      el.addEventListener('ui-remove', spy);
      el.focus();
      await userEvent.keyboard('{Backspace}');
      expect(spy).toHaveBeenCalledOnce();
      expect(el.selected).toBe(false);
    });
  });

  describe('events', () => {
    test('setting properties from code fires no events', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable removable>A</ui-tag>`);
      const spy = vi.fn();
      for (const type of ['ui-remove', 'ui-change', 'click', 'input', 'change'])
        el.addEventListener(type, spy);
      el.selected = true;
      el.removable = false;
      el.disabled = true;
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('focus and keyboard', () => {
    test('focus() delegates to the first button', async () => {
      const el = await fixture<UiTag>(html`<ui-tag removable>A</ui-tag>`);
      el.focus();
      expect(document.activeElement).toBe(el);
      expect(el.shadowRoot!.activeElement).toBe(part(el, 'icon'));
    });

    test('every key in tagKeyboard works on the toggle', async () => {
      const el = await fixture<UiTag>(html`<ui-tag selectable removable>A</ui-tag>`);
      const removed = vi.fn();
      el.addEventListener('ui-remove', removed);
      await testKeyboardMap(el, tagKeyboard, {
        setup: () => {
          removed.mockClear();
          el.selected = false;
          part(el, 'control')!.focus();
        },
        expect: {
          Enter: () => expect(el.selected).toBe(true),
          ' ': () => expect(el.selected).toBe(true),
          Delete: () => expect(removed).toHaveBeenCalledOnce(),
          Backspace: () => expect(removed).toHaveBeenCalledOnce(),
        },
      });
    });

    test('every key in tagKeyboard removes from the remove button', async () => {
      const el = await fixture<UiTag>(html`<ui-tag removable>A</ui-tag>`);
      const removed = vi.fn();
      el.addEventListener('ui-remove', removed);
      const once = () => expect(removed).toHaveBeenCalledOnce();
      await testKeyboardMap(el, tagKeyboard, {
        setup: () => {
          removed.mockClear();
          el.focus();
        },
        expect: { Enter: once, ' ': once, Delete: once, Backspace: once },
      });
    });
  });

  describe('RTL', () => {
    test('puts the remove button at the inline end under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl"><ui-tag removable>تصميم</ui-tag></div>`,
      );
      const el = wrapper.querySelector('ui-tag')!;
      await el.updateComplete;
      const icon = part(el, 'icon')!.getBoundingClientRect();
      const label = part(el, 'label')!.getBoundingClientRect();
      // The button overlaps the label's end padding a little, by design.
      expect(icon.left).toBeLessThan(label.left);
      expect(icon.right).toBeLessThan(label.right);
    });
  });

  describe('lifecycle', () => {
    test('only removable tags subscribe to language changes', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div><ui-tag>A</ui-tag><ui-tag removable>B</ui-tag></div>`,
      );
      const [plain, removable] = wrapper.querySelectorAll('ui-tag');
      await removable!.updateComplete;
      const plainUpdate = vi.spyOn(plain!, 'requestUpdate');
      const removableUpdate = vi.spyOn(removable!, 'requestUpdate');
      document.documentElement.lang = 'de';
      await new Promise((done) => queueMicrotask(() => done(undefined)));
      expect(removableUpdate).toHaveBeenCalled();
      expect(plainUpdate).not.toHaveBeenCalled();
    });
  });
});

describe('forced colours', () => {
  test('a selected tag keeps its text readable on Highlight', async (context) => {
    const el = await fixture<UiTag>(html`<ui-tag selectable selected>Open</ui-tag>`);
    await withForcedHighlight(context, () => {
      expect(highlightPaint(el)).toEqual({ highlight: true, adjust: 'none' });
    });
  });
});
