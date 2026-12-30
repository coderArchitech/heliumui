---
'@heliumui/ui': patch
---

`custom-elements.json`, `web-types.json` and the VS Code data now write well-known symbol keys in expanded types as `[Symbol.iterator]`, `[Symbol.dispose]` and so on, instead of TypeScript's internal `__@iterator@358` names, whose numbers changed from build to build.
