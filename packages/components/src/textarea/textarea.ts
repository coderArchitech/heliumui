import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { announce } from '@heliumui/core/announce';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController, en } from '@heliumui/core/localize';
import { ResizeController } from '@heliumui/core/resize';

import styles from './textarea.styles.js';

/** Control size, shared by every sized component. */
export type TextareaSize = 'sm' | 'md' | 'lg';

/** How the textarea changes height: by the user's drag handle, not at all, or with its content. */
export type TextareaResize = 'vertical' | 'none' | 'auto';

/** Milliseconds after the user stops typing before the count is announced near the limit. */
const ANNOUNCE_DELAY = 500;

/**
 * A multi-line text field with a label, hint, inline validation, optional auto-resize and a
 * character count, associated with its form.
 *
 * With `maxlength`, the count describes the field, and once the user types to within 10% of the
 * limit (at least 10 characters) it is also announced politely, 500 ms after they stop typing
 * (WCAG 4.1.3), never on every keystroke and never when `value` is set from code.
 *
 * @tag ui-textarea
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @model value input
 * @reserve display: block; min-block-size: calc(4.5rem + 1.5rem)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @csspart label - The `<label>`.
 * @csspart control - The native `<textarea>`.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart count - The character count. Rendered only with `maxlength`.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-textarea-radius - Corner radius of the field. Defaults to `--ui-radius-control`.
 * @cssprop --ui-textarea-bg - Field background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-textarea-border-color - Field border colour. Defaults to `--ui-color-border-default`.
 * @cssprop --ui-textarea-max-height - Largest block size `resize="auto"` grows to before it scrolls. Defaults to `none`.
 * @cssstate user-invalid - The value is invalid and the user has left the field or tried to submit.
 * @event input - Fires on each user edit. Not fired when `value` is set from code.
 * @event change - Fires when the user commits a value (blur after editing). Not fired when `value` is set from code.
 */
export class UiTextarea extends FormAssociated(UiElement) {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    hint: { reflect: true, useDefault: true },
    size: { reflect: true, useDefault: true },
    placeholder: { reflect: true },
    rows: { type: Number, reflect: true, useDefault: true },
    resize: { reflect: true, useDefault: true },
    minlength: { type: Number, reflect: true },
    maxlength: { type: Number, reflect: true },
    autocomplete: { reflect: true },
  };

  /** Visible label. Every textarea needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the field. The `hint` slot takes rich content. */
  hint = '';

  /** Control size. */
  size: TextareaSize = 'md';

  /** Example of the expected value. Not a substitute for a label. */
  placeholder?: string;

  /** Visible text lines. With `resize="auto"`, the smallest height. */
  rows = 3;

  /**
   * `vertical`: the user can drag the height. `none`: fixed height. `auto`: grows and shrinks
   * with the content, from `rows` up to `--ui-textarea-max-height`.
   */
  resize: TextareaResize = 'vertical';

  /** Minimum length, checked by constraint validation. */
  minlength?: number;

  /**
   * Maximum length. The user cannot type more, and a character count shows under the field. Near
   * the limit the count is announced after the user stops typing.
   */
  maxlength?: number;

  /** Autofill hint. */
  autocomplete?: string;

  /** The inner `<textarea>`, whose validity the element mirrors. Set after the first render. */
  protected override validationTarget: HTMLTextAreaElement | null = null;

  readonly #slots = new HasSlotController(this, ['label', 'hint']);
  #localize?: LocalizeController;
  #resizer?: ResizeController;
  #width = -1;
  #timer = 0;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    clearTimeout(this.#timer);
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!isServer && this.maxlength != null) this.#localize ??= new LocalizeController(this);
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('textarea');
  }

  protected override updated(changed: PropertyValues): void {
    // The control's value is written here, not bound in the template, and only when it differs:
    // rewriting the same value after each keystroke makes Firefox drop the "last changed by
    // user edit" flag, which turns off minlength/maxlength validation (tooShort/tooLong).
    // It runs before `super.updated()`, which reads the control's validity.
    const control = this.validationTarget;
    if (control && control.value !== this.value) control.value = this.value;
    super.updated(changed);
    if (this.resize === 'auto') {
      // Width changes re-wrap the text, so watch the width while auto-sizing (lazily created).
      if (!this.#resizer) {
        this.#resizer = new ResizeController(this, {
          target: () => (this.resize === 'auto' ? this.validationTarget : null),
          callback: (entry) => {
            if (entry.contentRect.width !== this.#width) {
              this.#width = entry.contentRect.width;
              // Not inside the observer callback: resizing the observed element there would
              // trigger a "ResizeObserver loop" error.
              requestAnimationFrame(() => this.#fit());
            }
          },
        });
      }
      if (changed.has('value') || changed.has('rows') || changed.has('resize')) this.#fit();
    } else if (changed.has('resize')) {
      this.validationTarget?.style.removeProperty('block-size');
    }
  }

  /** Sizes the textarea to its content (`resize="auto"`). Reads layout: never call in render. */
  #fit() {
    const area = this.validationTarget;
    if (!area || this.resize !== 'auto') return;
    area.style.blockSize = 'auto'; // the `rows` height, the minimum
    const borders = area.offsetHeight - area.clientHeight;
    area.style.blockSize = `${area.scrollHeight + borders}px`;
  }

  #onInput(event: Event) {
    const value = (event.target as HTMLTextAreaElement).value;
    this.setUserValue(value);
    // Near the limit (10%, at least 10 characters left), announce the count once typing pauses.
    const max = this.maxlength;
    clearTimeout(this.#timer);
    if (max != null && max - value.length <= Math.max(10, max / 10)) {
      const count = this.#count(value.length, max);
      this.#timer = window.setTimeout(() => void announce(count), ANNOUNCE_DELAY);
    }
  }

  #count(length: number, max: number): string {
    return this.#localize?.term('characterCount', length, max) ?? en.characterCount(length, max);
  }

  #onChange() {
    // The native `change` is not composed, so re-dispatch it from the host.
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasLabel = !!this.label || this.#slots.has('label');
    const hasHint = !!this.hint || this.#slots.has('hint');
    const max = this.maxlength;
    const length = this.value.length;
    return html`
      <label part="label" for="control" ?hidden=${!hasLabel}
        ><slot name="label">${this.label}</slot>${
          this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }</label
      >
      <textarea
        part="control"
        id="control"
        name=${this.name || nothing}
        rows=${this.rows}
        ?required=${this.required}
        ?disabled=${this.isDisabled}
        ?readonly=${this.readonly}
        placeholder=${this.placeholder ?? nothing}
        minlength=${this.minlength ?? nothing}
        maxlength=${max ?? nothing}
        autocomplete=${(this.autocomplete ?? nothing) as never}
        aria-invalid=${error ? 'true' : 'false'}
        aria-describedby="hint count error"
        @input=${this.#onInput}
        @change=${this.#onChange}
        @blur=${this.markTouched}
      ></textarea>
      <div class="below" ?hidden=${!hasHint && max == null}>
        <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
        ${
          max == null
            ? nothing
            : html`<div part="count" id="count">${this.#count(length, max)}</div>`
        }
      </div>
      <div part="error" id="error" aria-live="polite">${error}</div>
    `;
  }
}
