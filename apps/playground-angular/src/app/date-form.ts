import { ChangeDetectionStrategy, Component, VERSION, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { UiModule } from '@heliumui/angular';

/**
 * Scenario `/scenarios/date-form` (e2e/README.md): `ui-date-picker` and
 * `ui-date-range-picker` with Reactive Forms
 * (`UiSelectValueAccessor`: writes `value`, reads it on `change`), a native submit whose
 * FormData is shown as a query string, and a native reset mirrored into the form model.
 * `ngNoForm` keeps the browser's own reset and validation. OnPush, zoneless and with Zone.js.
 */
@Component({
  selector: 'app-date-form',
  imports: [UiModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Date form</h1>
    <p data-testid="framework">Angular {{ version }} ({{ zone }})</p>
    <form data-testid="date-form" lang="en-US" ngNoForm (submit)="submit($event)" (reset)="reset()">
      <ui-date-picker
        label="Start date"
        name="start"
        hint="From January 2026"
        min="2026-01-01"
        required
        [formControl]="start"
        (input)="log('input:start')"
        (change)="log('change:start')"
      ></ui-date-picker>
      <ui-date-range-picker
        label="Stay"
        name="stay"
        [presets]="presets"
        [formControl]="stay"
        (input)="log('input:stay')"
        (change)="log('change:stay')"
      ></ui-date-range-picker>
      <div class="actions">
        <ui-button type="submit" variant="primary">Submit</ui-button>
        <ui-button type="reset">Reset</ui-button>
        <ui-button type="button" (click)="fill()">Fill from code</ui-button>
      </div>
    </form>
    <dl>
      <dt>Start date (bound)</dt>
      <dd>
        <output data-testid="start-value">{{ startValue() }}</output>
      </dd>
      <dt>Stay (bound)</dt>
      <dd>
        <output data-testid="stay-value">{{ stayValue() }}</output>
      </dd>
      <dt>Events</dt>
      <dd>
        <output data-testid="event-log">{{ events().join(' ') }}</output>
      </dd>
      <dt>Submitted FormData</dt>
      <dd>
        <output data-testid="form-result">{{ result() }}</output>
      </dd>
    </dl>
  `,
})
export class DateFormComponent {
  readonly version = VERSION.full;
  readonly zone = 'Zone' in globalThis ? 'Zone.js' : 'zoneless';
  readonly start = new FormControl('', { nonNullable: true });
  readonly startValue = signal('');
  readonly stay = new FormControl('', { nonNullable: true });
  readonly stayValue = signal('');
  /** A fixed preset, so the scenario does not depend on today. */
  readonly presets = [{ label: 'Christmas week', start: '2026-12-21', end: '2026-12-27' }];
  readonly events = signal<string[]>([]);
  readonly result = signal('');

  constructor() {
    this.start.valueChanges.subscribe((value) => this.startValue.set(value));
    this.stay.valueChanges.subscribe((value) => this.stayValue.set(value));
  }

  log(event: string): void {
    this.events.update((list) => [...list, event]);
  }

  fill(): void {
    this.start.setValue('2026-11-26');
    this.stay.setValue('2026-12-01/2026-12-05');
  }

  /** The pickers reset themselves (formResetCallback) without events; reset the model too. */
  reset(): void {
    this.start.reset();
    this.stay.reset();
    this.result.set('');
  }

  submit(event: SubmitEvent): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.result.set(new URLSearchParams(data as unknown as Record<string, string>).toString());
  }
}
