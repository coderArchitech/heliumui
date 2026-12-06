---
status: accepted
date: 2026-12-04
tag: ui-icon-button
class: UiIconButton
priority: P0
task: P1-03
size-tier: simple
---

# RFC-0005: `ui-icon-button`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Compact, well-known actions where text would crowd the layout: close a dialog or alert, edit or delete a table row,
"more actions", toolbar commands. PRD catalogue: "Accessible label required; optional tooltip". TDD §12: icon-only
controls require `label` and warn without it.

Not for: actions with visible text (`ui-button` with a `prefix` icon), navigation (`ui-link`), toggles (`ui-switch`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string \| undefined` | – | yes | Accessible name. Required (or the `label` slot); development builds warn without it. |
| `icon` | `icon` | `string \| undefined` | – | yes | Name of a registered icon, or one the icon resolver can load (same registry as `ui-icon`). |
| `variant` | `variant` | `'primary' \| 'secondary' \| 'danger' \| 'ghost'` | `'ghost'` | yes | Visual weight. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Control size (square, from `--ui-control-height-*`). |
| `disabled` | `disabled` | `boolean` | `false` | yes | Disables the button. |

## Events

No custom events. The native `click` bubbles from the inner button; a disabled button fires none on user clicks.

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `click` (native) | The user activates the button | – | yes (native) |

## Slots

| Slot | Content |
| --- | --- |
| (default) | Icon content when `icon` is not set (a `<ui-icon>` or inline SVG in the light DOM). Decorative. |
| `label` | Rich accessible name, visually hidden. |

## CSS parts, custom states and custom properties

Parts: `control` (the native `<button>`), `icon` (wrapper around the icon). No custom states.

Custom properties: `--ui-icon-button-size`, `--ui-icon-button-radius`, `--ui-icon-button-icon-size`.

## Methods

`focus()` (inherited; `delegatesFocus`).

## Keyboard map

`iconButtonKeyboard` (APG button pattern, provided by the native control):

| Key | Action |
| --- | --- |
| Enter | Activate |
| Space | Activate |

## Accessibility

[APG button](https://www.w3.org/WAI/ARIA/apg/patterns/button/). Single native control: the `<button>` lives in the
shadow root with `delegatesFocus`. The name is visually hidden text inside the button (`label` attribute as the
`label` slot's fallback), so it computes through the slot and is picked up by page translation. The icon wrapper is
`aria-hidden="true"`, which hides slotted icons too. No ID references.

## Form association

Not a form control and not form-associated: always `type="button"`. A submit action with only an icon uses
`ui-button type="submit"` with the icon in `prefix` and visually hidden text (see open questions).

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `focusRing`. The icon comes from the shared icon module in `@heliumui/ui/icon`
(`registered`, `resolveIcon`, `iconNode`, `iconListeners`), the same registry, resolver and sanitiser `ui-icon` uses;
no `<ui-icon>` is rendered (TDD §13, §16). That module is budgeted in the `ui-icon` entry, so the `ui-icon-button`
entry ignores it (codegen `siblingImports`, docs/contributing/codegen.md). SSR: renders the button and slots; the
registry icon resolves on the client (no `DOMParser` on the server), like `ui-icon`.

## Built-in strings and formatting

None; the label is the consumer's. Directional icons (`data-flip`) mirror in RTL.

## Alternatives considered

- Render `<ui-icon>` inside the template: violates TDD §13 (no nested custom elements).
- Only a default slot (consumers slot `<ui-icon>`): kept as an option, but `icon` makes the common case one element.
- `aria-label` on the inner button instead of hidden text: does not support the `label` slot or page translation.
- `name` for the icon name (as `ui-icon` does): `name` is the shared form-field name in the PRD API standard, so the
  icon button uses `icon`.

## Open questions

- **Tooltip** (PRD "optional tooltip"): waits for `ui-tooltip` (P1 wave 3). It will add a description, never replace
  `label`. No `title` attribute in the meantime (double announcements, no keyboard access).
- **`type="submit"`, `href`, `loading`:** left out to stay within the `simple` budget and because `ui-button` covers
  them. Can be added later without a breaking change.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
