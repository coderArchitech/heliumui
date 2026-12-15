# @heliumui/core

The shared runtime behind [`@heliumui/ui`](../components): the `UiElement` base class, the `FormAssociated` mixin, overlay, presence, localisation, slot, resize, roving-tabindex, typeahead, virtualizer and live-region controllers, internal glyphs and safe custom element registration. Its only dependency is `lit`.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. Its API follows the components' needs and may change before 1.0.

Most apps never import it directly: `@heliumui/ui` depends on it. Import it to register components under your own tag prefix, to add translations, or to build your own components on the same runtime.

## Install

```sh
npm install @heliumui/core
```

Installed automatically with `@heliumui/ui`. Dependency: `lit` 3.

## Use

### Translations

Built-in strings of components ("Close", "Rows per page", …) come from a translation registry. `ui-link` uses `opensInNewTab` ("(opens in a new tab)") and `ui-tag` uses `remove` ("Remove"); later components add their own keys. The nearest `lang` attribute, then `<html lang>`, picks the language; lookup goes `de-CH` → `de` → `en`.

`@heliumui/ui` ships translation packs for `ar`, `de`, `es`, `fr`, `he`, `it`, `ja`, `nl`, `pt` and `zh` (machine-drafted, awaiting native-speaker review). Register the ones you need; each is a plain object, so unused packs are never bundled.

```ts
import { registerTranslation } from '@heliumui/core/localize';
import de from '@heliumui/ui/translations/de.js';

registerTranslation(de);
// Your own wording for some keys, or a language without a pack: TypeScript checks every key.
registerTranslation({ ...de, $code: 'de-CH', close: 'Schliessen' });
```

### Custom tag prefixes

```ts
import { defineWithPrefix } from '@heliumui/core/define';
import { UiButton } from '@heliumui/ui/button/class';
import { UiInput } from '@heliumui/ui/input/class';

defineWithPrefix('acme', { button: UiButton, input: UiInput }); // <acme-button>, <acme-input>
```

`define(tag, ctor)` and `defineWithPrefix()` do nothing where there is no `customElements` registry (SSR), and, in development builds, warn once if a different class already owns a tag. Every loaded copy of the library adds its version to `globalThis[Symbol.for('heliumui.ui.versions')]` (`VERSION_REGISTRY`). For scoped custom element registries, define the class-only entry yourself: `registry.define('ui-button', class extends UiButton {})`.

### Screen-reader announcements

```ts
import { announce } from '@heliumui/core/announce';

await announce('3 rows deleted'); // polite by default
```

## Entry points

| Import | Exports |
| --- | --- |
| `@heliumui/core` | `UiElement`, `KeyboardMap` types, and everything below except `define`, `icons`, `position-fallback` and `env` |
| `@heliumui/core/define` | `define`, `defineWithPrefix`, `VERSION_REGISTRY` |
| `@heliumui/core/form-associated` | `FormAssociated` mixin, `focusFirstInvalid`, `FormAssociatedElement` |
| `@heliumui/core/has-slot` | `HasSlotController`, `DEFAULT_SLOT` |
| `@heliumui/core/styles` | `focusRing()` |
| `@heliumui/core/icons` | Internal glyphs (`check`, `minus`, `close`, `chevronDown`, `externalLink`, …) and `glyphStyles` |
| `@heliumui/core/overlay` | `OverlayController` (Popover API and `<dialog>`, top layer, CSS anchor positioning), `supportsAnchorPositioning` |
| `@heliumui/core/position-fallback` | `autoPosition`, `computePosition`: loaded lazily by `OverlayController` only in browsers without anchor positioning |
| `@heliumui/core/presence` | `PresenceController`, `animationsFinished` |
| `@heliumui/core/localize` | `LocalizeController`, `registerTranslation`, `getTranslation`, `en`, `pseudoLocalize`, `createPseudoTranslation` |
| `@heliumui/core/announce` | `announce()` |
| `@heliumui/core/resize` | `ResizeController` (one shared `ResizeObserver`) |
| `@heliumui/core/roving-tabindex` | `RovingTabindexController`, `rovingTabindexKeyboard` (one tabbable item; arrows, Home, End; RTL aware) |
| `@heliumui/core/typeahead` | `TypeaheadController` (jump to an item by typing its first letters) |
| `@heliumui/core/virtualizer` | `VirtualizerController`, `computeRange` (windowing for long lists with a fixed item size) |
| `@heliumui/core/env` | `DEV`: `true` under the `development` export condition, `false` otherwise |

The package has no side effects, and no module touches `window` or `document` at import time. Development warnings (a control without a label, a tag claimed twice) only run under the `development` condition, which dev servers and test runners set and production builds do not.

## Size

Lit plus the base modules the components share (element, forms, define, slots, glyphs, styles) is 6.98 kB min + brotli (budget 7 kB). Each other controller is its own budgeted entry: overlay 1.68 kB, localize 796 B (the bindings components import), position fallback 683 B, roving tabindex 896 B, typeahead 606 B, presence 534 B, resize 447 B, announce 420 B.

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme)
- [Core runtime guide](https://github.com/coderArchitech/heliumui/blob/main/docs/contributing/core.md): what each module does and how components use it
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
