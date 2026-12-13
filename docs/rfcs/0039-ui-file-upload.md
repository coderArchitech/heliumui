---
status: accepted
date: 2026-12-10
tag: ui-file-upload
class: UiFileUpload
priority: P1
task: P2-18
size-tier: medium
---

# RFC-0039: `ui-file-upload`

## Problem and use cases

PRD: "Drag and drop, multiple files, type and size checks, progress, retry". Expense claims, support tickets, contract
and invoice uploads, data imports. A bare `<input type="file">` has no drop zone, no list (removing one file is
impossible), no size check, no progress and no consistent styling. TDD §20: a hidden native `input type=file` plus a drop
zone that is a button (Enter or Space opens the picker); `accept` and `max-size` validated before upload; uploading is the
app's job through `upload(file, onProgress, signal)`. TDD §10: the form value is `FormData` with each `File` under
`name`; it is not restored.

Not for: image cropping or camera capture (build on top), pasting text.

## Properties and attributes

| Property | Attribute | Type | Default | Reflects | Description |
| --- | --- | --- | --- | --- | --- |
| `files` | – | `File[]` | `[]` | – | `@model files change`. Accepted files. From code: replaces the list without checks, uploads or events; the same files again change nothing; `null` clears. |
| `name`, `disabled`, `required`, `readonly` | same | | | yes | `FormAssociated`. `readonly`: no adding or removing. `value`/`defaultValue` are inherited and unused. |
| `label`, `hint` | same | `string` | `''` | yes | Label and help text (plus slots). |
| `accept` | `accept` | `string` | – | yes | Extensions, MIME types and `type/*`, comma-separated, as on native inputs. |
| `multiple` | `multiple` | `boolean` | `false` | yes | Without it, a new file replaces the current one (a drop of several takes the first). |
| `maxSize` | `max-size` | `number` | – | yes | Bytes. |
| `upload` | – | `(file, onProgress, signal) => Promise` | – | – | Called for each accepted file when it is added and on Retry. `onProgress(fraction)`; `signal` aborts when the file is removed, the form is reset or the element disconnects. |

## Events

| Event | Fires when (user action) | `detail` type | Cancelable |
| --- | --- | --- | --- |
| `input` | The user adds or removes accepted files (picker, drop, Remove) | – | no |
| `change` | With `input` | – | no |

Rejected files and upload results fire nothing: the app owns the `upload` promise. The native picker's `input` event is
stopped inside the shadow root.

## Slots

| Slot | Content |
| --- | --- |
| `label` | Rich label content. |
| `hint` | Rich help text, for example the allowed types and size. |

## CSS parts, custom states and custom properties

Parts: `label`, `field` (the drop zone), `control` (the button), `icon`, `hint`, `error`, `body` (the file list). States
`:state(dragging)`, `:state(user-invalid)`. Custom properties `--ui-file-upload-radius`, `-bg`, `-border-color`. Rows
carry `data-status` (`ready`, `uploading`, `done`, `error`, `rejected`) for the component's own styles; they are not
parts (the part vocabulary has no row name).

## Methods

None beyond the `FormAssociated` API and `focus()` (the drop zone).

## Keyboard map

Exported as `fileUploadKeyboard`.

| Key | Action |
| --- | --- |
| Enter, Space | Drop zone: open the file picker |

Remove and Retry are native buttons in the tab order after the drop zone.

## Accessibility

Single native control (TDD §12) plus a data-driven list in the same shadow root. The drop zone `button` is named by the
label and its visible text (`aria-labelledby="label drop"`, WCAG 2.5.3 label in name; axe `label-content-name-mismatch`
flagged the label-only name) and described by the hint and the error live region. Drag and drop always has the button
alternative (WCAG 2.5.7). The list is a `list` named by the label; uploads use native `<progress>` named by the file
name; Remove and Retry are named "Remove report.pdf" through `aria-labelledby` on a hidden word plus the name (no string
concatenation). Removing moves focus to the next row's Remove, else the previous one, else the drop zone. Rejections,
completions and failures (assertive) go through `announce()` (TDD §12 lists file upload as an `announce()` user). No ID
reference leaves the shadow root.

## Form association

`FormAssociated(UiElement)`; `formValue()` is a `FormData` with each accepted `File` under `name` (`null` without a
name; refreshed when `name` changes late, for React), `formState()` `null`, `formStateRestoreCallback` ignores state.
Validity mirrors the hidden native file input, whose `files` are set to the accepted files with a `DataTransfer`, so the
`required` message is the browser's. `form.reset()` aborts uploads and clears the list.

## Size, core modules and SSR

`medium` (3.5 kB of 4). `FormAssociated`, `HasSlotController`, `LocalizeController`, `announce()`, the `check` and `close`
glyphs (already in the base runtime); the upload glyph is inline SVG. SSR: server-rendered in the Next and Nuxt playgrounds and hydrated (`e2e/ssr.spec.ts`); `DataTransfer` is only used
after the first update. Cross-framework e2e: `/scenarios/order-form` (the real file chooser and a drop).

## Built-in strings and formatting

New keys `dropFiles`, `fileTooLarge(max)`, `fileTypeNotAllowed`, `retry`, `uploaded`, `uploadFailed`; `remove` reused. Sizes
are formatted with `Intl.NumberFormat` unit style (`byte`, `kilobyte`, `megabyte`, `gigabyte`, decimal multiples, short
display). Rows and buttons follow the inline direction.

## Alternatives considered

- Native `<input type="file">` styled with `::file-selector-button`: no drop zone, no per-file removal, no progress.
- One `ui-file-upload-item` element per file: would nest custom elements (TDD §13) and need light-DOM management.
- Uploading inside the component with `fetch`: TDD §20 leaves the transport to the app (auth, signed URLs, chunking).
- `ui-reject` and `ui-upload` events: left out; the list shows rejections and the app owns upload results.

## Open questions

- Uploads in progress do not block form submission; apps that need that set `setCustomValidity()` until their promises
  settle. A built-in "uploading" validity state could follow.
- No maximum file count (`max-files`) and no image previews yet.
- The core `localize` budget is now exactly full (1500 of 1500 B) after the number input and file upload keys; the next
  translation key needs a budget decision or a saving elsewhere in `@heliumui/core/localize`.
