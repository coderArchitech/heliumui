---
'@heliumui/ui': minor
'@heliumui/core': minor
'@heliumui/react': minor
'@heliumui/angular': minor
'@heliumui/vue': minor
---

New `<ui-file-upload>` (experimental), defined by `@heliumui/ui/file-upload`: a drop zone and file list for attaching files to a form.

```js
const files = document.querySelector('ui-file-upload'); // <ui-file-upload label="Receipts" name="receipts" accept=".pdf,image/*" max-size="5000000" multiple>
files.upload = (file, onProgress, signal) => myUpload(file, { onProgress, signal });
```

- Drag files onto the drop zone or press it (Enter, Space, click) to open the file picker.
- `accept` and `max-size` are checked when files are added; rejected files are listed with the reason, announced and not submitted.
- `files` (the accepted `File[]`) is submitted under `name`, one entry per file; `required` and `form.reset()` work as on native inputs. Files are never restored on back/forward.
- With `upload(file, onProgress, signal)`, each file uploads at once with a progress bar; failed uploads can be retried, and removing a file aborts its upload.
- `input` and `change` fire when the user adds or removes files, never when `files` is set from code.
- Generated `FileUpload` (React), `UiFileUpload` (Vue, `v-model` with `File[]`) and a new Angular `UiFileValueAccessor` (`files`, on `change`).

`@heliumui/core/localize`: new translation keys `dropFiles`, `fileTooLarge`, `fileTypeNotAllowed`, `retry`, `uploaded` and `uploadFailed`. Apps that register their own `Translation` objects must add them.
