import { css } from 'lit';
import { focusRing } from '@heliumui/core/styles';

export default css`
  :host {
    display: inline-flex;
    align-items: center;
    gap: var(--ui-space-gap-sm);
    font: var(--ui-font-body-md);
  }

  [part='icon'],
  .sep {
    display: inline-flex;
    color: var(--ui-color-text-muted);
  }

  :host(:first-child) [part='icon'] {
    display: none;
  }

  [part='control'] {
    overflow: hidden;
    max-inline-size: var(--ui-breadcrumb-item-max-width, 16rem);
    border-radius: var(--ui-radius-sm);
    color: var(--ui-color-text-muted);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  a[part='control'] {
    color: var(--ui-color-text-link);
    text-decoration: none;
  }

  a[part='control']:hover {
    color: var(--ui-color-text-link-hover);
    text-decoration: underline;
  }

  [part='control'][aria-current] {
    color: var(--ui-color-text-default);
    font-weight: var(--ui-font-weight-medium);
  }

  button {
    min-inline-size: 24px;
    min-block-size: 24px;
    padding: 0 var(--ui-space-1);
    border: 0;
    border-radius: var(--ui-radius-sm);
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  button:hover {
    background: var(--ui-color-action-ghost-bg-hover);
  }

  ${focusRing('a')}
  ${focusRing('button')}

  @media (forced-colors: active) {
    a {
      color: LinkText;
    }
  }
`;
