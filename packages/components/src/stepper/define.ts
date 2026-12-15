import { define } from '@heliumui/core/define';
import { UiStep } from './step.js';
import { UiStepper } from './stepper.js';

export * from './step.js';
export * from './stepper.js';

define('ui-stepper', UiStepper);
define('ui-step', UiStep);

declare global {
  interface HTMLElementTagNameMap {
    'ui-stepper': UiStepper;
    'ui-step': UiStep;
  }
}
