'use client';
import { useState, version } from 'react';
import type { FormEvent } from 'react';
import { Button, Checkbox, Input } from '@heliumui/react';

/**
 * Scenario `/scenarios/pilot-form` (e2e/README.md): a controlled `Input` and `Checkbox`
 * (state set on every render), `Button` events, and a native submit whose FormData is shown as
 * JSON. Shared by the Vite (React 18 and 19) and Next.js builds.
 */
export function PilotForm() {
  const [email, setEmail] = useState('');
  const [terms, setTerms] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [events, setEvents] = useState<string[]>([]);
  const [result, setResult] = useState('');
  const log = (event: string) => setEvents((list) => [...list, event]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResult(JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))));
  };

  return (
    <>
      <h1>Pilot form</h1>
      <p data-testid="framework">React {version}</p>
      <form data-testid="pilot-form" onSubmit={submit}>
        <Input
          label="Email"
          type="email"
          name="email"
          hint="We never share it."
          required
          clearable
          value={email}
          onInput={(e) => {
            setEmail(e.currentTarget.value);
            log('input:email');
          }}
          onChange={() => log('change:email')}
        />
        <Checkbox
          label="Accept terms"
          name="terms"
          required
          checked={terms}
          onChange={(e) => {
            setTerms(e.currentTarget.checked);
            log('change:terms');
          }}
        />
        <div className="actions">
          <Button type="submit" variant="primary" onClick={() => setClicks((n) => n + 1)}>
            Submit
          </Button>
          <Button
            type="button"
            onClick={() => {
              setEmail('ada@example.com');
              setTerms(true);
            }}
          >
            Fill from code
          </Button>
          <Button type="button" disabled>
            Disabled
          </Button>
        </div>
      </form>
      <dl>
        <dt>Email (bound)</dt>
        <dd>
          <output data-testid="email-value">{email}</output>
        </dd>
        <dt>Terms (bound)</dt>
        <dd>
          <output data-testid="terms-value">{String(terms)}</output>
        </dd>
        <dt>Submit clicks</dt>
        <dd>
          <output data-testid="click-count">{clicks}</output>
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
