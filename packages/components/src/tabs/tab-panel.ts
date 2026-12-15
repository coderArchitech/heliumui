import { html, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './tab-panel.styles.js';

/**
 * The content shown for one tab of a `ui-tabs`. The tabs element shows it while its tab is
 * selected and hides it otherwise. A `<template>` child is a lazy panel: its content is added
 * to the panel the first time the panel is shown.
 *
 * @tag ui-tab-panel
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: block
 * @slot - The panel content, or a `<template>` with it for a lazy panel.
 * @cssprop --ui-tab-panel-padding - Space around the content. Defaults to `--ui-space-4` on the block axis, none on the inline axis.
 */
export class UiTabPanel extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
  };

  /** Pairs the panel with the `ui-tab` of the same `value`. Without one, it pairs by position. */
  value = '';

  override connectedCallback(): void {
    super.connectedCallback();
    // Light-DOM composite item (TDD §12): role on the host, as an attribute (RFC-0028).
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tabpanel');
  }

  /**
   * Shows or hides the panel; the tabs element calls it. Showing a lazy panel the first time
   * adds its template's content (TDD §20 "lazy panels").
   *
   * @internal
   */
  _show(visible: boolean): void {
    this.hidden = !visible;
    const template = visible && this.querySelector<HTMLTemplateElement>(':scope > template');
    if (template) template.replaceWith(template.content.cloneNode(true));
  }

  override render() {
    return html`<slot></slot>`;
  }
}
