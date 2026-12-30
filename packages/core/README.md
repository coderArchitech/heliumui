# @heliumui/core

The shared runtime behind [`@heliumui/ui`](../components): the `UiElement` base class, the `FormAssociated` mixin, overlay, presence, localisation, slot, resize, roving-tabindex, typeahead, virtualizer and live-region controllers, the modal stack, date helpers, internal glyphs and safe custom element registration. Its only dependency is `lit`.

> **Pre-release.** This package is at `0.0.0` and not published to npm yet. Its API follows the components' needs and may change before 1.0.

Most apps never import it directly: `@heliumui/ui` depends on it. Import it to register components under your own tag prefix, to add translations, or to build your own components on the same runtime.

## Install

```sh
npm install @heliumui/core
```

Installed automatically with `@heliumui/ui`. Dependency: `lit` 3.

## Use

### Translations

Built-in strings of components ("Close", "Rows per page", …) come from a translation registry. 21 elements use it, from `ui-link` (`opensInNewTab`, "(opens in a new tab)") and `ui-dialog` (`close`) to `ui-data-grid` (sorting, filtering and column-menu labels and announcements); the `Translation` type lists every key. The nearest `lang` attribute, then `<html lang>`, picks the language; lookup goes `de-CH` → `de` → `en`.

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
| `@heliumui/core` | `UiElement`, `KeyboardMap` types, and everything below except `define`, `icons`, `position-fallback`, `virtualizer` and `env`. Components import the subpaths, not the root (ADR-013) |
| `@heliumui/core/define` | `define`, `defineWithPrefix`, `VERSION_REGISTRY` |
| `@heliumui/core/form-associated` | `FormAssociated` mixin, `focusFirstInvalid`, `FormAssociatedElement` |
| `@heliumui/core/has-slot` | `HasSlotController`, `DEFAULT_SLOT` |
| `@heliumui/core/styles` | `focusRing()` |
| `@heliumui/core/icons` | Internal glyphs (`check`, `minus`, `close`, `chevronDown`, `externalLink`, …) and `glyphStyles` |
| `@heliumui/core/overlay` | `OverlayController` (Popover API and `<dialog>`, top layer, CSS anchor positioning; shifts anchored panels that the viewport would cut back into view, 8 px from its edge), `supportsAnchorPositioning` |
| `@heliumui/core/position-fallback` | `autoPosition`, `computePosition`: loaded lazily by `OverlayController` only in browsers without anchor positioning |
| `@heliumui/core/presence` | `PresenceController`, `animationsFinished` |
| `@heliumui/core/localize` | `LocalizeController`, `registerTranslation`, `getTranslation`, `en`, `cached`, `pseudoLocalize`, `createPseudoTranslation` |
| `@heliumui/core/date` | `PlainDate` helpers (no `Date` time zones): `plainDate`, `parseISODate`, `toISODate`, `addDays`, `addMonths`, `compareDates`, `clampDate`, `today`, locale week info (`firstDayOfWeek`), locale parsing and formatting (`parseDate`, `parseDateRange`, `formatDate`, `dateFieldOrder`) |
| `@heliumui/core/announce` | `announce()` |
| `@heliumui/core/modal` | The open-modal stack with a counted page scroll lock: `modalOpened`, `modalClosed`, `onModalChange`, `topModal`, `placeInModal` (moves live regions and toasts into the topmost modal so they are not inert) |
| `@heliumui/core/resize` | `ResizeController` (one shared `ResizeObserver`) |
| `@heliumui/core/roving-tabindex` | `RovingTabindexController`, `rovingTabindexKeyboard` (one tabbable item; arrows, Home, End; RTL aware) |
| `@heliumui/core/typeahead` | `TypeaheadController` (jump to an item by typing its first letters) |
| `@heliumui/core/virtualizer` | `VirtualizerController`, `computeRange` (windowing for long lists with a fixed item size) |
| `@heliumui/core/env` | `DEV`: `true` under the `development` export condition, `false` otherwise |

The package has no side effects, and no module touches `window` or `document` at import time. Development warnings (a control without a label, a tag claimed twice) only run under the `development` condition, which dev servers and test runners set and production builds do not.

## Size

From `pnpm size`, min + brotli: Lit plus the base modules the components share (element, forms, define, slots, glyphs, styles) is 6.97 kB (budget 7 kB). Each other module is its own budgeted entry (1.5 kB, overlay 2 kB): overlay 1.79 kB, localize 1.5 kB, date 963 B, virtualizer 932 B, roving tabindex 687 B, position fallback 683 B, presence 534 B, typeahead 514 B, announce 372 B, modal 343 B, resize 329 B. Lit and every core module the components use together: 12.61 kB (budget 13 kB).

## Links

- [heliumui README](https://github.com/coderArchitech/heliumui#readme)
- [Core runtime guide](https://github.com/coderArchitech/heliumui/blob/main/docs/contributing/core.md): what each module does and how components use it
- [Contributing](https://github.com/coderArchitech/heliumui/blob/main/CONTRIBUTING.md) · [Security policy](https://github.com/coderArchitech/heliumui/blob/main/SECURITY.md)

## License

MIT
