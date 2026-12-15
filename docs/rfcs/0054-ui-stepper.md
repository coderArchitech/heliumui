---
status: accepted
date: 2026-12-15
tag: ui-stepper
class: UiStepper
priority: P1
task: P2-35
size-tier: medium
---

# RFC-0054: `ui-stepper`, `ui-step`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Multi-step processes (checkout, onboarding, creating a project) show where the user is, which steps are done or have
errors, and let them go back. PRD catalogue: "Linear and non-linear, step status, validation hooks". TDD §8 names it
without an API, so this RFC is the API source.

Not for: switching between views of equal rank (`ui-tabs`), progress of a task without steps (`ui-progress`), the path
to a page (`ui-breadcrumbs`).

## Properties and attributes

`ui-stepper`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `value` | `string` | `''` | yes | The current step's `value` (index when it has none). Empty or unknown → the first step. |
| `label` | `label` | `string` | `''` | yes | Accessible name of the list of steps. |
| `linear` | `linear` | `boolean` | `false` | yes | A step is reachable only when every step before it is `complete`. |
| `orientation` | `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | yes | Row (wraps when narrow) or column. |

`ui-step`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `value` | `string` | `''` | yes | Identifies the step. |
| `status` | `status` | `'incomplete' \| 'complete' \| 'error'` | `'incomplete'` | yes | Set by the app: check mark, exclamation mark. |
| `description` | `description` | `string` | `''` | yes | Text under the name (or the `description` slot). |
| `disabled` | `disabled` | `boolean` | `false` | yes | The user cannot go to the step. |

## Events

`ui-stepper`: `ui-change` (`{ value }`, bubbling, composed, cancelable) when the user chooses another step. This is the
validation hook: `preventDefault()` keeps the current step (for example while it has errors). Not fired when `value` is
set from code or by `next()`/`previous()`, which the app calls from its own "Next" and "Back" buttons after validating.
Steps fire nothing.

## Slots

`ui-stepper`: default (`ui-step` elements). `ui-step`: default (name), `description`.

## CSS parts, custom states and custom properties

`ui-stepper`: part `body` (`role="list"`). `ui-step`: parts `control` (the button), `indicator`, `label`, `description`,
`connector` (line to the next step, hidden on the last); states `current`, `vertical`. Colours: current and complete
indicators use `--ui-color-action-primary-bg`/`-fg`, errors `--ui-color-action-danger-bg`/`-fg`, incomplete a
`--ui-color-border-strong` ring; Highlight/HighlightText in forced colours.

## Methods

`ui-stepper`: `next()` and `previous()` move to the nearest step the user may go to (in a `linear` stepper, mark the
current step `complete` before `next()`); `steps` returns the `ui-step` children. `_sync()` on steps is `@internal`.

## Keyboard map

`stepperKeyboard`: Tab moves between the steps the user may go to; Enter/Space go to the focused step. There is no APG
stepper pattern; a list of buttons is the common structure (no roving tab index: the steps are few and each is an
action).

## Accessibility

A `role="list"` (named by `label`) of `role="listitem"` host attributes (light-DOM composite, as `ui-radio`), each a
native `<button>`; the current step has `aria-current="step"`. Unreachable steps are disabled buttons. The indicator is
`aria-hidden`; status is said in the description, which is part of the button's name ("Payment, Card declined"). A step
whose `status` changes to `complete` or `error` without a description logs a development warning.

## Form association

None. The app validates the fields of each step.

## Size, core modules and SSR

`@size medium` (2.11/4 kB for both elements). Core: `UiElement`, `HasSlotController` (`@heliumui/core/has-slot`). The
check mark is an inline SVG and the error mark a "!" character, so core's 7 kB base runtime (6.98 kB) gains no icons.
SSR: buttons and names render on the server; numbers, the current step, reachability and list roles apply after
hydration.

## Built-in strings and formatting

None, and no new keys (`@heliumui/core/localize` is at its budget): the status words are the app's, in the description.
Step numbers are plain digits.

## Alternatives considered

- **Steps that hold their panels** (Material): needs either a separate panel element or `display: contents` tricks for
  the horizontal layout; the app already shows the step content, as with routes.
- **Built-in "Completed"/"Error" announcements:** need new localize keys (budget); descriptions say more ("2 fields need
  attention").
- **`role="tablist"`:** steps are not tabs (not of equal rank, often unreachable); screen readers would announce a
  roving tab pattern users do not expect.

## Open questions

- Built-in visually hidden status words once core localize has room.
- A compact mobile variant ("Step 2 of 4") and label-below layout for horizontal steppers.
- Design: indicator size, connector style, colours of complete versus current.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
