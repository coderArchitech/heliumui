import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './menu-group.styles.js';

/**
 * A labelled group of `ui-menu-item` elements in a `ui-menu` or a submenu, such as a set of
 * radio items ("Sort by"). Radio items in a group are one set: checking one unchecks the
 * others. The heading is not an item: arrow keys and typeahead pass over it.
 *
 * @tag ui-menu-group
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr shell
 * @reserve display: none
 * @slot - The group's `ui-menu-item` elements.
 * @csspart label - The group heading. Not rendered without a `label`.
 */
export class UiMenuGroup extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
  };

  /** Group heading and accessible name. */
  label = '';

  override connectedCallback(): void {
    super.connectedCallback();
    // The group role and name live on the host (TDD §12, light-DOM items), as `ui-option-group`.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('label')) {
      if (this.label) this.setAttribute('aria-label', this.label);
      else this.removeAttribute('aria-label');
    }
  }

  override render() {
    return html`<div part="label" aria-hidden="true" ?hidden=${!this.label}>${this.label}</div>
      <slot></slot>`;
  }
}
