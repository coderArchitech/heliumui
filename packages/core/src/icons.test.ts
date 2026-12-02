import { html, type TemplateResult } from 'lit';
import { afterEach, describe, expect, test } from 'vitest';
import { fixture } from 'test-utils/fixture';
import * as icons from './icons.js';
import { UiElement } from './ui-element.js';

const { glyphStyles, ...glyphs } = icons;

class TestGlyph extends UiElement {
  static override styles = [UiElement.baseStyles, glyphStyles];
  static override properties = { glyph: { attribute: false } };
  declare glyph: () => TemplateResult;
  override render() {
    return html`<span part="icon">${this.glyph()}</span>`;
  }
}
customElements.define('test-glyph', TestGlyph);

const render = (glyph: () => TemplateResult) =>
  fixture<TestGlyph>(html`<test-glyph .glyph=${glyph}></test-glyph>`);

afterEach(() => {
  document.documentElement.removeAttribute('dir');
});

describe('icons', () => {
  test.each(Object.entries(glyphs))(
    '%s renders a decorative 1em SVG in currentColor',
    async (_name, glyph) => {
      const el = await render(glyph);
      const svg = el.shadowRoot!.querySelector('svg')!;
      expect(svg).toBeInstanceOf(SVGSVGElement);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('stroke')).toBe('currentColor');
      expect(svg.getAttribute('width')).toBe('1em');
      expect(svg.querySelector('path')).toBeInstanceOf(SVGPathElement);
      expect(el.shadowRoot!.querySelector('*:not(svg, svg *, span)')).toBeNull();
    },
  );

  test('directional glyphs mirror in RTL and not in LTR', async () => {
    const el = await render(icons.chevronEnd);
    const flip = el.shadowRoot!.querySelector('[data-flip]')!;
    expect(getComputedStyle(flip).transform).toBe('none');
    document.documentElement.dir = 'rtl';
    expect(getComputedStyle(flip).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  });

  test('the spinner runs an infinite animation', async () => {
    const el = await render(icons.spinner);
    const spinner = el.shadowRoot!.querySelector('[data-spinner]')!;
    expect(getComputedStyle(spinner).animationIterationCount).toBe('infinite');
  });
});
