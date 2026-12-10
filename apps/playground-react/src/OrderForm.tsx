'use client';
import { useState, version } from 'react';
import type { FormEvent } from 'react';
import { Button, Combobox } from '@heliumui/react';

/** Fixed options, at module scope so the reference is stable across renders. */
const countries = [
  { value: 'at', label: 'Austria' },
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
  { value: 'gr', label: 'Greece' },
];

/**
 * Scenario `/scenarios/order-form` (e2e/README.md): a controlled `Combobox` (value set on
 * every render, state from `onInput`), a native submit whose FormData is shown as a query
 * string, and a native reset that the form's `onReset` mirrors into the state. Shared by the
 * Vite (React 18 and 19) and Next.js builds.
 */
export function OrderForm() {
  const [country, setCountry] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [result, setResult] = useState('');
  const log = (event: string) => setEvents((list) => [...list, event]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setResult(new URLSearchParams(data as unknown as Record<string, string>).toString());
  };

  return (
    <>
      <h1>Order form</h1>
      <p data-testid="framework">React {version}</p>
      <form
        data-testid="order-form"
        onSubmit={submit}
        onReset={() => {
          setCountry('');
          setResult('');
        }}
      >
        <Combobox
          label="Country"
          name="country"
          required
          options={countries}
          value={country}
          onInput={(e) => {
            setCountry(e.currentTarget.value);
            log('input:country');
          }}
          onChange={() => log('change:country')}
        />
        <div className="actions">
          <Button type="submit" variant="primary">
            Submit
          </Button>
          <Button type="reset">Reset</Button>
          <Button type="button" onClick={() => setCountry('gr')}>
            Fill from code
          </Button>
        </div>
      </form>
      <dl>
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
