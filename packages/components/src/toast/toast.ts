import { html, isServer, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { announce } from '@heliumui/core/announce';
import { HasSlotController } from '@heliumui/core/has-slot';
import { close } from '@heliumui/core/icons';
import { LocalizeController, en } from '@heliumui/core/localize';

import styles from './toast.styles.js';

/** The kind of message, which sets the colour and how urgently it is announced. */
export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

/** What closed a toast: its close button, its time running out, or its action. */
export type ToastCloseSource = 'close-button' | 'timeout' | 'action';

/** `detail` of a toast's `ui-close` event. */
export interface ToastCloseDetail {
  /** What closed it. */
  source: ToastCloseSource;
}

/**
 * Keyboard support. Toasts never take focus; the region's shortcut (`toastRegionKeyboard`)
 * moves focus to them.
 */
export const toastKeyboard = [
  { keys: ['Enter', ' '], action: 'On the close button: dismiss the toast' },
] as const satisfies KeyboardMap;

/**
 * A short, temporary notification ("Message sent"), shown in the toast region in a corner of
 * the viewport, above everything else, and read by screen readers without moving focus. It
 * closes itself after `duration` unless it has actions, the pointer is over the region or
 * focus is in it. Create toasts with `toast()` from `@heliumui/ui/toast`.
 *
 * @tag ui-toast
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr shell
 * @reserve display: none
 * @slot - The message.
 * @slot label - A title, when it needs markup. Use the `label` attribute for plain text.
 * @slot actions - Buttons that act on the message ("Undo"). A toast with actions does not close by itself.
 * @csspart label - The title. Hidden when there is none.
 * @csspart message - Wrapper around the message.
 * @csspart actions - Wrapper around the actions. Hidden when empty.
 * @csspart control - The close `<button>`.
 * @cssprop --ui-toast-width - Inline size of a toast. Defaults to `22rem`, never wider than the viewport.
 * @cssprop --ui-toast-bg - Background. Defaults to `--ui-color-surface-overlay`.
 * @cssprop --ui-toast-accent - Colour of the inline-start stripe. Defaults to `--ui-color-feedback-<variant>-border`.
 * @cssstate paused - Its timer is paused (pointer over or focus in the region).
 * @fires {CustomEvent<ToastCloseDetail>} ui-close - The toast is closing: `detail.source` is `close-button`, `timeout` or `action` (an action from `toast()` was used). Cancelable: `preventDefault()` keeps it; otherwise it is removed. Not fired by `dismiss()`. Stops at `ui-toast-region`, so listen on the toast.
 */
export class UiToast extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    variant: { reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
    duration: { type: Number, reflect: true, useDefault: true },
  };

  /** `info` (the default), `success`, `warning` or `danger`; `warning` and `danger` are announced assertively. */
  variant: ToastVariant = 'info';

  /** A title above the message. */
  label = '';

  /**
   * Milliseconds the toast stays before it closes itself, counted only while it is shown and
   * not paused. `0` keeps it until the user closes it. Toasts with actions never close by
   * themselves (WCAG 2.2.1).
   */
  duration = 5000;

  /** Resolves once the toast is closed (by the user, its timer or `dismiss()`). */
  readonly closed: Promise<void>;

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['label', 'actions']);
  #localize = isServer ? undefined : new LocalizeController(this);
  #resolve!: () => void;
  #announced = false;
  #paused = false;
  #timer?: ReturnType<typeof setTimeout>;
  /** Milliseconds left, kept across pauses and moves (a moved toast is disconnected briefly). */
  #remaining?: number;
  #started = 0;

  constructor() {
    super();
    this.closed = new Promise((resolve) => (this.#resolve = resolve));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.#announced) {
      this.#announced = true;
      void this.updateComplete.then(() => {
        // The title and message; not the action buttons, which users reach with the shortcut.
        const message = [...this.childNodes].filter((n) => !(n as Element).slot);
        const text = [this.label, ...message.map((n) => n.textContent)]
          .map((t) => t?.trim())
          .filter(Boolean);
        const urgent = this.variant === 'warning' || this.variant === 'danger';
        void announce(text.join('. '), { politeness: urgent ? 'assertive' : 'polite' });
      });
    }
    this.#run();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#stop();
  }

  /** Stops the timer, keeping the time left. The region calls it while hovered or focused. */
  pause(): void {
    this.#paused = true;
    this.#internals.states.add('paused');
    this.#stop();
  }

  /** Restarts the timer with the time left. */
  resume(): void {
    this.#paused = false;
    this.#internals.states.delete('paused');
    this.#run();
  }

  /** Removes the toast without an event. */
  dismiss(): void {
    this.#stop();
    this.remove();
    this.#resolve();
  }

  /**
   * Closes the toast after a user action or its timer: fires a cancelable `ui-close` and,
   * unless it is cancelled, removes the toast. Used by `toast()` for its action.
   */
  requestClose(source: ToastCloseSource): void {
    if (
      !this.emit<ToastCloseDetail>('ui-close', { source }, { cancelable: true }).defaultPrevented
    ) {
      this.dismiss();
    }
  }

  #run() {
    if (this.#paused || this.#timer || !this.isConnected || !this.duration) return;
    if (this.#slots.has('actions')) return;
    this.#remaining ??= this.duration;
    this.#started = Date.now();
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      this.requestClose('timeout');
    }, this.#remaining);
  }

  #stop() {
    if (!this.#timer) return;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#remaining! -= Date.now() - this.#started;
  }

  override render() {
    return html`<div class="content">
        <div part="label" ?hidden=${!this.label && !this.#slots.has('label')}>
          <slot name="label">${this.label}</slot>
        </div>
        <div part="message"><slot></slot></div>
        <div part="actions" ?hidden=${!this.#slots.has('actions')}>
          <slot name="actions"></slot>
        </div>
      </div>
      <button
        part="control"
        type="button"
        aria-label=${this.#localize?.term('close') ?? en.close}
        @click=${() => this.requestClose('close-button')}
      >
        ${close()}
      </button>`;
  }
}
