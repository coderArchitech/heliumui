import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { focusFirstInvalid } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { glyphStyles, spinner } from '@heliumui/core/icons';

import styles from './button.styles.js';

/** Visual weight of a button. */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'ghost';

/** Control size, shared by every sized component. */
export type ButtonSize = 'sm' | 'md' | 'lg';

/** What the button does inside a form. */
export type ButtonType = 'button' | 'submit' | 'reset';

/** Browsing context for a link button. */
export type ButtonTarget = '_blank' | '_self' | '_parent' | '_top';

/**
 * Keyboard support (APG button pattern). The inner native `<button>` provides it; this map
 * documents it and drives the keyboard test.
 */
export const buttonKeyboard = [
  { keys: ['Enter'], action: 'Activate (or follow the link)' },
  { keys: [' '], action: 'Activate (buttons only)' },
] as const satisfies KeyboardMap;

/**
 * Triggers an action, submits or resets a form, or navigates when `href` is set.
 *
 * @tag ui-button
 * @status beta
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: inline-block; min-block-size: var(--ui-control-height-md)
 * @slot - The button label.
 * @slot prefix - Content before the label, usually an icon.
 * @slot suffix - Content after the label, for example an icon or a count.
 * @csspart control - The native `<button>`, or `<a>` when `href` is set.
 * @csspart label - Wrapper around the default slot.
 * @csspart prefix - Wrapper around the prefix slot. Not rendered when the slot is empty.
 * @csspart suffix - Wrapper around the suffix slot. Not rendered when the slot is empty.
 * @cssprop --ui-button-radius - Corner radius. Defaults to `--ui-radius-control`.
 * @cssprop --ui-button-height - Minimum block size. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-button-padding-inline - Inline padding. Defaults to the size's `--ui-space-inline-*`.
 * @cssprop --ui-button-gap - Space between prefix, label and suffix. Defaults to `--ui-space-2`.
 * @cssprop --ui-button-primary-bg - Primary background. Defaults to `--ui-color-action-primary-bg`.
 * @cssprop --ui-button-primary-fg - Primary text colour. Defaults to `--ui-color-action-primary-fg`.
 * @cssprop --ui-button-danger-bg - Danger background. Defaults to `--ui-color-action-danger-bg`.
 * @cssprop --ui-button-danger-fg - Danger text colour. Defaults to `--ui-color-action-danger-fg`.
 */
export class UiButton extends UiElement {
  static readonly formAssociated = true;
  static override styles = [UiElement.baseStyles, glyphStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // `static properties` rather than decorators: decorators make the build emit a helper module
  // and pull in `lit/decorators.js`, which costs bytes against the size budgets.
  static override properties: PropertyDeclarations = {
    variant: { reflect: true },
    size: { reflect: true },
    disabled: { type: Boolean, reflect: true },
    loading: { type: Boolean, reflect: true },
    type: { reflect: true },
    name: { reflect: true },
    value: { reflect: true },
    href: { reflect: true },
    target: { reflect: true },
  };

  /** Visual weight. Use one `primary` button per view. */
  variant: ButtonVariant = 'secondary';

  /** Control size. */
  size: ButtonSize = 'md';

  /** Disables the button. A disabled ancestor `<fieldset>` disables it too. */
  disabled = false;

  /**
   * Shows a spinner and blocks activation while keeping the button focusable, so keyboard and
   * screen-reader users keep their place.
   */
  loading = false;

  /** What the button does in a form. Unlike the native `<button>`, the default is `button`. */
  type: ButtonType = 'button';

  /** Name submitted with `value` when this button submits its form. */
  name?: string;

  /** Value submitted under `name` when this button submits its form. */
  value?: string;

  /** Renders a link (`<a>`) to this URL instead of a button. */
  href?: string;

  /** Where to open `href`. `_blank` adds `rel="noopener noreferrer"`. */
  target?: ButtonTarget;

  /** Disabled by an ancestor `<fieldset>` (`formDisabledCallback`). */
  #formDisabled = false;

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['prefix', 'suffix']);

  constructor() {
    super();
    // On the host, so `el.click()` from code submits or resets like a native button.
    this.addEventListener('click', this.#onClick);
  }

  /** The button's form owner, or `null`. */
  get form(): HTMLFormElement | null {
    return this.#internals.form;
  }

  /** @internal */
  formDisabledCallback(disabled: boolean): void {
    this.#formDisabled = disabled;
    this.requestUpdate();
  }

  get #isDisabled() {
    return this.disabled || this.#formDisabled;
  }

  #onClick = (event: MouseEvent) => {
    if (this.#isDisabled || this.loading) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const form = this.#internals.form;
    if (!form || this.href) return;
    if (this.type === 'reset') form.reset();
    else if (this.type === 'submit') this.#submit(form);
  };

  #submit(form: HTMLFormElement) {
    // Cancelling `invalid` (for inline errors) also stops the browser focusing the first
    // invalid control, so do it here. checkValidity() fires `invalid`, which shows the errors.
    if (!form.noValidate && !form.checkValidity()) {
      focusFirstInvalid(form);
      return;
    }
    // A custom element cannot be a form's submitter, so use a temporary native button. It
    // carries `name`/`value` into FormData and becomes `SubmitEvent.submitter`.
    // `formNoValidate`: validated above.
    const proxy = Object.assign(document.createElement('button'), {
      type: 'submit',
      hidden: true,
      formNoValidate: true,
      name: this.name ?? '',
      value: this.value ?? '',
    });
    form.append(proxy);
    try {
      form.requestSubmit(proxy);
    } finally {
      proxy.remove();
    }
  }

  override render() {
    const content = html`${this.#slot('prefix')}<span part="label"><slot></slot></span
      >${this.#slot('suffix')}${this.loading ? html`<span class="spinner">${spinner()}</span>` : nothing}`;
    const busy = this.loading ? 'true' : nothing;
    return this.href && !this.#isDisabled
      ? html`<a
          part="control"
          href=${this.href}
          target=${this.target ?? nothing}
          rel=${this.target === '_blank' ? 'noopener noreferrer' : nothing}
          aria-disabled=${busy}
          aria-busy=${busy}
          >${content}</a
        >`
      : html`<button
          part="control"
          type="button"
          ?disabled=${this.#isDisabled}
          aria-disabled=${busy}
          aria-busy=${busy}
        >
          ${content}
        </button>`;
  }

  /** A named slot, wrapped in its part only when it has content. */
  #slot(name: 'prefix' | 'suffix') {
    return this.#slots.has(name)
      ? html`<span part=${name}><slot name=${name}></slot></span>`
      : html`<slot name=${name} hidden></slot>`;
  }
}
