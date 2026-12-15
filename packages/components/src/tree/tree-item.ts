import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { glyphStyles, spinner } from '@heliumui/core/icons';

import styles from './tree-item.styles.js';

/** `detail` of `ui-load-children`. */
export interface TreeLoadChildrenDetail {
  /**
   * Optional: pass the promise of the load. The item stays busy until child items are added,
   * `lazy` is cleared, or the promise settles; a rejected promise collapses it again.
   */
  waitUntil: (promise: Promise<unknown>) => void;
}

/** The tree that owns `item`, or `null`. */
const treeOf = (item: Element) =>
  item.closest('ui-tree') as (HTMLElement & { _activate(item: UiTreeItem): void }) | null;

/** The parent tree item of `item`, or `null`. */
const parentOf = (item: Element) => item.parentElement?.closest<UiTreeItem>('ui-tree-item') ?? null;

/**
 * One node of a `ui-tree`: a name, an optional icon and, nested inside it, its child
 * `ui-tree-item` elements. A `lazy` item has children the app loads when the user first
 * expands it: it fires `ui-load-children` and shows a busy state until children are added.
 *
 * @tag ui-tree-item
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - Child `ui-tree-item` elements.
 * @slot label - The item's name, when it needs markup. Use the `label` attribute for plain text.
 * @slot icon - An icon before the name.
 * @csspart control - The item's row: indent, expand chevron, icon and name.
 * @csspart icon - Wrapper around the icon slot. Not rendered without an icon.
 * @csspart label - Wrapper around the name.
 * @csspart body - The group of child items (`role="group"`). Hidden while collapsed.
 * @cssprop --ui-tree-indent - Indent per level. Defaults to `--ui-space-5`.
 * @cssstate expanded - The item's children are shown.
 * @cssstate selected - The item is selected.
 * @fires {CustomEvent<void>} ui-open - The user expanded the item (a chevron click, ArrowRight, Enter in a tree without selection, or `*`). Cancelable. Not fired when `expanded` is set from code, nor for a `lazy` item without children, which fires `ui-load-children` instead.
 * @fires {CustomEvent<void>} ui-close - The user collapsed the item. Cancelable. Not fired when `expanded` is set from code.
 * @fires {CustomEvent<TreeLoadChildrenDetail>} ui-load-children - The user expanded a `lazy` item that has no children yet. The app adds child items (and may pass its promise to `detail.waitUntil()`); the item is expanded and busy (`loading`) until then. Cancelable: `preventDefault()` keeps it collapsed.
 */
export class UiTreeItem extends UiElement {
  static override styles = [UiElement.baseStyles, glyphStyles, styles];

  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
    expanded: { type: Boolean, reflect: true, useDefault: true },
    selected: { type: Boolean, reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
    lazy: { type: Boolean, reflect: true, useDefault: true },
    loading: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Identifies the item in the tree's `ui-selection-change`. */
  value = '';

  /** The item's name, also what typeahead matches. Every item needs one, from this attribute or the `label` slot. */
  label = '';

  /** Whether the child items are shown. */
  expanded = false;

  /** Whether the item is selected (in a tree with `selection`). */
  selected = false;

  /** The item cannot be selected, expanded or focused with the arrow keys. */
  disabled = false;

  /** The item has children the app loads when the user first expands it (`ui-load-children`). */
  lazy = false;

  /** Children are loading: shows a spinner and sets `aria-busy`. Set while a `lazy` item waits for its children. */
  loading = false;

  readonly #slots = new HasSlotController(this, ['icon', 'label']);
  readonly #internals = this.attachInternals();

  /** The child tree items. */
  get items(): UiTreeItem[] {
    if (isServer) return []; // No light DOM on the server (TDD §18): the client fills it in after hydration.
    return [...this.querySelectorAll<UiTreeItem>(':scope > ui-tree-item')];
  }

  /** The item's name: `label`, else the text of the `label` slot. */
  get text(): string {
    if (isServer) return this.label;
    return this.label || this.querySelector(':scope > [slot="label"]')?.textContent?.trim() || '';
  }

  /** Has child items, or will have (`lazy`). */
  get #branch() {
    return this.lazy || this.items.length > 0;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Composite with light-DOM items (TDD §12): roles as host attributes (as `ui-option`).
    this.setAttribute('role', 'treeitem');
    // Keyboard support is the tree's (roving focus on the host); clicks land on the host too.
    this.addEventListener('click', this.#onClick);
    if (!this.text) this.warn('needs a name: set the `label` attribute or fill the `label` slot.');
  }

  /**
   * @internal Expands (`open`) or collapses the item for a user action, with its events.
   * Returns `false` when nothing changed.
   */
  _toggle(open = !this.expanded): boolean {
    if (open === this.expanded || this.disabled || !this.#branch) return false;
    if (open && this.lazy && !this.items.length) {
      let promise: Promise<unknown> | undefined;
      const event = this.emit<TreeLoadChildrenDetail>(
        'ui-load-children',
        { waitUntil: (p) => (promise = p) },
        { cancelable: true },
      );
      if (event.defaultPrevented) return false;
      this.loading = true;
      promise?.then(
        () => this.#loaded(),
        () => {
          this.loading = false;
          this.expanded = false;
        },
      );
    } else if (
      this.emit(open ? 'ui-open' : 'ui-close', undefined, { cancelable: true }).defaultPrevented
    ) {
      return false;
    }
    this.expanded = open;
    // Collapsing hides a focused descendant: keep focus on this item.
    if (!open && this !== document.activeElement && this.contains(document.activeElement)) {
      this.focus();
    }
    return true;
  }

  /** Loading finished: a lazy item without children becomes a leaf. */
  #loaded() {
    this.loading = false;
    this.lazy = false;
  }

  #onSlotChange = () => {
    if (this.loading && this.items.length) this.#loaded();
    this.requestUpdate();
    // The tree re-reads its items (roving tab index, levels).
    (treeOf(this) as UiElement | null)?.requestUpdate();
  };

  /** A click on this item's row (not a child's): the chevron toggles, the rest activates. */
  #onClick = (event: MouseEvent) => {
    const path = event.composedPath();
    const row = this.renderRoot.querySelector('[part="control"]');
    if (this.disabled || !row || !path.includes(row)) return;
    if (path.some((node) => (node as Element).classList?.contains('toggle'))) this._toggle();
    else treeOf(this)?._activate(this);
  };

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('lazy') && !this.lazy && this.loading) this.loading = false;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    let level = 1;
    for (let p = parentOf(this); p; p = parentOf(p)) level++;
    const selection = treeOf(this)?.getAttribute('selection');
    const attrs: Record<string, string | null> = {
      'aria-level': String(level),
      'aria-expanded': this.#branch ? String(this.expanded) : null,
      'aria-selected': selection && selection !== 'none' ? String(this.selected) : null,
      'aria-disabled': this.disabled ? 'true' : null,
      'aria-busy': this.loading ? 'true' : null,
    };
    for (const [name, value] of Object.entries(attrs)) {
      if (value === null) this.removeAttribute(name);
      else if (this.getAttribute(name) !== value) this.setAttribute(name, value);
    }
    this.#internals.states[this.expanded ? 'add' : 'delete']('expanded');
    this.#internals.states[this.selected ? 'add' : 'delete']('selected');
    // The indent through the CSSOM: style attributes are blocked by a strict CSP.
    this.renderRoot
      .querySelector<HTMLElement>('[part="control"]')!
      .style.setProperty('--_level', String(level - 1));
  }

  override render() {
    // Always rendered and hidden for a leaf: the server does not know the children, so a
    // conditional template would not match on hydration (TDD §18).
    const branch = this.#branch;
    return html`<div part="control">
        <span class="toggle" aria-hidden="true"
          ><svg
            ?hidden=${!branch}
            width="1em"
            height="1em"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="m9 18 6-6-6-6" /></svg
        ></span>
        <span part="icon" ?hidden=${!this.#slots.has('icon')}><slot name="icon"></slot></span>
        <span part="label"><slot name="label">${this.label}</slot></span>
        ${this.loading ? html`<span class="busy">${spinner()}</span>` : nothing}
      </div>
      <div part="body" role="group" ?hidden=${!this.expanded}>
        <slot @slotchange=${this.#onSlotChange}></slot>
      </div>`;
  }
}
