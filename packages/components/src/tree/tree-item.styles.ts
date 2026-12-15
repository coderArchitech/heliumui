import { css } from 'lit';

// The host takes focus (roving tab index); its row shows the focus ring. Rows span the whole
// tree, indented by level (`--_level`, set through the CSSOM), so selection colours line up.
export default css`
  :host {
    display: block;
    outline: none;
  }

  [part='control'] {
    display: flex;
    align-items: center;
    gap: var(--ui-space-1);
    box-sizing: border-box;
    min-block-size: max(24px, var(--ui-row-height, 36px));
    padding-block: var(--ui-space-1);
    padding-inline: calc(var(--_level, 0) * var(--ui-tree-indent, var(--ui-space-5)))
      var(--ui-space-2);
    border-radius: var(--ui-radius-sm);
    cursor: pointer;
    user-select: none;
  }

  [part='control']:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  :host([selected]) [part='control'] {
    background: var(--ui-color-selection-bg);
    color: var(--ui-color-selection-fg);
  }

  :host(:focus-visible) [part='control'] {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: calc(-1 * var(--ui-focus-ring-width));
  }

  :host([disabled]) [part='control'] {
    background: none;
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  .toggle {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: 24px;
    block-size: 24px;
    font-size: var(--ui-icon-size-sm);
  }

  .toggle svg[hidden] {
    display: none;
  }

  .toggle svg {
    transition: transform var(--ui-motion-duration-fast) var(--ui-motion-ease-standard);
  }

  :host(:dir(rtl)) .toggle svg {
    transform: scaleX(-1);
  }

  :host([expanded]) .toggle svg {
    transform: rotate(90deg);
  }

  [part='icon'] {
    display: inline-flex;
    flex: none;
  }

  [part='icon'][hidden] {
    display: none;
  }

  [part='label'] {
    flex: 1;
    min-inline-size: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .busy {
    display: inline-flex;
    flex: none;
    color: var(--ui-color-text-muted);
  }

  @media (prefers-reduced-motion: reduce) {
    .toggle svg {
      transition: none;
    }
  }

  @media (forced-colors: active) {
    :host([selected]) [part='control'] {
      background: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    :host(:focus-visible) [part='control'] {
      outline-color: Highlight;
    }

    :host([selected]:focus-visible) [part='control'] {
      outline-color: CanvasText;
    }

    :host([disabled]) [part='control'] {
      color: GrayText;
    }
  }
`;
