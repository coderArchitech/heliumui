import { html } from 'lit';
import { property } from 'lit/decorators.js';
import { FormAssociated, UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import styles from './fixture-input.styles.js';

/** Input sizes. */
export type FixtureSize = 'sm' | 'md' | 'lg';

export const fixtureInputKeyboard = [
  { keys: ['Escape'], action: 'Clear the value' },
  { keys: ['Enter', ' '], action: 'Commit the value' },
] as const satisfies KeyboardMap;

/**
 * A text field used to test the codegen pipeline.
 *
 * @tag ui-fixture-input
 * @status beta
 * @since 1.0.0
 * @size medium
 * @ssr shell
 * @model value input
 * @reserve display: block; min-block-size: var(--ui-control-height-md)
 * @slot label - Rich label content.
 * @slot hint - Help text under the field.
 * @csspart control - The native `<input>`.
 * @cssprop --ui-fixture-input-radius - Corner radius.
 * @cssstate user-invalid - The value failed validation after the user edited it.
 * @event input - Fires on each user edit.
 * @event change - Fires when the user commits a value.
 * @fires {CustomEvent<{ value: string }>} ui-clear - Fires when the user clears the field.
 */
export class UiFixtureInput extends FormAssociated(UiElement) {
  static override styles = [UiElement.baseStyles, styles];

  /** Visible label text. */
  @property() label = '';

  /** Control size. */
  @property({ reflect: true }) size: FixtureSize = 'md';

  /** The current value. */
  @property() value = '';

  #secret = 1;

  override render() {
    return html`<input part="control" .value=${this.value} data-secret=${this.#secret} />`;
  }
}
