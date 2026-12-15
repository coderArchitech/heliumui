import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { UiBreadcrumbItem } from './breadcrumb-item.js';
import styles from './breadcrumbs.styles.js';

/**
 * Keyboard support ([APG breadcrumb](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/)):
 * the links and the button that shows collapsed items are ordinary tab stops.
 */
export const breadcrumbsKeyboard = [
  { keys: ['Tab'], action: 'Move to the next link, or the button that shows collapsed items' },
  { keys: ['Enter'], action: 'Follow the focused link' },
  {
    keys: ['Enter', ' '],
    action: 'On the collapsed-items button: show every item and focus the first one it revealed',
  },
] as const satisfies KeyboardMap;

/**
 * The path from the top of a site or application to the current page, as a list of links in a
 * navigation landmark. The last `ui-breadcrumb-item` is the current page (`aria-current="page"`).
 * With `max-items`, a long trail collapses its middle items behind a button after the first
 * item; activating the button shows them all.
 *
 * @tag ui-breadcrumbs
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: block
 * @slot - The `ui-breadcrumb-item` elements, from the top level to the current page.
 * @csspart body - The list of items (`role="list"`) inside the `<nav>`.
 * @cssprop --ui-breadcrumbs-gap - Space between items and separators. Defaults to `--ui-space-gap-sm`.
 */
export class UiBreadcrumbs extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    maxItems: { attribute: 'max-items', type: Number, reflect: true, useDefault: true },
    expandLabel: { attribute: 'expand-label', reflect: true, useDefault: true },
  };

  /** Accessible name of the navigation landmark, for example "Breadcrumb". */
  label = '';

  /**
   * The most items to show. A longer trail shows the first item, a button for the collapsed
   * ones and the last `max-items - 1` items. `0` (the default) shows every item.
   */
  maxItems = 0;

  /**
   * Accessible name of the button that shows collapsed items, for example "Show all".
   * Defaults to the collapsed items' names, separated by commas.
   */
  expandLabel = '';

  /** The user showed the collapsed items. */
  #expanded = false;
  /** Items this element hid. */
  #collapsed = new Set<UiBreadcrumbItem>();

  /** The items, without those the app hid itself. */
  get #items(): UiBreadcrumbItem[] {
    return [...this.children].filter(
      (el): el is UiBreadcrumbItem =>
        el instanceof UiBreadcrumbItem && (!el.hidden || this.#collapsed.has(el)),
    );
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.hasAttribute('aria-label')) {
      this.warn('needs a `label` for its landmark, for example "Breadcrumb".');
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('maxItems')) this.#expanded = false;
  }

  protected override updated(): void {
    this.#sync();
  }

  /** Marks the current item and collapses the middle ones. */
  #sync() {
    const items = this.#items;
    const max = Math.max(2, Math.floor(this.maxItems) || 0);
    const hide =
      !this.#expanded && this.maxItems > 0 && items.length > max
        ? items.slice(1, items.length - (max - 1))
        : [];
    for (const item of this.#collapsed) {
      if (!hide.includes(item)) item.hidden = false;
    }
    for (const item of hide) item.hidden = true;
    this.#collapsed = new Set(hide);
    const label = this.expandLabel || hide.map((item) => item.textContent?.trim() ?? '').join(', ');
    items.forEach((item, i) =>
      item._sync({
        current: i === items.length - 1,
        expand:
          i === 0 && hide.length ? { label, onExpand: () => this.#expand(hide[0]!) } : undefined,
      }),
    );
  }

  #expand(first: UiBreadcrumbItem) {
    this.#expanded = true;
    this.#sync();
    first.focus();
  }

  override render() {
    return html`<nav aria-label=${this.label || nothing}>
      <div part="body" role="list"><slot @slotchange=${() => this.#sync()}></slot></div>
    </nav>`;
  }
}
