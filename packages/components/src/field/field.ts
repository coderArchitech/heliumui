import { html, isServer, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './field.styles.js';

/** A slotted control as the field sees it: a native or form-associated control, or any element. */
type Control = HTMLElement & {
  validity?: ValidityState;
  validationMessage?: string;
  required?: boolean;
  form?: HTMLFormElement | null;
};

/** Native controls looked for inside a slotted wrapper. */
const CONTROLS = 'input, select, textarea';

/**
 * Label, hint, error and required marker for a control that has none of its own: a native
 * `<select>`, a third-party widget or a custom control. The `ui-*` form controls have these
 * built in and do not need it.
 *
 * @tag ui-field
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The control: one native or form-associated element, or a wrapper around one.
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the control. Use the `hint` attribute for plain text.
 * @slot error - Rich error content, shown while the slot has content. Use the `error` attribute for plain text.
 * @csspart label - The label text above the control.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The error message, a polite live region.
 * @cssprop --ui-field-gap - Space between label, control, hint and error. Defaults to `--ui-space-1`.
 * @cssstate user-invalid - An error shows: the `error` attribute or slot, or the control is invalid after the user left it or tried to submit.
 */
export class UiField extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    hint: { reflect: true, useDefault: true },
    error: { reflect: true, useDefault: true },
    required: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Visible label, given to the control as its accessible name. Or use the `label` slot. */
  label = '';

  /** Help text under the control, given to it as its description. Or use the `hint` slot. */
  hint = '';

  /**
   * An error message to show now, for example from the server. While it is set (or the
   * `error` slot has content) it replaces the control's own validation message.
   */
  error = '';

  /**
   * Shows the required marker. The marker also shows when the control itself is `required`.
   * Validation stays with the control: set `required` on it too.
   */
  required = false;

  readonly #internals = this.attachInternals();
  readonly #slots = new HasSlotController(this, ['label', 'hint', 'error']);
  #control: Control | undefined;
  #form: HTMLFormElement | null = null;
  #touched = false;
  /** ARIA attributes this field wrote on the control, to update and remove only its own. */
  readonly #written = new Map<string, string>();

  /** The control the field labels: the first slotted element, or the native control inside it. */
  get control(): HTMLElement | undefined {
    return this.#control;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // `invalid` does not bubble; capture it from the control.
    this.addEventListener('invalid', this.#onInvalid, true);
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('input', this.#onEdit);
    this.addEventListener('change', this.#onEdit);
    this.addEventListener('click', this.#onClick);
    this.#bindForm();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('invalid', this.#onInvalid, true);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.removeEventListener('input', this.#onEdit);
    this.removeEventListener('change', this.#onEdit);
    this.removeEventListener('click', this.#onClick);
    this.#form?.removeEventListener('reset', this.#onReset);
    this.#form = null;
  }

  /** Focuses the control. */
  override focus(options?: FocusOptions): void {
    this.#control?.focus(options);
  }

  #onInvalid = (event: Event) => {
    if (event.target !== this.#control) return;
    event.preventDefault(); // no native bubble; the error renders inline (TDD §10)
    this.#touch();
  };

  #onFocusOut = (event: FocusEvent) => {
    if (!this.contains(event.relatedTarget as Node | null)) this.#touch();
  };

  #onEdit = () => this.requestUpdate();

  /** Clicking the label focuses the control, as a native `<label>` does (pointer only). */
  #onClick = (event: MouseEvent) => {
    const label = this.renderRoot.querySelector('[part="label"]');
    if (label && event.composedPath().includes(label)) this.focus();
  };

  #onReset = () => {
    this.#touched = false;
    this.requestUpdate();
  };

  #touch() {
    this.#touched = true;
    this.requestUpdate();
  }

  #onSlotChange(event: Event) {
    const first = (event.target as HTMLSlotElement).assignedElements()[0] as Control | undefined;
    const control =
      first && !('validity' in first) && !first.role
        ? (first.querySelector<Control>(CONTROLS) ?? first)
        : first;
    if (control === this.#control) return;
    for (const name of this.#written.keys()) this.#control?.removeAttribute(name);
    this.#written.clear();
    this.#control = control;
    this.#bindForm();
    this.requestUpdate();
  }

  /** Listens for `reset` on the control's form, to hide the error again. */
  #bindForm() {
    const form = this.#control?.form ?? this.closest('form');
    if (form === this.#form) return;
    this.#form?.removeEventListener('reset', this.#onReset);
    form?.addEventListener('reset', this.#onReset);
    this.#form = form;
  }

  /** The error to show: the author's, or the control's message once touched. */
  get #error(): string {
    const control = this.#control;
    if (this.error) return this.error;
    if (this.#slots.has('error')) return this.#slotText('error');
    return this.#touched && control?.validity && !control.validity.valid
      ? (control.validationMessage ?? '')
      : '';
  }

  #slotText(name: string): string {
    if (isServer) return ''; // No light DOM on the server (TDD §18): the client fills it in after hydration.
    return [...this.querySelectorAll(`:scope > [slot="${name}"]`)]
      .map((el) => el.textContent!.trim())
      .join(' ');
  }

  /** Sets an ARIA attribute on the control unless the author set it; `''` removes it. */
  #aria(name: string, value: string) {
    const control = this.#control!;
    const current = control.getAttribute(name);
    if (current !== null && current !== this.#written.get(name)) return; // the author's own
    if (value) {
      control.setAttribute(name, value);
      this.#written.set(name, value);
    } else {
      control.removeAttribute(name);
      this.#written.delete(name);
    }
  }

  protected override updated(): void {
    const error = this.#error;
    this.#internals.states[error ? 'add' : 'delete']('user-invalid');
    if (!this.#control) return;
    // ID references cannot cross into this shadow root (TDD §12), so the label, hint and
    // error are given to the light-DOM control as strings.
    const hint = this.hint || this.#slotText('hint');
    if (!this.#control.hasAttribute('aria-labelledby')) {
      this.#aria('aria-label', this.label || this.#slotText('label'));
    }
    this.#aria('aria-description', [hint, error].filter(Boolean).join(' '));
    this.#aria('aria-invalid', error ? 'true' : '');
  }

  override render() {
    const error = this.#error;
    const hasLabel = !!this.label || this.#slots.has('label');
    const hasHint = !!this.hint || this.#slots.has('hint');
    const required = this.required || !!this.#control?.required;
    return html`
      <div part="label" ?hidden=${!hasLabel}>
        <slot name="label">${this.label}</slot>${
          required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }
      </div>
      <slot @slotchange=${this.#onSlotChange}></slot>
      <div part="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" aria-live="polite">
        <slot name="error">${error}</slot>
      </div>
    `;
  }
}
