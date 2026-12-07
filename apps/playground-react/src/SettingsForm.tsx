'use client';
import { useState, version } from 'react';
import type { FormEvent } from 'react';
import {
  Button,
  Checkbox,
  CheckboxGroup,
  Option,
  OptionGroup,
  Radio,
  RadioGroup,
  Select,
  Switch,
  Textarea,
} from '@heliumui/react';

/** The state the form starts from, and returns to on reset. */
const initial = { bio: '', topics: [] as string[], alerts: true, plan: '', country: '' };

/**
 * Scenario `/scenarios/settings-form` (e2e/README.md): a controlled `Textarea`, `CheckboxGroup`,
 * `Switch`, `RadioGroup` and `Select` (state set on every render), a native submit whose FormData is shown as a query
 * string, and a native reset that the form's `onReset` mirrors into the state. Shared by the
 * Vite (React 18 and 19) and Next.js builds.
 */
export function SettingsForm() {
  const [bio, setBio] = useState(initial.bio);
  const [topics, setTopics] = useState(initial.topics);
  const [alerts, setAlerts] = useState(initial.alerts);
  const [plan, setPlan] = useState(initial.plan);
  const [country, setCountry] = useState(initial.country);
  const [events, setEvents] = useState<string[]>([]);
  const [result, setResult] = useState('');
  const log = (event: string) => setEvents((list) => [...list, event]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setResult(new URLSearchParams(data as unknown as Record<string, string>).toString());
  };

  // The controls reset themselves (formResetCallback) without events; put the state back too.
  const reset = () => {
    setBio(initial.bio);
    setTopics(initial.topics);
    setAlerts(initial.alerts);
    setPlan(initial.plan);
    setCountry(initial.country);
    setResult('');
  };

  return (
    <>
      <h1>Settings form</h1>
      <p data-testid="framework">React {version}</p>
      <form data-testid="settings-form" onSubmit={submit} onReset={reset}>
        <Textarea
          label="Bio"
          name="bio"
          hint="At least 10 characters."
          required
          minlength={10}
          maxlength={200}
          value={bio}
          onInput={(e) => {
            setBio(e.currentTarget.value);
            log('input:bio');
          }}
          onChange={() => log('change:bio')}
        />
        <CheckboxGroup
          label="Topics"
          name="topics"
          required
          values={topics}
          onChange={(e) => {
            setTopics(e.currentTarget.values);
            log('change:topics');
          }}
        >
          <Checkbox label="News" value="news" />
          <Checkbox label="Events" value="events" />
          <Checkbox label="Offers" value="offers" />
        </CheckboxGroup>
        <Switch
          label="Email alerts"
          name="alerts"
          defaultChecked
          checked={alerts}
          onChange={(e) => {
            setAlerts(e.currentTarget.checked);
            log('change:alerts');
          }}
        />
        <RadioGroup
          label="Plan"
          name="plan"
          required
          value={plan}
          onChange={(e) => {
            setPlan(e.currentTarget.value);
            log('change:plan');
          }}
        >
          <Radio label="Free" value="free" />
          <Radio label="Pro" value="pro" />
          <Radio label="Team" value="team" />
        </RadioGroup>
        <Select
          label="Country"
          name="country"
          placeholder="Choose a country"
          required
          value={country}
          onChange={(e) => {
            setCountry(e.currentTarget.value);
            log('change:country');
          }}
        >
          <OptionGroup label="Europe">
            <Option value="de">Germany</Option>
            <Option value="fr">France</Option>
          </OptionGroup>
          <OptionGroup label="Asia">
            <Option value="jp">Japan</Option>
            <Option value="kp" disabled>
              North Korea
            </Option>
          </OptionGroup>
        </Select>
        <div className="actions">
          <Button type="submit" variant="primary">
            Submit
          </Button>
          <Button type="reset">Reset</Button>
          <Button
            type="button"
            onClick={() => {
              setBio('Hello from code');
              setTopics(['events', 'offers']);
              setAlerts(false);
              setPlan('pro');
              setCountry('fr');
            }}
          >
            Fill from code
          </Button>
        </div>
      </form>
      <dl>
        <dt>Bio (bound)</dt>
        <dd>
          <output data-testid="bio-value">{bio}</output>
        </dd>
        <dt>Topics (bound)</dt>
        <dd>
          <output data-testid="topics-value">{topics.join(',')}</output>
        </dd>
        <dt>Email alerts (bound)</dt>
        <dd>
          <output data-testid="alerts-value">{String(alerts)}</output>
        </dd>
        <dt>Plan (bound)</dt>
        <dd>
          <output data-testid="plan-value">{plan}</output>
        </dd>
        <dt>Country (bound)</dt>
        <dd>
          <output data-testid="country-value">{country}</output>
        </dd>
        <dt>Events</dt>
        <dd>
          <output data-testid="event-log">{events.join(' ')}</output>
        </dd>
        <dt>Submitted FormData</dt>
        <dd>
          <output data-testid="form-result">{result}</output>
        </dd>
      </dl>
    </>
  );
}
