// Browser tests for VirtualizerController (TDD §19): the window follows scrolling (batched per
// frame), the viewport size and the count; scrollToIndex; listeners only while connected.
import { css, html } from 'lit';
import { describe, expect, test, vi } from 'vitest';
import { fixture } from 'test-utils/fixture';
import { UiElement } from './ui-element.js';
import { VirtualizerController } from './virtualizer.js';

class TestVirtual extends UiElement {
  static override styles = css`
    :host {
      display: block;
    }
    .scroller {
      block-size: 100px;
      overflow-y: auto;
    }
  `;
  count = 1000;
  renders = 0;
  readonly virtual = new VirtualizerController(this, {
    scroller: () => this.renderRoot.querySelector<HTMLElement>('.scroller'),
    count: () => this.count,
    itemSize: () => 10,
    overscan: 0,
  });
  override render() {
    this.renders++;
    const { size } = this.virtual.range;
    return html`<div class="scroller">
      <div class="spacer" .style=${`block-size: ${size}px`}></div>
    </div>`;
  }
}
customElements.define('test-virtual', TestVirtual);

const frames = (n = 3) =>
  new Promise<void>((resolve) => {
    const tick = () => (n-- ? requestAnimationFrame(tick) : resolve());
    tick();
  });

async function host() {
  const el = await fixture<TestVirtual>(html`<test-virtual></test-virtual>`);
  await frames();
  await el.updateComplete;
  return el;
}

const scroller = (el: TestVirtual) => el.shadowRoot!.querySelector<HTMLElement>('.scroller')!;

describe('VirtualizerController', () => {
  test('measures the viewport and windows the visible items', async () => {
    const el = await host();
    expect(el.virtual.range).toEqual({ start: 0, end: 10, offset: 0, size: 10_000 });
  });

  test('follows scrolling, one update per frame', async () => {
    const el = await host();
    const before = el.renders;
    scroller(el).scrollTop = 500;
    scroller(el).dispatchEvent(new Event('scroll'));
    scroller(el).dispatchEvent(new Event('scroll'));
    await frames(2);
    await el.updateComplete;
    expect(el.virtual.range).toMatchObject({ start: 50, end: 60, offset: 500 });
    expect(el.renders).toBe(before + 1);
  });

  test('a scroll inside the same window renders nothing', async () => {
    const el = await host();
    const before = el.renders;
    scroller(el).dispatchEvent(new Event('scroll'));
    await frames(2);
    expect(el.renders).toBe(before);
  });

  test('a new count re-windows in the same render', async () => {
    const el = await host();
    el.count = 3;
    el.requestUpdate();
    await el.updateComplete;
    expect(el.virtual.range).toEqual({ start: 0, end: 3, offset: 0, size: 30 });
  });

  test('scrollToIndex scrolls to the start or only as far as needed', async () => {
    const el = await host();
    el.virtual.scrollToIndex(100, 'start');
    expect(scroller(el).scrollTop).toBe(1000);
    el.virtual.scrollToIndex(105);
    expect(scroller(el).scrollTop).toBe(1000);
    el.virtual.scrollToIndex(200);
    expect(scroller(el).scrollTop).toBe(1910);
  });

  test('scrollToIndex before the first render does nothing', () => {
    const el = document.createElement('test-virtual') as TestVirtual;
    expect(() => el.virtual.scrollToIndex(5)).not.toThrow();
  });

  test('removes the scroll listener and the pending frame on disconnect', async () => {
    const el = await host();
    const remove = vi.spyOn(scroller(el), 'removeEventListener');
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    scroller(el).dispatchEvent(new Event('scroll'));
    el.remove();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(cancel).toHaveBeenCalled();
    cancel.mockRestore();
  });
});
