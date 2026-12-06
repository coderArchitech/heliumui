---
status: accepted
date: 2026-12-04
tag: ui-link
class: UiLink
priority: P0
task: P1-04
size-tier: simple
---

# RFC-0006: `ui-link`

Follow the **Component API standard** in the PRD. Templates render no other custom elements (TDD §13), and `lit` is the
only runtime dependency.

## Problem and use cases

Navigation inside running text (help text, notices, table cells) and on its own ("View all invoices", card footers).
PRD catalogue: "Standalone and inline, external-link indicator".

Not for: actions (`ui-button`), button-styled navigation (`ui-button href`), breadcrumbs (`ui-breadcrumbs`).

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `href` | `href` | `string \| undefined` | – | yes | The URL. Without it the link is not focusable or announced; development builds warn. |
| `target` | `target` | `'_blank' \| '_self' \| '_parent' \| '_top' \| undefined` | – | yes | Where to open `href`. |
| `rel` | `rel` | `string \| undefined` | – | yes | Link relationship. Default for a new tab: `noopener noreferrer`. |
| `variant` | `variant` | `'inline' \| 'standalone'` | `'inline'` | yes | Inline (underlined, inherits font) or standalone (label font, underline on hover). |
| `external` | `external` | `boolean` | `false` | yes | Shows the external-link icon; opens in a new tab unless `target` is set. |

## Events

No custom events. The native `click` bubbles from the inner link.

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `click` (native) | The user follows the link | – | yes (native; prevents navigation) |

## Slots

| Slot | Content |
| --- | --- |
| (default) | The link text. |

## CSS parts, custom states and custom properties

Parts: `control` (the native `<a>`), `icon` (external-link icon wrapper, only with `external`). No custom states.

Custom properties: `--ui-link-color`, `--ui-link-color-hover`.

## Methods

`focus()` (inherited; `delegatesFocus`).

## Keyboard map

`linkKeyboard` (native link):

| Key | Action |
| --- | --- |
| Enter | Follow the link |

## Accessibility

[APG link](https://www.w3.org/WAI/ARIA/apg/patterns/link/). Single native control: `<a href>` in the shadow root with
`delegatesFocus`; the host is `display: inline`, so the link wraps with the text around it. A link that opens a new tab
appends visually hidden "(opens in a new tab)" to its name (WCAG G201). The external icon is decorative. Inline links
stay underlined (WCAG 1.4.1). Forced colours: `LinkText`. No ID references.

## Form association

Not a form control.

## Size, core modules and SSR

`@size simple`. Core: `UiElement`, `focusRing`, the new `externalLink` glyph (`@heliumui/core/icons`) and
`LocalizeController` (shared controller, created only for links that open a new tab, so other links do not subscribe
to language changes). SSR: full; on the server the new-tab text is English (`en`), and the client re-renders it in the
page language.

## Built-in strings and formatting

New translation key `opensInNewTab` (`'opens in a new tab'`), rendered in parentheses after the link text. Apps that
register their own translations add it (a type error otherwise).

## Alternatives considered

- Styling a slotted light-DOM `<a>` instead of rendering one: breaks the "semantics in the shadow root" rule and the
  shared API (`href` attribute).
- A separate `new-tab` indicator: the external icon plus spoken text covers it; `target="_blank"` alone also speaks.

## Open questions

- `external` implies `target="_blank"` unless `target` is set. Some teams prefer external links in the same tab; they set
  `target="_self"`.
- The external icon does not mirror in RTL (it is not a directional arrow in most RTL guidelines); revisit with design.
- No `download`, `hreflang` or `disabled` (links cannot be disabled). Can be added without a breaking change.
- `@status experimental` until design and accessibility sign-off, NVDA/VoiceOver passes and Firefox/WebKit runs.
