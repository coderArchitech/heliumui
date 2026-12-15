import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { OverlayController, type OverlayOptions, type Placement } from '@heliumui/core/overlay';

import { ariaTarget } from '../popover/aria-target.js';
import styles from './tooltip.styles.js';

export type { OverlayCloseDetail } from '@heliumui/core/overlay';

/** Where the tooltip shows relative to the trigger, in logical terms (TDD §11). */
export type TooltipPlacement = Placement;

/**
 * Keyboard support. The tooltip never takes focus: it shows as soon as the trigger gets
 * keyboard focus (Tab) and hides when focus leaves; Escape hides it.
 */
export const tooltipKeyboard = [
  { keys: ['Escape'], action: 'Hide the tooltip; focus stays on the trigger' },
] as const satisfies KeyboardMap;

/** Time the pointer has to move from the trigger onto the tooltip (WCAG 1.4.13 hoverable). */
const GRACE = 100;

/** The focused element, following open shadow roots down. */
function deepActiveElement(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

/**
 * A short text that describes a control, shown next to it on hover and on keyboard focus. It
 * adds a description to the trigger, never its name: an icon-only button still needs its own
 * `label`.
 *
 * Put the control in the `trigger` slot and the text in `content` (or the default slot).
 *
 * @tag ui-tooltip
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr shell
 * @reserve display: inline-block
 * @slot - The tooltip text, when it needs markup. Use the `content` attribute for plain text. No interactive content.
 * @slot trigger - The control the tooltip describes, usually a button.
 * @csspart panel - The tooltip (role `tooltip`), a popover in the top layer.
 * @cssprop --ui-tooltip-max-width - Maximum inline size. Defaults to `20rem`.
 * @cssprop --ui-tooltip-bg - Background. Defaults to `--ui-color-surface-inverse`.
 * @cssprop --ui-tooltip-color - Text colour. Defaults to `--ui-color-text-inverse`.
 * @cssprop --ui-tooltip-radius - Corner radius. Defaults to `--ui-radius-sm`.
 * @cssstate open - The tooltip is shown.
 * @fires {CustomEvent<void>} ui-open - The tooltip showed because the user hovered or focused the trigger. Not fired when `open` is set from code.
 * @fires {CustomEvent<OverlayCloseDetail>} ui-close - The tooltip hid after a user action. `detail.source` is `pointer` (the pointer left the trigger and the tooltip), `blur` (focus left the trigger) or `escape`. Cancelable: `preventDefault()` keeps it shown. Not fired when `open` is set from code.
 */
export class UiTooltip extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    content: { reflect: true, useDefault: true },
    placement: { reflect: true, useDefault: true },
    delay: { type: Number, reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
    open: { type: Boolean, reflect: true, useDefault: true },
  };

  /** The tooltip text. The default slot takes text with markup instead. */
  content = '';

  /**
   * Preferred side of the trigger: `block-start` (above, the default), `block-end`,
   * `inline-start` or `inline-end`. It flips when there is no room.
   */
  placement: TooltipPlacement = 'block-start';

  /** Milliseconds the pointer rests on the trigger before the tooltip shows. Keyboard focus shows it at once. */
  delay = 500;

  /** Never shows the tooltip, and removes its description from the trigger. */
  disabled = false;

  /**
   * Whether the tooltip is shown. Setting it from code shows or hides it without firing
   * `ui-open`/`ui-close`.
   */
  open = false;

  readonly #internals = this.attachInternals();
  /** Kept by reference in the controller; `placement` is updated in `willUpdate`. */
  readonly #options: OverlayOptions = {
    panel: () => this.renderRoot.querySelector<HTMLElement>('[part="panel"]'),
    anchor: () => this.renderRoot.querySelector('.anchor'),
    internals: this.#internals,
    returnFocus: false, // the trigger keeps focus; focus leaving it must not come back
  };
  readonly #overlay = new OverlayController(this, this.#options);
  #trigger: HTMLElement | undefined;
  /** Where the description goes (see `ariaTarget`). */
  #target: Element | undefined;
  /** The description this tooltip wrote, to update and remove only its own. */
  #written: string | undefined;
  #timer = 0;
  /** Follows text changes in the content, which do not fire `slotchange`. */
  #observer?: MutationObserver;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('pointerenter', this.#onEnter);
    this.addEventListener('pointerleave', this.#onLeave);
    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
    this.#observer ??= new MutationObserver(() => this.requestUpdate());
    this.#observer.observe(this, { childList: true, subtree: true, characterData: true });
    if (!this.content && !this.#text()) this.warn('needs text: set `content` or fill the slot.');
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('pointerenter', this.#onEnter);
    this.removeEventListener('pointerleave', this.#onLeave);
    this.removeEventListener('focusin', this.#onFocusIn);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.#observer?.disconnect();
    clearTimeout(this.#timer);
  }

  /** Shows the tooltip. Fires no event. */
  show(): void {
    this.#overlay.show();
  }

  /** Hides the tooltip. Fires no event. */
  hide(): void {
    this.#overlay.hide();
  }

  /** The description: `content`, else the text of the default slot's content. */
  #text(): string {
    if (this.content) return this.content;
    return [...this.childNodes]
      .filter((node) => !(node as Element).slot)
      .map((node) => node.textContent!.trim())
      .filter(Boolean)
      .join(' ');
  }

  #later(action: () => void, ms: number) {
    clearTimeout(this.#timer);
    this.#timer = window.setTimeout(action, ms);
  }

  #requestShow = () => {
    clearTimeout(this.#timer);
    if (!this.disabled) this.#overlay.requestShow();
  };

  /** The trigger has keyboard focus (`:focus-visible`); a click or a tap does not count. */
  #keyboardFocus(): boolean {
    return this.matches(':focus-within') && !!deepActiveElement()?.matches(':focus-visible');
  }

  // The panel is in the host's shadow root, so the host counts as hovered while the pointer is
  // on the trigger or on the tooltip (WCAG 1.4.13 hoverable): pointerenter and pointerleave on
  // the host fire only when the pointer comes from, or goes to, somewhere else.
  #onEnter = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    if (this.open) clearTimeout(this.#timer);
    else this.#later(this.#requestShow, this.delay);
  };

  #onLeave = () => {
    if (!this.open) return clearTimeout(this.#timer);
    // A short grace period to cross the gap between the trigger and the tooltip.
    this.#later(() => {
      if (!this.matches(':hover') && !this.#keyboardFocus()) this.#overlay.requestClose('pointer');
    }, GRACE);
  };

  #onFocusIn = () => {
    if (this.#keyboardFocus()) this.#requestShow();
  };

  #onFocusOut = (event: FocusEvent) => {
    if (this.contains(event.relatedTarget as Node | null) || this.matches(':hover')) return;
    clearTimeout(this.#timer);
    this.#overlay.requestClose('blur');
  };

  #onTriggerSlotChange = async (event: Event) => {
    const trigger = (event.target as HTMLSlotElement).assignedElements()[0] as
      HTMLElement | undefined;
    if (trigger === this.#trigger) return;
    this.#describe('');
    this.#target = undefined;
    this.#trigger = trigger;
    const target = trigger && (await ariaTarget(trigger));
    if (trigger !== this.#trigger) return; // replaced while waiting
    this.#target = target;
    this.requestUpdate();
  };

  /**
   * Mirrors the text into the trigger's `aria-description` (TDD §12: a description, never the
   * name; Reference Target will replace this), unless the author set their own.
   */
  #describe(text: string) {
    const target = this.#target;
    if (!target) return;
    const current = target.getAttribute('aria-description');
    if (current !== null && current !== this.#written) return; // the author's own
    if (text) target.setAttribute('aria-description', text);
    else target.removeAttribute('aria-description');
    this.#written = text || undefined;
  }

  protected override willUpdate(changed: PropertyValues): void {
    this.#options.placement = this.placement;
    if (changed.has('disabled') && this.disabled) this.open = false;
  }

  protected override updated(): void {
    this.#describe(this.disabled ? '' : this.#text());
  }

  override render() {
    /* eslint-disable lit-a11y/accessible-name -- a tooltip is named from its contents (ARIA "name from: contents"); the rule cannot see slotted text */
    return html`
      <span class="anchor"
        ><slot name="trigger" @slotchange=${this.#onTriggerSlotChange}></slot
      ></span>
      <div part="panel" popover="manual" role="tooltip">
        <slot ?hidden=${!!this.content}></slot>${this.content}
      </div>
    `;
    /* eslint-enable lit-a11y/accessible-name */
  }
}
