'use client';
import { useState, version } from 'react';
import type { FormEvent } from 'react';
import { Button, DatePicker, DateRangePicker } from '@heliumui/react';

/** A fixed preset, so the scenario does not depend on today. Module scope: a stable reference. */
const presets = [{ label: 'Christmas week', start: '2026-12-21', end: '2026-12-27' }];

/**
 * Scenario `/scenarios/date-form` (e2e/README.md): a controlled `DatePicker` and
 * `DateRangePicker` (value set on every render, state from `onChange`), a native submit whose FormData is shown as a query
 * string, and a native reset that the form's `onReset` mirrors into the state. Shared by the
 * Vite (React 18 and 19) and Next.js builds.
 */
export function DateForm() {
  const [start, setStart] = useState('');
  const [stay, setStay] = useState('');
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
      <h1>Date form</h1>
      <p data-testid="framework">React {version}</p>
      <form
        data-testid="date-form"
        lang="en-US"
        onSubmit={submit}
        onReset={() => {
          setStart('');
          setStay('');
          setResult('');
        }}
      >
        <DatePicker
          label="Start date"
          name="start"
          hint="From January 2026"
          min="2026-01-01"
          required
          value={start}
          onInput={() => log('input:start')}
          onChange={(e) => {
            setStart(e.currentTarget.value);
            log('change:start');
          }}
        />
        <DateRangePicker
          label="Stay"
          name="stay"
          presets={presets}
          value={stay}
          onInput={() => log('input:stay')}
          onChange={(e) => {
            setStay(e.currentTarget.value);
            log('change:stay');
          }}
        />
        <div className="actions">
          <Button type="submit" variant="primary">
            Submit
          </Button>
          <Button type="reset">Reset</Button>
          <Button
            type="button"
            onClick={() => {
              setStart('2026-11-26');
              setStay('2026-12-01/2026-12-05');
            }}
          >
            Fill from code
          </Button>
        </div>
      </form>
      <dl>
        <dt>Start date (bound)</dt>
        <dd>
          <output data-testid="start-value">{start}</output>
        </dd>
        <dt>Stay (bound)</dt>
        <dd>
          <output data-testid="stay-value">{stay}</output>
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
