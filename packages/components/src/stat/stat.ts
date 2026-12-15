import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './stat.styles.js';

/** Direction of the change: drawn as an arrow. */
export type StatTrend = 'up' | 'down' | 'flat';

/** Whether the change is good or bad news: sets its colour. */
export type StatSentiment = 'positive' | 'negative' | 'neutral';

const ARROWS: Record<StatTrend, string> = {
  up: 'M12 19V5m-7 7 7-7 7 7',
  down: 'M12 5v14m7-7-7 7-7-7',
  flat: 'M5 12h14',
};

/**
 * A key figure with its label, such as "Revenue: € 48,200", and an optional change ("+12%")
 * with an arrow for its direction (`trend`). Up is green and down is red unless `sentiment`
 * says otherwise, for figures where less is better, such as costs.
 *
 * Values and changes are shown as given; format them in the app (for example with
 * `Intl.NumberFormat`). The arrow is decorative, so put the direction in the change text
 * ("+12%") or in `change-label` ("Up 12% from last month").
 *
 * @tag ui-stat
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: block
 * @slot - Rich value content. Use the `value` attribute for plain text.
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot hint - Context under the value, such as "compared with last month".
 * @csspart label - Wrapper around the label. Hidden when empty.
 * @csspart body - Wrapper around the value.
 * @csspart icon - The trend arrow.
 * @csspart hint - Wrapper around the hint. Hidden when empty.
 * @cssprop --ui-stat-value-font - Font of the value. Defaults to `--ui-font-heading-lg`.
 * @cssprop --ui-stat-positive-color - Colour of a positive change. Defaults to `--ui-color-text-success`.
 * @cssprop --ui-stat-negative-color - Colour of a negative change. Defaults to `--ui-color-text-danger`.
 */
export class UiStat extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true },
    value: { reflect: true },
    change: { reflect: true },
    changeLabel: { attribute: 'change-label', reflect: true },
    trend: { reflect: true },
    sentiment: { reflect: true },
    hint: { reflect: true },
  };

  /** What the figure is, for example "Revenue". */
  label?: string;

  /** The figure, formatted by the app, for example "€ 48,200". */
  value?: string;

  /** The change, formatted by the app, for example "+12%". */
  change?: string;

  /** What screen readers hear instead of `change`, for example "Up 12% from last month". */
  changeLabel?: string;

  /** Direction of the change, drawn as an arrow. Unset draws none. */
  trend?: StatTrend;

  /** Colour of the change. Defaults to `positive` for `up`, `negative` for `down`, else `neutral`. */
  sentiment?: StatSentiment;

  /** Context under the value, for example "vs. last month". */
  hint?: string;

  readonly #slots = new HasSlotController(this, ['label', 'hint']);

  override render() {
    const { trend, change, changeLabel, hint } = this;
    const mood =
      this.sentiment ?? (trend === 'up' ? 'positive' : trend === 'down' ? 'negative' : 'neutral');
    return html`<div part="label" ?hidden=${!this.label && !this.#slots.has('label')}>
        <slot name="label">${this.label ?? nothing}</slot>
      </div>
      <div class="row">
        <div part="body"><slot>${this.value ?? nothing}</slot></div>
        ${
          change || changeLabel
            ? html`<div class="change" data-sentiment=${mood}>
                <span aria-hidden=${changeLabel ? 'true' : nothing}
                  >${
                    trend && ARROWS[trend]
                      ? html`<svg
                          part="icon"
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          width="1em"
                          height="1em"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2.5"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <path d=${ARROWS[trend]} />
                        </svg>`
                      : nothing
                  }${change ?? nothing}</span
                >${changeLabel ? html`<span class="vh">${changeLabel}</span>` : nothing}
              </div>`
            : nothing
        }
      </div>
      <div part="hint" ?hidden=${!hint && !this.#slots.has('hint')}>
        <slot name="hint">${hint ?? nothing}</slot>
      </div>`;
  }
}
