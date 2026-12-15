import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { LocalizeController } from '@heliumui/core/localize';

import styles from './pagination.styles.js';

/** `detail` of `ui-change`. */
export interface PaginationChangeDetail {
  /** The page the user asked for, from 1. */
  page: number;
  /** The page size, changed when the user picked another one. */
  pageSize: number;
}

/**
 * The page numbers to show for `page` of `count`: every page up to 7, else the first, the
 * last, the current one and its neighbours, with `0` for each gap ("…"). Always 7 entries
 * past 7 pages, so the buttons do not move while paging.
 */
export function pageItems(page: number, count: number): number[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, count];
  if (page >= count - 3) return [1, 0, count - 4, count - 3, count - 2, count - 1, count];
  return [1, 0, page - 1, page, page + 1, 0, count];
}

/**
 * Moves through a list or table split into pages: previous and next buttons, page numbers,
 * the range of items shown out of the total, and an optional page-size select. The app loads
 * the page; the component only asks for it with `ui-change`.
 *
 * @tag ui-pagination
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @reserve display: block; min-block-size: 40px
 * @csspart label - The range of items shown ("21–30 of 248"). Not rendered while `total` is 0.
 * @csspart body - The list of page buttons.
 * @csspart field - The page-size label and select. Rendered only with `pageSizes`.
 * @csspart control - The native page-size `<select>`.
 * @cssprop --ui-pagination-current-bg - Background of the current page button. Defaults to `--ui-color-action-primary-bg`.
 * @fires {CustomEvent<PaginationChangeDetail>} ui-change - The user asked for another page (a page, previous or next button) or page size (the select; `page` then keeps the first item of the current page in view). Cancelable: `preventDefault()` keeps the current page and size. Not fired when `page` or `pageSize` is set from code.
 */
export class UiPagination extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    page: { type: Number, reflect: true, useDefault: true },
    pageSize: { type: Number, attribute: 'page-size', reflect: true, useDefault: true },
    total: { type: Number, reflect: true, useDefault: true },
    pageSizes: { attribute: false },
    label: { reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
  };

  /**
   * The current page, from 1. Shown clamped between 1 and the page count (the property keeps
   * what was set, so a page set before `total` arrives still applies). Setting it from code
   * fires no event.
   */
  page = 1;

  /** Items per page. */
  pageSize = 10;

  /** The number of items in all pages. 0 shows one empty page. */
  total = 0;

  /** Page sizes to choose from, for example `[10, 25, 50]`. Empty (the default) shows no select. */
  pageSizes: number[] = [];

  /** Accessible name of the navigation landmark. Defaults to the translated "Pagination". */
  label = '';

  /** Every button and the select are disabled, for example while a page loads. */
  disabled = false;

  readonly #localize = new LocalizeController(this);

  /** The number of pages, at least 1. */
  get pageCount(): number {
    return Math.max(1, Math.ceil(this.total / Math.max(1, this.pageSize)));
  }

  /** Ask for `page` (and `pageSize`) with a cancelable `ui-change`, then show it. */
  #request(page: number, pageSize = this.pageSize) {
    if (this.disabled) return false;
    const detail = { page, pageSize };
    if (
      this.emit<PaginationChangeDetail>('ui-change', detail, { cancelable: true }).defaultPrevented
    ) {
      return false;
    }
    Object.assign(this, detail);
    return true;
  }

  /** `page`, clamped to the pages there are. */
  get #current() {
    return Math.min(Math.max(1, Math.floor(this.page) || 1), this.pageCount);
  }

  #go(page: number) {
    if (page >= 1 && page <= this.pageCount && page !== this.#current) this.#request(page);
  }

  #onSize(event: Event) {
    const select = event.target as HTMLSelectElement;
    const size = Number(select.value);
    const first = (this.#current - 1) * this.pageSize;
    if (!this.#request(Math.floor(first / size) + 1, size)) select.value = String(this.pageSize);
  }

  override render() {
    const t = this.#localize;
    const n = (value: number) => t.number(value);
    const { pageCount, pageSize, total, disabled } = this;
    const page = this.#current;
    const first = (page - 1) * pageSize + 1;
    // Previous and next stay focusable at the ends (aria-disabled), so focus is not lost.
    const step = (to: number, label: string, path: string) => {
      const off = disabled || to < 1 || to > pageCount;
      return html`<li>
        <button
          class="step"
          type="button"
          aria-label=${label}
          aria-disabled=${off ? 'true' : nothing}
          ?disabled=${disabled}
          @click=${() => this.#go(to)}
        >
          <svg
            aria-hidden="true"
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d=${path} />
          </svg>
        </button>
      </li>`;
    };
    return html`<nav aria-label=${this.label || t.term('pagination')}>
      ${
        total > 0
          ? html`<span part="label"
              >${t.term('itemRange', n(first), n(Math.min(total, first + pageSize - 1)), n(total))}</span
            >`
          : nothing
      }
      <ul part="body">
        ${step(page - 1, t.term('previousPage'), 'm15 18-6-6 6-6')}
        ${pageItems(page, pageCount).map((item) =>
          item
            ? html`<li>
                <button
                  class="page"
                  type="button"
                  aria-label=${t.term('goToPage', n(item))}
                  aria-current=${item === page ? 'page' : nothing}
                  ?disabled=${disabled}
                  @click=${() => this.#go(item)}
                >
                  ${n(item)}
                </button>
              </li>`
            : html`<li class="gap" aria-hidden="true">…</li>`,
        )}
        ${step(page + 1, t.term('nextPage'), 'm9 18 6-6-6-6')}
      </ul>
      ${
        this.pageSizes.length
          ? html`<label part="field">
              <span>${t.term('rowsPerPage')}</span>
              <select part="control" ?disabled=${disabled} @change=${this.#onSize}>
                ${this.pageSizes.map(
                  (size) =>
                    html`<option value=${size} ?selected=${size === pageSize}>${n(size)}</option>`,
                )}
              </select>
            </label>`
          : nothing
      }
    </nav>`;
  }
}
