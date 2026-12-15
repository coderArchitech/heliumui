import { html, nothing } from 'lit';
import { describe, expect, test } from 'vitest';
import { fixture } from 'test-utils/fixture';
import { DEFAULT_SLOT, HasSlotController } from './has-slot.js';
import { UiElement } from './ui-element.js';

class TestSlots extends UiElement {
  readonly slots = new HasSlotController(this, ['prefix', DEFAULT_SLOT]);
  renders = 0;
  override render() {
    this.renders++;
    return html`${
        this.slots.has('prefix')
          ? html`<span part="prefix"><slot name="prefix"></slot></span>`
          : html`<slot name="prefix" hidden></slot>`
      } <span part="label"><slot></slot></span
      ><slot name="other"></slot>
      ${this.slots.has(DEFAULT_SLOT) ? html`<i part="has-label"></i>` : nothing}`;
  }
}
customElements.define('test-has-slot', TestSlots);

const part = (el: Element, name: string) => el.shadowRoot!.querySelector(`[part="${name}"]`);

describe('HasSlotController', () => {
  test('reports named slot content', async () => {
    const el = await fixture<TestSlots>(
      html`<test-has-slot><b slot="prefix">P</b></test-has-slot>`,
    );
    expect(el.slots.has('prefix')).toBe(true);
    expect(el.slots.has('suffix')).toBe(false);
    expect(part(el, 'prefix')).not.toBeNull();
  });

  test('does not render the wrapper of an empty slot', async () => {
    const el = await fixture<TestSlots>(html`<test-has-slot></test-has-slot>`);
    expect(part(el, 'prefix')).toBeNull();
    expect(el.slots.has(DEFAULT_SLOT)).toBe(false);
  });

  test('counts non-whitespace text and unslotted elements for the default slot', async () => {
    const text = await fixture<TestSlots>(html`<test-has-slot> Label </test-has-slot>`);
    expect(text.slots.has(DEFAULT_SLOT)).toBe(true);
    const blank = await fixture<TestSlots>(html`<test-has-slot> <!-- c --> </test-has-slot>`);
    expect(blank.slots.has(DEFAULT_SLOT)).toBe(false);
    const element = await fixture<TestSlots>(html`<test-has-slot><b>x</b></test-has-slot>`);
    expect(element.slots.has(DEFAULT_SLOT)).toBe(true);
    const named = await fixture<TestSlots>(
      html`<test-has-slot><b slot="prefix">x</b></test-has-slot>`,
    );
    expect(named.slots.has(DEFAULT_SLOT)).toBe(false);
  });

  test('a server-rendered host keeps every wrapper for its hydrating render, then prunes', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    // Declarative Shadow DOM: the shadow root exists before the element upgrades (TDD §18).
    // setHTMLUnsafe is the only DOM API that parses it; the markup is a constant.
    // eslint-disable-next-line no-restricted-properties -- test-only DSD parsing of constant markup
    container.setHTMLUnsafe(
      '<test-has-slot><template shadowrootmode="open"></template></test-has-slot>',
    );
    const el = container.firstElementChild as TestSlots;
    expect(el.slots.has('prefix')).toBe(true);
    await el.updateComplete;
    await expect.poll(() => el.slots.has('prefix')).toBe(false);
    await expect.poll(() => part(el, 'prefix')).toBeNull();
    container.remove();
  });

  test('an element created on the client prunes on its first render', () => {
    const el = document.createElement('test-has-slot') as TestSlots;
    expect(el.slots.has('prefix')).toBe(false);
  });

  test('re-renders when content is added to or removed from a watched slot', async () => {
    const el = await fixture<TestSlots>(html`<test-has-slot></test-has-slot>`);
    const icon = Object.assign(document.createElement('b'), { slot: 'prefix' });
    el.append(icon);
    await expect.poll(() => part(el, 'prefix')).not.toBeNull();
    icon.remove();
    await expect.poll(() => part(el, 'prefix')).toBeNull();
  });

  test('re-renders for the default slot', async () => {
    const el = await fixture<TestSlots>(html`<test-has-slot></test-has-slot>`);
    el.append('Text');
    await expect.poll(() => part(el, 'has-label')).not.toBeNull();
  });

  test('ignores slots it does not watch', async () => {
    const el = await fixture<TestSlots>(html`<test-has-slot></test-has-slot>`);
    const before = el.renders;
    el.append(Object.assign(document.createElement('b'), { slot: 'other' }));
    // Wait for slotchange to have been delivered.
    await new Promise((r) => requestAnimationFrame(r));
    await el.updateComplete;
    expect(el.renders).toBe(before);
  });

  test('stops listening when disconnected', async () => {
    const el = await fixture<TestSlots>(html`<test-has-slot></test-has-slot>`);
    const parent = el.parentElement!;
    el.remove();
    const before = el.renders;
    el.shadowRoot!.querySelector('slot[name="prefix"]')!.dispatchEvent(
      new Event('slotchange', { bubbles: true }),
    );
    await el.updateComplete;
    expect(el.renders).toBe(before);
    parent.append(el);
  });
});
