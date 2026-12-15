import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import { MenuBase, menuKeyboard } from '../menu/menu.js';
import menuStyles from '../menu/menu.styles.js';
import styles from './split-button.styles.js';

export type { MenuSelectDetail, OverlayCloseDetail } from '../menu/menu.js';

/** Visual weight of a split button. */
export type SplitButtonVariant = 'primary' | 'secondary' | 'danger';

/** Control size, shared by every sized component. */
export type SplitButtonSize = 'sm' | 'md' | 'lg';

/**
 * Keyboard support: the main button and the menu button are two tab stops. The menu button is
 * an APG menu button (`menuKeyboard`, where "the trigger" is the menu button).
 */
export const splitButtonKeyboard = [
  { keys: ['Enter', ' '], action: 'On the main button: run the main action (`ui-activate`)' },
  ...menuKeyboard,
] as const satisfies KeyboardMap;

/**
 * A main action button joined to a menu button that opens a list of related actions, for
 * example "Save" with "Save as draft" and "Save as template".
 *
 * Put `ui-menu-item` elements in the default slot, directly or inside `ui-menu-group`
 * elements, as in `ui-menu`. Activating the main button fires `ui-activate`; picking an item
 * fires `ui-select`.
 *
 * @tag ui-split-button
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr shell
 * @reserve display: inline-block; min-block-size: var(--ui-control-height-md)
 * @slot - The `ui-menu-item` and `ui-menu-group` elements (a `ui-divider` separates items).
 * @slot label - Rich label of the main button. Use the `label` attribute for plain text.
 * @slot prefix - Content before the main button's label, usually an icon.
 * @csspart control - The main native `<button>`.
 * @csspart label - Wrapper around the main button's label.
 * @csspart prefix - Wrapper around the prefix slot. Not rendered when the slot is empty.
 * @csspart trigger - The native `<button>` that opens the menu.
 * @csspart icon - The chevron in the menu button.
 * @csspart panel - The menu (role `menu`), a popover in the top layer.
 * @cssprop --ui-split-button-radius - Outer corner radius. Defaults to `--ui-radius-control`.
 * @cssprop --ui-menu-panel-max-height - Maximum block size of the menu and its submenus before they scroll. Defaults to `20rem`.
 * @cssprop --ui-menu-min-width - Minimum inline size of the menu. Defaults to `10rem`; the menu is never narrower than the split button.
 * @cssstate open - The menu is open.
 * @fires {CustomEvent<void>} ui-activate - The user activated the main button (click, Enter or Space).
 * @fires {CustomEvent<MenuSelectDetail>} ui-select - The user activated a menu item (not one that opens a submenu). A checkbox or radio item has already changed `checked`. Cancelable: `preventDefault()` keeps the menu open.
 * @fires {CustomEvent<void>} ui-open - The user opened the menu from the menu button. Not fired when `open` is set from code.
 * @fires {CustomEvent<OverlayCloseDetail>} ui-close - The menu closed after a user action. `detail.source` is `select`, `trigger`, `tab` or `light-dismiss`. Cancelable, except for `light-dismiss`. Not fired when `open` is set from code.
 */
export class UiSplitButton extends MenuBase {
  static override styles = [UiElement.baseStyles, menuStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    menuLabel: { attribute: 'menu-label', reflect: true, useDefault: true },
    variant: { reflect: true, useDefault: true },
    size: { reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Label of the main button. Every split button needs one, from this attribute or the `label` slot. */
  label = '';

  /**
   * Accessible name of the menu button and the menu, for example "More save options".
   * Defaults to the main button's label.
   */
  menuLabel = '';

  /** Visual weight. Use one `primary` button per view. */
  variant: SplitButtonVariant = 'secondary';

  /** Control size. */
  size: SplitButtonSize = 'md';

  /** Disables both buttons. */
  disabled = false;

  readonly #slots = new HasSlotController(this, ['prefix']);

  protected override get trigger(): HTMLElement | undefined {
    return this.shadowRoot?.querySelector<HTMLElement>('[part="trigger"]') ?? undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.querySelector(':scope > [slot="label"]')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  /** Focuses the main button. */
  override focus(options?: FocusOptions): void {
    this.shadowRoot?.querySelector<HTMLElement>('[part="control"]')?.focus(options);
  }

  #onActivate = () => {
    this.emit('ui-activate');
  };

  override render() {
    const name =
      this.menuLabel ||
      this.label ||
      this.querySelector(':scope > [slot="label"]')?.textContent?.trim() ||
      '';
    return html`<span class="anchor"
        ><button part="control" type="button" ?disabled=${this.disabled} @click=${this.#onActivate}>
          ${
            this.#slots.has('prefix')
              ? html`<span part="prefix"><slot name="prefix"></slot></span>`
              : html`<slot name="prefix" hidden></slot>`
          }<span part="label"
            ><slot name="label" @slotchange=${() => this.requestUpdate()}>${this.label}</slot></span
          ></button
        ><button
          part="trigger"
          type="button"
          ?disabled=${this.disabled}
          aria-label=${name || nothing}
          aria-haspopup="menu"
          aria-expanded=${String(this.open)}
        >
          <svg
            part="icon"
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
            <path d="m6 9 6 6 6-6" />
          </svg></button></span
      >${this.renderPanel(name)}`;
  }
}
