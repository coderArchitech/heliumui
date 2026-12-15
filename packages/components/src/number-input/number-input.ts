import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { FormAssociated, focusFirstInvalid } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController, cached } from '@heliumui/core/localize';

import styles from './number-input.styles.js';

/** Control size, shared by every sized component. */
export type NumberInputSize = 'sm' | 'md' | 'lg';

/** APG spinbutton keys, plus Enter. Up and down do not depend on the direction. */
export const numberInputKeyboard = [
  { keys: ['ArrowUp'], action: 'Increase by one step' },
  { keys: ['ArrowDown'], action: 'Decrease by one step' },
  { keys: ['PageUp'], action: 'Increase by ten steps' },
  { keys: ['PageDown'], action: 'Decrease by ten steps' },
  { keys: ['Home'], action: 'Set the minimum, when there is one' },
  { keys: ['End'], action: 'Set the maximum, when there is one' },
  { keys: ['Enter'], action: 'Show the typed number in the locale format, then submit the form' },
] as const satisfies KeyboardMap;

/** A form element that may be a form's default button. */
type SubmitCandidate = Element & { type?: string; disabled?: boolean; click(): void };

/** Digits after the decimal point of a number (`0.25` → 2), exponent forms included. */
const decimals = (n: number) => {
  const [mantissa, exponent] = String(n).split('e');
  return Math.max(0, (mantissa!.split('.')[1]?.length ?? 0) - Number(exponent ?? 0));
};

/** `step` is a positive number or `any`. */
const stepConverter = {
  fromAttribute: (v: string | null) => (v === 'any' ? 'any' : v === null ? 1 : Number(v)),
};

/**
 * A field for a number, with stepper buttons and the APG spinbutton keys. The number shows in
 * the page language's format (`1,234.5`, `1.234,5`) and is typed the same way; the value is a
 * plain number string (`1234.5`) submitted under `name`.
 *
 * @tag ui-number-input
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @model valueAsNumber input
 * @keyboard numberInputKeyboard
 * @reserve display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @slot prefix - Content before the number, for example a currency symbol.
 * @slot suffix - Content after the number, for example a unit.
 * @csspart label - The `<label>`.
 * @csspart field - The box around prefix, control, suffix and the stepper buttons.
 * @csspart control - The native text `<input>` (role `spinbutton`).
 * @csspart prefix - Wrapper around the prefix slot. Not rendered when the slot is empty.
 * @csspart suffix - Wrapper around the suffix slot. Not rendered when the slot is empty.
 * @csspart icon - The minus and plus glyphs (`<svg>`) in the stepper buttons.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-number-input-radius - Corner radius of the field. Defaults to `--ui-radius-control`.
 * @cssprop --ui-number-input-height - Minimum block size of the field. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-number-input-bg - Field background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-number-input-border-color - Field border colour. Defaults to `--ui-color-border-default`.
 * @cssstate user-invalid - The value is invalid (required and empty, not a number, out of range or off step) and the user has left the field or tried to submit.
 * @event input - Fires on each user edit (typing, a step key, a stepper button). Not fired when `value` or `valueAsNumber` is set from code.
 * @event change - Fires when the user commits a different value: a step key or stepper button, or Enter or leaving the field after typing. Not fired when the value is set from code.
 */
export class UiNumberInput extends FormAssociated(UiElement) {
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
    min: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    step: { reflect: true, useDefault: true, converter: stepConverter },
    formatOptions: { attribute: false },
  };

  /** Visible label. Every number input needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the field. The `hint` slot takes rich content. */
  hint = '';

  /** Control size. */
  size: NumberInputSize = 'md';

  /** Example of the expected value. Not a substitute for a label. */
  placeholder?: string;

  /** The smallest value allowed. Home sets it; smaller values are invalid (`rangeUnderflow`). */
  min?: number;

  /** The largest value allowed. End sets it; larger values are invalid (`rangeOverflow`). */
  max?: number;

  /**
   * The step for the arrow keys and stepper buttons, counted from `min` (else 0). Values off
   * the step are invalid (`stepMismatch`). `any` allows any value and steps by 1.
   */
  step: number | 'any' = 1;

  /**
   * `Intl.NumberFormat` options for the shown number, for example
   * `{ style: 'currency', currency: 'EUR' }` or `{ useGrouping: false }`. The value keeps its
   * precision: fraction digits are never cut. `style: 'percent'` is not supported.
   */
  formatOptions?: Intl.NumberFormatOptions;

  /** The hidden native number input whose `required`, `min`, `max` and `step` validity the element mirrors. */
  protected override validationTarget: HTMLInputElement | null = null;

  readonly #localize = new LocalizeController(this);
  readonly #slots = new HasSlotController(this, ['label', 'hint', 'prefix', 'suffix']);

  /** Text typed since the last commit (Enter, blur, a step), or `undefined` to show the value. */
  #draft?: string;

  /** The pending value change comes from typing. */
  #typed = false;

  /** The user edited the value since the last `change`. */
  #edited = false;

  /** The value as a number: `NaN` when empty. Setting it sets `value` (`NaN` empties it). */
  get valueAsNumber(): number {
    return this.value === '' ? NaN : Number(this.value);
  }
  set valueAsNumber(n: number) {
    this.value = Number.isFinite(n) ? String(n) : '';
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  /** @internal */
  override formResetCallback(): void {
    this.#draft = undefined;
    this.#edited = false;
    super.formResetCallback();
  }

  get #control(): HTMLInputElement | null {
    return this.renderRoot.querySelector('#control');
  }

  get #locked() {
    return this.isDisabled || this.readonly;
  }

  /** Reads text: a number string, `''` when empty, `undefined` when it is not a number. */
  #read(text: string): string | undefined {
    if (!text.trim()) return '';
    const n = this.#localize.parseNumber(text, this.formatOptions);
    return Number.isFinite(n) ? String(n) : undefined;
  }

  /** The value in the language's format, with all its fraction digits. */
  #format(value: string): string {
    const n = Number(value);
    if (value === '' || !Number.isFinite(n)) return value;
    const max = cached(Intl.NumberFormat, this.#localize.lang, this.formatOptions).resolvedOptions()
      .maximumFractionDigits!;
    return this.#localize.number(n, {
      ...this.formatOptions,
      maximumFractionDigits: Math.min(20, Math.max(max, decimals(n))),
    });
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    // Frameworks that set attribute strings as properties (Vue) get numbers here.
    const num = (v: unknown) => (v === '' || v == null ? undefined : Number(v));
    if (typeof this.min === 'string') this.min = num(this.min);
    if (typeof this.max === 'string') this.max = num(this.max);
    if (typeof this.step === 'string' && this.step !== 'any') this.step = num(this.step) ?? 1;
    // A different value set from code replaces the typed text.
    if (changed.has('value') && !this.#typed) this.#draft = undefined;
    this.#typed = false;
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('input[type="number"]');
  }

  protected override updated(changed: PropertyValues): void {
    // Written here only when it differs, as in `ui-input` (keeps the caret and the user-edit flag).
    const control = this.#control;
    const text = this.#draft ?? this.#format(this.value);
    if (control && control.value !== text) control.value = text;
    // Typed text that is not a number is a custom error on the hidden input; `required`, `min`,
    // `max` and `step` are its native checks (browser messages). It runs before
    // `super.updated()`, which reads that input's validity.
    this.validationTarget?.setCustomValidity(
      this.#draft !== undefined && this.#read(this.#draft) === undefined
        ? this.#localize.term('invalidNumber')
        : '',
    );
    super.updated(changed);
  }

  #onInput(event: Event) {
    // The native `input` event is composed and reaches the host's listeners as is.
    this.#draft = (event.target as HTMLInputElement).value;
    this.#edited = true;
    const value = this.#read(this.#draft) ?? '';
    if (value === this.value) return this.requestUpdate(); // validity of the new text
    this.#typed = true;
    this.setUserValue(value);
  }

  /** Enter or blur: show the typed number formatted (unless unreadable) and fire `change`. */
  #commit() {
    if (this.#draft !== undefined && this.#read(this.#draft) !== undefined) this.#draft = undefined;
    this.requestUpdate();
    if (this.#edited) {
      this.#edited = false;
      // The native `change` is not composed; the host fires its own.
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  #onBlur() {
    this.#commit();
    this.markTouched();
  }

  /** Sets a value from a step and fires `input` and `change` when it changed. */
  #set(n: number) {
    this.#draft = undefined;
    const value = String(n);
    if (value === this.value) return this.requestUpdate();
    this.setUserValue(value);
    this.#edited = false;
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /**
   * Steps `count` steps from the current value, as the native `stepUp()`: an off-step value
   * moves to the next step in the direction, the result stays within `min` and `max`, and an
   * empty field starts at 0 (or the nearest bound).
   */
  #step(count: number) {
    const { min, max } = this;
    const current =
      this.#draft === undefined ? this.valueAsNumber : Number(this.#read(this.#draft));
    const step = this.step === 'any' || !(this.step > 0) ? 1 : this.step;
    const base = this.step === 'any' ? current : (min ?? 0);
    const precision = Math.max(decimals(step), decimals(base || 0));
    const at = (k: number) => +(base + k * step).toFixed(precision);
    let next: number;
    if (Number.isNaN(current)) next = 0;
    else {
      const k = (current - base) / step;
      const aligned = count > 0 ? Math.floor(k + 1e-9) : Math.ceil(k - 1e-9);
      next = at(aligned + count);
    }
    if (max !== undefined && next > max)
      next = this.step === 'any' ? max : at(Math.floor((max - base) / step + 1e-9));
    if (min !== undefined && next < min) next = min;
    this.#set(next);
  }

  #onKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.defaultPrevented) return;
    const { key } = event;
    if (key === 'Enter') {
      this.#commit();
      this.#submit();
      return;
    }
    if (this.#locked) return;
    const steps: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (key in steps) this.#step(steps[key]!);
    else if (key === 'Home' && this.min !== undefined) this.#set(this.min);
    else if (key === 'End' && this.max !== undefined) this.#set(this.max);
    else return;
    event.preventDefault();
  }

  /** Implicit submission: the inner `<input>` is in a shadow root, outside the form (as `ui-input`). */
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
    const n = this.valueAsNumber;
    const has = !Number.isNaN(n);
    const { min, max } = this;
    return html`
      <label part="label" id="label" for="control" ?hidden=${!hasLabel}
        ><slot name="label">${this.label}</slot>${
          this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }</label
      >
      <div part="field">
        ${this.#slot('prefix')}
        <input
          part="control"
          id="control"
          role="spinbutton"
          aria-labelledby="label"
          inputmode=${(min ?? -1) >= 0 ? 'decimal' : 'text'}
          autocomplete="off"
          ?required=${this.required}
          ?disabled=${this.isDisabled}
          ?readonly=${this.readonly}
          placeholder=${this.placeholder ?? nothing}
          aria-valuenow=${has ? n : nothing}
          aria-valuetext=${has ? this.#format(this.value) : nothing}
          aria-valuemin=${min ?? nothing}
          aria-valuemax=${max ?? nothing}
          aria-invalid=${error ? 'true' : 'false'}
          aria-describedby="hint error"
          @input=${this.#onInput}
          @keydown=${this.#onKeydown}
          @blur=${this.#onBlur}
        />
        ${this.#slot('suffix')}
        ${this.#button(-1, 'decrement', has && min !== undefined && n <= min, 'M5 12h14')}
        ${this.#button(1, 'increment', has && max !== undefined && n >= max, 'M12 5v14M5 12h14')}
      </div>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
      <input
        type="number"
        hidden
        aria-hidden="true"
        tabindex="-1"
        .value=${this.value}
        min=${min ?? nothing}
        max=${max ?? nothing}
        step=${this.step}
        ?required=${this.required}
      />
    `;
  }

  /**
   * A stepper button. Pointer only for sighted users (`tabindex="-1"`, the keys do the same);
   * named for screen-reader users who reach it in browse mode. Keeps focus where it is.
   */
  #button(count: number, name: 'increment' | 'decrement', atBound: boolean, path: string) {
    return html`<button
      type="button"
      tabindex="-1"
      aria-label=${this.#localize.term(name)}
      aria-controls="control"
      ?disabled=${this.#locked || atBound}
      @mousedown=${(e: Event) => e.preventDefault()}
      @click=${() => this.#step(count)}
    >
      <svg
        part="icon"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <path d=${path} />
      </svg>
    </button>`;
  }

  /** A named slot, wrapped in its part only when it has content. */
  #slot(name: 'prefix' | 'suffix') {
    return this.#slots.has(name)
      ? html`<span part=${name}><slot name=${name}></slot></span>`
      : html`<slot name=${name} hidden></slot>`;
  }
}
