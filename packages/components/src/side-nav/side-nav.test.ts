// Browser tests for ui-side-nav, ui-side-nav-group and ui-side-nav-item (TDD §8, §12, §21): a
// navigation landmark with a list of links and disclosure groups, the current page, the
// icon-only (rail) layout and RTL.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiSideNav, UiSideNavGroup, UiSideNavItem, sideNavKeyboard } from './define.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

/** The deeply focused element. */
function active(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

const icon = (name: string) =>
  html`<svg slot="icon" data-icon=${name} width="16" height="16"></svg>`;

async function render(
  template = html`
    <ui-side-nav label="Main">
      <ui-side-nav-item href="/home">${icon('home')}Home</ui-side-nav-item>
      <ui-side-nav-group label="Orders">
        ${icon('box')}
        <ui-side-nav-item href="/orders/open" current>Open orders</ui-side-nav-item>
        <ui-side-nav-item href="/orders/archive">Archive</ui-side-nav-item>
      </ui-side-nav-group>
      <ui-side-nav-item href="/settings">${icon('cog')}Settings</ui-side-nav-item>
    </ui-side-nav>
  `,
) {
  const el = await fixture<UiSideNav>(template);
  const entries = [...el.querySelectorAll<UiSideNavItem | UiSideNavGroup>('*')].filter(
    (e) => e instanceof UiSideNavItem || e instanceof UiSideNavGroup,
  );
  await Promise.all(entries.map((e) => e.updateComplete));
  const group = el.querySelector('ui-side-nav-group')!;
  const items = [...el.querySelectorAll('ui-side-nav-item')];
  return { el, group, items };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ui-side-nav', () => {
  describe('rendering and semantics', () => {
    test('defines the tags with the documented defaults', async () => {
      const { el, group, items } = await render();
      expect(customElements.get('ui-side-nav')).toBe(UiSideNav);
      expect(customElements.get('ui-side-nav-group')).toBe(UiSideNavGroup);
      expect(customElements.get('ui-side-nav-item')).toBe(UiSideNavItem);
      expect([el.label, el.collapsed]).toEqual(['Main', false]);
      expect([group.label, group.expanded]).toEqual(['Orders', false]);
      expect([items[0]!.href, items[0]!.current]).toEqual(['/home', false]);
      expect(part(el, 'body').getAttribute('role')).toBe('list');
      expect([group, ...items].every((e) => e.getAttribute('role') === 'listitem')).toBe(true);
    });

    test('is a navigation landmark named by label with links', async () => {
      await render();
      await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
      await expect
        .element(page.getByRole('link', { name: 'Settings' }))
        .toHaveAttribute('href', '/settings');
    });

    test('current marks the page the user is on', async () => {
      const { group, items } = await render();
      group.expanded = true;
      await group.updateComplete;
      await expect
        .element(page.getByRole('link', { name: 'Open orders' }))
        .toHaveAttribute('aria-current', 'page');
      expect(part(items[0]!, 'control').hasAttribute('aria-current')).toBe(false);
      items[1]!.current = false;
      items[0]!.current = true;
      await items[0]!.updateComplete;
      await items[1]!.updateComplete;
      expect(part(items[0]!, 'control').getAttribute('aria-current')).toBe('page');
      expect(part(items[1]!, 'control').hasAttribute('aria-current')).toBe(false);
      expect(items[0]!.getAttribute('current')).toBe('');
    });

    test('without a label it is a list without a landmark of its own', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { el } = await render(
        html`<ui-side-nav><ui-side-nav-item href="/a">A</ui-side-nav-item></ui-side-nav>`,
      );
      expect(el.shadowRoot!.querySelector('nav')).toBeNull();
      expect(page.getByRole('navigation').query()).toBeNull();
      await expect.element(page.getByRole('list')).toBeVisible();
    });

    test('an item without href is text', async () => {
      await render(
        html`<ui-side-nav label="Main"><ui-side-nav-item>Reports</ui-side-nav-item></ui-side-nav>`,
      );
      const item = document.querySelector('ui-side-nav-item')!;
      expect(part(item, 'control').localName).toBe('span');
      expect(page.getByRole('link').all()).toHaveLength(0);
    });

    test('hides the icon wrapper when there is no icon', async () => {
      const { group, items } = await render();
      expect(part(items[0]!, 'icon').hidden).toBe(false);
      expect(part(items[1]!, 'icon').hidden).toBe(true);
      expect(part(group, 'icon').hidden).toBe(false);
    });

    test('warns without a label or group name', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await fixture(html`<nav aria-label="Main"><ui-side-nav></ui-side-nav></nav>`);
      await fixture(html`<ui-app-shell><ui-side-nav slot="nav"></ui-side-nav></ui-app-shell>`);
      await fixture(html`<ui-side-nav-group><span slot="label">Rich</span></ui-side-nav-group>`);
      expect(warn).not.toHaveBeenCalled();
      await fixture(html`<ui-side-nav></ui-side-nav>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a `label`'));
      await fixture(html`<ui-side-nav-group></ui-side-nav-group>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('needs a name'));
    });
  });

  describe('groups', () => {
    test('a group is a disclosure button that shows its list of items', async () => {
      const { group } = await render();
      const button = page.getByRole('button', { name: 'Orders' });
      await expect.element(button).toHaveAttribute('aria-expanded', 'false');
      expect(part(group, 'body').hidden).toBe(true);
      // WebKit's role query still finds links slotted into a hidden body, so check that the
      // link has no box instead.
      await expect.element(page.getByText('Archive')).not.toBeVisible();
      await button.click();
      await expect.element(button).toHaveAttribute('aria-expanded', 'true');
      expect(group.expanded).toBe(true);
      expect(part(group, 'body').getAttribute('role')).toBe('list');
      await expect.element(page.getByRole('link', { name: 'Archive' })).toBeVisible();
    });

    test('the user toggles fire cancelable ui-open and ui-close', async () => {
      const { group } = await render();
      const events: string[] = [];
      document.addEventListener('ui-open', (e) => events.push(e.type));
      document.addEventListener('ui-close', (e) => events.push(e.type));
      const button = page.getByRole('button', { name: 'Orders' });
      await button.click();
      await button.click();
      expect(events).toEqual(['ui-open', 'ui-close']);
      const prevent = (e: Event) => e.preventDefault();
      group.addEventListener('ui-open', prevent);
      await button.click();
      expect(group.expanded).toBe(false);
      group.removeEventListener('ui-open', prevent);
    });

    test('setting expanded from code fires nothing', async () => {
      const { group } = await render();
      const spy = vi.fn();
      group.addEventListener('ui-open', spy);
      group.addEventListener('ui-close', spy);
      group.expanded = true;
      await group.updateComplete;
      group.expanded = false;
      await group.updateComplete;
      expect(spy).not.toHaveBeenCalled();
    });

    test('nested items are indented by --ui-side-nav-indent', async () => {
      const { el, group, items } = await render();
      el.style.setProperty('--ui-side-nav-indent', '16px'); // unit tests load no tokens
      group.expanded = true;
      await group.updateComplete;
      const top = part(items[0]!, 'control').getBoundingClientRect();
      const nested = part(items[1]!, 'control').getBoundingClientRect();
      expect(nested.left - top.left).toBeCloseTo(16, 0);
    });
  });

  describe('collapsed (rail)', () => {
    test('shows only the icons; names stay the accessible names and tooltips', async () => {
      const { el, group, items } = await render();
      el.collapsed = true;
      await el.updateComplete;
      await Promise.all([group, ...items].map((e) => e.updateComplete));
      expect(items[0]!.matches(':state(rail)')).toBe(true);
      expect(part(items[0]!, 'label').getBoundingClientRect().width).toBeLessThanOrEqual(1);
      await expect.element(page.getByRole('link', { name: 'Home' })).toBeVisible();
      expect(part(items[0]!, 'control').title).toBe('Home');
      expect(part(group, 'control').title).toBe('Orders');
      expect(part(group, 'suffix').checkVisibility()).toBe(false);
      expect(el.getBoundingClientRect().width).toBeLessThan(64);
      el.collapsed = false;
      await el.updateComplete;
      await items[0]!.updateComplete;
      expect(items[0]!.matches(':state(rail)')).toBe(false);
      expect(part(items[0]!, 'control').hasAttribute('title')).toBe(false);
    });

    test('items added to a collapsed navigation start collapsed', async () => {
      const { el } = await render(html`<ui-side-nav label="Main" collapsed></ui-side-nav>`);
      const item = document.createElement('ui-side-nav-item');
      item.textContent = 'Later';
      el.append(item);
      await item.updateComplete;
      expect(item.matches(':state(rail)')).toBe(true);
    });
  });

  describe('RTL', () => {
    test('nested items are indented from the right', async () => {
      const wrapper = await fixture<HTMLDivElement>(html`
        <div dir="rtl">
          <ui-side-nav label="Main" style="--ui-side-nav-indent: 16px">
            <ui-side-nav-item href="/a">A</ui-side-nav-item>
            <ui-side-nav-group label="G" expanded>
              <ui-side-nav-item href="/b">B</ui-side-nav-item>
            </ui-side-nav-group>
          </ui-side-nav>
        </div>
      `);
      const [a, b] = [...wrapper.querySelectorAll('ui-side-nav-item')];
      await a!.updateComplete;
      await b!.updateComplete;
      const top = part(a!, 'control').getBoundingClientRect();
      const nested = part(b!, 'control').getBoundingClientRect();
      expect(top.right - nested.right).toBeCloseTo(16, 0);
    });
  });

  describe('keyboard', () => {
    test('follows sideNavKeyboard', async () => {
      const { el, group, items } = await render();
      const nav = vi.fn((e: Event) => e.preventDefault());
      el.addEventListener('click', nav);
      await testKeyboardMap(el, sideNavKeyboard, {
        setup: async ({ action }) => {
          group.expanded = false;
          await group.updateComplete;
          if (action.startsWith('On a group')) part(group, 'control').focus();
          else part(items[0]!, 'control').focus();
        },
        expect: {
          Tab: () => expect(active()).toBe(part(group, 'control')),
          Enter: ({ action }) =>
            action.startsWith('On a group')
              ? expect(group.expanded).toBe(true)
              : expect(nav).toHaveBeenCalled(),
          ' ': () => expect(group.expanded).toBe(true),
        },
      });
    });

    test('Tab skips the items of a collapsed group', async () => {
      const { items } = await render();
      part(items[0]!, 'control').focus();
      await userEvent.tab();
      await userEvent.tab();
      expect(active()).toBe(part(items[3]!, 'control'));
    });
  });
});
