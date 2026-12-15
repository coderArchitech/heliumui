---
'@heliumui/core': patch
'@heliumui/ui': minor
---

Server rendering with `@lit-labs/ssr` now works for every component, and each docs page shows its support level (full, shell or client only, from the new `@ssr` JSDoc tag in the manifest).

- Fixed: rendering `ui-tabs`, `ui-stepper`, `ui-menu`, `ui-split-button`, `ui-checkbox-group`, `ui-field`, `ui-tree-item`, `ui-avatar-group` and every localised component (pagination, date pickers, calendar, combobox, multi-select, number input, file upload) threw on the server.
- Fixed: hydrating server-rendered `ui-button`, `ui-input`, `ui-number-input`, `ui-menu-item` and `ui-tree-item` failed with a Lit hydration mismatch. `HasSlotController` keeps every slot wrapper for the render that hydrates and removes empty ones right after.
- On the server, built-in strings use the element's own `lang` attribute (else English); the client switches to the nearest `lang` when it hydrates.
