import { html } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './visually-hidden.styles.js';

/**
 * Hides its content visually but keeps it for screen readers: extra context such as
 * "(opens in a new tab)", the name of an icon-only control, or a table caption that sighted
 * users get from the layout.
 *
 * Content that receives focus, such as a skip link, becomes visible while it has focus, so
 * keyboard users can see where they are.
 *
 * @tag ui-visually-hidden
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap
 * @slot - The content for screen readers.
 */
export class UiVisuallyHidden extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  override render() {
    return html`<slot></slot>`;
  }
}
