---
'@heliumui/core': patch
---

Overlay shift into view: re-check on the next frame while the shift is still changing, so a panel stays in view in engines that settle the anchored position (or switch to a fallback position) a frame late.
