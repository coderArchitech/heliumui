import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { check } from '@heliumui/core/icons';
import { OverlayController } from '@heliumui/core/overlay';

import styles from './menu-item.styles.js';

/** What activating a menu item does: run a command, toggle, or pick one of a set. */
export type MenuItemType = 'normal' | 'checkbox' | 'radio';

const roles: Record<MenuItemType, string> = {
  normal: 'menuitem',
  checkbox: 'menuitemcheckbox',
  radio: 'menuitemradio',
};

/**
 * One command in a `ui-menu`: a plain item, a checkbox item that toggles, a radio item that is
 * one choice of a set, or an item that opens a submenu of the items in its `submenu` slot. The
 * menu moves focus to it, activates it and fires `ui-select`; the item fires no events itself.
 *
 * @tag ui-menu-item
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr shell
 * @reserve display: none
 * @slot - The item's text.
 * @slot prefix - An icon before the text.
 * @slot suffix - Text after the label, such as a keyboard shortcut.
 * @slot submenu - `ui-menu-item` (and `ui-menu-group`) elements of a submenu that this item opens.
 * @csspart icon - The space for the check mark of a checkbox or radio item, drawn when checked.
 * @csspart label - The item's text.
 * @csspart panel - The submenu (role `menu`), a popover in the top layer. Rendered only with a submenu.
 * @cssstate open - The submenu is open.
 */
export class UiMenuItem extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    type: { reflect: true, useDefault: true },
    value: { reflect: true, useDefault: true },
    checked: { type: Boolean, reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
    open: { type: Boolean, reflect: true, useDefault: true },
  };

  /**
   * `normal` (a command), `checkbox` (activating it toggles `checked`) or `radio` (activating it
   * checks it and unchecks the other radio items of its group or menu level).
   */
  type: MenuItemType = 'normal';

  /** Passed in the menu's `ui-select` event, to tell items apart without reading their text. */
  value = '';

  /** Whether a checkbox or radio item is checked. The menu changes it when the user activates the item. */
  checked = false;

  /** The item cannot be activated; arrow keys and typeahead skip it. */
  disabled = false;

  /**
   * Whether the item's submenu is open. The menu opens and closes it (pointer, arrow keys);
   * setting it from code fires no events.
   */
  open = false;

  /** For the `open` custom state. */
  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['submenu']);
  /** Created when the item first gets a submenu. */
  #overlay?: OverlayController;

  constructor() {
    super();
    // The submenu's controller is an implementation detail of the menu: its events stay here.
    const stop = (event: Event) => {
      if (event.target === this) event.stopImmediatePropagation();
    };
    this.addEventListener('ui-open', stop);
    this.addEventListener('ui-close', stop);
  }

  /** Whether the item opens a submenu. */
  get hasSubmenu(): boolean {
    return this.#slots.has('submenu');
  }

  /** The item's own text (prefix, suffix and submenu excluded), which typeahead matches. */
  get text(): string {
    if (isServer) return ''; // No light DOM on the server (TDD §18): the client fills it in after hydration.
    return [...this.childNodes]
      .filter((node) => !(node as Element).slot)
      .map((node) => node.textContent)
      .join('')
      .trim();
  }

  protected override willUpdate(): void {
    if (!this.hasSubmenu) this.open = false;
    else if (!this.#overlay) {
      this.#overlay = new OverlayController(this, {
        panel: () => this.renderRoot.querySelector<HTMLElement>('[part="panel"]'),
        anchor: () => this,
        placement: 'inline-end',
        internals: this.#internals,
      });
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    // Composite with light-DOM items (TDD §12): roles and states live on the host, as
    // attributes so role queries in tests find them (as `ui-option`, RFC-0021).
    const set = (name: string, value: string | false) =>
      value === false ? this.removeAttribute(name) : this.setAttribute(name, value);
    set('role', roles[this.type] ?? roles.normal);
    set('aria-checked', this.type !== 'normal' && String(this.checked));
    set('aria-disabled', this.disabled && 'true');
    set('aria-haspopup', this.hasSubmenu && 'menu');
    set('aria-expanded', this.hasSubmenu && String(this.open));
  }

  override render() {
    const checkable = this.type === 'checkbox' || this.type === 'radio';
    return html`${
        checkable ? html`<span part="icon">${this.checked ? check() : nothing}</span>` : nothing
      }<slot name="prefix"></slot><span part="label"><slot></slot></span
      ><slot name="suffix"></slot>${
        this.hasSubmenu
          ? html`<svg
                class="chevron"
                aria-hidden="true"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
              <div part="panel" role="menu" popover="auto" aria-label=${this.text}>
                <slot name="submenu"></slot>
              </div>`
          : html`<slot name="submenu" hidden></slot>`
      }`;
  }
}
