import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './radio.styles.js';

/**
 * Behaviour shared by `ui-radio` and `ui-segment`: the `radio` role, `aria-checked` and the
 * `checked` state, `aria-disabled`, and the missing-label warning. A radio group checks any
 * `RadioBase` among its descendants. Not an element of its own.
 */
export class RadioBase extends UiElement {
  // `static properties` rather than decorators (size budgets; docs/contributing/reference-components.md).
  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    value: { reflect: true, useDefault: true },
    disabled: { type: Boolean, reflect: true, useDefault: true },
    checked: { type: Boolean, attribute: false },
  };

  /** Visible label and accessible name. Every radio needs one, from this attribute or the `label` slot. */
  label = '';

  /** Value the group takes, and submits, when this radio is checked. */
  value = '';

  /** The radio cannot be checked; arrow keys skip it. A disabled group disables every radio. */
  disabled = false;

  /**
   * Whether the radio is checked. The group sets it from its `value`; set the group's `value`
   * to change it.
   */
  checked = false;

  /** For the `checked` custom state. */
  readonly #internals = this.attachInternals();

  override connectedCallback(): void {
    super.connectedCallback();
    // Composite with light-DOM items (TDD §12): the item's role lives on the host. Written as
    // attributes rather than through ElementInternals, so that role queries in tests
    // (Playwright, Testing Library) find the radios too; see RFC-0020.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'radio');
    if (
      !this.label &&
      !this.querySelector(':scope > [slot="label"]') &&
      !this.hasAttribute('aria-label')
    ) {
      this.warn('needs a label: set the `label` attribute or fill the `label` slot.');
    }
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (changed.has('checked')) {
      this.setAttribute('aria-checked', String(this.checked));
      if (this.checked) this.#internals.states.add('checked');
      else this.#internals.states.delete('checked');
    }
    if (changed.has('disabled')) {
      if (this.disabled) this.setAttribute('aria-disabled', 'true');
      else this.removeAttribute('aria-disabled');
    }
  }
}

/**
 * One option of a `ui-radio-group`. The group checks it, moves focus to it with the arrow keys
 * and submits its `value`; the radio fires no events and is not a form control of its own.
 *
 * @tag ui-radio
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: block; min-block-size: 24px
 * @slot label - Rich label content. Use the `label` attribute for plain text.
 * @csspart control - The circle.
 * @csspart icon - The dot inside the circle, shown when checked.
 * @csspart label - The label text.
 * @cssprop --ui-radio-size - Size of the circle. Defaults to `--ui-icon-size-md`.
 * @cssprop --ui-radio-checked-bg - Circle colour when checked. Defaults to `--ui-color-action-primary-bg`.
 * @cssstate checked - The radio is checked.
 */
export class UiRadio extends RadioBase {
  static override styles = [UiElement.baseStyles, styles];

  override render() {
    return html`
      <span part="control"><span part="icon"></span></span>
      <span part="label"><slot name="label">${this.label}</slot></span>
    `;
  }
}
