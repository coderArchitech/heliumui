---
status: accepted
date: 2026-12-06
tag: ui-tag
class: UiTag
priority: P0
task: P1-06
size-tier: simple
---

# RFC-0008: `ui-tag`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Keywords on a record, applied filters ("Status: Open ×"), chosen values in a multi-select summary, and filter chips that
toggle. PRD catalogue: "Removable, selectable".

Not for: read-only status (`ui-badge`), navigation (`ui-link`), a set of mutually exclusive options
(`ui-segmented-control`, `ui-radio-group`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Label font size. |
| `removable` | `removable` | `boolean` | `false` | yes | Shows a remove button; Delete and Backspace remove too. |
| `selectable` | `selectable` | `boolean` | `false` | yes | Makes the tag a toggle button (`aria-pressed`). |
| `selected` | `selected` | `boolean` | `false` | yes | Whether a selectable tag is selected. |
| `disabled` | `disabled` | `boolean` | `false` | yes | Disables selecting and removing. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `ui-remove` | The user activates the remove button, or presses Delete or Backspace on a removable tag | – | no |
| `ui-change` | The user toggles a selectable tag | `{ selected: boolean }` (the new state) | yes: keeps the old state |

The tag does not remove itself: frameworks own their DOM, and only the app knows where focus should go next. `ui-remove`
therefore has no default action and is not cancelable.

## Slots

| Slot | Content |
| --- | --- |
| (default) | The tag text. Also names the remove button. |

## CSS parts, custom states and custom properties

Parts: `label` (text wrapper of a non-selectable tag), `control` (the toggle `<button>` of a selectable tag), `icon` (the
remove `<button>`). No custom states; style the reflected `selected` attribute.

Custom properties: `--ui-tag-bg`, `--ui-tag-color`, `--ui-tag-border-color`, `--ui-tag-radius`.

## Methods

`focus()` (inherited; `delegatesFocus`: the toggle, else the remove button).

## Keyboard map

`tagKeyboard`:

| Key | Action |
| --- | --- |
| Enter, Space | Toggle selection; on the remove button, remove the tag |
| Delete, Backspace | Remove the tag (removable tags) |

## Accessibility

Single native controls in the shadow root (`delegatesFocus`): a selectable tag is a `<button aria-pressed>` (APG button,
toggle); the remove button is a `<button>` named "Remove" plus the tag text through `aria-labelledby` pointing at a hidden
"Remove" span and the tag's text wrapper, both in the same shadow root, so the name follows the slotted text without
reading the light DOM. A plain tag has no role. The close glyph is decorative. Both buttons are at least 24 × 24 px.
Forced colours: `CanvasText` border; selected tags `Highlight`/`HighlightText`. Focus after removal is the app's job
(next tag, previous tag, or the input that adds tags); the docs and the `Removable` story show it. No ID reference crosses
a shadow boundary.

## Form association

Not a form control. A tag list that is a form value belongs to a future tags input.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `close` glyph, `focusRing`, `LocalizeController` (created only for removable tags).
SSR: full; on the server the "Remove" text is English (`en`), and the client re-renders it in the page language.

## Built-in strings and formatting

New translation key `remove` (`'Remove'`), followed by the tag text in the remove button's name.

## Alternatives considered

- The tag removes itself (`ui-remove` cancelable, default removes): breaks framework-rendered lists (React, Vue and
  Angular would re-render a node they no longer find) and leaves focus on `<body>`.
- `ui-select` for toggling (the PRD's example name): it would also fire on deselection; `ui-change` with
  `detail.selected` says both.
- A `label` attribute and slot: the tag's text is its label; a second label would only repeat it.
- A dedicated part name for the remove button: the part vocabulary is fixed (TDD §9), and `icon` is the closest.

## Open questions

- No `variant` (status colours) yet; tags are neutral. Can be added without a breaking change.
- No `@model` for `selected`: `@model` is for form controls; Vue `v-model:selected` would need a codegen change.
- The word order "Remove Design" is fixed (key, then text); a function key would allow other orders if a language needs it.
- No `href` (link tags); revisit with design.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
