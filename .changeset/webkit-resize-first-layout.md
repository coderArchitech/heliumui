---
'@heliumui/core': patch
---

`ResizeController` no longer makes WebKit log "ResizeObserver loop completed with undelivered notifications" while a page loads. This happened when a component such as `ui-data-grid` was observed before the document's first layout, for example in an Angular production build that loads its stylesheet asynchronously. WebKit reported the targets at 0 × 0 and then dropped their real sizes until the next frame. The controller now lays the document out once, a microtask after a batch of new targets, so the first entries carry the real size.
