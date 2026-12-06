---
'@heliumui/ui': minor
'@heliumui/core': minor
---

New `<ui-tag>` (experimental), imported from `@heliumui/ui/tag`: a compact label for keywords, applied filters and filter chips.

```html
<ui-tag removable>Design</ui-tag>
<ui-tag selectable selected>Open</ui-tag>
```

- `removable` adds a remove button named "Remove" plus the tag text ("Remove Design"); Delete and Backspace remove too. The tag fires `ui-remove` and does not remove itself: remove it from your data and move focus (to the next tag, or the input that adds tags).
- `selectable` makes the tag a toggle button (`aria-pressed`). Each user toggle fires `ui-change` with `detail.selected`; `preventDefault()` keeps the old state.
- `size` (`sm`, `md`, `lg`) and `disabled`. Neither event fires when properties are set from code.
- `@heliumui/core`: new translation key `remove` ("Remove"). If you register your own translations, add it; TypeScript reports it as missing.
