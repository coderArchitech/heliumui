import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { ResizeController } from '@heliumui/core/resize';
import { VirtualizerController } from '@heliumui/core/virtualizer';

import styles from './virtual-list.styles.js';

/** Renders one item: text or a Lit template. */
export type VirtualListRenderItem<T = unknown> = (item: T, index: number) => unknown;

/**
 * A scrolling list of any length that renders only the items in view (TDD §19): every item
 * has the same block size, from `item-size` or the density's row height. Items come from the
 * `items` property and are drawn by `renderItem`.
 *
 * @tag ui-virtual-list
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr client
 * @reserve display: block; block-size: var(--ui-virtual-list-height, 20rem)
 * @slot label - A visible label. Use the `label` attribute for a name that is not shown.
 * @csspart label - The visible label. Not rendered without the `label` slot.
 * @csspart body - The scroll container, the element with `role="list"`.
 * @cssprop --ui-virtual-list-height - Block size of the list. Defaults to `20rem`.
 * @cssprop --ui-virtual-list-item-padding - Inline padding of each item. Defaults to `--ui-space-3`.
 */
export class UiVirtualList<T = unknown> extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    items: { attribute: false },
    renderItem: { attribute: false },
    itemSize: { type: Number, attribute: 'item-size', reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
  };

  /** The data, one entry per item. */
  items: T[] = [];

  /** Draws an item. Default: the item as text. */
  renderItem: VirtualListRenderItem<T> = (item) => String(item);

  /** Block size of every item, in px. `0` (the default) uses the density's row height (`--ui-row-height`). */
  itemSize = 0;

  /** Accessible name of the list, not shown. The `label` slot shows a visible one instead. */
  label = '';

  readonly #slots = new HasSlotController(this, ['label']);
  /** The density's row height in px, measured from a probe element. */
  #rowHeight = 36;
  readonly #virtual = new VirtualizerController(this, {
    scroller: () => this.renderRoot.querySelector<HTMLElement>('[part="body"]'),
    count: () => this.items.length,
    itemSize: () => this.#size,
  });

  constructor() {
    super();
    // The probe follows `--ui-row-height`, so a density change resizes it.
    new ResizeController(this, {
      target: () => this.renderRoot.querySelector('.probe'),
      callback: (entry) => {
        const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
        if (height && height !== this.#rowHeight) {
          this.#rowHeight = height;
          this.requestUpdate();
        }
      },
    });
  }

  get #size() {
    return this.itemSize > 0 ? this.itemSize : this.#rowHeight;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  /** Scrolls item `index` into view: to the top (`start`) or only as far as needed (`nearest`). */
  scrollToIndex(index: number, align: 'start' | 'nearest' = 'nearest'): void {
    this.#virtual.scrollToIndex(index, align);
  }

  protected override updated(): void {
    // Sizes and the window offset through the CSSOM: style attributes are blocked by a strict CSP.
    const { size, offset } = this.#virtual.range;
    const body = this.renderRoot.querySelector<HTMLElement>('[part="body"]')!;
    body.style.setProperty('--_size', `${this.#size}px`);
    body.style.setProperty('--_total', `${size}px`);
    body.style.setProperty('--_offset', `${offset}px`);
  }

  override render() {
    const { start, end } = this.#virtual.range;
    const hasLabel = this.#slots.has('label');
    const count = this.items.length;
    // Rows are recycled by position (no keys): scrolling updates existing nodes (TDD §19).
    return html`
      <div part="label" id="label" ?hidden=${!hasLabel}><slot name="label"></slot></div>
      <div
        part="body"
        role="list"
        tabindex="0"
        aria-label=${hasLabel ? nothing : this.label || nothing}
        aria-labelledby=${hasLabel ? 'label' : nothing}
      >
        <div class="spacer" role="none">
          <div class="window" role="none">
            ${this.items
              .slice(start, end)
              .map(
                (item, i) =>
                  html`<div role="listitem" aria-posinset=${start + i + 1} aria-setsize=${count}>
                    ${this.renderItem(item, start + i)}
                  </div>`,
              )}
          </div>
        </div>
      </div>
      <div class="probe" aria-hidden="true"></div>
    `;
  }
}
