import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';
import { HasSlotController } from '@heliumui/core/has-slot';

import styles from './side-nav-item.styles.js';

/**
 * Behaviour shared by `ui-side-nav-item` and `ui-side-nav-group`: the `listitem` role, and the
 * icon-only (rail) layout that `ui-side-nav` turns on with `collapsed`. Not an element of its own.
 */
export abstract class SideNavEntry extends UiElement {
  static override properties: PropertyDeclarations = {
    _rail: { attribute: false },
  };

  /**
   * Whether the navigation is collapsed to icons; `ui-side-nav` sets it.
   *
   * @internal
   */
  _rail = false;

  protected readonly internals = this.attachInternals();
  readonly #icon = new HasSlotController(this, ['icon']);

  override connectedCallback(): void {
    super.connectedCallback();
    // Composite with light-DOM items (TDD §12): the role lives on the host, as an attribute,
    // as for `ui-radio` (RFC-0020).
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem');
    this._rail = !!this.closest('ui-side-nav')?.hasAttribute('collapsed');
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (this._rail) this.internals.states.add('rail');
    else this.internals.states.delete('rail');
  }

  /** The icon slot and the label; the label is visually hidden in the rail layout. */
  protected renderLabel(label: unknown) {
    return html`<span part="icon" ?hidden=${!this.#icon.has('icon')}><slot name="icon"></slot></span
      ><span part="label">${label}</span>`;
  }
}

/**
 * A link in a `ui-side-nav`, with an optional icon. Mark the page the user is on with
 * `current`. When the navigation is `collapsed`, only the icon shows; the text stays the
 * accessible name and becomes the tooltip (`title`).
 *
 * @tag ui-side-nav-item
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size medium
 * @ssr full
 * @reserve display: block
 * @slot - The page name.
 * @slot icon - An icon before the name (for example `ui-icon`); the only thing shown when the navigation is collapsed.
 * @csspart control - The native `<a>`, or a `<span>` when there is no `href`.
 * @csspart icon - Wrapper around the icon slot.
 * @csspart label - Wrapper around the page name.
 * @cssstate rail - The navigation is collapsed to icons.
 */
export class UiSideNavItem extends SideNavEntry {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    href: { reflect: true },
    current: { type: Boolean, reflect: true, useDefault: true },
  };

  /** The URL of the page. Without it the item is plain text. */
  href?: string;

  /** The item is the page the user is on (`aria-current="page"`). Mark one item. */
  current = false;

  override render() {
    const content = this.renderLabel(html`<slot></slot>`);
    const aria = this.current ? 'page' : nothing;
    const title = this._rail ? this.textContent?.trim() || nothing : nothing;
    return this.href
      ? html`<a part="control" href=${this.href} aria-current=${aria} title=${title}>${content}</a>`
      : html`<span part="control" aria-current=${aria} title=${title}>${content}</span>`;
  }
}
