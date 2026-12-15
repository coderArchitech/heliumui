---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/vue': minor
'@heliumui/angular': minor
---

New `<ui-split-button>` (experimental), imported from `@heliumui/ui/split-button`: a main action button joined to a menu of related actions.

```html
<ui-split-button label="Save" menu-label="More save options" variant="primary">
  <ui-menu-item value="draft">Save as draft</ui-menu-item>
  <ui-menu-item value="template">Save as template</ui-menu-item>
</ui-split-button>
```

- The main button fires `ui-activate`; menu items fire `ui-select`, as in `ui-menu` (groups, checkable items and submenus included).
- `variant` (`secondary`, `primary`, `danger`), `size` and `disabled` as `ui-button`; a `prefix` slot for an icon; mirrored in right-to-left text.
- Name the menu button with `menu-label`.
