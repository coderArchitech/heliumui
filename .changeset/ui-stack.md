---
'@heliumui/ui': minor
---

New `<ui-stack>` (experimental), imported from `@heliumui/ui/stack`, and the same layout as CSS classes in the new `@heliumui/ui/styles/layout.css`.

```html
<ui-stack direction="row" gap="sm" align="center" justify="between">…</ui-stack>
<div class="ui-stack ui-stack-row ui-stack-gap-sm ui-stack-align-center ui-stack-justify-between">…</div>
```

- `direction` (`column` default, `row`), `gap` (`none`, `sm`, `md` default, `lg`, from the `--ui-space-gap-*` tokens), `wrap`, `align` (`start`, `center`, `end`, `stretch` default, `baseline`) and `justify` (`start` default, `center`, `end`, `between`).
- `--ui-stack-gap` sets any gap, on the element and on the classes.
- The classes are in `@layer ui.utilities`, so your own CSS wins without specificity fights.
