---
'@heliumui/ui': minor
---

New `<ui-card>` (experimental), imported from `@heliumui/ui/card`: a surface that groups related content.

```html
<ui-card href="/plans/enterprise">
  <img slot="media" src="enterprise.jpg" alt="" />
  <h3 slot="header">Enterprise plan</h3>
  <p>SSO, audit logs and a dedicated success manager.</p>
  <ui-button slot="footer">Compare plans</ui-button>
</ui-card>
```

- Slots: `media` (edge to edge at the top), `header`, the default slot for the body, and `footer`. Empty sections are not rendered.
- `href` makes the whole card a link: the header content becomes a native link that names it, a click anywhere on the card follows it, and the focus ring surrounds the card. Footer controls stay separately clickable.
- Style it with `--ui-card-bg`, `--ui-card-border-color`, `--ui-card-radius`, `--ui-card-padding` and `--ui-card-shadow`, and the `header`, `body`, `footer` and `control` parts.
