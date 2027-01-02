# @heliumui/tokens

## 0.1.0

### Minor Changes

- [#1](https://github.com/coderArchitech/heliumui/pull/1) [`0c06f69`](https://github.com/coderArchitech/heliumui/commit/0c06f69eb17f9cc2b230619787dab69e04b2b088) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Add `@heliumui/tokens`, the design tokens for heliumui.
  
  - Theme CSS in `@layer ui.tokens`: `all.css` (light, dark, high contrast, automatic dark mode) or one theme with `light.css`, `dark.css`, `high-contrast.css`. Switch themes with `data-ui-theme` and density (`compact`, `comfortable`, `spacious`) with `data-ui-density` on any element.
  - Motion durations drop to `0ms` under `prefers-reduced-motion: reduce`.
  - Every text pair meets 4.5:1 and every UI pair 3:1 in light and dark (7:1 and 4.5:1 in high contrast); the build fails if one does not.
  - `@heliumui/tokens` exports one constant per token (name, `var()` and values per theme or density).
  - `@heliumui/tokens/brand`: `createBrandTheme()` derives a full brand (actions, focus, selection, links, optionally neutrals, radius and fonts) from a single colour, and `adoptTheme()` applies it without a `<style>` tag.
  - `tailwind.css` (Tailwind v4 `@theme`), `figma-variables.json` and `tokens.docs.json` for design and docs tooling.

### Patch Changes

- [#33](https://github.com/coderArchitech/heliumui/pull/33) [`7a6674b`](https://github.com/coderArchitech/heliumui/commit/7a6674ba331944ff12d44e436b05fd213fd19fc8) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `createBrandTheme()` and `parseColor()` now reject very long malformed lengths and `oklch()` strings immediately. Before, a crafted value could keep them busy for about a second each. Valid input is parsed the same as before.
