// Browser tests for ui-link (TDD §8, §12, §17, §21): rendering, external and new-tab handling,
// translated strings, events, keyboard, focus and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { en, registerTranslation } from '@heliumui/core/localize';

import './define.js';
import { UiLink, linkKeyboard } from './link.js';

const control = (el: UiLink) => el.shadowRoot!.querySelector('a')!;
const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);

registerTranslation({ ...en, $code: 'de', opensInNewTab: 'öffnet in einem neuen Tab' });

afterEach(() => {
  document.documentElement.lang = '';
  vi.restoreAllMocks();
});

describe('ui-link', () => {
  describe('rendering', () => {
    test('defines ui-link with the documented defaults', async () => {
      const el = await fixture<UiLink>(html`<ui-link href="#a">Docs</ui-link>`);
      expect(customElements.get('ui-link')).toBe(UiLink);
      expect(el.variant).toBe('inline');
      expect(el.external).toBe(false);
      expect(el.getAttribute('variant')).toBe('inline');
      expect(getComputedStyle(el).display).toBe('inline');
    });

    test('renders a native link named by its content', async () => {
      await fixture(html`<ui-link href="#docs">Read the docs</ui-link>`);
      const link = page.getByRole('link', { name: 'Read the docs' });
      await expect.element(link).toHaveAttribute('href', '#docs');
      await expect.element(link).not.toHaveAttribute('target');
      await expect.element(link).not.toHaveAttribute('rel');
    });

    test('reflects href, target, rel, variant and external', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiLink>(html`<ui-link>Docs</ui-link>`);
      el.href = '#x';
      el.target = '_self';
      el.rel = 'nofollow';
      el.variant = 'standalone';
      el.external = true;
      await el.updateComplete;
      for (const [name, value] of [
        ['href', '#x'],
        ['target', '_self'],
        ['rel', 'nofollow'],
        ['variant', 'standalone'],
        ['external', ''],
      ])
        expect(el.getAttribute(name!)).toBe(value);
      expect(control(el).getAttribute('rel')).toBe('nofollow');
    });

    test('inline links are underlined; standalone links only on hover', async () => {
      const inline = await fixture<UiLink>(html`<ui-link href="#a">A</ui-link>`);
      expect(getComputedStyle(control(inline)).textDecorationLine).toBe('underline');
      const standalone = await fixture<UiLink>(
        html`<ui-link href="#b" variant="standalone">B</ui-link>`,
      );
      expect(getComputedStyle(control(standalone)).textDecorationLine).toBe('none');
      await userEvent.hover(page.getByRole('link', { name: 'B' }));
      expect(getComputedStyle(control(standalone)).textDecorationLine).toBe('underline');
    });

    test('does not render the icon part without external', async () => {
      const el = await fixture<UiLink>(html`<ui-link href="#a">A</ui-link>`);
      expect(part(el, 'icon')).toBeNull();
    });

    test('wraps inside running text', async () => {
      const p = await fixture<HTMLParagraphElement>(html`
        <p style="inline-size: 12ch">
          Before <ui-link href="#a">a fairly long link that has to wrap</ui-link> after
        </p>
      `);
      const el = p.querySelector('ui-link')!;
      await el.updateComplete;
      expect(control(el).getClientRects().length).toBeGreaterThan(1);
    });
  });

  describe('new tab and external', () => {
    test('target="_blank" adds noopener and tells screen readers', async () => {
      await fixture(html`<ui-link href="#a" target="_blank">Pricing</ui-link>`);
      const link = page.getByRole('link', { name: 'Pricing (opens in a new tab)' });
      await expect.element(link).toHaveAttribute('rel', 'noopener noreferrer');
      await expect.element(link).toHaveAttribute('target', '_blank');
    });

    test('an explicit rel wins over the default for _blank', async () => {
      const el = await fixture<UiLink>(
        html`<ui-link href="#a" target="_blank" rel="noopener">A</ui-link>`,
      );
      expect(control(el).getAttribute('rel')).toBe('noopener');
    });

    test('external shows the icon and opens in a new tab', async () => {
      const el = await fixture<UiLink>(html`<ui-link href="#a" external>Partner site</ui-link>`);
      const link = page.getByRole('link', { name: 'Partner site (opens in a new tab)' });
      await expect.element(link).toHaveAttribute('target', '_blank');
      const icon = part(el, 'icon')!;
      expect(icon.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
      expect(el.target).toBeUndefined();
    });

    test('external with an explicit target keeps it and says nothing about tabs', async () => {
      const el = await fixture<UiLink>(
        html`<ui-link href="#a" external target="_self">Partner site</ui-link>`,
      );
      await expect
        .element(page.getByRole('link', { name: 'Partner site', exact: true }))
        .toBeVisible();
      expect(control(el).getAttribute('target')).toBe('_self');
      expect(part(el, 'icon')).not.toBeNull();
    });

    test('the new-tab text follows the page language', async () => {
      document.documentElement.lang = 'de';
      await fixture(html`<ui-link href="#a" target="_blank">Preise</ui-link>`);
      await expect
        .element(page.getByRole('link', { name: 'Preise (öffnet in einem neuen Tab)' }))
        .toBeVisible();
      document.documentElement.lang = 'en';
      await expect
        .element(page.getByRole('link', { name: 'Preise (opens in a new tab)' }))
        .toBeVisible();
    });
  });

  describe('accessibility', () => {
    test('warns without href', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiLink>(html`<ui-link>Nowhere</ui-link>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-link> needs an href'));
      expect(control(el).hasAttribute('href')).toBe(false);
    });

    test('does not warn with href', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<ui-link href="#a">A</ui-link>`);
      expect(warn).not.toHaveBeenCalled();
    });
  });

  describe('events', () => {
    test('a user click reaches listeners on the host and the document', async () => {
      const onClick = vi.fn((event: Event) => event.preventDefault());
      await fixture(html`<ui-link href="#clicked" @click=${onClick}>Go</ui-link>`);
      const onDocument = vi.fn();
      document.addEventListener('click', onDocument);
      await userEvent.click(page.getByRole('link', { name: 'Go' }));
      document.removeEventListener('click', onDocument);
      expect(onClick).toHaveBeenCalledOnce();
      expect(onDocument).toHaveBeenCalledOnce();
    });

    test('setting properties from code fires no events', async () => {
      const el = await fixture<UiLink>(html`<ui-link href="#a">A</ui-link>`);
      const spy = vi.fn();
      for (const type of ['click', 'input', 'change']) el.addEventListener(type, spy);
      el.href = '#b';
      el.external = true;
      el.variant = 'standalone';
      await el.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('focus and keyboard', () => {
    test('focus() delegates to the inner link', async () => {
      const el = await fixture<UiLink>(html`<ui-link href="#a">A</ui-link>`);
      el.focus();
      expect(document.activeElement).toBe(el);
      expect(el.shadowRoot!.activeElement).toBe(control(el));
    });

    test('is reachable with Tab', async () => {
      const el = await fixture<UiLink>(html`<ui-link href="#a">A</ui-link>`);
      await userEvent.tab();
      expect(document.activeElement).toBe(el);
    });

    test('every key in linkKeyboard follows the link', async () => {
      const el = await fixture<UiLink>(html`<ui-link href="#keyboard">A</ui-link>`);
      const onClick = vi.fn((event: Event) => event.preventDefault());
      el.addEventListener('click', onClick);
      await testKeyboardMap(el, linkKeyboard, {
        expect: { Enter: () => expect(onClick).toHaveBeenCalledOnce() },
      });
    });
  });

  describe('RTL', () => {
    test('puts the external icon at the inline end under dir="rtl"', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl"><ui-link href="#a" external>שותף</ui-link></div>`,
      );
      const el = wrapper.querySelector('ui-link')!;
      await el.updateComplete;
      const icon = part(el, 'icon')!.getBoundingClientRect();
      const text = control(el).getClientRects()[0]!;
      expect(icon.left).toBeLessThanOrEqual(text.left + 1);
    });
  });

  describe('lifecycle', () => {
    test('only new-tab links subscribe to language changes', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <ui-link href="#a">A</ui-link><ui-link href="#b" target="_blank">B</ui-link>
        </div>`,
      );
      const [plain, newTab] = wrapper.querySelectorAll('ui-link');
      await newTab!.updateComplete;
      const plainUpdate = vi.spyOn(plain!, 'requestUpdate');
      const newTabUpdate = vi.spyOn(newTab!, 'requestUpdate');
      document.documentElement.lang = 'de';
      await new Promise((done) => queueMicrotask(() => done(undefined)));
      expect(newTabUpdate).toHaveBeenCalled();
      expect(plainUpdate).not.toHaveBeenCalled();
    });
  });
});
