---
'@heliumui/ui': minor
---

New `<ui-theme>` (experimental), imported from `@heliumui/ui/theme`: applies a colour theme, density and brand to everything inside it.

```html
<ui-theme data-ui-theme="dark" data-ui-density="compact">…</ui-theme>
<ui-theme data-ui-brand="acme">…</ui-theme>
```

- Properties `theme` (`light`, `dark`, `high-contrast`), `density` (`compact`, `comfortable`, `spacious`) and `brand` reflect to the `data-ui-theme`, `data-ui-density` and `data-ui-brand` attributes the token CSS selects on. In HTML and server-rendered markup, write those attributes; they work before the element is defined. A `theme`, `density` or `brand` attribute is ignored and warns in development.
- Scopes nest; the innermost wins. Unset values inherit.
- A brand id needs its CSS from `createBrandTheme()` and `adoptTheme()` in `@heliumui/tokens/brand`.
- The element has no box (`display: contents`) and paints no background: give the content a surface from the scope, such as `background: var(--ui-color-surface-default)`.
