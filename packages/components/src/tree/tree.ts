import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { RovingTabindexController } from '@heliumui/core/roving-tabindex';
import { TypeaheadController } from '@heliumui/core/typeahead';

import { UiTreeItem } from './tree-item.js';
import styles from './tree.styles.js';

/** How many items the user may select. */
export type TreeSelection = 'none' | 'single' | 'multiple';

/** `detail` of `ui-selection-change`. */
export interface TreeSelectionChangeDetail {
  /** The `value`s of the selected items after the change, in document order. */
  selected: string[];
  /** The item the user selected or cleared. */
  item: UiTreeItem;
}

/** Keyboard support (APG tree view): one tab stop, the arrow keys move between visible items. */
export const treeKeyboard = [
  { keys: ['ArrowDown'], action: 'Focus the next visible item' },
  { keys: ['ArrowUp'], action: 'Focus the previous visible item' },
  {
    keys: ['ArrowRight'],
    action:
      'Expand a collapsed item; on an expanded item, focus its first child (ArrowLeft in RTL)',
  },
  {
    keys: ['ArrowLeft'],
    action: 'Collapse an expanded item; otherwise focus its parent (ArrowRight in RTL)',
  },
  { keys: ['Home'], action: 'Focus the first item' },
  { keys: ['End'], action: 'Focus the last visible item' },
  {
    keys: ['Enter'],
    action: 'Select the item; in a tree without `selection`, expand or collapse it',
  },
  { keys: [' '], action: 'Select the item (`single`) or toggle it (`multiple`)' },
  { keys: ['*'], action: 'Expand every sibling of the item' },
  { keys: ['a'], action: 'Type characters to focus the next item whose name starts with them' },
] as const satisfies KeyboardMap;

/**
 * A hierarchy the user can expand, collapse and select from: folders and files, categories,
 * an organisation chart. Items are nested `ui-tree-item` elements; branches can load their
 * children on demand (`lazy`). The items' `ui-open`, `ui-close` and `ui-load-children` events
 * bubble, so one listener on the tree serves every item (`event.target` is the item).
 *
 * @tag ui-tree
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The top-level `ui-tree-item` elements.
 * @slot label - A visible label. Use the `label` attribute for a name that is not shown.
 * @csspart label - The visible label. Not rendered without the `label` slot.
 * @csspart body - The element with `role="tree"` around the items.
 * @fires {CustomEvent<TreeSelectionChangeDetail>} ui-selection-change - The user selected or cleared an item (a click, Enter or Space). Cancelable: `preventDefault()` keeps the selection. Not fired when an item's `selected` is set from code.
 */
export class UiTree extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    selection: { reflect: true, useDefault: true },
  };

  /** Accessible name of the tree, not shown. The `label` slot shows a visible one instead. */
  label = '';

  /** `none` (items only expand and collapse), `single` or `multiple`. */
  selection: TreeSelection = 'none';

  readonly #slots = new HasSlotController(this, ['label']);
  readonly #roving = new RovingTabindexController<UiTreeItem>(this, {
    items: () => this.visibleItems,
    orientation: 'vertical',
    wrap: false,
  });
  readonly #typeahead = new TypeaheadController<UiTreeItem>(this, {
    items: () => this.visibleItems,
    current: () => this.#roving.active,
    text: (item) => item.text,
    listen: false,
    onMatch: (item) => this.#roving.setActive(item, true),
  });

  /** Every tree item, in document order. */
  get items(): UiTreeItem[] {
    return [...this.querySelectorAll<UiTreeItem>('ui-tree-item')];
  }

  /** The items whose ancestors are all expanded, in document order. */
  get visibleItems(): UiTreeItem[] {
    return this.items.filter((item) => {
      for (let p = item.parentElement; p && p !== this; p = p.parentElement) {
        if (p instanceof UiTreeItem && !p.expanded) return false;
      }
      return !item.hidden;
    });
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeydown);
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeydown);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    // Items write `aria-selected` only in a selectable tree.
    if (changed.has('selection')) for (const item of this.items) item.requestUpdate();
  }

  /** @internal A click on an item's row: select it, or expand/collapse it without selection. */
  _activate(item: UiTreeItem): void {
    if (this.selection === 'none') item._toggle();
    else this.#select(item);
  }

  #select(item: UiTreeItem) {
    if (item.disabled || this.selection === 'none') return;
    const single = this.selection === 'single';
    if (single && item.selected) return;
    const on = (other: UiTreeItem) => (other === item ? !item.selected : !single && other.selected);
    const selected = this.items.filter(on).map((other) => other.value);
    if (
      this.emit<TreeSelectionChangeDetail>(
        'ui-selection-change',
        { selected, item },
        { cancelable: true },
      ).defaultPrevented
    ) {
      return;
    }
    for (const other of this.items) other.selected = on(other);
  }

  #onKeydown = (event: KeyboardEvent) => {
    const item = (event.target as Element).closest?.<UiTreeItem>('ui-tree-item');
    if (!item || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    let { key } = event;
    if (this.matches(':dir(rtl)')) {
      if (key === 'ArrowRight') key = 'ArrowLeft';
      else if (key === 'ArrowLeft') key = 'ArrowRight';
    }
    const parent = item.parentElement?.closest<UiTreeItem>('ui-tree-item');
    if (key === 'ArrowRight') {
      const child = item.items.find((c) => !c.disabled && !c.hidden);
      if (!item._toggle(true) && item.expanded && child) this.#roving.setActive(child, true);
    } else if (key === 'ArrowLeft') {
      if (!item._toggle(false) && parent) this.#roving.setActive(parent, true);
    } else if (key === 'Enter') {
      this._activate(item);
    } else if (key === ' ' && !this.#typeahead.buffer) {
      this.#select(item);
    } else if (key === '*') {
      for (const sibling of (parent ?? this).querySelectorAll<UiTreeItem>(
        ':scope > ui-tree-item',
      )) {
        sibling._toggle(true);
      }
    } else {
      this.#typeahead.handleKeydown(event);
      return;
    }
    event.preventDefault();
  };

  override render() {
    const hasLabel = this.#slots.has('label');
    return html`
      <div part="label" id="label" ?hidden=${!hasLabel}><slot name="label"></slot></div>
      <div
        part="body"
        role="tree"
        aria-label=${hasLabel ? nothing : this.label || nothing}
        aria-labelledby=${hasLabel ? 'label' : nothing}
        aria-multiselectable=${this.selection === 'multiple' ? 'true' : nothing}
      >
        <slot @slotchange=${() => this.requestUpdate()}></slot>
      </div>
    `;
  }
}
