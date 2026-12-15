import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './tab.styles.js';

/**
 * One tab of a `ui-tabs`. The tabs element selects it, moves focus to it with the arrow keys
 * and shows its panel; the tab fires no events itself.
 *
 * @tag ui-tab
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: none
 * @slot - The tab's label.
 * @slot prefix - An icon before the label.
 * @slot suffix - Content after the label, such as a count badge.
 * @csspart label - Wrapper around the label.
 * @cssprop --ui-tab-indicator-color - Colour of the line under the selected tab. Defaults to `--ui-color-action-primary-bg`.
 * @cssstate selected - The tab is the selected one.
 */
export class UiTab extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
    selected: { type: Boolean, attribute: false },
  };

  /**
   * Identifies the tab in the tabs' `value` and `ui-change`, and pairs it with the
   * `ui-tab-panel` of the same `value`. Without one, the tab pairs with the panel at its
   * position and is identified by its index (`'0'`, `'1'`, …).
   */
  value = '';

  /** The tab cannot be selected; the arrow keys skip it. */
  disabled = false;

  /** Whether the tab is selected. The tabs element sets it from its `value`; set that to change it. */
  selected = false;

  /** For the `selected` custom state. */
  readonly #internals = this.attachInternals();

  override connectedCallback(): void {
    super.connectedCallback();
    // Composite with light-DOM items (TDD §12): the role lives on the host, as an attribute so
    // role queries in tests find it (as `ui-radio`, RFC-0020). The tab strip is the `tab` slot
    // of `ui-tabs`; authors may leave the attribute out (RFC-0028).
    if (!this.slot) this.slot = 'tab';
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tab');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.setAttribute('aria-selected', String(this.selected));
    if (this.selected) this.#internals.states.add('selected');
    else this.#internals.states.delete('selected');
    if (this.disabled) this.setAttribute('aria-disabled', 'true');
    else this.removeAttribute('aria-disabled');
    // Tell the tabs element that its pairing or skip list may have changed.
    if (changed.has('value') || changed.has('disabled')) {
      (this.parentElement as UiElement | null)?.requestUpdate?.();
    }
  }

  override render() {
    return html`<slot name="prefix"></slot><span part="label"><slot></slot></span
      ><slot name="suffix"></slot>`;
  }
}
