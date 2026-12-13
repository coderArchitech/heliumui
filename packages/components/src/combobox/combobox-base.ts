/**
 * The editable combobox shared by `ui-combobox` and `ui-multi-select` (TDD §10, §11, §12, §20):
 * a text input with `role="combobox"` that filters a data-driven list of options rendered in
 * the component's own shadow root, so `aria-activedescendant` stays in one tree. Focus never
 * leaves the input; the list is a `popover="auto"` panel anchored to the field. Long lists
 * render only the rows in view (`VirtualizerController`); `loadOptions` loads options
 * asynchronously, debounced, the newest request winning. Subclasses decide what picking an
 * option does and how the value is submitted.
 *
 * @module
 */
import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { FormAssociated } from '@heliumui/core/form-associated';
import { HasSlotController } from '@heliumui/core/has-slot';
import { check } from '@heliumui/core/icons';
import { LocalizeController } from '@heliumui/core/localize';
import { OverlayController } from '@heliumui/core/overlay';
import { ResizeController } from '@heliumui/core/resize';
import { VirtualizerController } from '@heliumui/core/virtualizer';

/** One choice in the list. */
export interface ComboboxOption {
  /** The value submitted with the form. */
  value: string;
  /** The text shown in the list and, once picked, in the field. */
  label: string;
  /** The option is shown but cannot be picked. */
  disabled?: boolean;
}

/**
 * Loads the options for what the user typed. Called when the list opens and, 150 ms after the
 * last keystroke, with the text typed. A newer call aborts the older one's `signal`.
 */
export type ComboboxLoader = (query: string, signal: AbortSignal) => Promise<ComboboxOption[]>;

/** Control size, shared by every sized component. */
export type ComboboxSize = 'sm' | 'md' | 'lg';

/** Lists with more options than this render only the rows in view (TDD §20). */
export const VIRTUALIZE_AFTER = 100;

/** Pause after the last keystroke before `loadOptions` is called, in ms (TDD §20). */
export const LOAD_DEBOUNCE = 150;

/**
 * Base class of the editable comboboxes. Not registered as an element.
 */
export abstract class ComboboxBase extends FormAssociated(UiElement) {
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
    options: { attribute: false },
    loadOptions: { attribute: false },
  };

  /** Visible label. Every combobox needs one, from this attribute or the `label` slot. */
  label = '';

  /** Help text under the field. The `hint` slot takes rich content. */
  hint = '';

  /** Text shown while the field is empty. Not a substitute for a label. */
  placeholder?: string;

  /** Control size. */
  size: ComboboxSize = 'md';

  /**
   * Whether the list is open. Setting it from code opens or closes the list without moving
   * focus or firing `ui-open`/`ui-close`.
   */
  open = false;

  /**
   * The options. Typing filters them by label (case-insensitive, anywhere in the label). With
   * `loadOptions`, they are shown until the first load finishes and name values set from code.
   */
  options: ComboboxOption[] = [];

  /**
   * Loads options for the typed text instead of filtering `options`, for long or remote lists.
   * Called on open and 150 ms after the last keystroke; a newer call aborts the older one.
   */
  loadOptions?: ComboboxLoader;

  protected readonly localize = new LocalizeController(this);
  protected readonly slots = new HasSlotController(this, ['label', 'hint']);
  protected readonly overlay = new OverlayController(this, {
    panel: () => this.#panel,
    anchor: () => this.renderRoot.querySelector('[part="field"]'),
    internals: this.internals,
  });

  /** The options listed now: filtered, or the latest loaded ones. Set in `willUpdate`. */
  protected items: ComboboxOption[] = [];

  /** Text the user typed, which filters the list; `undefined` while the field shows the value. */
  protected query?: string;

  /** Index in `items` of the option the arrow keys are on (`aria-activedescendant`), or -1. */
  protected active = -1;

  /** Created when a list first grows past {@link VIRTUALIZE_AFTER} options. */
  #virtual?: VirtualizerController;
  /** Row block size in px, measured from a rendered row once the list is virtual. */
  #rowHeight = 32;
  /** Bring the active row into view after the next render: at the top, or as far as needed. */
  #reveal?: 'start' | 'nearest';
  /** The query changed: activate the first match and scroll to the top after the next update. */
  #filtered = false;
  #results?: ComboboxOption[];
  #loading = false;
  #abort?: AbortController;
  #timer?: ReturnType<typeof setTimeout>;
  /** Labels of every option seen, so a value keeps its text when the list changes. */
  readonly #labels = new Map<string, string>();
  /** The list was open when the pointer went down (light dismiss closes it first). */
  #wasOpen = false;

  get #panel(): HTMLElement | null {
    return this.renderRoot.querySelector('[part="panel"]');
  }

  get #input(): HTMLInputElement | null {
    return this.renderRoot.querySelector('#control');
  }

  protected get locked(): boolean {
    return this.isDisabled || this.readonly;
  }

  /** Whether `option` is part of the value (drawn with a check mark, `aria-selected`). */
  protected abstract isSelected(option: ComboboxOption): boolean;

  /** The user picked `option` from the list. */
  protected abstract pick(option: ComboboxOption): void;

  /** The field's text while the user is not typing. */
  protected abstract get text(): string;

  /** The hidden native control whose validity the element mirrors. */
  protected abstract renderValidation(): unknown;

  /** Content before the text input, inside the field (the multi-select's chips). */
  protected renderTokens(): unknown {
    return nothing;
  }

  /** Whether typing activates the first match, so Enter picks it. */
  protected get autoActive(): boolean {
    return true;
  }

  /** An option the user cannot pick now. */
  protected unavailable(option: ComboboxOption): boolean {
    return !!option.disabled;
  }

  /** The label of the option whose value is `value`, if one was seen. */
  protected labelOf(value: string): string | undefined {
    return this.#labels.get(value);
  }

  /** Called with each user edit of the text, after the list was updated. */
  protected typed(_event: Event): void {
    _event.stopPropagation(); // the value changes on pick, not per keystroke
  }

  /** Handles keys the base does not (Enter without an active option, Backspace). */
  protected keydown?(event: KeyboardEvent): void;

  /** The user left the element (focus moved outside it). */
  protected left(): void {
    this.query = undefined;
  }

  /** Escape on the closed list: clears the field. Returns `true` if something was cleared. */
  protected abstract clear(): boolean;

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('focusout', this.#onFocusOut);
    this.addEventListener('pointerdown', this.#onPointerDown);
    this.addEventListener('click', this.#onClick);
    if (!this.label && !this.slots.has('label') && !this.hasAttribute('aria-label')) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.removeEventListener('focusout', this.#onFocusOut);
    this.removeEventListener('pointerdown', this.#onPointerDown);
    this.removeEventListener('click', this.#onClick);
    clearTimeout(this.#timer);
    this.#abort?.abort();
    this.#loading = false;
  }

  /** Opens the list. Fires no event and does not move focus. */
  show(): void {
    this.overlay.show();
  }

  /** Closes the list. Fires no event. */
  hide(): void {
    this.overlay.hide();
  }

  /** Dispatches `input` (composed, like the native one) and `change` from the host. */
  protected fire(type: 'input' | 'change'): void {
    // Built outside dispatchEvent() so the manifest analyzer does not list an event named "type".
    const event = new Event(type, { bubbles: true, composed: type === 'input' });
    this.dispatchEvent(event);
  }

  /** Opens the list from a user action and activates an option. */
  protected openList(to?: 'first' | 'last') {
    if (this.locked) return;
    if (!this.open) {
      this.overlay.requestShow();
      if (this.loadOptions) void this.#load();
    }
    if (!to) return;
    const selected = this.items.findIndex((o) => this.isSelected(o) && !this.unavailable(o));
    this.activate(
      to === 'last'
        ? this.#step(this.items.length, -1)
        : selected >= 0
          ? selected
          : this.#step(-1, 1),
      'start',
    );
  }

  /** Makes `items[index]` the active option and brings it into view after the next render. */
  protected activate(index: number, reveal: 'start' | 'nearest' = 'nearest') {
    this.active = index;
    this.#reveal = reveal;
    this.requestUpdate();
  }

  /** The next option that can be picked from `from` in direction `dir`, or -1. */
  #step(from: number, dir: 1 | -1): number {
    for (let i = from + dir; i >= 0 && i < this.items.length; i += dir) {
      if (!this.unavailable(this.items[i]!)) return i;
    }
    return -1;
  }

  #pickIndex(index: number) {
    const option = this.items[index];
    if (!option || this.unavailable(option) || this.locked) return;
    this.active = index;
    this.pick(option);
  }

  /** Calls `loadOptions` now (on open) or after a pause (typing); aborts any older call. */
  #schedule() {
    if (!this.loadOptions) return;
    this.#abort?.abort();
    clearTimeout(this.#timer);
    this.#loading = true;
    this.#timer = setTimeout(() => void this.#load(), LOAD_DEBOUNCE);
  }

  async #load() {
    const loader = this.loadOptions;
    clearTimeout(this.#timer);
    this.#abort?.abort();
    if (!loader) return;
    const abort = (this.#abort = new AbortController());
    this.#loading = true;
    this.requestUpdate();
    let results: ComboboxOption[] = [];
    try {
      results = await loader(this.query ?? '', abort.signal);
    } catch (error) {
      if (!abort.signal.aborted) this.warn(`loadOptions failed: ${error}`);
    }
    if (abort.signal.aborted) return;
    this.#abort = undefined;
    this.#results = results;
    this.#loading = false;
    this.#filtered = this.query !== undefined;
    this.requestUpdate();
  }

  #onInput = (event: Event) => {
    this.query = (event.target as HTMLInputElement).value;
    this.#filtered = true;
    if (!this.open) this.openList();
    this.#schedule();
    this.requestUpdate();
    this.typed(event);
  };

  #onKeydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.defaultPrevented) return;
    const { key, altKey } = event;
    const open = this.open;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault(); // no caret move to the start or end
      const down = key === 'ArrowDown';
      if (altKey) {
        if (down) this.openList();
        else this.overlay.requestClose('trigger');
      } else if (!open || this.active < 0) this.openList(down ? 'first' : 'last');
      else {
        const next = this.#step(
          this.active < 0 && !down ? this.items.length : this.active,
          down ? 1 : -1,
        );
        if (next >= 0) this.activate(next);
      }
    } else if (key === 'Enter' && open && this.items[this.active]) {
      event.preventDefault(); // do not submit the form
      this.#pickIndex(this.active);
    } else if (key === 'Escape' && (open || this.clear())) {
      event.preventDefault(); // stops the popover's own light dismiss: ui-close is cancelable here
      event.stopPropagation(); // do not also close a surrounding dialog
      if (open) this.overlay.requestClose('escape');
    } else this.keydown?.(event);
  };

  #onPointerDown = () => {
    this.#wasOpen = this.open;
  };

  /**
   * Clicks, seen on the host: an option picks it; the field, the input or the chevron opens or
   * closes the list. A click on a chip only focuses the input (its button removes the chip).
   */
  #onClick = (event: MouseEvent) => {
    const path = event.composedPath();
    const row = path.find(
      (n): n is HTMLElement => (n as Element).getAttribute?.('role') === 'option',
    );
    if (row) return this.#pickIndex(Number(row.dataset.index));
    if (!path.includes(this.renderRoot.querySelector('[part="field"]')!)) return;
    this.#input?.focus();
    if (path.some((n) => (n as Element).classList?.contains('chip'))) return;
    // A pointer press while open has already light-dismissed the list.
    if (this.#wasOpen) this.#wasOpen = false;
    else if (this.open) this.overlay.requestClose('trigger');
    else this.openList();
  };

  #onFocusOut = (event: FocusEvent) => {
    const to = event.relatedTarget as Node | null;
    if (to === this || this.contains(to)) return; // within the field or slotted content
    this.markTouched();
    if (this.open) this.overlay.requestClose('blur');
    this.left();
    this.requestUpdate();
  };

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (this.open && this.locked) this.open = false;
    if (changed.has('loadOptions')) this.#results = undefined;
    const source = (this.loadOptions && this.#results) || this.options;
    if (changed.has('options')) for (const o of this.options) this.#labels.set(o.value, o.label);
    if (source === this.#results) for (const o of source) this.#labels.set(o.value, o.label);
    const q = this.query?.trim().toLowerCase();
    this.items =
      q && !this.loadOptions ? source.filter((o) => o.label.toLowerCase().includes(q)) : source;
    if (this.#filtered) {
      this.#filtered = false;
      this.active = this.autoActive && q ? this.#step(-1, 1) : -1;
      this.#reveal = 'start';
    }
    if (this.active >= this.items.length || !this.open) this.active = -1;
    if (!this.#virtual && this.items.length > VIRTUALIZE_AFTER) {
      this.#virtual = new VirtualizerController(this, {
        scroller: () => this.#panel,
        count: () => this.items.length,
        itemSize: () => this.#rowHeight,
      });
      // Rows have a fixed block size from the size and density tokens; measure one.
      new ResizeController(this, {
        target: () => this.renderRoot.querySelector('.option'),
        callback: (entry) => {
          const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
          if (height && height !== this.#rowHeight) {
            this.#rowHeight = height;
            // Positions were computed with the old height: bring the active row back.
            if (this.active >= 0) this.#reveal = 'start';
            this.requestUpdate();
          }
        },
      });
    }
  }

  protected override updated(changed: PropertyValues): void {
    // The text is written here, not bound, and only when it differs, so the caret stays put
    // (as in ui-input). It runs before `super.updated()`, which reads validity.
    const input = this.#input;
    const text = this.query ?? this.text;
    if (input && input.value !== text) input.value = text;
    super.updated(changed);
    const virtual = this.#isVirtual;
    const list = this.renderRoot.querySelector<HTMLElement>('[role="listbox"]')!;
    // Sizes through the CSSOM: style attributes are blocked by a strict CSP.
    if (virtual) {
      const { size, offset } = this.#virtual!.range;
      list.style.setProperty('--_total', `${size}px`);
      list.style.setProperty('--_offset', `${offset}px`);
    } else {
      list.style.removeProperty('--_total');
      list.style.removeProperty('--_offset');
    }
    const reveal = this.#reveal;
    this.#reveal = undefined;
    if (!reveal || !this.open) return;
    if (this.active < 0) this.#panel!.scrollTop = 0;
    else if (virtual) this.#virtual!.scrollToIndex(this.active, reveal);
    else {
      this.renderRoot
        .querySelector(`#o${this.active}`)
        ?.scrollIntoView({ block: reveal, inline: 'nearest' });
    }
  }

  get #isVirtual() {
    return !!this.#virtual && this.items.length > VIRTUALIZE_AFTER;
  }

  /** `label` with the typed text marked (the first match). */
  #highlight(label: string) {
    const q = this.query?.trim();
    const i = q ? label.toLowerCase().indexOf(q.toLowerCase()) : -1;
    return i < 0
      ? label
      : html`${label.slice(0, i)}<mark>${label.slice(i, i + q!.length)}</mark>${label.slice(
          i + q!.length,
        )}`;
  }

  #renderOption(option: ComboboxOption, index: number) {
    const selected = this.isSelected(option);
    const virtual = this.#isVirtual;
    return html`<div
      role="option"
      class="option"
      id="o${index}"
      data-index=${index}
      aria-selected=${selected ? 'true' : 'false'}
      aria-disabled=${this.unavailable(option) ? 'true' : nothing}
      aria-setsize=${virtual ? this.items.length : nothing}
      aria-posinset=${virtual ? index + 1 : nothing}
      ?data-active=${index === this.active}
    >
      <span class="check">${selected ? check() : nothing}</span
      ><span class="text">${this.#highlight(option.label)}</span>
    </div>`;
  }

  override render() {
    const error = this.showError ? this.validationMessage : '';
    const hasLabel = !!this.label || this.slots.has('label');
    const hasHint = !!this.hint || this.slots.has('hint');
    const { start, end } = this.#isVirtual
      ? this.#virtual!.range
      : { start: 0, end: this.items.length };
    // Only rendered rows can be the active descendant.
    const active =
      this.open && this.active >= start && this.active < end ? `o${this.active}` : nothing;
    const status = this.#loading
      ? this.localize.term('loading')
      : this.items.length
        ? ''
        : this.localize.term('noResults');
    return html`
      <label part="label" id="label" for="control" ?hidden=${!hasLabel}
        ><slot name="label">${this.label}</slot>${
          this.required ? html`<span class="required" aria-hidden="true">*</span>` : nothing
        }</label
      >
      <div part="field">
        ${this.renderTokens()}
        <input
          part="control"
          id="control"
          type="text"
          role="combobox"
          aria-labelledby="label"
          autocomplete="off"
          spellcheck="false"
          aria-autocomplete="list"
          aria-controls="listbox"
          aria-expanded=${this.open ? 'true' : 'false'}
          aria-activedescendant=${active}
          aria-describedby=${this.multiple ? 'count hint error' : 'hint error'}
          aria-invalid=${error ? 'true' : 'false'}
          aria-required=${this.required ? 'true' : nothing}
          placeholder=${this.placeholder ?? nothing}
          ?disabled=${this.isDisabled}
          ?readonly=${this.readonly}
          @input=${this.#onInput}
          @keydown=${this.#onKeydown}
        />
        <svg
          class="toggle"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
      <div part="hint" id="hint" ?hidden=${!hasHint}><slot name="hint">${this.hint}</slot></div>
      <div part="error" id="error" aria-live="polite">${error}</div>
      <div
        part="panel"
        popover="auto"
        tabindex="-1"
        @mousedown=${(event: Event) => event.preventDefault()}
      >
        <div
          id="listbox"
          role="listbox"
          aria-labelledby="label"
          aria-busy=${this.#loading ? 'true' : 'false'}
          aria-multiselectable=${this.multiple ? 'true' : nothing}
        >
          <div class="window" role="none">
            ${this.items.slice(start, end).map((o, i) => this.#renderOption(o, start + i))}
          </div>
        </div>
        <div class="status" aria-live="polite">${status}</div>
      </div>
      ${this.renderValidation()}
    `;
  }

  /** `true` for a list where several options can be selected. */
  protected get multiple(): boolean {
    return false;
  }
}
