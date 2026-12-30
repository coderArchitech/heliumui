---
'@heliumui/core': patch
'@heliumui/ui': patch
---

Overlays no longer get cut off at the edge of a narrow viewport (WCAG 1.4.10 Reflow). `OverlayController` now shifts an anchored panel sideways so it stays 8px inside the viewport when it fits on neither side of its trigger. Before, CSS anchor positioning could only flip it. The panel stays next to its trigger. This covers `ui-tooltip`, `ui-popover`, `ui-menu` and its submenus, `ui-split-button`, `ui-select`, `ui-combobox`, `ui-multi-select`, `ui-date-picker` and `ui-date-range-picker`. The shift is an inline `transform` on the panel, so a `transform` you set on `::part(panel)` is overridden while the panel is shifted. `ui-select`, `ui-combobox`, `ui-multi-select` and `ui-menu` panels (submenus too) are also capped to the viewport width less 8px on each side.
