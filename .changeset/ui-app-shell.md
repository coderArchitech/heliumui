---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-app-shell>` (experimental), imported from `@heliumui/ui/app-shell`: the page frame with header, side navigation, main content and footer landmarks and a skip link.

```html
<ui-app-shell nav-label="Main" skip-label="Skip to main content">
  <strong slot="header">Acme</strong>
  <ul slot="nav">…</ul>
  <h1>Orders</h1>
  <span slot="footer">© Acme</span>
</ui-app-shell>
```

- Below 48rem of its own width, the navigation collapses behind a button in the header (`nav-open`, `ui-open`/`ui-close`, Escape to close).
- `--ui-app-shell-nav-width` and `--ui-app-shell-min-height`; mirrored in right-to-left text.
