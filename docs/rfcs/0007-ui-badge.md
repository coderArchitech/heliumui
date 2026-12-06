---
status: accepted
date: 2026-12-06
tag: ui-badge
class: UiBadge
priority: P0
task: P1-05
size-tier: simple
---

# RFC-0007: `ui-badge`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Short status labels ("Draft", "Overdue") in tables, headings and cards; unread counts next to navigation items; presence
dots next to names. PRD catalogue: "Count and dot, status colours".

Not for: removable or selectable chips (`ui-tag`), longer messages (`ui-alert`), live progress (`ui-progress`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `variant` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger'` | `'neutral'` | yes | Status colour, from the `feedback` tokens. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Label font size. |
| `count` | `count` | `number \| undefined` | – | yes | A number shown instead of the slotted text. |
| `max` | `max` | `number` | `99` | yes | The largest count shown as is; above it the badge shows `max+`. |
| `dot` | `dot` | `boolean` | `false` | yes | Shows only a coloured dot. |
| `label` | `label` | `string \| undefined` | – | yes | What screen readers hear instead of the visual content. |

## Events

None. A badge is static text.

## Slots

| Slot | Content |
| --- | --- |
| (default) | The badge text. Not shown with `count` or `dot`. |

## CSS parts, custom states and custom properties

No parts: the host is the badge, so it is styled directly. No custom states.

Custom properties: `--ui-badge-bg`, `--ui-badge-color`, `--ui-badge-border-color`, `--ui-badge-radius`.

## Methods

None.

## Keyboard map

None: not focusable.

## Accessibility

No role; the text is read in place with the surrounding content. `label` replaces the visual content for screen
readers (the visual content gets `aria-hidden`, the label is visually hidden text in the same shadow root), so a count
can say "3 unread messages" and a dot "Online". A `dot` without `label` warns in development builds. Colour is never the
only signal for text badges (the text says the status); for dots the label carries it. Forced colours: a `CanvasText`
border, and a `CanvasText` dot. Changes are not announced; apps call `announce()` when a count change matters. No ID
references.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement` only. SSR: full (static output).

## Built-in strings and formatting

None. `count` is shown with plain digits (`String(count)`), and `max+` is not translated.

## Alternatives considered

- A `label` slot next to the attribute (the API standard's "label attribute and slot"): a badge's label is plain text
  for screen readers only; rich content has nowhere to show, so only the attribute is offered.
- A `status` role or live region: badges are mostly static; a live region on every badge in a table would be noisy.

## Open questions

- Counts use ASCII digits; locale digits (`Intl.NumberFormat`) would need `LocalizeController`. Revisit if Arabic-script
  locales need native digits.
- `count="0"` shows "0"; apps hide the badge with `hidden` when a zero count should disappear.
- No `icon` slot or `prefix`/`suffix` yet; can be added without a breaking change.
- Design: whether neutral badges keep a border, and the dot size (0.5em).
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
