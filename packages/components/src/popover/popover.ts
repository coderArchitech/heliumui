import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { OverlayController, type OverlayOptions, type Placement } from '@heliumui/core/overlay';

import styles from './popover.styles.js';

export type { OverlayCloseDetail } from '@heliumui/core/overlay';

/** Where the panel opens relative to the trigger, in logical terms (TDD §11). */
export type PopoverPlacement = Placement;

/**
 * The element that carries the trigger's ARIA state: the trigger itself, or the native control
 * a `ui-*` trigger renders in its own shadow root (`part="control"`, for example the
 * `<button>` of `ui-button`), which is the element that takes focus and that screen readers
 * read. Waits for a custom element trigger to be defined and rendered.
 */
async function ariaTarget(trigger: HTMLElement): Promise<Element> {
  if (trigger.localName.includes('-')) {
    await customElements.whenDefined(trigger.localName);
    await (trigger as { updateComplete?: Promise<unknown> }).updateComplete;
  }
  return trigger.shadowRoot?.querySelector('[part~="control"]') ?? trigger;
}

/**
 * Keyboard support. Opening and closing from the trigger come from the trigger itself (a
 * native or `ui-button`); Escape is handled by the popover. Tab moves through the panel's
 * content and on to the page; the popover does not trap focus (it is not modal).
 */
export const popoverKeyboard = [
  {
    keys: ['Enter', ' '],
    action: 'On the trigger: open the panel and move focus into it, or close it',
  },
  {
    keys: ['Escape'],
    action: 'Close the panel and return focus to the trigger',
  },
] as const satisfies KeyboardMap;

/**
 * A non-modal panel of rich content (filters, details, a short form) that opens from a
 * trigger in the top layer, placed next to it with CSS anchor positioning. A click outside or
 * Escape closes it.
 *
 * Put the trigger, usually a button, in the `trigger` slot; the popover opens and closes when
 * it is clicked and keeps its `aria-expanded` up to date.
 *
 * @tag ui-popover
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @reserve display: inline-block
 * @slot - The panel content.
 * @slot trigger - The element that opens and closes the panel, usually a button.
 * @slot label - A visible heading at the top of the panel, which also names it. Use the `label` attribute for a name that is not shown.
 * @csspart panel - The panel (role `dialog`), a popover in the top layer.
 * @csspart label - The heading. Not rendered when the `label` slot is empty.
 * @cssprop --ui-popover-max-width - Maximum inline size of the panel. Defaults to `24rem`.
 * @cssprop --ui-popover-padding - Padding inside the panel. Defaults to `--ui-space-inset-md`.
 * @cssprop --ui-popover-bg - Panel background. Defaults to `--ui-color-surface-overlay`.
 * @cssprop --ui-popover-radius - Panel corner radius. Defaults to `--ui-radius-surface`.
 * @cssstate open - The panel is open.
 * @fires {CustomEvent<void>} ui-open - The user opened the panel from the trigger. Not fired when `open` is set from code.
 * @fires {CustomEvent<OverlayCloseDetail>} ui-close - The panel closed after a user action. `detail.source` is `trigger` (the trigger was activated again), `escape` (Escape with focus in the popover) or `light-dismiss` (a click outside, or Escape elsewhere). Cancelable, except for `light-dismiss`: `preventDefault()` keeps it open. Not fired when `open` is set from code.
 */
export class UiPopover extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    open: { type: Boolean, reflect: true, useDefault: true },
    placement: { reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
  };

  /**
   * Whether the panel is open. Setting it from code opens or closes the panel without moving
   * focus or firing `ui-open`/`ui-close`.
   */
  open = false;

  /**
   * Preferred side of the trigger: `block-end` (below), `block-start` (above), `inline-end`
   * (after) or `inline-start` (before). The panel flips to the other side when there is no
   * room.
   */
  placement: PopoverPlacement = 'block-end';

  /** Accessible name of the panel, not shown. The `label` slot shows a heading instead. */
  label = '';

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['label']);
  /** Kept by reference in the controller; `placement` is updated in `willUpdate`. */
  readonly #options: OverlayOptions = {
    panel: () => this.#panel,
    anchor: () => this.renderRoot.querySelector('.anchor'),
    internals: this.#internals,
  };
  readonly #overlay = new OverlayController(this, this.#options);
  /** The panel was open when the pointer went down on the trigger (light dismiss closes it first). */
  #wasOpen = false;
  /** The slotted trigger element. */
  #trigger: HTMLElement | undefined;
  /** Where the trigger's ARIA state goes (see `ariaTarget`). */
  #target: Element | undefined;

  get #panel(): HTMLElement | null {
    return this.renderRoot.querySelector('[part="panel"]');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.addEventListener('click', this.#onClick);
    if (!this.label && !this.#slots.has('label')) {
      this.warn('needs a name: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeydown);
    this.removeEventListener('pointerdown', this.#onPointerDown);
    this.removeEventListener('click', this.#onClick);
  }

  /** Opens the panel. Fires no event and does not move focus. */
  show(): void {
    this.#overlay.show();
  }

  /** Closes the panel. Fires no event. */
  hide(): void {
    this.#overlay.hide();
  }

  /** Opens or closes the panel. Fires no event. */
  toggle(): void {
    this.#overlay.toggle();
  }

  #fromTrigger(event: Event): boolean {
    return !!this.#trigger && event.composedPath().includes(this.#trigger);
  }

  #onPointerDown = (event: PointerEvent) => {
    if (this.#fromTrigger(event)) this.#wasOpen = this.open;
  };

  #onClick = (event: MouseEvent) => {
    if (!this.#fromTrigger(event)) return;
    // A pointer press on the trigger while open has already light-dismissed the panel.
    if (event.detail > 0 && this.#wasOpen) {
      this.#wasOpen = false;
      return;
    }
    if (this.open) {
      this.#overlay.requestClose('trigger');
      return;
    }
    // Safari does not focus a clicked button; focus it so that focus returns there on close.
    this.#trigger!.focus();
    if (this.#overlay.requestShow()) {
      // Focus goes to an `autofocus` element in the content, else to the panel itself.
      const target = [...this.querySelectorAll<HTMLElement>('[autofocus]')].find(
        (el) => !this.#trigger!.contains(el),
      );
      (target ?? this.#panel)?.focus();
    }
  };

  #onKeydown = (event: KeyboardEvent) => {
    // Escape from inside the popover (trigger or panel) is a cancelable close; cancelling the
    // keydown also stops the browser's own light dismiss. Escape elsewhere is light dismiss.
    if (event.key !== 'Escape' || !this.open || event.defaultPrevented) return;
    event.preventDefault();
    this.#overlay.requestClose('escape');
  };

  #onTriggerSlotChange = async (event: Event) => {
    const trigger = (event.target as HTMLSlotElement).assignedElements()[0] as
      HTMLElement | undefined;
    if (trigger === this.#trigger) return;
    this.#target?.removeAttribute('aria-expanded');
    this.#target = undefined;
    this.#trigger = trigger;
    const target = trigger && (await ariaTarget(trigger));
    if (trigger !== this.#trigger) return; // replaced while waiting
    this.#target = target;
    this.#syncTrigger();
  };

  /** `aria-expanded` and `aria-haspopup` on the trigger (light DOM, so no ID reference). */
  #syncTrigger() {
    const target = this.#target;
    if (!target) return;
    target.setAttribute('aria-expanded', String(this.open));
    if (!target.hasAttribute('aria-haspopup') && !this.#trigger!.hasAttribute('aria-haspopup')) {
      target.setAttribute('aria-haspopup', 'dialog');
    }
  }

  protected override willUpdate(): void {
    this.#options.placement = this.placement;
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('open')) this.#syncTrigger();
  }

  override render() {
    const hasLabel = this.#slots.has('label');
    return html`
      <span class="anchor"
        ><slot name="trigger" @slotchange=${this.#onTriggerSlotChange}></slot
      ></span>
      <div
        part="panel"
        popover="auto"
        role="dialog"
        tabindex="-1"
        aria-label=${!hasLabel && this.label ? this.label : nothing}
        aria-labelledby=${hasLabel ? 'label' : nothing}
      >
        <div part="label" id="label" ?hidden=${!hasLabel}><slot name="label"></slot></div>
        <slot></slot>
      </div>
    `;
  }
}
