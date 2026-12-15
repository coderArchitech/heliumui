import { html, isServer, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';
import { close } from '@heliumui/core/icons';
import { LocalizeController, en } from '@heliumui/core/localize';

import styles from './alert.styles.js';

/** The kind of message, which sets the colours, the icon and how urgently it is announced. */
export type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

/**
 * Keyboard support. The alert never takes focus itself; its only control is the native dismiss
 * button (actions are the app's own buttons and links).
 */
export const alertKeyboard = [
  { keys: ['Enter', ' '], action: 'On the dismiss button, dismiss the alert' },
] as const satisfies KeyboardMap;

const circle = 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0';

/**
 * Status icon paths (24 × 24 outline), drawn here rather than in `@heliumui/core/icons` and as
 * one `d` attribute each, so the alert adds nothing to the base runtime.
 */
const icons: Record<AlertVariant, string> = {
  info: `${circle}M12 16v-4m0-4h.01`,
  success: `${circle}m6 0 3 3 5-6`,
  warning:
    'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4m0 4h.01',
  danger: `${circle}M15 9l-6 6m0-6 6 6`,
};

/**
 * A message about the page or a task: information, a success, a warning or an error, with an
 * optional title, actions and dismiss button. Errors and warnings are announced at once
 * (`role="alert"`); information and success politely (`role="status"`).
 *
 * A dismissed alert hides itself (the `hidden` attribute); the app can cancel that, or remove
 * the alert, from `ui-close`.
 *
 * @tag ui-alert
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: flex
 * @slot - The message.
 * @slot label - The title, when it needs markup. Use the `label` attribute for plain text.
 * @slot icon - Replaces the status icon.
 * @slot actions - Buttons or links that act on the message, shown below it.
 * @csspart icon - Wrapper around the status icon.
 * @csspart label - Wrapper around the title. Hidden when there is none.
 * @csspart message - Wrapper around the message.
 * @csspart actions - Wrapper around the actions. Hidden when empty.
 * @csspart control - The dismiss `<button>`. Rendered only with `dismissible`.
 * @cssprop --ui-alert-bg - Background. Defaults to `--ui-color-feedback-<variant>-bg`.
 * @cssprop --ui-alert-color - Text and icon colour. Defaults to `--ui-color-feedback-<variant>-fg`.
 * @cssprop --ui-alert-border-color - Border colour. Defaults to `--ui-color-feedback-<variant>-border`.
 * @cssprop --ui-alert-radius - Corner radius. Defaults to `--ui-radius-surface`.
 * @cssprop --ui-alert-padding - Space inside the alert. Defaults to `--ui-space-inset-md`.
 * @fires {CustomEvent<void>} ui-close - The user pressed the dismiss button. Cancelable: `preventDefault()` keeps the alert shown; otherwise it sets `hidden`. Not fired from code.
 */
export class UiAlert extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    variant: { reflect: true, useDefault: true },
    label: { reflect: true },
    dismissible: { type: Boolean, reflect: true, useDefault: true },
  };

  /**
   * The kind of message: `info` (the default), `success`, `warning` or `danger`. `warning`
   * and `danger` are announced at once (`role="alert"`), the others politely (`role="status"`).
   */
  variant: AlertVariant = 'info';

  /** The title, shown above the message in bold. */
  label?: string;

  /** Shows a dismiss button. */
  dismissible = false;

  readonly #slots = new HasSlotController(this, ['label', 'actions']);
  #localize?: LocalizeController;

  protected override willUpdate(): void {
    if (!isServer && this.dismissible) this.#localize ??= new LocalizeController(this);
  }

  #dismiss() {
    if (!this.emit('ui-close', undefined, { cancelable: true }).defaultPrevented)
      this.hidden = true;
  }

  override render() {
    const urgent = this.variant === 'warning' || this.variant === 'danger';
    return html`<span part="icon"
        ><slot name="icon"
          ><svg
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
            <path d=${icons[this.variant] ?? icons.info} /></svg></slot
      ></span>
      <div class="content">
        <div role=${urgent ? 'alert' : 'status'}>
          <div part="label" ?hidden=${!this.label && !this.#slots.has('label')}>
            <slot name="label">${this.label}</slot>
          </div>
          <div part="message"><slot></slot></div>
        </div>
        <div part="actions" ?hidden=${!this.#slots.has('actions')}>
          <slot name="actions"></slot>
        </div>
      </div>
      ${
        this.dismissible
          ? html`<button
              part="control"
              type="button"
              aria-label=${this.#localize?.term('close') ?? en.close}
              @click=${this.#dismiss}
            >
              ${close()}
            </button>`
          : nothing
      }`;
  }
}
