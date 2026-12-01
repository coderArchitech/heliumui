import { css, html } from 'lit';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { fixture } from 'test-utils/fixture';
import pkg from '../package.json' with { type: 'json' };
import { UiElement } from './ui-element.js';

let count = 0;

/** Defines a fresh UiElement subclass under a unique tag and returns the tag. */
function defineTest(
  styles: ReturnType<typeof css> = css`
    :host {
      display: block;
    }
  `,
) {
  const tag = `test-ui-element-${++count}`;
  class TestElement extends UiElement {
    static override styles = [UiElement.baseStyles, styles];
    override render() {
      return html`<span part="inner"><slot></slot></span>`;
    }
    fire<T>(type: string, detail?: T, init?: Omit<CustomEventInit<T>, 'detail'>) {
      return this.emit(type, detail, init);
    }
    say(message: string) {
      this.warn(message);
    }
  }
  customElements.define(tag, TestElement);
  return tag;
}

type TestEl = HTMLElement & {
  updateComplete: Promise<boolean>;
  fire: <T>(type: string, detail?: T, init?: Omit<CustomEventInit<T>, 'detail'>) => CustomEvent<T>;
  say: (message: string) => void;
};

/** Renders `<tag>Text</tag>` into a fixture host. */
async function render(tag: string, { hidden = false } = {}) {
  const host = await fixture<HTMLDivElement>(html`<div></div>`);
  const el = document.createElement(tag) as TestEl;
  el.hidden = hidden;
  el.textContent = 'Text';
  host.append(el);
  await el.updateComplete;
  return el;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('UiElement', () => {
  test('exposes the package version as a static property', () => {
    expect(UiElement.version).toBe(pkg.version);
  });

  describe('baseStyles', () => {
    test('makes the host border-box', async () => {
      const el = await render(defineTest());
      expect(getComputedStyle(el).boxSizing).toBe('border-box');
    });

    test('makes shadow content inherit border-box', async () => {
      const el = await render(defineTest());
      const inner = el.shadowRoot!.querySelector('[part="inner"]')!;
      expect(getComputedStyle(inner).boxSizing).toBe('border-box');
    });

    test('hides the host when hidden is set, even if the component sets display', async () => {
      const el = await render(
        defineTest(css`
          :host {
            display: flex;
          }
        `),
        { hidden: true },
      );
      expect(getComputedStyle(el).display).toBe('none');
    });
  });

  describe('emit()', () => {
    test('dispatches a bubbling, composed, non-cancelable event with the detail', async () => {
      const el = await render(defineTest());
      const listener = vi.fn();
      document.addEventListener('ui-test', listener);
      try {
        const event = el.fire('ui-test', { value: 1 });
        expect(listener).toHaveBeenCalledOnce();
        expect(listener.mock.calls[0]![0]).toBe(event);
        expect(event).toBeInstanceOf(CustomEvent);
        expect(event.bubbles).toBe(true);
        expect(event.composed).toBe(true);
        expect(event.cancelable).toBe(false);
        expect(event.detail).toEqual({ value: 1 });
        expect(event.target).toBe(el);
      } finally {
        document.removeEventListener('ui-test', listener);
      }
    });

    test('reaches listeners outside a shadow root it is rendered in', async () => {
      const tag = defineTest();
      const outer = await fixture<HTMLElement>(html`<div></div>`);
      const root = outer.attachShadow({ mode: 'open' });
      const el = document.createElement(tag) as TestEl;
      root.append(el);
      const listener = vi.fn();
      outer.addEventListener('ui-test', listener);
      el.fire('ui-test');
      expect(listener).toHaveBeenCalledOnce();
    });

    test('leaves detail null when none is given', async () => {
      const el = await render(defineTest());
      expect(el.fire('ui-test').detail).toBeNull();
    });

    test('returns the event so a cancelable event can be checked for defaultPrevented', async () => {
      const el = await render(defineTest());
      el.addEventListener('ui-close', (e) => e.preventDefault(), { once: true });
      const event = el.fire('ui-close', undefined, { cancelable: true });
      expect(event.cancelable).toBe(true);
      expect(event.defaultPrevented).toBe(true);
    });

    test('lets init override bubbles and composed', async () => {
      const el = await render(defineTest());
      const event = el.fire('ui-test', undefined, { bubbles: false, composed: false });
      expect(event.bubbles).toBe(false);
      expect(event.composed).toBe(false);
    });
  });

  describe('warn()', () => {
    test('logs the message prefixed with the tag name in development builds', async () => {
      const tag = defineTest();
      const el = await render(tag);
      const spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      el.say('needs a label.');
      expect(spy).toHaveBeenCalledExactlyOnceWith(`<${tag}> needs a label.`);
    });
  });
});
