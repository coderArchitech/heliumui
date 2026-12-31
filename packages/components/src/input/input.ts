import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { FormAssociated, focusFirstInvalid } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { close } from '@heliumui/core/icons';

import styles from './input.styles.js';

/** Text input types `ui-input` supports. Numbers and dates have their own components. */
export type InputType = 'text' | 'email' | 'password' | 'search' | 'tel' | 'url';

/** The on-screen keyboard (`inputmode`). */
export type InputMode =
  'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url';

/** Control size, shared by every sized component. */
export type InputSize = 'sm' | 'md' | 'lg';

/** Keyboard support beyond native text editing. */
export const inputKeyboard = [
  { keys: ['Enter'], action: 'Submit the form (through its first submit button, if any)' },
  { keys: ['Escape'], action: 'Clear the value when clearable' },
] as const satisfies KeyboardMap;

/** A form element that may be a form's default button. */
type SubmitCandidate = Element & { type?: string; disabled?: boolean; click(): void };

/**
 * A single-line text field with a label, hint and inline validation, associated with its form.
 *
 * @tag ui-input
 * @status beta
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @model value input
 * @reserve display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @slot prefix - Content before the text, usually an icon.
 * @slot suffix - Content after the text, for example a unit.
 * @csspart label - The `<label>`.
 * @csspart field - The box around prefix, control and suffix.
 * @csspart control - The native `<input>`.
 * @csspart prefix - Wrapper around the prefix slot. Not rendered when the slot is empty.
 * @csspart suffix - Wrapper around the suffix slot. Not rendered when the slot is empty.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-input-radius - Corner radius of the field. Defaults to `--ui-radius-control`.
 * @cssprop --ui-input-height - Minimum block size of the field. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-input-bg - Field background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-input-border-color - Field border colour. Defaults to `--ui-color-border-default`.
 * @cssstate user-invalid - The value is invalid and the user has left the field or tried to submit.
 * @event input - Fires on each user edit, including clearing. Not fired when `value` is set from code.
 * @event change - Fires when the user commits a value (blur after editing, or clearing). Not fired when `value` is set from code.
 */
export class UiInput extends FormAssociated(UiElement) {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  // `useDefault`: defaults are not reflected on first render and come back when the attribute
  // is removed (TDD §25: no attribute writes for untouched defaults).
  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    hint: { reflect: true, useDefault: true },
    type: { reflect: true, useDefault: true },
    size: { reflect: true, useDefault: true },
    placeholder: { reflect: true },
    minlength: { type: Number, reflect: true },
    maxlength: { type: Number, reflect: true },
    pattern: { reflect: true },
    autocomplete: { reflect: true },
    inputmode: { reflect: true },
    clearable: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Visible label. Every input needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the field. The `hint` slot takes rich content. */
  hint = '';

  /** Input type. */
  type: InputType = 'text';

  /** Control size. */
  size: InputSize = 'md';

  /** Example of the expected value. Not a substitute for a label. */
  placeholder?: string;

  /** Minimum length, checked by constraint validation. */
  minlength?: number;

  /** Maximum length. The user cannot type more. */
  maxlength?: number;

  /** Regular expression the whole value must match. */
  pattern?: string;

  /** Autofill hint, for example `email` or `current-password`. */
  autocomplete?: string;

  /**
   * The on-screen keyboard to show, for example `numeric` for a card number or a one-time code
   * kept as text. Prefer `type` (`email`, `tel`, `url`) when it fits; this changes only the keyboard.
   */
  inputmode?: InputMode;

  /** Shows a clear button while there is a value; Escape clears too. */
  clearable = false;

  /** The inner `<input>`, whose validity the element mirrors. Set after the first render. */
  protected override validationTarget: HTMLInputElement | null = null;

  readonly #slots = new HasSlotController(this, ['label', 'hint', 'prefix', 'suffix']);

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('input');
  }

  protected override updated(changed: PropertyValues): void {
    // The control's value is written here, not bound in the template, and only when it differs:
    // rewriting the same value after each keystroke makes Firefox drop the "last changed by
    // user edit" flag, which turns off minlength/maxlength validation (tooShort/tooLong).
    // It runs before `super.updated()`, which reads the control's validity.
    const control = this.validationTarget;
    if (control && control.value !== this.value) control.value = this.value;
    super.updated(changed);
  }

  #onInput(event: Event) {
    this.setUserValue((event.target as HTMLInputElement).value);
  }

  #onChange() {
    // The native `change` is not composed, so re-dispatch it from the host.
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #onKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.defaultPrevented) return;
    if (event.key === 'Escape' && this.#canClear) {
      event.stopPropagation(); // do not also close a surrounding dialog
      this.#clear();
    } else if (event.key === 'Enter') {
      this.#submit();
    }
  }

  get #canClear() {
    return this.clearable && !!this.value && !this.isDisabled && !this.readonly;
  }

  #clear() {
    this.setUserValue('');
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.#onChange();
    this.focus();
  }

  /** Implicit submission: the inner `<input>` is in a shadow root, outside the form. */
  #submit() {
    const form = this.form;
    if (!form) return;
    const button = [...(form.elements as unknown as Iterable<SubmitCandidate>)].find(
      (el) => el.type === 'submit',
    );
    if (button) {
      if (!button.disabled) button.click();
    } else if (form.noValidate || form.checkValidity()) {
      form.requestSubmit();
    } else {
      focusFirstInvalid(form);
    }
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasLabel = !!this.label || this.#slots.has('label');
    const hasHint = !!this.hint || this.#slots.has('hint');
    return html`
      <label part="label" for="control" ?hidden=${!hasLabel}
        ><slot name="label">${this.label}</slot>${
          this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }</label
      >
      <div part="field">
        ${this.#slot('prefix')}
        <input
          part="control"
          id="control"
          name=${this.name || nothing}
          type=${this.type}
          ?required=${this.required}
          ?disabled=${this.isDisabled}
          ?readonly=${this.readonly}
          placeholder=${this.placeholder ?? nothing}
          minlength=${this.minlength ?? nothing}
          maxlength=${this.maxlength ?? nothing}
          pattern=${this.pattern ?? nothing}
          autocomplete=${(this.autocomplete ?? nothing) as never}
          inputmode=${this.inputmode ?? nothing}
          aria-invalid=${error ? 'true' : 'false'}
          aria-describedby="hint error"
          @input=${this.#onInput}
          @change=${this.#onChange}
          @keydown=${this.#onKeydown}
          @blur=${this.markTouched}
        />
        ${
          this.#canClear
            ? html`<button
                class="clear"
                type="button"
                tabindex="-1"
                aria-hidden="true"
                @mousedown=${(e: Event) => e.preventDefault()}
                @click=${this.#clear}
              >
                ${close()}
              </button>`
            : nothing
        }
        ${this.#slot('suffix')}
      </div>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
    `;
  }

  /** A named slot, wrapped in its part only when it has content. */
  #slot(name: 'prefix' | 'suffix') {
    return this.#slots.has(name)
      ? html`<span part=${name}><slot name=${name}></slot></span>`
      : html`<slot name=${name} hidden></slot>`;
  }
}
