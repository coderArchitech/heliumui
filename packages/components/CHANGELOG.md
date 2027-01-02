# @heliumui/ui

## 0.1.0

### Minor Changes

- [#1](https://github.com/coderArchitech/heliumui/pull/1) [`0c06f69`](https://github.com/coderArchitech/heliumui/commit/0c06f69eb17f9cc2b230619787dab69e04b2b088) Thanks [@coderArchitech](https://github.com/coderArchitech)! - First release of `@heliumui/core` and the `@heliumui/ui` package skeleton. Both ship as unbundled ES2022 modules (one file per source module) with TypeScript declarations.
  
  `@heliumui/core` provides:
  
  - `UiElement`, the base class for `ui-*` components: shared host styles (`UiElement.baseStyles`), `emit()` for bubbling, composed events, a dev-only `warn()`, and `UiElement.version`.
  - `define(tag, ctor)` from `@heliumui/core/define`. Defining a tag that already exists never throws. In development builds, a second copy of the library claiming the same tag logs one warning that says how to fix it.
  - `defineWithPrefix(prefix, { name: Class })`, which registers components under your own prefix (`<acme-button>`) so two library versions can share a page.
  - A global version registry. Run `globalThis[Symbol.for('heliumui.ui.versions')]` in the console to see which library versions a page loaded.
  - `@heliumui/core/env`, which exports `DEV`. It is `true` under the `development` export condition (dev servers) and `false` otherwise, so dev-only warnings are removed from production builds.
  
  All modules can be imported in Node without a DOM, for server-side rendering.
  
  `@heliumui/ui` does not contain any components yet.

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

- [#12](https://github.com/coderArchitech/heliumui/pull/12) [`843f494`](https://github.com/coderArchitech/heliumui/commit/843f4949bc3b1c3c925378c359de6da02937e9a0) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `<ui-data-grid>`: CSV export. `await grid.exportCsv()` returns the sorted and filtered rows (all of them, not only the rendered ones) and the visible columns in display order as RFC 4180 CSV, using each column's `format`. Formula-like text is prefixed with `'` so spreadsheets do not run it. Pass `{ filename: 'orders.csv' }` to download the file as well, `{ rows: 'selected' }` for the selected rows, and `delimiter`, `header`, `bom`, `formatters` or `columns: 'all'` to adjust the output. The CSV code loads on the first call.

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

- [#30](https://github.com/coderArchitech/heliumui/pull/30) [`3f5751f`](https://github.com/coderArchitech/heliumui/commit/3f5751f32c4d4b9cbd691f620997b71abfd0e0b9) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-input` has an `inputmode` attribute, passed to its native input, to pick the on-screen keyboard: for example `inputmode="numeric"` for a card number or a one-time code kept as text.

- [#19](https://github.com/coderArchitech/heliumui/pull/19) [`2da2114`](https://github.com/coderArchitech/heliumui/commit/2da211453f39073242808c222b2de5f2099c1ce6) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Server rendering with `@lit-labs/ssr` now works for every component, and each docs page shows its support level (full, shell or client only, from the new `@ssr` JSDoc tag in the manifest).
  
  - Fixed: rendering `ui-tabs`, `ui-stepper`, `ui-menu`, `ui-split-button`, `ui-checkbox-group`, `ui-field`, `ui-tree-item`, `ui-avatar-group` and every localised component (pagination, date pickers, calendar, combobox, multi-select, number input, file upload) threw on the server.
  - Fixed: hydrating server-rendered `ui-button`, `ui-input`, `ui-number-input`, `ui-menu-item` and `ui-tree-item` failed with a Lit hydration mismatch. `HasSlotController` keeps every slot wrapper for the render that hydrates and removes empty ones right after.
  - On the server, built-in strings use the element's own `lang` attribute (else English); the client switches to the nearest `lang` when it hydrates.

- [#19](https://github.com/coderArchitech/heliumui/pull/19) [`22c5807`](https://github.com/coderArchitech/heliumui/commit/22c5807900e55c5a7fb2a60fbd748354c1682720) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Translation packs for the built-in strings: `@heliumui/ui/translations/<code>.js` for Arabic (`ar`), German (`de`), Spanish (`es`), French (`fr`), Hebrew (`he`), Italian (`it`), Japanese (`ja`), Dutch (`nl`), Portuguese (`pt`) and Simplified Chinese (`zh`). Each is a typed `Translation` object with no side effects; register the ones you need:
  
  ```ts
  import { registerTranslation } from '@heliumui/core/localize';
  import de from '@heliumui/ui/translations/de.js';
  
  registerTranslation(de);
  ```
  
  The packs are machine-drafted and have not been reviewed by native speakers yet; override single strings with `registerTranslation({ ...de, close: '…' })`.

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

- [#15](https://github.com/coderArchitech/heliumui/pull/15) [`8325f34`](https://github.com/coderArchitech/heliumui/commit/8325f347f3ceb4c637ceffb06e7e40a8842987be) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-avatar>` and `<ui-avatar-group>` (experimental), imported from `@heliumui/ui/avatar` and `@heliumui/ui/avatar-group`.
  
  ```html
  <ui-avatar src="/people/ada.jpg" label="Ada Lovelace"></ui-avatar>
  
  <ui-avatar-group label="Project members" max="3">
    <ui-avatar label="Ada Lovelace"></ui-avatar>
    <ui-avatar label="Grace Hopper"></ui-avatar>
    <ui-avatar label="Alan Turing"></ui-avatar>
    <ui-avatar label="Edsger Dijkstra"></ui-avatar>
  </ui-avatar-group>
  ```
  
  - `ui-avatar` shows the image, else initials (from `initials` or `label`), else the `icon` slot, else a person glyph; a broken image falls back the same way. `label` names it for screen readers; without it the avatar is decorative. `size` (`sm`, `md`, `lg`), `shape` (`circle`, `square`), and `--ui-avatar-size`, `--ui-avatar-bg`, `--ui-avatar-color`, `--ui-avatar-radius`.
  - `ui-avatar-group` overlaps its avatars, sizes them with its own `size`, and with `max` shows a "+N" count (`count` part) for the rest, without changing your markup. `label` names the group. Style it with `--ui-avatar-group-overlap` and `--ui-avatar-group-ring-color`.

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`90eb043`](https://github.com/coderArchitech/heliumui/commit/90eb043273efb627709ec598109583e0965c4f94) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-badge>` (experimental), imported from `@heliumui/ui/badge`: a small status or count marker.
  
  ```html
  <ui-badge variant="danger">Overdue</ui-badge>
  <ui-badge count="120" label="More than 99 unread messages"></ui-badge>
  <ui-badge dot variant="success" label="Online"></ui-badge>
  ```
  
  - `variant`: `neutral` (default), `info`, `success`, `warning`, `danger`; `size`: `sm`, `md` (default), `lg`.
  - `count` shows a number, capped at `max` (99 by default) as "99+". `dot` shows only a dot.
  - `label` sets what screen readers hear instead of the visual content; a `dot` needs one.
  - Colours can be changed with `--ui-badge-bg`, `--ui-badge-color`, `--ui-badge-border-color` and `--ui-badge-radius`.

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

- [#16](https://github.com/coderArchitech/heliumui/pull/16) [`42a7476`](https://github.com/coderArchitech/heliumui/commit/42a74765f8f9702cf54d8e2f2e91011c54bcade3) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-button-group>` (experimental), imported from `@heliumui/ui/button-group`: attaches related buttons into one unit.
  
  ```html
  <ui-button-group label="Calendar range" roving>
    <ui-button>Day</ui-button>
    <ui-button>Week</ui-button>
    <ui-button>Month</ui-button>
  </ui-button-group>
  ```
  
  - Works with `ui-button`, `ui-icon-button` and a `ui-menu` around a button; only the outer corners are rounded (`--ui-button-group-radius`), mirrored in right-to-left text.
  - `orientation="vertical"` stacks the buttons.
  - `roving` makes the group one tab stop with arrow-key focus and the `toolbar` role; name the group with `label`.

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`0228cd8`](https://github.com/coderArchitech/heliumui/commit/0228cd83273cde10f518c1fd2a5acbae8419bfc8) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Add `<ui-button>` (beta), imported from `@heliumui/ui/button`:
  
  - Variants `primary`, `secondary` (default), `tertiary`, `danger` and `ghost`; sizes `sm`, `md` and `lg`; `prefix` and `suffix` slots for icons and counts.
  - Works in forms like a native button: `type="submit"` validates the form (showing inline errors and focusing the first invalid field) and submits it with the button's `name` and `value`; `type="reset"` resets it. The default `type` is `button`, so it never submits by accident.
  - `loading` shows a spinner and blocks activation while keeping the button focusable (`aria-busy`, `aria-disabled`).
  - `href` (and `target`) renders a link styled as a button.
  - Theming hooks: `--ui-button-radius`, `--ui-button-height`, `--ui-button-padding-inline`, `--ui-button-gap`, `--ui-button-primary-bg`/`-fg`, `--ui-button-danger-bg`/`-fg`, and the parts `control`, `label`, `prefix` and `suffix`.
  
  ```html
  <script type="module">
    import '@heliumui/ui/button';
  </script>
  <ui-button variant="primary" type="submit">Save changes</ui-button>
  ```

- [#13](https://github.com/coderArchitech/heliumui/pull/13) [`2e8b298`](https://github.com/coderArchitech/heliumui/commit/2e8b298ce5d56aa9b5174d2a7f5e0102c009da70) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-calendar>` (experimental), defined by `@heliumui/ui/calendar`: a month grid for picking one day.
  
  ```html
  <ui-calendar label="Delivery day" value="2026-11-26" min="2026-11-01"></ui-calendar>
  ```
  
  - ISO 8601 `value`, `min` and `max`; `isDateDisabled(iso)` marks other days that cannot be picked.
  - APG date grid keyboard: arrows, Home/End, Page Up/Down (with Shift for years), Enter/Space; arrows swap in RTL.
  - Month and weekday names, digits and the first day of the week follow the locale; `first-day-of-week` overrides it.
  - `ui-change` (cancelable, `detail.value`) fires when the user picks a day; setting `value` from code fires nothing.

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`d3cc4d5`](https://github.com/coderArchitech/heliumui/commit/d3cc4d57008a855248c5988dddf19c7adcb3b2ef) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-card>` (experimental), imported from `@heliumui/ui/card`: a surface that groups related content.
  
  ```html
  <ui-card href="/plans/enterprise">
    <img slot="media" src="enterprise.jpg" alt="" />
    <h3 slot="header">Enterprise plan</h3>
    <p>SSO, audit logs and a dedicated success manager.</p>
    <ui-button slot="footer">Compare plans</ui-button>
  </ui-card>
  ```
  
  - Slots: `media` (edge to edge at the top), `header`, the default slot for the body, and `footer`. Empty sections are not rendered.
  - `href` makes the whole card a link: the header content becomes a native link that names it, a click anywhere on the card follows it, and the focus ring surrounds the card. Footer controls stay separately clickable.
  - Style it with `--ui-card-bg`, `--ui-card-border-color`, `--ui-card-radius`, `--ui-card-padding` and `--ui-card-shadow`, and the `header`, `body`, `footer` and `control` parts.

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

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`67302cc`](https://github.com/coderArchitech/heliumui/commit/67302cc772a58da300f956ad19f65ef73abf8c6d) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Add `<ui-checkbox>` (beta), imported from `@heliumui/ui/checkbox`: a checkbox with its label, hint and validation message built in.
  
  - Works in forms like a native checkbox: when checked it submits `value` (default `on`) under `name`, unchecked it submits nothing; `form.reset()` restores the `checked` attribute; browser restore works; a disabled `<fieldset>` disables it; `required` blocks submission until it is checked.
  - `checked` (property) and the `checked` attribute (the initial state, as on native checkboxes), `indeterminate` for "select all" parents (cleared by the user's next toggle), `readonly`, and sizes `sm`, `md` and `lg`.
  - Errors show inline, after the user leaves it or tries to submit. Style states with `:state(checked)`, `:state(indeterminate)` and `:state(user-invalid)`.
  - Fires `input` and `change` when the user toggles it, never when `checked` is set from code. `checked` + `change` is the `v-model` / `ngModel` pair.
  
  ```html
  <ui-checkbox name="terms" label="I accept the terms" required></ui-checkbox>
  ```

- [#1](https://github.com/coderArchitech/heliumui/pull/1) [`39c9095`](https://github.com/coderArchitech/heliumui/commit/39c90958579423106f38bd0e10db451568d316bf) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `@heliumui/ui` now ships its generated API metadata and a CDN build:
  
  - `custom-elements.json` (Custom Elements Manifest), linked from `package.json#customElements` and exported as `@heliumui/ui/custom-elements.json`. Each element also records its `status`, `since`, `size` tier, `model` (two-way binding pair) and keyboard map.
  - Editor support: `vscode.html-data.json` and `vscode.css-data.json` (add them to VS Code's `html.customData` and `css.customData`), and JetBrains `web-types.json` (picked up automatically through `package.json#web-types`).
  - Types for templates: `@heliumui/ui/jsx` (React, Preact, Solid and other JSX runtimes) and `@heliumui/ui/svelte` (Svelte 5 `SvelteHTMLElements`).
  - `@heliumui/ui/styles/global.css`, which hides elements and reserves their size until they upgrade, so registration causes no layout shift.
  - A CDN build in `cdn/`: one minified module per component plus `cdn/autoloader.js`, which loads each `ui-*` element the first time it appears in the document. `cdn/sri.json` lists Subresource Integrity hashes.
  
  ```html
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@heliumui/ui@1/dist/styles/global.css" />
  <script type="module" src="https://cdn.jsdelivr.net/npm/@heliumui/ui@1/cdn/autoloader.js"></script>
  ```
  
  There are no components yet, so these files are empty for now; component entry points (`@heliumui/ui/<name>` and `@heliumui/ui/<name>/class`) appear as components are added.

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

- [#15](https://github.com/coderArchitech/heliumui/pull/15) [`b821ac4`](https://github.com/coderArchitech/heliumui/commit/b821ac49d54c6c118d6c53807234432c26d4ae63) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-description-list>` (experimental), imported from `@heliumui/ui/description-list`: key-value pairs from your own `<dt>` and `<dd>` elements.
  
  ```html
  <ui-description-list orientation="vertical">
    <dt>Invoice</dt>
    <dd>INV-2041</dd>
    <dt>Status</dt>
    <dd>Paid</dd>
  </ui-description-list>
  ```
  
  - `orientation`: `horizontal` (default, details beside their term) or `vertical` (details under their term).
  - Screen readers get a native description list. A term can have several details.
  - Style it with `--ui-description-list-term-width`, `--ui-description-list-gap` and `--ui-description-list-term-color`.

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

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`72c60ba`](https://github.com/coderArchitech/heliumui/commit/72c60ba02febe089ef168e2d4f737551a071fa81) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-divider>` (experimental), imported from `@heliumui/ui/divider`: a line between groups of content.
  
  ```html
  <ui-divider></ui-divider>
  <ui-divider label="or"></ui-divider>
  <ui-divider orientation="vertical"></ui-divider>
  ```
  
  - `orientation`: `horizontal` (default) or `vertical`; a vertical divider stretches to the height of its row.
  - `label` (attribute or `label` slot) shows text in the middle of the line and names the separator for screen readers.
  - Style it with `--ui-divider-color`, `--ui-divider-width` and `--ui-divider-spacing`.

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

- [#15](https://github.com/coderArchitech/heliumui/pull/15) [`a4be316`](https://github.com/coderArchitech/heliumui/commit/a4be3160f40c863864a6f5fc28593b314fd14aed) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-empty-state>` (experimental), imported from `@heliumui/ui/empty-state`: what a page, table or panel shows when it has nothing to show yet.
  
  ```html
  <ui-empty-state label="No invoices yet">
    <svg slot="icon" aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24">…</svg>
    Invoices you create or import appear here.
    <ui-button slot="actions" variant="primary">Create invoice</ui-button>
  </ui-empty-state>
  ```
  
  - `label` attribute for a plain title, or a heading in the `label` slot; the message in the default slot; `icon` and `actions` slots. Empty sections are not rendered.
  - `size`: `sm` (tables and panels), `md` (default), `lg` (whole pages).
  - Parts `icon`, `label`, `body`, `footer`; `--ui-empty-state-icon-size`, `--ui-empty-state-icon-color`, `--ui-empty-state-max-width`.

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`51f6803`](https://github.com/coderArchitech/heliumui/commit/51f680382fbd2d0981de75f66f5013a0da4f57d3) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-field>` (experimental), imported from `@heliumui/ui/field`: label, hint, inline error and required marker for a control that has none of its own, such as a native `<select>`, a date input or a third-party widget.
  
  ```html
  <ui-field label="Country" hint="Where the company is registered.">
    <select name="country" required>…</select>
  </ui-field>
  ```
  
  - The field gives the slotted control its label as `aria-label`, its hint and error as `aria-description`, and `aria-invalid` while an error shows. It never overwrites ARIA attributes you set yourself.
  - The control's own validation message shows inline after the user leaves it or tries to submit (the native bubble is suppressed), and hides again on `form.reset()`. The `error` attribute or slot shows an app message at once.
  - `required` shows the marker; set `required` on the control for validation. Clicking the label focuses the control.
  - Not needed for `ui-input`, `ui-checkbox` and the other `ui-*` form controls, which have this built in.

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

- [#5](https://github.com/coderArchitech/heliumui/pull/5) [`bb37bdb`](https://github.com/coderArchitech/heliumui/commit/bb37bdb4e773a6fa924d0a30bacb26d5ec0d8539) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-icon-button>` (experimental), imported from `@heliumui/ui/icon-button`: a square button that shows only an icon, for compact actions such as close, edit or "more actions".
  
  ```ts
  import '@heliumui/ui/icon-button';
  import { registerIcons } from '@heliumui/ui/icon';
  import { close } from '@heliumui/icons';
  
  registerIcons({ close });
  ```
  
  ```html
  <ui-icon-button icon="close" label="Close dialog"></ui-icon-button>
  ```
  
  - `label` is required: it is the accessible name, rendered as visually hidden text. Use the `label` slot for rich content. Development builds warn when both are missing.
  - `icon` names an icon from the same registry and resolver as `<ui-icon>` (sanitised the same way); without it, put a `<ui-icon>` or inline SVG in the default slot.
  - `variant` (`ghost` default, `secondary`, `primary`, `danger`), `size` (`sm`, `md`, `lg`; always square and at least 24 × 24 px) and `disabled`.
  - CDN: `cdn/components/icon-button.js` loads icons by name from `cdn/icons/<name>.svg`, like `<ui-icon>`.

- [#5](https://github.com/coderArchitech/heliumui/pull/5) [`8f208ee`](https://github.com/coderArchitech/heliumui/commit/8f208ee7e5060ed2b27425f33bf70b58677ddf84) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-icon>` (experimental): draws an SVG icon at the current font size and text colour.
  
  ```ts
  import { registerIcons } from '@heliumui/ui/icon';
  import { save, mail } from '@heliumui/icons';
  
  registerIcons({ save, mail });
  ```
  
  ```html
  <ui-icon name="save"></ui-icon>
  <!-- decorative, hidden from assistive technology -->
  <ui-icon name="mail" label="Email"></ui-icon>
  <!-- an image named "Email" -->
  ```
  
  - Icons come from `registerIcons()`, then from a loader set with `setIconResolver(name => Promise<string>)`; `src` loads one SVG file by URL. Missing icons render nothing and warn in development.
  - Every SVG is sanitised (shapes and presentation attributes only: no scripts, event handlers, styles or external references) and parsed once through the `heliumui-icons` Trusted Types policy. Under `require-trusted-types-for 'script'`, allow it: `trusted-types lit-html heliumui-icons`.
  - `--ui-icon-size` sets the size (default `1em`); directional icons mirror in right-to-left layouts.
  - CDN: `cdn/components/icon.js` loads icons by name from `cdn/icons/<name>.svg` (the `@heliumui/icons` set), so `<ui-icon name="save">` works with the autoloader and no registration.

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`3b87101`](https://github.com/coderArchitech/heliumui/commit/3b8710122928d089e942a47b1461a85cab528a7c) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Add `<ui-input>` (beta), imported from `@heliumui/ui/input`: a single-line text field with its label, hint and validation message built in.
  
  - Works in forms like a native input: its value is submitted under `name`, `form.reset()` restores the `value` attribute, browser restore and autofill work, a disabled `<fieldset>` disables it, and `required`, `type`, `minlength`, `maxlength`, `pattern` and `setCustomValidity()` block submission.
  - Errors show inline (no browser bubble), in a polite live region, only after the user leaves the field or tries to submit. Style them with `:state(user-invalid)` or `[data-user-invalid]`.
  - Pressing Enter submits the form through its first submit button (including `<ui-button type="submit">`).
  - `label` and `hint` attributes or slots, `prefix` and `suffix` slots, sizes `sm`, `md` and `lg`, types `text`, `email`, `password`, `search`, `tel` and `url`, and `clearable` (Escape also clears).
  - Fires `input` on each edit and `change` on commit, never when `value` is set from code. `value` + `input` is the `v-model` / `ngModel` pair.
  
  `custom-elements.json`, the JSX and IDE types now also list the form properties and methods that form controls inherit (`name`, `value`, `disabled`, `required`, `readonly`, `validity`, `checkValidity()`, `reportValidity()`, `setCustomValidity()` and more).
  
  ```html
  <ui-input name="email" type="email" label="Work email" hint="We'll send the invite here." required></ui-input>
  ```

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

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`0a1809f`](https://github.com/coderArchitech/heliumui/commit/0a1809f1c7d606d8be01683bcabb047ab07d8a1e) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-progress>` (experimental), imported from `@heliumui/ui/progress`: a progress bar with a label.
  
  ```html
  <ui-progress label="Uploading report.pdf" value="40"></ui-progress>
  <ui-progress label="Step 3 of 5" value="3" max="5"></ui-progress>
  <ui-progress label="Preparing export"></ui-progress>
  ```
  
  - `value` out of `max` (default 100), clamped; without `value` the bar is indeterminate.
  - `label` (attribute or `label` slot) is shown above the bar and names it for screen readers.
  - Style it with `--ui-progress-height`, `--ui-progress-track-color`, `--ui-progress-indicator-color` and `--ui-progress-radius`, and the `label` and `control` parts. The bar fills from the right in right-to-left pages.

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

- [#15](https://github.com/coderArchitech/heliumui/pull/15) [`b5f3f27`](https://github.com/coderArchitech/heliumui/commit/b5f3f27d77faebdac0b8962b44f69b51633b0d73) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-skeleton>` (experimental), imported from `@heliumui/ui/skeleton`: placeholders in the shape of loading content.
  
  ```html
  <ui-skeleton lines="3"></ui-skeleton>
  <ui-skeleton variant="block" style="block-size: 8rem"></ui-skeleton>
  <ui-skeleton variant="circle"></ui-skeleton>
  ```
  
  - `variant`: `text` (default; `lines` lines that follow the surrounding font), `block` (size it with CSS) or `circle` (`--ui-skeleton-size`).
  - Pulses its opacity, and stays still under `prefers-reduced-motion`. Hidden from screen readers: mark the loading region with `aria-busy="true"`.
  - Style it with `--ui-skeleton-color` and `--ui-skeleton-radius`.

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`e026688`](https://github.com/coderArchitech/heliumui/commit/e026688c701105856bf7ef0e736780e14b60eb2f) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-spinner>` (experimental), imported from `@heliumui/ui/spinner`: a spinning indicator for a wait of unknown length.
  
  ```html
  <ui-spinner></ui-spinner>
  <ui-spinner size="lg" label="Loading invoices"></ui-spinner>
  ```
  
  - `size`: `sm`, `md` (default) or `lg`, from the `--ui-icon-size-*` tokens; `--ui-spinner-size` sets any size.
  - Screen readers hear a busy progress bar named "Loading" (translated through `registerTranslation`), or your `label`.
  - It follows the text colour; `--ui-spinner-color` sets its own. It keeps turning, more slowly, under reduced motion.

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

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`aa46405`](https://github.com/coderArchitech/heliumui/commit/aa464057b2a49ea283c467063da411307454bc5e) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-stack>` (experimental), imported from `@heliumui/ui/stack`, and the same layout as CSS classes in the new `@heliumui/ui/styles/layout.css`.
  
  ```html
  <ui-stack direction="row" gap="sm" align="center" justify="between">…</ui-stack>
  <div class="ui-stack ui-stack-row ui-stack-gap-sm ui-stack-align-center ui-stack-justify-between">…</div>
  ```
  
  - `direction` (`column` default, `row`), `gap` (`none`, `sm`, `md` default, `lg`, from the `--ui-space-gap-*` tokens), `wrap`, `align` (`start`, `center`, `end`, `stretch` default, `baseline`) and `justify` (`start` default, `center`, `end`, `between`).
  - `--ui-stack-gap` sets any gap, on the element and on the classes.
  - The classes are in `@layer ui.utilities`, so your own CSS wins without specificity fights.

- [#15](https://github.com/coderArchitech/heliumui/pull/15) [`ecc6d99`](https://github.com/coderArchitech/heliumui/commit/ecc6d99983bdf5b6b510ebb72110ede0561ca450) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-stat>` (experimental), imported from `@heliumui/ui/stat`: a key figure with its label and change.
  
  ```html
  <ui-stat label="Revenue" value="€ 48,200" change="+12%" trend="up" hint="vs. last month"></ui-stat>
  <ui-stat label="Cloud costs" value="€ 9,870" change="−8%" trend="down" sentiment="positive"></ui-stat>
  ```
  
  - `trend` (`up`, `down`, `flat`) draws an arrow; `sentiment` (`positive`, `negative`, `neutral`) sets the colour, by default from the trend.
  - `change-label` replaces the change for screen readers. Values are shown as given, so format them in your app.
  - `label`, default (value) and `hint` slots for rich content; parts `label`, `body`, `icon`, `hint`; `--ui-stat-value-font`, `--ui-stat-positive-color`, `--ui-stat-negative-color`.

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

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`66ce62c`](https://github.com/coderArchitech/heliumui/commit/66ce62cfcdbdb275947abb080e8e977830f7ff45) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-switch>` (experimental), imported from `@heliumui/ui/switch`: an on/off switch for a setting, associated with its form like a checkbox.
  
  ```html
  <ui-switch name="digest" label="Weekly digest" checked></ui-switch>
  ```
  
  - Submits `value` (default `on`) under `name` when on, nothing when off; `form.reset()` restores the `checked` attribute; `required` means it must be on.
  - Space and Enter toggle it. Screen readers announce it as a switch ("on"/"off").
  - `checked` and `change` are the binding pair: Vue `v-model` (`UiSwitch` wrapper), Angular forms (`UiBooleanValueAccessor` now also selects `ui-switch`), React `checked` plus `onChange`.
  - `label`/`hint` (attributes or slots), sizes, `readonly`, and `--ui-switch-width`, `--ui-switch-height`, `--ui-switch-checked-bg`.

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

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`2e43f75`](https://github.com/coderArchitech/heliumui/commit/2e43f7556ae8a53d371b8695fdcd91b7c9468f56) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-theme>` (experimental), imported from `@heliumui/ui/theme`: applies a colour theme, density and brand to everything inside it.
  
  ```html
  <ui-theme data-ui-theme="dark" data-ui-density="compact">…</ui-theme>
  <ui-theme data-ui-brand="acme">…</ui-theme>
  ```
  
  - Properties `theme` (`light`, `dark`, `high-contrast`), `density` (`compact`, `comfortable`, `spacious`) and `brand` reflect to the `data-ui-theme`, `data-ui-density` and `data-ui-brand` attributes the token CSS selects on. In HTML and server-rendered markup, write those attributes; they work before the element is defined. A `theme`, `density` or `brand` attribute is ignored and warns in development.
  - Scopes nest; the innermost wins. Unset values inherit.
  - A brand id needs its CSS from `createBrandTheme()` and `adoptTheme()` in `@heliumui/tokens/brand`.
  - The element has no box (`display: contents`) and paints no background: give the content a surface from the scope, such as `background: var(--ui-color-surface-default)`.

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

- [#6](https://github.com/coderArchitech/heliumui/pull/6) [`7a8e6d3`](https://github.com/coderArchitech/heliumui/commit/7a8e6d35a5f99bd183d4618816515762e082b38c) Thanks [@coderArchitech](https://github.com/coderArchitech)! - New `<ui-visually-hidden>` (experimental), imported from `@heliumui/ui/visually-hidden`: content that only screen readers read.
  
  ```html
  <button><svg aria-hidden="true">…</svg><ui-visually-hidden>Close dialog</ui-visually-hidden></button>
  <ui-visually-hidden><a href="#main">Skip to main content</a></ui-visually-hidden>
  ```
  
  - The content takes no space and stays in the accessibility tree.
  - Focusable content inside, such as a skip link, becomes visible while it has focus.

### Patch Changes

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`b285ae2`](https://github.com/coderArchitech/heliumui/commit/b285ae2f4c6616b023f3f44e4d55788cb0b89cb3) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-checkbox` renders about 35% faster (1,000 checkboxes: ~126 ms to ~74–83 ms in Chromium), and form controls do less work on first render:
  
  - `ui-checkbox` draws its check or dash glyph only when checked or indeterminate (the `icon` part is still there, empty when unchecked), and lays the box out with flexbox instead of grid. The host is now exactly as tall as its 24px target row (it was 2px taller from an inline line box).
  - `ui-checkbox`, `ui-input` and the `FormAssociated` mixin no longer write attributes for untouched defaults: a new element no longer gets `size="md"`, `hint=""` or `type="text"` attributes, and removing one of these attributes restores the default value. Set the property or attribute explicitly if your CSS selects on a default such as `[size='md']`.
  - `FormAssociated` sets the form value once on first render (the checkbox set it twice) and passes the inner control's `ValidityState` to `setValidity()` directly, which also makes the shared runtime 92 bytes smaller.

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`2cd8af2`](https://github.com/coderArchitech/heliumui/commit/2cd8af246168232e66666559861c4415ecbfdcb2) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-combobox` and `ui-multi-select`: in forced colours (Windows High Contrast) the active or hovered option now shows its text in `HighlightText` on `Highlight`. The text was hidden behind the browser's text backplate.

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`4a423d7`](https://github.com/coderArchitech/heliumui/commit/4a423d738b2e57a5b6b0dc755fdaafff23d2babd) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-data-grid`: in forced colours (Windows High Contrast) selected rows now show their cell text in `HighlightText` on `Highlight`. The text was hidden behind the browser's text backplate.

- [#14](https://github.com/coderArchitech/heliumui/pull/14) [`89713df`](https://github.com/coderArchitech/heliumui/commit/89713df6f8670acfcbe5a83684137ac56330bcb2) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-date-range-picker`: a mouse resting over the calendar no longer takes over the range preview while you pick with the keyboard. The preview now follows the pointer only when it moves.

- [#30](https://github.com/coderArchitech/heliumui/pull/30) [`3f5751f`](https://github.com/coderArchitech/heliumui/commit/3f5751f32c4d4b9cbd691f620997b71abfd0e0b9) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Toasts no longer cover the footer of an open modal `ui-drawer`: they stack above its footer (above the whole drawer when it is at the bottom). The space comes from the new `--ui-toast-region-offset` custom property on `ui-toast-region`, which the drawer sets while it is open.

- [#22](https://github.com/coderArchitech/heliumui/pull/22) [`e6df47a`](https://github.com/coderArchitech/heliumui/commit/e6df47af6c2c8ac9b9bf29a0d8d61dea50d479ff) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-input`, `ui-number-input`, `ui-date-picker` and `ui-date-range-picker` now shrink to fit a narrow grid or flex column instead of overflowing it, so forms reflow at 320 CSS px without horizontal scrolling (WCAG 1.4.10). Their native input no longer sets a minimum width of its own.

- [#26](https://github.com/coderArchitech/heliumui/pull/26) [`9f50850`](https://github.com/coderArchitech/heliumui/commit/9f50850315b954607a0bbd912e50d1e7a70511b6) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-file-upload`: long file names in the file list now wrap onto more lines instead of being cut off with an ellipsis, so the full name is always visible, also on narrow screens and with increased text spacing (WCAG 1.4.10, 1.4.12). A name without spaces breaks anywhere. Rows with long names get taller.

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`b532305`](https://github.com/coderArchitech/heliumui/commit/b532305e58fd31ef362ff5a9f2f55c5e4eb87ac8) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-input` and `ui-textarea`: `minlength` and `maxlength` validation (`tooShort`, `tooLong`) now works in Firefox after the user types. The components no longer rewrite the native control's value after each keystroke, which made Firefox treat the value as set by script.

- [#7](https://github.com/coderArchitech/heliumui/pull/7) [`eed7530`](https://github.com/coderArchitech/heliumui/commit/eed753045bf13d022eaa22b6e9c4fcaf85854ec3) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Fixes found by the new settings-form e2e scenario (React, Angular, Vue and plain HTML):
  
  - `ui-checkbox-group` fires one `input` and one `change` per toggle to listeners on the group itself. Listeners on the group (`onChange` in React, `(change)` in Angular, `@change` in Vue) used to see the checkbox's own events as well.
  - `ui-checkbox` and `ui-switch`: `value` is the `value` attribute, as on a native checkbox. Setting it from code (as React and Vue do) sets `defaultValue` too, so `form.reset()` no longer turns it back into `on`.

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`e124211`](https://github.com/coderArchitech/heliumui/commit/e12421185f15775ba9ea5ec7a703ef134896b7d9) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Form controls (`ui-input`, `ui-checkbox` and anything built on `FormAssociated`) now remove their inline error as soon as the value becomes valid, instead of when the control loses focus. Before, the late removal shifted the layout under the pointer and could swallow the next click (for example on the submit button). The error still appears only after the user leaves the field or tries to submit. A changed custom message (`setCustomValidity()`) also shows right away, and `await el.updateComplete` already includes the re-render.

- [#27](https://github.com/coderArchitech/heliumui/pull/27) [`d305834`](https://github.com/coderArchitech/heliumui/commit/d305834fc196d6826edafa035cd4943b34ea490a) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `custom-elements.json`, `web-types.json` and the VS Code data now write well-known symbol keys in expanded types as `[Symbol.iterator]`, `[Symbol.dispose]` and so on, instead of TypeScript's internal `__@iterator@358` names, whose numbers changed from build to build.

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`8569546`](https://github.com/coderArchitech/heliumui/commit/8569546f7cd2a60902650867dc2993ff0fafb228) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-menu-item`: in forced colours (Windows High Contrast) the focused item and an item with an open submenu now show their label in `HighlightText` on `Highlight`. The label was hidden behind the browser's text backplate.

- [#26](https://github.com/coderArchitech/heliumui/pull/26) [`8eef3d6`](https://github.com/coderArchitech/heliumui/commit/8eef3d62a10eca38eb705168a63f9968a1a7a19b) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Overlays no longer get cut off at the edge of a narrow viewport (WCAG 1.4.10 Reflow). `OverlayController` now shifts an anchored panel sideways so it stays 8px inside the viewport when it fits on neither side of its trigger. Before, CSS anchor positioning could only flip it. The panel stays next to its trigger. This covers `ui-tooltip`, `ui-popover`, `ui-menu` and its submenus, `ui-split-button`, `ui-select`, `ui-combobox`, `ui-multi-select`, `ui-date-picker` and `ui-date-range-picker`. The shift is an inline `transform` on the panel, so a `transform` you set on `::part(panel)` is overridden while the panel is shifted. `ui-select`, `ui-combobox`, `ui-multi-select` and `ui-menu` panels (submenus too) are also capped to the viewport width less 8px on each side.

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`26293a3`](https://github.com/coderArchitech/heliumui/commit/26293a35d8a429878ba1375d4a664345c554cdfc) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-pagination`: in forced colours (Windows High Contrast) the current page number now shows in `HighlightText` on `Highlight`. It was hidden behind the browser's text backplate.

- [#22](https://github.com/coderArchitech/heliumui/pull/22) [`2129642`](https://github.com/coderArchitech/heliumui/commit/21296423b6b6cc8fc0cd3032c0e78afddf379820) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-pagination`: the page buttons wrap onto a second line in a narrow container instead of overflowing it, so pagination reflows at 320 CSS px (WCAG 1.4.10).

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`44d60d6`](https://github.com/coderArchitech/heliumui/commit/44d60d6ad5b450db378b661053c9626c344fd165) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-option` (in `ui-select`): in forced colours (Windows High Contrast) the focused or hovered option now shows its text in `HighlightText` on `Highlight`. The text was hidden behind the browser's text backplate.

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`046074c`](https://github.com/coderArchitech/heliumui/commit/046074cab39924f1c6864166529ada078abb9738) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-step`: in forced colours (Windows High Contrast) the indicator of the current, complete and error steps now shows its number or glyph in `HighlightText` on `Highlight`. The number was hidden behind the browser's text backplate.

- [#22](https://github.com/coderArchitech/heliumui/pull/22) [`56f87f2`](https://github.com/coderArchitech/heliumui/commit/56f87f2750ef30f0610327a89e94f5ce8cf92a2c) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-table`: a row checkbox or radio that receives keyboard focus while the table scrolls is no longer hidden under the sticky header row (WCAG 2.4.11 Focus not obscured).

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`cd73da6`](https://github.com/coderArchitech/heliumui/commit/cd73da6eeb2547a6ae500dd1ad1e6d7c93f00442) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-table`: in forced colours (Windows High Contrast) selected rows now show their text in `HighlightText` on `Highlight`. The text was hidden behind the browser's text backplate.

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`d3d5aa2`](https://github.com/coderArchitech/heliumui/commit/d3d5aa2185fa63101383a2151900429e747106c4) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-tab`: in forced colours (Windows High Contrast) the selected tab shows its indicator again, as a `Highlight` bar on the block-end edge (inline-end in a vertical strip). The indicator was a box shadow, which forced colours remove, so the selected tab could not be told apart.

- [#24](https://github.com/coderArchitech/heliumui/pull/24) [`8c5019e`](https://github.com/coderArchitech/heliumui/commit/8c5019eb8b1725887684f3c82443f1fc5d4df486) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-tag`: in forced colours (Windows High Contrast) a selected `selectable` tag now shows its text in `HighlightText` on `Highlight`. The text was hidden behind the browser's text backplate.

- [#26](https://github.com/coderArchitech/heliumui/pull/26) [`ba70726`](https://github.com/coderArchitech/heliumui/commit/ba70726784bd8f63fdd19d9fe3954ffa2f786c32) Thanks [@coderArchitech](https://github.com/coderArchitech)! - `ui-textarea`: with `maxlength`, screen-reader users now hear the character count ("190 of 200 characters") as they near the limit (WCAG 4.1.3). Once fewer than 10% of `maxlength` characters are left (at least 10), the count is announced politely 500 ms after the user stops typing, never on every keystroke and never when `value` is set from code. It uses the existing `characterCount` translation.

- [#2](https://github.com/coderArchitech/heliumui/pull/2) [`677aae4`](https://github.com/coderArchitech/heliumui/commit/677aae48ba69c4d739f1d526e0f93244090bf000) Thanks [@coderArchitech](https://github.com/coderArchitech)! - Component styles in the npm and CDN builds are minified (comments and whitespace removed from each component's CSS), so every component downloads a little smaller. Styles behave the same.
- Updated dependencies [[`b285ae2`](https://github.com/coderArchitech/heliumui/commit/b285ae2f4c6616b023f3f44e4d55788cb0b89cb3), [`c60a8e9`](https://github.com/coderArchitech/heliumui/commit/c60a8e9563dacfba1750c9737958a0a86fdd76f7), [`972b348`](https://github.com/coderArchitech/heliumui/commit/972b34831a5ae1e0650db149ac0b0b3554a3cb6f), [`0c06f69`](https://github.com/coderArchitech/heliumui/commit/0c06f69eb17f9cc2b230619787dab69e04b2b088), [`53623cb`](https://github.com/coderArchitech/heliumui/commit/53623cbedff01437693a225d54c203664b1a3936), [`0c06f69`](https://github.com/coderArchitech/heliumui/commit/0c06f69eb17f9cc2b230619787dab69e04b2b088), [`4fde370`](https://github.com/coderArchitech/heliumui/commit/4fde370cf7e58ecca3b051bdbf39ecf671717bcd), [`f602dcd`](https://github.com/coderArchitech/heliumui/commit/f602dcdd29bdb4b67166e108a543dea589d87b1b), [`eed7530`](https://github.com/coderArchitech/heliumui/commit/eed753045bf13d022eaa22b6e9c4fcaf85854ec3), [`e124211`](https://github.com/coderArchitech/heliumui/commit/e12421185f15775ba9ea5ec7a703ef134896b7d9), [`4ff1899`](https://github.com/coderArchitech/heliumui/commit/4ff1899ad6f0208151c8c0b777c80ad3e188fc38), [`14fe447`](https://github.com/coderArchitech/heliumui/commit/14fe447bcfd2e12ad71bd2c66b669e28727ff758), [`ec85793`](https://github.com/coderArchitech/heliumui/commit/ec857934c3930f98980c81377902f905322fabc1), [`8eef3d6`](https://github.com/coderArchitech/heliumui/commit/8eef3d62a10eca38eb705168a63f9968a1a7a19b), [`639d6a4`](https://github.com/coderArchitech/heliumui/commit/639d6a489b331d70d8ed44a72955ea4d2f1162a3), [`2da2114`](https://github.com/coderArchitech/heliumui/commit/2da211453f39073242808c222b2de5f2099c1ce6), [`043724c`](https://github.com/coderArchitech/heliumui/commit/043724c837fa8efcff998b859c8f94dc547bcefe), [`0f62cd9`](https://github.com/coderArchitech/heliumui/commit/0f62cd9c7353d882671eb71696d41998e9ea1e68), [`389e5ad`](https://github.com/coderArchitech/heliumui/commit/389e5ad983cfb6c2a6384c2aacf5a809d11aee4a), [`9f4c072`](https://github.com/coderArchitech/heliumui/commit/9f4c072b626f8c5fa35271d2899d015be2db638c), [`aa01f81`](https://github.com/coderArchitech/heliumui/commit/aa01f818e83590357edad313e62a0df27ead316f), [`be79044`](https://github.com/coderArchitech/heliumui/commit/be79044d2934c5ca4d286972b4b5c12ae9654b51), [`351028f`](https://github.com/coderArchitech/heliumui/commit/351028f44836537f4ac19f5e73004c632f85de24), [`6978068`](https://github.com/coderArchitech/heliumui/commit/6978068918d5645d6ef647a048f968f9ef9a9630), [`55cead0`](https://github.com/coderArchitech/heliumui/commit/55cead0bff2286cb7b958cfd3ceaa86b3cd5398e), [`4dd2f62`](https://github.com/coderArchitech/heliumui/commit/4dd2f62c866beb4aa52292b252bb411c3e042a93), [`901be9c`](https://github.com/coderArchitech/heliumui/commit/901be9c2b2b33b8d10a947368944bc75a0b89dc9), [`cc44549`](https://github.com/coderArchitech/heliumui/commit/cc445496d7c6424fe2e0739215bb5c2ee5e7acfe), [`c9d4b63`](https://github.com/coderArchitech/heliumui/commit/c9d4b635dce24d41cc31b871c6e0a66ff41c2cec), [`16bb647`](https://github.com/coderArchitech/heliumui/commit/16bb6479e06e5b0ad7c4fe58e00ff72bbc53c7ab), [`ce3d622`](https://github.com/coderArchitech/heliumui/commit/ce3d622415770f5224cf6ab8b1c0201f03db067f), [`0d1a96e`](https://github.com/coderArchitech/heliumui/commit/0d1a96e0e3ddecf61b6d5294a90248ca688faaa5), [`0cd20d0`](https://github.com/coderArchitech/heliumui/commit/0cd20d0a231b919b6b40a9573f714a4228b4925c), [`e1345d4`](https://github.com/coderArchitech/heliumui/commit/e1345d4a616b8e63490ca491dfe5f007ec29406b)]:
  - @heliumui/core@0.1.0
