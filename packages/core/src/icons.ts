/**
 * Internal glyphs (TDD §7, §16): tiny inline-SVG template functions for the few glyphs
 * components draw themselves. They are not `<ui-icon>`, because components never nest custom
 * elements (TDD §13).
 *
 * Every glyph is decorative (`aria-hidden="true"`), `1em` square, and drawn with
 * `currentColor`, so it follows the surrounding `font-size` and `color`. Directional glyphs
 * carry `data-flip`; add {@link glyphStyles} to the component's styles to mirror them in RTL
 * and to spin the spinner.
 *
 * ```ts
 * import { chevronDown, glyphStyles } from '@heliumui/core/icons';
 * static styles = [UiElement.baseStyles, glyphStyles, styles];
 * render() { return html`<span part="icon">${chevronDown()}</span>`; }
 * ```
 *
 * @module
 */
import { css, html, svg, type CSSResult, type SVGTemplateResult, type TemplateResult } from 'lit';

/** Wraps SVG content in the shared 24 × 24 outline frame. */
const frame = (content: SVGTemplateResult): TemplateResult =>
  html`<svg
    aria-hidden="true"
    focusable="false"
    width="1em"
    height="1em"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    ${content}
  </svg>`;

/** A check mark (checkbox, selected option). */
export const check = (): TemplateResult => frame(svg`<path d="M20 6 9 17l-5-5" />`);

/** A horizontal bar (indeterminate checkbox). */
export const minus = (): TemplateResult => frame(svg`<path d="M5 12h14" />`);

/** A close cross (dialog, tag, clearable input). */
export const close = (): TemplateResult => frame(svg`<path d="M18 6 6 18M6 6l12 12" />`);

/** A chevron pointing down (select, accordion, disclosure). */
export const chevronDown = (): TemplateResult => frame(svg`<path d="m6 9 6 6 6-6" />`);

/** A chevron pointing up. */
export const chevronUp = (): TemplateResult => frame(svg`<path d="m18 15-6-6-6 6" />`);

/**
 * A chevron pointing to the inline end: right in LTR, left in RTL (submenu, breadcrumbs,
 * next page). Mirrors with {@link glyphStyles}.
 */
export const chevronEnd = (): TemplateResult =>
  html`<span data-flip>${frame(svg`<path d="m9 18 6-6-6-6" />`)}</span>`;

/** A chevron pointing to the inline start (previous page). Mirrors with {@link glyphStyles}. */
export const chevronStart = (): TemplateResult =>
  html`<span data-flip>${frame(svg`<path d="m15 18-6-6 6-6" />`)}</span>`;

/** An arrow leaving a box: the link goes to another site (link `external`). */
export const externalLink = (): TemplateResult =>
  frame(
    svg`<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />`,
  );

/** A calendar (date picker trigger). */
export const calendar = (): TemplateResult =>
  frame(svg`<rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />`);

/**
 * A loading spinner (button `loading`). Spins with {@link glyphStyles}. The component that
 * shows it is responsible for `aria-busy` or a live announcement; the glyph is decorative.
 */
export const spinner = (): TemplateResult =>
  html`<span data-spinner>${frame(svg`<path d="M21 12a9 9 0 1 1-6.22-8.56" />`)}</span>`;

/**
 * Styles for the glyphs: `data-flip` glyphs mirror in RTL, and the spinner rotates (more
 * slowly under `prefers-reduced-motion`, so loading is still visible).
 */
export const glyphStyles: CSSResult = css`
  [data-flip],
  [data-spinner] {
    display: inline-flex;
  }

  :host(:dir(rtl)) [data-flip] {
    transform: scaleX(-1);
  }

  [data-spinner] {
    animation: ui-glyph-spin 0.8s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    [data-spinner] {
      animation-duration: 2s;
    }
  }

  @keyframes ui-glyph-spin {
    to {
      transform: rotate(1turn);
    }
  }
`;
