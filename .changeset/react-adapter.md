---
'@heliumui/react': minor
---

New package `@heliumui/react`: React 18 and 19 wrappers for every `@heliumui/ui` element, generated from the Custom Elements Manifest with `@lit/react`. Wrappers set properties (not attributes), expose every event as an `on*` prop typed with the element as `currentTarget`, and are marked `'use client'` for the Next.js App Router.

```tsx
import { Input } from '@heliumui/react/input';

const [email, setEmail] = useState('');
<Input label="Email" type="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} />;
```

`onChange` keeps its DOM meaning and fires when the user commits a value; use `onInput` for every keystroke.
