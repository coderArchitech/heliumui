// Browser tests for ui-list (TDD §12, §19, §21): a listbox of data-driven items with the
// current item as active descendant, selection none/single/multiple, activation, typeahead,
// virtualisation past 100 items and the keyboard map.
import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import './define.js';
import { UiList, listKeyboard, type ListItem } from './define.js';

const fruit: ListItem[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana', description: 'Yellow' },
  { value: 'blueberry', label: 'Blueberry' },
  { value: 'cherry', label: 'Cherry', disabled: true },
  { value: 'date', label: 'Date' },
];

const many = (n: number): ListItem[] =>
  Array.from({ length: n }, (_, i) => ({ value: `v${i + 1}`, label: `Item ${i + 1}` }));

async function list(attrs: Partial<UiList> = {}, items = fruit) {
  const el = await fixture<UiList>(html`<ui-list label="Fruit" .items=${items}></ui-list>`);
  Object.assign(el, attrs);
  await settle(el);
  return el;
}

/** Waits for the row measurement (ResizeObserver) and the frame-batched scroll. */
async function settle(el: UiList) {
  for (let i = 0; i < 3; i++) {
    await new Promise(requestAnimationFrame);
    await el.updateComplete;
  }
}

const body = (el: UiList) => el.shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
const options = (el: UiList) => [
  ...el.shadowRoot!.querySelectorAll<HTMLElement>('[role="option"]'),
];
const option = (el: UiList, text: string) =>
  options(el).find((o) =>
    o.querySelector('.text, .content')!.textContent!.trim().startsWith(text),
  )!;
/** The label of the active descendant. */
const current = (el: UiList) => {
  const id = body(el).getAttribute('aria-activedescendant');
  return id ? el.shadowRoot!.getElementById(id)!.querySelector('.text')!.textContent : null;
};

async function press(el: UiList, keys: string) {
  await userEvent.keyboard(keys);
  await settle(el);
}

afterEach(() => vi.restoreAllMocks());

describe('ui-list', () => {
  test('defines the tag with the documented defaults', async () => {
    const el = await fixture<UiList>(html`<ui-list label="Empty"></ui-list>`);
    expect(customElements.get('ui-list')).toBe(UiList);
    expect(el.items).toEqual([]);
    expect(el.selected).toEqual([]);
    expect(el.selection).toBe('none');
    expect(options(el)).toHaveLength(0);
  });

  test('a focusable listbox named by label, items as options', async () => {
    const el = await list();
    await expect.element(page.getByRole('listbox', { name: 'Fruit' })).toBeVisible();
    expect(body(el).tabIndex).toBe(0);
    expect(options(el)).toHaveLength(5);
    expect(option(el, 'Banana').textContent).toContain('Yellow');
    expect(option(el, 'Cherry').getAttribute('aria-disabled')).toBe('true');
    // Without selection, options carry no aria-selected.
    expect(option(el, 'Apple').hasAttribute('aria-selected')).toBe(false);
    expect(body(el).hasAttribute('aria-multiselectable')).toBe(false);
  });

  test('focus starts on the first selected item, else the first enabled one', async () => {
    const el = await list({ selection: 'single', selected: ['blueberry'] });
    expect(body(el).hasAttribute('aria-activedescendant')).toBe(false);
    body(el).focus();
    await settle(el);
    expect(current(el)).toBe('Blueberry');
    const plain = await list({ items: [{ value: 'x', label: 'X', disabled: true }, ...fruit] });
    body(plain).focus();
    await settle(plain);
    expect(current(plain)).toBe('Apple');
  });

  test('arrow keys, Home and End move the active item and skip disabled ones', async () => {
    const el = await list();
    body(el).focus();
    await press(el, '{ArrowDown}{ArrowDown}');
    expect(current(el)).toBe('Blueberry');
    await press(el, '{ArrowDown}');
    expect(current(el)).toBe('Date');
    await press(el, '{ArrowDown}');
    expect(current(el)).toBe('Date'); // no wrap (APG listbox)
    await press(el, '{ArrowUp}');
    expect(current(el)).toBe('Blueberry');
    await press(el, '{Home}');
    expect(current(el)).toBe('Apple');
    await press(el, '{End}');
    expect(current(el)).toBe('Date');
    expect(option(el, 'Date').hasAttribute('data-active')).toBe(true);
  });

  test('typeahead moves to the next item whose label starts with the typed text', async () => {
    const el = await list();
    body(el).focus();
    await press(el, 'b');
    expect(current(el)).toBe('Banana');
    await press(el, 'b');
    expect(current(el)).toBe('Blueberry');
    await press(el, 'c'); // Cherry is disabled
    expect(current(el)).toBe('Blueberry');
  });

  test('single selection: click and Space select one item and fire a cancelable event', async () => {
    const el = await list({ selection: 'single' });
    const spy = vi.fn();
    el.addEventListener('ui-selection-change', spy);
    await userEvent.click(option(el, 'Banana'));
    await settle(el);
    expect(el.selected).toEqual(['banana']);
    expect(option(el, 'Banana').getAttribute('aria-selected')).toBe('true');
    expect(option(el, 'Apple').getAttribute('aria-selected')).toBe('false');
    expect(spy.mock.calls[0]![0].detail).toEqual({ selected: ['banana'] });
    await press(el, '{ArrowDown} ');
    expect(el.selected).toEqual(['blueberry']);
    // Selecting the selected item again fires nothing.
    await press(el, ' ');
    expect(spy).toHaveBeenCalledTimes(2);
    el.addEventListener('ui-selection-change', (e) => e.preventDefault());
    await press(el, '{Home} ');
    expect(el.selected).toEqual(['blueberry']);
    // Disabled items cannot be selected by a click.
    option(el, 'Cherry').click();
    expect(spy).toHaveBeenCalledTimes(3);
  });

  test('multiple selection: toggles, Shift+arrows and Ctrl+A', async () => {
    const el = await list({ selection: 'multiple' });
    expect(body(el).getAttribute('aria-multiselectable')).toBe('true');
    await userEvent.click(option(el, 'Apple'));
    await userEvent.click(option(el, 'Banana'));
    await settle(el);
    expect(el.selected).toEqual(['apple', 'banana']);
    expect(option(el, 'Apple').querySelector('.check svg')).not.toBeNull();
    await press(el, ' ');
    expect(el.selected).toEqual(['apple']);
    await press(el, '{Shift>}{ArrowDown}{/Shift}');
    expect(el.selected).toEqual(['apple', 'blueberry']);
    await press(el, '{Shift>}{ArrowUp}{/Shift}');
    expect(el.selected).toEqual(['apple', 'blueberry', 'banana']);
    await press(el, '{Control>}a{/Control}');
    expect(el.selected).toEqual(['apple', 'banana', 'blueberry', 'date']);
    await press(el, '{Control>}a{/Control}');
    expect(el.selected).toEqual([]);
  });

  test('Enter and double click activate; a click activates when selection is none', async () => {
    const el = await list();
    const spy = vi.fn();
    el.addEventListener('ui-item-activate', spy);
    await userEvent.click(option(el, 'Banana'));
    expect(spy.mock.calls[0]![0].detail).toEqual({
      item: fruit[1],
      value: 'banana',
      index: 1,
    });
    await press(el, '{ArrowDown}{Enter}');
    expect(spy.mock.calls[1]![0].detail.value).toBe('blueberry');
    el.selection = 'single';
    await settle(el);
    await userEvent.click(option(el, 'Date'));
    expect(spy).toHaveBeenCalledTimes(2);
    await userEvent.dblClick(option(el, 'Date'));
    expect(spy).toHaveBeenCalledTimes(3);
    expect(el.selected).toEqual(['date']);
    expect(spy.mock.calls[0]![0].bubbles && spy.mock.calls[0]![0].composed).toBe(true);
  });

  test('setting selected from code fires nothing', async () => {
    const el = await list({ selection: 'multiple' });
    const spy = vi.fn();
    el.addEventListener('ui-selection-change', spy);
    el.selected = ['date'];
    await settle(el);
    expect(option(el, 'Date').getAttribute('aria-selected')).toBe('true');
    expect(spy).not.toHaveBeenCalled();
  });

  test('renderItem draws the content of each item', async () => {
    const el = await list({
      renderItem: (item, index) => html`<b class="text">${index}: ${item.label}</b>`,
    });
    expect(options(el)[2]!.querySelector('b')!.textContent).toBe('2: Blueberry');
  });

  test('the label slot shows a visible label that names the list', async () => {
    await fixture(html`<ui-list .items=${fruit}><span slot="label">Basket</span></ui-list>`);
    await expect.element(page.getByRole('listbox', { name: 'Basket' })).toBeVisible();
  });

  test('warns in development without a label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await fixture(html`<ui-list></ui-list>`);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('<ui-list> needs a label'));
  });

  test('an active item past the end of new items is dropped', async () => {
    const el = await list();
    body(el).focus();
    await press(el, '{End}');
    el.items = fruit.slice(0, 2);
    await settle(el);
    expect(body(el).hasAttribute('aria-activedescendant')).toBe(false);
  });

  describe('virtualised (over 100 items)', () => {
    async function long(count = 10_000) {
      const el = await fixture<UiList>(
        html`<ui-list
          label="Numbers"
          selection="multiple"
          style="--ui-list-max-height: 200px; --ui-row-height: 20px"
          .items=${many(count)}
        ></ui-list>`,
      );
      await settle(el);
      return el;
    }

    test('renders only the items in view, with positions in the whole list', async () => {
      const el = await long();
      await expect.poll(() => options(el).length).toBeLessThan(40);
      expect(options(el).length).toBeGreaterThan(5);
      const first = options(el)[0]!;
      expect(first.getAttribute('aria-posinset')).toBe('1');
      expect(first.getAttribute('aria-setsize')).toBe('10000');
      expect(body(el).scrollHeight).toBeGreaterThan(100_000);
    });

    test('a short list is not virtualised', async () => {
      const el = await list({}, many(100));
      expect(options(el)).toHaveLength(100);
      expect(options(el)[0]!.hasAttribute('aria-posinset')).toBe(false);
    });

    test('End reaches the last item, which is rendered and active', async () => {
      const el = await long();
      body(el).focus();
      await press(el, '{End}');
      await expect.poll(() => current(el)).toBe('Item 10000');
      await press(el, '{ArrowUp} ');
      await expect.poll(() => el.selected).toEqual(['v9999']);
      await press(el, 'i'); // typeahead wraps to the first item starting with "i"
      await expect.poll(() => current(el)).toBe('Item 10000');
    });

    test('scrollToIndex brings an item into view', async () => {
      const el = await long();
      el.scrollToIndex(5000, 'start');
      await settle(el);
      await expect
        .poll(() => options(el).some((o) => o.textContent!.trim() === 'Item 5001'))
        .toBe(true);
    });

    test('removes its scroll listener on disconnect', async () => {
      const el = await long(200);
      const remove = vi.spyOn(body(el), 'removeEventListener');
      el.remove();
      expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
    });
  });

  test('scrollToIndex on a short list scrolls the item into view', async () => {
    const el = await list({}, many(60));
    el.style.setProperty('--ui-list-max-height', '100px');
    await settle(el);
    el.scrollToIndex(50);
    expect(body(el).scrollTop).toBeGreaterThan(0);
  });

  test('every key in listKeyboard works', async () => {
    const el = await list({ selection: 'multiple' });
    await testKeyboardMap(el, listKeyboard, {
      events: ['ui-selection-change', 'ui-item-activate'],
      setup: async () => {
        el.selected = [];
        body(el).focus();
        await settle(el);
        await press(el, '{Home}{ArrowDown}');
      },
      expect: {
        ArrowDown: () => expect(current(el)).toBe('Blueberry'),
        ArrowUp: () => expect(current(el)).toBe('Apple'),
        Home: () => expect(current(el)).toBe('Apple'),
        End: () => expect(current(el)).toBe('Date'),
        ' ': () => expect(el.selected).toEqual(['banana']),
        Enter: ({ effects }) => expect(effects.events).toContain('ui-item-activate'),
        'Shift+ArrowDown': () => expect(el.selected).toEqual(['blueberry']),
        'Shift+ArrowUp': () => expect(el.selected).toEqual(['apple']),
        'Control+a': () => expect(el.selected).toHaveLength(4),
        a: () => expect(current(el)).toBe('Apple'),
      },
    });
  });
});
