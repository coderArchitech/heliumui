import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { close } from '@heliumui/core/icons';
import { LocalizeController, en } from '@heliumui/core/localize';
import { modalClosed, modalOpened } from '@heliumui/core/modal';
import { OverlayController } from '@heliumui/core/overlay';

/** Elements that can take focus, for the first-focus rule. */
const FOCUSABLE =
  'button, [href], input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"]';

/** Whether `el` takes focus from a click or Tab (custom elements that delegate focus count). */
const focusable = (el: HTMLElement) =>
  ((el.matches(FOCUSABLE) && el.tabIndex >= 0) || !!el.shadowRoot?.delegatesFocus) &&
  !el.matches(':disabled') &&
  el.checkVisibility();

/**
 * Behaviour shared by `ui-dialog` and `ui-drawer` (TDD §11): the `open` state through
 * `OverlayController`, a cancelable `ui-close` from Escape, the close button and (with
 * `light-dismiss`) the backdrop, focus in on open and back on close, the modal stack (scroll
 * lock, the `live` slot) for modal panels, and the title, close button, body and footer.
 * Subclasses render the panel (`part="panel"`: a `<dialog>`, or a `popover="manual"` element
 * when `modal` is `false`) with `renderContent()`. Not an element of its own.
 */
export abstract class DialogBase extends UiElement {
  static override properties: PropertyDeclarations = {
    open: { type: Boolean, reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
    lightDismiss: { type: Boolean, reflect: true, attribute: 'light-dismiss', useDefault: true },
  };

  /**
   * Whether the panel is open. Setting it opens or closes the panel without firing events;
   * focus still moves in and back.
   */
  open = false;

  /** The title, shown at the top. It names the panel; set it or fill the `label` slot. */
  label = '';

  /** A click on the backdrop closes the panel (a cancelable `ui-close` with `source: 'backdrop'`). Modal panels only. */
  lightDismiss = false;

  protected readonly internals = this.attachInternals();
  protected readonly slots = new HasSlotController(this, ['label', 'footer']);
  protected readonly overlay = new OverlayController(this, {
    panel: () => this.panel,
    lightDismiss: () => this.lightDismiss,
    internals: this.internals,
  });
  #localize?: LocalizeController;
  /** The open state the last update saw. */
  #shown = false;
  /** Whether this element is on the modal stack. */
  #modal = false;

  /** Whether the panel is modal (a `<dialog>` opened with `showModal()`). */
  protected get modal(): boolean {
    return true;
  }

  /** Whether the panel has a close button. */
  protected get closable(): boolean {
    return true;
  }

  /** The panel in the shadow root. */
  protected get panel(): HTMLElement | null {
    return this.renderRoot.querySelector('[part="panel"]');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a title: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#syncOpen();
  }

  /** Opens the panel. Fires no event. */
  show(): void {
    this.overlay.show();
  }

  /** Closes the panel. Fires no event. */
  hide(): void {
    this.overlay.hide();
  }

  /** On open: the modal stack (scroll lock, toast region) and focus; on close: off the stack. */
  #syncOpen() {
    const open = this.overlay.isOpen;
    if (open === this.#shown) return;
    this.#shown = open;
    if (open) {
      this.#modal = this.modal;
      if (this.#modal) modalOpened(this);
      this.#focusFirst();
    } else if (this.#modal) {
      this.#modal = false;
      modalClosed(this);
    }
  }

  /** Focus goes to `[autofocus]`, else the first focusable element in the content, else the panel. */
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
      this.panel!;
    target.focus();
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!isServer && this.closable) this.#localize ??= new LocalizeController(this);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.#syncOpen();
  }

  /** Whether there is a title. */
  protected get hasLabel(): boolean {
    return !!this.label || this.slots.has('label');
  }

  /** `aria-label` for the panel when there is no title: the host's own `aria-label`. */
  protected get fallbackName() {
    return this.hasLabel ? nothing : (this.getAttribute('aria-label') ?? nothing);
  }

  /** The header (title, close button), body, footer and, for modal panels, the `live` slot. */
  protected renderContent() {
    return html`<div part="header">
        <h2 part="label" id="label" ?hidden=${!this.hasLabel}>
          <slot name="label">${this.label}</slot>
        </h2>
        ${
          this.closable
            ? html`<button
                part="control"
                type="button"
                aria-label=${this.#localize?.term('close') ?? en.close}
                @click=${() => this.overlay.requestClose('close-button')}
              >
                ${close()}
              </button>`
            : nothing
        }
      </div>
      <div part="body"><slot></slot></div>
      <div part="footer" ?hidden=${!this.slots.has('footer')}><slot name="footer"></slot></div>
      ${this.modal ? html`<slot name="live"></slot>` : nothing}`;
  }
}
