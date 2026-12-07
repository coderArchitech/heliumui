---
status: accepted
date: 2026-12-06
tag: ui-visually-hidden
class: UiVisuallyHidden
priority: P0
task: P1-12
size-tier: simple
---

# RFC-0014: `ui-visually-hidden`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Screen-reader-only text: the name of an icon-only native control, context such as "excluding tax", a table caption the
layout already makes obvious, and skip links that appear on focus. PRD catalogue: "Screen-reader-only text". Apps
otherwise copy a `.sr-only` class whose details vary (and some versions break focus visibility or text spacing).

Not for: hiding content from everyone (`hidden`), or hiding content from screen readers (`aria-hidden`). Components never
render it inside their own shadow roots (TDD §13); they use the same declarations in their own styles (`ui-badge`,
`ui-link` already do).

## Properties and attributes

None.

## Events

None.

## Slots

| Slot | Content |
| --- | --- |
| (default) | The content for screen readers. |

No `label` slot or attribute: the content is the text itself.

## CSS parts, custom states and custom properties

None.

## Methods

None.

## Keyboard map

None: not focusable itself. Focusable content inside (a skip link) keeps its own behaviour.

## Accessibility

The host is clipped to 1 × 1 px (`position: absolute`, `overflow: hidden`, `clip-path: inset(50%)`, `white-space: nowrap`),
which keeps the content in the accessibility tree; `display: none`, `visibility: hidden` and `inline-size: 0` would remove
it or let some screen readers skip it. While focus is inside (`:host(:focus-within)`) the rules do not apply, so a focused
skip link is visible (WCAG 2.4.7). `@reserve` puts the same rules in `global.css` for `:not(:defined)`, so the text does not
take space before upgrade (it is briefly hidden from assistive technology then, like every element before upgrade). No
forced-colours rules: it draws nothing of its own.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement` only. SSR: full.

## Built-in strings and formatting

None. Clipping is symmetric, so nothing depends on direction.

## Alternatives considered

- A CSS class only: the PRD asks for an element; a `ui-visually-hidden` utility class in `layout.css` could be added later.
- A `focusable` attribute that opts in to showing on focus: focusable content that stays invisible when focused fails
  WCAG 2.4.7, so showing on focus is always on.

## Open questions

- A matching `ui-visually-hidden` class in `@heliumui/ui/styles/layout.css` for markup without the element.
- The shown-on-focus content keeps its normal flow position; styling a skip link (position, background) is the app's job
  for now.
- `@status experimental` until accessibility sign-off and NVDA/VoiceOver passes.
