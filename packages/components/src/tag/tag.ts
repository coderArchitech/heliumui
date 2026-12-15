import { html, isServer, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { close } from '@heliumui/core/icons';
import { LocalizeController, en } from '@heliumui/core/localize';

import styles from './tag.styles.js';

/** Tag size, shared by every sized component. */
export type TagSize = 'sm' | 'md' | 'lg';

/** `detail` of `ui-change`: the selected state the user chose. */
export interface TagChangeDetail {
  selected: boolean;
}

/**
 * Keyboard support. Enter and Space come from the native buttons; Delete and Backspace are
 * handled by the tag. This map drives the implementation and the keyboard test.
 */
export const tagKeyboard = [
  { keys: ['Enter', ' '], action: 'Toggle selection; on the remove button, remove the tag' },
  { keys: ['Delete', 'Backspace'], action: 'Remove the tag (removable tags)' },
] as const satisfies KeyboardMap;

const removeKeys: readonly string[] = tagKeyboard[1].keys;

/**
 * A compact label for a keyword, filter or chosen value. `removable` adds a remove button;
 * `selectable` makes the tag a toggle button (a filter chip).
 *
 * The tag does not remove itself: `ui-remove` tells the app, which removes it from its data
 * and moves focus to a sensible place (the next tag, or the input that adds tags).
 *
 * @tag ui-tag
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: inline-flex; min-block-size: 24px
 * @slot - The tag text. It also names the remove button ("Remove Design" for a tag "Design").
 * @csspart control - The native toggle `<button>`. Rendered only with `selectable`.
 * @csspart label - Wrapper around the text. Rendered only without `selectable`.
 * @csspart icon - The remove `<button>`. Rendered only with `removable`.
 * @cssprop --ui-tag-bg - Background. Defaults to `--ui-color-surface-sunken`; selected: `--ui-color-selection-bg`.
 * @cssprop --ui-tag-color - Text colour. Defaults to `--ui-color-text-default`; selected: `--ui-color-selection-fg`.
 * @cssprop --ui-tag-border-color - Border colour. Defaults to `--ui-color-border-default`.
 * @cssprop --ui-tag-radius - Corner radius. Defaults to `--ui-radius-full`.
 * @fires {CustomEvent<void>} ui-remove - The user pressed the remove button, Delete or Backspace. The app removes the tag. Not fired from code.
 * @fires {CustomEvent<TagChangeDetail>} ui-change - The user toggled a selectable tag; `detail.selected` is the new state. Cancelable: `preventDefault()` keeps the old state. Not fired from code.
 */
export class UiTag extends UiElement {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    size: { reflect: true },
    removable: { type: Boolean, reflect: true },
    selectable: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
    disabled: { type: Boolean, reflect: true },
  };

  /** Tag size. */
  size: TagSize = 'md';

  /** Shows a remove button; Delete and Backspace remove too. */
  removable = false;

  /** Makes the tag a toggle button (`aria-pressed`). */
  selectable = false;

  /** Whether a selectable tag is selected. */
  selected = false;

  /** Disables selecting and removing. A tag that is neither selectable nor removable looks the same. */
  disabled = false;

  #localize?: LocalizeController;

  protected override willUpdate(): void {
    if (!isServer && this.removable) this.#localize ??= new LocalizeController(this);
  }

  #remove() {
    this.emit('ui-remove');
  }

  #toggle() {
    const selected = !this.selected;
    if (
      !this.emit<TagChangeDetail>('ui-change', { selected }, { cancelable: true }).defaultPrevented
    )
      this.selected = selected;
  }

  #onKeydown = (event: KeyboardEvent) => {
    if (this.removable && removeKeys.includes(event.key)) {
      event.preventDefault();
      this.#remove();
    }
  };

  override render() {
    const text = html`<slot></slot>`;
    // On the server there is no document to read `lang` from; the client renders it localised.
    const remove = this.#localize?.term('remove') ?? en.remove;
    return html`${
      this.selectable
        ? html`<button
            part="control"
            id="t"
            type="button"
            aria-pressed=${this.selected}
            ?disabled=${this.disabled}
            @click=${this.#toggle}
            @keydown=${this.#onKeydown}
          >
            ${text}
          </button>`
        : html`<span part="label" id="t">${text}</span>`
    }${
      this.removable
        ? html`<button
            part="icon"
            type="button"
            aria-labelledby="r t"
            ?disabled=${this.disabled}
            @click=${this.#remove}
            @keydown=${this.#onKeydown}
          >
            ${close()}<span id="r" hidden>${remove}</span>
          </button>`
        : nothing
    }`;
  }
}
