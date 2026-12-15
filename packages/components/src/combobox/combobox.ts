import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { ComboboxBase, type ComboboxOption } from './combobox-base.js';
import baseStyles from './combobox-base.styles.js';
import styles from './combobox.styles.js';

export {
  LOAD_DEBOUNCE,
  VIRTUALIZE_AFTER,
  type ComboboxLoader,
  type ComboboxOption,
  type ComboboxSize,
} from './combobox-base.js';

/**
 * Keyboard support (APG combobox with a listbox popup and list autocomplete). Focus stays in
 * the text input; the active option is its `aria-activedescendant`. The list is vertical, so
 * RTL changes nothing. Home, End and the other editing keys move the caret, as in any text field.
 */
export const comboboxKeyboard = [
  {
    keys: ['ArrowDown'],
    action:
      'Closed: open the list on the selected option, else the first. Open: activate the next option (stops at the last)',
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
    action:
      'Pick the active option and close the list. With `free-text` and no active option, commit the typed text',
  },
  {
    keys: ['Escape'],
    action: 'Open: close the list and keep the value. Closed: clear the field and the value',
  },
  {
    keys: ['a'],
    action:
      'Type to filter the options and open the list; the first match becomes active (not with `free-text`)',
  },
] as const satisfies KeyboardMap;

/**
 * A text field with a list of suggestions: typing filters the options (or loads them with
 * `loadOptions`), and the user picks one, submitted as one value under `name`. With
 * `free-text`, any typed text is a value too. Long lists render only the rows in view.
 *
 * @tag ui-combobox
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size complex
 * @ssr shell
 * @model value input
 * @keyboard comboboxKeyboard
 * @reserve display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @csspart label - The `<label>`.
 * @csspart field - The box around the text input and the chevron.
 * @csspart control - The native text `<input>` (role `combobox`).
 * @csspart panel - The popover in the top layer that holds the list (role `listbox`) and the loading or "No results" status.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-combobox-radius - Corner radius of the field. Defaults to `--ui-radius-control`.
 * @cssprop --ui-combobox-height - Minimum block size of the field. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-combobox-bg - Field background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-combobox-border-color - Field border colour. Defaults to `--ui-color-border-default`.
 * @cssprop --ui-combobox-panel-max-height - Maximum block size of the list before it scrolls. Defaults to `20rem`.
 * @cssstate open - The list is open.
 * @cssstate user-invalid - The value is invalid (for example required and empty) and the user has left the field or tried to submit.
 * @event input - Fires when the user picks a different option or clears the field; with `free-text`, also on each edit of the text. Not fired when `value` is set from code.
 * @event change - Fires when the user commits a different value: picks an option, clears the field, or (with `free-text`) presses Enter or leaves the field after typing. Not fired when `value` is set from code.
 * @fires ui-open - The user opened the list (typing, the arrow keys or a click).
 * @fires ui-close - The list closed after a user action. `detail.source` is `select` (an option was picked), `escape`, `trigger` (a click on the field or Alt+ArrowUp), `blur` (focus left) or `light-dismiss` (a click outside). Cancelable, except for `light-dismiss`.
 */
export class UiCombobox extends ComboboxBase {
  static override styles = [UiElement.baseStyles, baseStyles, styles];

  static override properties: PropertyDeclarations = {
    freeText: { type: Boolean, attribute: 'free-text', reflect: true, useDefault: true },
  };

  /**
   * Accepts typed text that matches no option as the value. Without it, the value is always an
   * option's value, and leaving the field restores the picked option's label.
   */
  freeText = false;

  /** The hidden `<input>` whose `required` validity the element mirrors. */
  protected override validationTarget: HTMLInputElement | null = null;

  /** The value at the last `change` (or set from code), to fire `change` only for a new one. */
  #changed = '';
  /** The value is being set by a user action, not from code. */
  #own = false;

  /** The picked option's label, else the value itself (free text, or a value with no known option). */
  protected override get text(): string {
    return this.labelOf(this.value) ?? this.value;
  }

  protected override get autoActive(): boolean {
    return !this.freeText;
  }

  protected override isSelected(option: ComboboxOption): boolean {
    return option.value === this.value;
  }

  /** Sets the value from a user action; fires `input` if it changed. */
  #set(value: string) {
    if (value === this.value) return;
    this.#own = true;
    this.setUserValue(value);
    this.fire('input');
  }

  /** Fires `change` if the value differs from the last committed one. */
  #commit() {
    if (this.value === this.#changed) return;
    this.#changed = this.value;
    this.fire('change');
  }

  protected override pick(option: ComboboxOption): void {
    this.query = undefined;
    this.#set(option.value);
    this.#commit();
    this.overlay.requestClose('select');
    this.requestUpdate();
  }

  protected override typed(event: Event): void {
    if (!this.freeText) return super.typed(event);
    // The text is the value: the native, composed `input` reaches listeners as is.
    this.#own = true;
    this.setUserValue(this.query!);
  }

  protected override keydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && this.freeText) {
      this.query = undefined;
      this.#commit();
      this.requestUpdate();
    }
  }

  protected override left(): void {
    // Without free text, empty text clears the value and other text gives way to the label.
    if (!this.freeText && this.query?.trim() === '') this.#set('');
    super.left();
    this.#commit();
  }

  protected override clear(): boolean {
    if (!this.value && !this.query) return false;
    this.query = undefined;
    this.#set('');
    this.#commit();
    this.requestUpdate();
    return true;
  }

  /** @internal */
  override formResetCallback(): void {
    this.query = undefined;
    super.formResetCallback();
  }

  protected override willUpdate(changed: PropertyValues): void {
    // A value from code (or a reset) replaces typed text, as on a native input.
    if ((changed.has('value') || changed.has('defaultValue')) && !this.#own) this.query = undefined;
    super.willUpdate(changed);
  }

  protected override updated(changed: PropertyValues): void {
    // After `super.willUpdate()` has applied the `value` attribute: a value not set by the
    // user is the new baseline for `change`.
    if (changed.has('value')) {
      if (!this.#own) this.#changed = this.value;
      this.#own = false;
    }
    super.updated(changed);
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('.validation');
  }

  protected override renderValidation() {
    return html`<input
      class="validation"
      hidden
      aria-hidden="true"
      tabindex="-1"
      ?required=${this.required}
      .value=${this.value}
    />`;
  }
}
