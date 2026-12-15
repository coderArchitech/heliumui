import { html, isServer, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { glyphStyles, spinner } from '@heliumui/core/icons';
import { LocalizeController, en } from '@heliumui/core/localize';

import styles from './spinner.styles.js';

/** Spinner size, shared by every sized component. */
export type SpinnerSize = 'sm' | 'md' | 'lg';

/**
 * A spinning indicator for a wait of unknown length, such as loading a panel. Screen readers
 * announce it as a busy progress bar named "Loading" (translated), or `label`.
 *
 * Use `ui-progress` when the amount of work is known, and `loading` on `ui-button` for a
 * button's own action.
 *
 * @tag ui-spinner
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: inline-flex; inline-size: var(--ui-icon-size-md); block-size: var(--ui-icon-size-md)
 * @cssprop --ui-spinner-color - Colour of the arc. Defaults to the text colour (`currentColor`).
 * @cssprop --ui-spinner-size - Width and height; overrides `size`. Defaults to `--ui-icon-size-sm`, `-md` or `-lg`.
 */
export class UiSpinner extends UiElement {
  static override styles = [UiElement.baseStyles, glyphStyles, styles];

  static override properties: PropertyDeclarations = {
    size: { reflect: true },
    label: { reflect: true },
  };

  /** Spinner size. */
  size: SpinnerSize = 'md';

  /** What screen readers hear, for example "Loading invoices". Defaults to the translated "Loading". */
  label?: string;

  #localize?: LocalizeController;

  protected override willUpdate(): void {
    if (!isServer && !this.label) this.#localize ??= new LocalizeController(this);
  }

  override render() {
    // On the server there is no document to read `lang` from; the client renders it localised.
    const name = this.label || (this.#localize?.term('loading') ?? en.loading);
    return html`<span role="progressbar" aria-label=${name}>${spinner()}</span>`;
  }
}
