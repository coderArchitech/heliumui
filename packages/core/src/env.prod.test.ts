// Production behaviour: under the `default` export condition `#env` resolves to env.prod.ts.
import { html } from 'lit';
import { afterEach, describe, expect, test, vi } from 'vitest';

vi.mock('#env', () => import('./env.prod.js'));

const { define } = await import('./define.js');
const { UiElement } = await import('./ui-element.js');

afterEach(() => {
  vi.restoreAllMocks();
});

describe('production build', () => {
  test('warn() logs nothing', () => {
    const tag = 'test-prod-warn';
    customElements.define(
      tag,
      class extends UiElement {
        override render() {
          return html`<slot></slot>`;
        }
        say() {
          this.warn('dev only');
        }
      },
    );
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    (document.createElement(tag) as HTMLElement & { say(): void }).say();
    expect(spy).not.toHaveBeenCalled();
  });

  test('define() ignores a duplicate tag silently', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    define('test-prod-define', class extends HTMLElement {});
    expect(() => define('test-prod-define', class extends HTMLElement {})).not.toThrow();
    expect(spy).not.toHaveBeenCalled();
  });
});
