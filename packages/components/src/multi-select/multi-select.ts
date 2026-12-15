import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { FormValue, KeyboardMap } from '@heliumui/core';
import { announce } from '@heliumui/core/announce';
import { close } from '@heliumui/core/icons';

import { ComboboxBase, type ComboboxOption } from '../combobox/combobox-base.js';
import baseStyles from '../combobox/combobox-base.styles.js';
import styles from './multi-select.styles.js';

export {
  LOAD_DEBOUNCE,
  VIRTUALIZE_AFTER,
  type ComboboxLoader,
  type ComboboxOption,
  type ComboboxSize,
} from '../combobox/combobox-base.js';

/**
 * Keyboard support: the editable combobox's keys (APG combobox with a listbox popup), with
 * Enter toggling the active option and leaving the list open, and Backspace in an empty field
 * removing the last chip. Focus stays in the text input; the chips' remove buttons are for
 * pointers and screen-reader browse mode (`tabindex="-1"`), so the field is one tab stop. The
 * list is vertical, so RTL changes nothing.
 */
export const multiSelectKeyboard = [
  {
    keys: ['ArrowDown'],
    action:
      'Closed: open the list on the first selected option, else the first. Open: activate the next option (stops at the last)',
  },
  {
    keys: ['ArrowUp'],
    action:
      'Closed: open the list on the last option. Open: activate the previous option (stops at the first)',
  },
  { keys: ['Alt+ArrowDown'], action: 'Open the list without activating an option' },
  { keys: ['Alt+ArrowUp'], action: 'Close the list' },
  {
    keys: ['Enter'],
    action: 'Select or deselect the active option; the list stays open and the typed text clears',
  },
  {
    keys: ['Escape'],
    action: 'Open: close the list. Closed: clear the typed text (the selection stays)',
  },
  { keys: ['Backspace'], action: 'In an empty field: remove the last chip (deselect its value)' },
  {
    keys: ['a'],
    action: 'Type to filter the options and open the list; the first match becomes active',
  },
] as const satisfies KeyboardMap;

/**
 * A text field for picking several values from a list: typing filters the options (or loads
 * them with `loadOptions`), picking one adds it as a chip in the field, and the form gets one
 * entry per selected value under `name`.
 *
 * @tag ui-multi-select
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size complex
 * @ssr shell
 * @model values change
 * @keyboard multiSelectKeyboard
 * @reserve display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @csspart label - The `<label>`.
 * @csspart field - The box around the chips, the text input and the chevron.
 * @csspart control - The native text `<input>` (role `combobox`).
 * @csspart panel - The popover in the top layer that holds the list (role `listbox`, multi-selectable) and the loading or "No results" status.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-multi-select-radius - Corner radius of the field. Defaults to `--ui-radius-control`.
 * @cssprop --ui-multi-select-height - Minimum block size of the field. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-multi-select-bg - Field background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-multi-select-border-color - Field border colour. Defaults to `--ui-color-border-default`.
 * @cssprop --ui-multi-select-panel-max-height - Maximum block size of the list before it scrolls. Defaults to `20rem`.
 * @cssprop --ui-multi-select-chip-bg - Chip background. Defaults to `--ui-color-surface-sunken`.
 * @cssstate open - The list is open.
 * @cssstate user-invalid - The value is invalid (for example required and nothing selected) and the user has left the field or tried to submit.
 * @event input - Fires when the user selects or deselects an option, or removes a chip. Not fired when `values` is set from code.
 * @event change - Fires with `input`, for the same user actions. Not fired when `values` is set from code.
 * @fires ui-open - The user opened the list (typing, the arrow keys or a click).
 * @fires ui-close - The list closed after a user action. `detail.source` is `escape`, `trigger` (a click on the field or Alt+ArrowUp), `blur` (focus left) or `light-dismiss` (a click outside). Cancelable, except for `light-dismiss`. Picking an option keeps the list open.
 */
export class UiMultiSelect extends ComboboxBase {
  static override styles = [UiElement.baseStyles, baseStyles, styles];

  static override properties: PropertyDeclarations = {
    values: { attribute: false, noAccessor: true },
    defaultValues: { attribute: false },
  };

  /**
   * The values `form.reset()` restores. Arrays are properties only; set it from script (or a
   * framework binding) to start with a selection that a reset returns to.
   */
  defaultValues: readonly string[] = [];

  /** The hidden `<input>` whose `required` validity stands for the element's. */
  protected override validationTarget: HTMLInputElement | null = null;

  #values: string[] = [];
  #selected = new Set<string>();
  /** The selection was set by a user action or `values`, so `defaultValues` no longer applies. */
  #dirty = false;
  /** After a pick that cleared the typed text: the option to keep active in the full list. */
  #keep?: string;

  /**
   * The selected values, in the order they were picked. Setting it replaces the selection and
   * fires no events; the array is copied, and the getter returns a new array after each change.
   */
  get values(): string[] {
    return this.#values;
  }
  set values(values: readonly string[] | null | undefined) {
    this.#dirty = true;
    this.#set(values ?? []);
  }

  #set(values: readonly string[]) {
    const old = this.#values;
    if (values.length === old.length && values.every((v, i) => v === old[i])) return;
    this.#values = [...new Set(values)];
    this.#selected = new Set(this.#values);
    this.requestUpdate('values', old);
  }

  protected override get text(): string {
    return '';
  }

  /**
   * Focuses the text input. With `delegatesFocus` alone, focus would go to the first chip's
   * remove button, the first focusable element in the shadow root.
   */
  override focus(options?: FocusOptions): void {
    const input = this.renderRoot.querySelector<HTMLInputElement>('#control');
    if (input) input.focus(options);
    else super.focus(options);
  }

  protected override get multiple(): boolean {
    return true;
  }

  protected override isSelected(option: ComboboxOption): boolean {
    return this.#selected.has(option.value);
  }

  /** Changes the selection from a user action and fires `input` and `change`. */
  #user(values: string[]) {
    this.#dirty = true;
    this.#set(values);
    this.fire('input');
    this.fire('change');
  }

  /** Toggles `option`; the list stays open for the next pick. */
  protected override pick(option: ComboboxOption): void {
    const { value } = option;
    if (this.query) {
      this.query = undefined;
      this.#keep = value;
    }
    this.#user(
      this.#selected.has(value)
        ? this.#values.filter((v) => v !== value)
        : [...this.#values, value],
    );
  }

  /** Removes `value` from a user action (Backspace or a chip's button). */
  #remove(value: string) {
    if (this.locked) return;
    this.#user(this.#values.filter((v) => v !== value));
    announce(this.localize.term('selectedCount', this.#values.length));
  }

  protected override keydown(event: KeyboardEvent): void {
    const input = event.target as HTMLInputElement;
    // Not on auto-repeat, so holding Backspace to erase text stops at the first chip.
    if (event.key === 'Backspace' && !input.value && this.#values.length && !event.repeat) {
      event.preventDefault();
      this.#remove(this.#values.at(-1)!);
    }
  }

  protected override clear(): boolean {
    if (!this.query) return false;
    this.query = undefined;
    this.requestUpdate();
    return true;
  }

  protected override formValue(): FormValue {
    if (!this.name) return null;
    const data = new FormData();
    for (const value of this.#values) data.append(this.name, value);
    return data;
  }

  protected override formState(): FormValue {
    return JSON.stringify(this.#values);
  }

  /** @internal */
  override formResetCallback(): void {
    super.formResetCallback();
    this.query = undefined;
    this.#dirty = false;
    this.#set(this.defaultValues);
  }

  /** @internal */
  override formStateRestoreCallback(state: FormValue): void {
    if (typeof state === 'string' && state.startsWith('[')) {
      this.values = JSON.parse(state) as string[];
    }
  }

  /**
   * The browser's message for the hidden input would ask to fill in a field, so a missing value
   * reads `selectAtLeastOne` from the translations instead ("Select at least one option.").
   */
  override get validationMessage(): string {
    const validity = this.internals.validity;
    return validity.valueMissing && !validity.customError
      ? this.localize.term('selectAtLeastOne')
      : super.validationMessage;
  }

  protected override updateValidity(): void {
    super.updateValidity();
    const validity = this.internals.validity;
    if (validity.valueMissing && !validity.customError) {
      this.internals.setValidity(
        validity,
        this.validationMessage,
        this.validationTarget ?? undefined,
      );
    }
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (changed.has('defaultValues') && !this.#dirty) this.#set(this.defaultValues);
    super.willUpdate(changed);
    const keep = this.#keep;
    this.#keep = undefined;
    if (keep !== undefined && this.open) {
      this.activate(this.items.findIndex((o) => o.value === keep));
    }
  }

  protected override updated(changed: PropertyValues): void {
    // Before `super.updated()`, which reads the hidden input's validity.
    if (this.validationTarget) this.validationTarget.value = this.#values.length ? '1' : '';
    if (changed.has('values') || changed.has('name')) this.updateFormValue();
    super.updated(changed);
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('.validation');
  }

  protected override renderTokens() {
    const locked = this.locked;
    const remove = this.localize.term('remove');
    return this.#values.map((value) => {
      const label = this.labelOf(value) ?? value;
      // A press on a chip would focus its button (delegatesFocus); the host's click handler
      // focuses the input instead.
      // aria-disabled: a disabled field's chips are inactive, like its native input (WCAG 1.4.3).
      return html`<span
        class="chip"
        aria-disabled=${this.isDisabled ? 'true' : nothing}
        @mousedown=${(event: Event) => event.preventDefault()}
        ><span class="chip-text">${label}</span>${
          locked
            ? nothing
            : html`<button
                type="button"
                tabindex="-1"
                aria-label="${remove} ${label}"
                @click=${() => this.#remove(value)}
              >
                ${close()}
              </button>`
        }</span
      >`;
    });
  }

  protected override renderValidation() {
    const count = this.#values.length;
    return html`<input
        class="validation"
        hidden
        aria-hidden="true"
        tabindex="-1"
        ?required=${this.required}
      /><span id="count" hidden>${count ? this.localize.term('selectedCount', count) : ''}</span>`;
  }
}
