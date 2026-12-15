import { html, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';

import { SideNavEntry } from './side-nav-item.js';
import styles from './side-nav.styles.js';

/**
 * Keyboard support ([APG disclosure navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)):
 * links and group buttons are ordinary tab stops; a collapsed group's items are skipped.
 */
export const sideNavKeyboard = [
  { keys: ['Tab'], action: 'Move to the next link or group button' },
  { keys: ['Enter'], action: 'Follow the focused link' },
  { keys: ['Enter', ' '], action: 'On a group button: show or hide the group’s items' },
] as const satisfies KeyboardMap;

/**
 * The main navigation of an application, in a navigation landmark named by `label`: a list of
 * `ui-side-nav-item` links and `ui-side-nav-group` sections that expand to show their own
 * items. The app marks the page the user is on with `current` on its item. `collapsed` narrows
 * it to icons (a rail), with each name as the accessible name and tooltip.
 *
 * @tag ui-side-nav
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The `ui-side-nav-item` and `ui-side-nav-group` elements.
 * @csspart body - The list of top-level items (`role="list"`), inside the `<nav>` when there is a `label`.
 * @cssprop --ui-side-nav-indent - Indent of each nested level. Defaults to the icon size plus the gap, so nested names line up with their group's name.
 * @cssstate collapsed - The navigation is collapsed to icons.
 */
export class UiSideNav extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    label: { reflect: true, useDefault: true },
    collapsed: { type: Boolean, reflect: true, useDefault: true },
  };

  /**
   * Accessible name of the navigation landmark, for example "Main". Without it there is no
   * landmark of its own: leave it out inside `ui-app-shell`'s `nav` slot or another `<nav>`,
   * which already is one.
   */
  label = '';

  /**
   * Collapses the navigation to its icons (a rail). Names stay the accessible names and show
   * as tooltips. Give every item and group an icon.
   */
  collapsed = false;

  override connectedCallback(): void {
    super.connectedCallback();
    if (!this.label && !this.closest('nav, [role="navigation"], ui-app-shell')) {
      this.warn('needs a `label` for its landmark, for example "Main".');
    }
  }

  /** Tells every item and group whether the navigation is collapsed. */
  #sync() {
    for (const entry of this.querySelectorAll('*')) {
      if (entry instanceof SideNavEntry) entry._rail = this.collapsed;
    }
  }

  protected override updated(): void {
    this.#sync();
  }

  override render() {
    const list = html`<div part="body" role="list">
      <slot @slotchange=${() => this.#sync()}></slot>
    </div>`;
    return this.label ? html`<nav aria-label=${this.label}>${list}</nav>` : list;
  }
}
