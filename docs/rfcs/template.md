---
# Copy to docs/rfcs/NNNN-ui-<name>.md (next free number) and fill it in.
# status: proposed | accepted | rejected | superseded by RFC-NNNN
status: proposed
date: YYYY-MM-DD
tag: ui-<name>
class: Ui<Name>
priority: P0 | P1 | P2
task: P1-NN
size-tier: simple | medium | complex | grid
---

# RFC-NNNN: `ui-<name>`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

What B2B screens need this? When should it not be used? Which existing component is closest, and why is it not enough?

## Properties and attributes

Primitive props reflect to attributes; arrays and objects are properties only. Mark the `@model` prop for form controls.

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |

## Events

Form controls use native `input`/`change`; everything else is `ui-` prefixed, bubbling and composed, and fires on user
interaction only.

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |

## Slots

Default slot plus names from the fixed vocabulary: `prefix`, `suffix`, `label`, `hint`, `error`, `header`, `footer`,
`actions`, `icon`.

| Slot | Content |
| --- | --- |

## CSS parts, custom states and custom properties

Parts from the fixed list (`control`, `label`, `field`, `prefix`, `suffix`, `hint`, `error`, `panel`, `header`, `body`,
`footer`, `icon`); custom states as `:state(<name>)`; custom properties `--ui-<component>-<property>` falling back to a
semantic token.

## Methods

Small imperative API only (`show()`, `hide()`, `focus()`). Animated methods return a Promise.

## Keyboard map

Exported as data (`<name>Keyboard`). Note RTL behaviour for arrow keys.

| Key | Action |
| --- | --- |

## Accessibility

APG pattern (link), semantics placement (TDD §12), roles and states, labelling (`label` attribute + slot), focus
management, live announcements, consumer responsibilities. Confirm no ID reference crosses a shadow boundary.

## Form association

`FormAssociated` usage, validity, reset and restore behaviour — or "not a form control".

## Size, core modules and SSR

`@size` tier, core controllers or mixins used (and any that do not exist yet), SSR level (TDD §18).

## Built-in strings and formatting

Translatable strings (registry keys), `Intl` formatters, RTL mirroring.

## Alternatives considered

Other API shapes, native elements, composition, or not building it.

## Open questions

Anything reviewers must decide, including PRD/TDD deltas this proposal introduces.
