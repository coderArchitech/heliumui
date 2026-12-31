import { html, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { onModalChange, placeInModal } from '@heliumui/core/modal';

import { UiToast } from './toast.js';
import styles from './toast-region.styles.js';

/**
 * The region's keyboard shortcut. Toasts never take focus, so keyboard users need a way to
 * reach their buttons; Alt+T works from anywhere while there are toasts.
 */
export const toastRegionKeyboard = [
  {
    keys: ['Alt+t'],
    action:
      'Anywhere on the page: move focus to the notifications (Tab then reaches their buttons)',
  },
] as const satisfies KeyboardMap;

/**
 * The stack of `ui-toast` notifications in the bottom inline-end corner of the viewport: a
 * `popover="manual"` panel in the top layer, shown while it has toasts. It shows at most `max`
 * toasts and queues the rest, pauses their timers while the pointer is over it or focus is in
 * it, and moves into the topmost open modal dialog (its `live` slot) so its toasts stay above
 * the dialog and usable (spike S4). `toast()` creates one region in `document.body` and adds
 * toasts to it; you rarely use this element yourself. Its toasts' `ui-close` events do not
 * bubble past it; listen on the toast (`toast().element`).
 *
 * @tag ui-toast-region
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr shell
 * @reserve display: contents
 * @slot - The `ui-toast` elements, newest last.
 * @csspart panel - The region (role `region`), a popover in the top layer.
 * @cssprop --ui-toast-region-offset - Extra space between the toasts and the bottom edge of the viewport. Default `0px`. A modal `ui-drawer` sets it to the height it covers at the bottom (its footer, or all of it at the bottom) while it is open, so toasts do not cover its actions.
 */
export class UiToastRegion extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    max: { type: Number, reflect: true, useDefault: true },
  };

  /** Accessible name of the region, which screen-reader users can jump to. */
  label = 'Notifications';

  /** How many toasts are shown at once; later ones wait until earlier ones close. */
  max = 3;

  /** Toasts waiting for room, oldest first. Kept across moves into and out of modals. */
  readonly #queue: UiToast[] = [];
  #unsubscribe?: () => void;

  get #panel(): HTMLElement | null {
    return this.renderRoot.querySelector('[part="panel"]');
  }

  /** The toasts shown now, oldest first. */
  get toasts(): UiToast[] {
    return [...this.children].filter((el): el is UiToast => el instanceof UiToast);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#unsubscribe = onModalChange(() => placeInModal(this));
    this.addEventListener('pointerenter', this.#pause);
    this.addEventListener('pointerleave', this.#resume);
    this.addEventListener('focusin', this.#pause);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('ui-close', this.#contain);
    // A region moved into or out of a modal is shown again, so it is on top of the top layer.
    void this.updateComplete.then(() => this.#sync());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#unsubscribe?.();
    document.removeEventListener('keydown', this.#onShortcut);
    this.removeEventListener('pointerenter', this.#pause);
    this.removeEventListener('pointerleave', this.#resume);
    this.removeEventListener('focusin', this.#pause);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.removeEventListener('ui-close', this.#contain);
  }

  /** Adds a toast: shown at once if there is room, else queued. */
  add(toast: UiToast): void {
    if (this.toasts.length < this.max) {
      this.append(toast);
      return;
    }
    this.#queue.push(toast);
    // A queued toast dismissed from code never shows.
    void toast.closed.then(() => {
      const index = this.#queue.indexOf(toast);
      if (index >= 0) this.#queue.splice(index, 1);
    });
  }

  /** Shows the panel while it has toasts, and fills free places from the queue. */
  #sync = () => {
    while (this.#queue.length && this.toasts.length < this.max) this.append(this.#queue.shift()!);
    if (this.matches(':hover, :focus-within')) this.#pause();
    const panel = this.#panel;
    if (!panel || !this.isConnected) return;
    const shown = panel.matches(':popover-open');
    if (this.toasts.length && !shown) panel.showPopover();
    else if (!this.toasts.length && shown) panel.hidePopover();
    // The shortcut listens only while there are toasts to reach.
    if (this.toasts.length) document.addEventListener('keydown', this.#onShortcut);
    else document.removeEventListener('keydown', this.#onShortcut);
  };

  #pause = () => {
    for (const toast of this.toasts) toast.pause();
  };

  #resume = () => {
    if (this.matches(':focus-within')) return;
    for (const toast of this.toasts) toast.resume();
  };

  /**
   * Toasts' `ui-close` stops at the region: inside an open dialog it would otherwise bubble
   * to the dialog's own `ui-close` listeners, which would read it as the dialog closing.
   */
  #contain = (event: Event) => {
    if (event.target !== this) event.stopPropagation();
  };

  #onFocusOut = (event: FocusEvent) => {
    if (!this.contains(event.relatedTarget as Node | null) && !this.matches(':hover')) {
      for (const toast of this.toasts) toast.resume();
    }
  };

  #onShortcut = (event: KeyboardEvent) => {
    if (event.altKey && event.code === 'KeyT') {
      event.preventDefault();
      this.#panel?.focus();
    }
  };

  override render() {
    return html`<div
      part="panel"
      popover="manual"
      role="region"
      aria-label=${this.label}
      tabindex="-1"
    >
      <slot @slotchange=${this.#sync}></slot>
    </div>`;
  }
}
