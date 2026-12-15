import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { TypeaheadController, type TypeaheadOptions } from './typeahead.js';
import { UiElement } from './ui-element.js';

class TestTypeahead extends UiElement {
  static opts: Partial<TypeaheadOptions<HTMLButtonElement>> = {};
  current: HTMLButtonElement | undefined;
  readonly found: string[] = [];
  readonly typeahead = new TypeaheadController<HTMLButtonElement>(this, {
    items: () => [...this.querySelectorAll('button')],
    current: () => this.current,
    onMatch: (item) => {
      this.current = item;
      this.found.push(item.textContent!.trim());
    },
    ...TestTypeahead.opts,
  });
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('test-typeahead', TestTypeahead);

let now = 1_000;
vi.spyOn(Date, 'now').mockImplementation(() => now);
afterEach(() => {
  now += 10_000; // every test starts with an expired buffer
  TestTypeahead.opts = {};
});

const fruit = () =>
  fixture<TestTypeahead>(
    html`<test-typeahead
      ><button>Apple</button><button>Banana</button><button>Blueberry</button
      ><button disabled>Cherry</button><button>Cranberry</button><button>Avocado</button
      ><button>date</button></test-typeahead
    >`,
  );

async function type(el: HTMLElement, keys: string) {
  el.querySelector('button')!.focus();
  for (const key of keys) {
    await userEvent.keyboard(key);
    now += 100;
  }
}

describe('TypeaheadController', () => {
  test('jumps to the first item that starts with the typed letter', async () => {
    const el = await fruit();
    await type(el, 'b');
    expect(el.found).toEqual(['Banana']);
  });

  test('builds a search string from keys typed within 500 ms', async () => {
    const el = await fruit();
    await type(el, 'bl');
    expect(el.found).toEqual(['Banana', 'Blueberry']);
  });

  test('is case-insensitive and ignores leading whitespace', async () => {
    const el = await fruit();
    await type(el, 'D');
    expect(el.found).toEqual(['date']);
  });

  test('typing the same letter again cycles through matches', async () => {
    const el = await fruit();
    await type(el, 'aaa');
    expect(el.found).toEqual(['Apple', 'Avocado', 'Apple']);
  });

  test('starts after the current item and wraps', async () => {
    const el = await fruit();
    el.current = el.querySelectorAll('button')[5]; // Avocado
    await type(el, 'a');
    expect(el.found).toEqual(['Apple']);
  });

  test('a longer search can stay on the current item', async () => {
    const el = await fruit();
    await type(el, 'ba');
    expect(el.found).toEqual(['Banana', 'Banana']);
  });

  test('skips disabled items', async () => {
    const el = await fruit();
    await type(el, 'c');
    expect(el.found).toEqual(['Cranberry']);
  });

  test('starts a new search after the timeout', async () => {
    const el = await fruit();
    await type(el, 'b');
    now += 600;
    expect(el.typeahead.buffer).toBe('');
    await type(el, 'a');
    expect(el.found).toEqual(['Banana', 'Avocado']);
  });

  test('reset() forgets the search string', async () => {
    const el = await fruit();
    await type(el, 'b');
    expect(el.typeahead.buffer).toBe('b');
    el.typeahead.reset();
    expect(el.typeahead.buffer).toBe('');
  });

  test('space only counts inside a search', async () => {
    const el = await fixture<TestTypeahead>(
      html`<test-typeahead><button>New York</button><button>Newark</button></test-typeahead>`,
    );
    await type(el, ' ');
    expect(el.found).toEqual([]);
    await type(el, 'new ');
    expect(el.found.at(-1)).toBe('New York');
  });

  test('prevents the default action only when it matches', async () => {
    const el = await fruit();
    const events: boolean[] = [];
    const record = (e: Event) => events.push(e.defaultPrevented);
    document.addEventListener('keydown', record);
    await type(el, 'bz');
    document.removeEventListener('keydown', record);
    expect(events).toEqual([true, false]);
  });

  test('ignores modifier combinations, named keys and handled events', async () => {
    const el = await fruit();
    el.querySelector('button')!.focus();
    await userEvent.keyboard('{Control>}b{/Control}');
    await userEvent.keyboard('{ArrowDown}');
    const prevent = (e: Event) => e.preventDefault();
    el.addEventListener('keydown', prevent, { capture: true });
    await userEvent.keyboard('b');
    el.removeEventListener('keydown', prevent, { capture: true });
    expect(el.found).toEqual([]);
  });

  test('matches the text option', async () => {
    TestTypeahead.opts = { text: (item) => item.dataset.label ?? '' };
    const el = await fixture<TestTypeahead>(
      html`<test-typeahead
        ><button data-label="zulu">A</button><button data-label="zebra">B</button></test-typeahead
      >`,
    );
    await type(el, 'ze');
    expect(el.found).toEqual(['A', 'B']);
  });

  test('uses the timeout option', async () => {
    TestTypeahead.opts = { timeout: 50 };
    const el = await fruit();
    await type(el, 'bl');
    expect(el.found).toEqual(['Banana']); // "l" started a new search, nothing matches it
  });

  test('with listen: false only handleKeydown() searches', async () => {
    TestTypeahead.opts = { listen: false };
    const el = await fruit();
    await type(el, 'b');
    expect(el.found).toEqual([]);
    const event = new KeyboardEvent('keydown', { key: 'b', cancelable: true });
    expect(el.typeahead.handleKeydown(event)).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(el.found).toEqual(['Banana']);
  });

  test('removes its listener on disconnect', async () => {
    const el = await fruit();
    const spy = vi.spyOn(el, 'removeEventListener');
    el.remove();
    expect(spy).toHaveBeenCalledWith('keydown', el.typeahead.handleKeydown);
  });

  test('matches data items by their text (data-driven lists)', async () => {
    const el = await fruit();
    const data = [{ name: 'Kiwi' }, { name: 'Lemon' }, { name: 'Lime' }];
    const found: string[] = [];
    let current: { name: string } | undefined;
    const typeahead = new TypeaheadController(el, {
      items: () => data,
      current: () => current,
      text: (item) => item.name,
      listen: false,
      onMatch: (item) => {
        current = item;
        found.push(item.name);
      },
    });
    for (const key of 'll') typeahead.handleKeydown(new KeyboardEvent('keydown', { key }));
    expect(found).toEqual(['Lemon', 'Lime']);
  });
});
