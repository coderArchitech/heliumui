---
'@heliumui/ui': minor
---

New `<ui-spinner>` (experimental), imported from `@heliumui/ui/spinner`: a spinning indicator for a wait of unknown length.

```html
<ui-spinner></ui-spinner>
<ui-spinner size="lg" label="Loading invoices"></ui-spinner>
```

- `size`: `sm`, `md` (default) or `lg`, from the `--ui-icon-size-*` tokens; `--ui-spinner-size` sets any size.
- Screen readers hear a busy progress bar named "Loading" (translated through `registerTranslation`), or your `label`.
- It follows the text colour; `--ui-spinner-color` sets its own. It keeps turning, more slowly, under reduced motion.
