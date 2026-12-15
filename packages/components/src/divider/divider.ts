import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './divider.styles.js';

/** Direction of the line. */
export type DividerOrientation = 'horizontal' | 'vertical';

/**
 * A line that separates groups of content, horizontal (between sections) or vertical
 * (between items in a row), with an optional label in the middle ("or").
 *
 * @tag ui-divider
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: block
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @csspart label - Wrapper around the label. Hidden without a label.
 * @cssprop --ui-divider-color - Line colour. Defaults to `--ui-color-border-subtle`.
 * @cssprop --ui-divider-width - Line thickness. Defaults to `--ui-border-width`.
 * @cssprop --ui-divider-spacing - Space before and after the divider. Defaults to `--ui-space-gap-md`.
 */
export class UiDivider extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    orientation: { reflect: true },
    label: { reflect: true },
  };

  /** Direction of the line. A vertical divider stretches to the height of its row. */
  orientation: DividerOrientation = 'horizontal';

  /** Text in the middle of the line, also the separator's accessible name. */
  label?: string;

  readonly #slots = new HasSlotController(this, ['label']);

  override render() {
    const labelled = !!this.label || this.#slots.has('label');
    return html`<div
      role="separator"
      aria-orientation=${this.orientation === 'vertical' ? 'vertical' : nothing}
      aria-labelledby=${labelled ? 'l' : nothing}
    >
      <span part="label" id="l" ?hidden=${!labelled}
        ><slot name="label">${this.label ?? nothing}</slot></span
      >
    </div>`;
  }
}
