/**
 * The form field shared by `ui-date-picker` and `ui-date-range-picker` (TDD §10, §11, §20):
 * a text input that takes typed dates in the locale's order, a button that opens the calendar
 * in a `popover="auto"` panel anchored to the field, and the label, hint and inline error.
 * Subclasses decide how text is read and written, which calendar the panel shows and how the
 * value is validated and submitted.
 *
 * @module
 */
import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { formatDate, parseISODate, toISODate, today, type PlainDate } from '@heliumui/core/date';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { LocalizeController } from '@heliumui/core/localize';
import { OverlayController } from '@heliumui/core/overlay';

import type { CalendarView } from '../calendar/calendar-view.js';

/** Control size, shared by every sized component. */
export type DateFieldSize = 'sm' | 'md' | 'lg';

/**
 * The locale's numeric date pattern with letters, for the default placeholder:
 * `MM/DD/YYYY` (`en-US`), `DD.MM.YYYY` (`de`), `YYYY/MM/DD` (`ja`).
 */
export const datePattern = (locale: string): string =>
  formatDate({ year: 2033, month: 11, day: 22 }, locale)
    .replace('2033', 'YYYY')
    .replace('11', 'MM')
    .replace('22', 'DD');

/**
 * Base class of the date fields. Not registered as an element.
 */
export abstract class DateField extends FormAssociated(UiElement) {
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
    min: { reflect: true },
    max: { reflect: true },
    firstDayOfWeek: { type: Number, attribute: 'first-day-of-week', reflect: true },
    isDateDisabled: { attribute: false },
    open: { type: Boolean, reflect: true, useDefault: true },
  };

  /** Visible label. Every date field needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the field. The `hint` slot takes rich content. */
  hint = '';

  /** Text shown while the field is empty. Defaults to the locale's pattern, for example `MM/DD/YYYY`. */
  placeholder?: string;

  /** Control size. */
  size: DateFieldSize = 'md';

  /** The earliest date allowed, as an ISO 8601 date. Earlier dates are invalid and cannot be picked. */
  min?: string;

  /** The latest date allowed, as an ISO 8601 date. Later dates are invalid and cannot be picked. */
  max?: string;

  /** First day of the week in the calendar, `0` (Sunday) to `6` (Saturday). Defaults to the locale's. */
  firstDayOfWeek?: number;

  /**
   * Returns `true` for dates that cannot be chosen, for example weekends or holidays. Called
   * with an ISO 8601 date. Such dates cannot be picked in the calendar and are invalid when typed.
   */
  isDateDisabled?: (date: string) => boolean;

  /**
   * Whether the calendar is open. Setting it from code opens or closes it without moving
   * focus or firing `ui-open`/`ui-close`.
   */
  open = false;

  protected readonly localize = new LocalizeController(this);
  protected readonly slots = new HasSlotController(this, ['label', 'hint']);
  protected readonly overlay = new OverlayController(this, {
    panel: () => this.renderRoot.querySelector<HTMLElement>('[part="panel"]'),
    anchor: () => this.renderRoot.querySelector('[part="field"]'),
    internals: this.internals,
  });

  /** The calendar in the panel. */
  protected abstract readonly view: CalendarView;

  /** Text typed but not read yet (until Enter or blur), or `undefined` to show the value. */
  protected draft?: string;

  /** The last commit could not read the text as a date. */
  protected badInput = false;

  /** The calendar was open when the pointer went down on the button (light dismiss closes it first). */
  #wasOpen = false;

  /** The value the user last committed, to tell it apart from a value set from code. */
  #committed?: string;

  /** The text shown for the current value. */
  protected abstract textOf(value: string): string;

  /**
   * Reads `text` and returns the new value: an ISO string, `''` for empty text, or `undefined`
   * when the text is not a valid date.
   */
  protected abstract read(text: string): string | undefined;

  /** The day the calendar opens on (the value's, else today), as a plain date. */
  protected abstract get startDay(): PlainDate | undefined;

  /** The hidden native inputs the element mirrors validity from. */
  protected abstract renderValidation(): unknown;

  protected get minDate() {
    return parseISODate(this.min);
  }

  protected get maxDate() {
    return parseISODate(this.max);
  }

  /** Is `date` outside `min`/`max` or rejected by `isDateDisabled`? */
  protected unavailable = (date: PlainDate) => !!this.isDateDisabled?.(toISODate(date));

  get #input(): HTMLInputElement | null {
    return this.renderRoot.querySelector('#control');
  }

  get #locked() {
    return this.isDisabled || this.readonly;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('focusout', this.#onFocusOut);
    if (!this.label && !this.slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('focusout', this.#onFocusOut);
  }

  /** Opens the calendar. Fires no event and does not move focus. */
  show(): void {
    this.overlay.show();
  }

  /** Closes the calendar. Fires no event. */
  hide(): void {
    this.overlay.hide();
  }

  /** Sets the value from a user action and fires `input` and `change` if it changed. */
  protected commit(value: string) {
    this.draft = undefined;
    this.#committed = value;
    if (value === this.value) return this.requestUpdate();
    this.setUserValue(value);
    this.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  /** Reads the typed text (Enter or blur after an edit). */
  #commitText() {
    if (this.draft === undefined) return;
    const value = this.read(this.draft);
    this.badInput = value === undefined;
    if (this.badInput) {
      const draft = this.draft;
      this.commit('');
      this.draft = draft; // keep the text so the user can correct it
    } else this.commit(value!);
  }

  override formResetCallback(): void {
    this.draft = undefined;
    this.badInput = false;
    super.formResetCallback();
    this.requestUpdate();
  }

  /** Opens the calendar from a user action and focuses its day. */
  protected openCalendar() {
    if (this.#locked) return;
    this.overlay.requestShow();
    this.view.goTo(this.startDay ?? today(), true);
  }

  #onInput = (event: Event) => {
    // The value changes when the text is read, not per keystroke: keep the native, composed
    // `input` inside (the element fires its own on commit).
    event.stopPropagation();
    this.draft = (event.target as HTMLInputElement).value;
    // Show the typed month if the calendar opens; focus stays in the field.
    const value = this.read(this.draft);
    const day = value && parseISODate(value.slice(0, 10));
    if (day) this.view.goTo(day);
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.defaultPrevented) return;
    if (event.key === 'Enter') this.#commitText();
    else if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.#commitText();
      this.openCalendar();
    }
  };

  #onTriggerPointerDown = () => {
    this.#wasOpen = this.open;
  };

  #onTriggerClick = (event: MouseEvent) => {
    // A pointer press on the button while open has already light-dismissed the calendar.
    if (event.detail > 0 && this.#wasOpen) return;
    if (this.open) this.overlay.requestClose('trigger');
    else this.openCalendar();
  };

  #onFocusOut = (event: FocusEvent) => {
    const to = event.relatedTarget as Node | null;
    if (to === this || this.contains(to)) return; // within the field, the panel or slotted content
    this.markTouched();
    if (this.open) this.overlay.requestClose('blur');
  };

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (this.open && this.#locked) this.open = false;
    if (changed.has('value')) {
      // A value from code (or a reset) replaces typed text, as on a native input.
      if (this.value !== this.#committed) {
        this.draft = undefined;
        this.badInput = false;
      }
      this.#committed = undefined;
      const day = this.startDay;
      if (day) this.view.goTo(day);
    }
  }

  protected override updated(changed: PropertyValues): void {
    // The text is written here, not bound, and only when it differs, so the caret stays put
    // (as in ui-input). It runs before `super.updated()`, which reads validity.
    const input = this.#input;
    const text = this.draft ?? this.textOf(this.value);
    if (input && input.value !== text) input.value = text;
    super.updated(changed);
  }

  /** The panel's content: the calendar, plus anything a subclass adds. */
  protected renderPanel(): unknown {
    return html`<div class="months">${this.view.render()}</div>`;
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasLabel = !!this.label || this.slots.has('label');
    const hasHint = !!this.hint || this.slots.has('hint');
    const chooseDate = this.localize.term('chooseDate');
    return html`
      <label part="label" for="control" ?hidden=${!hasLabel}
        ><slot name="label">${this.label}</slot>${
          this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }</label
      >
      <div part="field">
        <input
          part="control"
          id="control"
          type="text"
          autocomplete="off"
          spellcheck="false"
          placeholder=${this.placeholder ?? this.pattern()}
          aria-describedby="hint error"
          aria-invalid=${error ? 'true' : 'false'}
          aria-required=${this.required ? 'true' : nothing}
          ?disabled=${this.isDisabled}
          ?readonly=${this.readonly}
          @input=${this.#onInput}
          @change=${this.#commitText}
          @keydown=${this.#onKeydown}
          @blur=${this.markTouched}
        />
        <button
          class="toggle"
          type="button"
          aria-label=${chooseDate}
          aria-haspopup="dialog"
          aria-controls="panel"
          aria-expanded=${this.open ? 'true' : 'false'}
          ?disabled=${this.#locked}
          @pointerdown=${this.#onTriggerPointerDown}
          @click=${this.#onTriggerClick}
        >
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
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
          </svg>
        </button>
      </div>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
      <div part="panel" id="panel" popover="auto" role="dialog" aria-label=${chooseDate}>
        ${this.renderPanel()}
      </div>
      ${this.renderValidation()}
    `;
  }

  /** The default placeholder: the locale's pattern, for example `MM/DD/YYYY`. */
  protected pattern(): string {
    return datePattern(this.localize.lang);
  }

  /** `date` formatted for the field, in the locale's numeric pattern. */
  protected format(date: PlainDate) {
    return formatDate(date, this.localize.lang);
  }
}
