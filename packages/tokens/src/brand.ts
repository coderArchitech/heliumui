/**
 * Runtime brand themes (`@heliumui/tokens/brand`, TDD §6, FR-THEME-3, FR-THEME-4).
 *
 * `createBrandTheme()` turns up to six inputs into a CSS string for a
 * `[data-ui-brand='<id>']` scope, covering the light, dark and high-contrast themes.
 * `adoptTheme()` installs it as a constructed stylesheet (no `<style>` tag, CSP-friendly).
 * Nothing here touches the DOM at import time, so the module is SSR-safe.
 */
import { contrastRatio, formatOklch, parseColor, type Oklch } from './color.ts';
import { tonalScale, type Step } from './scale.ts';

export { contrastRatio } from './color.ts';

export type ThemeName = 'light' | 'dark' | 'high-contrast';

export interface BrandInput {
  /** Scope id, used as `data-ui-brand="<id>"`. Lowercase letters, digits and hyphens. */
  id: string;
  /** Brand colour (`#rrggbb` or `oklch()`). Its hue and chroma drive actions, focus, selection and links. */
  primary: string;
  /** Optional neutral colour. Its hue and chroma tint surfaces, text and borders. */
  neutral?: string;
  /** Optional control radius (`--ui-radius-control`), e.g. `0.25rem`. */
  radius?: string;
  /** Optional container radius (`--ui-radius-surface`). */
  surfaceRadius?: string;
  /** Optional font stack (`--ui-font-family-sans`). */
  fontFamily?: string;
  /** Optional monospace font stack (`--ui-font-family-mono`). */
  monoFontFamily?: string;
}

export interface BrandTheme {
  id: string;
  /** CSS for `adoptTheme()`, a `<link>`, or a build-time file. */
  css: string;
  /** Resolved values per theme, keyed by custom property name. */
  values: Record<ThemeName, Record<string, string>>;
}

/** `b<step>` brand scale, `n<step>` neutral scale, `w` white, `k` black, `on` the picked on-colour. */
type Ref = `b${Step}` | `n${Step}` | 'w' | 'k' | 'on';
type Row = readonly [light: Ref, dark: Ref, highContrast: Ref];

const THEMES: readonly ThemeName[] = ['light', 'dark', 'high-contrast'];

/**
 * Semantic colours a brand re-maps, as scale steps per theme. They mirror
 * `src/semantic/*.json`; `test/brand.test.ts` fails if the two disagree.
 */
const BRAND_ROWS: Record<string, Row> = {
  'action-primary-bg': ['b600', 'b400', 'b800'],
  'action-primary-bg-hover': ['b700', 'b300', 'b900'],
  'action-primary-bg-active': ['b800', 'b200', 'b950'],
  'action-primary-fg': ['on', 'on', 'on'],
  'focus-ring': ['b600', 'b400', 'b900'],
  'selection-bg': ['b100', 'b900', 'b800'],
  'selection-fg': ['b900', 'b100', 'w'],
  'text-link': ['b700', 'b300', 'b800'],
  'text-link-hover': ['b800', 'b200', 'b900'],
};

/** Re-mapped only when `neutral` is given. */
const NEUTRAL_ROWS: Record<string, Row> = {
  'surface-default': ['w', 'n950', 'w'],
  'surface-raised': ['w', 'n900', 'w'],
  'surface-sunken': ['n50', 'n950', 'n50'],
  'surface-overlay': ['w', 'n900', 'w'],
  'surface-inverse': ['n900', 'n100', 'k'],
  'text-default': ['n950', 'n50', 'k'],
  'text-muted': ['n600', 'n400', 'n800'],
  'text-disabled': ['n400', 'n600', 'n600'],
  'text-inverse': ['w', 'n950', 'w'],
  'border-default': ['n500', 'n500', 'n800'],
  'border-subtle': ['n200', 'n800', 'n600'],
  'border-strong': ['n700', 'n300', 'k'],
  'action-secondary-bg': ['w', 'n900', 'w'],
  'action-secondary-bg-hover': ['n100', 'n800', 'n100'],
  'action-secondary-bg-active': ['n150', 'n700', 'n150'],
  'action-secondary-fg': ['n950', 'n50', 'k'],
  'action-secondary-border': ['n500', 'n500', 'n950'],
  'action-ghost-bg-hover': ['n100', 'n900', 'n100'],
  'action-ghost-bg-active': ['n150', 'n800', 'n150'],
  'action-ghost-fg': ['n950', 'n50', 'k'],
  'action-danger-fg': ['w', 'n950', 'w'],
  'control-bg': ['w', 'n950', 'w'],
  'control-bg-disabled': ['n100', 'n900', 'n100'],
};

/** The library's default neutral seed, used for the near-black on-colour without `neutral`. */
const DEFAULT_NEUTRAL = { c: 0.015, h: 260 };
/** Minimum on-colour contrast per theme (text pairs; high contrast targets WCAG AAA). */
const MIN_ON_CONTRAST: Record<ThemeName, number> = { light: 4.5, dark: 4.5, 'high-contrast': 7 };

const WHITE: Oklch = { l: 1, c: 0, h: 0, alpha: 1 };
const BLACK: Oklch = { l: 0, c: 0, h: 0, alpha: 1 };

const ID = /^[a-z][a-z0-9-]*$/;
const LENGTH = /^(0|(\d+(\.\d+)?|\.\d+)(px|rem|em|%))$/;
const FONT = /^[\w\s,'"-]+$/;

function check(value: string | undefined, pattern: RegExp, label: string): void {
  if (value !== undefined && !pattern.test(value)) {
    throw new TypeError(`createBrandTheme: invalid ${label} "${value}".`);
  }
}

/** Builds a brand theme. Throws if an input is invalid or an on-colour misses its contrast. */
export function createBrandTheme(input: BrandInput): BrandTheme {
  const { id } = input;
  check(id, ID, 'id');
  check(input.radius, LENGTH, 'radius');
  check(input.surfaceRadius, LENGTH, 'surfaceRadius');
  check(input.fontFamily, FONT, 'fontFamily');
  check(input.monoFontFamily, FONT, 'monoFontFamily');

  const brand = tonalScale(parseColor(input.primary));
  const neutral = tonalScale(input.neutral ? parseColor(input.neutral) : DEFAULT_NEUTRAL);
  const rows = { ...BRAND_ROWS, ...(input.neutral ? NEUTRAL_ROWS : {}) };

  const values = {} as BrandTheme['values'];
  THEMES.forEach((theme, i) => {
    const resolve = (name: string): Oklch => {
      const ref = rows[name]![i]!;
      if (ref === 'on') {
        const states = ['bg', 'bg-hover', 'bg-active'].map((s) => resolve(`action-primary-${s}`));
        return pickOnColour(theme, states, neutral[950]);
      }
      if (ref === 'w' || ref === 'k') return ref === 'w' ? WHITE : BLACK;
      return (ref[0] === 'b' ? brand : neutral)[+ref.slice(1) as Step];
    };
    const out: Record<string, string> = {};
    for (const name of Object.keys(rows)) out[`--ui-color-${name}`] = formatOklch(resolve(name));
    values[theme] = out;
  });

  const scope = `[data-ui-brand='${id}']`;
  const decls = (theme: ThemeName) =>
    Object.entries(values[theme])
      .map(([k, v]) => `${k}: ${v};`)
      .join(' ');
  const statics = [
    input.radius && `--ui-radius-control: ${input.radius};`,
    input.surfaceRadius && `--ui-radius-surface: ${input.surfaceRadius};`,
    input.fontFamily && `--ui-font-family-sans: ${input.fontFamily};`,
    input.monoFontFamily && `--ui-font-family-mono: ${input.monoFontFamily};`,
  ].filter(Boolean);

  // A theme set on the brand element itself, or on a descendant, always wins. An ancestor
  // theme applies through the low-specificity :where() selector.
  const themed = (t: ThemeName) =>
    `${scope}[data-ui-theme='${t}'], ${scope} [data-ui-theme='${t}'], :where([data-ui-theme='${t}']) ${scope}`;
  const css = [
    '@layer ui.tokens, ui.brand;',
    '@layer ui.brand {',
    ...(statics.length ? [`${scope} { ${statics.join(' ')} }`] : []),
    `${scope}, ${themed('light')} { ${decls('light')} }`,
    `@media (prefers-color-scheme: dark) { ${scope}:not([data-ui-theme], [data-ui-theme] *) { ${decls('dark')} } }`,
    `${themed('dark')} { ${decls('dark')} }`,
    `${themed('high-contrast')} { ${decls('high-contrast')} }`,
    '}',
  ].join('\n');

  return { id, css, values };
}

/** White or near-black, whichever has the higher worst-case contrast on every background. */
function pickOnColour(theme: ThemeName, backgrounds: Oklch[], nearBlack: Oklch): Oklch {
  const worst = (fg: Oklch) => Math.min(...backgrounds.map((bg) => contrastRatio(fg, bg)));
  const [best, ratio] = [WHITE, nearBlack]
    .map((fg) => [fg, worst(fg)] as const)
    .reduce((a, b) => (b[1] > a[1] ? b : a));
  const min = MIN_ON_CONTRAST[theme];
  if (ratio < min) {
    throw new RangeError(
      `createBrandTheme: no on-colour reaches ${min}:1 on the ${theme} primary action (best ${ratio.toFixed(2)}:1).`,
    );
  }
  return best;
}

/**
 * Installs theme CSS as a constructed stylesheet on `target` (default: `document`), so it
 * also works under a strict CSP. Returns a function that removes it again.
 */
export function adoptTheme(
  theme: string | Pick<BrandTheme, 'css'>,
  target: Document | ShadowRoot = document,
): () => void {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(typeof theme === 'string' ? theme : theme.css);
  target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet];
  return () => {
    target.adoptedStyleSheets = target.adoptedStyleSheets.filter((s) => s !== sheet);
  };
}
