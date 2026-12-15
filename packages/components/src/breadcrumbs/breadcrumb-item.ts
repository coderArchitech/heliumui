import { html, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './breadcrumb-item.styles.js';

/** What `ui-breadcrumbs` tells an item about its place in the trail. */
export interface BreadcrumbItemState {
  /** The item is the current page (the last one). */
  current: boolean;
  /**
   * Items after this one are collapsed: render the button that shows them, with this
   * accessible name, calling `expand` when activated.
   */
  expand?: { label: string; onExpand: () => void };
}

/**
 * One step of a `ui-breadcrumbs` trail: a link to a page above the current one, or the current
 * page itself (the last item, marked with `aria-current="page"`). Items after the first show a
 * separator (`/`) before them.
 *
 * @tag ui-breadcrumb-item
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: inline-flex
 * @slot - The page name.
 * @csspart control - The native `<a>`, or a `<span>` when there is no `href`.
 * @csspart icon - Wrapper around the separator before the item. Hidden on the first item.
 * @cssprop --ui-breadcrumb-item-max-width - Maximum inline size of the page name before it is cut off with an ellipsis. Defaults to `16rem`. Set it on `ui-breadcrumbs` for every item.
 * @cssstate current - The item is the current page.
 */
export class UiBreadcrumbItem extends UiElement {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    href: { reflect: true },
  };

  /** The URL of the page. Without it the item is plain text. */
  href?: string;

  readonly #internals = this.attachInternals();
  #state: BreadcrumbItemState = { current: false };

  override connectedCallback(): void {
    super.connectedCallback();
    // Composite with light-DOM items (TDD §12): the item's role lives on the host, as an
    // attribute, as for `ui-radio` (RFC-0020).
    if (!this.hasAttribute('role')) this.setAttribute('role', 'listitem');
  }

  /**
   * Sets the item's place in the trail; `ui-breadcrumbs` calls it.
   *
   * @internal
   */
  _sync(state: BreadcrumbItemState): void {
    this.#state = state;
    if (state.current) this.#internals.states.add('current');
    else this.#internals.states.delete('current');
    this.requestUpdate();
  }

  override render() {
    const { current, expand } = this.#state;
    const aria = current ? 'page' : nothing;
    return html`<span part="icon" aria-hidden="true">/</span>${
        this.href
          ? html`<a part="control" href=${this.href} aria-current=${aria}><slot></slot></a>`
          : html`<span part="control" aria-current=${aria}><slot></slot></span>`
      }${
        expand
          ? html`<span class="sep" aria-hidden="true">/</span
              ><button type="button" aria-label=${expand.label} @click=${expand.onExpand}>
                <span aria-hidden="true">…</span>
              </button>`
          : nothing
      }`;
  }
}
