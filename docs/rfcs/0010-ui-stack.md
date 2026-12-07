---
status: accepted
date: 2026-12-06
tag: ui-stack
class: UiStack
priority: P0
task: P1-08
size-tier: simple
---

# RFC-0010: `ui-stack`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Spacing and aligning groups of things without writing CSS: form fields in a column, buttons in a footer, tags that wrap,
a title row with actions at the end. PRD catalogue: "Flex layout with token gaps, direction, wrap, alignment; also as CSS
classes".

Not for: two-dimensional layouts (CSS grid), page layout (app shell), visual separation (`ui-divider`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `direction` | `direction` | `'column' \| 'row'` | `'column'` | yes | Main axis; `row` follows the writing direction. |
| `gap` | `gap` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | yes | Space between children, from `--ui-space-gap-*`. |
| `wrap` | `wrap` | `boolean` | `false` | yes | Children wrap onto more lines. |
| `align` | `align` | `'start' \| 'center' \| 'end' \| 'stretch' \| 'baseline'` | `'stretch'` | yes | `align-items`. |
| `justify` | `justify` | `'start' \| 'center' \| 'end' \| 'between'` | `'start'` | yes | `justify-content` (`between` = `space-between`). |

## Events

None.

## Slots

| Slot | Content |
| --- | --- |
| (default) | The children; each is a flex item of the host. |

## CSS parts, custom states and custom properties

No parts (the template is a bare `<slot>`; the host is the flex container). No custom states.

Custom property: `--ui-stack-gap` (any length; overrides `gap`).

## CSS classes

`@heliumui/ui/styles/layout.css` (new package export, hand-written in `src/styles/layout.css`, copied to
`dist/styles/` by the components build) has the same layout in `@layer ui.utilities`:

| Class | Same as |
| --- | --- |
| `ui-stack` | `<ui-stack>` with its defaults |
| `ui-stack-row` | `direction="row"` |
| `ui-stack-wrap` | `wrap` |
| `ui-stack-gap-{none,sm,md,lg}` | `gap="…"` |
| `ui-stack-align-{start,center,end,stretch,baseline}` | `align="…"` |
| `ui-stack-justify-{start,center,end,between}` | `justify="…"` |

`--ui-stack-gap` works on the classes too. `stack.test.ts` checks every attribute against its class.

## Methods

None.

## Keyboard map

None: not focusable.

## Accessibility

No role: a stack is presentation only, and its children keep their own semantics. Use a list (`<ul class="ui-stack">`)
when the children are a list. `row` follows the writing direction, so reading, tab and visual order stay the same in RTL;
the component never reorders children (no `row-reverse`), so visual and DOM order cannot disagree. No ID references.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement` only. SSR: full; `@reserve display: flex; flex-direction: column` keeps the layout
before upgrade.

## Built-in strings and formatting

None. Logical by construction (flex follows `direction`).

## Alternatives considered

- Data attributes on one class (`class="ui-stack" data-gap="sm"`): mirrors the component exactly, but the PRD asks for
  classes and utility-class users expect them.
- Generating the classes from the component styles: more build machinery than 20 short rules; the parity test keeps them
  in step.
- A wrapper `<div>` in the shadow root as the flex container: one more box for every stack, and sizing the host
  around it gets harder; styling the host keeps the light-DOM children as its flex items directly.

## Open questions

- `inline` (`display: inline-flex`), `reverse`, and `around`/`evenly` distribution are not offered. Can be added without a
  breaking change.
- Responsive direction (row above a container width) is left to app CSS or container queries.
- `align` defaults to `stretch` (flex default); design may prefer `start` for rows.
- `@status experimental` until design and accessibility sign-off and Firefox/WebKit runs.
