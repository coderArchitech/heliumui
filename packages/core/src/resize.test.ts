import { css, html } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import { fixture } from 'test-utils/fixture';
import { ResizeController, observedCount } from './resize.js';
import { UiElement } from './ui-element.js';

class TestResize extends UiElement {
  static override styles = css`
    :host {
      display: block;
    }
    [part='inner'] {
      display: block;
    }
  `;
  readonly sizes: number[] = [];
  readonly innerSizes: number[] = [];
  readonly host = new ResizeController(this, {
    callback: (entry) => this.sizes.push(entry.contentRect.width),
  });
  readonly inner = new ResizeController(this, {
    target: () => this.renderRoot.querySelector('[part="inner"]'),
    callback: (entry) => this.innerSizes.push(entry.contentRect.width),
  });
  override render() {
    return html`<span part="inner"></span>`;
  }
}
customElements.define('test-resize', TestResize);

/** WebKit delivers resize observations with rendering updates, so let frames run. */
const frames = (n = 3) =>
  new Promise<void>((resolve) => {
    const tick = () => (n-- ? requestAnimationFrame(tick) : resolve());
    tick();
  });

const render = (width: number) =>
  fixture<TestResize>(html`<test-resize style="inline-size: ${width}px"></test-resize>`);

describe('ResizeController', () => {
  test('reports the initial size and later changes of the host', async () => {
    const el = await render(100);
    await expect.poll(() => el.sizes.at(-1)).toBe(100);
    el.style.setProperty('inline-size', '150px');
    await frames();
    await expect.poll(() => el.sizes.at(-1)).toBe(150);
  });

  test('observes a shadow-root target once it has rendered', async () => {
    const el = await render(120);
    await expect.poll(() => el.innerSizes.at(-1)).toBe(120);
  });

  test('shares one ResizeObserver between all instances', async () => {
    const Original = ResizeObserver;
    const spy = vi.spyOn(window, 'ResizeObserver').mockImplementation(function (
      callback: ResizeObserverCallback,
    ) {
      return new Original(callback);
    } as unknown as typeof Original);
    const a = await render(10);
    const b = await render(20);
    await expect.poll(() => a.sizes.length && b.sizes.length).toBeTruthy();
    expect(spy.mock.calls.length).toBeLessThanOrEqual(1);
    expect(observedCount()).toBe(4); // two hosts, two inner targets
    spy.mockRestore();
  });

  test('two controllers can watch the same element', async () => {
    const el = await render(50);
    const extra = vi.fn();
    const second = new ResizeController(el, { callback: extra });
    second.hostConnected();
    el.style.setProperty('inline-size', '60px');
    await frames();
    await expect.poll(() => extra.mock.calls.length).toBeGreaterThan(0);
    second.hostDisconnected();
    expect(observedCount()).toBe(2);
  });

  test('stops observing on disconnect, and releases the observer when nothing is left', async () => {
    const el = await render(30);
    await expect.poll(() => el.sizes.length).toBeGreaterThan(0);
    el.remove();
    expect(observedCount()).toBe(0);
    const count = el.sizes.length;
    el.style.setProperty('inline-size', '90px');
    document.body.append(el);
    el.remove();
    await frames();
    expect(el.sizes.length).toBe(count);
  });

  test('switches to a new target when the target function returns another element', async () => {
    let target: Element | null = null;
    const el = await render(40);
    const seen: Element[] = [];
    const controller = new ResizeController(el, {
      target: () => target,
      callback: (entry) => seen.push(entry.target),
    });
    controller.hostConnected(); // no target yet
    const first = el.shadowRoot!.querySelector('[part="inner"]')!;
    target = first;
    controller.hostUpdated();
    await expect.poll(() => seen.includes(first)).toBe(true);
    target = el;
    controller.hostUpdated();
    await expect.poll(() => seen.includes(el)).toBe(true);
    controller.hostDisconnected();
  });

  test('lays the document out once per batch of new targets, before the first observation', async () => {
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    const el = document.createElement('test-resize') as TestResize;
    document.body.append(el);
    await el.updateComplete; // host and inner target observed in this batch
    await Promise.resolve();
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
    // The first entries carry the laid-out size, not 0 × 0 (WebKit reported 0 × 0 before).
    await expect.poll(() => el.sizes[0]).toBeGreaterThan(0);
    expect(el.sizes[0]).toBe(el.getBoundingClientRect().width);
    el.remove();
  });
});
