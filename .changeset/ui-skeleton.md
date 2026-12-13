---
'@heliumui/ui': minor
---

New `<ui-skeleton>` (experimental), imported from `@heliumui/ui/skeleton`: placeholders in the shape of loading content.

```html
<ui-skeleton lines="3"></ui-skeleton>
<ui-skeleton variant="block" style="block-size: 8rem"></ui-skeleton>
<ui-skeleton variant="circle"></ui-skeleton>
```

- `variant`: `text` (default; `lines` lines that follow the surrounding font), `block` (size it with CSS) or `circle` (`--ui-skeleton-size`).
- Pulses its opacity, and stays still under `prefers-reduced-motion`. Hidden from screen readers: mark the loading region with `aria-busy="true"`.
- Style it with `--ui-skeleton-color` and `--ui-skeleton-radius`.
