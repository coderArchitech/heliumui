import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { FormValue, KeyboardMap } from '@heliumui/core';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController, en } from '@heliumui/core/localize';

import styles from './checkbox-group.styles.js';

/** Layout of the checkboxes. */
export type CheckboxGroupOrientation = 'vertical' | 'horizontal';

/** Keyboard support (APG checkbox pattern): each checkbox is its own tab stop. */
export const checkboxGroupKeyboard = [
  { keys: ['Tab'], action: 'Move to the next checkbox, then out of the group' },
  { keys: ['Shift+Tab'], action: 'Move to the previous checkbox' },
  { keys: [' '], action: 'Toggle the focused checkbox' },
] as const satisfies KeyboardMap;

/** A `ui-checkbox` (under any tag name) as the group sees it. */
interface Checkbox extends HTMLElement {
  checked: boolean;
  defaultChecked: boolean;
  indeterminate: boolean;
  value: string;
  name: string;
  disabled: boolean;
  readonly: boolean;
  readonly updateComplete: Promise<unknown>;
}

/** `ui-checkbox` or a prefixed copy: form-associated, with `checked` and `indeterminate`. */
const isCheckbox = (el: Element): el is Checkbox =>
  'indeterminate' in el &&
  'checked' in el &&
  !!(el.constructor as { formAssociated?: boolean }).formAssociated;

/**
 * A labelled group of `ui-checkbox` elements that submits the checked values under one name
 * and validates as a whole (at least one checked when `required`).
 *
 * @tag ui-checkbox-group
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @model values change
 * @reserve display: block
 * @slot - The `ui-checkbox` elements, directly or inside layout wrappers. Leave their `name` empty.
 * @slot label - Rich group label. Use the `label` attribute for plain text.
 * @slot hint - Help text under the label. Use the `hint` attribute for plain text.
 * @csspart label - The group label.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart body - The box around the checkboxes.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-checkbox-group-gap - Space between the checkboxes. Defaults to `--ui-space-2`.
 * @cssstate user-invalid - The group is invalid (for example required and nothing checked) and the user has left it or tried to submit.
 * @event input - Fires when the user toggles a checkbox in the group. Not fired when `values` is set from code.
 * @event change - Fires when the user toggles a checkbox in the group. Not fired when `values` is set from code.
 */
export class UiCheckboxGroup extends FormAssociated(UiElement) {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    hint: { reflect: true, useDefault: true },
    orientation: { reflect: true, useDefault: true },
    values: { attribute: false, noAccessor: true },
  };

  /** Visible group label. Every group needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the label. The `hint` slot takes rich content. */
  hint = '';

  /** Stack the checkboxes (`vertical`) or flow them in a row that wraps (`horizontal`). */
  orientation: CheckboxGroupOrientation = 'vertical';

  /** Hidden `<select multiple>` whose `required` validity stands for the group's. */
  protected override validationTarget: HTMLSelectElement | null = null;

  readonly #slots = new HasSlotController(this, ['label', 'hint']);
  /** Created once the group is required, for its translated error. */
  #localize?: LocalizeController;
  /** Values set from code before the checkboxes were there; applied when they arrive. */
  #pending: readonly string[] | undefined;
  /** Checkboxes this group disabled or made read-only, so it only undoes its own changes. */
  readonly #forced = { disabled: new WeakSet<Checkbox>(), readonly: new WeakSet<Checkbox>() };

  /** The checkboxes in the group, in tree order. */
  get checkboxes(): Checkbox[] {
    if (isServer) return []; // No light DOM on the server (TDD §18): the client fills it in after hydration.
    return [...this.querySelectorAll('*')].filter(isCheckbox);
  }

  /**
   * Values of the checked checkboxes, in tree order. Setting it checks exactly the checkboxes
   * whose `value` is listed, and fires no events.
   */
  get values(): string[] {
    return this.checkboxes.filter((box) => box.checked).map((box) => box.value);
  }
  set values(values: readonly string[]) {
    const old = this.values;
    this.#pending = values;
    this.#apply();
    this.updateFormValue();
    this.requestUpdate('values', old);
  }

  #apply() {
    const values = this.#pending;
    if (values) for (const box of this.checkboxes) box.checked = values.includes(box.value);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('focusout', this.#onFocusOut);
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('focusout', this.#onFocusOut);
  }

  /** Focuses the first checked checkbox that is enabled, else the first enabled one. */
  override focus(options?: FocusOptions): void {
    const boxes = this.checkboxes.filter((box) => !box.disabled);
    (boxes.find((box) => box.checked) ?? boxes[0])?.focus(options);
  }

  /**
   * A checkbox's `input` or `change`: the group fires its own instead (one form control).
   * Caught at the slot, which the checkboxes' events pass before the host, so listeners on the
   * group never see them.
   */
  #onChildEvent = (event: Event) => {
    if (!isCheckbox(event.target as Element)) return;
    event.stopPropagation();
    this.#pending = undefined;
    this.#changed();
    this.dispatchEvent(new Event(event.type, { bubbles: true, composed: event.type === 'input' }));
  };

  #onFocusOut = (event: FocusEvent) => {
    if (!this.contains(event.relatedTarget as Node | null)) this.markTouched();
  };

  async #onSlotChange() {
    // A checkbox's `value` follows its `value` attribute only after its first update.
    await Promise.all(this.checkboxes.map((box) => box.updateComplete));
    this.#apply();
    if (this.checkboxes.some((box) => box.name)) {
      this.warn('checkboxes inside submit through the group: leave their `name` empty.');
    }
    this.#changed();
  }

  /** The checked set changed: push the form value and re-render (validity follows). */
  #changed() {
    this.updateFormValue();
    this.requestUpdate();
  }

  protected override formValue(): FormValue {
    if (!this.name) return null;
    const data = new FormData();
    for (const value of this.values) data.append(this.name, value);
    return data;
  }

  protected override formState(): FormValue {
    return JSON.stringify(this.values);
  }

  /** @internal */
  override formResetCallback(): void {
    super.formResetCallback();
    // The checkboxes reset themselves too, but possibly after this callback; set them now so
    // the group's form value and validity are right at once.
    this.#pending = undefined;
    for (const box of this.checkboxes) box.checked = box.defaultChecked;
    this.#changed();
  }

  /** @internal */
  override formStateRestoreCallback(state: FormValue): void {
    if (typeof state === 'string' && state.startsWith('[')) {
      this.values = JSON.parse(state) as string[];
    }
  }

  /**
   * The browser's message for the hidden control would name a list ("Please select an item in
   * the list."), so a missing value reads `selectAtLeastOne` from the translations instead ("Select at least one option.").
   */
  override get validationMessage(): string {
    const validity = this.internals.validity;
    return validity.valueMissing && !validity.customError
      ? (this.#localize?.term('selectAtLeastOne') ?? en.selectAtLeastOne)
      : super.validationMessage;
  }

  protected override updateValidity(): void {
    super.updateValidity();
    const validity = this.internals.validity;
    if (validity.valueMissing && !validity.customError) {
      // Same flags, translated message (native reportValidity and anything reading internals).
      this.internals.setValidity(
        validity,
        this.validationMessage,
        this.validationTarget ?? undefined,
      );
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (!isServer && this.required) this.#localize ??= new LocalizeController(this);
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('select');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    for (const box of this.checkboxes) {
      this.#force(box, 'disabled', this.isDisabled);
      this.#force(box, 'readonly', this.readonly);
    }
  }

  /** Turns `flag` on for a checkbox while the group has it, and back off only if it did so. */
  #force(box: Checkbox, flag: 'disabled' | 'readonly', on: boolean) {
    const forced = this.#forced[flag];
    if (on && !box[flag]) {
      box[flag] = true;
      forced.add(box);
    } else if (!on && forced.delete(box)) {
      box[flag] = false;
    }
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasHint = !!this.hint || this.#slots.has('hint');
    const any = this.values.length > 0;
    return html`
      <div role="group" aria-labelledby="label" aria-describedby="hint error">
        <div part="label" id="label">
          <slot name="label">${this.label}</slot>${
            this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
          }
        </div>
        <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
        <div part="body">
          <slot
            @slotchange=${this.#onSlotChange}
            @input=${this.#onChildEvent}
            @change=${this.#onChildEvent}
          ></slot>
        </div>
        <div part="error" id="error" aria-live="polite">${error}</div>
      </div>
      <select multiple ?required=${this.required} hidden aria-hidden="true" tabindex="-1">
        ${any ? html`<option selected></option>` : nothing}
      </select>
    `;
  }
}
