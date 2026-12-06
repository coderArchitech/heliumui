---
'@heliumui/ui': minor
---

New `<ui-visually-hidden>` (experimental), imported from `@heliumui/ui/visually-hidden`: content that only screen readers read.

```html
<button><svg aria-hidden="true">…</svg><ui-visually-hidden>Close dialog</ui-visually-hidden></button>
<ui-visually-hidden><a href="#main">Skip to main content</a></ui-visually-hidden>
```

- The content takes no space and stays in the accessibility tree.
- Focusable content inside, such as a skip link, becomes visible while it has focus.
