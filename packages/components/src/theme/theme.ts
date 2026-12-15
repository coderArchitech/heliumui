import { html, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './theme.styles.js';

/** A colour theme from `@heliumui/tokens`. */
export type ThemeName = 'light' | 'dark' | 'high-contrast';

/** A density from `@heliumui/tokens`. */
export type ThemeDensity = 'compact' | 'comfortable' | 'spacious';

/**
 * Applies a colour theme, density and brand to everything inside it, for example a dark
 * sidebar in a light app or a tenant's brand preview in an admin screen.
 *
 * Each property reflects to the attribute the token CSS selects on (`data-ui-theme`,
 * `data-ui-density`, `data-ui-brand`), and the token custom properties inherit into every
 * component below. In HTML, write those attributes: they work before the element is
 * defined, and on the server. A brand id needs its CSS, from `createBrandTheme()` and
 * `adoptTheme()` in `@heliumui/tokens/brand`.
 *
 * The element has no box of its own (`display: contents`), so it paints no background. Give
 * the content a surface (`background: var(--ui-color-surface-default)`) where the theme differs
 * from its surroundings.
 *
 * @tag ui-theme
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: contents; visibility: visible
 * @slot - The content to theme.
 */
export class UiTheme extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    theme: { reflect: true, attribute: 'data-ui-theme' },
    density: { reflect: true, attribute: 'data-ui-density' },
    brand: { reflect: true, attribute: 'data-ui-brand' },
  };

  /** Colour theme for the content. Unset: inherited from the page or an outer scope. */
  theme?: ThemeName;

  /** Density for the content. Unset: inherited. */
  density?: ThemeDensity;

  /** Id of a brand theme (`createBrandTheme({ id })`) for the content. Unset: inherited. */
  brand?: string;

  protected override firstUpdated(): void {
    for (const name of ['theme', 'density', 'brand']) {
      if (this.hasAttribute(name)) this.warn(`ignores the ${name} attribute; use data-ui-${name}.`);
    }
  }

  override render() {
    return html`<slot></slot>`;
  }
}
