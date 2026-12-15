// Browser tests for ui-app-shell (TDD §8, §12, §21): landmarks, the skip link, the layout in
// the wide and narrow (collapsed) widths, the navigation button, events only on user action,
// Escape, RTL and listener cleanup.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiAppShell, appShellKeyboard } from './app-shell.js';

const tokens =
  '--ui-border-width: 1px; --ui-control-height-md: 32px; --ui-space-inset-sm: 8px; --ui-space-inset-md: 12px; --ui-space-inset-lg: 16px';

const shell = (width = 1000, attrs: { navOpen?: boolean; footer?: boolean } = {}) =>
  fixture<HTMLDivElement>(html`
    <div style=${`${tokens}; inline-size: ${width}px`}>
      <ui-app-shell
        nav-label="Main"
        skip-label="Skip to content"
        ?nav-open=${attrs.navOpen}
        style="--ui-app-shell-min-height: 400px"
      >
        <span slot="header">Acme</span>
        <ul slot="nav">
          <li><a href="#a">Orders</a></li>
          <li><a href="#b">Customers</a></li>
        </ul>
        <h1>Orders</h1>
        <button>Main action</button>
        ${attrs.footer === false ? '' : html`<span slot="footer">© Acme</span>`}
      </ui-app-shell>
    </div>
  `).then(async (wrapper) => {
    const el = wrapper.querySelector('ui-app-shell')!;
    await el.updateComplete;
    await el.updateComplete;
    return el;
  });

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const skip = (el: HTMLElement) => el.shadowRoot!.querySelector<HTMLAnchorElement>('.skip')!;
const rect = (el: Element) => el.getBoundingClientRect();
const visible = (el: Element) => (el as HTMLElement).checkVisibility();
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

afterEach(() => vi.restoreAllMocks());

describe('ui-app-shell', () => {
  describe('rendering and semantics', () => {
    test('defines ui-app-shell with the documented defaults', async () => {
      const el = await shell();
      expect(customElements.get('ui-app-shell')).toBe(UiAppShell);
      expect(el.navOpen).toBe(false);
      expect(el.navLabel).toBe('Main');
      expect(el.skipLabel).toBe('Skip to content');
      expect(getComputedStyle(el).display).toBe('block');
    });

    test('renders the landmarks around the slots', async () => {
      const el = await shell();
      await expect.element(page.getByRole('banner')).toBeVisible();
      await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
      await expect.element(page.getByRole('main')).toBeVisible();
      await expect.element(page.getByRole('contentinfo')).toBeVisible();
      const slotted = (region: string, name = '') =>
        part(el, region)
          .querySelector<HTMLSlotElement>(name ? `slot[name="${name}"]` : 'slot:not([name])')!
          .assignedElements()
          .map((e) => e.textContent!.trim());
      expect(slotted('header', 'header')).toEqual(['Acme']);
      expect(slotted('nav', 'nav')).toEqual([expect.stringContaining('Orders')]);
      expect(slotted('body')).toEqual(['Orders', 'Main action']);
      expect(slotted('footer', 'footer')).toEqual(['© Acme']);
    });

    test('renders no custom elements in its shadow root', async () => {
      const el = await shell();
      const tags = [...el.shadowRoot!.querySelectorAll('*')].map((n) => n.localName);
      expect(tags.filter((t) => t.includes('-'))).toEqual([]);
    });

    test('hides empty regions and uses one column without navigation', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div style=${`${tokens}; inline-size: 800px`}>
          <ui-app-shell skip-label="Skip" style="--ui-app-shell-min-height: 0px"
            ><p>Only content</p></ui-app-shell
          >
        </div>`,
      );
      const el = wrapper.querySelector('ui-app-shell')!;
      await el.updateComplete;
      expect(part(el, 'header').hidden).toBe(true);
      expect(part(el, 'nav').hidden).toBe(true);
      expect(part(el, 'footer').hidden).toBe(true);
      expect(el.shadowRoot!.querySelector('[part="control"]')).toBeNull();
      expect(Math.round(rect(part(el, 'body')).width)).toBe(800);
    });

    test('shows a region when its slot gains content later', async () => {
      const el = await shell(1000, { footer: false });
      expect(part(el, 'footer').hidden).toBe(true);
      el.append(
        Object.assign(document.createElement('span'), { slot: 'footer', textContent: 'F' }),
      );
      await vi.waitFor(() => expect(part(el, 'footer').hidden).toBe(false));
    });

    test('warns without skip-label, and with navigation but no nav-label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const wrapper = await fixture<HTMLDivElement>(
        html`<div>
          <ui-app-shell><a slot="nav" href="#x">X</a></ui-app-shell>
        </div>`,
      );
      await wrapper.querySelector('ui-app-shell')!.updateComplete;
      const messages = warn.mock.calls.map(([m]) => String(m));
      expect(messages.some((m) => m.includes('skip-label'))).toBe(true);
      expect(messages.filter((m) => m.includes('nav-label'))).toHaveLength(1);
    });
  });

  describe('wide layout', () => {
    test('puts the navigation beside the main content, under a full-width header', async () => {
      const el = await shell(1000);
      const header = rect(part(el, 'header'));
      const nav = rect(part(el, 'nav'));
      const main = rect(part(el, 'body'));
      const footer = rect(part(el, 'footer'));
      expect(Math.round(header.width)).toBe(1000);
      expect(Math.round(nav.width)).toBe(256); // 16rem
      expect(Math.round(nav.top)).toBe(Math.round(header.bottom));
      expect(Math.round(main.left)).toBe(Math.round(nav.right));
      expect(Math.round(footer.top)).toBe(Math.round(main.bottom));
      expect(Math.round(rect(el).height)).toBeGreaterThanOrEqual(400);
      expect(visible(part(el, 'control'))).toBe(false);
    });

    test('--ui-app-shell-nav-width sets the navigation width', async () => {
      const el = await shell(1000);
      el.style.setProperty('--ui-app-shell-nav-width', '200px');
      expect(Math.round(rect(part(el, 'nav')).width)).toBe(200);
    });

    test('mirrors in RTL: the navigation is on the right', async () => {
      const wrapper = await fixture<HTMLDivElement>(
        html`<div dir="rtl" style=${`${tokens}; inline-size: 1000px`}>
          <ui-app-shell nav-label="Main" skip-label="Skip"
            ><a slot="nav" href="#x">X</a>
            <p>Main</p></ui-app-shell
          >
        </div>`,
      );
      const el = wrapper.querySelector('ui-app-shell')!;
      await el.updateComplete;
      expect(Math.round(rect(part(el, 'nav')).right)).toBe(Math.round(rect(el).right));
      expect(rect(part(el, 'body')).right).toBeLessThanOrEqual(rect(part(el, 'nav')).left + 1);
    });
  });

  describe('narrow layout', () => {
    test('collapses the navigation behind a button in the header', async () => {
      const el = await shell(600);
      const toggle = part(el, 'control');
      expect(visible(toggle)).toBe(true);
      expect(visible(part(el, 'nav'))).toBe(false);
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(toggle.getAttribute('aria-controls')).toBe('nav');
      await expect.element(page.getByRole('button', { name: 'Main', exact: true })).toBeVisible();
      expect(Math.round(rect(part(el, 'body')).width)).toBe(600);
    });

    test('the button shows the navigation above the main content and fires ui-open', async () => {
      const el = await shell(600);
      const onOpen = vi.fn();
      el.addEventListener('ui-open', onOpen);
      await page.getByRole('button', { name: 'Main', exact: true }).click();
      await el.updateComplete;
      expect(el.navOpen).toBe(true);
      expect(el.matches(':state(nav-open)')).toBe(true);
      expect(part(el, 'control').getAttribute('aria-expanded')).toBe('true');
      expect(visible(part(el, 'nav'))).toBe(true);
      expect(Math.round(rect(part(el, 'nav')).bottom)).toBe(Math.round(rect(part(el, 'body')).top));
      expect(onOpen).toHaveBeenCalledOnce();
      expect((onOpen.mock.calls[0]![0] as CustomEvent).composed).toBe(true);
    });

    test('a second click hides it and fires ui-close; cancelling keeps it', async () => {
      const el = await shell(600, { navOpen: true });
      const onClose = vi.fn((e: Event) => e.preventDefault());
      el.addEventListener('ui-close', onClose);
      await page.getByRole('button', { name: 'Main', exact: true }).click();
      expect(onClose).toHaveBeenCalledOnce();
      expect(el.navOpen).toBe(true);
      el.removeEventListener('ui-close', onClose);
      await page.getByRole('button', { name: 'Main', exact: true }).click();
      expect(el.navOpen).toBe(false);
    });

    test('Escape in the shown navigation hides it and returns focus to the button', async () => {
      const el = await shell(600, { navOpen: true });
      const onClose = vi.fn();
      el.addEventListener('ui-close', onClose);
      el.querySelector('a')!.focus();
      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      expect(el.navOpen).toBe(false);
      expect(active()).toBe(part(el, 'control'));
      expect(onClose).toHaveBeenCalledOnce();
    });

    test('Escape elsewhere, or in the wide layout, does nothing', async () => {
      const narrow = await shell(600, { navOpen: true });
      narrow.querySelector('button')!.focus(); // in main
      await userEvent.keyboard('{Escape}');
      expect(narrow.navOpen).toBe(true);
      const wide = await shell(1000, { navOpen: true });
      wide.querySelector('a')!.focus();
      await userEvent.keyboard('{Escape}');
      expect(wide.navOpen).toBe(true);
    });

    test('navOpen from code fires nothing', async () => {
      const el = await shell(600);
      const events = vi.fn();
      el.addEventListener('ui-open', events);
      el.addEventListener('ui-close', events);
      el.navOpen = true;
      await el.updateComplete;
      expect(visible(part(el, 'nav'))).toBe(true);
      el.navOpen = false;
      await el.updateComplete;
      expect(events).not.toHaveBeenCalled();
    });
  });

  describe('skip link', () => {
    test('is the first tab stop, visible only while focused, and moves focus to main', async () => {
      const el = await shell();
      const link = skip(el);
      expect(link.textContent).toBe('Skip to content');
      expect(Math.round(rect(link).width)).toBeLessThanOrEqual(1);
      await userEvent.tab();
      expect(active()).toBe(link);
      expect(rect(link).width).toBeGreaterThan(20);
      await userEvent.keyboard('{Enter}');
      expect(active()).toBe(part(el, 'body'));
      await userEvent.tab();
      expect(active()).toBe(el.querySelector('main button, button'));
    });

    test('is not rendered without skip-label', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const el = await fixture<UiAppShell>(html`<ui-app-shell><p>x</p></ui-app-shell>`);
      expect(el.shadowRoot!.querySelector('.skip')).toBeNull();
    });
  });

  describe('keyboard', () => {
    test('follows appShellKeyboard', async () => {
      const el = await shell(600);
      await testKeyboardMap(el, appShellKeyboard, {
        events: ['ui-open', 'ui-close'],
        setup: async ({ action }) => {
          el.navOpen = action.startsWith('In the shown navigation');
          await el.updateComplete;
          if (action.startsWith('Move through') || action.startsWith('On the skip link')) {
            skip(el).focus();
          }
          if (action.startsWith('On the navigation button')) part(el, 'control').focus();
          if (action.startsWith('In the shown navigation')) el.querySelector('a')!.focus();
        },
        expect: {
          Tab: () => expect(active()).toBe(part(el, 'control')),
          Escape: () => expect(active()).toBe(part(el, 'control')),
        },
      });
    });
  });

  describe('lifecycle', () => {
    test('removes its listener when disconnected', async () => {
      const el = await shell();
      const remove = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(remove.mock.calls.map(([type]) => type)).toContain('keydown');
    });
  });
});
