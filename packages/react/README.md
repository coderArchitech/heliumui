# @heliumui/react

React 18 and 19 wrappers for the [`@heliumui/ui`](../components) web components, generated from its Custom Elements Manifest with [`@lit/react`](https://www.npmjs.com/package/@lit/react). The wrappers set properties instead of attributes, so controlled `value` and `checked` work, and turn every documented event into a typed `on*` prop. They hold no component logic.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. Of the 75 elements, `ui-button`, `ui-checkbox` and `ui-input` are `@status beta` and the rest `experimental`, so their APIs may change before 1.0. To use it today, build it from the [heliumui repository](https://github.com/coderArchitech/heliumui#using-the-packages-before-they-are-published).

## Install

```sh
npm install @heliumui/react @heliumui/tokens
```

Peer dependencies: `react` `^18.0.0 || ^19.0.0` (and optionally `@types/react` in the same range). Dependencies installed with it: `@heliumui/ui` and `@lit/react`.

## Use

```tsx
import '@heliumui/tokens/all.css';
import '@heliumui/ui/styles/global.css';
import { useState } from 'react';
import { Button, Checkbox, Input } from '@heliumui/react';

export function SignUp() {
  const [email, setEmail] = useState('');
  const [terms, setTerms] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        console.log(Object.fromEntries(new FormData(event.currentTarget)));
      }}
    >
      <Input
        label="Email"
        type="email"
        name="email"
        required
        clearable
        value={email}
        onInput={(e) => setEmail(e.currentTarget.value)}
      />
      <Checkbox
        label="Accept terms"
        name="terms"
        required
        checked={terms}
        onChange={(e) => setTerms(e.currentTarget.checked)}
      />
      <Button type="submit" variant="primary">
        Submit
      </Button>
    </form>
  );
}
```

- Handlers are typed `Event & { currentTarget: UiInput }`, so `e.currentTarget.value` needs no cast.
- `onChange` keeps the DOM meaning: it fires when the user commits a value (blur after editing, a toggle), not on every keystroke. Use `onInput` for every edit.
- Events fire on user interaction only, never when your state sets `value` or `checked`.
- Each wrapper module starts with `'use client'`, so Next.js App Router pages can render them (they run as client components). In server HTML the tags render empty and upgrade on the client; `@heliumui/ui/styles/global.css` reserves their space.

## Entry points

| Import | Exports |
| --- | --- |
| `@heliumui/react` | A wrapper for every element (75), named after the tag without `ui-`: `Button` (`<ui-button>`), `DatePicker` (`<ui-date-picker>`), `TabPanel` (`<ui-tab-panel>`), `DataGrid` (`<ui-data-grid>`), … |
| `@heliumui/react/<name>` | One wrapper (`@heliumui/react/input` exports `Input`, `@heliumui/react/tab-panel` exports `TabPanel`) |

Importing a wrapper defines its element. `ui-*` events become typed `on*` props in camel case (`ui-close` → `onUiClose`). Each wrapper adds 5–103 B min + brotli (most under 40 B; `DataGrid` is the largest) on top of the shared `@lit/react` runtime (454 B), from `pnpm size`.

React 19 apps can also use the raw tags (`<ui-input>`) with the types from `@heliumui/ui/jsx`; React 18 needs the wrappers for properties and events.

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme): theming, accessibility, other frameworks
- [How the adapters are generated](https://github.com/coderArchitech/heliumui/blob/main/docs/contributing/adapters.md)
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
