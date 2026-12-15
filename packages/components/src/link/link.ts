import { html, isServer, nothing, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';
import type { KeyboardMap } from '@heliumui/core';
import { externalLink } from '@heliumui/core/icons';
import { LocalizeController, en } from '@heliumui/core/localize';

import styles from './link.styles.js';

/** How a link sits in its surroundings. */
export type LinkVariant = 'inline' | 'standalone';

/** Browsing context for the link. */
export type LinkTarget = '_blank' | '_self' | '_parent' | '_top';

/**
 * Keyboard support. The inner native `<a href>` provides it; this map documents it and drives
 * the keyboard test.
 */
export const linkKeyboard = [
  { keys: ['Enter'], action: 'Follow the link' },
] as const satisfies KeyboardMap;

/**
 * Navigates to another page or place: inside running text (`inline`, underlined) or on its
 * own (`standalone`). `external` marks a link to another site with an icon and opens it in a
 * new tab, which screen readers announce.
 *
 * @tag ui-link
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: inline
 * @slot - The link text.
 * @csspart control - The native `<a>`.
 * @csspart icon - Wrapper around the external-link icon. Rendered only with `external`.
 * @cssprop --ui-link-color - Text colour. Defaults to `--ui-color-text-link`.
 * @cssprop --ui-link-color-hover - Text colour on hover. Defaults to `--ui-color-text-link-hover`.
 */
export class UiLink extends UiElement {
  static override styles = [UiElement.baseStyles, styles];
  static override shadowRootOptions: ShadowRootInit = {
    ...UiElement.shadowRootOptions,
    delegatesFocus: true,
  };

  static override properties: PropertyDeclarations = {
    href: { reflect: true },
    target: { reflect: true },
    rel: { reflect: true },
    variant: { reflect: true },
    external: { type: Boolean, reflect: true },
  };

  /** The URL the link goes to. Without it the link is not focusable and not announced as a link. */
  href?: string;

  /**
   * Where to open `href`. `_blank` adds `rel="noopener noreferrer"` (unless `rel` is set) and
   * tells screen readers that the link opens in a new tab.
   */
  target?: LinkTarget;

  /** Relationship of the linked page, for example `nofollow`. */
  rel?: string;

  /** `inline` (underlined, inherits the surrounding font) or `standalone` (label font). */
  variant: LinkVariant = 'inline';

  /**
   * The link goes to another site: shows the external-link icon and opens in a new tab unless
   * `target` is set.
   */
  external = false;

  #localize?: LocalizeController;

  get #target() {
    return this.target ?? (this.external ? '_blank' : undefined);
  }

  protected override willUpdate(): void {
    if (!isServer && this.#target === '_blank') this.#localize ??= new LocalizeController(this);
  }

  protected override firstUpdated(): void {
    if (!this.href) this.warn('needs an href; use a button for actions.');
  }

  override render() {
    const target = this.#target;
    // On the server there is no document to read `lang` from; the client renders it localised.
    const newTab =
      target === '_blank' && (this.#localize?.term('opensInNewTab') ?? en.opensInNewTab);
    return html`<a
      part="control"
      href=${this.href ?? nothing}
      target=${target ?? nothing}
      rel=${this.rel ?? (newTab ? 'noopener noreferrer' : nothing)}
      ><slot></slot>${
        this.external ? html`<span part="icon">${externalLink()}</span>` : nothing
      }${newTab ? html`<span class="vh"> (${newTab})</span>` : nothing}</a
    >`;
  }
}
