---
'@heliumui/ui': minor
---

Translation packs for the built-in strings: `@heliumui/ui/translations/<code>.js` for Arabic (`ar`), German (`de`), Spanish (`es`), French (`fr`), Hebrew (`he`), Italian (`it`), Japanese (`ja`), Dutch (`nl`), Portuguese (`pt`) and Simplified Chinese (`zh`). Each is a typed `Translation` object with no side effects; register the ones you need:

```ts
import { registerTranslation } from '@heliumui/core/localize';
import de from '@heliumui/ui/translations/de.js';

registerTranslation(de);
```

The packs are machine-drafted and have not been reviewed by native speakers yet; override single strings with `registerTranslation({ ...de, close: '…' })`.
