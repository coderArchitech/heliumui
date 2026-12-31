---
'@heliumui/ui': patch
---

Toasts no longer cover the footer of an open modal `ui-drawer`: they stack above its footer (above the whole drawer when it is at the bottom). The space comes from the new `--ui-toast-region-offset` custom property on `ui-toast-region`, which the drawer sets while it is open.
