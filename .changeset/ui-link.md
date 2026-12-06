---
'@heliumui/ui': minor
'@heliumui/core': minor
---

New `<ui-link>` (experimental), imported from `@heliumui/ui/link`: a native link for running text (`variant="inline"`, the default, underlined) or on its own (`variant="standalone"`).

```html
<p>Read <ui-link href="/billing">how billing works</ui-link>.</p>
<ui-link href="https://partner.example" external>Partner site</ui-link>
```

- `external` shows an external-link icon and opens the link in a new tab unless `target` is set.
- Every link that opens a new tab gets `rel="noopener noreferrer"` (unless `rel` is set) and visually hidden text, "(opens in a new tab)", for screen readers.
- `@heliumui/core`: new `externalLink` glyph in `@heliumui/core/icons`, and a new translation key `opensInNewTab`. If you register your own translations, add it; TypeScript reports it as missing.
