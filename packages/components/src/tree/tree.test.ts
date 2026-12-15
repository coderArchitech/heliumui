// Browser tests for ui-tree and ui-tree-item (TDD §12, §20, §21): tree semantics on light-DOM
// items, the APG tree keyboard (roving focus, expand/collapse, parent/child moves, `*`,
// typeahead, RTL), selection, user-only events and lazy children with a busy state.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiTree, UiTreeItem, treeKeyboard, type TreeLoadChildrenDetail } from './define.js';

const files = (selection = 'none') => html`
  <ui-tree label="Files" selection=${selection}>
    <ui-tree-item value="docs" label="Documents">
      <ui-tree-item value="cv" label="CV.pdf"></ui-tree-item>
      <ui-tree-item value="taxes" label="Taxes">
        <ui-tree-item value="2025" label="2025.xlsx"></ui-tree-item>
      </ui-tree-item>
    </ui-tree-item>
    <ui-tree-item value="music" label="Music">
      <ui-tree-item value="song" label="Song.mp3"></ui-tree-item>
    </ui-tree-item>
    <ui-tree-item value="old" label="Old" disabled></ui-tree-item>
    <ui-tree-item value="readme" label="Readme.md"></ui-tree-item>
  </ui-tree>
`;

async function tree(template = files()) {
  const el = await fixture<UiTree>(template);
  await settle(el);
  return el;
}

async function settle(el: UiTree) {
  for (let i = 0; i < 2; i++) {
    await el.updateComplete;
    await Promise.all(el.items.map((item) => item.updateComplete));
  }
}

const item = (el: UiTree, value: string) =>
  el.querySelector<UiTreeItem>(`ui-tree-item[value="${value}"]`)!;
const focused = () => (document.activeElement as UiTreeItem | null)?.value;
const row = (i: UiTreeItem) => i.shadowRoot!.querySelector<HTMLElement>('[part="control"]')!;
const chevron = (i: UiTreeItem) => i.shadowRoot!.querySelector<HTMLElement>('.toggle')!;

async function press(el: UiTree, keys: string) {
  await userEvent.keyboard(keys);
  await settle(el);
}

afterEach(() => vi.restoreAllMocks());

describe('ui-tree', () => {
  test('defines both tags with the documented defaults', async () => {
    const el = await tree();
    expect(customElements.get('ui-tree')).toBe(UiTree);
    expect(customElements.get('ui-tree-item')).toBe(UiTreeItem);
    expect(el.selection).toBe('none');
    const docs = item(el, 'docs');
    expect(docs.expanded).toBe(false);
    expect(docs.lazy).toBe(false);
    expect(docs.loading).toBe(false);
  });

  test('a tree of treeitems with levels, expanded state and names', async () => {
    const el = await tree();
    await expect.element(page.getByRole('tree', { name: 'Files' })).toBeVisible();
    await expect
      .element(page.getByRole('treeitem', { name: 'Documents', exact: true }))
      .toHaveAttribute('aria-expanded', 'false');
    const docs = item(el, 'docs');
    expect(docs.getAttribute('aria-level')).toBe('1');
    expect(item(el, '2025').getAttribute('aria-level')).toBe('3');
    expect(item(el, 'readme').hasAttribute('aria-expanded')).toBe(false);
    expect(item(el, 'readme').hasAttribute('aria-selected')).toBe(false);
    expect(item(el, 'old').getAttribute('aria-disabled')).toBe('true');
    expect(docs.shadowRoot!.querySelector('[part="body"]')!.getAttribute('role')).toBe('group');
    // One tab stop: the first item.
    expect(el.items.filter((i) => i.tabIndex === 0)).toEqual([docs]);
    expect(el.visibleItems.map((i) => i.value)).toEqual(['docs', 'music', 'old', 'readme']);
  });

  test('ArrowDown/ArrowUp/Home/End move through visible items, skipping disabled ones', async () => {
    const el = await tree();
    item(el, 'docs').focus();
    await press(el, '{ArrowDown}');
    expect(focused()).toBe('music');
    await press(el, '{ArrowDown}');
    expect(focused()).toBe('readme');
    await press(el, '{ArrowDown}');
    expect(focused()).toBe('readme'); // no wrap
    await press(el, '{Home}');
    expect(focused()).toBe('docs');
    await press(el, '{End}');
    expect(focused()).toBe('readme');
  });

  test('ArrowRight expands, then focuses the first child; ArrowLeft collapses, then goes to the parent', async () => {
    const el = await tree();
    const docs = item(el, 'docs');
    const open = vi.fn();
    const close = vi.fn();
    el.addEventListener('ui-open', open);
    el.addEventListener('ui-close', close);
    docs.focus();
    await press(el, '{ArrowRight}');
    expect(docs.expanded).toBe(true);
    expect(docs.getAttribute('aria-expanded')).toBe('true');
    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0]![0].target).toBe(docs);
    expect(focused()).toBe('docs');
    await press(el, '{ArrowRight}');
    expect(focused()).toBe('cv');
    await press(el, '{ArrowRight}'); // a leaf: nothing
    expect(focused()).toBe('cv');
    await press(el, '{ArrowDown}{ArrowDown}');
    expect(focused()).toBe('music'); // Taxes is collapsed, so 2025 is skipped
    await press(el, '{ArrowUp}{ArrowLeft}');
    expect(focused()).toBe('docs');
    await press(el, '{ArrowLeft}');
    expect(docs.expanded).toBe(false);
    expect(close).toHaveBeenCalledTimes(1);
  });

  test('ArrowLeft and ArrowRight swap in RTL', async () => {
    const root = await fixture<HTMLDivElement>(html`<div dir="rtl">${files()}</div>`);
    const el = root.querySelector('ui-tree')!;
    await settle(el);
    item(el, 'docs').focus();
    await press(el, '{ArrowLeft}');
    expect(item(el, 'docs').expanded).toBe(true);
    await press(el, '{ArrowRight}');
    expect(item(el, 'docs').expanded).toBe(false);
  });

  test('* expands every sibling; typeahead focuses visible items by name', async () => {
    const el = await tree();
    item(el, 'docs').focus();
    await press(el, '*');
    expect(item(el, 'docs').expanded).toBe(true);
    expect(item(el, 'music').expanded).toBe(true);
    expect(item(el, 'taxes').expanded).toBe(false);
    await press(el, 's');
    expect(focused()).toBe('song');
  });

  test('ui-open and ui-close are cancelable; setting expanded from code fires nothing', async () => {
    const el = await tree();
    const spy = vi.fn((e: Event) => e.preventDefault());
    el.addEventListener('ui-open', spy);
    await userEvent.click(chevron(item(el, 'docs')));
    await settle(el);
    expect(item(el, 'docs').expanded).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);
    item(el, 'music').expanded = true;
    await settle(el);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('without selection, a click on a row expands and collapses it; Enter too', async () => {
    const el = await tree();
    const docs = item(el, 'docs');
    await userEvent.click(row(docs));
    await settle(el);
    expect(docs.expanded).toBe(true);
    expect(focused()).toBe('docs');
    await press(el, '{Enter}');
    expect(docs.expanded).toBe(false);
  });

  test('collapsing a branch that holds the focused item moves focus to the branch', async () => {
    const el = await tree();
    const docs = item(el, 'docs');
    docs.expanded = true;
    await settle(el);
    item(el, 'cv').focus();
    await userEvent.click(chevron(docs));
    await settle(el);
    expect(docs.expanded).toBe(false);
    expect(focused()).toBe('docs');
  });

  test('single selection: click, Enter and Space select one item', async () => {
    const el = await tree(files('single'));
    const spy = vi.fn();
    el.addEventListener('ui-selection-change', spy);
    expect(item(el, 'docs').getAttribute('aria-selected')).toBe('false');
    await userEvent.click(row(item(el, 'music')));
    await settle(el);
    expect(item(el, 'music').selected).toBe(true);
    expect(item(el, 'music').getAttribute('aria-selected')).toBe('true');
    expect(spy.mock.calls[0]![0].detail.selected).toEqual(['music']);
    expect(spy.mock.calls[0]![0].detail.item).toBe(item(el, 'music'));
    expect(item(el, 'music').expanded).toBe(false); // the chevron expands, not the row
    await press(el, '{ArrowDown}{Enter}');
    expect(el.items.filter((i) => i.selected).map((i) => i.value)).toEqual(['readme']);
    await press(el, '{Home} ');
    expect(el.items.filter((i) => i.selected).map((i) => i.value)).toEqual(['docs']);
    await press(el, ' '); // already selected
    expect(spy).toHaveBeenCalledTimes(3);
    el.addEventListener('ui-selection-change', (e) => e.preventDefault());
    await press(el, '{End} ');
    expect(item(el, 'readme').selected).toBe(false);
    // Disabled items cannot be selected.
    row(item(el, 'old')).click();
    expect(spy).toHaveBeenCalledTimes(4);
  });

  test('multiple selection toggles items and marks the tree multiselectable', async () => {
    const el = await tree(files('multiple'));
    const body = el.shadowRoot!.querySelector('[role="tree"]')!;
    expect(body.getAttribute('aria-multiselectable')).toBe('true');
    item(el, 'docs').focus();
    await press(el, ' {ArrowDown} {ArrowDown} ');
    expect(el.items.filter((i) => i.selected).map((i) => i.value)).toEqual([
      'docs',
      'music',
      'readme',
    ]);
    await press(el, '{Home} ');
    expect(item(el, 'docs').selected).toBe(false);
  });

  test('changing selection to none removes aria-selected from items', async () => {
    const el = await tree(files('single'));
    el.selection = 'none';
    await settle(el);
    expect(item(el, 'docs').hasAttribute('aria-selected')).toBe(false);
  });

  describe('lazy children', () => {
    const lazyTree = () => html`
      <ui-tree label="Servers">
        <ui-tree-item value="eu" label="Europe" lazy></ui-tree-item>
        <ui-tree-item value="us" label="Americas"></ui-tree-item>
      </ui-tree>
    `;

    test('a lazy item is a collapsed branch; expanding it fires ui-load-children and shows a busy state until children arrive', async () => {
      const el = await tree(lazyTree());
      const eu = item(el, 'eu');
      expect(eu.getAttribute('aria-expanded')).toBe('false');
      const open = vi.fn();
      el.addEventListener('ui-open', open);
      const load = vi.fn();
      el.addEventListener('ui-load-children', load);
      eu.focus();
      await press(el, '{ArrowRight}');
      expect(load).toHaveBeenCalledTimes(1);
      expect(load.mock.calls[0]![0].target).toBe(eu);
      expect(open).not.toHaveBeenCalled();
      expect(eu.expanded).toBe(true);
      expect(eu.loading).toBe(true);
      expect(eu.getAttribute('aria-busy')).toBe('true');
      expect(eu.shadowRoot!.querySelector('.busy svg')).not.toBeNull();
      // The app answers by adding children.
      const child = document.createElement('ui-tree-item');
      child.label = 'Frankfurt';
      child.value = 'fra';
      eu.append(child);
      await settle(el);
      await expect.poll(() => eu.loading).toBe(false);
      expect(eu.lazy).toBe(false);
      expect(eu.hasAttribute('aria-busy')).toBe(false);
      expect(child.getAttribute('aria-level')).toBe('2');
      await press(el, '{ArrowRight}');
      expect(focused()).toBe('fra');
      // Later expansions are ordinary.
      await press(el, '{ArrowLeft}{ArrowLeft}{ArrowRight}');
      expect(open).toHaveBeenCalledTimes(1);
      expect(load).toHaveBeenCalledTimes(1);
    });

    test('preventDefault() keeps a lazy item collapsed', async () => {
      const el = await tree(lazyTree());
      el.addEventListener('ui-load-children', (e) => e.preventDefault());
      await userEvent.click(chevron(item(el, 'eu')));
      await settle(el);
      expect(item(el, 'eu').expanded).toBe(false);
      expect(item(el, 'eu').loading).toBe(false);
    });

    test('waitUntil(): a resolved load with no children makes a leaf; a rejected one collapses', async () => {
      const el = await tree(lazyTree());
      const eu = item(el, 'eu');
      let settleLoad!: { resolve: () => void; reject: () => void };
      el.addEventListener('ui-load-children', (e) => {
        (e as CustomEvent<TreeLoadChildrenDetail>).detail.waitUntil(
          new Promise<void>((resolve, reject) => (settleLoad = { resolve, reject })),
        );
      });
      await userEvent.click(chevron(eu));
      await settle(el);
      expect(eu.loading).toBe(true);
      settleLoad.reject();
      await expect.poll(() => eu.loading).toBe(false);
      expect(eu.expanded).toBe(false);
      expect(eu.lazy).toBe(true);
      await userEvent.click(chevron(eu));
      settleLoad.resolve();
      await expect.poll(() => eu.lazy).toBe(false);
      await settle(el);
      expect(eu.loading).toBe(false);
      expect(eu.hasAttribute('aria-expanded')).toBe(false);
    });

    test('clearing lazy from code ends the busy state', async () => {
      const el = await tree(lazyTree());
      const eu = item(el, 'eu');
      await userEvent.click(chevron(eu));
      await settle(el);
      eu.lazy = false;
      await settle(el);
      expect(eu.loading).toBe(false);
    });
  });

  test('the label slot names the tree; items can be named by their label slot', async () => {
    await tree(html`
      <ui-tree>
        <span slot="label">Project</span>
        <ui-tree-item value="src"><b slot="label">src</b></ui-tree-item>
      </ui-tree>
    `);
    await expect.element(page.getByRole('tree', { name: 'Project' })).toBeVisible();
    await expect.element(page.getByRole('treeitem', { name: 'src' })).toBeVisible();
  });

  test('warns in development without names', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await tree(html`<ui-tree><ui-tree-item></ui-tree-item></ui-tree>`);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-tree> needs a label'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-tree-item> needs a name'));
  });

  test('removes its key listener on disconnect', async () => {
    const el = await tree();
    const spy = vi.spyOn(el, 'removeEventListener');
    el.remove();
    expect(spy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });

  test('every key in treeKeyboard works', async () => {
    const el = await tree(files('multiple'));
    await testKeyboardMap(el, treeKeyboard, {
      events: ['ui-selection-change', 'ui-open', 'ui-close'],
      setup: async ({ key }) => {
        for (const i of el.items) {
          i.expanded = false;
          i.selected = false;
        }
        el.selection = key === 'Enter' ? 'none' : 'multiple';
        await settle(el);
        const start = key === 'ArrowLeft' || key === 'ArrowUp' || key === 'Home' ? 'music' : 'docs';
        if (key === 'ArrowLeft') item(el, 'music').expanded = true;
        await settle(el);
        item(el, start).focus();
      },
      expect: {
        ArrowDown: () => expect(focused()).toBe('music'),
        ArrowUp: () => expect(focused()).toBe('docs'),
        ArrowRight: () => expect(item(el, 'docs').expanded).toBe(true),
        ArrowLeft: () => expect(item(el, 'music').expanded).toBe(false),
        Home: () => expect(focused()).toBe('docs'),
        End: () => expect(focused()).toBe('readme'),
        Enter: () => expect(item(el, 'docs').expanded).toBe(true),
        ' ': () => expect(item(el, 'docs').selected).toBe(true),
        '*': () => expect(item(el, 'music').expanded).toBe(true),
        a: () => expect(focused()).toBe('docs'),
      },
    });
  });
});
