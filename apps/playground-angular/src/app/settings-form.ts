import { ChangeDetectionStrategy, Component, VERSION, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { UiModule } from '@heliumui/angular';

/** The state the form starts from, and returns to on reset. */
const initial = { bio: '', topics: [] as string[], alerts: true, plan: '', country: '' };

/**
 * Scenario `/scenarios/settings-form` (e2e/README.md): `ui-textarea` (`UiTextValueAccessor`) and
 * `ui-checkbox-group` (`UiMultiValueAccessor`), `ui-radio-group` and `ui-select`
 * (`UiSelectValueAccessor`) with Reactive Forms, `ui-switch` with `ngModel`,
 * a native submit whose FormData is shown as a query string, and a native reset mirrored into
 * the form model. `ngNoForm`: no `NgForm` on the `<form>`, so its reset is the browser's (the
 * controls keep their native validation too). OnPush, zoneless and with Zone.js.
 */
@Component({
  selector: 'app-settings-form',
  imports: [UiModule, ReactiveFormsModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Settings form</h1>
    <p data-testid="framework">Angular {{ version }} ({{ zone }})</p>
    <form data-testid="settings-form" ngNoForm (submit)="submit($event)" (reset)="reset()">
      <ui-textarea
        label="Bio"
        name="bio"
        hint="At least 10 characters."
        required
        [minlength]="10"
        [maxlength]="200"
        [formControl]="bio"
        (input)="log('input:bio')"
        (change)="log('change:bio')"
      ></ui-textarea>
      <ui-checkbox-group
        label="Topics"
        name="topics"
        required
        [formControl]="topics"
        (change)="log('change:topics')"
      >
        <ui-checkbox label="News" value="news"></ui-checkbox>
        <ui-checkbox label="Events" value="events"></ui-checkbox>
        <ui-checkbox label="Offers" value="offers"></ui-checkbox>
      </ui-checkbox-group>
      <ui-switch
        label="Email alerts"
        name="alerts"
        checked
        [(ngModel)]="alerts"
        (change)="log('change:alerts')"
      ></ui-switch>
      <ui-radio-group
        label="Plan"
        name="plan"
        required
        [formControl]="plan"
        (change)="log('change:plan')"
      >
        <ui-radio label="Free" value="free"></ui-radio>
        <ui-radio label="Pro" value="pro"></ui-radio>
        <ui-radio label="Team" value="team"></ui-radio>
      </ui-radio-group>
      <ui-select
        label="Country"
        name="country"
        placeholder="Choose a country"
        required
        [formControl]="country"
        (change)="log('change:country')"
      >
        <ui-option-group label="Europe">
          <ui-option value="de">Germany</ui-option>
          <ui-option value="fr">France</ui-option>
        </ui-option-group>
        <ui-option-group label="Asia">
          <ui-option value="jp">Japan</ui-option>
          <ui-option value="kp" disabled>North Korea</ui-option>
        </ui-option-group>
      </ui-select>
      <div class="actions">
        <ui-button type="submit" variant="primary">Submit</ui-button>
        <ui-button type="reset">Reset</ui-button>
        <ui-button type="button" (click)="fill()">Fill from code</ui-button>
      </div>
    </form>
    <dl>
      <dt>Bio (bound)</dt>
      <dd>
        <output data-testid="bio-value">{{ bioValue() }}</output>
      </dd>
      <dt>Topics (bound)</dt>
      <dd>
        <output data-testid="topics-value">{{ topicsValue().join(',') }}</output>
      </dd>
      <dt>Email alerts (bound)</dt>
      <dd>
        <output data-testid="alerts-value">{{ alerts() }}</output>
      </dd>
      <dt>Plan (bound)</dt>
      <dd>
        <output data-testid="plan-value">{{ planValue() }}</output>
      </dd>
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
export class SettingsFormComponent {
  readonly version = VERSION.full;
  readonly zone = 'Zone' in globalThis ? 'Zone.js' : 'zoneless';
  readonly bio = new FormControl(initial.bio, { nonNullable: true });
  readonly topics = new FormControl(initial.topics, { nonNullable: true });
  readonly plan = new FormControl(initial.plan, { nonNullable: true });
  readonly country = new FormControl(initial.country, { nonNullable: true });
  readonly bioValue = signal(initial.bio);
  readonly topicsValue = signal(initial.topics);
  readonly planValue = signal(initial.plan);
  readonly countryValue = signal(initial.country);
  readonly alerts = signal(initial.alerts);
  readonly events = signal<string[]>([]);
  readonly result = signal('');

  constructor() {
    this.bio.valueChanges.subscribe((value) => this.bioValue.set(value));
    this.topics.valueChanges.subscribe((value) => this.topicsValue.set(value));
    this.plan.valueChanges.subscribe((value) => this.planValue.set(value));
    this.country.valueChanges.subscribe((value) => this.countryValue.set(value));
  }

  log(event: string): void {
    this.events.update((list) => [...list, event]);
  }

  fill(): void {
    this.bio.setValue('Hello from code');
    this.topics.setValue(['events', 'offers']);
    this.alerts.set(false);
    this.plan.setValue('pro');
    this.country.setValue('fr');
  }

  /** The controls reset themselves (formResetCallback) without events; reset the model too. */
  reset(): void {
    this.bio.reset();
    this.topics.reset();
    this.plan.reset();
    this.country.reset();
    this.alerts.set(initial.alerts);
    this.result.set('');
  }

  submit(event: SubmitEvent): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    this.result.set(new URLSearchParams(data as unknown as Record<string, string>).toString());
  }
}
