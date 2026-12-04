---
'@heliumui/ui': minor
---

New `<ui-icon>` (experimental): draws an SVG icon at the current font size and text colour.

```ts
import { registerIcons } from '@heliumui/ui/icon';
import { save, mail } from '@heliumui/icons';

registerIcons({ save, mail });
```

```html
<ui-icon name="save"></ui-icon>
<!-- decorative, hidden from assistive technology -->
<ui-icon name="mail" label="Email"></ui-icon>
<!-- an image named "Email" -->
```

- Icons come from `registerIcons()`, then from a loader set with `setIconResolver(name => Promise<string>)`; `src` loads one SVG file by URL. Missing icons render nothing and warn in development.
- Every SVG is sanitised (shapes and presentation attributes only: no scripts, event handlers, styles or external references) and parsed once through the `heliumui-icons` Trusted Types policy. Under `require-trusted-types-for 'script'`, allow it: `trusted-types lit-html heliumui-icons`.
- `--ui-icon-size` sets the size (default `1em`); directional icons mirror in right-to-left layouts.
- CDN: `cdn/components/icon.js` loads icons by name from `cdn/icons/<name>.svg` (the `@heliumui/icons` set), so `<ui-icon name="save">` works with the autoloader and no registration.
