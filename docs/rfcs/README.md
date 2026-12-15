# RFCs

Every new component and every breaking change starts with an RFC (TDD §27, step 1; PRD "Contribution model"). RFCs are
Markdown files in this folder, reviewed and approved through a pull request — see
[ADR-0014](../adr/0014-rfcs-as-files-approved-by-pull-request.md).

## Process

1. Copy [`template.md`](template.md) to `NNNN-ui-<name>.md` (next free number) with `status: proposed`.
2. Open a pull request. The RFC may ship in the same PR as the implementation, or in a PR of its own when the API is
   uncertain and you want agreement before building.
3. **Approval** is the merge of that pull request by a maintainer, with the review from Design and Accessibility the
   `CODEOWNERS` file asks for on `docs/rfcs/`. On approval, set `status: accepted` (the PR author does this before merge,
   or the merge itself accepts an RFC that is part of an implementation PR).
4. API changes after acceptance edit the RFC in the same PR as the code, so the RFC always matches the shipped API. The
   API diff report (`tools/api-diff`) shows reviewers the public-API change.
5. A rejected RFC stays in the folder with `status: rejected` and a short reason, so the decision is not lost.

## Index

| RFC | Component | Status |
| --- | --- | --- |
| [RFC-0001](0001-ui-icon.md) | `ui-icon` | accepted |
| [RFC-0002](0002-ui-button.md) | `ui-button` (backfill, as shipped in P0-45) | accepted |
| [RFC-0003](0003-ui-input.md) | `ui-input` (backfill, as shipped in P0-45) | accepted |
| [RFC-0004](0004-ui-checkbox.md) | `ui-checkbox` (backfill, as shipped in P0-45) | accepted |
| [RFC-0005](0005-ui-icon-button.md) | `ui-icon-button` | accepted |
| [RFC-0006](0006-ui-link.md) | `ui-link` | accepted |
| [RFC-0007](0007-ui-badge.md) | `ui-badge` | accepted |
| [RFC-0008](0008-ui-tag.md) | `ui-tag` | accepted |
| [RFC-0009](0009-ui-divider.md) | `ui-divider` | accepted |
| [RFC-0010](0010-ui-stack.md) | `ui-stack` | accepted |
| [RFC-0011](0011-ui-card.md) | `ui-card` | accepted |
| [RFC-0012](0012-ui-spinner.md) | `ui-spinner` | accepted |
| [RFC-0013](0013-ui-progress.md) | `ui-progress` | accepted |
| [RFC-0014](0014-ui-visually-hidden.md) | `ui-visually-hidden` | accepted |
| [RFC-0015](0015-ui-theme.md) | `ui-theme` | accepted |
| [RFC-0016](0016-ui-field.md) | `ui-field` | accepted |
| [RFC-0017](0017-ui-textarea.md) | `ui-textarea` | accepted |
| [RFC-0018](0018-ui-checkbox-group.md) | `ui-checkbox-group` | accepted |
| [RFC-0019](0019-ui-switch.md) | `ui-switch` | accepted |
| [RFC-0020](0020-ui-radio-group.md) | `ui-radio-group`, `ui-radio` | accepted |
| [RFC-0021](0021-ui-select.md) | `ui-select`, `ui-option`, `ui-option-group` | accepted |
| [RFC-0022](0022-ui-popover.md) | `ui-popover` | accepted |
| [RFC-0023](0023-ui-tooltip.md) | `ui-tooltip` | accepted |
| [RFC-0024](0024-ui-alert.md) | `ui-alert` | accepted |
| [RFC-0025](0025-ui-menu.md) | `ui-menu`, `ui-menu-item`, `ui-menu-group` | accepted |
| [RFC-0026](0026-ui-dialog.md) | `ui-dialog` | accepted |
| [RFC-0027](0027-ui-toast.md) | `ui-toast`, `ui-toast-region`, `toast()` | accepted |
| [RFC-0028](0028-ui-tabs.md) | `ui-tabs`, `ui-tab`, `ui-tab-panel` | accepted |
| [RFC-0029](0029-ui-accordion.md) | `ui-accordion`, `ui-details` | accepted |
| [RFC-0030](0030-ui-pagination.md) | `ui-pagination` | accepted |
| [RFC-0031](0031-ui-table.md) | `ui-table` | accepted |
| [RFC-0032](0032-ui-virtual-list.md) | `ui-virtual-list`, `VirtualizerController` | accepted |
| [RFC-0033](0033-ui-data-grid.md) | `ui-data-grid` | accepted |
| [RFC-0034](0034-ui-calendar.md) | `ui-calendar`, `CalendarView` | accepted |
| [RFC-0035](0035-ui-date-picker.md) | `ui-date-picker` | accepted |
| [RFC-0036](0036-ui-date-range-picker.md) | `ui-date-range-picker` | accepted |
| [RFC-0037](0037-ui-combobox.md) | `ui-combobox`, `ComboboxBase` | accepted |
| [RFC-0038](0038-ui-number-input.md) | `ui-number-input` | accepted |
| [RFC-0039](0039-ui-file-upload.md) | `ui-file-upload` | accepted |
| [RFC-0040](0040-ui-multi-select.md) | `ui-multi-select` | accepted |
| [RFC-0041](0041-ui-avatar.md) | `ui-avatar`, `ui-avatar-group` | accepted |
| [RFC-0042](0042-ui-description-list.md) | `ui-description-list` | accepted |
| [RFC-0043](0043-ui-stat.md) | `ui-stat` | accepted |
| [RFC-0044](0044-ui-empty-state.md) | `ui-empty-state` | accepted |
| [RFC-0045](0045-ui-skeleton.md) | `ui-skeleton` | accepted |
| [RFC-0046](0046-ui-button-group.md) | `ui-button-group` | accepted |
| [RFC-0047](0047-ui-segmented-control.md) | `ui-segmented-control`, `ui-segment` | accepted |
| [RFC-0048](0048-ui-split-button.md) | `ui-split-button`, `MenuBase` | accepted |
| [RFC-0049](0049-ui-grid.md) | `ui-grid` | accepted |
| [RFC-0050](0050-ui-app-shell.md) | `ui-app-shell` | accepted |
| [RFC-0051](0051-ui-drawer.md) | `ui-drawer`, `DialogBase` | accepted |
| [RFC-0052](0052-ui-breadcrumbs.md) | `ui-breadcrumbs`, `ui-breadcrumb-item` | accepted |
| [RFC-0053](0053-ui-side-nav.md) | `ui-side-nav`, `ui-side-nav-group`, `ui-side-nav-item` | accepted |
| [RFC-0054](0054-ui-stepper.md) | `ui-stepper`, `ui-step` | accepted |
| [RFC-0055](0055-ui-list.md) | `ui-list` | accepted |
| [RFC-0056](0056-ui-tree.md) | `ui-tree`, `ui-tree-item` | accepted |
| [RFC-0057](0057-ui-formatters.md) | `ui-format-date`, `ui-format-number`, `ui-relative-time` | accepted |
