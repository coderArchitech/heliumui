---
status: accepted
date: 2026-12-07
tag: ui-alert
class: UiAlert
priority: P0
task: P1-26
size-tier: simple
---

# RFC-0024: `ui-alert`

## Problem and use cases

A message about the page or a section: a failed save above a form, a maintenance notice, a quota warning, a success
after a long task. PRD: "Info, success, warning, error; dismissible; actions" (P0). TDD §8 (component pattern),
§12 (live announcements), §7 (`HasSlotController` lists alert).

Not for: short-lived feedback after an action (toast, P1-25), messages that need an answer (`ui-dialog`), a status
label next to content (`ui-badge`), field errors (`error` on the form controls).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` | yes | Colours, icon and live-region role. |
| `label` | `label` | `string \| undefined` | – | yes | The title, shown in bold above the message. |
| `dismissible` | `dismissible` | `boolean` | `false` | yes | Shows a dismiss button. |

The global `hidden` attribute shows and hides it (`UiElement.baseStyles`); a dismiss sets it.

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-close` | The user pressed the dismiss button (click, Enter, Space). Default action: set `hidden` | – | yes |

## Slots

| Slot | Content |
| --- | --- |
| (default) | The message. |
| `label` | The title with markup; the `label` attribute is the fallback. |
| `icon` | Replaces the status icon (decorative: add `aria-hidden`). |
| `actions` | Buttons or links that act on the message. |

## CSS parts, custom states and custom properties

Parts `icon`, `label`, `message`, `actions`, `control` (the dismiss button). No custom states. Properties
`--ui-alert-bg`, `--ui-alert-color`, `--ui-alert-border-color` (default `--ui-color-feedback-<variant>-*`),
`--ui-alert-radius` (`--ui-radius-surface`), `--ui-alert-padding` (`--ui-space-inset-md`).

## Methods

None.

## Keyboard map

`alertKeyboard`. The alert itself never takes focus; Tab moves through the actions, then the dismiss button.

| Key | Action |
| --- | --- |
| Enter, Space | On the dismiss button, dismiss the alert (native button) |

## Accessibility

Placement (TDD §12): single tree. A wrapper in the shadow root around the title and the message carries
`role="alert"` (`warning`, `danger`: assertive) or `role="status"` (`info`, `success`: polite); the actions and the
dismiss button are outside it, so they are not read as part of the message. Slotted content is part of the flattened
accessibility tree, so the region reads the light-DOM message. The status icon is `aria-hidden`; the title or message
carries the meaning (WCAG 1.4.1). The dismiss button is a native `<button>` named by the localised `close` string
("Close"), 24 × 24 px (WCAG 2.5.8). No ID references.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple` (1.35 of 1.5 kB). Core: `HasSlotController` (base runtime), `close` glyph (already in the base runtime
through `ui-tag`), `LocalizeController` (own entry, created only with `dismissible` and only on the client, as
`ui-tag`). The four status icons are one `d` string each in a template `<path>`, not new core glyphs and not Lit's
`svg` tag, so the base runtime is unchanged (6.98 of 7 kB). SSR level: full (static output); the server renders the
English button name.

## Built-in strings and formatting

`close` ("Close"), existing key. Logical properties only; the icon and the dismiss button swap sides in RTL.

## Alternatives considered

- `announce()` (TDD §12) instead of a role in the shadow root: the document live regions are more reliable, but the
  text would be read twice where the role also works, and the alert would need to choose when to announce (on
  connect? on `hidden` removed?). Kept for toasts, which are announced by design.
- `role="alert"` for every variant: too intrusive for information and success; APG reserves `alert` for important,
  time-sensitive messages.
- Role through `ElementInternals` on the host: Playwright and Testing Library role queries read attributes only (as
  `ui-radio`, TDD §12), and the region would include the actions and the dismiss button.
- The app removes the alert, as `ui-tag` (`ui-remove`): leaves plain HTML pages with a button that does nothing.
  Hiding by default with a cancelable `ui-close` works without code and still lets the app own the state.
- An `open` property (default `true`): a default-true boolean cannot be set to false from an attribute; `hidden` is
  already the platform's switch and is handled by `UiElement.baseStyles`.

## Open questions

- Decided (autonomous run): the event is `ui-close` (PRD vocabulary), with no `detail`; `ui-dismiss` was not added.
- Decided: `label` (attribute and slot) is the title, per the labelling rule (TDD §12); the PRD slot vocabulary already
  has `label`, `icon` and `actions`, so nothing is added to it.
- Decided: no visually hidden variant prefix ("Error:"): it needs four new translation keys; the docs require the
  title or message to say what happened. Revisit with the toast (P1-25).
- Open: focus after a dismiss falls back to the page; the alert does not move it (the docs tell the app to). A
  `PresenceController` exit animation is not used (static component, `simple` budget).
- Open: screen-reader pass (NVDA, VoiceOver) for live regions in a shadow root with slotted content, and for alerts
  present at page load.
