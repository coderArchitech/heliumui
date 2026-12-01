import { html } from 'lit';
import { describe, expect, test } from 'vitest';
import { fixture } from './fixture.js';
import { testKeyboardMap, toKeyboardText, type KeyboardMapLike } from './keyboard.js';

/** Three buttons with roving focus, delegating focus to the first. */
class TestRoving extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open', delegatesFocus: true });
    for (const label of ['One', 'Two', 'Three']) {
      const button = document.createElement('button');
      button.textContent = label;
      root.append(button);
    }
    root.addEventListener('keydown', (event) => this.#onKeydown(event as KeyboardEvent));
  }

  get buttons() {
    return [...this.shadowRoot!.querySelectorAll('button')];
  }

  #onKeydown(event: KeyboardEvent) {
    const buttons = this.buttons;
    const index = buttons.indexOf(this.shadowRoot!.activeElement as HTMLButtonElement);
    const focus = (i: number) => buttons[(i + buttons.length) % buttons.length]!.focus();
    if (event.key === 'ArrowRight') focus(index + 1);
    else if (event.key === 'ArrowLeft') focus(index - 1);
    else if (event.key === 'Home') focus(0);
    else if (event.key === 'End') focus(buttons.length - 1);
    else if (event.key === 'p') event.preventDefault();
    else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      const button = buttons[index]!;
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    } else return;
  }
}
customElements.define('test-roving', TestRoving);

const rovingKeyboard = [
  { keys: ['ArrowRight'], action: 'Focus next' },
  { keys: ['ArrowLeft'], action: 'Focus previous' },
  { keys: ['Home'], action: 'Focus first' },
  { keys: ['End'], action: 'Focus last' },
  { keys: ['Enter', ' '], action: 'Toggle pressed' },
  { keys: ['p'], action: 'Prevent default only' },
] as const satisfies KeyboardMapLike;

const roving = () => fixture<TestRoving>(html`<test-roving></test-roving>`);

/** Starts every key on the middle button, so Home, End and both arrows all move focus. */
const fromMiddle = ({ el }: { el: TestRoving }) => el.buttons[1]!.focus();

describe('toKeyboardText()', () => {
  test.each([
    ['ArrowRight', '{ArrowRight}'],
    [' ', ' '],
    ['a', 'a'],
    ['+', '+'],
    ['{', '{{'],
    ['[', '[['],
    ['Shift+Tab', '{Shift>}{Tab}{/Shift}'],
    ['Control+Shift+Home', '{Control>}{Shift>}{Home}{/Shift}{/Control}'],
  ])('converts %j to %j', (key, text) => {
    expect(toKeyboardText(key)).toBe(text);
  });
});

describe('testKeyboardMap()', () => {
  test('passes when every key has an effect (focus, DOM change or preventDefault)', async () => {
    const el = await roving();
    await testKeyboardMap(el, rovingKeyboard, { setup: fromMiddle });
  });

  test('fails when a key has no observable effect', async () => {
    const el = await roving();
    await expect(testKeyboardMap(el, [{ keys: ['x'], action: 'Does nothing' }])).rejects.toThrow(
      '"x" (Does nothing) had no observable effect',
    );
  });

  test('counts watched events as an effect', async () => {
    const el = await roving();
    el.addEventListener('keydown', (e) => {
      if (e.key === 'x')
        el.dispatchEvent(new Event('ui-custom', { bubbles: true, composed: true }));
    });
    await testKeyboardMap(el, [{ keys: ['x'], action: 'Fires ui-custom' }], {
      events: ['ui-custom'],
    });
  });

  test('runs a per-key assertion instead of the default one', async () => {
    const el = await roving();
    const seen: string[] = [];
    await testKeyboardMap(el, rovingKeyboard, {
      setup: fromMiddle,
      expect: {
        End: ({ el, effects }) => {
          seen.push('End');
          expect(effects.focusMoved).toBe(true);
          expect(el.shadowRoot!.activeElement).toBe(el.buttons[2]);
        },
        ' ': ({ effects }) => {
          seen.push('Space');
          expect(effects.domChanged).toBe(true);
          expect(effects.defaultPrevented).toBe(true);
        },
      },
    });
    expect(seen).toEqual(['End', 'Space']);
  });

  test('runs setup before every key', async () => {
    const el = await roving();
    const keys: string[] = [];
    await testKeyboardMap(el, rovingKeyboard, {
      setup: ({ el, key }) => {
        keys.push(key);
        el.buttons[1]!.focus();
      },
      expect: {
        ArrowLeft: ({ el }) => expect(el.shadowRoot!.activeElement).toBe(el.buttons[0]),
      },
    });
    expect(keys).toEqual(['ArrowRight', 'ArrowLeft', 'Home', 'End', 'Enter', ' ', 'p']);
  });

  test('rejects per-key assertions for keys that are not in the map', async () => {
    const el = await roving();
    await expect(
      testKeyboardMap(el, rovingKeyboard, { expect: { Escape: () => undefined } }),
    ).rejects.toThrow('expect lists keys that are not in the map: Escape');
  });

  test('fails when setup leaves focus outside the element', async () => {
    const el = await roving();
    await expect(
      testKeyboardMap(el, rovingKeyboard, {
        setup: () => (document.activeElement as HTMLElement)?.blur(),
      }),
    ).rejects.toThrow('focus is not inside the element');
  });
});
