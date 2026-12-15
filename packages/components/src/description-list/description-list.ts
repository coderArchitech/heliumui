import { html, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './description-list.styles.js';

/** How terms and their details are laid out. */
export type DescriptionListOrientation = 'horizontal' | 'vertical';

/**
 * Key-value pairs, such as the details of an invoice or a user: each term (`<dt>`) with its
 * details (`<dd>`), side by side (`horizontal`) or the details under the term (`vertical`).
 *
 * Put `<dt>` and `<dd>` elements directly inside it, as in a native `<dl>`; a term can have
 * several details. The native list in the shadow root keeps the term and definition semantics.
 *
 * @tag ui-description-list
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: block
 * @slot - The `<dt>` terms and `<dd>` details.
 * @cssprop --ui-description-list-term-width - Width of the term column in the horizontal layout. Defaults to `fit-content(40%)`.
 * @cssprop --ui-description-list-gap - Space between the pairs. Defaults to `--ui-space-gap-md`.
 * @cssprop --ui-description-list-term-color - Term colour. Defaults to `--ui-color-text-muted`.
 */
export class UiDescriptionList extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    orientation: { reflect: true },
  };

  /** `horizontal`: details beside their term. `vertical`: details under their term. */
  orientation: DescriptionListOrientation = 'horizontal';

  protected override firstUpdated(): void {
    for (const child of this.children) {
      if (!/^(DT|DD|TEMPLATE|SCRIPT)$/.test(child.tagName)) {
        this.warn(`takes only <dt> and <dd> children; found <${child.localName}>.`);
        return;
      }
    }
  }

  override render() {
    // The slot receives the app's <dt> and <dd>; the list is checked in the flat tree (tests, axe).
    // eslint-disable-next-line lit-a11y/definition-list -- the rule cannot see slotted children
    return html`<dl><slot></slot></dl>`;
  }
}
