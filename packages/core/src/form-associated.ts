/**
 * `FormAssociated` mixin and `focusFirstInvalid()` helper (TDD §10).
 *
 * Makes a `UiElement` subclass a form-associated custom element backed by `ElementInternals`:
 * its value appears in `FormData`, `form.reset()` restores it, browser restore and autofill
 * work, a disabled `<fieldset>` disables it, and constraint validation blocks submission.
 *
 * @module
 */
import type { PropertyDeclarations, PropertyValues } from 'lit';
import type { UiElement } from './ui-element.js';

/** A native control whose `ValidityState` a form-associated element can mirror. */
export type ValidationTarget = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** What `setFormValue()` accepts (TDD §10 "Form value by component"). */
export type FormValue = string | File | FormData | null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AbstractConstructor<T = object> = abstract new (...args: any[]) => T;

/**
 * Instance side of {@link FormAssociated}, written as a declared class so the protected
 * members survive declaration emit (a mixin's anonymous class cannot export them).
 */
export declare abstract class FormAssociatedElement {
  /** Marks the class as form-associated for the custom element registry. */
  static readonly formAssociated: true;
  /** The element's `ElementInternals`. Subclasses use it for roles, states and validity. */
  protected readonly internals: ElementInternals;
  /** Form field name. Reflected, because forms read the `name` attribute. */
  name: string;
  /** Current value. Setting it from code marks the value dirty, as on native inputs. */
  value: string;
  /** Initial value, from the `value` attribute. `form.reset()` restores it. */
  defaultValue: string;
  /** Disables the control. A disabled ancestor `<fieldset>` disables it too. */
  disabled: boolean;
  /** The value must not be empty to submit. */
  required: boolean;
  /** The value cannot be edited. Read-only controls are barred from constraint validation. */
  readonly: boolean;
  /** The associated `<form>`, or `null`. */
  readonly form: HTMLFormElement | null;
  /** The control's validity state. */
  readonly validity: ValidityState;
  /** The browser's (or the custom) validation message. Empty when valid. */
  readonly validationMessage: string;
  /** Whether the control takes part in constraint validation. */
  readonly willValidate: boolean;
  /** Returns `true` when valid; fires `invalid` otherwise. */
  checkValidity(): boolean;
  /** Like `checkValidity()`. The error shows inline; the native bubble is suppressed. */
  reportValidity(): boolean;
  /** Sets a custom error. An empty string clears it. */
  setCustomValidity(message: string): void;
  /**
   * Inner native control whose `ValidityState` is mirrored. Components without one leave it
   * undefined and override `updateValidity()`.
   */
  protected readonly validationTarget?: ValidationTarget | null;
  /** `true` once the user has interacted (blur) or tried to submit, and the value is invalid. */
  protected readonly showError: boolean;
  /**
   * `true` when the control is disabled by its own `disabled` property or by a disabled
   * ancestor `<fieldset>`. Render the inner control's `disabled` from this.
   */
  protected readonly isDisabled: boolean;
  /** Marks the control as touched (call on blur) and re-renders, so errors may show. */
  protected markTouched: () => void;
  /** Sets the value from a user edit. Call from `input` handlers. */
  protected setUserValue(value: string): void;
  /** Value passed to `setFormValue()`. Override for non-string values (checkbox, multi-select). */
  protected formValue(): FormValue;
  /** State passed to `setFormValue()` for browser restore. Defaults to `value`. */
  protected formState(): FormValue;
  /** Pushes `formValue()` and `formState()` to the form. Call when they change. */
  protected updateFormValue(): void;
  /** Recomputes validity from the custom error and the validation target. */
  protected updateValidity(): void;
  formResetCallback(): void;
  formDisabledCallback(disabled: boolean): void;
  formStateRestoreCallback(state: FormValue, reason: 'restore' | 'autocomplete'): void;
}

/** Return type of {@link FormAssociated}: the base class plus the form behaviour. */
export type FormAssociatedConstructor<B extends AbstractConstructor<UiElement>> = B &
  AbstractConstructor<FormAssociatedElement> & { readonly formAssociated: true };

/**
 * Adds form association to a `UiElement` subclass (TDD §10).
 *
 * - The value is submitted under `name`; `form.reset()` restores `defaultValue` (the `value`
 *   attribute); `formStateRestoreCallback` restores it on back/forward.
 * - Validity mirrors `validationTarget` (the inner native control), unless
 *   `setCustomValidity()` set a custom error.
 * - The `invalid` event is cancelled so the native bubble never shows; the component renders
 *   `validationMessage` inline when `showError` is true.
 * - The `user-invalid` custom state and the `data-user-invalid` attribute turn on only after
 *   the user blurs the control (`markTouched`) or tries to submit, never on first render.
 * - Setting `value` from code fires no events.
 *
 * ```ts
 * export class UiInput extends FormAssociated(UiElement) {
 *   @query('input') protected validationTarget!: HTMLInputElement;
 *   #onInput() { this.setUserValue(this.validationTarget.value); }
 * }
 * ```
 *
 * @param Base - `UiElement` or a subclass.
 * @returns An abstract class to extend.
 */
export const FormAssociated = <B extends AbstractConstructor<UiElement>>(
  Base: B,
): FormAssociatedConstructor<B> => {
  abstract class FormElement extends Base {
    static readonly formAssociated = true;

    // `static properties` rather than decorators, so the build emits no decorator helper.
    // Lit merges these with the base class's and subclasses' declarations.
    static properties: PropertyDeclarations = {
      name: { reflect: true, converter: { toAttribute: (v: string) => v || null } },
      value: { attribute: false, noAccessor: true }, // own accessor below
      defaultValue: { attribute: 'value' },
      disabled: { type: Boolean, reflect: true },
      required: { type: Boolean, reflect: true },
      readonly: { type: Boolean, reflect: true },
      formDisabled: { state: true },
    };

    protected readonly internals: ElementInternals = this.attachInternals();
    name = '';
    defaultValue = '';
    disabled = false;
    required = false;
    readonly = false;
    /** Disabled state from `formDisabledCallback` (own attribute or a disabled fieldset). */
    private formDisabled = false;

    protected readonly validationTarget?: ValidationTarget | null;

    #value = '';
    #dirty = false;
    #touched = false;
    #customError = '';
    #synced = false;
    /** The inline error last synced (`false` when hidden), to re-render when it changes. */
    #error: string | false = false;

    get value(): string {
      return this.#value;
    }
    set value(value: string) {
      this.#dirty = true;
      this.#setValue(value);
    }

    #setValue(value: string) {
      const old = this.#value;
      this.#value = value;
      this.requestUpdate('value', old);
    }

    get form() {
      return this.internals.form;
    }
    get validity() {
      return this.internals.validity;
    }
    get validationMessage() {
      return this.internals.validationMessage;
    }
    get willValidate() {
      return this.internals.willValidate;
    }
    checkValidity() {
      return this.internals.checkValidity();
    }
    reportValidity() {
      return this.internals.reportValidity();
    }
    setCustomValidity(message: string) {
      this.#customError = message;
      this.updateValidity();
    }

    protected get showError() {
      return this.#touched && !this.internals.validity.valid;
    }

    protected get isDisabled() {
      return this.disabled || this.formDisabled;
    }

    protected markTouched = () => {
      this.#touched = true;
      this.#syncUserInvalid(); // re-renders if the inline error now shows
    };

    protected setUserValue(value: string) {
      this.value = value;
    }

    protected formValue(): FormValue {
      return this.value;
    }

    protected formState(): FormValue {
      return this.value;
    }

    protected updateFormValue() {
      this.internals.setFormValue(this.formValue(), this.formState());
    }

    override connectedCallback() {
      super.connectedCallback();
      // Fired by form.requestSubmit(), checkValidity() and reportValidity() when invalid.
      this.addEventListener('invalid', this.#onInvalid);
    }

    override disconnectedCallback() {
      super.disconnectedCallback();
      this.removeEventListener('invalid', this.#onInvalid);
    }

    protected override willUpdate(changed: PropertyValues) {
      super.willUpdate(changed);
      if (changed.has('defaultValue') && !this.#dirty) this.#setValue(this.defaultValue);
    }

    protected override updated(changed: PropertyValues) {
      super.updated(changed);
      if (!this.#synced || changed.has('value')) {
        this.#synced = true;
        this.updateFormValue();
      }
      this.updateValidity();
    }

    protected updateValidity() {
      const target = this.validationTarget ?? undefined;
      if (this.#customError) {
        this.internals.setValidity({ customError: true }, this.#customError, target);
      } else if (target && !target.validity.valid) {
        this.internals.setValidity(copyFlags(target.validity), target.validationMessage, target);
      } else {
        this.internals.setValidity({});
      }
      this.#syncUserInvalid();
    }

    /**
     * Syncs the `user-invalid` state, and re-renders at once when the inline error changed.
     * Validity is read from the inner control after `render()`, so a value that became valid
     * (or a new message) would otherwise stay on screen until the next update, e.g. blur, and
     * its removal would shift the layout under the user's next click. The re-render is flushed
     * synchronously (`performUpdate()`), so `updateComplete` already includes it.
     */
    #syncUserInvalid() {
      const on = this.showError;
      const error = on && this.validationMessage;
      this.internals.states[on ? 'add' : 'delete']('user-invalid');
      this.toggleAttribute('data-user-invalid', on);
      if (error !== this.#error) {
        this.#error = error;
        this.requestUpdate();
        this.performUpdate();
      }
    }

    formResetCallback() {
      this.#dirty = false;
      this.#touched = false;
      this.#setValue(this.defaultValue);
      this.#syncUserInvalid();
    }

    formDisabledCallback(disabled: boolean) {
      this.formDisabled = disabled;
    }

    formStateRestoreCallback(state: FormValue) {
      if (typeof state === 'string') this.value = state;
    }

    #onInvalid = (event: Event) => {
      event.preventDefault(); // no native bubble; the error renders inline
      this.markTouched();
    };
  }
  return FormElement as unknown as FormAssociatedConstructor<B>;
};

const FLAGS = [
  'badInput',
  'customError',
  'patternMismatch',
  'rangeOverflow',
  'rangeUnderflow',
  'stepMismatch',
  'tooLong',
  'tooShort',
  'typeMismatch',
  'valueMissing',
] as const;

/** Copies a `ValidityState` into a plain `ValidityStateFlags` object. */
function copyFlags(validity: ValidityState): ValidityStateFlags {
  const flags: ValidityStateFlags = {};
  for (const flag of FLAGS) if (validity[flag]) flags[flag] = true;
  return flags;
}

/** An element in `form.elements` that may take part in constraint validation. */
type Validatable = Element & {
  validity?: ValidityState;
  willValidate?: boolean;
  focus?: (options?: FocusOptions) => void;
};

/**
 * Focuses the first invalid control of `form`, in tree order, and returns it. Covers native
 * controls and form-associated custom elements. `ui-button` calls it after a failed submit,
 * because cancelling `invalid` (to show inline errors) also stops the browser from focusing.
 *
 * ```ts
 * if (!form.checkValidity()) focusFirstInvalid(form);
 * ```
 *
 * @param form - The form to search.
 * @returns The focused control, or `null` if every control is valid.
 */
export function focusFirstInvalid(form: HTMLFormElement): HTMLElement | null {
  for (const el of form.elements as unknown as Iterable<Validatable>) {
    if (el.willValidate && el.validity && !el.validity.valid) {
      (el as HTMLElement).focus();
      return el as HTMLElement;
    }
  }
  return null;
}
