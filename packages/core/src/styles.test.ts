import { css, html } from 'lit';
import { describe, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';
import { fixture } from 'test-utils/fixture';
import { focusRing } from './styles.js';
import { UiElement } from './ui-element.js';

class TestFocus extends UiElement {
  static override styles = [
    UiElement.baseStyles,
    css`
      :host {
        --ui-focus-ring-width: 3px;
        --ui-focus-ring-offset: 2px;
        --ui-color-focus-ring: rgb(1, 2, 3);
      }
    `,
    focusRing('button'),
  ];
  override render() {
    return html`<input aria-label="Before" /><button>Go</button>`;
  }
}
customElements.define('test-focus-ring', TestFocus);

describe('focusRing()', () => {
  test('emits a :focus-visible rule and a forced-colors block for the selector', () => {
    const text = focusRing('[part="control"]').cssText;
    expect(text).toContain('[part="control"]:focus-visible');
    expect(text).toContain('var(--ui-focus-ring-width) solid var(--ui-color-focus-ring)');
    expect(text).toContain('outline-offset: var(--ui-focus-ring-offset)');
    expect(text).toMatch(/@media \(forced-colors: active\)[^}]*outline-color: Highlight/);
  });

  test('draws the token ring on keyboard focus only', async () => {
    const el = await fixture<TestFocus>(html`<test-focus-ring></test-focus-ring>`);
    const button = el.shadowRoot!.querySelector('button')!;
    await userEvent.click(button);
    expect(getComputedStyle(button).outlineStyle).not.toBe('solid');
    el.shadowRoot!.querySelector('input')!.focus();
    await userEvent.tab();
    expect(el.shadowRoot!.activeElement).toBe(button);
    const style = getComputedStyle(button);
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('3px');
    expect(style.outlineOffset).toBe('2px');
    expect(style.outlineColor).toBe('rgb(1, 2, 3)');
  });
});
