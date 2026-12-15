---
status: accepted
date: 2026-12-15
tag: ui-split-button
class: UiSplitButton
priority: P1
task: P2-22
size-tier: simple
---

# RFC-0048: `ui-split-button`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Editors and record screens offer one main action with a few close alternatives: "Save" with "Save as draft" and "Save
as template", "Export" with formats, "Publish" with "Schedule". PRD catalogue: "Primary action plus a menu of related
actions" (TDD §11, no API text), so this RFC is the API source.

Not for: a menu without a main action (`ui-menu` with a `ui-button` trigger), a set of equal actions
(`ui-button-group`), a choice that is a form value (`ui-select`, `ui-segmented-control`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Main button text (also the `label` slot). Required. |
| `menuLabel` | `menu-label` | `string` | `''` | yes | Name of the menu button and the menu, e.g. "More save options". Defaults to `label`. |
| `variant` | `variant` | `'primary' \| 'secondary' \| 'danger'` | `'secondary'` | yes | Visual weight, as `ui-button`. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Height and font, as `ui-button`. |
| `disabled` | `disabled` | `boolean` | `false` | yes | Disables both buttons. |
| `open` | `open` | `boolean` | `false` | yes | Menu open; set from code without events or focus moves (from `ui-menu`). |
| `placement` | `placement` | `'block-end' \| 'block-start'` | `'block-end'` | yes | Side of the menu; flips when there is no room (from `ui-menu`). |
| `items` | – | `UiMenuItem[]` | – | read-only | First-level items (from `ui-menu`). |

## Events

| Event | Detail | When |
| --- | --- | --- |
| `ui-activate` | – | The user activated the main button (click, Enter, Space). |
| `ui-select` | `MenuSelectDetail` | The user picked a menu item; cancelable (keeps the menu open). |
| `ui-open` / `ui-close` | – / `OverlayCloseDetail` | The user opened or closed the menu, as `ui-menu`. |

None fire when properties are set from code. `ui-activate` is a new event name: the host's `click` cannot tell the
main button from the menu button or an item (all retarget to the host).

## Slots

Default: `ui-menu-item` and `ui-menu-group` elements (and `ui-divider`), as in `ui-menu`. `label`: rich main-button
label. `prefix`: an icon before the label.

## CSS parts, custom states and custom properties

Parts `control` (main `<button>`), `label`, `prefix`, `trigger` (menu `<button>`), `icon` (chevron), `panel` (the
menu). `trigger` is outside the PRD part vocabulary: no listed name fits a second button; it matches `ui-menu`'s slot
name. State `open`. Custom properties `--ui-split-button-radius` (outer corners) and, from the menu,
`--ui-menu-panel-max-height` and `--ui-menu-min-width` (the menu is never narrower than the split button).

The buttons use `ui-button`'s look (same tokens), joined with logical corner radii so they mirror in RTL. Secondary
buttons overlap their borders; primary and danger keep a hairline gap. The focused button is raised so its ring shows.

## Methods

`focus()` focuses the main button. `show()` / `hide()` open and close the menu without events (from `ui-menu`).

## Keyboard map

`splitButtonKeyboard`: Enter/Space on the main button run the main action; then every entry of `menuKeyboard`, where
"the trigger" is the menu button (Enter/Space/ArrowDown open at the first item, ArrowUp at the last, arrows, Home, End,
typeahead, submenus; Escape closes and returns focus to the menu button, Tab closes and moves on). Two tab stops: main button, then menu
button. ArrowDown on the main button does nothing.

## Accessibility

Two native buttons in the shadow root. The menu button has `aria-haspopup="menu"`, `aria-expanded` and `aria-label`
from `menu-label` (else the main label, so screen readers say "Save, menu button, collapsed" after "Save, button");
the chevron is `aria-hidden`. The `role="menu"` panel and its ID-free naming are `ui-menu`'s. A missing label logs a
development warning.

## Form association

None. Both buttons are `type="button"`; a submitting main action is an open question.

## Size, core modules and SSR

`@size simple`. The menu behaviour moved from `UiMenu` into an unregistered `MenuBase` in the menu entry (protected
`trigger` getter and `renderPanel()`); `UiMenu` keeps its API. The split-button entry imports the menu entry (so
`import '@heliumui/ui/split-button'` defines the items too); the size entry measures only the split-button code, the
menu being counted in `ui-menu`'s entry (siblingImports, as other entries). Core: `UiElement`, `OverlayController`,
`RovingTabindexController`, `TypeaheadController` (through `MenuBase`), `HasSlotController`. SSR: full; nothing reads
`window` or `document` at import.

## Built-in strings and formatting

None; the menu button's name comes from `menu-label` or `label` (no translation keys).

## Alternatives considered

- **Compose `ui-button` and `ui-menu` in the template:** nested custom elements are not allowed (TDD §13).
- **Extend `UiMenu`:** the analyzer would document `ui-menu`'s `trigger` slot on the split button.
- **A built-in "More options" name:** needs a translation key; `@heliumui/core/localize` is at its budget.
- **Fire `click` for the main action:** ambiguous on the host (see Events).

## Open questions

- `type="submit"` / form association for the main button.
- `loading` on the main button, and a `ghost`/`tertiary` variant.
- Menu alignment to the inline end of the split button (today: inline start, as `ui-menu`).
- Design: hairline gap for filled variants, chevron rotation when open.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
