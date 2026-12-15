---
'@heliumui/core': patch
---

Opening a modal (`ui-dialog`, modal `ui-drawer`) no longer reserves a scrollbar gutter on pages that had no scrollbar. Before, such pages shifted by the scrollbar width when a modal opened, and an end-placed drawer stopped short of the window edge.
