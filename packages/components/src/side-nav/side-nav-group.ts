import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import { SideNavEntry } from './side-nav-item.js';
import itemStyles from './side-nav-item.styles.js';
import styles from './side-nav-group.styles.js';

/**
 * A section of a `ui-side-nav` that shows and hides its own items (`ui-side-nav-item`, or
 * nested groups) behind a button, as a disclosure.
 *
 * @tag ui-side-nav-group
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The group's `ui-side-nav-item` and `ui-side-nav-group` elements.
 * @slot label - The group name, when it needs markup. Use the `label` attribute for plain text.
 * @slot icon - An icon before the name; the only thing shown when the navigation is collapsed.
 * @csspart control - The `<button>` that shows and hides the items.
 * @csspart icon - Wrapper around the icon slot.
 * @csspart label - Wrapper around the group name.
 * @csspart suffix - The chevron, which turns when the group is expanded.
 * @csspart body - The list of the group's items (`role="list"`). Hidden while the group is not expanded.
 * @cssstate rail - The navigation is collapsed to icons.
 * @fires {CustomEvent<void>} ui-open - The user expanded the group. Cancelable. Not fired when `expanded` is set from code.
 * @fires {CustomEvent<void>} ui-close - The user collapsed the group. Cancelable. Not fired when `expanded` is set from code.
 */
export class UiSideNavGroup extends SideNavEntry {
  static override styles = [UiElement.baseStyles, itemStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    expanded: { type: Boolean, reflect: true, useDefault: true },
  };

  /** The group name. Every group needs one, from this attribute or the `label` slot. */
  label = '';

  /** Whether the group's items are shown. Set it on the group that holds the current page. */
  expanded = false;

  readonly #slots = new HasSlotController(this, ['label']);

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.#slots.has('label')) {
      this.warn('needs a name: set the `label` attribute or fill the `label` slot.');
    }
  }

  #onClick = () => {
    const expanded = !this.expanded;
    if (
      this.emit(expanded ? 'ui-open' : 'ui-close', undefined, { cancelable: true }).defaultPrevented
    )
      return;
    this.expanded = expanded;
  };

  override render() {
    const name = this.label || this.querySelector(':scope > [slot="label"]')?.textContent?.trim();
    return html`<button
        part="control"
        type="button"
        aria-expanded=${String(this.expanded)}
        aria-controls="body"
        title=${(this._rail && name) || nothing}
        @click=${this.#onClick}
      >
        ${this.renderLabel(html`<slot name="label">${this.label}</slot>`)}
        <svg
          part="suffix"
          aria-hidden="true"
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div part="body" id="body" role="list" ?hidden=${!this.expanded}><slot></slot></div>`;
  }
}
