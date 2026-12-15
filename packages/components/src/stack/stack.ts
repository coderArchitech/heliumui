import { html, type PropertyDeclarations } from 'lit';
import { UiElement } from '@heliumui/core';

import styles from './stack.styles.js';

/** Main axis: `column` stacks children top to bottom, `row` along the inline direction. */
export type StackDirection = 'column' | 'row';

/** Space between children, from the `--ui-space-gap-*` tokens. */
export type StackGap = 'none' | 'sm' | 'md' | 'lg';

/** Cross-axis alignment of the children (`align-items`). */
export type StackAlign = 'start' | 'center' | 'end' | 'stretch' | 'baseline';

/** Main-axis distribution of the children (`justify-content`). */
export type StackJustify = 'start' | 'center' | 'end' | 'between';

/**
 * Lays out its children in a column or a row with a token gap, optional wrapping and
 * alignment. It is a flex container with no semantics of its own.
 *
 * The same layout is available without JavaScript as CSS classes in
 * `@heliumui/ui/styles/layout.css`: `ui-stack`, `ui-stack-row`, `ui-stack-wrap`,
 * `ui-stack-gap-{none|sm|md|lg}`, `ui-stack-align-{start|center|end|stretch|baseline}` and
 * `ui-stack-justify-{start|center|end|between}`.
 *
 * @tag ui-stack
 * @status experimental
 * @since 0.1.0
 * @size simple
 * @ssr full
 * @reserve display: flex; flex-direction: column
 * @slot - The children to lay out. Each one is a flex item.
 * @cssprop --ui-stack-gap - Space between children. Overrides `gap`.
 */
export class UiStack extends UiElement {
  static override styles = [UiElement.baseStyles, styles];

  static override properties: PropertyDeclarations = {
    direction: { reflect: true },
    gap: { reflect: true },
    wrap: { type: Boolean, reflect: true },
    align: { reflect: true },
    justify: { reflect: true },
  };

  /** Main axis. `row` follows the writing direction, so it mirrors in RTL. */
  direction: StackDirection = 'column';

  /** Space between children. */
  gap: StackGap = 'md';

  /** Lets children wrap onto more lines when they do not fit. */
  wrap = false;

  /** Cross-axis alignment of the children. */
  align: StackAlign = 'stretch';

  /** Main-axis distribution of the children. `between` puts the free space between them. */
  justify: StackJustify = 'start';

  override render() {
    return html`<slot></slot>`;
  }
}
