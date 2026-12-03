# @heliumui/tokens

Design tokens for heliumui (TDD §6). DTCG JSON sources compiled by Style Dictionary 5 into theme CSS, TypeScript constants, Figma variables, a Tailwind v4 theme and docs data, plus a small runtime for brand themes.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. Token names may still change before 1.0. To use it today, build it from the [heliumui repository](https://github.com/coderArchitech/heliumui#using-the-packages-before-they-are-published).

## Install

```sh
npm install @heliumui/tokens
```

No dependencies and no peer dependencies. [`@heliumui/ui`](../components) components read these tokens and have no built-in theme, so load one of the CSS files wherever you use them. From a CDN: `https://cdn.jsdelivr.net/npm/@heliumui/tokens@VERSION/dist/all.css`.

## Use

```css
/* Every theme, automatic dark mode, every density */
@import '@heliumui/tokens/all.css';
/* or one theme only */
@import '@heliumui/tokens/light.css';
```

```html
<html data-ui-theme="dark" data-ui-density="compact">
  <!-- any element can re-scope its subtree -->
  <section data-ui-theme="high-contrast">…</section>
</html>
```

| Attribute | Values | Default |
| --- | --- | --- |
| `data-ui-theme` | `light`, `dark`, `high-contrast` | `light`; with `all.css`, `dark` when the OS prefers dark and no `data-ui-theme` is set on the root |
| `data-ui-density` | `compact`, `comfortable`, `spacious` | `comfortable` |
| `data-ui-brand` | a runtime brand id (below) | none |

Custom properties inherit through shadow roots, so the attributes re-theme every component below them. All CSS is in `@layer ui.tokens`; every file starts with `@layer ui.tokens, ui.brand;` so runtime brands override shipped tokens and unlayered consumer CSS overrides both (FR-THEME-6).

### Exports

| Export | File | For |
| --- | --- | --- |
| `@heliumui/tokens/all.css` | every theme, auto dark, densities, reduced motion | Apps that switch themes |
| `@heliumui/tokens/light.css`, `dark.css`, `high-contrast.css` | one theme on `:root` and `[data-ui-theme='<name>']`, densities, reduced motion | Apps with one fixed theme (FR-PKG-7) |
| `@heliumui/tokens` | `dist/tokens.js` + `.d.ts`: one named export per token, e.g. `controlHeightMd = { name, var, type, value, values }` | JS that needs values (data grid row heights, docs) |
| `@heliumui/tokens/brand` | `createBrandTheme()`, `adoptTheme()`, `contrastRatio()` | Runtime white-labelling |
| `@heliumui/tokens/tailwind.css` | Tailwind v4 `@theme inline` block mapping to `--ui-*` | Tailwind users (FR-THEME-8) |
| `@heliumui/tokens/figma-variables.json` | Primitives, Semantic, Theme (3 modes) and Density (3 modes) collections | Figma sync (FR-THEME-9) |
| `@heliumui/tokens/tokens.docs.json` | every token with values per mode, hex, references, tier, and every contrast result | Storybook `<TokenTable>` |

### Tailwind v4

```css
@import 'tailwindcss';
@import '@heliumui/tokens/all.css';
@import '@heliumui/tokens/tailwind.css';
```

Utilities such as `bg-surface-raised`, `text-text-muted`, `border-border-default`, `rounded-control`, `h-control-md`, `px-inline-md` and `shadow-overlay` then follow `data-ui-theme` and `data-ui-density`, because `@theme inline` makes them reference `--ui-*` directly. Primitive palettes are not mapped, so Tailwind's own `blue-*`, `red-*`, … stay untouched.

## Runtime brand themes

```ts
import { adoptTheme, createBrandTheme } from '@heliumui/tokens/brand';

const theme = createBrandTheme({
  id: 'acme', // used as data-ui-brand="acme"
  primary: '#0f766e', // #rrggbb or oklch()
  neutral: '#64748b', // optional: tints surfaces, text and borders
  radius: '0.25rem', // optional: --ui-radius-control
  surfaceRadius: '0.5rem', // optional: --ui-radius-surface
  fontFamily: "'Inter', system-ui, sans-serif", // optional: --ui-font-family-sans
  monoFontFamily: "'JetBrains Mono', monospace", // optional
});
const remove = adoptTheme(theme); // constructed stylesheet on document; pass a ShadowRoot to scope it
document.documentElement.dataset.uiBrand = 'acme';
```

How it works (TDD §6 steps 1–5):

1. The colour is converted to OKLCH.
2. `tonalScale()` builds 12 steps (50–950) with fixed lightness and the input's hue and chroma, chroma clamped to sRGB. The shipped palettes in `src/primitive/color.json` come from the same function (`node scripts/palette.ts`), so contrast is predictable for any hue.
3. Actions, focus, selection and links (and, with `neutral`, surfaces, text, borders and controls) map to fixed steps per theme. The primary on-colour is white or the near-black neutral step, whichever has the better worst-case contrast across rest, hover and active; it must reach 4.5:1 (7:1 in high contrast) or `createBrandTheme` throws.
4. The result is CSS in `@layer ui.brand` for `[data-ui-brand='<id>']`, with a block per theme. `theme.values` has the resolved values for theme builders.
5. `adoptTheme()` adds a constructed `CSSStyleSheet` to `adoptedStyleSheets` (no `<style>` tag, so it works under a strict CSP) and returns a function that removes it. Nothing touches the DOM at import time.

Inputs are validated before they reach CSS (id `[a-z][a-z0-9-]*`, lengths, font stacks without `;{}`), so a brand cannot inject rules. The tests generate brands around the whole hue wheel and check every pair in `pairs.json` against them.

**Theme resolution for brands.** A `data-ui-theme` on the brand element itself, or on a descendant, always applies. A theme on an ancestor applies through a `:where()` selector; if themes are nested more than one level above the brand element, put `data-ui-theme` on the brand element (`<ui-theme>` sets both on one element).

## Reduced motion

Every `motion.duration.*` token is reset to `0ms` under `@media (prefers-reduced-motion: reduce)` (TDD §9). Components must not wait for `transitionend` when the duration is `0ms`: a zero-length transition fires no events.

## Source layout

```text
src/
  primitive/  color.json (generated)  space.json  radius.json  font.json  motion.json  elevation.json
  semantic/   base.json  light.json  dark.json  high-contrast.json
  density/    compact.json  comfortable.json  spacious.json
  pairs.json  foreground/background pairs for the contrast check
  color.ts  scale.ts  brand.ts   runtime (shipped as @heliumui/tokens/brand)
scripts/
  build.ts  resolve.ts  formats.ts  values.ts   Style Dictionary build
  check-contrast.ts  contrast.ts                contrast check
  palette.ts                                    regenerates primitive/color.json
test/                                           node:test suites
```

Names follow `--ui-<category>-<role>-<variant>-<state>`, from the token path (`color.action.primary.bg-hover` → `--ui-color-action-primary-bg-hover`). Values use the DTCG 2025.10 formats: colour objects in OKLCH, `{ value, unit }` dimensions and durations, cubic-bézier arrays, shadow and typography composites.

## Scripts

| Script | Does |
| --- | --- |
| `build` | `scripts/build.ts` (resolve, contrast check, write `dist/`), `tsc -p tsconfig.build.json` (brand runtime JS + declarations), `publint --strict` |
| `test` | `scripts/check-contrast.ts`, then `node --test` (colour maths, contrast check, palette, brand, built files). Depends on `build` in `turbo.json` |
| `typecheck` / `lint` | `tsc -p tsconfig.json` / `eslint .` |

### Contrast check (FR-THEME-5)

`scripts/check-contrast.ts` resolves every pair in `src/pairs.json` in every theme and computes the WCAG 2 ratio (8-bit sRGB, translucent foregrounds composited). Text pairs need 4.5:1 and UI pairs 3:1; `high-contrast` raises them to 7:1 and 4.5:1. The ratio is compared unrounded. Any failure, a missing pair token, or a colour outside sRGB exits with code 1, and the check runs both in `test` and at the start of `build`, so CI fails either way. `text.disabled` and `border.subtle` are deliberately not paired: WCAG exempts disabled controls and decorative dividers.

## Decisions and deviations from TDD §6

| TDD §6 | Here | Why |
| --- | --- | --- |
| `tools/check-contrast.ts` | `packages/tokens/scripts/check-contrast.ts` (maths in `src/color.ts`) | `check-deps` forbids `packages/*` depending on `tools/*`, and the brand runtime needs the same WCAG maths to assert on-colours. One implementation serves both. |
| `tokens.ts` output | `dist/tokens.js` + `dist/tokens.d.ts` | Consumers cannot import `.ts`; this is the compiled equivalent with literal types. |
| Density files `compact`, `comfortable`, `spacious` | Same, `comfortable` is the `:root` default | Matches FR-THEME-2. |
| Semantic folder holds only themes | Adds `semantic/base.json` | Theme-independent semantics (radius, typography, focus offset, opacity, `--ui-tokens-loaded`) need a home. |
| `component/*.json` override hooks (optional) | Not added | Components define `--ui-<component>-*` hooks with semantic fallbacks in their own styles (TDD §9); add files when a component needs a token-level hook. |
| Custom Style Dictionary formats | Style Dictionary resolves the DTCG sources; the formats are plain functions in `scripts/formats.ts` | `all.css` combines several themes and densities, which Style Dictionary resolves in separate instances. Plain functions keep each format testable. |
| `@acme/tokens/brand` about 1.5 KB | Not yet measured with a minifier | The neutral re-map adds about 20 rows. Budget enforcement belongs to the size-limit task (P0-34). |
| Brand CSS for one selector | One block per theme, in `@layer ui.brand` | A brand must look right in dark and high contrast; the layer lets it beat `[data-ui-theme]` without specificity games. |
| Contrast thresholds | Also 7:1 / 4.5:1 for `high-contrast` | A high-contrast theme that only meets AA is not worth shipping. |
| Package build | `tsc` emits JS as well as declarations (no Vite) | The runtime is three small modules; no bundling needed. `rewriteRelativeImportExtensions` lets the same `.ts` imports run directly in Node for scripts and tests. |
| PRD token list includes z-index and breakpoints | Not added | TDD §11 removes z-index for overlays (top layer); custom properties cannot be used in media queries. |

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme): quick starts and theming overview
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
