import { html, type PropertyDeclarations, type PropertyValues } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './grid.styles.js';

/** Space between rows and columns, from the `--ui-space-gap-*` tokens. */
export type GridGap = 'none' | 'sm' | 'md' | 'lg';

/** Block-axis alignment of the children in their row (`align-items`). */
export type GridAlign = 'start' | 'center' | 'end' | 'stretch';

/**
 * Lays out its children in responsive columns with a token gap. Columns are at least
 * `--ui-grid-min-column-width` wide (16rem by default), so the grid drops columns as its own
 * width shrinks, without media queries. `columns` sets the most columns there may be. It is a
 * CSS grid container with no semantics of its own.
 *
 * A child spans several columns with `grid-column: span 2` in its own style.
 *
 * @tag ui-grid
 * @status experimental
 * @since 0.1.0
 * @priority P1
 * @size simple
 * @ssr full
 * @reserve display: grid
 * @slot - The children to lay out. Each one is a grid item.
 * @cssprop --ui-grid-min-column-width - Narrowest a column may get before the grid drops one. Defaults to `16rem`; `0px` keeps `columns` columns at any width (a unitless `0` is invalid here).
 * @cssprop --ui-grid-gap - Space between rows and columns. Overrides `gap`.
 */
export class UiGrid extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    columns: { type: Number, reflect: true },
    gap: { reflect: true, useDefault: true },
    align: { reflect: true, useDefault: true },
  };

  /**
   * Most columns, a whole number from 1 to 12. Fewer show when they would be narrower than
   * `--ui-grid-min-column-width`. Unset: as many as fit.
   */
  columns?: number;

  /** Space between rows and columns. */
  gap: GridGap = 'md';

  /** Block-axis alignment of the children in their row. */
  align: GridAlign = 'stretch';

  protected override willUpdate(changed: PropertyValues): void {
    const { columns } = this;
    if (
      changed.has('columns') &&
      columns != null &&
      !(Number.isInteger(columns) && columns >= 1 && columns <= 12)
    ) {
      this.warn('`columns` must be a whole number from 1 to 12; showing one column.');
    }
  }

  override render() {
    return html`<slot></slot>`;
  }
}
