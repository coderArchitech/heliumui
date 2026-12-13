<script setup lang="ts">
// Scenario `/scenarios/order-form` (e2e/README.md): `v-model` on the UiCombobox,
// UiNumberInput, UiFileUpload, UiMultiSelect (an array) and UiSegmentedControl wrappers, a
// native submit whose FormData is shown as a query string, and a native reset mirrored into
// the ref. Shared by the Vite and Nuxt builds.
import { ref, version } from 'vue';
import {
  UiCombobox,
  UiFileUpload,
  UiMultiSelect,
  UiNumberInput,
  UiSegmentedControl,
} from '@heliumui/vue';
// Elements without a wrapper are used natively; import them to define them.
import '@heliumui/ui/button';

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
const country = ref('');
// `v-model` on UiNumberInput is `valueAsNumber`: `NaN` for an empty field.
const quantity = ref(NaN);
const show = (n: number) => (Number.isNaN(n) ? '' : String(n));
// `v-model` on UiFileUpload is `files`.
const files = ref<File[]>([]);
// `v-model` on UiMultiSelect is the `values` array.
const tags = ref<string[]>([]);
const delivery = ref('');
const events = ref<string[]>([]);
const result = ref('');
const log = (event: string) => events.value.push(event);

// The controls reset themselves (formResetCallback) without events; reset the refs too.
function reset() {
  country.value = '';
  quantity.value = NaN;
  files.value = [];
  tags.value = [];
  delivery.value = '';
  result.value = '';
}

function fill() {
  country.value = 'gr';
  quantity.value = 5;
  files.value = [new File(['%PDF-1.7'], 'order.pdf', { type: 'application/pdf' })];
  tags.value = ['gift', 'fragile'];
  delivery.value = 'express';
}

function submit(event: Event) {
  event.preventDefault();
  const data = new FormData(event.target as HTMLFormElement);
  // Files show their names.
  const entries = [...data].map(([key, value]) => [
    key,
    typeof value === 'string' ? value : value.name,
  ]);
  result.value = new URLSearchParams(entries).toString();
}
</script>

<template>
  <h1>Order form</h1>
  <p data-testid="framework">Vue {{ version }}</p>
  <form data-testid="order-form" lang="en-US" @submit="submit" @reset="reset">
    <UiCombobox
      v-model="country"
      label="Country"
      name="country"
      required
      :options.prop="countries"
      @input="log('input:country')"
      @change="log('change:country')"
    />
    <UiNumberInput
      v-model="quantity"
      label="Quantity"
      name="quantity"
      min="1"
      max="99"
      @input="log('input:quantity')"
      @change="log('change:quantity')"
    />
    <UiFileUpload
      v-model="files"
      label="Attachments"
      name="attachments"
      accept=".pdf,.txt"
      max-size="1000000"
      multiple
      @input="log('input:attachments')"
      @change="log('change:attachments')"
    />
    <UiMultiSelect
      v-model="tags"
      label="Tags"
      name="tags"
      :options.prop="tagOptions"
      @input="log('input:tags')"
      @change="log('change:tags')"
    />
    <UiSegmentedControl
      v-model="delivery"
      label="Delivery"
      name="delivery"
      @input="log('input:delivery')"
      @change="log('change:delivery')"
    >
      <ui-segment label="Standard" value="standard"></ui-segment>
      <ui-segment label="Express" value="express"></ui-segment>
      <ui-segment label="Pickup" value="pickup"></ui-segment>
    </UiSegmentedControl>
    <div class="actions">
      <ui-button type="submit" variant="primary">Submit</ui-button>
      <ui-button type="reset">Reset</ui-button>
      <ui-button type="button" @click="fill">Fill from code</ui-button>
    </div>
  </form>
  <dl>
    <dt>Country (bound)</dt>
    <dd>
      <output data-testid="country-value">{{ country }}</output>
    </dd>
    <dt>Quantity (bound)</dt>
    <dd>
      <output data-testid="quantity-value">{{ show(quantity) }}</output>
    </dd>
    <dt>Attachments (bound)</dt>
    <dd>
      <output data-testid="attachments-value">{{ files.map((f) => f.name).join(',') }}</output>
    </dd>
    <dt>Tags (bound)</dt>
    <dd>
      <output data-testid="tags-value">{{ tags.join(',') }}</output>
    </dd>
    <dt>Delivery (bound)</dt>
    <dd>
      <output data-testid="delivery-value">{{ delivery }}</output>
    </dd>
    <dt>Events</dt>
    <dd>
      <output data-testid="event-log">{{ events.join(' ') }}</output>
    </dd>
    <dt>Submitted FormData</dt>
    <dd>
      <output data-testid="form-result">{{ result }}</output>
    </dd>
  </dl>
</template>
