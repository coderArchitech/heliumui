import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { close } from '@heliumui/core/icons';
import { LocalizeController, en } from '@heliumui/core/localize';
import { modalClosed, modalOpened } from '@heliumui/core/modal';
import { OverlayController } from '@heliumui/core/overlay';

import styles from './dialog.styles.js';

export type { OverlayCloseDetail } from '@heliumui/core/overlay';

/** Maximum width of the dialog. */
export type DialogSize = 'sm' | 'md' | 'lg';

/**
 * Keyboard support ([APG dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)).
 * Tab and Shift+Tab stay inside the dialog (the browser's modal `<dialog>` makes the rest of
 * the page inert).
 */
export const dialogKeyboard = [
  { keys: ['Escape'], action: 'Close the dialog (cancelable) and return focus to where it was' },
  { keys: ['Tab'], action: 'Move focus to the next control in the dialog' },
] as const satisfies KeyboardMap;

/** Elements that can take focus, for the first-focus rule. */
const FOCUSABLE =
  'button, [href], input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"]';

/** Whether `el` takes focus from a click or Tab (custom elements that delegate focus count). */
const focusable = (el: HTMLElement) =>
  ((el.matches(FOCUSABLE) && el.tabIndex >= 0) || !!el.shadowRoot?.delegatesFocus) &&
  !el.matches(':disabled') &&
  el.checkVisibility();

/**
 * A modal dialog: a title, content and actions in a native `<dialog>` in the top layer, which
 * makes the rest of the page inert and locks page scrolling while it is open. Escape, the close
 * button and (with `light-dismiss`) a click on the backdrop close it with a cancelable
 * `ui-close`.
 *
 * Open it by setting `open` or calling `show()`. Focus moves to the element with `autofocus`,
 * else the first focusable element in the content, else the dialog, and returns where it was
 * when the dialog closes. `confirm()` and `alert()` from `@heliumui/ui/dialog` open ready-made
 * dialogs and return a promise.
 *
 * @tag ui-dialog
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @reserve display: none
 * @slot - The content.
 * @slot label - The title, when it needs markup. Use the `label` attribute for plain text.
 * @slot footer - Actions, such as Cancel and Save buttons, at the bottom.
 * @slot live - Reserved: the toast region and the `announce()` live regions move here while the dialog is open, because the page outside a modal dialog is inert. Do not put content here.
 * @csspart panel - The native `<dialog>`.
 * @csspart header - Wrapper around the title and the close button.
 * @csspart label - The title (a heading that names the dialog).
 * @csspart control - The close `<button>`. Not rendered with `alert`.
 * @csspart body - Wrapper around the content; it scrolls when the content is tall.
 * @csspart footer - Wrapper around the footer. Not rendered when the footer slot is empty.
 * @cssprop --ui-dialog-width - Inline size of the dialog. Defaults to `32rem` (`sm` `24rem`, `lg` `48rem`), never wider than the viewport.
 * @cssprop --ui-dialog-padding - Space inside the header, body and footer. Defaults to `--ui-space-inset-lg`.
 * @cssprop --ui-dialog-bg - Background. Defaults to `--ui-color-surface-overlay`.
 * @cssprop --ui-dialog-radius - Corner radius. Defaults to `--ui-radius-surface`.
 * @cssstate open - The dialog is open.
 * @fires {CustomEvent<OverlayCloseDetail>} ui-close - The user is closing the dialog. `detail.source` is `escape`, `close-button`, `backdrop` (with `light-dismiss`) or `light-dismiss` (the browser closed it). Cancelable, except for `light-dismiss`: `preventDefault()` keeps it open. Not fired when `open` is set from code.
 */
export class UiDialog extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    open: { type: Boolean, reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
    size: { reflect: true, useDefault: true },
    lightDismiss: { type: Boolean, reflect: true, attribute: 'light-dismiss', useDefault: true },
    alert: { type: Boolean, reflect: true, useDefault: true },
  };

  /**
   * Whether the dialog is open. Setting it opens (`showModal()`) or closes the dialog without
   * firing events; focus still moves in and back.
   */
  open = false;

  /** The title, shown at the top. It names the dialog; every dialog needs one (or the `label` slot). */
  label = '';

  /** Maximum width: `sm`, `md` (the default) or `lg`. */
  size: DialogSize = 'md';

  /** A click on the backdrop closes the dialog (a cancelable `ui-close` with `source: 'backdrop'`). */
  lightDismiss = false;

  /**
   * An alert dialog (`role="alertdialog"`): an urgent message that needs a response, such as a
   * confirmation. It has no close button; Escape still closes it.
   */
  alert = false;

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['label', 'footer']);
  readonly #overlay = new OverlayController(this, {
    panel: () => this.#dialog,
    lightDismiss: () => this.lightDismiss,
    internals: this.#internals,
  });
  #localize?: LocalizeController;
  /** Whether this dialog is on the modal stack. */
  #modal = false;

  get #dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector('dialog');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a title: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#syncModal();
  }

  /** Opens the dialog. Fires no event. */
  show(): void {
    this.#overlay.show();
  }

  /** Closes the dialog. Fires no event. */
  hide(): void {
    this.#overlay.hide();
  }

  /** Puts this dialog on the modal stack (scroll lock, toast region) while it is open. */
  #syncModal() {
    const open = this.#overlay.isOpen;
    if (open === this.#modal) return;
    this.#modal = open;
    if (open) {
      modalOpened(this);
      this.#focusFirst();
    } else modalClosed(this);
  }

  /** Focus goes to `[autofocus]`, else the first focusable element in the content, else the dialog. */
  #focusFirst() {
    /** The slot of the host's child that contains `el`. */
    const slotOf = (el: Element) => {
      while (el.parentElement !== this) el = el.parentElement!;
      return el.slot;
    };
    const candidates = [...this.querySelectorAll<HTMLElement>('*')].filter(
      (el) => slotOf(el) !== 'live',
    );
    const target =
      candidates.find((el) => el.hasAttribute('autofocus')) ??
      candidates.find((el) => !slotOf(el) && focusable(el)) ??
      this.#dialog!;
    target.focus();
  }

  protected override willUpdate(): void {
    if (!isServer && !this.alert) this.#localize ??= new LocalizeController(this);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.#syncModal();
  }

  override render() {
    const hasLabel = !!this.label || this.#slots.has('label');
    return html`<dialog
      part="panel"
      role=${this.alert ? 'alertdialog' : nothing}
      aria-labelledby=${hasLabel ? 'label' : nothing}
      aria-label=${hasLabel ? nothing : (this.getAttribute('aria-label') ?? nothing)}
      tabindex="-1"
    >
      <div part="header">
        <h2 part="label" id="label" ?hidden=${!hasLabel}>
          <slot name="label">${this.label}</slot>
        </h2>
        ${
          this.alert
            ? nothing
            : html`<button
                part="control"
                type="button"
                aria-label=${this.#localize?.term('close') ?? en.close}
                @click=${() => this.#overlay.requestClose('close-button')}
              >
                ${close()}
              </button>`
        }
      </div>
      <div part="body"><slot></slot></div>
      <div part="footer" ?hidden=${!this.#slots.has('footer')}><slot name="footer"></slot></div>
      <slot name="live"></slot>
    </dialog>`;
  }
}
