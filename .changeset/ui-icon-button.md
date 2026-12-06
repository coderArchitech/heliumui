---
'@heliumui/ui': minor
---

New `<ui-icon-button>` (experimental), imported from `@heliumui/ui/icon-button`: a square button that shows only an icon, for compact actions such as close, edit or "more actions".

```ts
import '@heliumui/ui/icon-button';
import { registerIcons } from '@heliumui/ui/icon';
import { close } from '@heliumui/icons';

registerIcons({ close });
```

```html
<ui-icon-button icon="close" label="Close dialog"></ui-icon-button>
```

- `label` is required: it is the accessible name, rendered as visually hidden text. Use the `label` slot for rich content. Development builds warn when both are missing.
- `icon` names an icon from the same registry and resolver as `<ui-icon>` (sanitised the same way); without it, put a `<ui-icon>` or inline SVG in the default slot.
- `variant` (`ghost` default, `secondary`, `primary`, `danger`), `size` (`sm`, `md`, `lg`; always square and at least 24 × 24 px) and `disabled`.
- CDN: `cdn/components/icon-button.js` loads icons by name from `cdn/icons/<name>.svg`, like `<ui-icon>`.
