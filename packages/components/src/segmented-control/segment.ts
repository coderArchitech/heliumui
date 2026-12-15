import { html } from 'lit';
import { UiElement } from '@heliumui/core';

import { RadioBase } from '../radio-group/radio.js';
import styles from './segment.styles.js';

/**
 * One option of a `ui-segmented-control`. The control checks it, moves focus to it with the
 * arrow keys and submits its `value`; the segment fires no events and is not a form control of
 * its own. It behaves like a `ui-radio` (role `radio` on the host).
 *
 * @tag ui-segment
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: inline-flex; min-block-size: 24px
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @slot icon - An icon before the label. For an icon-only segment, leave the label out and set `aria-label` on the segment.
 * @csspart label - The label text.
 * @cssstate checked - The segment is checked.
 */
export class UiSegment extends RadioBase {
  static override styles = [UiElement.baseStyles, styles];

  override render() {
    return html`<slot name="icon"></slot
      ><span part="label"><slot name="label">${this.label}</slot></span>`;
  }
}
