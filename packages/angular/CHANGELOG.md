# @heliumui/angular

## 0.1.0

### Minor Changes

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`e75c31b`](https://github.com/coderArchitech/heliumui/commit/e75c31b37df51b34634a526a1002be142649a4b5) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New package `@heliumui/angular` for Angular 17 and later, generated from the Custom Elements Manifest:
  
  - A standalone proxy for every element (`UiInputComponent` selects `ui-input`), so templates are type-checked without `CUSTOM_ELEMENTS_SCHEMA`. Inputs set the element's properties; `ui-*` events are typed outputs (`(uiClear)`), native `(input)` and `(change)` bind directly.
  - Value accessors for Reactive Forms and `ngModel`: `UiTextValueAccessor` (`ui-input`) and `UiBooleanValueAccessor` (`ui-checkbox`).
  - `UiModule` for NgModule apps, and `UI_COMPONENTS` / `UI_VALUE_ACCESSORS` for standalone `imports`.
  
  ```ts
  @Component({
    imports: [UiModule, ReactiveFormsModule],
    template: `<form ngNativeValidate><ui-input label="Email" required [formControl]="email"></ui-input></form>`,
  })
  ```
  
  Works zoneless and with Zone.js. Add `ngNativeValidate` to a form to keep the components' built-in validation messages; Angular otherwise adds `novalidate`.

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

- [#12](https://github.com/coderArchitech/heliumui/pull/12) [`6a528c4`](https://github.com/coderArchitech/heliumui/commit/6a528c42f0d5863d28cdcb1cf843df04821cad2b) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `<ui-data-grid>`: inline editing. Mark a column `editable` (or `editable: (row) => boolean`) and users can edit its cells: Enter, F2 or a double click opens an input, Enter commits, Escape cancels, and leaving the editor commits. The editing code loads only when a column is editable.
  
  ```js
  grid.columns = [{ id: 'name', header: 'Name', editable: true }, ...];
  grid.addEventListener('ui-cell-edit-commit', (e) => {
    if (!valid(e.detail.value)) e.preventDefault(); // keeps the old value
    else save(e.detail.key, e.detail.column, e.detail.value);
  });
  ```
  
  `ui-cell-edit-commit` (`detail.row`, `key`, `column`, `index`, `value`, `oldValue`) is cancelable and fires only when the user changed the value. Unless it is cancelled, the grid writes the value into the row (`row[field]`, else `row[id]`) and sorts and filters again. Cells that cannot be edited are marked `aria-readonly`.

- [#12](https://github.com/coderArchitech/heliumui/pull/12) [`1c4da41`](https://github.com/coderArchitech/heliumui/commit/1c4da4109ad3d7d4bb07530ce351315897000952) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `<ui-data-grid>`: server data source. Set `dataSource` instead of `rows` to load rows from a server as the user scrolls:
  
  ```js
  grid.dataSource = {
    async getRows({ start, end, sort, filters, signal }) {
      const res = await fetch(`/api/orders?${query({ start, end, sort, filters })}`, { signal });
      return res.json(); // { rows, total }
    },
  };
  ```
  
  The grid requests the rows in view plus one view more, 100 ms after scrolling, sorting or filtering stops, and aborts requests it no longer needs. Sorting and filtering are sent to the server. Rows still loading show placeholders and the grid is `aria-busy`. Row selection works by key ("select all" is client-only for now), and `exportCsv()` fetches the whole result from the data source.

- [#10](https://github.com/coderArchitech/heliumui/pull/10) [`1ef0770`](https://github.com/coderArchitech/heliumui/commit/1ef077057e9ec6698dc9714fc8bffaf704b465d4) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-details>` and `<ui-accordion>` (experimental), defined by `@heliumui/ui/details` and `@heliumui/ui/accordion` (which also defines `ui-details`).
  
  ```html
  <ui-accordion>
    <ui-details label="Shipping" open>Orders ship within 2 business days.</ui-details>
    <ui-details label="Returns">Free for 30 days.</ui-details>
  </ui-accordion>
  ```
  
  - `ui-details` is a native `<details>`/`<summary>` disclosure: `label` (or slot), `suffix`, `open`, `disabled`, and cancelable `ui-open`/`ui-close` on user action only. Find-in-page opens it.
  - `ui-accordion` keeps one item open unless `multiple` is set; ArrowUp, ArrowDown, Home and End move between summaries.

- [#8](https://github.com/coderArchitech/heliumui/pull/8) [`4f9149b`](https://github.com/coderArchitech/heliumui/commit/4f9149b1bd7961bcce447725e26f527b4002f0da) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-alert>` (experimental), defined by `@heliumui/ui/alert`: a message about the page or a task.
  
  ```html
  <ui-alert variant="danger" label="Payment failed" dismissible>
    The card was declined. Check the details or use another card.
    <ui-button slot="actions" size="sm">Try again</ui-button>
  </ui-alert>
  ```
  
  - `variant`: `info` (default), `success`, `warning`, `danger`. Warnings and errors are announced at once (`role="alert"`), information and success politely (`role="status"`).
  - `label` (or the `label` slot) for the title, the default slot for the message, `actions` for buttons or links, `icon` to replace the status icon.
  - `dismissible` adds a "Close" button: a click fires a cancelable `ui-close` and the alert sets `hidden`; `preventDefault()` keeps it shown. Never fired from code.

- [#16](https://github.com/coderArchitech/heliumui/pull/16) [`7f09005`](https://github.com/coderArchitech/heliumui/commit/7f090057c1869cf4d1ab26906fe8ef77c78e14a6) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-app-shell>` (experimental), imported from `@heliumui/ui/app-shell`: the page frame with header, side navigation, main content and footer landmarks and a skip link.
  
  ```html
  <ui-app-shell nav-label="Main" skip-label="Skip to main content">
    <strong slot="header">Acme</strong>
    <ul slot="nav">…</ul>
    <h1>Orders</h1>
    <span slot="footer">© Acme</span>
  </ui-app-shell>
  ```
  
  - Below 48rem of its own width, the navigation collapses behind a button in the header (`nav-open`, `ui-open`/`ui-close`, Escape to close).
  - `--ui-app-shell-nav-width` and `--ui-app-shell-min-height`; mirrored in right-to-left text.

- [#17](https://github.com/coderArchitech/heliumui/pull/17) [`dfe8b01`](https://github.com/coderArchitech/heliumui/commit/dfe8b019528c372684dba80421bc4b1060117495) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-breadcrumbs>` and `<ui-breadcrumb-item>` (experimental), imported from `@heliumui/ui/breadcrumbs`: the path from the top level to the current page, in a navigation landmark.
  
  ```html
  <ui-breadcrumbs label="Breadcrumb" max-items="3" expand-label="Show all">
    <ui-breadcrumb-item href="/">Home</ui-breadcrumb-item>
    <ui-breadcrumb-item href="/customers">Customers</ui-breadcrumb-item>
    <ui-breadcrumb-item href="/customers/acme">Acme</ui-breadcrumb-item>
    <ui-breadcrumb-item>Invoice 418</ui-breadcrumb-item>
  </ui-breadcrumbs>
  ```
  
  - The last item is the current page (`aria-current="page"`).
  - `max-items` collapses the middle items behind a button that shows them all.
  - `--ui-breadcrumbs-gap` and `--ui-breadcrumb-item-max-width` (long names end with an ellipsis).

- [#13](https://github.com/coderArchitech/heliumui/pull/13) [`2e8b298`](https://github.com/coderArchitech/heliumui/commit/2e8b298ce5d56aa9b5174d2a7f5e0102c009da70) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-calendar>` (experimental), defined by `@heliumui/ui/calendar`: a month grid for picking one day.
  
  ```html
  <ui-calendar label="Delivery day" value="2026-11-26" min="2026-11-01"></ui-calendar>
  ```
  
  - ISO 8601 `value`, `min` and `max`; `isDateDisabled(iso)` marks other days that cannot be picked.
  - APG date grid keyboard: arrows, Home/End, Page Up/Down (with Shift for years), Enter/Space; arrows swap in RTL.
  - Month and weekday names, digits and the first day of the week follow the locale; `first-day-of-week` overrides it.
  - `ui-change` (cancelable, `detail.value`) fires when the user picks a day; setting `value` from code fires nothing.

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`8620422`](https://github.com/coderArchitech/heliumui/commit/8620422018217c80f792347325d6c1dab48fd97d) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-checkbox-group>` (experimental), imported from `@heliumui/ui/checkbox-group`: a labelled group of `ui-checkbox` elements that submits every checked value under one name and validates as a whole.
  
  ```html
  <ui-checkbox-group label="Notify me by" name="channels" required>
    <ui-checkbox label="Email" value="email"></ui-checkbox>
    <ui-checkbox label="SMS" value="sms"></ui-checkbox>
  </ui-checkbox-group>
  ```
  
  - Submits one `channels` entry per checked box, like `<select multiple>`. Leave the checkboxes' own `name` empty.
  - `required` means at least one box checked; the error shows after focus leaves the group or a submit attempt.
  - `values` (string array) and `change` are the binding pair: Vue `v-model` (`UiCheckboxGroup` wrapper), Angular forms (`UiMultiValueAccessor`), React `values` plus `onChange`. Setting `values` from code fires no events.
  - The group fires `input` and `change` for the user's toggles; the checkboxes' own events stop at the group.
  - `label`/`hint` (attributes or slots), `orientation="horizontal"`, and `disabled`/`readonly` for every checkbox.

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

- [#17](https://github.com/coderArchitech/heliumui/pull/17) [`6f4bfcf`](https://github.com/coderArchitech/heliumui/commit/6f4bfcf9bb4eb6f91c8407a01a291ff270cc2df5) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-drawer>` (experimental), imported from `@heliumui/ui/drawer`: a panel that slides in from the start, end or bottom edge of the viewport, with a title, content and footer actions.
  
  ```html
  <ui-drawer label="Filters" placement="end">
    <ui-input label="Search"></ui-input>
    <ui-button slot="footer" variant="primary">Apply</ui-button>
  </ui-drawer>
  ```
  
  - Modal by default (the page is inert and does not scroll); `non-modal` keeps the page usable.
  - Open with `open` or `show()`; Escape, the close button and, with `light-dismiss`, the backdrop fire a cancelable `ui-close`.
  - `placement` `start`/`end` mirrors in right-to-left text; `--ui-drawer-size`, `--ui-drawer-padding`, `--ui-drawer-bg`.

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

- [#18](https://github.com/coderArchitech/heliumui/pull/18) [`ab44ede`](https://github.com/coderArchitech/heliumui/commit/ab44edea83e2b580d41902b4961022bc7fa718e5) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New formatters (experimental), each its own entry: `<ui-format-date>` (`@heliumui/ui/format-date`), `<ui-format-number>` (`@heliumui/ui/format-number`) and `<ui-relative-time>` (`@heliumui/ui/relative-time`). They format with the browser's `Intl` in the nearest `lang`; no locale data is shipped.
  
  ```html
  <ui-format-date date="2026-12-15" date-style="long"></ui-format-date>
  <ui-format-number value="1234.5" type="currency" currency="EUR"></ui-format-number>
  <ui-relative-time date="2026-12-15T09:30:00Z"></ui-relative-time>
  ```
  
  - `ui-format-date`: `Intl.DateTimeFormat` options as attributes (`date-style`, `time-style`, single fields, `time-zone`, `hour-format`); plain dates are never shifted by a time zone.
  - `ui-format-number`: `type` decimal/currency/percent/unit, `notation`, `sign-display`, digit options, `no-grouping`.
  - `ui-relative-time`: "3 minutes ago", "yesterday", "in 2 weeks"; updates itself on a timer while in the document and stops when removed.

- [#16](https://github.com/coderArchitech/heliumui/pull/16) [`84eb25f`](https://github.com/coderArchitech/heliumui/commit/84eb25f90df1e130cf9fdf8ab76aa179335489c2) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-grid>` (experimental), imported from `@heliumui/ui/grid`: responsive columns with token gaps.
  
  ```html
  <ui-grid columns="4" style="--ui-grid-min-column-width: 12rem">
    <ui-card>…</ui-card>
    <ui-card>…</ui-card>
  </ui-grid>
  ```
  
  - Columns are at least `--ui-grid-min-column-width` (16rem) wide and drop as the grid narrows, from its own width (no media queries, no JavaScript); `columns` is the maximum.
  - `gap` (`none`, `sm`, `md`, `lg`) or `--ui-grid-gap`, and `align`.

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

- [#9](https://github.com/coderArchitech/heliumui/pull/9) [`4ed3b58`](https://github.com/coderArchitech/heliumui/commit/4ed3b58c8adb12cf1d615d1fb2693f710e599e59) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-menu>`, `<ui-menu-item>` and `<ui-menu-group>` (experimental), defined by `@heliumui/ui/menu`: a menu of commands that opens from a trigger button.
  
  ```html
  <ui-menu>
    <ui-button slot="trigger">Actions</ui-button>
    <ui-menu-item value="rename">Rename</ui-menu-item>
    <ui-menu-item type="checkbox" value="grid" checked>Show grid</ui-menu-item>
    <ui-menu-item>
      Share
      <ui-menu-item slot="submenu" value="email">Email</ui-menu-item>
    </ui-menu-item>
  </ui-menu>
  ```
  
  - `ui-select` (cancelable) with the item, its `value` and new `checked` state; the menu then closes and focus returns to the trigger.
  - Checkbox and radio items, labelled groups, nested submenus (ArrowRight, Enter, click or hover), typeahead, roving focus, `prefix` and `suffix` slots.
  - `placement` `block-end` or `block-start`; the menu and its submenus mirror in RTL.

- [#14](https://github.com/coderArchitech/heliumui/pull/14) [`41c0ac7`](https://github.com/coderArchitech/heliumui/commit/41c0ac7636fe6082e40c36f78c1e604e3a7ed302) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-multi-select>` (experimental), defined by `@heliumui/ui/multi-select`: a text field for picking several values from a searchable list. Each pick becomes a chip in the field.
  
  ```js
  const skills = document.querySelector('ui-multi-select');
  skills.options = [{ value: 'css', label: 'CSS' }, { value: 'ts', label: 'TypeScript' }];
  skills.values = ['ts']; // from code: no events
  ```
  
  - `values` (an array) is the model; `defaultValues` is what `form.reset()` restores. The form gets one entry per value under `name` (`formData.getAll('skills')`), and `required` asks for at least one value.
  - Typing filters `options` (or calls `loadOptions(query, signal)`, as in `ui-combobox`). Enter or a click toggles an option and keeps the list open; Backspace in the empty field or a chip's remove button removes a value.
  - `input` and `change` fire only on user actions, never when `values` is set from code.
  - Generated `MultiSelect` (React, `values` and `onChange`), `UiMultiSelect` (Vue, `v-model` with an array) and the Angular `UiMultiValueAccessor` (`[formControl]`, `[(ngModel)]`).
  
  `ui-combobox` adapters: the React `Combobox` no longer has an `onType` prop, the Angular `UiComboboxComponent` no longer has a `(type)` output, and the JSX, Svelte and Vue types no longer list a `type` event. The element never fired such an event; the manifest listed it by mistake.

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

- [#8](https://github.com/coderArchitech/heliumui/pull/8) [`641948f`](https://github.com/coderArchitech/heliumui/commit/641948f982445ee160f86fd840c750381c27e159) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-popover>` (experimental), defined by `@heliumui/ui/popover`: a non-modal panel of rich content that opens from a trigger, in the top layer, placed next to the trigger.
  
  ```html
  <ui-popover label="Shipping details">
    <ui-button slot="trigger">Shipping</ui-button>
    <p>Orders placed before 2 pm ship the same day.</p>
  </ui-popover>
  ```
  
  - Clicking the `trigger` slot's element opens and closes the panel; the popover sets the trigger's `aria-expanded` and `aria-haspopup="dialog"`.
  - The panel is a `dialog` named by the `label` attribute (not shown) or the `label` slot (a visible heading).
  - A click outside or Escape closes it. Opening moves focus to an `autofocus` element in the content, else to the panel; Escape and the trigger return focus to the trigger.
  - `placement` is `block-end` (default), `block-start`, `inline-end` or `inline-start`; the panel flips when there is no room and mirrors in right-to-left pages.
  - `ui-open` fires when the user opens it; `ui-close` (`detail.source`: `trigger`, `escape`, `light-dismiss`) when a user action closes it, cancelable except for `light-dismiss`. `open`, `show()`, `hide()` and `toggle()` fire nothing.
  - React `Popover` (`onUiOpen`, `onUiClose`), Angular `UiPopoverComponent` (`(uiOpen)`, `(uiClose)`) and Vue `UiPopover` are generated.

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

- [#16](https://github.com/coderArchitech/heliumui/pull/16) [`586d204`](https://github.com/coderArchitech/heliumui/commit/586d2044d89849a5cb357875f5aaf3f58f82beec) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-segmented-control>` and `<ui-segment>` (experimental), imported from `@heliumui/ui/segmented-control`: a compact, form-associated single choice of two to five options.
  
  ```html
  <ui-segmented-control label="Period" name="period" value="week">
    <ui-segment label="Day" value="day"></ui-segment>
    <ui-segment label="Week" value="week"></ui-segment>
    <ui-segment label="Month" value="month"></ui-segment>
  </ui-segmented-control>
  ```
  
  - Same behaviour as `ui-radio-group`: one tab stop with arrow keys (mirrored in right-to-left text), `required` validation, the value submitted under `name`, `input`/`change` only on user interaction.
  - `size`, `orientation="vertical"`, an `icon` slot per segment, and icon-only segments named with `aria-label`.
  - Bind it with `v-model` (Vue), `formControl`/`ngModel` (Angular, `UiSelectValueAccessor`) or `value` + `onChange` (React `SegmentedControl` and `Segment`).
  - `ui-radio` no longer warns about a missing label when it has an `aria-label`.

- [#8](https://github.com/coderArchitech/heliumui/pull/8) [`741b3de`](https://github.com/coderArchitech/heliumui/commit/741b3debf74224f6b12a8ee3b193f7a16320c355) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-select>`, `<ui-option>` and `<ui-option-group>` (experimental), all defined by `@heliumui/ui/select`: a button that opens a list of options, of which the user picks one, submitted as one value.
  
  ```html
  <ui-select label="Country" name="country" placeholder="Choose a country" required>
    <ui-option-group label="Europe">
      <ui-option value="de">Germany</ui-option>
      <ui-option value="fr">France</ui-option>
    </ui-option-group>
    <ui-option value="jp">Japan</ui-option>
  </ui-select>
  ```
  
  - The select is the form control: it submits the selected option's `value` under its `name`. The `value` attribute is the initial value and what `form.reset()` restores. Nothing is selected by default; `placeholder` shows until the user chooses.
  - The list opens in the top layer below the button (above it when there is no room), at least as wide, and scrolls past `--ui-select-panel-max-height`. Focus moves to the selected option while it is open and returns to the button when it closes.
  - Keyboard: Enter, Space and the arrow keys open the list; the arrow keys, Home and End move through it; Enter or Space picks; Tab picks and moves on; Escape closes. Typing selects the matching option on the closed select, and moves to it in the open list. Disabled options are skipped.
  - `required` needs a value; the error shows after focus leaves the select or a submit attempt.
  - `value` and `change` are the binding pair: Vue `v-model` (`UiSelect` wrapper), Angular forms (`UiSelectValueAccessor`), React `value` plus `onChange` on `Select` with `Option` and `OptionGroup` children. Setting `value` or `open` from code fires no events; `ui-open` and `ui-close` fire when the user opens and closes the list.
  - `label`/`hint` (attributes or slots), `placeholder`, `size`, `disabled` and `readonly` on the select; `value`, `label` (the text shown once chosen) and `disabled` on each option; `label` on each group.

- [#17](https://github.com/coderArchitech/heliumui/pull/17) [`7e36733`](https://github.com/coderArchitech/heliumui/commit/7e3673348157109a40ff5ee71d8bc02e727c22d1) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-side-nav>`, `<ui-side-nav-group>` and `<ui-side-nav-item>` (experimental), imported from `@heliumui/ui/side-nav`: the main navigation of an application, with expandable groups and the current page marked.
  
  ```html
  <ui-side-nav label="Main">
    <ui-side-nav-item href="/"><ui-icon slot="icon" name="home"></ui-icon>Home</ui-side-nav-item>
    <ui-side-nav-group label="Orders" expanded>
      <ui-icon slot="icon" name="folder"></ui-icon>
      <ui-side-nav-item href="/orders" current>Open orders</ui-side-nav-item>
      <ui-side-nav-item href="/orders/archive">Archive</ui-side-nav-item>
    </ui-side-nav-group>
  </ui-side-nav>
  ```
  
  - `current` marks the page the user is on (`aria-current="page"`); groups fire cancelable `ui-open`/`ui-close` when the user toggles them.
  - `collapsed` narrows it to an icon rail; names stay the accessible names and become tooltips.
  - Without `label` it renders no landmark of its own, for use in `ui-app-shell`'s `nav` slot.

- [#16](https://github.com/coderArchitech/heliumui/pull/16) [`c3e3a79`](https://github.com/coderArchitech/heliumui/commit/c3e3a799cd1059c3c7fc5625dc25c110d2ef1a1e) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-split-button>` (experimental), imported from `@heliumui/ui/split-button`: a main action button joined to a menu of related actions.
  
  ```html
  <ui-split-button label="Save" menu-label="More save options" variant="primary">
    <ui-menu-item value="draft">Save as draft</ui-menu-item>
    <ui-menu-item value="template">Save as template</ui-menu-item>
  </ui-split-button>
  ```
  
  - The main button fires `ui-activate`; menu items fire `ui-select`, as in `ui-menu` (groups, checkable items and submenus included).
  - `variant` (`secondary`, `primary`, `danger`), `size` and `disabled` as `ui-button`; a `prefix` slot for an icon; mirrored in right-to-left text.
  - Name the menu button with `menu-label`.

- [#17](https://github.com/coderArchitech/heliumui/pull/17) [`94c7017`](https://github.com/coderArchitech/heliumui/commit/94c7017a235f7c808e756de936f3a8572ae2bbcd) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-stepper>` and `<ui-step>` (experimental), imported from `@heliumui/ui/stepper`: the steps of a multi-step process, with the current step and each step's status.
  
  ```html
  <ui-stepper label="Checkout" value="shipping" linear>
    <ui-step value="cart" status="complete" description="Done">Cart</ui-step>
    <ui-step value="shipping">Shipping</ui-step>
    <ui-step value="payment">Payment</ui-step>
  </ui-stepper>
  ```
  
  - `status` (`complete`, `error`) on each step is set by the app; say it in the step's `description` too.
  - `linear` lets the user go to a step only when every step before it is complete.
  - Choosing a step fires a cancelable `ui-change`, the hook for validating the current step; `next()` and `previous()` move without firing it.
  - `orientation="vertical"` lays the steps out in a column.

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

- [#10](https://github.com/coderArchitech/heliumui/pull/10) [`1b24cb6`](https://github.com/coderArchitech/heliumui/commit/1b24cb671e0f924094ed0ea8e0a95cc2c51636d6) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-tabs>`, `<ui-tab>` and `<ui-tab-panel>` (experimental), defined by `@heliumui/ui/tabs`: sections of a page shown one at a time.
  
  ```html
  <ui-tabs label="Settings" value="billing">
    <ui-tab value="general">General</ui-tab>
    <ui-tab value="billing">Billing</ui-tab>
    <ui-tab-panel value="general">…</ui-tab-panel>
    <ui-tab-panel value="billing">…</ui-tab-panel>
  </ui-tabs>
  ```
  
  - Tabs and panels pair by `value` (or by position); `value` on `ui-tabs` is the selected tab.
  - `ui-change` (cancelable, `detail.value`) fires when the user selects a tab; setting `value` from code fires nothing.
  - `activation="manual"` (Enter or Space selects), `orientation="vertical"`, disabled tabs, arrow keys mirrored in RTL.
  - A strip that does not fit scrolls, with scroll buttons for pointer users. A `<template>` inside a panel is rendered the first time the panel is shown (lazy panels).

- [#9](https://github.com/coderArchitech/heliumui/pull/9) [`67ca24c`](https://github.com/coderArchitech/heliumui/commit/67ca24cf7511b4b4f2f7c2b8094f326be86b8e3a) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-toast>` and `<ui-toast-region>` (experimental) and the `toast()` function, from `@heliumui/ui/toast`: short notifications in the bottom inline-end corner, announced to screen readers without moving focus.
  
  ```js
  import { toast } from '@heliumui/ui/toast';
  toast('Message sent');
  toast({ message: 'File deleted', action: { label: 'Undo', onClick: restore } });
  ```
  
  - `variant` (`info`, `success`, `warning`, `danger`), `label`, `duration` (5000 ms by default, `0` to stay). Toasts with an action stay until closed.
  - At most three show at once; the rest wait. Hovering or focusing the stack pauses the timers; Alt+T moves focus to it.
  - While a `ui-dialog` is open the toasts appear inside it, above the dialog, and stay usable.
  - The close button, the timer and an action fire a cancelable `ui-close` (`close-button`, `timeout`, `action`).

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

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`66ce62c`](https://github.com/coderArchitech/heliumui/commit/66ce62cfcdbdb275947abb080e8e977830f7ff45) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-switch>` (experimental), imported from `@heliumui/ui/switch`: an on/off switch for a setting, associated with its form like a checkbox.
  
  ```html
  <ui-switch name="digest" label="Weekly digest" checked></ui-switch>
  ```
  
  - Submits `value` (default `on`) under `name` when on, nothing when off; `form.reset()` restores the `checked` attribute; `required` means it must be on.
  - Space and Enter toggle it. Screen readers announce it as a switch ("on"/"off").
  - `checked` and `change` are the binding pair: Vue `v-model` (`UiSwitch` wrapper), Angular forms (`UiBooleanValueAccessor` now also selects `ui-switch`), React `checked` plus `onChange`.
  - `label`/`hint` (attributes or slots), sizes, `readonly`, and `--ui-switch-width`, `--ui-switch-height`, `--ui-switch-checked-bg`.
- Updated dependencies [[`b285ae2`](https://github.com/coderArchitech/heliumui/commit/b285ae2f4c6616b023f3f44e4d55788cb0b89cb3), [`2cd8af2`](https://github.com/coderArchitech/heliumui/commit/2cd8af246168232e66666559861c4415ecbfdcb2), [`0c06f69`](https://github.com/coderArchitech/heliumui/commit/0c06f69eb17f9cc2b230619787dab69e04b2b088), [`4fde370`](https://github.com/coderArchitech/heliumui/commit/4fde370cf7e58ecca3b051bdbf39ecf671717bcd), [`f602dcd`](https://github.com/coderArchitech/heliumui/commit/f602dcdd29bdb4b67166e108a543dea589d87b1b), [`843f494`](https://github.com/coderArchitech/heliumui/commit/843f4949bc3b1c3c925378c359de6da02937e9a0), [`4a423d7`](https://github.com/coderArchitech/heliumui/commit/4a423d738b2e57a5b6b0dc755fdaafff23d2babd), [`6a528c4`](https://github.com/coderArchitech/heliumui/commit/6a528c42f0d5863d28cdcb1cf843df04821cad2b), [`1c4da41`](https://github.com/coderArchitech/heliumui/commit/1c4da4109ad3d7d4bb07530ce351315897000952), [`89713df`](https://github.com/coderArchitech/heliumui/commit/89713df6f8670acfcbe5a83684137ac56330bcb2), [`3f5751f`](https://github.com/coderArchitech/heliumui/commit/3f5751f32c4d4b9cbd691f620997b71abfd0e0b9), [`e6df47a`](https://github.com/coderArchitech/heliumui/commit/e6df47af6c2c8ac9b9bf29a0d8d61dea50d479ff), [`9f50850`](https://github.com/coderArchitech/heliumui/commit/9f50850315b954607a0bbd912e50d1e7a70511b6), [`b532305`](https://github.com/coderArchitech/heliumui/commit/b532305e58fd31ef362ff5a9f2f55c5e4eb87ac8), [`eed7530`](https://github.com/coderArchitech/heliumui/commit/eed753045bf13d022eaa22b6e9c4fcaf85854ec3), [`e124211`](https://github.com/coderArchitech/heliumui/commit/e12421185f15775ba9ea5ec7a703ef134896b7d9), [`3f5751f`](https://github.com/coderArchitech/heliumui/commit/3f5751f32c4d4b9cbd691f620997b71abfd0e0b9), [`d305834`](https://github.com/coderArchitech/heliumui/commit/d305834fc196d6826edafa035cd4943b34ea490a), [`8569546`](https://github.com/coderArchitech/heliumui/commit/8569546f7cd2a60902650867dc2993ff0fafb228), [`8eef3d6`](https://github.com/coderArchitech/heliumui/commit/8eef3d62a10eca38eb705168a63f9968a1a7a19b), [`26293a3`](https://github.com/coderArchitech/heliumui/commit/26293a35d8a429878ba1375d4a664345c554cdfc), [`2129642`](https://github.com/coderArchitech/heliumui/commit/21296423b6b6cc8fc0cd3032c0e78afddf379820), [`44d60d6`](https://github.com/coderArchitech/heliumui/commit/44d60d6ad5b450db378b661053c9626c344fd165), [`2da2114`](https://github.com/coderArchitech/heliumui/commit/2da211453f39073242808c222b2de5f2099c1ce6), [`046074c`](https://github.com/coderArchitech/heliumui/commit/046074cab39924f1c6864166529ada078abb9738), [`56f87f2`](https://github.com/coderArchitech/heliumui/commit/56f87f2750ef30f0610327a89e94f5ce8cf92a2c), [`cd73da6`](https://github.com/coderArchitech/heliumui/commit/cd73da6eeb2547a6ae500dd1ad1e6d7c93f00442), [`d3d5aa2`](https://github.com/coderArchitech/heliumui/commit/d3d5aa2185fa63101383a2151900429e747106c4), [`8c5019e`](https://github.com/coderArchitech/heliumui/commit/8c5019eb8b1725887684f3c82443f1fc5d4df486), [`ba70726`](https://github.com/coderArchitech/heliumui/commit/ba70726784bd8f63fdd19d9fe3954ffa2f786c32), [`22c5807`](https://github.com/coderArchitech/heliumui/commit/22c5807900e55c5a7fb2a60fbd748354c1682720), [`1ef0770`](https://github.com/coderArchitech/heliumui/commit/1ef077057e9ec6698dc9714fc8bffaf704b465d4), [`4f9149b`](https://github.com/coderArchitech/heliumui/commit/4f9149b1bd7961bcce447725e26f527b4002f0da), [`7f09005`](https://github.com/coderArchitech/heliumui/commit/7f090057c1869cf4d1ab26906fe8ef77c78e14a6), [`8325f34`](https://github.com/coderArchitech/heliumui/commit/8325f347f3ceb4c637ceffb06e7e40a8842987be), [`90eb043`](https://github.com/coderArchitech/heliumui/commit/90eb043273efb627709ec598109583e0965c4f94), [`dfe8b01`](https://github.com/coderArchitech/heliumui/commit/dfe8b019528c372684dba80421bc4b1060117495), [`42a7476`](https://github.com/coderArchitech/heliumui/commit/42a74765f8f9702cf54d8e2f2e91011c54bcade3), [`0228cd8`](https://github.com/coderArchitech/heliumui/commit/0228cd83273cde10f518c1fd2a5acbae8419bfc8), [`2e8b298`](https://github.com/coderArchitech/heliumui/commit/2e8b298ce5d56aa9b5174d2a7f5e0102c009da70), [`d3cc4d5`](https://github.com/coderArchitech/heliumui/commit/d3cc4d57008a855248c5988dddf19c7adcb3b2ef), [`8620422`](https://github.com/coderArchitech/heliumui/commit/8620422018217c80f792347325d6c1dab48fd97d), [`67302cc`](https://github.com/coderArchitech/heliumui/commit/67302cc772a58da300f956ad19f65ef73abf8c6d), [`39c9095`](https://github.com/coderArchitech/heliumui/commit/39c90958579423106f38bd0e10db451568d316bf), [`043724c`](https://github.com/coderArchitech/heliumui/commit/043724c837fa8efcff998b859c8f94dc547bcefe), [`0f62cd9`](https://github.com/coderArchitech/heliumui/commit/0f62cd9c7353d882671eb71696d41998e9ea1e68), [`389e5ad`](https://github.com/coderArchitech/heliumui/commit/389e5ad983cfb6c2a6384c2aacf5a809d11aee4a), [`9f4c072`](https://github.com/coderArchitech/heliumui/commit/9f4c072b626f8c5fa35271d2899d015be2db638c), [`b821ac4`](https://github.com/coderArchitech/heliumui/commit/b821ac49d54c6c118d6c53807234432c26d4ae63), [`aa01f81`](https://github.com/coderArchitech/heliumui/commit/aa01f818e83590357edad313e62a0df27ead316f), [`72c60ba`](https://github.com/coderArchitech/heliumui/commit/72c60ba02febe089ef168e2d4f737551a071fa81), [`6f4bfcf`](https://github.com/coderArchitech/heliumui/commit/6f4bfcf9bb4eb6f91c8407a01a291ff270cc2df5), [`a4be316`](https://github.com/coderArchitech/heliumui/commit/a4be3160f40c863864a6f5fc28593b314fd14aed), [`51f6803`](https://github.com/coderArchitech/heliumui/commit/51f680382fbd2d0981de75f66f5013a0da4f57d3), [`be79044`](https://github.com/coderArchitech/heliumui/commit/be79044d2934c5ca4d286972b4b5c12ae9654b51), [`ab44ede`](https://github.com/coderArchitech/heliumui/commit/ab44edea83e2b580d41902b4961022bc7fa718e5), [`84eb25f`](https://github.com/coderArchitech/heliumui/commit/84eb25f90df1e130cf9fdf8ab76aa179335489c2), [`bb37bdb`](https://github.com/coderArchitech/heliumui/commit/bb37bdb4e773a6fa924d0a30bacb26d5ec0d8539), [`8f208ee`](https://github.com/coderArchitech/heliumui/commit/8f208ee7e5060ed2b27425f33bf70b58677ddf84), [`3b87101`](https://github.com/coderArchitech/heliumui/commit/3b8710122928d089e942a47b1461a85cab528a7c), [`351028f`](https://github.com/coderArchitech/heliumui/commit/351028f44836537f4ac19f5e73004c632f85de24), [`6978068`](https://github.com/coderArchitech/heliumui/commit/6978068918d5645d6ef647a048f968f9ef9a9630), [`4ed3b58`](https://github.com/coderArchitech/heliumui/commit/4ed3b58c8adb12cf1d615d1fb2693f710e599e59), [`677aae4`](https://github.com/coderArchitech/heliumui/commit/677aae48ba69c4d739f1d526e0f93244090bf000), [`41c0ac7`](https://github.com/coderArchitech/heliumui/commit/41c0ac7636fe6082e40c36f78c1e604e3a7ed302), [`55cead0`](https://github.com/coderArchitech/heliumui/commit/55cead0bff2286cb7b958cfd3ceaa86b3cd5398e), [`4dd2f62`](https://github.com/coderArchitech/heliumui/commit/4dd2f62c866beb4aa52292b252bb411c3e042a93), [`641948f`](https://github.com/coderArchitech/heliumui/commit/641948f982445ee160f86fd840c750381c27e159), [`0a1809f`](https://github.com/coderArchitech/heliumui/commit/0a1809f1c7d606d8be01683bcabb047ab07d8a1e), [`901be9c`](https://github.com/coderArchitech/heliumui/commit/901be9c2b2b33b8d10a947368944bc75a0b89dc9), [`586d204`](https://github.com/coderArchitech/heliumui/commit/586d2044d89849a5cb357875f5aaf3f58f82beec), [`741b3de`](https://github.com/coderArchitech/heliumui/commit/741b3debf74224f6b12a8ee3b193f7a16320c355), [`7e36733`](https://github.com/coderArchitech/heliumui/commit/7e3673348157109a40ff5ee71d8bc02e727c22d1), [`b5f3f27`](https://github.com/coderArchitech/heliumui/commit/b5f3f27d77faebdac0b8962b44f69b51633b0d73), [`e026688`](https://github.com/coderArchitech/heliumui/commit/e026688c701105856bf7ef0e736780e14b60eb2f), [`c3e3a79`](https://github.com/coderArchitech/heliumui/commit/c3e3a799cd1059c3c7fc5625dc25c110d2ef1a1e), [`aa46405`](https://github.com/coderArchitech/heliumui/commit/aa464057b2a49ea283c467063da411307454bc5e), [`ecc6d99`](https://github.com/coderArchitech/heliumui/commit/ecc6d99983bdf5b6b510ebb72110ede0561ca450), [`94c7017`](https://github.com/coderArchitech/heliumui/commit/94c7017a235f7c808e756de936f3a8572ae2bbcd), [`66ce62c`](https://github.com/coderArchitech/heliumui/commit/66ce62cfcdbdb275947abb080e8e977830f7ff45), [`cc44549`](https://github.com/coderArchitech/heliumui/commit/cc445496d7c6424fe2e0739215bb5c2ee5e7acfe), [`1b24cb6`](https://github.com/coderArchitech/heliumui/commit/1b24cb671e0f924094ed0ea8e0a95cc2c51636d6), [`c9d4b63`](https://github.com/coderArchitech/heliumui/commit/c9d4b635dce24d41cc31b871c6e0a66ff41c2cec), [`16bb647`](https://github.com/coderArchitech/heliumui/commit/16bb6479e06e5b0ad7c4fe58e00ff72bbc53c7ab), [`2e43f75`](https://github.com/coderArchitech/heliumui/commit/2e43f7556ae8a53d371b8695fdcd91b7c9468f56), [`67ca24c`](https://github.com/coderArchitech/heliumui/commit/67ca24cf7511b4b4f2f7c2b8094f326be86b8e3a), [`ce3d622`](https://github.com/coderArchitech/heliumui/commit/ce3d622415770f5224cf6ab8b1c0201f03db067f), [`0d1a96e`](https://github.com/coderArchitech/heliumui/commit/0d1a96e0e3ddecf61b6d5294a90248ca688faaa5), [`0cd20d0`](https://github.com/coderArchitech/heliumui/commit/0cd20d0a231b919b6b40a9573f714a4228b4925c), [`7a8e6d3`](https://github.com/coderArchitech/heliumui/commit/7a8e6d35a5f99bd183d4618816515762e082b38c)]:
  - @heliumui/ui@0.1.0
