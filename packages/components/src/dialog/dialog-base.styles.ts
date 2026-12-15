import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

// The header (title and close button), body and footer shared by ui-dialog and ui-drawer
// (DialogBase). The panel sets `--_pad`.
export default css`
  [part='header'] {
    display: flex;
    align-items: flex-start;
    gap: var(--ui-space-gap-md);
    padding: var(--_pad);
    padding-block-end: 0;
  }

  [part='label'] {
    flex: 1;
    margin: 0;
    font: var(--ui-font-heading-sm);
  }

  [part='control'] {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    inline-size: 24px;
    block-size: 24px;
    margin: 0;
    margin-inline-start: auto;
    padding: 0;
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: inherit;
    font-size: var(--ui-icon-size-md);
    cursor: pointer;
  }

  [part='control']:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  ${focusRing('[part="control"]')}

  [part='body'] {
    flex: 1;
    min-block-size: 0;
    padding: var(--_pad);
    overflow-y: auto;
  }

  [part='footer'] {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--ui-space-gap-sm);
    padding: var(--_pad);
    padding-block-start: 0;
  }
`;
