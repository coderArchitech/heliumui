import { html } from 'lit';
import { UiElement } from '@heliumui/core';

/** CDN build fixture: one tab. */
export class UiCdnTab extends UiElement {
  override render() {
    return html`<slot></slot>`;
  }
}

/** CDN build fixture: a component directory that defines two tags. */
export class UiCdnTabs extends UiElement {
  override render() {
    return html`<div role="tablist"><slot></slot></div>`;
  }
}
