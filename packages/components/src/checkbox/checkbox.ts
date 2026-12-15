import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { FormValue, KeyboardMap } from '@heliumui/core';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { check, minus } from '@heliumui/core/icons';

import styles from './checkbox.styles.js';

/** Control size, shared by every sized component. */
export type CheckboxSize = 'sm' | 'md' | 'lg';

/** Keyboard support (APG checkbox pattern), provided by the inner native checkbox. */
export const checkboxKeyboard = [
  { keys: [' '], action: 'Toggle the checkbox (clears indeterminate)' },
] as const satisfies KeyboardMap;

/**
 * A checkbox for a single on/off choice, associated with its form, with an indeterminate state.
 *
 * @tag ui-checkbox
 * @status beta
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @model checked change
 * @reserve display: block; min-block-size: 24px
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the label. Use the `hint` attribute for plain text.
 * @csspart control - The native `<input type="checkbox">`, drawn as the box.
 * @csspart label - The label text.
 * @csspart icon - The check or dash glyph inside the box.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-checkbox-size - Size of the box. Defaults to the size's `--ui-icon-size-*`.
 * @cssprop --ui-checkbox-radius - Corner radius of the box. Defaults to `--ui-radius-sm`.
 * @cssprop --ui-checkbox-checked-bg - Box colour when checked or indeterminate. Defaults to `--ui-color-action-primary-bg`.
 * @cssstate checked - The box is checked.
 * @cssstate indeterminate - The box shows the mixed (indeterminate) state.
 * @cssstate user-invalid - The box is invalid (for example required and unchecked) and the user has left it or tried to submit.
 * @event input - Fires when the user toggles the box. Not fired when `checked` is set from code.
 * @event change - Fires when the user toggles the box. Not fired when `checked` is set from code.
 */
export class UiCheckbox extends FormAssociated(UiElement) {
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
    size: { reflect: true, useDefault: true },
    checked: { type: Boolean, attribute: false, noAccessor: true },
    defaultChecked: { type: Boolean, attribute: 'checked' },
    indeterminate: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Visible label. Every checkbox needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the label. The `hint` slot takes rich content. */
  hint = '';

  /** Control size. */
  size: CheckboxSize = 'md';

  /**
   * Initial checked state, from the `checked` attribute. `form.reset()` restores it, as on
   * native checkboxes.
   */
  defaultChecked = false;

  /** Value submitted when checked, from the `value` attribute. Defaults to `on`, as on native checkboxes. */
  override defaultValue = 'on';

  /**
   * Value submitted when checked. As on a native checkbox it is the `value` attribute
   * (`defaultValue`): setting either sets both, and `form.reset()` keeps it.
   */
  override get value(): string {
    return this.defaultValue;
  }
  override set value(value: string) {
    this.defaultValue = value;
  }

  /** Shows the mixed state. The user's next toggle clears it; it does not change `checked`. */
  indeterminate = false;

  /** The inner checkbox, whose validity the element mirrors. Set after the first render. */
  protected override validationTarget: HTMLInputElement | null = null;

  #checked = false;
  #checkedDirty = false;
  readonly #slots = new HasSlotController(this, ['label', 'hint']);

  /** Whether the box is checked. Setting it from code fires no events. */
  get checked(): boolean {
    return this.#checked;
  }
  set checked(checked: boolean) {
    this.#checkedDirty = true;
    this.#setChecked(checked);
  }

  #setChecked(checked: boolean) {
    const old = this.#checked;
    this.#checked = checked;
    this.requestUpdate('checked', old);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  protected override formValue(): FormValue {
    return this.#checked ? this.value : null;
  }

  protected override formState(): FormValue {
    return this.#checked ? 'checked' : '';
  }

  /** @internal */
  override formResetCallback(): void {
    super.formResetCallback();
    this.#checkedDirty = false;
    this.#setChecked(this.defaultChecked);
  }

  /** @internal */
  override formStateRestoreCallback(state: FormValue): void {
    if (typeof state === 'string') this.checked = state === 'checked';
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (changed.has('defaultChecked') && !this.#checkedDirty) this.#setChecked(this.defaultChecked);
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('input');
  }

  protected override updated(changed: PropertyValues): void {
    // The first render's form value is synced by `FormAssociated` (old value `undefined`).
    if (changed.get('checked') !== undefined) this.updateFormValue();
    super.updated(changed); // validity, after the native checkbox reflects `checked`
    this.#state('checked', this.#checked);
    this.#state('indeterminate', this.indeterminate);
  }

  #state(name: string, on: boolean) {
    if (on) this.internals.states.add(name);
    else this.internals.states.delete(name);
  }

  #onClick(event: Event) {
    if (this.readonly) event.preventDefault();
  }

  #onInput(event: Event) {
    this.indeterminate = false;
    this.checked = (event.target as HTMLInputElement).checked;
  }

  #onChange() {
    // The native `change` is not composed, so re-dispatch it from the host.
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasHint = !!this.hint || this.#slots.has('hint');
    return html`
      <label>
        <span class="box">
          <input
            part="control"
            type="checkbox"
            .checked=${this.#checked}
            .indeterminate=${this.indeterminate}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            aria-readonly=${this.readonly ? 'true' : nothing}
            aria-invalid=${error ? 'true' : 'false'}
            aria-describedby="hint error"
            @click=${this.#onClick}
            @input=${this.#onInput}
            @change=${this.#onChange}
            @blur=${this.markTouched}
          /><span part="icon"
            >${this.indeterminate ? minus() : this.#checked ? check() : nothing}</span
          >
        </span>
        <span part="label"><slot name="label">${this.label}</slot></span>
      </label>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
    `;
  }
}
