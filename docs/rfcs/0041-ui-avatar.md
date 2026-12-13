---
status: accepted
date: 2026-12-13
tag: ui-avatar, ui-avatar-group
class: UiAvatar, UiAvatarGroup
priority: P1
task: P2-24
size-tier: simple
---

# RFC-0041: `ui-avatar` and `ui-avatar-group`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

B2B screens show people and organisations everywhere: assignees in a table row, the author of a comment, the members
of a project, the account switcher. PRD catalogue: "Image, initials, fallback; overflow count". The TDD has no section
for these components; this RFC is the API source.

Not for: a clickable profile menu (wrap the avatar in a button or use `ui-menu`), status presence dots (open question),
logos at arbitrary aspect ratios (`<img>`).

## Properties and attributes

`ui-avatar`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `src` | `string \| undefined` | – | yes | Image URL. On a load error the avatar falls back to initials or the icon. |
| `label` | `label` | `string \| undefined` | – | yes | Name screen readers hear (as an image); also the source of the initials. Unset: decorative. |
| `initials` | `initials` | `string \| undefined` | – | yes | Initials instead of the ones from `label`; `""` shows the icon. |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | 24, 32 or 48 px (`--ui-space-6`, `-8`, `-12`). |
| `shape` | `shape` | `'circle' \| 'square'` | `'circle'` | yes | Circle for people, rounded square for organisations and teams. |

`ui-avatar-group`:

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `max` | `max` | `number \| undefined` | – | yes | The most avatars to show; the rest are counted as "+N". Unset shows all. |
| `label` | `label` | `string \| undefined` | – | yes | The group's accessible name ("Project members"). |
| `size` | `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | yes | Size of the slotted avatars (through `--ui-avatar-size`) and of the count. |

Also exported: `initialsOf(name)` (first letter of the first and last word, upper-cased, whole code points).

## Events

None: both are static.

## Slots

| Element | Slot | Content |
| --- | --- | --- |
| `ui-avatar` | `icon` | Fallback icon when there is no image and no initials. Default: a person glyph. |
| `ui-avatar-group` | default | The avatars (`ui-avatar`, or images of the same size). |

## CSS parts, custom states and custom properties

`ui-avatar`: part `icon` (wrapper of the fallback icon). Custom properties `--ui-avatar-size`, `--ui-avatar-bg`
(`--ui-color-selection-bg`), `--ui-avatar-color` (`--ui-color-selection-fg`), `--ui-avatar-radius`.

`ui-avatar-group`: part `count` (the "+N", from the fixed list since RFC-0017). Custom properties
`--ui-avatar-group-overlap` (`--ui-space-2`) and `--ui-avatar-group-ring-color` (`--ui-color-surface-default`).

No custom states.

## Methods

None.

## Keyboard map

None: neither is focusable.

## Accessibility

`ui-avatar` puts `role="img"` with `aria-label` from `label` on a wrapper in its shadow root; the `<img>` inside has
`alt=""`, so there is exactly one image named by the person's name, whether the picture, the initials or the icon shows.
Without `label` the wrapper is `aria-hidden`: the avatar is decorative, which suits an avatar next to a visible name.

`ui-avatar-group` puts `role="group"` with `aria-label` from `label` on a wrapper around its default slot. Avatars beyond
`max` are `display: none`, so they leave the accessibility tree, and the visible "+N" text is read in their place. No ID
reference crosses a shadow boundary.

Forced colours: avatars and the count get a `CanvasText` border, since their backgrounds are replaced.

## Form association

Not form controls.

## Size, core modules and SSR

Both `@size simple`, each with its own entry (`@heliumui/ui/avatar`, `@heliumui/ui/avatar-group`). Core: `UiElement`
only. The group does not import the avatar.

SSR: `ui-avatar` renders fully. `ui-avatar-group` renders its count on the server, but hiding the avatars beyond `max`
uses a constructed stylesheet, so on a server-rendered page every avatar shows until the element hydrates.

## Built-in strings and formatting

None; no new translation keys. The count is "+" and ASCII digits. Initials keep the reading order of the name, so they
need no mirroring; the group overlaps with logical margins, so it runs right to left in RTL.

## Alternatives considered

- **Group renders `<ui-avatar>` from data:** breaks the rule against nested custom elements and loses rich avatars.
- **Hiding overflow avatars with the `hidden` attribute:** changes the app's light DOM, which frameworks own, and would
  clobber an author's own `hidden`. Manual slot assignment (`slot.assign()`) cannot be declared in declarative shadow
  DOM, so it would never hide anything after SSR hydration. The group therefore adopts a per-instance constructed
  stylesheet with `::slotted(:nth-child(n + max+1)) { display: none !important }` (CSP-safe; constructed stylesheets
  are not inline styles).
- **`name` for the person's name:** `name` is the shared form-field prop; `label` is the shared accessible-name prop
  (as `ui-icon-button` chose `icon` over `name`).

## Open questions

- `!important` outside `:host([hidden])` (TDD §9): the overflow rule uses it so a page rule like
  `ui-avatar { display: inline-block }` cannot reveal hidden avatars. Recorded as a deviation in TDD §9.
- The "+N" count is not translatable and has no accessible name of its own ("+3" is read as "plus 3"). A
  `count-label` attribute (for example "3 more members") can be added without a breaking change; there is no budget
  for a translation key.
- A clickable count that lists the hidden people (popover or tooltip) is left to the app.
- Presence or status indicators (online dot) and an `xl` size.
- Design: sizes (24/32/48 px), initials at 40% of the size, `selection` colours for initials, the overlap and ring.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
