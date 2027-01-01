---
'@heliumui/core': patch
---

An anchored panel (popover, tooltip, menu, select, combobox, date picker) now moves back into view when its trigger moves after it opened, for example when the page around it finishes laying out. Before, it could stay partly off-screen until the page scrolled or resized.
