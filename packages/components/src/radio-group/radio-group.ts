import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { FormValue, KeyboardMap } from '@heliumui/core';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController, en } from '@heliumui/core/localize';
import { RovingTabindexController } from '@heliumui/core/roving-tabindex';

import { RadioBase, UiRadio } from './radio.js';
import styles from './radio-group.styles.js';

// The class entry (`@heliumui/ui/radio-group/class`) exports both classes.
export { RadioBase, UiRadio };

/** Layout of the radios. The arrow keys work the same in both. */
export type RadioGroupOrientation = 'vertical' | 'horizontal';

/**
 * Keyboard support (APG radio group pattern): one tab stop, arrows move and check. ArrowLeft
 * and ArrowRight swap in right-to-left text. Disabled radios are skipped.
 */
export const radioGroupKeyboard = [
  {
    keys: ['Tab'],
    action: 'Move focus into the group (to the checked radio, else the first), then out',
  },
  { keys: ['ArrowDown'], action: 'Check the next radio; wraps from the last to the first' },
  { keys: ['ArrowRight'], action: 'Check the next radio (previous in RTL); wraps' },
  { keys: ['ArrowUp'], action: 'Check the previous radio; wraps from the first to the last' },
  { keys: ['ArrowLeft'], action: 'Check the previous radio (next in RTL); wraps' },
  { keys: ['Home'], action: 'Check the first radio' },
  { keys: ['End'], action: 'Check the last radio' },
  { keys: [' '], action: 'Check the focused radio' },
] as const satisfies KeyboardMap;

/** The radio a pointer or key event came from, if any. */
const radioOf = (event: Event) =>
  event.composedPath().find((node): node is RadioBase => node instanceof RadioBase);

/**
 * Behaviour shared by `ui-radio-group` and `ui-segmented-control` (TDD §10, §12): a labelled
 * `radiogroup` of `RadioBase` options (`ui-radio`, `ui-segment`) among its descendants, one tab
 * stop with the APG radio-group keys (`RovingTabindexController`), the checked option's value
 * submitted under `name`, and `required` validation. Subclasses add styles and `orientation`.
 */
export abstract class RadioGroupBase extends FormAssociated(UiElement) {
  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    hint: { reflect: true, useDefault: true },
  };

  /** Visible group label. Every group needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the label. The `hint` slot takes rich content. */
  hint = '';

  /**
   * Hidden required radio, checked while the group has a value: its validity is the group's.
   * Named, because browsers validate `required` only for radios in a named group (here the
   * shadow root's, never submitted).
   */
  protected override validationTarget: HTMLInputElement | null = null;

  readonly #slots = new HasSlotController(this, ['label', 'hint']);
  /** Created once the group is required, for its translated error. */
  #localize?: LocalizeController;
  readonly #roving = new RovingTabindexController<RadioBase>(this, {
    items: () => this.radios,
    // The property, not the attribute: the group's own `disabled` reflects only on the radio's update.
    skip: (radio) => radio.disabled,
    onMove: (radio) => this.#select(radio),
  });
  /** Radios this group disabled, so it only re-enables its own changes. */
  readonly #forced = new WeakSet<RadioBase>();
  /** The radio checked at the last sync. */
  #checked: RadioBase | undefined;

  /** The radios in the group, in tree order. */
  get radios(): RadioBase[] {
    return [...this.querySelectorAll('*')].filter((el): el is RadioBase => el instanceof RadioBase);
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('focusout', this.#onFocusOut);
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKeydown);
    this.removeEventListener('focusout', this.#onFocusOut);
  }

  /** Focuses the checked radio if it is enabled, else the first enabled one. */
  override focus(options?: FocusOptions): void {
    const radios = this.radios.filter((radio) => !radio.disabled);
    (radios.find((radio) => radio.checked) ?? radios[0])?.focus(options);
  }

  /** The user picked `radio`: check it and fire `input` and `change` if the value changed. */
  #select(radio: RadioBase) {
    if (this.readonly || this.isDisabled || radio.disabled || radio.value === this.value) return;
    this.setUserValue(radio.value);
    this.#sync();
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #onClick = (event: MouseEvent) => {
    const radio = radioOf(event);
    if (radio) this.#select(radio);
  };

  #onKeydown = (event: KeyboardEvent) => {
    const radio = event.key === ' ' && radioOf(event);
    if (!radio) return;
    event.preventDefault(); // no page scroll
    this.#select(radio);
  };

  #onFocusOut = (event: FocusEvent) => {
    if (!this.contains(event.relatedTarget as Node | null)) this.markTouched();
  };

  async #onSlotChange() {
    // Radios that are not defined yet (the autoloader, lazy imports) are synced once they are.
    const pending = [...this.querySelectorAll(':not(:defined)')].map((el) =>
      customElements.whenDefined(el.localName),
    );
    this.#sync();
    if (pending.length) {
      await Promise.all(pending);
      this.#sync();
    }
  }

  /**
   * Checks the radio whose `value` is the group's and unchecks the others, makes it the tab
   * stop, and applies the group's disabled state and error to every radio.
   */
  #sync() {
    let checked: RadioBase | undefined;
    const error = this.showError;
    for (const radio of this.radios) {
      radio.checked = !!this.value && radio.value === this.value && !checked;
      if (radio.checked) checked = radio;
      if (this.isDisabled && !radio.disabled) {
        radio.disabled = true;
        this.#forced.add(radio);
      } else if (!this.isDisabled && this.#forced.delete(radio)) {
        radio.disabled = false;
      }
      radio.toggleAttribute('data-user-invalid', error);
    }
    // The checked radio is the tab stop when it changes, or when the tab stop is gone (all
    // radios were disabled). Otherwise keep it where the arrow keys left it (read-only group).
    const active = this.#roving.active;
    if (checked && !checked.disabled && (checked !== this.#checked || !active || active.disabled)) {
      this.#roving.setActive(checked);
    } else {
      this.#roving.sync();
    }
    this.#checked = checked;
  }

  /** The checked radio's value; nothing is submitted while no radio is checked. */
  protected override formValue(): FormValue {
    return this.value || null;
  }

  /**
   * The browser's message for the hidden radio ("Please select one of these options.") does not
   * fit a labelled group, so a missing value reads `selectOne` from the translations instead ("Select an option.").
   */
  override get validationMessage(): string {
    const validity = this.internals.validity;
    return validity.valueMissing && !validity.customError
      ? (this.#localize?.term('selectOne') ?? en.selectOne)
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
    this.validationTarget = this.renderRoot.querySelector('input');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed); // validity first: #sync marks the radios from showError
    this.#sync();
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasHint = !!this.hint || this.#slots.has('hint');
    return html`
      <div
        role="radiogroup"
        aria-labelledby="label"
        aria-describedby="hint error"
        aria-required=${this.required ? 'true' : nothing}
        aria-readonly=${this.readonly ? 'true' : nothing}
        aria-disabled=${this.isDisabled ? 'true' : nothing}
        aria-invalid=${error ? 'true' : nothing}
      >
        <div part="label" id="label">
          <slot name="label">${this.label}</slot>${
            this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
          }
        </div>
        <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
        <div part="body"><slot @slotchange=${this.#onSlotChange}></slot></div>
        <div part="error" id="error" aria-live="polite">${error}</div>
      </div>
      <input
        type="radio"
        name="required"
        ?required=${this.required}
        .checked=${!!this.value}
        hidden
        aria-hidden="true"
        tabindex="-1"
      />
    `;
  }
}

/**
 * A labelled set of `ui-radio` options of which the user picks exactly one, submitted as one
 * value under `name`. Arrow keys move between the options and check them.
 *
 * @tag ui-radio-group
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr full
 * @model value change
 * @reserve display: block
 * @slot - The `ui-radio` elements, directly or inside layout wrappers.
 * @slot label - Rich group label. Use the `label` attribute for plain text.
 * @slot hint - Help text under the label. Use the `hint` attribute for plain text.
 * @csspart label - The group label.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart body - The box around the radios.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-radio-group-gap - Space between the radios. Defaults to `--ui-space-2` (`--ui-space-4` in a row).
 * @cssstate user-invalid - The group is invalid (required and nothing checked) and the user has left it or tried to submit.
 * @event input - Fires when the user checks a radio. Not fired when `value` is set from code.
 * @event change - Fires when the user checks a radio. Not fired when `value` is set from code.
 */
export class UiRadioGroup extends RadioGroupBase {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    orientation: { reflect: true, useDefault: true },
  };

  /** Stack the radios (`vertical`) or flow them in a row that wraps (`horizontal`). */
  orientation: RadioGroupOrientation = 'vertical';
}
