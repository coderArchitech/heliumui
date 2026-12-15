---
status: accepted
date: 2026-12-15
tag: ui-segmented-control
class: UiSegmentedControl
priority: P1
task: P2-23
size-tier: medium
---

# RFC-0047: `ui-segmented-control`, `ui-segment`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Dashboards and list screens switch between two to five short, mutually exclusive options that should all stay
visible: a view (List / Board), a period (Day / Week / Month), a unit (°C / °F). PRD catalogue: "Single-choice toggle
group, form-associated". TDD §10 lists it with `UiSelectValueAccessor`; there is no other API text, so this RFC is the
API source.

Not for: actions (`ui-button-group`), navigation between panels (`ui-tabs`), long or wordy option lists
(`ui-radio-group`, `ui-select`), several choices at once (`ui-checkbox-group`).

## Properties and attributes

`ui-segmented-control` (form-associated, `@model value change`):

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `label` | `string` | `''` | yes | Visible group label (also the `label` slot). |
| `hint` | `hint` | `string` | `''` | yes | Help text (also the `hint` slot). |
| `value` | `value` | `string` | `''` | no | The checked segment's value; the attribute is the initial value that reset restores. |
| `name`, `required`, `disabled`, `readonly` | same | – | – | yes | Standard form-control attributes. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Segment height and font. |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | yes | Row, or a stack at one width. |
| `segments` | – | `UiSegment[]` | – | read-only | The segments, in tree order. |

`ui-segment`: `label`, `value`, `disabled` (as `ui-radio`). `checked` is driven by the control.

## Events

`input` and `change` on the control when the user checks a segment (pointer, arrow keys, Space); never when `value` is
set from code, never when the checked segment is picked again. Segments fire nothing.

## Slots

Control: default (the `ui-segment` elements), `label`, `hint`. Segment: `label` (rich label), `icon` (an icon before the
label; for icon-only segments set `aria-label` on the segment).

## CSS parts, custom states and custom properties

Control parts `label`, `hint`, `body` (the track), `error`; state `user-invalid`; custom properties
`--ui-segmented-control-bg` (`--ui-color-surface-sunken`) and `--ui-segmented-control-radius`
(`--ui-radius-control`). Segment part `label`; state `checked`. The checked segment is raised (surface-raised, strong
border, raised elevation); `Highlight`/`HighlightText` in forced colours.

## Methods

`focus()` moves focus to the checked segment, else the first enabled one (as `ui-radio-group`). Form methods from
`FormAssociated` (`checkValidity`, `reportValidity`, `setCustomValidity`).

## Keyboard map

`segmentedControlKeyboard` (APG radio group, same as `radioGroupKeyboard`): one tab stop; ArrowRight/ArrowLeft (swapped
in RTL) and ArrowDown/ArrowUp move, check and wrap; Home/End; Space checks the focused segment; disabled segments are
skipped.

## Accessibility

Same semantics as `ui-radio-group`: a `radiogroup` in the control's shadow root, named by its label
(`aria-labelledby` inside the same root) and described by hint and error; each segment host has `role="radio"`,
`aria-checked` and `aria-disabled` as host attributes (as `ui-radio`, RFC-0020), and is named by its label or its `aria-label`. A radio
group, not `aria-pressed` toggle buttons, because the choice is exclusive and is a form value. The missing-label
development warning on `ui-radio` and `ui-segment` accepts `aria-label`.

## Form association

Submits the checked value under `name` (nothing when none is checked); `required` gives `valueMissing` ("Select an
option.", existing key `selectOne`); reset restores the `value` attribute; the restore state is the value.
Angular `UiSelectValueAccessor`, Vue `v-model`, React `value` + `onChange`.

## Size, core modules and SSR

`@size medium` (segment `simple`). The behaviour lives in two unregistered base classes in the radio-group entry,
`RadioGroupBase` and `RadioBase`, that `UiRadioGroup`/`UiRadio` and `UiSegmentedControl`/`UiSegment` extend (the
analyzer copies a superclass's JSDoc parts and custom properties, so the segment could not extend `UiRadio`). The
size entry measures the segmented-control code on top of the radio-group entry (1.14/4 kB; the shared base is counted
in `ui-radio + ui-radio-group`, 2.43/4 kB), the same split as `CalendarView` and `DateField`. Core:
`FormAssociated`, `HasSlotController`, `RovingTabindexController`, `LocalizeController` (only when `required`).
SSR: no `window`/`document` at import; roving `tabindex` is applied after hydration.

## Built-in strings and formatting

None new (reuses `selectOne`).

## Alternatives considered

- **Extend `UiRadioGroup`/`UiRadio` directly:** the manifest would list the radio's circle parts and custom properties on
  `ui-segment`.
- **`ui-button-group` with `aria-pressed` buttons:** not a form value, and toggle buttons do not express "exactly one".
- **Render `<ui-radio>` inside the control:** nested custom elements are not allowed (TDD §13).

## Open questions

- An equal-width option (`fill`) for full-width controls; today segments grow with `flex: 1 1 auto`.
- Overflow with many or long segments (today: the track shrinks to its container and text does not wrap).
- Design: track and raised-segment colours, the hover colour, the vertical layout.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
