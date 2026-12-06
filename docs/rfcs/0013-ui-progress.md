---
status: accepted
date: 2026-12-06
tag: ui-progress
class: UiProgress
priority: P0
task: P1-11
size-tier: simple
---

# RFC-0013: `ui-progress`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Uploads, imports, exports, multi-step setup and quota meters-as-progress: work whose progress is known (determinate) or
has started without a known length (indeterminate). PRD catalogue: "Determinate and indeterminate, label".

Not for: a short wait without a label (`ui-spinner`), a measurement within a range such as disk usage that is not a task
(a future `ui-meter`), or a circular indicator (`ui-progress-ring`, P2).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `value` | `number \| undefined` | – | yes | Work done, 0 to `max`. Unset (or `NaN`): indeterminate. Clamped to 0…`max`. |
| `max` | `max` | `number` | `100` | yes | The value of finished work. Not a positive number: 100. |
| `label` | `label` | `string \| undefined` | – | yes | Text above the bar; its accessible name. |

Like native `<progress>`: no `value` means indeterminate, so there is no separate `indeterminate` flag.

## Events

None. Progress changes come from code, and events never fire for programmatic changes.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content; wins over the `label` attribute. |

## CSS parts, custom states and custom properties

Parts: `label`, `control` (the track, with the `progressbar` role). The filled part has no part name (the vocabulary has
none for it); restyle it with `--ui-progress-indicator-color`. No custom states (the base class has no
`ElementInternals`; the reflected `value` attribute tells the states apart).

Custom properties: `--ui-progress-height`, `--ui-progress-track-color`, `--ui-progress-indicator-color`,
`--ui-progress-radius`.

## Methods

None.

## Keyboard map

None: not focusable.

## Accessibility

`role="progressbar"` on the track in the shadow root with `aria-valuemin="0"`, `aria-valuemax` and, when determinate,
`aria-valuenow` (the clamped value); screen readers speak it as a percentage. The visible label is in the same shadow
root and names the bar through `aria-labelledby`. A dev warning fires when there is no label. No ID reference crosses a
shadow boundary. Forced colours: a `CanvasText` track border and a `Highlight` fill (`forced-color-adjust: none` on the
fill only).

Progress bars are not live regions: screen readers read the value when the user reaches the bar. Apps announce
milestones (finished, failed) with `announce()`.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `HasSlotController` (base runtime; nothing added). SSR: full for the label and the
ARIA values; the fill width is set on the client in `updated()` (CSSOM, so a strict CSP without `'unsafe-inline'` allows
it), so a server-rendered determinate bar shows empty until hydration.

## Built-in strings and formatting

None: the bar shows no number, and screen readers format the percentage. RTL: the track is mirrored, so the fill starts
at the inline start edge and the indeterminate sweep runs from start to end.

## Alternatives considered

- A native `<progress>` in the shadow root: its fill is styled through engine-specific pseudo-elements
  (`::-webkit-progress-value`, `::-moz-progress-bar`) that the Stylelint rules and the token approach do not fit, and its
  indeterminate look differs per engine.
- A `style` attribute binding for the width: blocked by a strict `style-src`; `styleMap` is a Lit directive that would add
  to the base runtime.

## Open questions

- No visible value text ("40%") or `value-text` (`aria-valuetext`, "Step 3 of 5"). The label slot can carry text; can be
  added without a breaking change.
- No `size` or `variant` (success, danger); the custom properties cover them for now.
- The indeterminate sweep has a fixed 1.5 s cycle (4 s under reduced motion) instead of a motion token, because the
  tokens drop to 0 ms under reduced motion, which would stop the indication (same as the core spinner glyph).
- Design: track and fill colours (fill-on-track contrast for 1.4.11 is not covered by the token contrast check), height.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
