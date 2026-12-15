import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './progress.styles.js';

/**
 * A horizontal bar that shows how far a task has got: determinate with `value` (out of
 * `max`), or indeterminate without one. The label above the bar names it for screen readers.
 *
 * Use `ui-spinner` for a short wait with no label.
 *
 * @tag ui-progress
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: block; min-block-size: var(--ui-space-2)
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @csspart label - Wrapper around the label. Hidden without a label.
 * @csspart control - The track, which has the `progressbar` role.
 * @cssprop --ui-progress-height - Thickness of the bar. Defaults to `--ui-space-2`.
 * @cssprop --ui-progress-track-color - Track colour. Defaults to `--ui-color-surface-sunken`.
 * @cssprop --ui-progress-indicator-color - Colour of the filled part. Defaults to `--ui-color-action-primary-bg`.
 * @cssprop --ui-progress-radius - Corner radius of the track. Defaults to `--ui-radius-full`.
 */
export class UiProgress extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    value: { type: Number, reflect: true },
    max: { type: Number, reflect: true },
    label: { reflect: true },
  };

  /** Work done, from 0 to `max`. Leave it unset for an indeterminate bar. */
  value?: number;

  /** The value of finished work. */
  max = 100;

  /** Text above the bar, also its accessible name. */
  label?: string;

  readonly #slots = new HasSlotController(this, ['label']);

  /** `max`, or 100 when it is not a positive number. */
  #max = 100;

  /** `value` clamped to 0…`max`, or `undefined` when indeterminate. */
  #now?: number;

  protected override willUpdate(): void {
    const { value } = this;
    this.#max = this.max > 0 ? this.max : 100;
    this.#now =
      value == null || Number.isNaN(value) ? undefined : Math.min(Math.max(value, 0), this.#max);
  }

  protected override firstUpdated(): void {
    if (!this.label && !this.#slots.has('label')) {
      this.warn('needs a label (attribute or slot) to name the progress bar.');
    }
  }

  protected override updated(): void {
    // CSSOM, not a style attribute, so a strict CSP without 'unsafe-inline' allows it.
    this.renderRoot
      .querySelector<HTMLElement>('.bar')!
      .style.setProperty('--_f', `${(this.#now ?? 0) / this.#max}`);
  }

  override render() {
    const labelled = !!this.label || this.#slots.has('label');
    const now = this.#now;
    return html`<div part="label" id="l" ?hidden=${!labelled}>
        <slot name="label">${this.label ?? nothing}</slot>
      </div>
      <div
        part="control"
        role="progressbar"
        aria-labelledby=${labelled ? 'l' : nothing}
        aria-valuemin="0"
        aria-valuemax=${this.#max}
        aria-valuenow=${now ?? nothing}
      >
        <div class="bar ${now === undefined ? 'indeterminate' : ''}"></div>
      </div>`;
  }
}
