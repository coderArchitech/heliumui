// Browser tests for ui-tabs, ui-tab and ui-tab-panel (TDD §12, §20, §21): tablist semantics
// with IDs among light-DOM siblings, roving tabindex and the APG keyboard (RTL, vertical,
// manual activation), events from user actions only, lazy panels and overflow scrolling.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { systemColor, withForcedColors } from 'test-utils/media';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiTab, UiTabPanel, UiTabs, tabsKeyboard } from './tabs.js';

const part = (el: HTMLElement, name: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`)!;

const sections = (
  attrs: { value?: string; activation?: string; orientation?: string } = {},
) => html`
  <ui-tabs
    label="Settings"
    .value=${attrs.value ?? ''}
    activation=${attrs.activation ?? 'automatic'}
    orientation=${attrs.orientation ?? 'horizontal'}
  >
    <ui-tab value="general">General</ui-tab>
    <ui-tab value="billing">Billing</ui-tab>
    <ui-tab value="team">Team</ui-tab>
    <ui-tab-panel value="general">General settings</ui-tab-panel>
    <ui-tab-panel value="billing">Billing settings</ui-tab-panel>
    <ui-tab-panel value="team">Team settings</ui-tab-panel>
  </ui-tabs>
`;

async function settle(el: UiTabs) {
  await Promise.all([...el.tabs, ...el.panels].map((child) => child.updateComplete));
  await el.updateComplete;
  await Promise.all(el.tabs.map((tab) => tab.updateComplete));
}

async function tabs(template = sections()) {
  const root = await fixture<HTMLElement>(template);
  const el = root instanceof UiTabs ? root : root.querySelector('ui-tabs')!;
  await settle(el);
  return el;
}

const selected = (el: UiTabs) => el.tabs.map((tab) => tab.selected);
const visible = (el: UiTabs) => el.panels.map((panel) => !panel.hidden);

afterEach(() => vi.restoreAllMocks());

describe('ui-tabs', () => {
  describe('rendering and semantics', () => {
    test('defines the three tags and selects the first tab by default', async () => {
      const el = await tabs();
      expect(customElements.get('ui-tabs')).toBe(UiTabs);
      expect(customElements.get('ui-tab')).toBe(UiTab);
      expect(customElements.get('ui-tab-panel')).toBe(UiTabPanel);
      expect(el.value).toBe('general');
      expect(el.getAttribute('activation')).toBe('automatic');
      expect(el.getAttribute('orientation')).toBe('horizontal');
      expect(selected(el)).toEqual([true, false, false]);
      expect(visible(el)).toEqual([true, false, false]);
      expect(part(el, 'label').hidden).toBe(true);
    });

    test('a tablist named by label, tabs and the selected tabpanel by role', async () => {
      await tabs();
      await expect.element(page.getByRole('tablist', { name: 'Settings' })).toBeVisible();
      await expect
        .element(page.getByRole('tab', { name: 'General' }))
        .toHaveAttribute('aria-selected', 'true');
      await expect
        .element(page.getByRole('tab', { name: 'Billing' }))
        .toHaveAttribute('aria-selected', 'false');
      await expect.element(page.getByRole('tabpanel', { name: 'General' })).toBeVisible();
      expect(page.getByRole('tabpanel').elements()).toHaveLength(1);
    });

    test('links tabs and panels with generated IDs among light-DOM siblings', async () => {
      const el = await tabs();
      el.tabs.forEach((tab, i) => {
        const panel = el.panels[i]!;
        expect(tab.id).toMatch(/^ui-tab-\d+$/);
        expect(panel.id).toMatch(/^ui-tab-panel-\d+$/);
        expect(tab.getAttribute('aria-controls')).toBe(panel.id);
        expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
        expect(tab.slot).toBe('tab');
        expect(panel.tabIndex).toBe(0);
      });
    });

    test('keeps IDs the author set', async () => {
      const el = await tabs(html`
        <ui-tabs label="Docs">
          <ui-tab id="t1">One</ui-tab>
          <ui-tab-panel id="p1">First</ui-tab-panel>
        </ui-tabs>
      `);
      expect(el.tabs[0]!.getAttribute('aria-controls')).toBe('p1');
      expect(el.panels[0]!.getAttribute('aria-labelledby')).toBe('t1');
    });

    test('pairs tabs and panels by position and uses indexes when tabs have no value', async () => {
      const el = await tabs(html`
        <ui-tabs label="Docs" value="1">
          <ui-tab>One</ui-tab>
          <ui-tab>Two</ui-tab>
          <ui-tab-panel>First</ui-tab-panel>
          <ui-tab-panel>Second</ui-tab-panel>
        </ui-tabs>
      `);
      expect(selected(el)).toEqual([false, true]);
      expect(visible(el)).toEqual([false, true]);
    });

    test('pairs by value whatever the order of the panels', async () => {
      const el = await tabs(html`
        <ui-tabs label="Docs" value="b">
          <ui-tab value="a">A</ui-tab>
          <ui-tab value="b">B</ui-tab>
          <ui-tab-panel value="b">Panel B</ui-tab-panel>
          <ui-tab-panel value="a">Panel A</ui-tab-panel>
        </ui-tabs>
      `);
      expect(visible(el)).toEqual([true, false]);
      await expect.element(page.getByRole('tabpanel', { name: 'B' })).toHaveTextContent('Panel B');
    });

    test('the label slot shows a visible label that names the tab list', async () => {
      const el = await tabs(html`
        <ui-tabs>
          <span slot="label">Project</span>
          <ui-tab>One</ui-tab>
          <ui-tab-panel>First</ui-tab-panel>
        </ui-tabs>
      `);
      expect(part(el, 'label').hidden).toBe(false);
      await expect.element(page.getByRole('tablist', { name: 'Project' })).toBeVisible();
    });

    test('warns in development without a label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await tabs(html`<ui-tabs><ui-tab>One</ui-tab></ui-tabs>`);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-tabs> needs a label'));
    });

    test('a disabled tab reports aria-disabled and is never selected by default', async () => {
      const el = await tabs(html`
        <ui-tabs label="Docs">
          <ui-tab disabled>One</ui-tab>
          <ui-tab>Two</ui-tab>
        </ui-tabs>
      `);
      expect(el.tabs[0]!.getAttribute('aria-disabled')).toBe('true');
      expect(el.value).toBe('1');
      el.tabs[0]!.disabled = false;
      await el.tabs[0]!.updateComplete;
      await settle(el);
      expect(el.tabs[0]!.hasAttribute('aria-disabled')).toBe(false);
    });

    test('vertical orientation sets aria-orientation and lays the strip beside the panels', async () => {
      const el = await tabs(sections({ orientation: 'vertical' }));
      const list = el.shadowRoot!.querySelector('[role="tablist"]')!;
      expect(list.getAttribute('aria-orientation')).toBe('vertical');
      const [a, b] = el.tabs.map((tab) => tab.getBoundingClientRect());
      expect(b!.top).toBeGreaterThan(a!.top);
      expect(part(el, 'body').getBoundingClientRect().left).toBeGreaterThan(a!.right - 1);
    });
  });

  describe('selection and events', () => {
    test('clicking a tab selects it and fires a bubbling, composed ui-change', async () => {
      const el = await tabs();
      const spy = vi.fn();
      document.addEventListener('ui-change', spy);
      try {
        await userEvent.click(el.tabs[1]!);
        await settle(el);
      } finally {
        document.removeEventListener('ui-change', spy);
      }
      expect(spy).toHaveBeenCalledOnce();
      const event = spy.mock.calls[0]![0] as CustomEvent;
      expect(event.detail).toEqual({ value: 'billing' });
      expect(event.composed).toBe(true);
      expect(el.value).toBe('billing');
      expect(visible(el)).toEqual([false, true, false]);
    });

    test('clicking the selected tab, a disabled tab or the strip fires nothing', async () => {
      const el = await tabs();
      el.tabs[2]!.disabled = true;
      await settle(el);
      const spy = vi.fn();
      el.addEventListener('ui-change', spy);
      await userEvent.click(el.tabs[0]!);
      await userEvent.click(el.tabs[2]!, { force: true });
      await userEvent.click(el.panels[0]!);
      expect(spy).not.toHaveBeenCalled();
      expect(el.value).toBe('general');
    });

    test('preventDefault() on ui-change keeps the current tab', async () => {
      const el = await tabs();
      el.addEventListener('ui-change', (event) => event.preventDefault());
      await userEvent.click(el.tabs[1]!);
      await settle(el);
      expect(el.value).toBe('general');
      expect(selected(el)).toEqual([true, false, false]);
    });

    test('setting value from code selects that tab and fires nothing', async () => {
      const el = await tabs();
      const spy = vi.fn();
      el.addEventListener('ui-change', spy);
      el.value = 'team';
      await settle(el);
      expect(selected(el)).toEqual([false, false, true]);
      expect(visible(el)).toEqual([false, false, true]);
      expect(el.getAttribute('value')).toBe('team');
      expect(spy).not.toHaveBeenCalled();
    });

    test('an unknown value falls back to the first enabled tab', async () => {
      const el = await tabs(sections({ value: 'nope' }));
      expect(el.value).toBe('general');
    });

    test('tabs added later are linked, and value applies to them', async () => {
      const el = await tabs();
      const tab = Object.assign(document.createElement('ui-tab'), { value: 'audit' });
      tab.textContent = 'Audit';
      const panel = Object.assign(document.createElement('ui-tab-panel'), { value: 'audit' });
      panel.textContent = 'Audit log';
      el.append(tab, panel);
      el.value = 'audit';
      await settle(el);
      await settle(el);
      expect(tab.selected).toBe(true);
      expect(panel.hidden).toBe(false);
      expect(tab.getAttribute('aria-controls')).toBe(panel.id);
    });

    test('a lazy panel adds its template content the first time it is shown', async () => {
      const el = await tabs(html`
        <ui-tabs label="Docs">
          <ui-tab>One</ui-tab>
          <ui-tab>Two</ui-tab>
          <ui-tab-panel>First</ui-tab-panel>
          <ui-tab-panel
            ><template><p>Loaded later</p></template></ui-tab-panel
          >
        </ui-tabs>
      `);
      const lazy = el.panels[1]!;
      expect(lazy.querySelector('p')).toBeNull();
      el.value = '1';
      await settle(el);
      expect(lazy.querySelector('p')?.textContent).toBe('Loaded later');
      expect(lazy.querySelector('template')).toBeNull();
      el.value = '0';
      await settle(el);
      el.value = '1';
      await settle(el);
      expect(lazy.querySelectorAll('p')).toHaveLength(1);
    });
  });

  describe('keyboard and focus', () => {
    test('one tab stop: the selected tab, then its panel', async () => {
      const root = await fixture<HTMLDivElement>(html`
        <div><button>Before</button>${sections({ value: 'billing' })}</div>
      `);
      const el = root.querySelector('ui-tabs')!;
      await settle(el);
      expect(el.tabs.map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);
      root.querySelector('button')!.focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(el.tabs[1]);
      await userEvent.tab();
      expect(document.activeElement).toBe(el.panels[1]);
    });

    test('automatic activation: arrows move focus and select, wrapping, skipping disabled tabs', async () => {
      const el = await tabs();
      el.tabs[1]!.disabled = true;
      await settle(el);
      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(el.tabs[2]);
      expect(el.value).toBe('team');
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe('general');
      await userEvent.keyboard('{ArrowLeft}');
      expect(el.value).toBe('team');
    });

    test('manual activation: arrows only move focus; Enter and Space select', async () => {
      const el = await tabs(sections({ activation: 'manual' }));
      const spy = vi.fn();
      el.addEventListener('ui-change', spy);
      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(el.tabs[1]);
      expect(el.value).toBe('general');
      expect(spy).not.toHaveBeenCalled();
      await userEvent.keyboard('{Enter}');
      await settle(el);
      expect(el.value).toBe('billing');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard(' ');
      await settle(el);
      expect(el.value).toBe('team');
      expect(spy).toHaveBeenCalledTimes(2);
    });

    test('every key in tabsKeyboard works', async () => {
      const root = await fixture<HTMLDivElement>(html`
        <div>${sections({ value: 'billing' })}<button>After</button></div>
      `);
      const el = root.querySelector('ui-tabs')!;
      await settle(el);
      await testKeyboardMap(el, tabsKeyboard, {
        setup: async ({ key }) => {
          el.activation = key === 'Enter' || key === ' ' ? 'manual' : 'automatic';
          el.orientation = key === 'ArrowDown' || key === 'ArrowUp' ? 'vertical' : 'horizontal';
          el.value = 'billing';
          await settle(el);
          if (key === 'Enter' || key === ' ') {
            el.tabs[2]!.focus();
          } else el.focus();
        },
        expect: {
          Tab: () => expect(document.activeElement).toBe(el.panels[1]),
          ArrowRight: () => expect(el.value).toBe('team'),
          ArrowLeft: () => expect(el.value).toBe('general'),
          ArrowDown: () => expect(el.value).toBe('team'),
          ArrowUp: () => expect(el.value).toBe('general'),
          Home: () => expect(el.value).toBe('general'),
          End: () => expect(el.value).toBe('team'),
          Enter: () => expect(el.value).toBe('team'),
          ' ': () => expect(el.value).toBe('team'),
        },
      });
    });

    test('ArrowLeft and ArrowRight swap under dir="rtl"', async () => {
      const el = await tabs(html`<div dir="rtl">${sections({ value: 'billing' })}</div>`);
      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe('general');
      await userEvent.keyboard('{ArrowLeft}');
      expect(el.value).toBe('billing');
    });

    test('vertical tabs ignore ArrowLeft and ArrowRight', async () => {
      const el = await tabs(sections({ orientation: 'vertical' }));
      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(el.tabs[0]);
      await userEvent.keyboard('{ArrowDown}');
      expect(el.value).toBe('billing');
    });

    test('shows a focus ring on the tab for keyboard focus', async () => {
      // The ring's width and colour are tokens, which this page does not load.
      const el = await tabs(html`
        <ui-tabs
          label="L"
          style="--ui-focus-ring-width: 2px; --ui-color-focus-ring: blue; --ui-focus-ring-offset: 2px"
        >
          <ui-tab>A</ui-tab>
        </ui-tabs>
      `);
      await userEvent.tab();
      expect(el.tabs[0]!.matches(':focus-visible')).toBe(true);
      expect(getComputedStyle(el.tabs[0]!).outlineStyle).toBe('solid');
    });
  });

  describe('overflow', () => {
    test('a strip that does not fit scrolls and shows the scroll buttons', async () => {
      const el = await tabs(html`
        <ui-tabs label="Many" style="inline-size: 240px">
          ${Array.from({ length: 12 }, (_, i) => html`<ui-tab>Section ${i + 1}</ui-tab>`)}
        </ui-tabs>
      `);
      const list = el.shadowRoot!.querySelector<HTMLElement>('[role="tablist"]')!;
      const buttons = [...el.shadowRoot!.querySelectorAll<HTMLElement>('.scroll')];
      await expect.poll(() => getComputedStyle(buttons[1]!).display).not.toBe('none');
      expect(buttons[1]!.getAttribute('aria-hidden')).toBe('true');
      list.style.scrollBehavior = 'auto';
      buttons[1]!.click();
      expect(list.scrollLeft).toBeGreaterThan(0);
      buttons[0]!.click();
      expect(list.scrollLeft).toBe(0);
    });

    test('scroll buttons scroll towards the inline end in RTL', async () => {
      const el = await tabs(html`
        <div dir="rtl">
          <ui-tabs label="Many" style="inline-size: 240px">
            ${Array.from({ length: 12 }, (_, i) => html`<ui-tab>Section ${i + 1}</ui-tab>`)}
          </ui-tabs>
        </div>
      `);
      const list = el.shadowRoot!.querySelector<HTMLElement>('[role="tablist"]')!;
      list.style.scrollBehavior = 'auto';
      el.shadowRoot!.querySelectorAll<HTMLElement>('.scroll')[1]!.click();
      expect(list.scrollLeft).toBeLessThan(0);
    });

    test('a strip that fits shows no scroll buttons', async () => {
      const el = await tabs();
      await new Promise(requestAnimationFrame);
      const button = el.shadowRoot!.querySelector<HTMLElement>('.scroll')!;
      expect(getComputedStyle(button).display).toBe('none');
    });
  });

  describe('lifecycle', () => {
    test('removes its listeners on disconnect', async () => {
      const el = await tabs();
      const remove = vi.spyOn(el, 'removeEventListener');
      el.remove();
      expect(remove).toHaveBeenCalledWith('click', expect.any(Function));
      expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function));
    });
  });
});

describe('forced colours', () => {
  /** The selected tab's indicator bar: forced colours drop the box shadow used elsewhere. */
  const bar = (tab: Element) => {
    const style = getComputedStyle(tab, '::after');
    return {
      shown: style.content !== 'none',
      highlight: style.backgroundColor === systemColor('Highlight'),
      size: [style.inlineSize, style.blockSize],
    };
  };

  test('the selected tab shows a Highlight bar on its block-end edge', async (context) => {
    const el = await tabs(sections({ value: 'billing' }));
    await withForcedColors(context, () => {
      const [general, billing] = el.tabs;
      expect(bar(billing!)).toMatchObject({ shown: true, highlight: true });
      expect(bar(billing!).size[1]).toBe('3px');
      expect(bar(general!).shown).toBe(false);
    });
  });

  test('in a vertical strip the bar is on the inline-end edge, in either direction', async (context) => {
    const el = await tabs(sections({ value: 'billing', orientation: 'vertical' }));
    await withForcedColors(context, async () => {
      const billing = el.tabs[1]!;
      const edge = () => {
        const style = getComputedStyle(billing, '::after');
        return {
          width: style.inlineSize,
          left: parseFloat(style.left),
          right: parseFloat(style.right),
        };
      };
      expect(bar(billing)).toMatchObject({ shown: true, highlight: true });
      expect(edge()).toMatchObject({ width: '3px', right: 0 });
      el.dir = 'rtl';
      await settle(el);
      expect(edge()).toMatchObject({ width: '3px', left: 0 });
    });
  });
});
