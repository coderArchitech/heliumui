---
status: accepted
date: 2026-12-13
tag: ui-stat
class: UiStat
priority: P1
task: P2-26
size-tier: simple
---

# RFC-0043: `ui-stat`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Dashboards and overview pages lead with key figures: revenue, active users, open tickets, each with how it changed.
PRD catalogue: "Value, label, change with trend direction". The TDD has no section for it; this RFC is the API source.

Not for: charts or sparklines (app or chart library), progress towards a target (`ui-progress`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string \| undefined` | – | yes | What the figure is ("Revenue"). |
| `value` | `value` | `string \| undefined` | – | yes | The figure, formatted by the app ("€ 48,200"). |
| `change` | `change` | `string \| undefined` | – | yes | The change, formatted by the app ("+12%"). |
| `changeLabel` | `change-label` | `string \| undefined` | – | yes | Replaces `change` for screen readers ("Up 12% from last month"). |
| `trend` | `trend` | `'up' \| 'down' \| 'flat' \| undefined` | – | yes | Direction of the change, drawn as an arrow. |
| `sentiment` | `sentiment` | `'positive' \| 'negative' \| 'neutral' \| undefined` | from `trend` | yes | Colour of the change; `up` is positive and `down` negative unless set. |
| `hint` | `hint` | `string \| undefined` | – | yes | Context under the value ("vs. last month"). |

## Events

None.

## Slots

| Slot | Content |
| --- | --- |
| default | Rich value content; wins over `value`. |
| `label` | Rich label content; wins over `label`. |
| `hint` | Rich context, such as a link; wins over `hint`. |

## CSS parts, custom states and custom properties

Parts: `label`, `body` (the value), `icon` (the trend arrow), `hint`. No custom states.

Custom properties: `--ui-stat-value-font` (`--ui-font-heading-lg`), `--ui-stat-positive-color`
(`--ui-color-text-success`), `--ui-stat-negative-color` (`--ui-color-text-danger`).

## Methods

None.

## Keyboard map

None: not focusable.

## Accessibility

Plain text in reading order: label, value, change, hint, all in one shadow root. The arrow is decorative
(`aria-hidden`), so the direction must be in the change text ("+12%") or in `change-label`, which is visually hidden text
while the visual change is `aria-hidden` (the `ui-badge` `label` pattern). Colour is never the only signal: the arrow
and the sign carry the direction. No role, no ID references. Forced colours: label, change and hint in `CanvasText`.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `HasSlotController` (both base runtime). The arrows are inline SVG in the component:
core's `chevronUp`/`chevronDown` are not in the base runtime, which is at its 7 kB budget. SSR: full; empty `label` and
`hint` wrappers are pruned on the client.

## Built-in strings and formatting

None; no new translation keys (core `localize` is at its budget). Numbers are formatted by the app, for example with
`Intl.NumberFormat`. The change sits after the value in the inline direction, so on the left in RTL; arrows point up
or down and are not mirrored.

## Alternatives considered

- **Numeric `value` and `change` with built-in `Intl` formatting:** needs locale, currency and unit options and grows the
  component past the simple tier; apps already format numbers.
- **Translated "Up"/"Down" prefixes for screen readers:** would need translation keys; `change-label` covers it.
- **`variant` for the colour:** `sentiment` says what it means rather than how it looks, and has a sensible default from
  `trend`.

## Open questions

- An `icon` slot next to the label, and a `size` option (compact stats in a table header).
- A built-in loading state (today: `ui-skeleton` in place of the value).
- Design: value font, arrow glyph, change colours.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
