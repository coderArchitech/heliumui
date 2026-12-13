---
'@heliumui/ui': minor
---

New `<ui-empty-state>` (experimental), imported from `@heliumui/ui/empty-state`: what a page, table or panel shows when it has nothing to show yet.

```html
<ui-empty-state label="No invoices yet">
  <svg slot="icon" aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24">…</svg>
  Invoices you create or import appear here.
  <ui-button slot="actions" variant="primary">Create invoice</ui-button>
</ui-empty-state>
```

- `label` attribute for a plain title, or a heading in the `label` slot; the message in the default slot; `icon` and `actions` slots. Empty sections are not rendered.
- `size`: `sm` (tables and panels), `md` (default), `lg` (whole pages).
- Parts `icon`, `label`, `body`, `footer`; `--ui-empty-state-icon-size`, `--ui-empty-state-icon-color`, `--ui-empty-state-max-width`.
