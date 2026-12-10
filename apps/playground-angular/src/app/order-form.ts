import { ChangeDetectionStrategy, Component, VERSION, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { UiModule } from '@heliumui/angular';

/**
 * Scenario `/scenarios/order-form` (e2e/README.md): `ui-combobox` with Reactive Forms
 * (`UiTextValueAccessor`: writes `value`, reads it on `input`), a native submit whose FormData
 * is shown as a query string, and a native reset mirrored into the form model. `ngNoForm`
 * keeps the browser's own reset and validation. OnPush, zoneless and with Zone.js.
 */
@Component({
  selector: 'app-order-form',
  imports: [UiModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Order form</h1>
    <p data-testid="framework">Angular {{ version }} ({{ zone }})</p>
    <form data-testid="order-form" ngNoForm (submit)="submit($event)" (reset)="reset()">
      <ui-combobox
        label="Country"
        name="country"
        required
        [options]="countries"
        [formControl]="country"
        (input)="log('input:country')"
        (change)="log('change:country')"
      ></ui-combobox>
      <div class="actions">
        <ui-button type="submit" variant="primary">Submit</ui-button>
        <ui-button type="reset">Reset</ui-button>
        <ui-button type="button" (click)="country.setValue('gr')">Fill from code</ui-button>
      </div>
    </form>
    <dl>
      <dt>Country (bound)</dt>
      <dd>
        <output data-testid="country-value">{{ countryValue() }}</output>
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
export class OrderFormComponent {
  readonly version = VERSION.full;
  readonly zone = 'Zone' in globalThis ? 'Zone.js' : 'zoneless';
  readonly countries = [
    { value: 'at', label: 'Austria' },
    { value: 'de', label: 'Germany' },
    { value: 'fr', label: 'France' },
    { value: 'gr', label: 'Greece' },
  ];
  readonly country = new FormControl('', { nonNullable: true });
  readonly countryValue = signal('');
  readonly events = signal<string[]>([]);
  readonly result = signal('');

  constructor() {
    this.country.valueChanges.subscribe((value) => this.countryValue.set(value));
  }

  log(event: string): void {
    this.events.update((list) => [...list, event]);
  }

  /** The controls reset themselves (formResetCallback) without events; reset the model too. */
  reset(): void {
    this.country.reset();
    this.result.set('');
  }

  submit(event: SubmitEvent): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.result.set(new URLSearchParams(data as unknown as Record<string, string>).toString());
  }
}
