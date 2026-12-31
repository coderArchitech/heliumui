---
'@heliumui/core': patch
---

Anchored panels (popover, tooltip, menu, select, combobox, date picker) no longer sometimes stay partly off-screen in Safari on narrow screens. After a panel opens, scrolls or resizes, its position is checked again on the next frames until it holds, even when the first check found it inside the viewport.
