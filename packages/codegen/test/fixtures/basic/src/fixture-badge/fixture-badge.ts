import { html } from 'lit';
import { property } from 'lit/decorators.js';
import { UiElement } from '@heliumui/core';

/**
 * A status badge used to test the codegen pipeline.
 *
 * @tag ui-fixture-badge
 * @status stable
 * @since 1.1.0
 * @size simple
 * @ssr full
 * @slot - The badge text.
 */
export class UiFixtureBadge extends UiElement {
  /** Colour role. */
  @property({ reflect: true }) tone: 'neutral' | 'danger' = 'neutral';

  override render() {
    return html`<slot></slot>`;
  }
}
