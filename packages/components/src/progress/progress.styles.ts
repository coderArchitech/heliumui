import { css } from 'lit';

// Kept small for the 1.5 kB `simple` budget: no comments inside the CSS (they ship).

export default css`
  :host {
    display: block;
    color: var(--ui-color-text-default);
    font: var(--ui-font-label-md);
  }

  [part='label'] {
    margin-block-end: var(--ui-space-gap-sm);
  }

  [part='control'] {
    position: relative;
    overflow: hidden;
    block-size: var(--ui-progress-height, var(--ui-space-2));
    border-radius: var(--ui-progress-radius, var(--ui-radius-full));
    background: var(--ui-progress-track-color, var(--ui-color-surface-sunken));
  }

  :host(:dir(rtl)) [part='control'] {
    transform: scaleX(-1);
  }

  .bar {
    block-size: 100%;
    background: var(--ui-progress-indicator-color, var(--ui-color-action-primary-bg));
    transform: scaleX(var(--_f));
    transform-origin: 0 50%;
    transition: transform var(--ui-motion-duration-base) var(--ui-motion-ease-standard);
  }

  .indeterminate {
    inline-size: 40%;
    transition: none;
    animation: ui-progress-slide 1.5s ease-in-out infinite;
  }

  @keyframes ui-progress-slide {
    from {
      transform: translateX(-100%);
    }

    to {
      transform: translateX(250%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .indeterminate {
      animation-duration: 4s;
    }
  }

  @media (forced-colors: active) {
    [part='control'] {
      border: var(--ui-border-width) solid CanvasText;
    }

    .bar {
      forced-color-adjust: none;
      background: Highlight;
    }
  }
`;
