/**
 * Minifies the CSS inside Lit `css` tagged templates at build time (TDD §25 size budgets).
 *
 * Component styles are `css` template literals, which a JS minifier leaves as they are, so
 * indentation, blank lines and comments ship in every component. {@link minifyCssTemplates}
 * rewrites only the literal text of each `css\`…\`` template, never the `${…}` expressions:
 * comments go, whitespace runs collapse to one space, and the spaces around `{`, `}`, `;`,
 * after `,` and after a declaration's `:` are dropped, as is whitespace at the start and end of
 * the template. A space before `:` is kept, because in
 * a selector (`[part='x'] :disabled`) it is a descendant combinator.
 *
 * {@link minifyCssPlugin} applies it to `*.styles.ts` modules after TypeScript is stripped, in
 * both the library and the CDN build. Tests and Storybook run the source unchanged.
 *
 * @module
 */
import type { Plugin } from 'vite';

/** Removes `/* … *\/` comments; an unterminated comment runs to the end. */
function stripComments(css: string): string {
  let out = '';
  let from = 0;
  for (let start = css.indexOf('/*'); start >= 0; start = css.indexOf('/*', from)) {
    out += css.slice(from, start);
    const end = css.indexOf('*/', start + 2);
    if (end < 0) return out;
    from = end + 2;
  }
  return out + css.slice(from);
}

/**
 * Minifies one run of CSS text (no template expressions inside). Whitespace at either end
 * collapses to one space, because the run may sit next to a `${…}` expression.
 */
export function minifyCssText(css: string): string {
  return stripComments(css)
    .replace(/\s+/g, ' ')
    .replace(/ ?([{};]) ?/g, '$1')
    .replace(/([,:]) /g, '$1');
}

/**
 * Minifies the literal parts of every `css\`…\`` template in `code`. Expressions (`${…}`) are
 * copied unchanged; nested braces, strings and template literals inside them are skipped
 * correctly. Text outside `css` templates is untouched.
 *
 * Strings inside CSS (`content: '  '`) are collapsed too, so component styles must not rely
 * on repeated spaces in CSS strings.
 *
 * @param code - JavaScript source.
 * @returns The source with minified `css` templates.
 */
export function minifyCssTemplates(code: string): string {
  let out = '';
  let i = 0;
  const tag = /\bcss`/g;
  for (let m = tag.exec(code); m; m = tag.exec(code)) {
    out += code.slice(i, m.index + m[0].length);
    let j = m.index + m[0].length;
    let text = '';
    let first = true;
    while (j < code.length && code[j] !== '`') {
      if (code[j] === '\\') {
        text += code.slice(j, j + 2);
        j += 2;
      } else if (code[j] === '$' && code[j + 1] === '{') {
        const end = skipExpression(code, j + 2);
        const css = minifyCssText(text);
        out += (first ? css.trimStart() : css) + code.slice(j, end);
        first = false;
        text = '';
        j = end;
      } else {
        text += code[j++];
      }
    }
    const css = minifyCssText(text).trimEnd();
    out += first ? css.trimStart() : css;
    i = j;
    tag.lastIndex = j + 1;
  }
  return out + code.slice(i);
}

/** Returns the index just after the `}` that closes an expression starting at `start`. */
function skipExpression(code: string, start: number): number {
  let depth = 1;
  let j = start;
  while (j < code.length && depth > 0) {
    const c = code[j]!;
    if (c === '{') depth++;
    else if (c === '}') depth--;
    else if (c === '"' || c === "'" || c === '`') j = skipString(code, j);
    j++;
  }
  return j;
}

/** Returns the index of the quote that closes the string literal opening at `start`. */
function skipString(code: string, start: number): number {
  const quote = code[start];
  let j = start + 1;
  while (j < code.length && code[j] !== quote) {
    if (code[j] === '\\') j++;
    else if (quote === '`' && code[j] === '$' && code[j + 1] === '{') {
      j = skipExpression(code, j + 2) - 1;
    }
    j++;
  }
  return j;
}

/**
 * Vite plugin: minifies `css` templates in matching modules (after TypeScript).
 *
 * @param include - Module ids to transform. Default: `*.styles.ts` (component styles).
 *   `@heliumui/core` passes its source modules, whose `css` templates (base and glyph styles)
 *   ship in the base runtime.
 */
export function minifyCssPlugin(include: RegExp = /\.styles\.ts$/): Plugin {
  return {
    name: 'heliumui:minify-css',
    enforce: 'post',
    transform(code, id) {
      if (!include.test(id.split('?')[0]!)) return undefined;
      return { code: minifyCssTemplates(code), map: null };
    },
  };
}
