import { css } from 'lit';

// The public hooks of ui-combobox, mapped onto the shared combobox styles' private variables.
export default css`
  :host {
    --_radius: var(--ui-combobox-radius, var(--ui-radius-control));
    --_height: var(--ui-combobox-height);
    --_bg: var(--ui-combobox-bg, var(--ui-color-control-bg));
    --_border-color: var(--ui-combobox-border-color, var(--ui-color-border-default));
    --_panel-max: var(--ui-combobox-panel-max-height, 20rem);
  }
`;
