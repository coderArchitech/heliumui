import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { check } from '@heliumui/core/icons';

import styles from './option.styles.js';

/**
 * One choice in a `ui-select`. The select marks it selected, moves focus to it while its list
 * is open and takes its `value`; the option fires no events and is not a form control.
 *
 * @tag ui-option
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr shell
 * @reserve display: none
 * @slot - The option's content. Plain text is best: the select shows the option's text (or `label`) once it is chosen.
 * @csspart icon - The space for the check mark, drawn when the option is selected.
 * @csspart label - The option's content.
 * @cssstate selected - The option is the select's value.
 */
export class UiOption extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    value: { reflect: true, useDefault: true },
    label: { reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
    selected: { type: Boolean, attribute: false },
  };

  /** The select's value, and what it submits, when this option is chosen. */
  value = '';

  /**
   * Text the select shows once this option is chosen, and that typeahead matches. Defaults to
   * the option's text content; with no content, it is also shown in the list.
   */
  label = '';

  /** The option cannot be chosen; arrow keys and typeahead skip it. */
  disabled = false;

  /** Whether the option is the select's value. The select sets it; set the select's `value` to change it. */
  selected = false;

  /** For the `selected` custom state. */
  readonly #internals = this.attachInternals();

  /** The text the select shows for this option: `label`, else the trimmed text content. */
  get text(): string {
    return this.label || (this.textContent ?? '').trim();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    // Composite with light-DOM items (TDD §12): the item's role lives on the host, as
    // attributes so role queries in tests find it too (as `ui-radio`, RFC-0020).
    if (!this.hasAttribute('role')) this.setAttribute('role', 'option');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('selected')) {
      this.setAttribute('aria-selected', String(this.selected));
      this.#internals.states[this.selected ? 'add' : 'delete']('selected');
    }
    if (changed.has('disabled')) {
      if (this.disabled) this.setAttribute('aria-disabled', 'true');
      else this.removeAttribute('aria-disabled');
    }
  }

  override render() {
    return html`
      <span part="icon">${this.selected ? check() : nothing}</span>
      <span part="label"><slot>${this.label}</slot></span>
    `;
  }
}
