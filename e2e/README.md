# Cross-framework e2e

Playwright specs that run against every playground build (TDD §15, §21). Setup and commands: [docs/contributing/testing.md](../docs/contributing/testing.md#cross-framework-e2e-playwright).

## The scenario contract

Every playground renders the same scenario at the same route with the same accessible names and test IDs, so one spec covers every framework. A scenario missing from one playground is incomplete.

### `/scenarios/pilot-form`

The pilot components in a native `<form data-testid="pilot-form">`, bound with each framework's own idiom and the generated adapter:

| Element | Name | Binding |
| --- | --- | --- |
| `ui-input` (`type="email"`, `name="email"`, `required`, `clearable`, hint) | textbox "Email" | React controlled `Input` (`value` + `onInput`), Angular `[formControl]`, Vue `v-model` on `UiInput`, HTML listeners |
| `ui-checkbox` (`name="terms"`, `required`) | checkbox "Accept terms" | React controlled `Checkbox` (`checked` + `onChange`), Angular `[(ngModel)]`, Vue `v-model` on `UiCheckbox`, HTML listeners |
| `ui-button type="submit" variant="primary"` | button "Submit" | click handler counts clicks |
| `ui-button type="button"` | button "Fill from code" | sets email to `ada@example.com` and terms to checked from code (no events expected) |
| `ui-button type="button"` with `disabled` set by the framework | button "Disabled" | property binding |

Outputs (`<output data-testid="…">`):

| Test ID | Shows |
| --- | --- |
| `framework` | Framework and version (`React 19.3.1`, `Angular 21.2.26 (zoneless)`, …) |
| `email-value`, `terms-value` | The framework state bound to the controls |
| `click-count` | Submit button clicks |
| `event-log` | `input:email`, `change:email`, `change:terms`, space-separated, in order, from user interaction only |
| `form-result` | `JSON.stringify(Object.fromEntries(new FormData(form)))` on submit (`preventDefault`), for example `{"email":"ada@example.com","terms":"on"}` |

Angular forms get `ngNativeValidate`, so all playgrounds keep the components' native validation (Angular adds `novalidate` otherwise).

### `/scenarios/settings-form`

The second wave of form controls in a native `<form data-testid="settings-form">` with a submit and a reset button. Every playground mirrors the form's `reset` event into its own state (the controls reset themselves through `formResetCallback`, which fires no events).

| Element | Name | Binding |
| --- | --- | --- |
| `ui-textarea` (`name="bio"`, `required`, `minlength="10"`, `maxlength="200"`, hint) | textbox "Bio" | React controlled `Textarea` (`value` + `onInput`), Angular `[formControl]` (`UiTextValueAccessor`), Vue `v-model` on `UiTextarea`, HTML listeners |
| `ui-checkbox-group` (`name="topics"`, `required`) with `ui-checkbox` "News" `news`, "Events" `events`, "Offers" `offers` | group "Topics" | React controlled `CheckboxGroup` (`values` + `onChange`), Angular `[formControl]` (`UiMultiValueAccessor`), Vue `v-model` on `UiCheckboxGroup`, HTML listeners |
| `ui-switch` (`name="alerts"`, on by default: the `checked` attribute, `defaultChecked` in React and Vue) | switch "Email alerts" | React controlled `Switch` (`checked` + `onChange`), Angular `[(ngModel)]` (`UiBooleanValueAccessor`), Vue `v-model` on `UiSwitch`, HTML listeners |
| `ui-radio-group` (`name="plan"`, `required`) with `ui-radio` "Free" `free`, "Pro" `pro`, "Team" `team` | radiogroup "Plan" | React controlled `RadioGroup` (`value` + `onChange`), Angular `[formControl]` (`UiSelectValueAccessor`), Vue `v-model` on `UiRadioGroup`, HTML listeners |
| `ui-select` (`name="country"`, `required`, placeholder "Choose a country") with `ui-option-group` "Europe" (`ui-option` "Germany" `de`, "France" `fr`) and "Asia" ("Japan" `jp`, "North Korea" `kp`, disabled) | combobox "Country" | React controlled `Select` (`value` + `onChange`) with `OptionGroup` and `Option`, Angular `[formControl]` (`UiSelectValueAccessor`), Vue `v-model` on `UiSelect`, HTML listeners |
| `ui-button type="submit"`, `ui-button type="reset"` | buttons "Submit", "Reset" | native submit and reset |
| `ui-button type="button"` | button "Fill from code" | sets bio to `Hello from code`, topics to `events,offers`, alerts off, plan to `pro` and country to `fr` from code (no events expected) |

Angular puts `ngNoForm` on the `<form>`, so the browser's own reset runs (no `NgForm`) and the controls keep native validation.

Outputs: `framework`; `bio-value`, `topics-value` (comma-separated), `alerts-value`, `plan-value`, `country-value` (the bound state); `event-log` (`input:bio`, `change:bio`, `change:topics`, `change:alerts`, `change:plan`, `change:country`, from user interaction only); `form-result` (`new URLSearchParams(new FormData(form))` on submit, so repeated names show, for example `bio=Hello+there&topics=news&topics=offers&alerts=on&plan=team&country=jp`).

### `/scenarios/date-form`

Date controls in a native `<form data-testid="date-form" lang="en-US">` (so every playground types and reads `MM/DD/YYYY`) with a submit and a reset button. Every playground mirrors the form's `reset` event into its own state.

| Element | Name | Binding |
| --- | --- | --- |
| `ui-date-picker` (`name="start"`, `required`, `min="2026-01-01"`, hint "From January 2026") | textbox "Start date"; button "Choose date"; dialog "Choose date" with a grid of gridcells named by full date (`Thursday, November 26, 2026`) | React controlled `DatePicker` (`value` + `onChange`), Angular `[formControl]` (`UiSelectValueAccessor`), Vue `v-model` on `UiDatePicker`, HTML listeners |
| `ui-date-range-picker` (`name="stay"`, `presets` set to one fixed preset "Christmas week" `2026-12-21`–`2026-12-27`) | textbox "Stay"; button and dialog "Choose date" (inside the element) with two grids and a group "Presets" | React controlled `DateRangePicker` (`value` + `onChange`, `presets` from a module constant), Angular `[formControl]` (`UiSelectValueAccessor`) and `[presets]`, Vue `v-model` on `UiDateRangePicker` and `:presets.prop`, HTML listeners and a `presets` property |
| `ui-button type="submit"`, `ui-button type="reset"` | buttons "Submit", "Reset" | native submit and reset |
| `ui-button type="button"` | button "Fill from code" | sets the start date to `2026-11-26` and the stay to `2026-12-01/2026-12-05` from code (no events expected) |

### `/scenarios/order-form`

Form controls with data-driven lists in a native `<form data-testid="order-form">` with a submit, a reset and a "Fill from code" button. Every playground mirrors the form's `reset` event into its own state.

| Element | Name | Binding |
| --- | --- | --- |
| `ui-combobox` (`name="country"`, `required`, `options` Austria `at`, Germany `de`, France `fr`, Greece `gr`) | combobox "Country"; listbox "Country" with options | React controlled `Combobox` (`value` + `onInput`, `options` from a module constant), Angular `[formControl]` (`UiTextValueAccessor`) and `[options]`, Vue `v-model` on `UiCombobox` and `:options.prop`, HTML listeners and an `options` property |
| `ui-number-input` (`name="quantity"`, `min="1"`, `max="99"`; the form has `lang="en-US"`) | spinbutton "Quantity"; buttons "Increase", "Decrease" | React controlled `NumberInput` (`valueAsNumber` + `onInput`), Angular `[formControl]` (`UiNumberValueAccessor`), Vue `v-model` on `UiNumberInput`, HTML listeners |
| `ui-file-upload` (`name="attachments"`, `accept=".pdf,.txt"`, `max-size="1000000"`, `multiple`) | button "Attachments Drop files here or browse"; list "Attachments" with "Remove …" buttons | React controlled `FileUpload` (`files` + `onChange`), Angular `[formControl]` (`UiFileValueAccessor`), Vue `v-model` on `UiFileUpload`, HTML listeners |
| `ui-multi-select` (`name="tags"`, `options` Gift wrap `gift`, Express `express`, Fragile `fragile`) | combobox "Tags"; multi-selectable listbox "Tags" with options; chips with "Remove …" buttons | React controlled `MultiSelect` (`values` + `onChange`), Angular `[formControl]` (`UiMultiValueAccessor`) and `[options]`, Vue `v-model` (an array) on `UiMultiSelect` and `:options.prop`, HTML listeners and an `options` property |
| `ui-segmented-control` (`name="delivery"`, label "Delivery") with `ui-segment` Standard `standard`, Express `express`, Pickup `pickup`; nothing checked at first | radiogroup "Delivery" with radios | React controlled `SegmentedControl` (`value` + `onChange`) with `Segment` children, Angular `[formControl]` (`UiSelectValueAccessor`), Vue `v-model` on `UiSegmentedControl`, HTML listeners |
| `ui-button type="submit"`, `ui-button type="reset"`, `ui-button` "Fill from code" | buttons "Submit", "Reset", "Fill from code" (sets the country to `gr`, the quantity to 5, the attachments to one `order.pdf`, the tags to `gift`, `fragile` and the delivery to `express` from code) | native submit and reset |

Outputs: `country-value`, `quantity-value` (the bound number, empty for `NaN`), `attachments-value` (the bound file names, comma-separated), `tags-value` (the bound values, comma-separated), `delivery-value` (the bound segment value), `event-log` (`input:country change:country`, `input:quantity change:quantity`, `input:attachments change:attachments`, `input:tags change:tags`, `input:delivery change:delivery`), `form-result` (FormData as a query string with each file as its name, for example `country=gr&quantity=99&attachments=order.pdf&tags=gift&tags=fragile&delivery=express`; an empty quantity submits `quantity=`, no files, tags or delivery submit nothing).

Outputs: `framework`; `start-value` (the bound ISO date), `stay-value` (the bound ISO interval); `event-log` (`input:start`, `change:start`, `input:stay`, `change:stay`, from user interaction only); `form-result` (`new URLSearchParams(new FormData(form))` on submit, for example `start=2026-11-26&stay-start=2026-12-01&stay-end=2026-12-05`; an empty range submits `stay-start=&stay-end=`).

### `/scenarios/overlays`

Overlay and feedback components bound to framework state, without a form.

| Element | Name | Binding |
| --- | --- | --- |
| `ui-popover` (`label="Filters"`) with a `ui-button` "Filters" in the `trigger` slot, a paragraph and a `ui-button` "Apply" | dialog "Filters" | React `Popover` (`open` from state, `onUiOpen`/`onUiClose` set it), Angular `[open]` with `(uiOpen)`/`(uiClose)`, Vue `:open` with `@ui-open`/`@ui-close` on the raw tag, HTML listeners |
| `ui-button` "Apply" (in the popover) | button "Apply" | sets the state to closed from code (no event expected) |
| `ui-button` "Open from code" | button "Open from code" | sets the state to open from code (no event expected) |
| `ui-tooltip` (`content="Download the table as CSV"`) with a `ui-button` "Export" in the `trigger` slot | tooltip; button "Export" described by it | React `Tooltip` (`onUiOpen`/`onUiClose`), Angular `(uiOpen)`/`(uiClose)`, Vue `@ui-open`/`@ui-close` on the raw tag, HTML listeners |
| `ui-menu` with a `ui-button` "Actions" in the `trigger` slot, `ui-menu-item` "Rename" (`rename`), a checkbox item "Show grid" (`grid`) and "Share" (`share`) with a submenu of "Email" (`email`) and "Copy link" (`link`) | menu "Actions"; menuitem, menuitemcheckbox | React `Menu`/`MenuItem` (`checked` from state, `onUiSelect` sets it), Angular `[checked]` with `(uiSelect)`, Vue `:checked` with `@ui-select` on the raw tags, HTML listener |
| `ui-button` "Edit profile" and `ui-dialog` (`label="Edit profile"`) with a paragraph, `ui-input` "Display name" and a footer `ui-button` "Save" | dialog "Edit profile" | React `Dialog` (`open` from state, `onUiClose` sets it), Angular `[open]` with `(uiClose)`, Vue `:open` with `@ui-close` on the raw tag, HTML listeners; "Edit profile" and "Save" set the state from code (no event expected) |
| `ui-button` "Delete project" | button; alertdialog "Delete project?" | calls `confirm({ label: 'Delete project?', message: 'You cannot undo this.', confirmLabel: 'Delete', danger: true })` from `@heliumui/ui/dialog` (HTML: `/cdn/ui/cdn/components/dialog.js`) |
| `ui-button` "Archive project" | button; region "Notifications" with a `ui-toast` "Project archived" and a button "Undo" | calls `toast({ message: 'Project archived', action: { label: 'Undo', onClick } })` from `@heliumui/ui/toast` (HTML: `/cdn/ui/cdn/components/toast.js`); `onClick` sets the `toast-result` output to `undo` |
| `ui-button` "Save draft" (footer of the "Edit profile" dialog) | button; `ui-toast` "Draft saved" | calls `toast({ message: 'Draft saved', duration: 0 })` while the dialog is open: the toast region moves into the dialog |
| `ui-button` "Order details" and `ui-drawer` (`label="Order details"`, `non-modal`) with a paragraph, `ui-checkbox` "Gift wrap" and a footer `ui-button` "Done" | dialog "Order details" (non-modal: the page stays usable) | React `Drawer` (`nonModal`, `open` from state, `onUiClose` sets it), Angular `nonModal` and `[open]` with `(uiClose)`, Vue `:open` with `@ui-close` on the raw tag, HTML listeners; "Order details" and "Done" set the state from code (no event expected) |
| `ui-alert` (`variant="danger"`, `label="Export failed"`, `dismissible`) | alert "Export failed"; button "Close" | React `Alert` (`hidden` from state, `onUiClose` sets it), Angular `[hidden]` with `(uiClose)`, Vue `:hidden` with `@ui-close` on the raw tag, HTML listener (the alert hides itself) |
| `ui-button` "Show alert" | button "Show alert" | sets the alert state to shown from code (no event expected) |

Outputs: `framework`; `popover-open` (the bound state, `true`/`false`); `grid-shown` (the menu checkbox item's bound state); `dialog-open` (the dialog's bound state); `drawer-open` (the drawer's bound state); `confirm-result` (`true`/`false` from `confirm()`); `toast-result` (`undo` once the toast action was used); `alert-shown` (the alert's bound state); `event-log` (`ui-open`, `ui-close:<detail.source>` from the popover, `tooltip-open`, `tooltip-close:<detail.source>` from the tooltip, `menu-select:<detail.value>` from the menu, `dialog-close:<detail.source>` from the dialog, `drawer-close:<detail.source>` from the drawer, `alert-close` from the alert, from user actions only).

### `/scenarios/icons` (`html-cdn` only)

`ui-icon` from the CDN under the strict CSP: `save` (decorative), `mail` (img "Email"), `warning` (img "Warning"), and `download` in a `ui-button` prefix. The CDN resolver loads `cdn/icons/<name>.svg`; parsing goes through the `heliumui-icons` Trusted Types policy.

## Specs

| Spec | Covers |
| --- | --- |
| `button.spec.ts` | Properties from the framework, click events, validate-then-submit, FormData |
| `input-form.spec.ts` | Value binding both ways, no events for values set from code, error after a submit attempt, Escape to clear |
| `checkbox-form.spec.ts` | Checked binding both ways, no events from code, required blocks submit, error clears while focused (no blur) |
| `settings-form.spec.ts` | `ui-textarea`, `ui-checkbox-group`, `ui-switch`, `ui-radio-group` (arrow keys, one tab stop) and `ui-select` (option groups, opening and picking by pointer and keyboard, typeahead on the closed select, focus return): value binding both ways, no events from code, required and `minlength`, one `change` per toggle from the group, FormData with repeated names, form reset of controls and framework state |
| `date-form.spec.ts` | `ui-date-picker`: typing in the locale's order (a draft until Enter or blur), picking from the calendar by pointer and by keyboard (ArrowDown opens on the value, arrows move, Enter picks, focus returns to the text input), Escape closes without a change, value binding both ways, no events from code, `required`, `min` and unparseable text after a submit attempt, ISO date in FormData, form reset of the control and framework state. `ui-date-range-picker`: a typed range in reverse order, two picks across the two months (the first fires nothing), keyboard picks with Escape clearing a started range before it closes, a preset, `stay-start`/`stay-end` in FormData, reset |
| `order-form.spec.ts` | `ui-combobox`: typing filters and Enter picks the first match (focus stays in the field), ArrowDown opens and moves `aria-activedescendant`, a pointer pick, value binding both ways, no events from code, `required` after a submit attempt, the value in FormData, form reset of the control and framework state. `ui-number-input`: typed text, step keys (arrows, Page Down, End) and the stepper button bound as a number (focus stays in the field, the button disables at `max`), en-US grouping read and shown, no events from code, `max` and unreadable text block submit, the number in FormData, reset. `ui-file-upload`: files from the real file chooser (drop zone click), a drop, `accept` and `max-size` rejections listed but not bound, Remove (focus back to the drop zone), files from code without events, one FormData entry per file, reset. `ui-multi-select`: Enter picks while the list stays open (focus stays in the field), pointer toggles, chip remove button, Backspace removes the last chip, values from code without events, one FormData entry per value, reset of the chips and framework state. `ui-segmented-control`: a pointer pick bound to framework state (picking the checked segment again fires nothing), one tab stop with arrow keys that move, check and wrap (roving `tabindex`), a value from code without events, the value in FormData (`delivery=express`), reset of the control and framework state |
| `overlays.spec.ts` | `ui-popover`: opening from the trigger (focus into the dialog, `aria-expanded`), Escape (focus returns) and outside click update the bound state, opening and closing from state fires no events. `ui-tooltip`: the trigger's accessible description (name unchanged), hover and pointer leave, keyboard focus and Escape (focus stays). `ui-menu`: picking an item (focus returns, `ui-select`), a checkbox item bound both ways (click, Space keeps the menu open), a submenu by keyboard with typeahead. `ui-dialog`: opening from state (focus into the first field, back to the opener), Escape and the close button update the bound state, closing from state fires nothing, `confirm()` resolves from its buttons. `ui-drawer` (non-modal): opening from state (focus into the first control, the page stays focusable, back to the opener), Escape and the close button update the bound state, closing from state fires nothing. `ui-toast`: an action toast (announced, `Undo` updates the bound output), a toast shown from the open dialog takes a real click above it. `ui-alert`: role `alert`, dismissing hides it and updates the bound state, showing it from state fires nothing |
| `ssr.spec.ts` | `next` and `nuxt`: server HTML contains the tags (the form scenarios and the overlays scenario), hydration without console errors, a select pick, a typed date and a popover open after hydration |
| `csp.spec.ts` | `html-cdn`: autoloader requests each used component once; the CSP header is sent and no violation is reported; CDN icons render through the `heliumui-icons` policy, one request per name |

The shared fixture (`fixtures.ts`) fails any test that logs a console error or throws, which catches hydration mismatches and CSP violations in every project.

### `/scenarios/data-grid`

A `ui-data-grid` (`label="Orders"`, `selection="multiple"`) over 12 orders (`id` `o1`…`o12`, customer "Ada 1", "Grace 2", "Alan 3", "Linus 4", "Barbara 5", "Ken 6", …, a total), with columns "Customer" (`filter: 'text'`) and "Total" (`align: 'end'`). `columns` and `rows` are set once.

| Element | Name | Binding |
| --- | --- | --- |
| `ui-data-grid` | grid "Orders" | React `DataGrid` (`selected`, `sort`, `filters` from state, set from `onUiSelectionChange`, `onUiSortChange`, `onUiFilterChange`), Angular `[selected]`/`[sort]`/`[filters]` with `(uiSelectionChange)`/`(uiSortChange)`/`(uiFilterChange)`, Vue `:selected.prop`/`:sort.prop`/`:filters.prop` with `@ui-selection-change`/`@ui-sort-change`/`@ui-filter-change` on the raw tag (shallow refs), HTML listeners; `ui-row-activate` is logged |
| `ui-button type="button"` | button "Select from code" | sets the selection to `o2` from code (no event expected) |

Outputs: `framework`; `selected-value` (selected keys, comma-separated), `sort-value` (`id:direction`, comma-separated); `event-log` (`selection-change`, `sort-change:<column>`, `filter-change:<column>`, `row-activate:<key>`, from user interaction only).
