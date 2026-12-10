<script setup lang="ts">
// Scenario `/scenarios/order-form` (e2e/README.md): `v-model` on the UiCombobox wrapper, a
// native submit whose FormData is shown as a query string, and a native reset mirrored into
// the ref. Shared by the Vite and Nuxt builds.
import { ref, version } from 'vue';
import { UiCombobox } from '@heliumui/vue';
// Elements without a wrapper are used natively; import them to define them.
import '@heliumui/ui/button';

const countries = [
  { value: 'at', label: 'Austria' },
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France' },
  { value: 'gr', label: 'Greece' },
];
const country = ref('');
const events = ref<string[]>([]);
const result = ref('');
const log = (event: string) => events.value.push(event);

// The controls reset themselves (formResetCallback) without events; reset the refs too.
function reset() {
  country.value = '';
  result.value = '';
}

function submit(event: Event) {
  event.preventDefault();
  const data = new FormData(event.target as HTMLFormElement);
  result.value = new URLSearchParams(data as unknown as Record<string, string>).toString();
}
</script>

<template>
  <h1>Order form</h1>
  <p data-testid="framework">Vue {{ version }}</p>
  <form data-testid="order-form" @submit="submit" @reset="reset">
    <UiCombobox
      v-model="country"
      label="Country"
      name="country"
      required
      :options.prop="countries"
      @input="log('input:country')"
      @change="log('change:country')"
    />
    <div class="actions">
      <ui-button type="submit" variant="primary">Submit</ui-button>
      <ui-button type="reset">Reset</ui-button>
      <ui-button type="button" @click="country = 'gr'">Fill from code</ui-button>
    </div>
  </form>
  <dl>
    <dt>Country (bound)</dt>
    <dd>
      <output data-testid="country-value">{{ country }}</output>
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
