import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { FormValue, KeyboardMap } from '@heliumui/core';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './switch.styles.js';

/** Control size, shared by every sized component. */
export type SwitchSize = 'sm' | 'md' | 'lg';

/** Keyboard support (APG switch pattern). */
export const switchKeyboard = [
  { keys: [' '], action: 'Turn the switch on or off' },
  { keys: ['Enter'], action: 'Turn the switch on or off' },
] as const satisfies KeyboardMap;

/**
 * An on/off switch for a setting, associated with its form like a checkbox.
 *
 * @tag ui-switch
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @model checked change
 * @reserve display: block; min-block-size: 24px
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the label. Use the `hint` attribute for plain text.
 * @csspart control - The native `<input type="checkbox" role="switch">`, drawn as the track.
 * @csspart icon - The thumb that slides along the track.
 * @csspart label - The label text.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-switch-width - Inline size of the track. Defaults to twice the height.
 * @cssprop --ui-switch-height - Block size of the track. Defaults to the size's `--ui-icon-size-*`.
 * @cssprop --ui-switch-checked-bg - Track colour when on. Defaults to `--ui-color-action-primary-bg`.
 * @cssstate checked - The switch is on.
 * @cssstate user-invalid - The switch is invalid (required and off) and the user has left it or tried to submit.
 * @event input - Fires when the user turns the switch on or off. Not fired when `checked` is set from code.
 * @event change - Fires when the user turns the switch on or off. Not fired when `checked` is set from code.
 */
export class UiSwitch extends FormAssociated(UiElement) {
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
    checked: { type: Boolean, attribute: false, noAccessor: true },
    defaultChecked: { type: Boolean, attribute: 'checked' },
  };

  /** Visible label. Every switch needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the label. The `hint` slot takes rich content. */
  hint = '';

  /** Control size. */
  size: SwitchSize = 'md';

  /** Initial state, from the `checked` attribute. `form.reset()` restores it. */
  defaultChecked = false;

  /** Value submitted when on, from the `value` attribute. Defaults to `on`, as on checkboxes. */
  override defaultValue = 'on';

  /**
   * Value submitted when on. As on a native checkbox it is the `value` attribute
   * (`defaultValue`): setting either sets both, and `form.reset()` keeps it.
   */
  override get value(): string {
    return this.defaultValue;
  }
  override set value(value: string) {
    this.defaultValue = value;
  }

  /** The inner switch, whose validity the element mirrors. Set after the first render. */
  protected override validationTarget: HTMLInputElement | null = null;

  #checked = false;
  #checkedDirty = false;
  readonly #slots = new HasSlotController(this, ['label', 'hint']);

  /** Whether the switch is on. Setting it from code fires no events. */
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
    super.updated(changed); // validity, after the native control reflects `checked`
    if (this.#checked) this.internals.states.add('checked');
    else this.internals.states.delete('checked');
  }

  #onClick(event: Event) {
    if (this.readonly) event.preventDefault();
  }

  #onKeydown(event: KeyboardEvent) {
    // APG switch: Enter toggles too. A native checkbox only toggles on Space.
    if (event.key === 'Enter' && !event.repeat) {
      event.preventDefault();
      (event.target as HTMLInputElement).click();
    }
  }

  #onInput(event: Event) {
    this.checked = (event.target as HTMLInputElement).checked;
  }

  #onChange() {
    // The native `change` is not composed, so re-dispatch it from the host.
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // The native checkbox exposes its checked state as the switch's; ARIA in HTML forbids
  // `aria-checked` on `<input type="checkbox">`, so the rule's demand for it does not apply.
  /* eslint-disable lit-a11y/role-has-required-aria-attrs */
  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasHint = !!this.hint || this.#slots.has('hint');
    return html`
      <label>
        <span class="track">
          <input
            part="control"
            type="checkbox"
            role="switch"
            .checked=${this.#checked}
            ?required=${this.required}
            ?disabled=${this.isDisabled}
            aria-readonly=${this.readonly ? 'true' : nothing}
            aria-invalid=${error ? 'true' : 'false'}
            aria-describedby="hint error"
            @click=${this.#onClick}
            @keydown=${this.#onKeydown}
            @input=${this.#onInput}
            @change=${this.#onChange}
            @blur=${this.markTouched}
          /><span part="icon"></span>
        </span>
        <span part="label"><slot name="label">${this.label}</slot></span>
      </label>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
    `;
  }
  /* eslint-enable lit-a11y/role-has-required-aria-attrs */
}
