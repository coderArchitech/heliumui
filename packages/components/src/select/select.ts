import { html, isServer, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { OverlayController } from '@heliumui/core/overlay';
import { RovingTabindexController } from '@heliumui/core/roving-tabindex';
import { TypeaheadController } from '@heliumui/core/typeahead';

import { UiOption } from './option.js';
import { UiOptionGroup } from './option-group.js';
import styles from './select.styles.js';

// The class entry (`@heliumui/ui/select/class`) exports all three classes.
export { UiOption, UiOptionGroup };

/** Control size, shared by every sized component. */
export type SelectSize = 'sm' | 'md' | 'lg';

/**
 * Keyboard support (APG select-only combobox, with focus moving into the open list as TDD §20
 * decides). The list is vertical, so RTL changes nothing. Disabled options are skipped.
 */
export const selectKeyboard = [
  {
    keys: ['Enter', ' ', 'ArrowDown', 'ArrowUp', 'Alt+ArrowDown'],
    action: 'Closed: open the list and focus the selected option, else the first',
  },
  { keys: ['Home'], action: 'Closed: open the list and focus the first option' },
  { keys: ['End'], action: 'Closed: open the list and focus the last option' },
  {
    keys: ['a'],
    action:
      'Closed: type characters to select the next option whose text starts with them, without opening',
  },
  { keys: ['ArrowDown'], action: 'Open: focus the next option (stops at the last)' },
  { keys: ['ArrowUp'], action: 'Open: focus the previous option (stops at the first)' },
  { keys: ['Home'], action: 'Open: focus the first option' },
  { keys: ['End'], action: 'Open: focus the last option' },
  {
    keys: ['a'],
    action: 'Open: type characters to focus the next option whose text starts with them',
  },
  {
    keys: ['Enter', ' ', 'Alt+ArrowUp'],
    action: 'Open: select the focused option, close the list and return focus to the select',
  },
  {
    keys: ['Tab'],
    action: 'Open: select the focused option, close the list and move focus on',
  },
  {
    keys: ['Escape'],
    action: 'Open: close the list without changing the value and return focus to the select',
  },
] as const satisfies KeyboardMap;

/** The option a pointer or key event came from, if any. */
const optionOf = (event: Event) =>
  event.composedPath().find((node): node is UiOption => node instanceof UiOption);

/** Options that keys, typeahead and opening pass over. */
const skip = (option: UiOption) => option.disabled || option.hidden;

/**
 * A button that opens a list of `ui-option` choices, of which the user picks one, submitted
 * as one value under `name`. Options can be grouped with `ui-option-group`; typing selects
 * the option that starts with the typed text.
 *
 * @tag ui-select
 * @status experimental
 * @since 0.1.0
 * @size medium
 * @ssr shell
 * @model value change
 * @reserve display: block; min-block-size: calc(var(--ui-control-height-md) + 1.5rem)
 * @slot - The `ui-option` and `ui-option-group` elements.
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Help text under the field. Use the `hint` attribute for plain text.
 * @csspart label - The label.
 * @csspart control - The button that shows the value and opens the list (role `combobox`).
 * @csspart icon - The chevron in the button.
 * @csspart panel - The list of options (role `listbox`), a popover in the top layer.
 * @csspart hint - The help text. Not rendered when there is none.
 * @csspart error - The validation message, a polite live region.
 * @cssprop --ui-select-radius - Corner radius of the button. Defaults to `--ui-radius-control`.
 * @cssprop --ui-select-height - Minimum block size of the button. Defaults to the size's `--ui-control-height-*`.
 * @cssprop --ui-select-bg - Button background. Defaults to `--ui-color-control-bg`.
 * @cssprop --ui-select-border-color - Button border colour. Defaults to `--ui-color-border-default`.
 * @cssprop --ui-select-panel-max-height - Maximum block size of the list before it scrolls. Defaults to `20rem`.
 * @cssstate open - The list is open.
 * @cssstate user-invalid - The value is invalid (for example required and empty) and the user has left the select or tried to submit.
 * @event input - Fires when the user picks a different option. Not fired when `value` is set from code.
 * @event change - Fires when the user picks a different option. Not fired when `value` is set from code.
 * @fires ui-open - The user opened the list.
 * @fires ui-close - The list closed after a user action. `detail.source` is `select` (an option was picked), `trigger` (the button was activated again) or `light-dismiss` (Escape or a click outside). Cancelable, except for `light-dismiss`.
 */
export class UiSelect extends FormAssociated(UiElement) {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    hint: { reflect: true, useDefault: true },
    placeholder: { reflect: true },
    size: { reflect: true, useDefault: true },
    open: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Visible label. Every select needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the field. The `hint` slot takes rich content. */
  hint = '';

  /** Text shown while no option is selected, for example "Choose a country". Not a substitute for a label. */
  placeholder?: string;

  /** Control size. */
  size: SelectSize = 'md';

  /**
   * Whether the list is open. Setting it from code opens or closes the list without moving
   * focus or firing `ui-open`/`ui-close`.
   */
  open = false;

  /** The hidden native `<select>` whose `required` validity the element mirrors. */
  protected override validationTarget: HTMLSelectElement | null = null;

  readonly #slots = new HasSlotController(this, ['label', 'hint']);
  readonly #overlay = new OverlayController(this, {
    panel: () => this.renderRoot.querySelector<HTMLElement>('[part="panel"]'),
    anchor: () => this.#trigger,
    internals: this.internals,
  });
  readonly #roving = new RovingTabindexController<UiOption>(this, {
    items: () => this.options,
    orientation: 'vertical',
    wrap: false,
    skip,
  });
  readonly #typeahead = new TypeaheadController<UiOption>(this, {
    items: () => this.options,
    current: () => (this.open ? this.#roving.active : this.#selected),
    text: (option) => option.text,
    skip,
    listen: false,
    onMatch: (option) => (this.open ? this.#roving.setActive(option, true) : this.#select(option)),
  });
  /** Re-renders when options are added, removed or relabelled, at any depth. */
  #observer?: MutationObserver;
  /** The list was open when the pointer went down on the button (light dismiss closes it first). */
  #wasOpen = false;

  /** The options, in tree order, grouped ones included. */
  get options(): UiOption[] {
    return [...this.querySelectorAll('*')].filter((el): el is UiOption => el instanceof UiOption);
  }

  /** The option whose value is the select's value, if any. */
  get #selected(): UiOption | undefined {
    return this.options.find((option) => option.value === this.value);
  }

  get #trigger(): HTMLButtonElement | null {
    return this.renderRoot.querySelector('button');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('keydown', this.#onKeydown);
    this.addEventListener('click', this.#onClick);
    this.addEventListener('focusout', this.#onFocusOut);
    this.#observer ??= new MutationObserver(this.#onMutation);
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ['value', 'label', 'disabled', 'hidden'],
    });
    this.#onMutation();
    if (!this.label && !this.#slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this.#onKeydown);
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.#observer?.disconnect();
  }

  /** Opens the list. Fires no event and does not move focus. */
  show(): void {
    this.#overlay.show();
  }

  /** Closes the list. Fires no event. */
  hide(): void {
    this.#overlay.hide();
  }

  #onMutation = () => {
    this.requestUpdate();
    // Options that are not defined yet (the autoloader, lazy imports) are synced once they are.
    const pending = [...this.querySelectorAll(':not(:defined)')].map((el) =>
      customElements.whenDefined(el.localName),
    );
    if (pending.length) void Promise.all(pending).then(() => this.requestUpdate());
  };

  /** The user picked `option`: make it the value and fire `input` and `change` if it changed. */
  #select(option: UiOption) {
    if (this.readonly || this.isDisabled || option.value === this.value) return;
    this.setUserValue(option.value);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Picks `option` from the open list and closes it (focus returns to the button). */
  #pick(option: UiOption) {
    this.#select(option);
    this.#overlay.requestClose('select');
  }

  /** Opens the list (a user action) and focuses an option. */
  #openList(to: 'first' | 'last' | 'selected') {
    if (this.readonly || this.isDisabled) return;
    if (!this.open) {
      this.#trigger?.focus(); // Safari does not focus a clicked button: focus returns here
      this.#overlay.requestShow();
    }
    const options = this.options.filter((option) => !skip(option));
    const selected = this.#selected;
    const target =
      to === 'first'
        ? options[0]
        : to === 'last'
          ? options.at(-1)
          : selected && !skip(selected)
            ? selected
            : options[0];
    if (target) this.#roving.setActive(target, true);
  }

  #onTriggerPointerDown = () => {
    this.#wasOpen = this.open;
  };

  #onTriggerClick = (event: MouseEvent) => {
    // A pointer press on the button while the list is open has already light-dismissed it.
    if (event.detail > 0 && this.#wasOpen) return;
    if (this.open) this.#overlay.requestClose('trigger');
    else this.#openList('selected');
  };

  #onClick = (event: MouseEvent) => {
    const option = optionOf(event);
    if (option && this.open && !skip(option)) this.#pick(option);
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return; // the roving controller moved focus
    if (this.#typeahead.handleKeydown(event)) return;
    const { key } = event;
    const option = optionOf(event);
    if (option) {
      if (!this.open) return;
      if (key === 'Enter' || key === ' ' || key === 'Tab' || (key === 'ArrowUp' && event.altKey)) {
        if (key !== 'Tab') event.preventDefault(); // Tab moves on from the button
        this.#pick(option);
      }
    } else if ([this.#trigger, this].includes(event.composedPath()[0] as never)) {
      // From the button (or the host itself, where synthetic test events are dispatched).
      // Enter and Space click the button, which opens the list.
      const to =
        key === 'Home'
          ? 'first'
          : key === 'End'
            ? 'last'
            : key === 'ArrowDown' || key === 'ArrowUp'
              ? 'selected'
              : undefined;
      if (to) {
        event.preventDefault(); // no page scroll
        this.#openList(to);
      }
    }
  };

  #onFocusOut = (event: FocusEvent) => {
    if (!this.contains(event.relatedTarget as Node | null)) this.markTouched();
  };

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (this.open && this.isDisabled) this.open = false;
  }

  protected override firstUpdated(): void {
    this.validationTarget = this.renderRoot.querySelector('select');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    const selected = this.#selected;
    for (const option of this.options) option.selected = option === selected;
    // While closed, the selected option is where the list opens; while open, keep focus.
    if (!this.open) this.#roving.setActive(selected);
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasLabel = !!this.label || this.#slots.has('label');
    const hasHint = !!this.hint || this.#slots.has('hint');
    const text = isServer ? '' : this.#selected?.text;
    return html`
      <div part="label" id="label" ?hidden=${!hasLabel}>
        <slot name="label">${this.label}</slot>${
          this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }
      </div>
      <button
        part="control"
        id="control"
        type="button"
        role="combobox"
        aria-labelledby="label"
        aria-describedby="hint error"
        aria-haspopup="listbox"
        aria-controls="listbox"
        aria-expanded=${this.open ? 'true' : 'false'}
        aria-required=${this.required ? 'true' : nothing}
        aria-readonly=${this.readonly ? 'true' : nothing}
        aria-invalid=${error ? 'true' : 'false'}
        ?disabled=${this.isDisabled}
        @pointerdown=${this.#onTriggerPointerDown}
        @click=${this.#onTriggerClick}
      >
        <span class="value" ?data-placeholder=${!text}>${text || this.placeholder}</span>
        <svg
          part="icon"
          aria-hidden="true"
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
      <div
        part="panel"
        id="listbox"
        role="listbox"
        aria-labelledby="label"
        popover="auto"
        @mousedown=${(event: Event) => event.preventDefault()}
      >
        <slot></slot>
      </div>
      <select ?required=${this.required} hidden aria-hidden="true" tabindex="-1">
        <option value=${this.value}></option>
      </select>
    `;
  }
}
