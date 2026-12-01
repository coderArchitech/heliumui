---
'@heliumui/ui': minor
---

`@heliumui/ui` now ships its generated API metadata and a CDN build:

- `custom-elements.json` (Custom Elements Manifest), linked from `package.json#customElements` and exported as `@heliumui/ui/custom-elements.json`. Each element also records its `status`, `since`, `size` tier, `model` (two-way binding pair) and keyboard map.
- Editor support: `vscode.html-data.json` and `vscode.css-data.json` (add them to VS Code's `html.customData` and `css.customData`), and JetBrains `web-types.json` (picked up automatically through `package.json#web-types`).
- Types for templates: `@heliumui/ui/jsx` (React, Preact, Solid and other JSX runtimes) and `@heliumui/ui/svelte` (Svelte 5 `SvelteHTMLElements`).
- `@heliumui/ui/styles/global.css`, which hides elements and reserves their size until they upgrade, so registration causes no layout shift.
- A CDN build in `cdn/`: one minified module per component plus `cdn/autoloader.js`, which loads each `ui-*` element the first time it appears in the document. `cdn/sri.json` lists Subresource Integrity hashes.

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@heliumui/ui@1/dist/styles/global.css" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@heliumui/ui@1/cdn/autoloader.js"></script>
```

There are no components yet, so these files are empty for now; component entry points (`@heliumui/ui/<name>` and `@heliumui/ui/<name>/class`) appear as components are added.
