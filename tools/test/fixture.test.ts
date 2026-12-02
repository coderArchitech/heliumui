import { LitElement, html } from 'lit';
import { describe, expect, test } from 'vitest';
import { cleanupFixtures, fixture } from './fixture.js';

class TestFixture extends LitElement {
  static override properties = { label: {} };
  declare label: string;
  constructor() {
    super();
    this.label = 'Default';
  }
  override render() {
    return html`<span>${this.label}</span>`;
  }
}
customElements.define('test-fixture', TestFixture);

describe('fixture()', () => {
  test('returns the first rendered element after its first update', async () => {
    const el = await fixture<TestFixture>(html`<test-fixture label="Hello"></test-fixture>`);
    expect(el).toBeInstanceOf(TestFixture);
    expect(el.isConnected).toBe(true);
    expect(el.shadowRoot!.textContent).toBe('Hello');
  });

  test('works for plain elements without updateComplete', async () => {
    const el = await fixture<HTMLParagraphElement>(html`<p>Text</p>`);
    expect(el.localName).toBe('p');
  });

  test('throws when the template renders no element', async () => {
    await expect(fixture(html`just text`)).rejects.toThrow('rendered no element');
  });

  test('cleanupFixtures() removes every fixture host', async () => {
    const a = await fixture(html`<p>A</p>`);
    const b = await fixture(html`<p>B</p>`);
    cleanupFixtures();
    expect(a.isConnected).toBe(false);
    expect(b.isConnected).toBe(false);
    expect(document.querySelectorAll('[data-fixture]')).toHaveLength(0);
  });
});
