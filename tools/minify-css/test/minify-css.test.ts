// Build-time minification of css`` templates (size budgets, TDD §25). Runs in the Vitest
// `node` project.
import { describe, expect, test } from 'vitest';
import { minifyCssPlugin, minifyCssTemplates, minifyCssText } from '../src/minify-css.ts';

describe('minifyCssText', () => {
  test('drops every comment, and an unterminated one to the end, in linear time', () => {
    expect(minifyCssText('a{}/* x */b{}/**/c{}')).toBe('a{}b{}c{}');
    expect(minifyCssText('a{} /* never closed')).toBe('a{}');
    const start = performance.now();
    minifyCssText(`/*${'a/*'.repeat(50_000)}`);
    expect(performance.now() - start).toBeLessThan(200);
  });

  test('drops comments and the whitespace around braces, semicolons, commas and colons', () => {
    const css = `
      /* a comment */
      :host {
        display: inline-block;
        gap: var(--ui-a, var(--ui-b));
      }
    `;
    expect(minifyCssText(css)).toBe(' :host{display:inline-block;gap:var(--ui-a,var(--ui-b));}');
  });

  test('keeps the descendant combinator before a pseudo-class', () => {
    expect(minifyCssText(":host([loading])  [part='control'] :disabled { x: y }")).toBe(
      ":host([loading]) [part='control'] :disabled{x:y}",
    );
  });

  test('keeps media queries valid', () => {
    expect(minifyCssText('@media (forced-colors: active) { a { b: c } }')).toBe(
      '@media (forced-colors:active){a{b:c}}',
    );
  });
});

describe('minifyCssTemplates', () => {
  test('minifies only the literal text of css templates', () => {
    const code = [
      'const a = html`<p>  keep  </p>`;',
      'const b = css`\n  a {\n    b: c;\n  }\n  ${focusRing(\'[part="x"] { }\')}\n  d {\n    e: f;\n  }\n`;',
    ].join('\n');
    expect(minifyCssTemplates(code)).toBe(
      [
        'const a = html`<p>  keep  </p>`;',
        'const b = css`a{b:c;}${focusRing(\'[part="x"] { }\')} d{e:f;}`;',
      ].join('\n'),
    );
  });

  test('skips nested braces, strings and template literals inside expressions', () => {
    const code = 'css`a {  }${x({ y: `${"}"}` })}  b { }`';
    expect(minifyCssTemplates(code)).toBe('css`a{}${x({ y: `${"}"}` })} b{}`');
  });

  test('keeps escapes and handles several templates', () => {
    const code = "css`a::before { content: '\\\\2014'; }`; css`  b {  }  `";
    expect(minifyCssTemplates(code)).toBe("css`a::before{content:'\\\\2014';}`; css`b{}`");
  });
});

describe('minifyCssPlugin', () => {
  test('transforms *.styles.ts modules only', () => {
    const plugin = minifyCssPlugin();
    const transform = plugin.transform as (code: string, id: string) => unknown;
    expect(transform('css`a {  }`', '/x/button.styles.ts?v=1')).toEqual({
      code: 'css`a{}`',
      map: null,
    });
    expect(transform('css`a {  }`', '/x/button.ts')).toBeUndefined();
  });
});
