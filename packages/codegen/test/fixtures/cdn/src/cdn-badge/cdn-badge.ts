import { html } from 'lit';
import { UiElement } from '@heliumui/core';

/** CDN build fixture: a single-tag component. */
export class UiCdnBadge extends UiElement {
  override render() {
    return html`<slot></slot>`;
  }
}
