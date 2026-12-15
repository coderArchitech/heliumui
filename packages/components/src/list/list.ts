import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { check } from '@heliumui/core/icons';
import { ResizeController } from '@heliumui/core/resize';
import { TypeaheadController } from '@heliumui/core/typeahead';
import { VirtualizerController } from '@heliumui/core/virtualizer';

import styles from './list.styles.js';

/** One entry of `items`. */
export interface ListItem {
  /** Identifies the item in `selected` and in events. Unique within the list. */
  value: string;
  /** The item's text, also what typeahead matches. */
  label: string;
  /** Secondary text under the label. */
  description?: string;
  /** The item cannot be selected or activated, and the arrow keys skip it. */
  disabled?: boolean;
}

/** Draws an item's content (text or a Lit template; nothing interactive). */
export type ListRenderItem = (item: ListItem, index: number) => unknown;

/** How many items the user may select. */
export type ListSelection = 'none' | 'single' | 'multiple';

/** `detail` of `ui-selection-change`. */
export interface ListSelectionChangeDetail {
  /** The values of the selected items after the change. */
  selected: string[];
}

/** `detail` of `ui-item-activate`. */
export interface ListItemActivateDetail {
  /** The item's data. */
  item: ListItem;
  /** The item's `value`. */
  value: string;
  /** Index of the item in `items`. */
  index: number;
}

/** Lists longer than this render only the items in view (TDD §20 shared rules). */
export const LIST_VIRTUALIZE_AFTER = 100;

/** Keyboard support (APG listbox), with focus on the list and the current item as its active descendant. */
export const listKeyboard = [
  { keys: ['ArrowDown'], action: 'Move to the next item' },
  { keys: ['ArrowUp'], action: 'Move to the previous item' },
  { keys: ['Home'], action: 'Move to the first item' },
  { keys: ['End'], action: 'Move to the last item' },
  { keys: [' '], action: 'Select the item (`single`) or toggle it (`multiple`)' },
  { keys: ['Enter'], action: 'Activate the item (`ui-item-activate`)' },
  { keys: ['Shift+ArrowDown'], action: 'Move to the next item and toggle it (`multiple`)' },
  { keys: ['Shift+ArrowUp'], action: 'Move to the previous item and toggle it (`multiple`)' },
  {
    keys: ['Control+a'],
    action: 'Select every item, or clear the selection when all are selected (`multiple`)',
  },
  { keys: ['a'], action: 'Type characters to move to the next item whose label starts with them' },
] as const satisfies KeyboardMap;

/**
 * A list of items the user can move through with the keyboard, select (one or several) and
 * activate. Items are data (`items`); lists longer than 100 items render only the items in
 * view, so tens of thousands of items stay fast.
 *
 * @tag ui-list
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot label - A visible label. Use the `label` attribute for a name that is not shown.
 * @csspart label - The visible label. Not rendered without the `label` slot.
 * @csspart body - The scroll container, the element with `role="listbox"` that takes focus.
 * @cssprop --ui-list-max-height - Largest block size of the list before it scrolls. Defaults to `20rem`.
 * @cssprop --ui-list-item-padding - Inline padding of each item. Defaults to `--ui-space-3`.
 * @fires {CustomEvent<ListSelectionChangeDetail>} ui-selection-change - The user selected or cleared items (a click, Space, Shift+ArrowUp/ArrowDown or Ctrl+A). Cancelable: `preventDefault()` keeps the selection. Not fired when `selected` is set from code.
 * @fires {CustomEvent<ListItemActivateDetail>} ui-item-activate - The user activated an item: Enter, a double click, or a click when `selection` is `none`.
 */
export class UiList extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    items: { attribute: false },
    renderItem: { attribute: false },
    selected: { attribute: false },
    selection: { reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
  };

  /** The data, one entry per item. */
  items: ListItem[] = [];

  /** Draws an item's content. Default: its `label` and `description`. Keep it free of controls. */
  renderItem?: ListRenderItem;

  /** The values of the selected items. */
  selected: string[] = [];

  /** `none` (items are only activated), `single` or `multiple`. */
  selection: ListSelection = 'none';

  /** Accessible name of the list, not shown. The `label` slot shows a visible one instead. */
  label = '';

  readonly #slots = new HasSlotController(this, ['label']);
  /** Index in `items` of the current item (the active descendant), or -1. */
  #active = -1;
  #selected = new Set<string>();
  #virtual?: VirtualizerController;
  /** Item block size in px, measured from a rendered item once the list is virtual. */
  #rowHeight = 36;
  /** Scroll the current item into view after the next update. */
  #reveal = false;
  readonly #typeahead = new TypeaheadController<ListItem>(this, {
    items: () => this.items,
    current: () => this.items[this.#active],
    text: (item) => item.label,
    skip: (item) => !!item.disabled,
    listen: false,
    onMatch: (item) => this.#move(this.items.indexOf(item)),
  });

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  /** Scrolls item `index` into view: to the top (`start`) or only as far as needed (`nearest`). */
  scrollToIndex(index: number, align: 'start' | 'nearest' = 'nearest'): void {
    if (this.#isVirtual) this.#virtual!.scrollToIndex(index, align);
    else this.#body?.querySelector(`#i${index}`)?.scrollIntoView({ block: align });
  }

  get #body() {
    return this.renderRoot.querySelector<HTMLElement>('[part="body"]');
  }

  get #isVirtual() {
    return !!this.#virtual && this.items.length > LIST_VIRTUALIZE_AFTER;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('selected')) this.#selected = new Set(this.selected);
    if (this.#active >= this.items.length) this.#active = -1;
    if (!this.#virtual && this.items.length > LIST_VIRTUALIZE_AFTER) {
      this.#virtual = new VirtualizerController(this, {
        scroller: () => this.#body,
        count: () => this.items.length,
        itemSize: () => this.#rowHeight,
      });
      // Items have one block size, from the density's row height; measure a rendered one.
      new ResizeController(this, {
        target: () => this.renderRoot.querySelector('[role="option"]'),
        callback: (entry) => {
          const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
          if (height && height !== this.#rowHeight) {
            this.#rowHeight = height;
            // Positions were computed with the old height: bring the current item back.
            this.#reveal = true;
            this.requestUpdate();
          }
        },
      });
    }
  }

  protected override updated(): void {
    // Sizes through the CSSOM: style attributes are blocked by a strict CSP.
    const body = this.#body!;
    const virtual = this.#isVirtual;
    const { size, offset } = virtual ? this.#virtual!.range : { size: 0, offset: 0 };
    for (const [name, value] of [
      ['--_total', size],
      ['--_offset', offset],
      ['--_size', this.#rowHeight],
    ] as const) {
      if (virtual) body.style.setProperty(name, `${value}px`);
      else body.style.removeProperty(name);
    }
    if (this.#reveal && this.#active >= 0) {
      this.#reveal = false;
      this.scrollToIndex(this.#active);
    }
  }

  #enabled(index: number) {
    const item = this.items[index];
    return !!item && !item.disabled;
  }

  /** The nearest enabled item from `index` in `step` direction (±1), or -1. */
  #find(index: number, step: number) {
    for (let i = index; i >= 0 && i < this.items.length; i += step) {
      if (this.#enabled(i)) return i;
    }
    return -1;
  }

  #move(index: number) {
    if (index < 0) return;
    this.#active = index;
    this.#reveal = true;
    this.requestUpdate();
  }

  /** Emits `ui-selection-change` for `next` and applies it unless cancelled. */
  #commit(next: string[]) {
    if (
      !this.emit<ListSelectionChangeDetail>(
        'ui-selection-change',
        { selected: next },
        { cancelable: true },
      ).defaultPrevented
    ) {
      this.selected = next;
    }
  }

  /** Selects (`single`) or toggles (`multiple`) item `index`. */
  #select(index: number) {
    const item = this.items[index];
    if (!item || item.disabled || this.selection === 'none') return;
    const { value } = item;
    if (this.selection === 'single') {
      if (!this.#selected.has(value) || this.selected.length > 1) this.#commit([value]);
    } else {
      this.#commit(
        this.#selected.has(value)
          ? this.selected.filter((v) => v !== value)
          : [...this.selected, value],
      );
    }
  }

  #activate(index: number) {
    const item = this.items[index];
    if (!item || item.disabled) return;
    this.emit<ListItemActivateDetail>('ui-item-activate', { item, value: item.value, index });
  }

  #onFocus = () => {
    if (this.#active >= 0) return;
    // Start on the first selected item, else the first enabled one.
    const first = this.items.findIndex((item) => this.#selected.has(item.value) && !item.disabled);
    this.#move(first >= 0 ? first : this.#find(0, 1));
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (this.#typeahead.handleKeydown(event)) return;
    const { key, shiftKey } = event;
    const active = this.#active;
    const multiple = this.selection === 'multiple';
    let next = -2;
    if (key === 'ArrowDown') next = this.#find(active + 1, 1);
    else if (key === 'ArrowUp') next = active < 0 ? this.#find(0, 1) : this.#find(active - 1, -1);
    else if (key === 'Home') next = this.#find(0, 1);
    else if (key === 'End') next = this.#find(this.items.length - 1, -1);
    else if (key === ' ') this.#select(active);
    else if (key === 'Enter') this.#activate(active);
    else if (multiple && (event.ctrlKey || event.metaKey) && key.toLowerCase() === 'a') {
      const all = this.items.filter((item) => !item.disabled).map((item) => item.value);
      this.#commit(all.every((value) => this.#selected.has(value)) ? [] : all);
    } else return;
    event.preventDefault();
    if (next < -1) return;
    this.#move(next);
    if (next >= 0 && shiftKey && multiple && (key === 'ArrowDown' || key === 'ArrowUp')) {
      this.#select(next);
    }
  };

  #indexOf(event: Event) {
    const option = (event.target as Element).closest?.<HTMLElement>('[role="option"]');
    return option ? Number(option.dataset['index']) : -1;
  }

  #onClick = (event: MouseEvent) => {
    const index = this.#indexOf(event);
    if (!this.#enabled(index)) return;
    this.#active = index;
    this.requestUpdate();
    if (this.selection === 'none') this.#activate(index);
    else this.#select(index);
  };

  #onDblClick = (event: MouseEvent) => {
    if (this.selection !== 'none') this.#activate(this.#indexOf(event));
  };

  #renderItem(item: ListItem, index: number) {
    const selected = this.#selected.has(item.value);
    const virtual = this.#isVirtual;
    return html`<div
      role="option"
      id="i${index}"
      data-index=${index}
      aria-selected=${this.selection === 'none' ? nothing : String(selected)}
      aria-disabled=${item.disabled ? 'true' : nothing}
      aria-setsize=${virtual ? this.items.length : nothing}
      aria-posinset=${virtual ? index + 1 : nothing}
      ?data-active=${index === this.#active}
    >
      ${
        this.selection === 'multiple'
          ? html`<span class="check" aria-hidden="true">${selected ? check() : nothing}</span>`
          : nothing
      }
      <span class="content"
        >${
          this.renderItem
            ? this.renderItem(item, index)
            : html`<span class="text">${item.label}</span>${
                  item.description
                    ? html`<span class="description">${item.description}</span>`
                    : nothing
                }`
        }</span
      >
    </div>`;
  }

  override render() {
    const hasLabel = this.#slots.has('label');
    const { start, end } = this.#isVirtual
      ? this.#virtual!.range
      : { start: 0, end: this.items.length };
    const active = this.#active;
    // Only rendered items can be the active descendant.
    const activeId = active >= start && active < end ? `i${active}` : nothing;
    // Items are recycled by position (no keys): scrolling updates existing nodes (TDD §19).
    return html`
      <div part="label" id="label" ?hidden=${!hasLabel}><slot name="label"></slot></div>
      <div
        part="body"
        role="listbox"
        tabindex="0"
        aria-label=${hasLabel ? nothing : this.label || nothing}
        aria-labelledby=${hasLabel ? 'label' : nothing}
        aria-multiselectable=${this.selection === 'multiple' ? 'true' : nothing}
        aria-activedescendant=${activeId}
        @focus=${this.#onFocus}
        @keydown=${this.#onKeydown}
        @click=${this.#onClick}
        @dblclick=${this.#onDblClick}
      >
        <div class="spacer" role="none">
          <div class="window" role="none">
            ${this.items.slice(start, end).map((item, i) => this.#renderItem(item, start + i))}
          </div>
        </div>
      </div>
    `;
  }
}
