import { ChangeDetectionStrategy, Component, VERSION, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiModule } from '@heliumui/angular';

/**
 * Scenario `/scenarios/pilot-form` (e2e/README.md): `ui-input` with Reactive Forms, `ui-checkbox`
 * with `ngModel`, `ui-button` events, and a native submit whose FormData is shown as JSON.
 * OnPush, and the same template runs zoneless and with Zone.js.
 */
@Component({
  selector: 'app-pilot-form',
  imports: [UiModule, ReactiveFormsModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Pilot form</h1>
    <p data-testid="framework">Angular {{ version }} ({{ zone }})</p>
    <form data-testid="pilot-form" ngNativeValidate (submit)="submit($event)">
      <ui-input
        label="Email"
        type="email"
        name="email"
        hint="We never share it."
        required
        clearable
        [formControl]="email"
        (input)="log('input:email')"
        (change)="log('change:email')"
      ></ui-input>
      <ui-checkbox
        label="Accept terms"
        name="terms"
        required
        [(ngModel)]="terms"
        (change)="log('change:terms')"
      ></ui-checkbox>
      <div class="actions">
        <ui-button type="submit" variant="primary" (click)="clicks.set(clicks() + 1)"
          >Submit</ui-button
        >
        <ui-button type="button" (click)="fill()">Fill from code</ui-button>
        <ui-button type="button" [disabled]="true">Disabled</ui-button>
      </div>
    </form>
    <dl>
      <dt>Email (bound)</dt>
      <dd>
        <output data-testid="email-value">{{ emailValue() }}</output>
      </dd>
      <dt>Terms (bound)</dt>
      <dd>
        <output data-testid="terms-value">{{ terms() }}</output>
      </dd>
      <dt>Submit clicks</dt>
      <dd>
        <output data-testid="click-count">{{ clicks() }}</output>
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
export class PilotFormComponent {
  readonly version = VERSION.full;
  readonly zone = 'Zone' in globalThis ? 'Zone.js' : 'zoneless';
  readonly email = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  readonly emailValue = signal('');
  readonly terms = signal(false);
  readonly clicks = signal(0);
  readonly events = signal<string[]>([]);
  readonly result = signal('');

  constructor() {
    this.email.valueChanges.subscribe((value) => this.emailValue.set(value));
  }

  log(event: string): void {
    this.events.update((list) => [...list, event]);
  }

  fill(): void {
    this.email.setValue('ada@example.com');
    this.terms.set(true);
  }

  submit(event: SubmitEvent): void {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target as HTMLFormElement));
    this.result.set(JSON.stringify(data));
  }
}
