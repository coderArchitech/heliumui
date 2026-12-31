import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// A manual popover in the top layer, fixed to the bottom inline-end corner. The panel itself
// lets clicks through between toasts (pointer-events: none); the toasts take them.
export default css`
  :host {
    display: contents;
  }

  [part='panel'] {
    position: fixed;
    inset: auto;
    /* Space for a modal drawer's footer (set by ui-drawer while it is open, see its source). */
    inset-block-end: calc(var(--ui-space-4) + var(--ui-toast-region-offset, 0px));
    inset-inline-end: var(--ui-space-4);
    display: none;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--ui-space-gap-sm);
    max-block-size: calc(100dvh - 2 * var(--ui-space-4) - var(--ui-toast-region-offset, 0px));
    margin: 0;
    padding: 0;
    border: 0;
    overflow: visible;
    background: none;
    color: inherit;
    pointer-events: none;
  }

  [part='panel']:popover-open {
    display: flex;
  }

  ${focusRing('[part="panel"]')}
`;
