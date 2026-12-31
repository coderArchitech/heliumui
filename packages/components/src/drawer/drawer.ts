import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { DialogBase } from '../dialog/dialog-base.js';
import baseStyles from '../dialog/dialog-base.styles.js';
import styles from './drawer.styles.js';

export type { OverlayCloseDetail } from '@heliumui/core/overlay';

/** The edge of the viewport the drawer slides in from. */
export type DrawerPlacement = 'start' | 'end' | 'bottom';

/**
 * Keyboard support ([APG dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)).
 * A modal drawer keeps Tab inside (the browser's modal `<dialog>` makes the rest of the page
 * inert); a `non-modal` drawer lets Tab move on to the page.
 */
export const drawerKeyboard = [
  { keys: ['Escape'], action: 'Close the drawer (cancelable) and return focus to where it was' },
  {
    keys: ['Tab'],
    action:
      'Move focus to the next control in the drawer (in a non-modal drawer, on to the page after the last one)',
  },
] as const satisfies KeyboardMap;

/**
 * A panel that slides in from an edge of the viewport (start, end or bottom) with a title,
 * content and actions: navigation, filters, details of a selected row. Modal by default: a
 * native `<dialog>` in the top layer that makes the rest of the page inert and locks page
 * scrolling. With `non-modal`, it is a `popover="manual"` panel in the top layer and the page
 * stays usable. Escape, the close button and (modal, with `light-dismiss`) a click on the
 * backdrop close it with a cancelable `ui-close`.
 *
 * Open it by setting `open` or calling `show()`. Focus moves to the element with `autofocus`,
 * else the first focusable element in the content, else the drawer, and returns where it was
 * when the drawer closes with focus inside it.
 *
 * While a modal drawer is open, toasts stack above its footer (above the whole drawer at the
 * `bottom`) instead of covering its actions.
 *
 * @tag ui-drawer
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr shell
 * @reserve display: none
 * @slot - The content.
 * @slot label - The title, when it needs markup. Use the `label` attribute for plain text.
 * @slot footer - Actions, such as Cancel and Apply buttons, at the bottom.
 * @slot live - Reserved: the toast region and the `announce()` live regions move here while a modal drawer is open, because the page outside it is inert. Do not put content here.
 * @csspart panel - The drawer: a native `<dialog>`, or a `popover="manual"` element with `role="dialog"` when `non-modal`.
 * @csspart header - Wrapper around the title and the close button.
 * @csspart label - The title (a heading that names the drawer).
 * @csspart control - The close `<button>`.
 * @csspart body - Wrapper around the content; it scrolls when the content is tall.
 * @csspart footer - Wrapper around the footer. Not rendered when the footer slot is empty.
 * @cssprop --ui-drawer-size - Inline size of a `start` or `end` drawer (default `24rem`), block size of a `bottom` drawer (default: its content). Never larger than the viewport.
 * @cssprop --ui-drawer-padding - Space inside the header, body and footer. Defaults to `--ui-space-inset-lg`.
 * @cssprop --ui-drawer-bg - Background. Defaults to `--ui-color-surface-overlay`.
 * @cssstate open - The drawer is open.
 * @fires {CustomEvent<OverlayCloseDetail>} ui-close - The user is closing the drawer. `detail.source` is `escape`, `close-button`, `backdrop` (modal, with `light-dismiss`) or `light-dismiss` (the browser closed it). Cancelable, except for `light-dismiss`: `preventDefault()` keeps it open. Not fired when `open` is set from code.
 */
export class UiDrawer extends DialogBase {
  static override styles = [UiElement.baseStyles, baseStyles, styles];

  static override properties: PropertyDeclarations = {
    placement: { reflect: true, useDefault: true },
    nonModal: { type: Boolean, reflect: true, attribute: 'non-modal', useDefault: true },
  };

  /** The edge it slides in from: `start`, `end` (the default) or `bottom`. Mirrored in right-to-left text. */
  placement: DrawerPlacement = 'end';

  /**
   * A non-modal drawer: the page stays usable while it is open (no backdrop, no scroll lock,
   * Tab moves on to the page). Escape still closes it. A change while open applies the next time it opens.
   */
  nonModal = false;

  /** Whether the panel is modal; follows `nonModal` only while closed. */
  #modal = true;

  protected override get modal(): boolean {
    return this.#modal;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!this.overlay.isOpen) this.#modal = !this.nonModal;
    super.willUpdate(changed);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.#trackToastOffset();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#trackToastOffset();
  }

  /** Watches the footer (or, at the bottom, the whole panel) while open; see `#trackToastOffset`. */
  #resize?: ResizeObserver;

  /**
   * While a modal drawer is open the toast region sits in its `live` slot, still pinned to the
   * bottom inline-end corner of the viewport, where it would cover the drawer's footer. So the
   * drawer sets `--ui-toast-region-offset` on itself (the region inherits it through the slot)
   * to the height it covers at the bottom edge: its footer, or all of it when at the bottom.
   */
  #trackToastOffset() {
    const on = this.isConnected && this.modal && this.overlay.isOpen;
    if (on && !this.#resize) {
      const panel = this.panel!;
      const footer = panel.querySelector<HTMLElement>('[part="footer"]')!;
      this.#resize = new ResizeObserver(() =>
        this.style.setProperty(
          '--ui-toast-region-offset',
          `${(this.placement === 'bottom' ? panel : footer).offsetHeight}px`,
        ),
      );
      this.#resize.observe(panel);
      this.#resize.observe(footer);
    } else if (!on && this.#resize) {
      this.#resize.disconnect();
      this.#resize = undefined;
      this.style.removeProperty('--ui-toast-region-offset');
    }
  }

  override render() {
    const name = this.fallbackName;
    const labelledBy = this.hasLabel ? 'label' : nothing;
    return this.modal
      ? html`<dialog part="panel" aria-labelledby=${labelledBy} aria-label=${name} tabindex="-1">
          ${this.renderContent()}
        </dialog>`
      : html`<div
          part="panel"
          role="dialog"
          popover="manual"
          aria-labelledby=${labelledBy}
          aria-label=${name}
          tabindex="-1"
        >
          ${this.renderContent()}
        </div>`;
  }
}
