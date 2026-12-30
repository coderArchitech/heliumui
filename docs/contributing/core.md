# Core runtime modules (`@heliumui/core`)

What each shared module does, how components use it, and where it differs from TDD §7, §9–§12, §17 and §25. Package layout, exports and the `env` split are in [packages.md](packages.md).

## Entry points

Every module is its own subpath, and the root entry re-exports all of them except two:

| Subpath | Exports | Root entry |
| --- | --- | --- |
| `@heliumui/core` | `UiElement`, `KeyboardMap` types, and everything below except icons and the fallback | — |
| `./define` | `define`, `defineWithPrefix`, `VERSION_REGISTRY` | Not re-exported (unchanged from P0-27) |
| `./form-associated` | `FormAssociated`, `focusFirstInvalid`, `FormAssociatedElement` | Yes |
| `./has-slot` | `HasSlotController`, `DEFAULT_SLOT` | Yes |
| `./styles` | `focusRing` | Yes |
| `./icons` | `check`, `minus`, `close`, `chevronDown`, `chevronUp`, `chevronStart`, `chevronEnd`, `calendar`, `spinner`, `glyphStyles` | No: short generic names |
| `./overlay` | `OverlayController`, `supportsAnchorPositioning` | Yes |
| `./position-fallback` | `autoPosition`, `computePosition` | No: loaded lazily by `OverlayController` |
| `./presence` | `PresenceController`, `animationsFinished` | Yes |
| `./localize` | `LocalizeController`, `registerTranslation`, `getTranslation`, `en`, `pseudoLocalize`, `createPseudoTranslation`, `cached` | Yes |
| `./date` | `PlainDate`, `parseISODate`, `toISODate`, `plainDate`, `daysInMonth`, `addDays`, `addMonths`, `compareDates`, `clampDate`, `dayOfWeek`, `startOfWeek`, `today`, `firstDayOfWeek`, `dateFieldOrder`, `formatDate`, `parseDate`, `parseDateRange` | Yes |
| `./announce` | `announce` | Yes |
| `./modal` | `modalOpened`, `modalClosed`, `onModalChange`, `placeInModal`, `topModal` | Yes |
| `./resize` | `ResizeController` | Yes |
| `./roving-tabindex` | `RovingTabindexController`, `rovingTabindexKeyboard` | Yes |
| `./typeahead` | `TypeaheadController` | Yes |
| `./virtualizer` | `VirtualizerController`, `computeRange`, `MAX_SIZE` | Yes |
| `./env` | `DEV` | No |

Components import from the subpaths (`@heliumui/core/overlay`), as TDD §8 does. `sideEffects: false` lets bundlers drop unused root re-exports either way.

Every entry imports in plain Node: `src/ssr.node.test.ts` reads the `exports` map and imports each subpath with no `window` or `document`.

## `FormAssociated` (TDD §10)

Usage follows the TDD's `ui-input`: set `validationTarget` to the inner native control with `@query`, call `setUserValue()` from `input` handlers, `markTouched` from `blur`, and render `validationMessage` when `showError` is true. Render the inner control's `disabled` from `isDisabled`, not `disabled`.

Decisions and differences from the TDD's mixin:

- **Fieldset disabling does not overwrite `disabled`.** The TDD's `formDisabledCallback(d) { this.disabled = d }` reflects the fieldset state into the element's own `disabled` attribute. Once that attribute is set, re-enabling the fieldset does not call the callback again (the element is still disabled by its own attribute), so the control stays disabled for good. The mixin keeps the callback's value in a private reactive state and exposes `protected get isDisabled()` (`disabled || fieldset`). `disabled` keeps the author's value.
- **Setting `value` from code marks it dirty,** as on native inputs, so a later change to the `value` attribute (`defaultValue`) does not overwrite it. The TDD only set the dirty flag in `setUserValue()`. `form.reset()` clears the flag. `value` is a hand-written accessor declared with `noAccessor`.
- **`name` reflects** (an empty name removes the attribute). Forms read the `name` attribute of form-associated elements, so a name set as a property (React, Vue) would otherwise be left out of `FormData`.
- **The form value is set on the first update,** so an empty control still submits `name=""` like a native input.
- **`markTouched` re-renders.** In the TDD it only toggled the custom state, so the inline error did not render until the next unrelated update.
- **Validity flags are copied** from the inner control's `ValidityState` into a plain object before `setValidity()`, instead of passing the `ValidityState` itself.
- **Extra members:** `willValidate` (native parity; `focusFirstInvalid` uses it), `formState()` and `updateFormValue()` (for components whose form value depends on more than `value`, such as a checkbox's `checked`), and `isDisabled`. The `invalid` listener is removed on disconnect.
- **Components without a native control** (`validationTarget` unset) are valid unless `setCustomValidity()` is used. Such components override `updateValidity()` and call `internals.setValidity()` themselves.
- **No decorators.** Properties are declared with `static properties`, because Vite 8's build otherwise emits a decorator helper module (`dist/_virtual/_@oxc-project_runtime…/decorate.js`) into core. Subclasses can still use decorators; Lit merges both.
- The mixin's instance type is the declared class `FormAssociatedElement`, because TypeScript cannot emit declarations for protected members of a class returned from a function.

`focusFirstInvalid(form)` walks `form.elements` in tree order and focuses the first control with `willValidate && !validity.valid`, native or custom. It returns the element or `null`. It reads `validity` instead of calling `checkValidity()`, so it fires no further `invalid` events.

## `HasSlotController` and `focusRing()` (TDD §7, §9)

- `has('[default]')` counts non-whitespace text and elements without a `slot` attribute. Named slots are matched by walking the host's children rather than `querySelector(':scope > [slot="…"]')`, so a slot name never becomes part of a selector.
- On the server (`isServer`), `has()` returns `true`, so every wrapper renders and the client prunes (TDD §18).
- `focusRing(selector)` adds `@media (forced-colors: active) { …:focus-visible { outline-color: Highlight } }` to the TDD's rule.

## Internal glyphs (`icons`)

Each glyph is a function returning an `html` template with an `<svg>` root (aria-hidden, `1em`, `currentColor`, 24 × 24 outline). The paths inside use Lit's `svg` tag. Lit's docs say `svg` templates must not contain the `<svg>` element itself, so the outer element uses `html`.

`chevronStart`, `chevronEnd` (wrapped in `data-flip`) and `spinner` (wrapped in `data-spinner`) need `glyphStyles` in the component's `static styles`: it mirrors `data-flip` under `:host(:dir(rtl))` and spins the spinner. The spinner keeps turning under reduced motion, at 2 s per turn instead of 0.8 s, because a frozen spinner reads as a hang. It uses a fixed duration because the motion tokens drop to 0 ms under reduced motion, which would stop an infinite animation.

## `OverlayController` (TDD §11)

The host must have an `open` property. The controller keeps the panel in step with it after every update.

| Call | Effect | Events |
| --- | --- | --- |
| `open = true/false`, `show()`, `hide()`, `toggle()` | Opens or closes the panel | None |
| `requestShow()` | Opens (user action) | `ui-open` |
| `requestClose(source)` | Fires a cancelable `ui-close`; closes unless prevented | `ui-close` `{ source }` |

How each overlay type closes:

| Panel | Escape | Outside / backdrop click | `ui-close` |
| --- | --- | --- | --- |
| `popover="auto"` | Native light dismiss | Native light dismiss | `source: 'light-dismiss'`, **not cancelable** |
| `popover="manual"` | Document `keydown` listener while open (innermost overlay only) | Nothing | `source: 'escape'`, cancelable |
| `<dialog>` | `cancel` event, always prevented, then `requestClose('escape')` | Click whose target is the `<dialog>`, only when `lightDismiss()` returns true | `escape` / `backdrop`, cancelable |
| `<dialog>` closed natively (`form method="dialog"`) | — | — | `source: 'light-dismiss'`, not cancelable |

Decisions:

- **Light dismiss of `popover="auto"` cannot be cancelled.** `beforetoggle` is not cancelable when closing, so by the time the controller knows, the browser is already hiding the panel. Components that need a cancelable Escape use `popover="manual"` or a dialog.
- **Focus return** happens when focus was inside the panel (flat tree, so slotted content counts) or lost to `<body>`. After an outside click focus stays where the user clicked. `<body>` is never recorded as the return target. `returnFocus: false` turns it off for overlays that never take focus (`ui-tooltip`, P1-22): otherwise a tooltip closing on `focusout`, while focus is briefly on `<body>`, would pull focus back to its trigger.
- **Nesting:** a module-level stack of open controllers makes Escape close only the innermost overlay. Nested `popover="auto"` panels rely on the browser's popover ancestry: closing a parent closes children, and each child's controller fires its own `ui-close`.
- **`closedby="any"` is not set** on dialogs. It would make backdrop clicks close natively, without a cancelable `ui-close`.
- **Positioning:** if `CSS.supports('anchor-name: --a')` is false and an `anchor` is given, the first open runs `import('./position-fallback.js')`. The result is ignored if the panel closed meanwhile.
- **Disconnect** closes the panel without events or focus moves (a `<dialog>` keeps `open` after removal, so it is closed explicitly). Reconnecting reopens it if `open` is still set.
- `modal` and `lightDismiss` are functions, so components can read their current properties.

Not covered here, left to `ui-dialog` and `ui-toast` (P1-24, P1-25): the reference-counted scroll lock, initial focus inside dialogs (`showModal()` already focuses `autofocus` or the first focusable element), and moving the toast region above a newly opened modal.

## `position-fallback` (TDD §11, ADR-003)

- `computePosition()` is pure: preferred placement, then the other block side, then the other inline alignment, then a shift that keeps 8 px from the viewport edges. `autoPosition()` sets `position: fixed; inset: 0 auto auto 0; margin: 0`, reads both rectangles and writes `translate` once per animation frame, and listens to capture-phase `scroll`, `resize` and its own `ResizeObserver` until the cleanup runs. It does not use the shared `ResizeController`, to stay self-contained for the budget.
- Placements are logical (`block-end`, `block-start`, `inline-end`, `inline-start`), start-aligned like `position-area: block-end span-inline-end`. Inline sides and alignment follow the anchor's computed `direction`.
- **Size:** 1,163 B minified, **567 B min + brotli** (budget 1.5 KB), measured on `dist/position-fallback.js` with Rolldown (`minify: true`) and Node's brotli at quality 11, `lit` external. P0-34 generates the `.size-limit.json` entry.
- **Engines:** the tests force the fallback path by stubbing `CSS.supports` to return `false`, so the fallback runs and is asserted in Chromium, Firefox and WebKit whatever each engine's native support is. Native anchor positioning itself is not asserted in unit tests; spike P0-08 (S4) covers it.

## `PresenceController` (TDD §11)

`enter(show)` and `exit(hide)` run the action, set the status (`opening` → `open`, `closing` → `closed`), and resolve when the target's finite animations and transitions finish. Motion lives in CSS (`@starting-style`, `transition-behavior: allow-discrete`, motion tokens).

- Infinite animations (a spinner in the panel) are ignored, otherwise the promise would never resolve.
- Under `prefers-reduced-motion: reduce` it does not wait at all.
- A new cycle supersedes a running one: the old promise resolves `false`, so a component emits `ui-after-close` only for a cycle that completed.
- With `internals`, the status is mirrored as `:state(opening)`, `:state(open)` and `:state(closing)`.
- `getAnimations({ subtree: true })` does not look into shadow roots, so pass the animated element (the `<dialog>` or panel) as `target`.

## `LocalizeController` and translations (TDD §17)

- `lang`: nearest `lang` attribute walking up through shadow roots to their hosts, then `<html lang>` (also when the element is disconnected), then `en`. `dir`: `:dir(rtl)`, which already follows `dir` through shadow roots and resolves `dir="auto"`; if `:dir()` throws, it walks `dir` attributes the same way as `lang`.
- `term(key, ...args)` is typed: function entries such as `selectedCount` require their arguments. Lookup is `de-CH` → `de` → `en`.
- The `Translation` keys are the TDD's list plus `loading` (the button spinner's label), `opensInNewTab` (`ui-link`), `remove` (`ui-tag`), `characterCount(count, max)` (`ui-textarea`), `pagination`, `previousPage`, `nextPage`, `goToPage(page)` and `itemRange(start, end, total)` (`ui-pagination`), `selectAllRows` and `selectRow(name)` (`ui-table`, `ui-data-grid`), `sortedAscending(column)`, `sortedDescending(column)`, `sortCleared` and `rowCount(count)` (`ui-data-grid` announcements), `filterColumn(column)`, `filterFrom`, `filterTo` and `filterAll` (`ui-data-grid` filter row), `columnResized(column, width)` (`ui-data-grid` column resize), `columnOptions(column)`, `moveColumnLeft`, `moveColumnRight`, `pinColumnLeft`, `pinColumnRight`, `unpinColumn`, `widenColumn`, `narrowColumn` and `columnMoved(column, position)` (`ui-data-grid` column menu and reorder), `previousMonth` and `nextMonth` (`ui-calendar` month buttons), `chooseDate` (the date pickers' calendar button and popup), `invalidDate` and `dateUnavailable` (the date pickers' errors for unparseable text and for a day `isDateDisabled` rejects), `increment`, `decrement` and `invalidNumber` (`ui-number-input` stepper buttons and the error for unreadable text), `dropFiles`, `fileTooLarge(max)`, `fileTypeNotAllowed`, `retry`, `uploaded` and `uploadFailed` (`ui-file-upload`; it also reuses `remove`), and `selectAtLeastOne` and `selectOne`, the `required` errors of `ui-checkbox-group` and `ui-radio-group` (the browser's messages for their hidden controls, "Please select an item in the list." and "Please select one of these options.", do not fit). New built-in strings add a key here.
- `parseNumber(text, options?)` is the inverse of `number()`: it reads the language's digits (any numbering system, and Latin digits), its decimal separator and a minus sign, skips spaces, bidi marks, group separators and the characters of the currency, unit and literal text that `options` adds, and returns `NaN` for empty or other text. A `.` or `,` that is not the group separator counts as the decimal separator (`2.5` in French). Percent values are not divided by 100. Used by `ui-number-input`.
- `date()` reads plain ISO dates (`2026-11-26`) as local dates. `new Date('2026-11-26')` would be UTC midnight and show the previous day west of UTC.
- Formatters are cached per constructor, locale and options (`JSON.stringify`), never evicted. The key count is bounded by the locales and option sets a page uses. The cache is exported as `cached(Ctor, locale, options)` (from `@heliumui/core/localize`) for other core modules; `@heliumui/core/date` uses it.
- One `MutationObserver` on `<html>` (`lang`, `dir`) exists only while at least one localised component is connected. A `lang` change on an element other than `<html>` is not observed; components pick it up on their next update (same limitation as the TDD).
- On the server (`@lit-labs/ssr`) `lang` is the host's own `lang` attribute, else `en`: the DOM shim has no ancestors, `Element` or `document` (P2-37). `dir` falls back to the host's `dir`, else `ltr`.
- Pseudo-locale: `pseudoLocalize()` accents letters, pads by about 40% with `·` and brackets the string. `createPseudoTranslation(base = en, code = 'en-XA')` builds a full translation; Storybook (P0-40) registers it and sets `lang="en-XA"`.
- Translation packs (P2-36): `packages/components/src/translations/<code>.ts`, one default-exported `Translation` per language (`ar`, `de`, `es`, `fr`, `he`, `it`, `ja`, `nl`, `pt`, `zh`), published as `@heliumui/ui/translations/<code>.js` (a codegen-generated `./translations/*.js` subpath pattern; not side effects, not in the manifest, no size entry: they are data the app opts into, and they import only the `Translation` type). The packs are machine-drafted and need native-speaker review. **A new key in `Translation` must be added to every pack** in the same change: `tsc` fails on a pack without it and `translations.node.test.ts` checks every pack has exactly English's keys, keeps each function key's arguments in its text, and runs each count with 0, 1 and many. Counts in Arabic are phrased as "label: n" so one form is right for all six plural categories. Storybook's preview registers every pack and the pseudo-locale for the Locale toolbar; `Foundations/Translations` renders each pack in its own `lang`/`dir` subtree.

## Plain dates (TDD §17)

`@heliumui/core/date` holds pure functions over `PlainDate` (`{ year, month, day }`, month 1–12), used by `ui-calendar` and the date pickers.

- Values cross the public API as ISO 8601 strings (`parseISODate`, `toISODate`); a day that does not exist (`2026-02-30`) reads as `undefined`.
- Arithmetic goes through UTC timestamps (`new Date(0).setUTCFullYear(y, m - 1, d)`), so there is no daylight-saving gap and years 0–99 are not mapped to 1900–1999. `addMonths` keeps the day where it exists and otherwise takes the month's last day.
- `firstDayOfWeek(locale)` reads `Intl.Locale#getWeekInfo()` (or the older `weekInfo` getter) and falls back to Monday where the engine has neither (Firefox at the time of writing), as TDD §17 says. Components let a `first-day-of-week` attribute override it.
- `formatDate(date, locale)` writes the locale's numeric date (two-digit day and month, full year) and `parseDate(text, locale)` reads it back: the order of the three numbers comes from `formatToParts` (`dateFieldOrder`), any of `. , / -` and spaces separate them, ISO 8601 is accepted in every locale, and a two-digit year means 2000–2099. The format forces Latin digits and the Gregorian calendar (`numberingSystem: 'latn'`, `calendar: 'gregory'`) so that every locale round-trips, including `ar-EG` (Arabic-Indic digits) and `fa` (Persian calendar) by default; typing non-Latin digits is not supported yet. `parseDateRange` reads two such dates separated by a dash or `~`, or an ISO interval (`2026-11-26/2026-12-03`).
- The numeric format goes through `cached()` from `./localize` (one formatter cache for the whole runtime, no controller); display strings (month names, full dates for screen readers) go through `LocalizeController#date()`.

## `announce()` (TDD §12)

- Two regions (`aria-live="polite"` / `"assertive"`, `aria-atomic="true"`, `data-ui-announcer`) are created on the first call and appended to `document.body`, and re-appended if something removed them.
- Visually hidden through CSSOM (`el.style`), which a strict `style-src` CSP allows; a `style` attribute would not.
- Returns a promise that resolves once the text is set (one frame after clearing), so callers and tests can wait without sleeping. With no `document` or `<body>` it resolves at once.
- **Inside modals (P1-24):** while a modal dialog is open, everything outside it is inert, so `announce()` places its regions with `placeInModal()` from `@heliumui/core/modal`: into the topmost open modal's `live` slot, and back to `document.body` on the next call after it closes. Needs the manual screen-reader pass.

## Modal stack (`@heliumui/core/modal`, P1-24)

`ui-dialog` calls `modalOpened(host)` after `showModal()` and `modalClosed(host)` after closing (or on disconnect). The module keeps the stack (`topModal()`), a counted scroll lock on `<html>` (`overflow: hidden`, `scrollbar-gutter: stable`, previous inline values restored when the last modal closes) and notifies `onModalChange()` listeners. `placeInModal(el)` moves an element into the topmost modal's `live` slot (or back to `document.body`); the toast region (P1-25) and `announce()` use it, because a modal makes everything outside its flat-tree subtree inert (spike S4).

## `ResizeController` (TDD §7, §25)

- One `ResizeObserver` for the page, created on the first observation and disconnected when nothing is observed.
- `target` is re-evaluated when the host connects and after every update, so a shadow-root element can be observed once rendered. Default target: the host.
- When a second callback subscribes to an element that is already observed, the element is re-observed so the new callback also gets an initial entry.
- A microtask after the first `observe()` of a batch, the controller reads one target's bounding rectangle, which lays the document out once. WebKit gathers observations without laying out first, so a target observed while the document waits for its first layout (an Angular production build loads its stylesheet asynchronously) was reported at 0 × 0; its real size then changed within the same rendering update, too shallow to deliver, and WebKit logged "ResizeObserver loop completed with undelivered notifications". Components still read layout only in the callback.
- The controller calls `callback(entry)` only. It does not call `requestUpdate()`; components decide whether a size change needs a render, and read layout only in the callback (TDD §25).
- WebKit (Playwright on Windows) delivers resize observations with rendering updates, so the tests let a few animation frames run after changing a size before polling.

## `RovingTabindexController` (TDD §7, §12)

- Shared controller with its own 1.5 kB entry (ADR-013); it is not part of the base runtime. Composite components import it from `@heliumui/core/roving-tabindex`.
- `items()` returns every item in DOM order, disabled ones included; `skip(item)` (default: `disabled` attribute or `aria-disabled="true"`) decides which ones keys and `sync()` pass over. Menus that keep disabled items focusable (APG) pass `skip: () => false`.
- Exactly one item has `tabindex="0"`. `sync()` keeps the active item while it is present and not skipped, else picks the first one that is not; it runs after every host update, and components call it on `slotchange`. `setActive(item, focus?)` is for selection set from code (the checked radio, the selected tab).
- `keydown` and `focusin` listeners live on the host only while it is connected, never on `document`. A key counts only when its origin (`composedPath()`) is one of the items, so inputs inside a toolbar keep their arrow keys; with nested items (`ui-tree`) the innermost item on the path is the origin (P2-29). Keys with Ctrl, Alt or Meta and already prevented events are ignored.
- `orientation`: `horizontal` (ArrowLeft/Right), `vertical` (ArrowUp/Down) or `both` (default). `wrap` defaults to `true`. Home and End always work.
- RTL: ArrowLeft and ArrowRight swap when the host's direction is `rtl`. The default reads `getComputedStyle(host).direction` on each key press (not in render), so the controller needs no `LocalizeController` and stays out of its budget; a component that already has one passes `dir: () => this.localize.dir` (TDD §17).
- `onMove(item, event)` runs only after a key press moved focus, never for `setActive()`, so selection-follows-focus widgets fire their `change` on user interaction only.
- `rovingTabindexKeyboard` lists the keys as data. Components copy the rows for their orientation into their own exported keyboard map.

## `TypeaheadController` (TDD §7, §12)

- Shared controller with its own 1.5 kB entry (ADR-013), `@heliumui/core/typeahead`.
- Single printable characters (`[...key].length === 1`) without Ctrl, Alt or Meta build a lower-cased search string. The buffer expires 500 ms (`timeout`) after the last key, compared by `Date.now()` timestamps, so there is no timer to clear on disconnect.
- Search is a case-insensitive prefix match on `text(item)` (default: trimmed `textContent`), starting after `current()` and wrapping. A longer search may stay on the current item (`ba` after `b` keeps Banana); typing the same character repeatedly cycles through the items that start with it (APG).
- Space joins the search only when a search is under way, so it still activates or selects otherwise.
- `onMatch(item, event)` is called and the event's default prevented only on a match. The component decides what a match does: focus the item through `RovingTabindexController.setActive(item, true)` (menu, tree), or change the value directly (a closed select, TDD §20).
- Items may be data objects as well as elements (`TypeaheadController<T extends object>`, P2-28): a data-driven list (`ui-list`) passes `text` and `skip`; the default `skip` (`disabled`/`aria-disabled`) applies to elements only.
- Listens for `keydown` on the host while connected; `listen: false` with an explicit `handleKeydown(event)` call covers keys that arrive elsewhere or must run after other handlers. `reset()` clears the buffer (for example when a listbox closes).

## `VirtualizerController` (TDD §7, §19, §25; ADR-011)

- Shared controller with its own 1.5 kB entry (ADR-013), `@heliumui/core/virtualizer`; never part of the base runtime. It imports `ResizeController` (the shared observer) for the viewport size, so its entry counts both until a component that uses it also imports `resize`.
- Fixed item size (v1). `computeRange({ scrollTop, viewport, count, itemSize, overscan = 5 })` is pure and tested in Node: the window starts at `floor(scrollTop / itemSize) - overscan`, the spacer is `count × itemSize` capped at `MAX_SIZE` (8,000,000 px), and past the cap the scroll position is scaled (TDD §19), with `offset` placing the first rendered item where the scroller shows it.
- Layout is read only in the passive `scroll` listener (batched to one `requestAnimationFrame`) and in the `ResizeObserver` callback; both cache what they read and call `requestUpdate()` only when the window moved. `hostUpdate()` recomputes the window from the caches before each render, so a new count or item size needs no layout read and no second render.
- The scroll listener lives on the scroller only while the host is connected; the pending frame is cancelled on disconnect.
- `scrollToIndex(index, 'start' | 'nearest')` sets the scroller's position (scaled when capped).

