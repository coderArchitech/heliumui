---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-drawer>` (experimental), imported from `@heliumui/ui/drawer`: a panel that slides in from the start, end or bottom edge of the viewport, with a title, content and footer actions.

```html
<ui-drawer label="Filters" placement="end">
  <ui-input label="Search"></ui-input>
  <ui-button slot="footer" variant="primary">Apply</ui-button>
</ui-drawer>
```

- Modal by default (the page is inert and does not scroll); `non-modal` keeps the page usable.
- Open with `open` or `show()`; Escape, the close button and, with `light-dismiss`, the backdrop fire a cancelable `ui-close`.
- `placement` `start`/`end` mirrors in right-to-left text; `--ui-drawer-size`, `--ui-drawer-padding`, `--ui-drawer-bg`.
