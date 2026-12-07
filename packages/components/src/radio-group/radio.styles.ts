import { css } from 'lit';

// The host is the focusable radio (role through ElementInternals, tabindex from the group's
// roving tabindex), so the focus ring is drawn on the circle when the host has focus. The whole
// row is the target, at least 24px high (WCAG 2.5.8).
export default css`
  :host {
    display: flex;
    inline-size: fit-content;
    align-items: center;
    gap: var(--ui-space-2);
    min-block-size: 24px;
    --_size: var(--ui-radio-size, var(--ui-icon-size-md));
    color: var(--ui-color-text-default);
    font: var(--ui-font-body-md);
    cursor: pointer;
    outline: none;
  }

  /* 1em keeps the circle visible if the token stylesheet is missing. */
  [part='control'] {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    inline-size: var(--_size, 1em);
    block-size: var(--_size, 1em);
    border: var(--ui-border-width) solid var(--ui-color-border-strong);
    border-radius: var(--ui-radius-full);
    background: var(--ui-color-control-bg);
  }

  [part='icon'] {
    inline-size: 40%;
    block-size: 40%;
    border-radius: var(--ui-radius-full);
    background: var(--ui-color-action-primary-fg);
    opacity: 0;
  }

  :host(:state(checked)) [part='control'] {
    border-color: transparent;
    background: var(--ui-radio-checked-bg, var(--ui-color-action-primary-bg));
  }

  :host(:state(checked)) [part='icon'] {
    opacity: 1;
  }

  :host(:focus-visible) [part='control'] {
    outline: var(--ui-focus-ring-width) solid var(--ui-color-focus-ring);
    outline-offset: var(--ui-focus-ring-offset);
  }

  /* The group adds data-user-invalid to its radios while its error shows. */
  :host([data-user-invalid]) [part='control'] {
    border-color: var(--ui-color-border-danger);
  }

  :host([disabled]) {
    color: var(--ui-color-text-disabled);
    cursor: not-allowed;
  }

  :host([disabled]) [part='control'] {
    opacity: var(--ui-opacity-disabled);
  }

  @media (forced-colors: active) {
    [part='control'] {
      border-color: CanvasText;
      background: Canvas;
    }

    :host(:state(checked)) [part='control'] {
      border-color: Highlight;
      background: Canvas;
    }

    [part='icon'] {
      background: Highlight;
    }

    :host(:focus-visible) [part='control'] {
      outline-color: Highlight;
    }

    :host([disabled]) {
      color: GrayText;
    }

    :host([disabled]) [part='control'] {
      border-color: GrayText;
    }
  }
`;
