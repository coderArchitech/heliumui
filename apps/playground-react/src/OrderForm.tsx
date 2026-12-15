'use client';
import { useState, version } from 'react';
import type { FormEvent } from 'react';
import {
  Button,
  Combobox,
  FileUpload,
  MultiSelect,
  NumberInput,
  Segment,
  SegmentedControl,
} from '@heliumui/react';

/** Fixed options, at module scope so the reference is stable across renders. */
const countries = [
  { value: 'at', label: 'Austria' },
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
  { value: 'gr', label: 'Greece' },
];
const tagOptions = [
  { value: 'gift', label: 'Gift wrap' },
  { value: 'express', label: 'Express' },
  { value: 'fragile', label: 'Fragile' },
];

/** FormData as a query string; files show their names. */
const query = (data: FormData) =>
  new URLSearchParams(
    [...data].map(([key, value]) => [key, typeof value === 'string' ? value : value.name]),
  ).toString();

/** The bound number as text: empty for `NaN` (an empty field). */
const show = (n: number) => (Number.isNaN(n) ? '' : String(n));

/**
 * Scenario `/scenarios/order-form` (e2e/README.md): a controlled `Combobox` (value set on
 * every render, state from `onInput`), a controlled `NumberInput` (`valueAsNumber`), a
 * controlled `FileUpload` (`files` + `onChange`), a controlled `MultiSelect` (the `values`
 * array + `onChange`), a controlled `SegmentedControl` (`value` + `onChange`), a native
 * submit whose FormData is shown as a query
 * string, and a native reset that the form's `onReset` mirrors into the state. Shared by the
 * Vite (React 18 and 19) and Next.js builds.
 */
export function OrderForm() {
  const [country, setCountry] = useState('');
  const [quantity, setQuantity] = useState(NaN);
  const [files, setFiles] = useState<File[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [delivery, setDelivery] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [result, setResult] = useState('');
  const log = (event: string) => setEvents((list) => [...list, event]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setResult(query(data));
  };

  return (
    <>
      <h1>Order form</h1>
      <p data-testid="framework">React {version}</p>
      <form
        data-testid="order-form"
        lang="en-US"
        onSubmit={submit}
        onReset={() => {
          setCountry('');
          setQuantity(NaN);
          setFiles([]);
          setTags([]);
          setDelivery('');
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
        <NumberInput
          label="Quantity"
          name="quantity"
          min={1}
          max={99}
          valueAsNumber={quantity}
          onInput={(e) => {
            setQuantity(e.currentTarget.valueAsNumber);
            log('input:quantity');
          }}
          onChange={() => log('change:quantity')}
        />
        <FileUpload
          label="Attachments"
          name="attachments"
          accept=".pdf,.txt"
          maxSize={1000000}
          multiple
          files={files}
          onInput={() => log('input:attachments')}
          onChange={(e) => {
            setFiles(e.currentTarget.files);
            log('change:attachments');
          }}
        />
        <MultiSelect
          label="Tags"
          name="tags"
          options={tagOptions}
          values={tags}
          onInput={() => log('input:tags')}
          onChange={(e) => {
            setTags(e.currentTarget.values);
            log('change:tags');
          }}
        />
        <SegmentedControl
          label="Delivery"
          name="delivery"
          value={delivery}
          onInput={() => log('input:delivery')}
          onChange={(e) => {
            setDelivery(e.currentTarget.value);
            log('change:delivery');
          }}
        >
          <Segment label="Standard" value="standard" />
          <Segment label="Express" value="express" />
          <Segment label="Pickup" value="pickup" />
        </SegmentedControl>
        <div className="actions">
          <Button type="submit" variant="primary">
            Submit
          </Button>
          <Button type="reset">Reset</Button>
          <Button
            type="button"
            onClick={() => {
              setCountry('gr');
              setQuantity(5);
              setFiles([new File(['%PDF-1.7'], 'order.pdf', { type: 'application/pdf' })]);
              setTags(['gift', 'fragile']);
              setDelivery('express');
            }}
          >
            Fill from code
          </Button>
        </div>
      </form>
      <dl>
        <dt>Country (bound)</dt>
        <dd>
          <output data-testid="country-value">{country}</output>
        </dd>
        <dt>Quantity (bound)</dt>
        <dd>
          <output data-testid="quantity-value">{show(quantity)}</output>
        </dd>
        <dt>Attachments (bound)</dt>
        <dd>
          <output data-testid="attachments-value">{files.map((f) => f.name).join(',')}</output>
        </dd>
        <dt>Tags (bound)</dt>
        <dd>
          <output data-testid="tags-value">{tags.join(',')}</output>
        </dd>
        <dt>Delivery (bound)</dt>
        <dd>
          <output data-testid="delivery-value">{delivery}</output>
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
