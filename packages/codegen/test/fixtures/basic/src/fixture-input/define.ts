import { define } from '@heliumui/core/define';
import { UiFixtureInput } from './fixture-input.js';

export * from './fixture-input.js';

define('ui-fixture-input', UiFixtureInput);

declare global {
  interface HTMLElementTagNameMap {
    'ui-fixture-input': UiFixtureInput;
  }
}
