# @heliumui/core

## 0.1.0

### Minor Changes

- [#13](https://github.com/coderArchitech/heliumui/pull/13) [`c60a8e9`](https://github.com/coderArchitech/heliumui/commit/c60a8e9563dacfba1750c9737958a0a86fdd76f7) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `@heliumui/core/date` entry with plain-date helpers for date components: `PlainDate` (`{ year, month, day }`), ISO 8601 reading and writing (`parseISODate`, `toISODate`), calendar arithmetic (`addDays`, `addMonths`, `daysInMonth`, `compareDates`, `clampDate`, `dayOfWeek`, `startOfWeek`, `today`), the first day of the week from `Intl.Locale` week info (`firstDayOfWeek`, Monday where unavailable), and locale-aware numeric formatting and parsing from `formatToParts` (`formatDate`, `parseDate`, `parseDateRange`, `dateFieldOrder`), so `26.11.2026` reads as November 26 in German and `11/26/2026` in US English.

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`972b348`](https://github.com/coderArchitech/heliumui/commit/972b34831a5ae1e0650db149ac0b0b3554a3cb6f) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Add two keyboard controllers for composite widgets, each its own entry point:
  
  - `@heliumui/core/roving-tabindex`: `RovingTabindexController` keeps one item tabbable and moves focus with the arrow keys, Home and End. ArrowLeft and ArrowRight swap in right-to-left text. Options for orientation, wrapping, which items to skip, and an `onMove` callback that runs only on key presses. `rovingTabindexKeyboard` lists its keys as data.
  - `@heliumui/core/typeahead`: `TypeaheadController` jumps to an item by typing the first letters of its text (500 ms buffer, case-insensitive, repeated letters cycle through matches).

- [#1](https://github.com/coderArchitech/heliumui/pull/1) [`0c06f69`](https://github.com/coderArchitech/heliumui/commit/0c06f69eb17f9cc2b230619787dab69e04b2b088) Thanks [@coderArchitech](https://github.com/coderArchitech)! - First release of `@heliumui/core` and the `@heliumui/ui` package skeleton. Both ship as unbundled ES2022 modules (one file per source module) with TypeScript declarations.
  
  `@heliumui/core` provides:
  
  - `UiElement`, the base class for `ui-*` components: shared host styles (`UiElement.baseStyles`), `emit()` for bubbling, composed events, a dev-only `warn()`, and `UiElement.version`.
  - `define(tag, ctor)` from `@heliumui/core/define`. Defining a tag that already exists never throws. In development builds, a second copy of the library claiming the same tag logs one warning that says how to fix it.
  - `defineWithPrefix(prefix, { name: Class })`, which registers components under your own prefix (`<acme-button>`) so two library versions can share a page.
  - A global version registry. Run `globalThis[Symbol.for('heliumui.ui.versions')]` in the console to see which library versions a page loaded.
  - `@heliumui/core/env`, which exports `DEV`. It is `true` under the `development` export condition (dev servers) and `false` otherwise, so dev-only warnings are removed from production builds.
  
  All modules can be imported in Node without a DOM, for server-side rendering.
  
  `@heliumui/ui` does not contain any components yet.

- [#1](https://github.com/coderArchitech/heliumui/pull/1) [`0c06f69`](https://github.com/coderArchitech/heliumui/commit/0c06f69eb17f9cc2b230619787dab69e04b2b088) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Add the shared runtime that `ui-*` components build on. Each module has its own entry point (for example `@heliumui/core/overlay`), and the root entry re-exports them. Every entry point can be imported in Node without a DOM.
  
  - `FormAssociated(UiElement)` (`@heliumui/core/form-associated`) makes a component a real form control. Its value appears in `FormData` under `name`. `form.reset()` restores the `value` attribute, and back/forward navigation restores the value. A disabled `<fieldset>` disables the control. Constraint validation blocks submission. Errors render inline, not as the browser's bubble, and only after the user leaves the field or tries to submit: the `:state(user-invalid)` custom state and the `data-user-invalid` attribute are set then. `setCustomValidity()`, `checkValidity()`, `reportValidity()`, `validity`, `validationMessage` and `willValidate` work as on native inputs. Setting `value` from code fires no events.
  - `focusFirstInvalid(form)` focuses the first invalid control in a form, native or custom.
  - `OverlayController` (`@heliumui/core/overlay`) opens popovers and dialogs in the browser's top layer. Escape, outside clicks and backdrop clicks close them. Focus returns to where it was before the overlay opened. It fires `ui-open`, and a `ui-close` event with `detail.source` that you can cancel to keep the overlay open (except for light dismiss of `popover="auto"`, which the browser has already done). In browsers without CSS anchor positioning it loads a small positioning fallback (567 B compressed) the first time an overlay opens.
  - `PresenceController` waits for enter and exit transitions before reporting that an overlay has opened or closed. It does not wait when the user prefers reduced motion.
  - `LocalizeController` and `registerTranslation()` (`@heliumui/core/localize`) supply built-in strings in the page's language. `lang` is read from the nearest `lang` attribute, also through shadow roots. They also provide cached `Intl` date, number and relative-time formatting and the text direction. `createPseudoTranslation()` builds an accented, about 40% longer pseudo-locale (`en-XA`) for finding clipped text.
  - `announce(message, { politeness })` (`@heliumui/core/announce`) reads a message to screen-reader users through a polite or assertive live region.
  - `ResizeController` reports size changes through a single `ResizeObserver` shared by the whole page.
  - `HasSlotController` tells a component whether a slot has content, so it can skip empty wrappers.
  - `focusRing(selector)` (`@heliumui/core/styles`) adds the token-based focus ring on `:focus-visible`, with a forced-colours fallback.
  - `@heliumui/core/icons` provides internal glyphs (check, minus, close, chevrons, calendar, spinner) as inline SVG templates, with `glyphStyles` to mirror directional glyphs in right-to-left layouts.

- [#12](https://github.com/coderArchitech/heliumui/pull/12) [`4fde370`](https://github.com/coderArchitech/heliumui/commit/4fde370cf7e58ecca3b051bdbf39ecf671717bcd) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `<ui-data-grid>`: column reorder and pinning. Set `reorderable` and users can move a column by dragging its header (within its pinned group) or with Alt+Shift+ArrowLeft/ArrowRight, and pin or unpin it from a new column menu on each header (the dots button, or Alt+ArrowDown). The code loads only when it is used.
  
  ```js
  grid.reorderable = true;
  grid.columnOrder = saved.order; // ['team', 'name', ...]
  grid.columnPinning = saved.pinning; // { name: 'start' }
  grid.addEventListener('ui-column-move', (e) => save(e.detail));
  ```
  
  `ui-column-move` (`detail.column`, `columnOrder`, `columnPinning`) is cancelable and fires on user changes only. A `resizable` grid gets the column menu too, with Wider and Narrower, so columns can be resized without dragging. New `@heliumui/core/localize` keys: `columnOptions(column)`, `moveColumnLeft`, `moveColumnRight`, `pinColumnLeft`, `pinColumnRight`, `unpinColumn`, `widenColumn`, `narrowColumn` and `columnMoved(column, position)`.

- [#12](https://github.com/coderArchitech/heliumui/pull/12) [`f602dcd`](https://github.com/coderArchitech/heliumui/commit/f602dcdd29bdb4b67166e108a543dea589d87b1b) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `<ui-data-grid>`: column resize. Set `resizable` and users can drag the edge of a header, or press Alt+ArrowLeft or Alt+ArrowRight on it, to change a column's width (within its `minWidth` and `maxWidth`). The code loads only when `resizable` is set.
  
  ```js
  grid.resizable = true;
  grid.columnWidths = saved; // { name: 220 }: restore a layout
  grid.addEventListener('ui-column-resize', (e) => save(e.detail.columnWidths));
  ```
  
  `ui-column-resize` (`detail.column`, `width`, `columnWidths`) fires once per drag or key press and is cancelable; setting `columnWidths` from code fires nothing. The new width is announced with the new `@heliumui/core/localize` key `columnResized(column, width)`.

- [#14](https://github.com/coderArchitech/heliumui/pull/14) [`043724c`](https://github.com/coderArchitech/heliumui/commit/043724c837fa8efcff998b859c8f94dc547bcefe) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-combobox>` (experimental), defined by `@heliumui/ui/combobox`: a text field with a list of suggestions that the user filters by typing and picks one from.
  
  ```js
  const country = document.querySelector('ui-combobox');
  country.options = [{ value: 'de', label: 'Germany' }, { value: 'fr', label: 'France' }];
  // or load them as the user types:
  country.loadOptions = (query, signal) => fetch(`/api/countries?q=${query}`, { signal }).then((r) => r.json());
  ```
  
  - Options are data (`{ value, label, disabled? }`), filtered by label with the match marked; lists over 100 options render only the rows in view.
  - `loadOptions(query, signal)` is called on open and 150 ms after the last keystroke; a newer call aborts the older one.
  - `free-text` accepts text that matches no option. The value is a string submitted under `name`; `required` and `form.reset()` work as on native inputs.
  - `input` and `change` fire only on user actions, never when `value` is set from code. Arrow keys, Enter and Escape follow the APG combobox pattern; focus stays in the text field.
  - Generated `Combobox` (React), `UiCombobox` (Vue, `v-model`) and the Angular `UiTextValueAccessor`.
  
  `@heliumui/core/localize`: new translation key `noResults`. Apps that register their own `Translation` objects must add it.

- [#11](https://github.com/coderArchitech/heliumui/pull/11) [`0f62cd9`](https://github.com/coderArchitech/heliumui/commit/0f62cd9c7353d882671eb71696d41998e9ea1e68) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-data-grid>` (experimental), defined by `@heliumui/ui/data-grid`: a data grid for large data sets.
  
  ```js
  grid.columns = [
    { id: 'name', header: 'Name', pinned: 'start' },
    { id: 'salary', header: 'Salary', align: 'end', format: (v) => money.format(v) },
  ];
  grid.rows = rows; // 100,000 rows scroll smoothly
  ```
  
  - Rows, and above 30 columns the columns too, are virtualised; the header is sticky and columns can be pinned to either edge.
  - Cells from `format` (text), `cell` (a Lit template) or `renderCell` (mount a framework component; returns a cleanup).
  - APG grid keyboard (exported as `dataGridKeyboard`): arrows, Home/End, Ctrl+Home/End, Page Up/Down; Enter or a double click fires `ui-row-activate`.
  - Sorting by header (Shift+click for multi-sort) with `sort` and a cancelable `ui-sort-change`; `selection="single"` or `"multiple"` with `selected` keys and a cancelable `ui-selection-change`. Sort changes and selection counts are announced.
  - Filtering: `filter` on a column adds a filter row (loaded on demand) with text, number range, date range and set controls; `filters` and a cancelable `ui-filter-change`. The row count is announced.
  - `scrollToIndex()` and `ui-viewport-change` (the rows in view, for analytics or prefetching).
  
  `@heliumui/core/localize`: new translation keys `sortedAscending(column)`, `sortedDescending(column)`, `sortCleared`, `filterColumn(column)`, `filterFrom`, `filterTo`, `filterAll` and `rowCount(count)`.

- [#13](https://github.com/coderArchitech/heliumui/pull/13) [`389e5ad`](https://github.com/coderArchitech/heliumui/commit/389e5ad983cfb6c2a6384c2aacf5a809d11aee4a) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-date-picker>` (experimental), defined by `@heliumui/ui/date-picker`: a form field for one date, typed in the locale's order or picked from a calendar popover.
  
  ```html
  <ui-date-picker label="Start date" name="start" value="2026-11-26" min="2026-01-01" required></ui-date-picker>
  ```
  
  - The value is an ISO 8601 date, submitted under `name`; `form.reset()`, `required`, `min` and `max` work as on native inputs. `isDateDisabled(iso)` rejects other dates.
  - Typed text (`11/26/2026`, `26.11.2026`, ISO) is read on Enter or blur; `input` and `change` fire only when the user commits a different value, never when `value` is set from code.
  - ArrowDown opens the calendar (APG date grid keys), Escape closes it, and focus returns to the field.
  - Generated `DatePicker` (React), `UiDatePicker` (Vue, `v-model`) and the Angular value accessor.
  
  `@heliumui/core/localize`: new translation keys `chooseDate`, `invalidDate` and `dateUnavailable`; `cached()` (the shared `Intl` formatter cache) is exported. Apps that register their own `Translation` objects must add the keys.

- [#13](https://github.com/coderArchitech/heliumui/pull/13) [`9f4c072`](https://github.com/coderArchitech/heliumui/commit/9f4c072b626f8c5fa35271d2899d015be2db638c) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-date-range-picker>` (experimental), defined by `@heliumui/ui/date-range-picker`: a form field for a period, typed in the locale's order, picked in a two-month calendar or chosen from presets.
  
  ```html
  <ui-date-range-picker label="Stay" name="stay" value="2026-11-26/2026-12-03"></ui-date-range-picker>
  ```
  
  - The value is an ISO 8601 interval (`2026-11-26/2026-12-03`) with read-only `start` and `end`; a form receives `stay-start` and `stay-end`. `form.reset()`, `required`, `min` and `max` work as on native inputs.
  - The first pick starts the range and the second ends it, with a hover preview between; Escape clears a started range.
  - `presets` takes `{ label, start, end }` objects, shown as buttons beside the calendar.
  - `input` and `change` fire only when the user commits a different range, never when `value` is set from code.
  - Generated `DateRangePicker` (React), `UiDateRangePicker` (Vue, `v-model`) and the Angular value accessor.
  
  `@heliumui/core/localize`: new translation key `presets`. Apps that register their own `Translation` objects must add it.

- [#9](https://github.com/coderArchitech/heliumui/pull/9) [`aa01f81`](https://github.com/coderArchitech/heliumui/commit/aa01f818e83590357edad313e62a0df27ead316f) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-dialog>` (experimental), defined by `@heliumui/ui/dialog`: a modal dialog in a native `<dialog>`, with `confirm()` and `alert()` helpers.
  
  ```js
  import { confirm } from '@heliumui/ui/dialog';
  if (await confirm({ label: 'Delete 3 files?', message: 'You cannot undo this.', confirmLabel: 'Delete', danger: true })) {
    remove();
  }
  ```
  
  - `open` (or `show()`/`hide()`) opens and closes it without events; Escape, the close button and, with `light-dismiss`, a backdrop click fire a cancelable `ui-close` (`escape`, `close-button`, `backdrop`).
  - Focus moves to `[autofocus]`, the first focusable element or the dialog, and returns on close; page scrolling is locked while any dialog is open.
  - `label` (or the `label` slot), `footer` slot, `size` (`sm`, `md`, `lg`), `alert` (`role="alertdialog"`, no close button).
  
  `@heliumui/core`: new `@heliumui/core/modal` (modal stack, counted scroll lock, `onModalChange()`, `placeInModal()`). `announce()` now writes into the topmost open modal dialog, where screen readers can read it, instead of the inert page.

- [#14](https://github.com/coderArchitech/heliumui/pull/14) [`be79044`](https://github.com/coderArchitech/heliumui/commit/be79044d2934c5ca4d286972b4b5c12ae9654b51) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-file-upload>` (experimental), defined by `@heliumui/ui/file-upload`: a drop zone and file list for attaching files to a form.
  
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

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`351028f`](https://github.com/coderArchitech/heliumui/commit/351028f44836537f4ac19f5e73004c632f85de24) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-link>` (experimental), imported from `@heliumui/ui/link`: a native link for running text (`variant="inline"`, the default, underlined) or on its own (`variant="standalone"`).
  
  ```html
  <p>Read <ui-link href="/billing">how billing works</ui-link>.</p>
  <ui-link href="https://partner.example" external>Partner site</ui-link>
  ```
  
  - `external` shows an external-link icon and opens the link in a new tab unless `target` is set.
  - Every link that opens a new tab gets `rel="noopener noreferrer"` (unless `rel` is set) and visually hidden text, "(opens in a new tab)", for screen readers.
  - `@heliumui/core`: new `externalLink` glyph in `@heliumui/core/icons`, and a new translation key `opensInNewTab`. If you register your own translations, add it; TypeScript reports it as missing.

- [#18](https://github.com/coderArchitech/heliumui/pull/18) [`6978068`](https://github.com/coderArchitech/heliumui/commit/6978068918d5645d6ef647a048f968f9ef9a9630) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-list>` (experimental), imported from `@heliumui/ui/list`: a keyboard-navigable list whose items the user can select and activate. Lists longer than 100 items render only the items in view.
  
  ```html
  <ui-list label="Reviewers" selection="multiple"></ui-list>
  <script type="module">
    const list = document.querySelector('ui-list');
    list.items = [
      { value: 'ada', label: 'Ada Lovelace', description: 'Analyst' },
      { value: 'grace', label: 'Grace Hopper' },
    ];
    list.addEventListener('ui-selection-change', (e) => console.log(e.detail.selected));
  </script>
  ```
  
  - `selection` is `none` (items are actions), `single` or `multiple`; `selected` holds the selected values, and user changes fire a cancelable `ui-selection-change`.
  - Enter, a double click (or a click when `selection` is `none`) fires `ui-item-activate`.
  - `renderItem(item, index)` draws custom item content; `scrollToIndex()` scrolls an item into view.
  
  `TypeaheadController` from `@heliumui/core/typeahead` now also matches data items (pass `text`, and `skip` for disabled ones).

- [#14](https://github.com/coderArchitech/heliumui/pull/14) [`55cead0`](https://github.com/coderArchitech/heliumui/commit/55cead0bff2286cb7b958cfd3ceaa86b3cd5398e) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-number-input>` (experimental), defined by `@heliumui/ui/number-input`: a field for a number with stepper buttons, shown and typed in the user's number format.
  
  ```html
  <ui-number-input label="Seats" name="seats" min="1" max="500" value="25"></ui-number-input>
  ```
  
  - The number shows in the page language's format (`1,234.5`, `1.234,5`) and is read back from it; `formatOptions` takes `Intl.NumberFormat` options such as a currency or unit.
  - `value` is a plain number string submitted under `name`; `valueAsNumber` is the number (`NaN` when empty).
  - `min`, `max` and `step` bound the stepper buttons and the APG spinbutton keys (arrows, Page Up/Down, Home/End) and are validated with the browser's messages; text that is not a number shows "Enter a number.".
  - `input` fires per edit and step, `change` when the user commits a different value; neither fires when the value is set from code.
  - Generated `NumberInput` (React), `UiNumberInput` (Vue, `v-model` with a number) and the Angular `UiNumberValueAccessor` (`valueAsNumber`).
  
  `@heliumui/core/localize`: new `LocalizeController#parseNumber(text, options)` and translation keys `increment`, `decrement` and `invalidNumber`. Apps that register their own `Translation` objects must add the keys.

- [#10](https://github.com/coderArchitech/heliumui/pull/10) [`4dd2f62`](https://github.com/coderArchitech/heliumui/commit/4dd2f62c866beb4aa52292b252bb411c3e042a93) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-pagination>` (experimental), defined by `@heliumui/ui/pagination`.
  
  ```html
  <ui-pagination total="248" page="3" page-size="10"></ui-pagination>
  ```
  
  - Previous and next, page numbers with gaps past 7 pages, the range shown ("21–30 of 248"), and a "Rows per page" select when `pageSizes` is set.
  - `ui-change` (cancelable, `detail.page` and `detail.pageSize`) fires when the user asks for a page or size; setting properties from code fires nothing.
  
  `@heliumui/core/localize`: new translation keys `pagination`, `previousPage`, `nextPage`, `goToPage(page)` and `itemRange(start, end, total)`. Apps that register their own `Translation` objects must add them (TypeScript reports the missing keys).

- [#8](https://github.com/coderArchitech/heliumui/pull/8) [`901be9c`](https://github.com/coderArchitech/heliumui/commit/901be9c2b2b33b8d10a947368944bc75a0b89dc9) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-radio-group>` and `<ui-radio>` (experimental), both defined by `@heliumui/ui/radio-group`: a labelled set of options of which the user picks exactly one, submitted as one value.
  
  ```html
  <ui-radio-group label="Plan" name="plan" value="pro" required>
    <ui-radio label="Free" value="free"></ui-radio>
    <ui-radio label="Pro" value="pro"></ui-radio>
    <ui-radio label="Team" value="team"></ui-radio>
  </ui-radio-group>
  ```
  
  - The group is the form control: it submits the checked radio's `value` under its `name` (nothing while none is checked). The `value` attribute is the initial choice and what `form.reset()` restores.
  - One tab stop. The arrow keys move between the options and check them (left and right are mirrored in right-to-left text), Home and End go to the first and last, Space checks the focused option. Disabled options are skipped; a `readonly` group lets people look through the options without changing the choice.
  - `required` needs a choice; the error shows after focus leaves the group or a submit attempt.
  - `value` and `change` are the binding pair: Vue `v-model` (`UiRadioGroup` wrapper), Angular forms (`UiSelectValueAccessor`), React `value` plus `onChange` on `RadioGroup` with `Radio` children. Setting `value` from code fires no events.
  - `label`/`hint` (attributes or slots) and `orientation="horizontal"` on the group; `label` (attribute or slot), `value` and `disabled` on each radio.
  
  `ui-checkbox-group` and `ui-radio-group` show a translated "Select at least one option." / "Select an option." when `required` and empty, instead of the browser's message for their hidden control. Translations gain the keys `selectAtLeastOne` and `selectOne` (`@heliumui/core/localize`); apps that register their own translation add them.

- [#10](https://github.com/coderArchitech/heliumui/pull/10) [`cc44549`](https://github.com/coderArchitech/heliumui/commit/cc445496d7c6424fe2e0739215bb5c2ee5e7acfe) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-table>` (experimental), defined by `@heliumui/ui/table`: a styled, semantic data table for up to a few hundred rows.
  
  ```js
  table.columns = [
    { id: 'name', header: 'Name', sortable: true },
    { id: 'seats', header: 'Seats', sortable: true, align: 'end' },
  ];
  table.rows = [{ id: '1', name: 'Ada', seats: 12 }];
  ```
  
  - Sortable headers (`aria-sort`), sorted in the table or by the app (`manual-sort`); cancelable `ui-sort-change`.
  - `selection="single"` or `"multiple"` with `selected` keys and a cancelable `ui-selection-change`.
  - Sticky header inside a capped height (`--ui-table-max-height`), row height from the density tokens, `format` and `cell` renderers.
  
  `@heliumui/core/localize`: new translation keys `selectAllRows` and `selectRow(name)`.

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`c9d4b63`](https://github.com/coderArchitech/heliumui/commit/c9d4b635dce24d41cc31b871c6e0a66ff41c2cec) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-tag>` (experimental), imported from `@heliumui/ui/tag`: a compact label for keywords, applied filters and filter chips.
  
  ```html
  <ui-tag removable>Design</ui-tag>
  <ui-tag selectable selected>Open</ui-tag>
  ```
  
  - `removable` adds a remove button named "Remove" plus the tag text ("Remove Design"); Delete and Backspace remove too. The tag fires `ui-remove` and does not remove itself: remove it from your data and move focus (to the next tag, or the input that adds tags).
  - `selectable` makes the tag a toggle button (`aria-pressed`). Each user toggle fires `ui-change` with `detail.selected`; `preventDefault()` keeps the old state.
  - `size` (`sm`, `md`, `lg`) and `disabled`. Neither event fires when properties are set from code.
  - `@heliumui/core`: new translation key `remove` ("Remove"). If you register your own translations, add it; TypeScript reports it as missing.

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`16bb647`](https://github.com/coderArchitech/heliumui/commit/16bb6479e06e5b0ad7c4fe58e00ff72bbc53c7ab) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-textarea>` (experimental), imported from `@heliumui/ui/textarea`: a multi-line text field with a label, hint and inline validation, associated with its form like `ui-input`.
  
  ```html
  <ui-textarea name="feedback" label="Feedback" maxlength="200" resize="auto" required></ui-textarea>
  ```
  
  - `rows` (default 3) and `resize`: `vertical` (default), `none`, or `auto` to grow and shrink with the content up to `--ui-textarea-max-height`.
  - `maxlength` shows a translated character count under the field ("12 of 200 characters"), read with the field's description.
  - `value` and `input` are the binding pair for Vue `v-model`, Angular forms and React.
  
  `@heliumui/core`: translations gain the `characterCount(count, max)` key. Custom translation objects typed as `Translation` need to add it.

- [#8](https://github.com/coderArchitech/heliumui/pull/8) [`ce3d622`](https://github.com/coderArchitech/heliumui/commit/ce3d622415770f5224cf6ab8b1c0201f03db067f) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-tooltip>` (experimental), defined by `@heliumui/ui/tooltip`: a short text that describes a control, shown next to it on hover and on keyboard focus.
  
  ```html
  <ui-tooltip content="Moves the file to the trash for 30 days">
    <ui-icon-button slot="trigger" label="Delete" icon="trash"></ui-icon-button>
  </ui-tooltip>
  ```
  
  - Shows after the pointer rests on the trigger for `delay` ms (500 by default) and at once on keyboard focus; never on a click or tap.
  - Stays while the pointer moves onto it or the trigger has keyboard focus; hides when both are gone, or on Escape (WCAG 1.4.13).
  - Adds its text to the trigger's description (`aria-description`, on the inner button of `ui-button` and `ui-icon-button`), never its name.
  - `content` or slotted text, `placement` (`block-start` by default, flips and mirrors), `disabled`; `ui-open` and cancelable `ui-close` (`pointer`, `blur`, `escape`) on user actions only.
  
  `@heliumui/core`: `OverlayController` takes `returnFocus: false` for overlays that never take focus.

- [#10](https://github.com/coderArchitech/heliumui/pull/10) [`0cd20d0`](https://github.com/coderArchitech/heliumui/commit/0cd20d0a231b919b6b40a9573f714a4228b4925c) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-virtual-list>` (experimental), defined by `@heliumui/ui/virtual-list`: a scrolling list of any length that renders only the items in view.
  
  ```js
  list.items = Array.from({ length: 100_000 }, (_, i) => `Item ${i + 1}`);
  list.renderItem = (item) => html`<strong>${item}</strong>`;
  list.scrollToIndex(5000, 'start');
  ```
  
  - Every item has the same height: `item-size`, or the density's row height by default.
  - Items are a `list` with `aria-posinset`/`aria-setsize` for the whole list.
  
  `@heliumui/core/virtualizer` (new entry): `VirtualizerController` for components that window long lists (range, spacer size, scaled scrolling past browser height limits, `scrollToIndex`), and the pure `computeRange()`.

### Patch Changes

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`b285ae2`](https://github.com/coderArchitech/heliumui/commit/b285ae2f4c6616b023f3f44e4d55788cb0b89cb3) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-checkbox` renders about 35% faster (1,000 checkboxes: ~126 ms to ~74–83 ms in Chromium), and form controls do less work on first render:
  
  - `ui-checkbox` draws its check or dash glyph only when checked or indeterminate (the `icon` part is still there, empty when unchecked), and lays the box out with flexbox instead of grid. The host is now exactly as tall as its 24px target row (it was 2px taller from an inline line box).
  - `ui-checkbox`, `ui-input` and the `FormAssociated` mixin no longer write attributes for untouched defaults: a new element no longer gets `size="md"`, `hint=""` or `type="text"` attributes, and removing one of these attributes restores the default value. Set the property or attribute explicitly if your CSS selects on a default such as `[size='md']`.
  - `FormAssociated` sets the form value once on first render (the checkbox set it twice) and passes the inner control's `ValidityState` to `setValidity()` directly, which also makes the shared runtime 92 bytes smaller.

- [#21](https://github.com/coderArchitech/heliumui/pull/21) [`53623cb`](https://github.com/coderArchitech/heliumui/commit/53623cbedff01437693a225d54c203664b1a3936) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Smaller base runtime (6,999 → 6,967 B brotli) and `@heliumui/core/localize` (1,500 → 1,495 B), with no change in behaviour: the CSS in `UiElement.baseStyles` and `glyphStyles` is minified at build time, as component styles already were.

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`eed7530`](https://github.com/coderArchitech/heliumui/commit/eed753045bf13d022eaa22b6e9c4fcaf85854ec3) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Fixes found by the new settings-form e2e scenario (React, Angular, Vue and plain HTML):
  
  - `ui-checkbox-group` fires one `input` and one `change` per toggle to listeners on the group itself. Listeners on the group (`onChange` in React, `(change)` in Angular, `@change` in Vue) used to see the checkbox's own events as well.
  - `ui-checkbox` and `ui-switch`: `value` is the `value` attribute, as on a native checkbox. Setting it from code (as React and Vue do) sets `defaultValue` too, so `form.reset()` no longer turns it back into `on`.

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`e124211`](https://github.com/coderArchitech/heliumui/commit/e12421185f15775ba9ea5ec7a703ef134896b7d9) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Form controls (`ui-input`, `ui-checkbox` and anything built on `FormAssociated`) now remove their inline error as soon as the value becomes valid, instead of when the control loses focus. Before, the late removal shifted the layout under the pointer and could swallow the next click (for example on the submit button). The error still appears only after the user leaves the field or tries to submit. A changed custom message (`setCustomValidity()`) also shows right away, and `await el.updateComplete` already includes the re-render.

- [#17](https://github.com/coderArchitech/heliumui/pull/17) [`4ff1899`](https://github.com/coderArchitech/heliumui/commit/4ff1899ad6f0208151c8c0b777c80ad3e188fc38) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Opening a modal (`ui-dialog`, modal `ui-drawer`) no longer reserves a scrollbar gutter on pages that had no scrollbar. Before, such pages shifted by the scrollbar width when a modal opened, and an end-placed drawer stopped short of the window edge.

- [#34](https://github.com/coderArchitech/heliumui/pull/34) [`14fe447`](https://github.com/coderArchitech/heliumui/commit/14fe447bcfd2e12ad71bd2c66b669e28727ff758) Thanks [@coderArchitech](https://github.com/coderArchitech)! - An anchored panel (popover, tooltip, menu, select, combobox, date picker) now moves back into view when its trigger moves after it opened, for example when the page around it finishes laying out. Before, it could stay partly off-screen until the page scrolled or resized.

- [#32](https://github.com/coderArchitech/heliumui/pull/32) [`ec85793`](https://github.com/coderArchitech/heliumui/commit/ec857934c3930f98980c81377902f905322fabc1) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Anchored panels (popover, tooltip, menu, select, combobox, date picker) no longer sometimes stay partly off-screen in Safari on narrow screens. After a panel opens, scrolls or resizes, its position is checked again on the next frames until it holds, even when the first check found it inside the viewport.

- [#26](https://github.com/coderArchitech/heliumui/pull/26) [`8eef3d6`](https://github.com/coderArchitech/heliumui/commit/8eef3d62a10eca38eb705168a63f9968a1a7a19b) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Overlays no longer get cut off at the edge of a narrow viewport (WCAG 1.4.10 Reflow). `OverlayController` now shifts an anchored panel sideways so it stays 8px inside the viewport when it fits on neither side of its trigger. Before, CSS anchor positioning could only flip it. The panel stays next to its trigger. This covers `ui-tooltip`, `ui-popover`, `ui-menu` and its submenus, `ui-split-button`, `ui-select`, `ui-combobox`, `ui-multi-select`, `ui-date-picker` and `ui-date-range-picker`. The shift is an inline `transform` on the panel, so a `transform` you set on `::part(panel)` is overridden while the panel is shifted. `ui-select`, `ui-combobox`, `ui-multi-select` and `ui-menu` panels (submenus too) are also capped to the viewport width less 8px on each side.

- [#26](https://github.com/coderArchitech/heliumui/pull/26) [`639d6a4`](https://github.com/coderArchitech/heliumui/commit/639d6a489b331d70d8ed44a72955ea4d2f1162a3) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Overlay shift into view: re-check on the next frame while the shift is still changing, so a panel stays in view in engines that settle the anchored position (or switch to a fallback position) a frame late.

- [#19](https://github.com/coderArchitech/heliumui/pull/19) [`2da2114`](https://github.com/coderArchitech/heliumui/commit/2da211453f39073242808c222b2de5f2099c1ce6) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Server rendering with `@lit-labs/ssr` now works for every component, and each docs page shows its support level (full, shell or client only, from the new `@ssr` JSDoc tag in the manifest).
  
  - Fixed: rendering `ui-tabs`, `ui-stepper`, `ui-menu`, `ui-split-button`, `ui-checkbox-group`, `ui-field`, `ui-tree-item`, `ui-avatar-group` and every localised component (pagination, date pickers, calendar, combobox, multi-select, number input, file upload) threw on the server.
  - Fixed: hydrating server-rendered `ui-button`, `ui-input`, `ui-number-input`, `ui-menu-item` and `ui-tree-item` failed with a Lit hydration mismatch. `HasSlotController` keeps every slot wrapper for the render that hydrates and removes empty ones right after.
  - On the server, built-in strings use the element's own `lang` attribute (else English); the client switches to the nearest `lang` when it hydrates.

- [#18](https://github.com/coderArchitech/heliumui/pull/18) [`0d1a96e`](https://github.com/coderArchitech/heliumui/commit/0d1a96e0e3ddecf61b6d5294a90248ca688faaa5) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-tree>` and `<ui-tree-item>` (experimental), imported from `@heliumui/ui/tree`: a hierarchy with the APG tree keyboard, single or multiple selection and lazily loaded children.
  
  ```html
  <ui-tree label="Files" selection="single">
    <ui-tree-item value="src" label="src" expanded>
      <ui-tree-item value="index" label="index.ts"></ui-tree-item>
    </ui-tree-item>
    <ui-tree-item value="remote" label="Remote" lazy></ui-tree-item>
  </ui-tree>
  ```
  
  - Arrow keys move, expand and collapse (mirrored in RTL), `*` expands siblings, typing jumps by name.
  - `ui-selection-change` (cancelable) reports the selected values; `ui-open`/`ui-close` (cancelable) fire from the item the user toggled.
  - A `lazy` item fires a cancelable `ui-load-children` on its first expand and is busy until you add its children (or settle the promise passed to `event.detail.waitUntil()`).
  
  `RovingTabindexController` now moves from the innermost item when items are nested.

- [#28](https://github.com/coderArchitech/heliumui/pull/28) [`e1345d4`](https://github.com/coderArchitech/heliumui/commit/e1345d4a616b8e63490ca491dfe5f007ec29406b) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ResizeController` no longer makes WebKit log "ResizeObserver loop completed with undelivered notifications" while a page loads. This happened when a component such as `ui-data-grid` was observed before the document's first layout, for example in an Angular production build that loads its stylesheet asynchronously. WebKit reported the targets at 0 × 0 and then dropped their real sizes until the next frame. The controller now lays the document out once, a microtask after a batch of new targets, so the first entries carry the real size.
