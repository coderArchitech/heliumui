import { html } from 'lit';
import { fixture } from 'test-utils/fixture';
import { testKeyboardMap } from 'test-utils/keyboard';
import { describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
  RovingTabindexController,
  rovingTabindexKeyboard,
  type RovingTabindexOptions,
} from './roving-tabindex.js';
import { UiElement } from './ui-element.js';

class TestRoving extends UiElement {
  readonly onMove = vi.fn();
  readonly roving = new RovingTabindexController<HTMLButtonElement>(this, {
    items: () => [...this.querySelectorAll('button')],
    onMove: (item, event) => this.onMove(item.textContent, event.key),
  });
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('test-roving', TestRoving);

/** A host whose options can be set per test. */
class TestRovingOptions extends UiElement {
  static opts: Partial<RovingTabindexOptions<HTMLButtonElement>> = {};
  readonly roving = new RovingTabindexController<HTMLButtonElement>(this, {
    items: () => [...this.querySelectorAll('button')],
    ...TestRovingOptions.opts,
  });
  override render() {
    return html`<slot></slot>`;
  }
}
customElements.define('test-roving-options', TestRovingOptions);

const items = (el: HTMLElement) => [...el.querySelectorAll('button')];
const tabindexes = (el: HTMLElement) => items(el).map((b) => b.tabIndex);
const focused = () => document.activeElement?.textContent;

const three = () =>
  fixture<TestRoving>(
    html`<test-roving><button>A</button><button>B</button><button>C</button></test-roving>`,
  );

async function withOptions(
  opts: Partial<RovingTabindexOptions<HTMLButtonElement>>,
  template = html`<test-roving-options
    ><button>A</button><button disabled>B</button><button>C</button></test-roving-options
  >`,
) {
  TestRovingOptions.opts = opts;
  const el = await fixture<TestRovingOptions>(template);
  TestRovingOptions.opts = {};
  return el;
}

describe('RovingTabindexController', () => {
  test('makes the first item tabbable and the rest -1 after the first update', async () => {
    const el = await three();
    expect(tabindexes(el)).toEqual([0, -1, -1]);
    expect(el.roving.active).toBe(items(el)[0]);
  });

  test('moves focus with the arrow keys and wraps by default', async () => {
    const el = await three();
    items(el)[0]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('B');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toBe('C');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toBe('A');
    await userEvent.keyboard('{ArrowUp}');
    expect(focused()).toBe('C');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('B');
    expect(tabindexes(el)).toEqual([-1, 0, -1]);
  });

  test('Home and End focus the first and last item', async () => {
    const el = await three();
    items(el)[1]!.focus();
    await userEvent.keyboard('{End}');
    expect(focused()).toBe('C');
    await userEvent.keyboard('{Home}');
    expect(focused()).toBe('A');
  });

  test('covers every key of the exported map', async () => {
    const el = await three();
    await testKeyboardMap(el, rovingTabindexKeyboard, {
      setup: () => items(el)[1]!.focus(),
    });
  });

  test('calls onMove only for key presses, with the item and the event', async () => {
    const el = await three();
    el.roving.setActive(items(el)[2], true);
    expect(el.onMove).not.toHaveBeenCalled();
    expect(focused()).toBe('C');
    await userEvent.keyboard('{ArrowRight}');
    expect(el.onMove).toHaveBeenCalledWith('A', 'ArrowRight');
  });

  test('mirrors ArrowLeft and ArrowRight in right-to-left text', async () => {
    const el = await fixture<TestRoving>(
      html`<div dir="rtl">
        <test-roving><button>A</button><button>B</button><button>C</button></test-roving>
      </div>`,
    );
    const roving = el.querySelector<TestRoving>('test-roving')!;
    items(roving)[0]!.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('B');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('A');
  });

  test('uses the dir option over the computed direction', async () => {
    const el = await withOptions(
      { dir: () => 'rtl' },
      html`<test-roving-options><button>A</button><button>B</button></test-roving-options>`,
    );
    items(el)[0]!.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('B');
  });

  test('horizontal orientation ignores ArrowUp and ArrowDown', async () => {
    const el = await withOptions({ orientation: 'horizontal' });
    items(el)[0]!.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toBe('A');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('C');
  });

  test('vertical orientation ignores ArrowLeft and ArrowRight', async () => {
    const el = await withOptions({ orientation: 'vertical' });
    items(el)[0]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('A');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused()).toBe('C');
  });

  test('skips disabled items', async () => {
    const el = await withOptions({});
    items(el)[2]!.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('A');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused()).toBe('C');
  });

  test('stops at the ends when wrap is false', async () => {
    const el = await withOptions(
      { wrap: false },
      html`<test-roving-options
        ><button>A</button><button>B</button><button>C</button></test-roving-options
      >`,
    );
    items(el)[2]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('C');
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(focused()).toBe('A');
  });

  test('Home and End skip disabled items at the ends', async () => {
    const el = await withOptions(
      {},
      html`<test-roving-options
        ><button aria-disabled="true">A</button><button>B</button><button>C</button
        ><button disabled>D</button></test-roving-options
      >`,
    );
    expect(tabindexes(el)).toEqual([-1, 0, -1, -1]);
    items(el)[2]!.focus();
    await userEvent.keyboard('{Home}');
    expect(focused()).toBe('B');
    await userEvent.keyboard('{End}');
    expect(focused()).toBe('C');
  });

  test('a custom skip lets disabled items take focus', async () => {
    const el = await withOptions(
      { skip: () => false },
      html`<test-roving-options
        ><button>A</button><button aria-disabled="true">B</button></test-roving-options
      >`,
    );
    items(el)[0]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('B');
  });

  test('clicking an item makes it the tabbable one', async () => {
    const el = await three();
    await userEvent.click(items(el)[1]!);
    expect(tabindexes(el)).toEqual([-1, 0, -1]);
    expect(el.roving.active).toBe(items(el)[1]);
  });

  test('ignores keys with modifiers, already handled keys and other keys', async () => {
    const el = await three();
    items(el)[0]!.focus();
    await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');
    expect(focused()).toBe('A');
    await userEvent.keyboard('x');
    expect(focused()).toBe('A');
    const prevent = (e: Event) => e.preventDefault();
    el.addEventListener('keydown', prevent, { capture: true });
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('A');
    el.removeEventListener('keydown', prevent, { capture: true });
  });

  test('ignores keys from outside the items', async () => {
    const el = await fixture<TestRoving>(
      html`<test-roving><button>A</button><input aria-label="x" /></test-roving>`,
    );
    el.querySelector('input')!.focus();
    await userEvent.keyboard('{End}');
    expect(document.activeElement).toBe(el.querySelector('input'));
  });

  test('sync() picks a new active item when the active one is removed', async () => {
    const el = await three();
    el.roving.setActive(items(el)[1]);
    items(el)[1]!.remove();
    el.roving.sync();
    expect(el.roving.active).toBe(items(el)[0]);
    expect(tabindexes(el)).toEqual([0, -1]);
  });

  test('a single item stays focused', async () => {
    const el = await fixture<TestRoving>(html`<test-roving><button>A</button></test-roving>`);
    items(el)[0]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(focused()).toBe('A');
    expect(el.onMove).not.toHaveBeenCalled();
  });

  test('removes its listeners on disconnect', async () => {
    const el = await three();
    const spy = vi.spyOn(el, 'removeEventListener');
    el.remove();
    expect(spy).toHaveBeenCalledWith('keydown', el.roving.handleKeydown);
    expect(spy).toHaveBeenCalledWith('focusin', expect.any(Function));
  });

  test('a key on a nested item moves from that item, not its ancestor (trees)', async () => {
    class TestRovingNested extends UiElement {
      readonly roving = new RovingTabindexController(this, {
        items: () => [...this.querySelectorAll<HTMLElement>('[data-item]')],
        orientation: 'vertical',
      });
      override render() {
        return html`<slot></slot>`;
      }
    }
    customElements.define('test-roving-nested', TestRovingNested);
    const el = await fixture<TestRovingNested>(
      html`<test-roving-nested
        ><div data-item id="a">
          A
          <div data-item id="a1">A1</div>
        </div>
        <div data-item id="b">B</div></test-roving-nested
      >`,
    );
    el.querySelector<HTMLElement>('#a1')!.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement?.id).toBe('b');
    expect(el.roving.active?.id).toBe('b');
  });
});
