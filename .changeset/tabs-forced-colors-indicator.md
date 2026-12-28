---
'@heliumui/ui': patch
---

`ui-tab`: in forced colours (Windows High Contrast) the selected tab shows its indicator again, as a `Highlight` bar on the block-end edge (inline-end in a vertical strip). The indicator was a box shadow, which forced colours remove, so the selected tab could not be told apart.
