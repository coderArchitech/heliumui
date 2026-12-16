# minify-css

Private build tool. `minifyCssPlugin()` collapses whitespace and removes comments in the literal text of Lit `` css`…` `` templates after TypeScript is stripped, so component and core styles do not ship indentation against the size budgets (TDD §25). `${…}` expressions are copied unchanged.

- `@heliumui/ui` runs it on `*.styles.ts` in its library and CDN builds (the default filter).
- `@heliumui/core` runs it on its source modules (`UiElement.baseStyles`, `glyphStyles`), which ship in the base runtime (R-10).

Tests and Storybook run the source unchanged. Details: [docs/contributing/codegen.md](../../docs/contributing/codegen.md#css-minification-in-the-builds). Tests: `test/minify-css.test.ts` (Vitest `node` project).

It is a tool package, not part of `codegen`, because `codegen` depends on `@heliumui/core` (dev) and core's build needs the plugin; packages may use it from build configs only (`DEV_TOOLS` in `tools/check-deps`).
