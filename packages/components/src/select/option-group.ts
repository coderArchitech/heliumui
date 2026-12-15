import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './option-group.styles.js';

/**
 * A labelled group of `ui-option` elements inside a `ui-select`, such as the countries of one
 * region. The heading is not an option: arrow keys and typeahead pass over it.
 *
 * @tag ui-option-group
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr shell
 * @reserve display: none
 * @slot - The group's `ui-option` elements.
 * @csspart label - The group heading.
 */
export class UiOptionGroup extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
  };

  /** Group heading and accessible name. Every group needs one. */
  label = '';

  override connectedCallback(): void {
    super.connectedCallback();
    // The group role and name live on the host (TDD §12, light-DOM items): a group inside a
    // listbox is named with `aria-label`, because the visible heading is in the shadow root.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    if (!this.label) this.warn('needs a label: set the `label` attribute.');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('label')) this.setAttribute('aria-label', this.label);
  }

  override render() {
    return html`<div part="label" aria-hidden="true">${this.label}</div>
      <slot></slot>`;
  }
}
