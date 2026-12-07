---
'@heliumui/ui': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-tabs>`, `<ui-tab>` and `<ui-tab-panel>` (experimental), defined by `@heliumui/ui/tabs`: sections of a page shown one at a time.

```html
<ui-tabs label="Settings" value="billing">
  <ui-tab value="general">General</ui-tab>
  <ui-tab value="billing">Billing</ui-tab>
  <ui-tab-panel value="general">…</ui-tab-panel>
  <ui-tab-panel value="billing">…</ui-tab-panel>
</ui-tabs>
```

- Tabs and panels pair by `value` (or by position); `value` on `ui-tabs` is the selected tab.
- `ui-change` (cancelable, `detail.value`) fires when the user selects a tab; setting `value` from code fires nothing.
- `activation="manual"` (Enter or Space selects), `orientation="vertical"`, disabled tabs, arrow keys mirrored in RTL.
- A strip that does not fit scrolls, with scroll buttons for pointer users. A `<template>` inside a panel is rendered the first time the panel is shown (lazy panels).
