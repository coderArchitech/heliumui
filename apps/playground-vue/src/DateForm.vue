<script setup lang="ts">
// Scenario `/scenarios/date-form` (e2e/README.md): `v-model` on the UiDatePicker wrapper, a
// native submit whose FormData is shown as a query string, and a native reset mirrored into
// the ref. Shared by the Vite and Nuxt builds.
import { ref, version } from 'vue';
import { UiDatePicker } from '@heliumui/vue';
// Elements without a wrapper are used natively; import them to define them.
import '@heliumui/ui/button';

const start = ref('');
const events = ref<string[]>([]);
const result = ref('');
const log = (event: string) => events.value.push(event);

// The picker resets itself (formResetCallback) without events; reset the ref too.
function reset() {
  start.value = '';
  result.value = '';
}

function submit(event: Event) {
  event.preventDefault();
  const data = new FormData(event.target as HTMLFormElement);
  result.value = new URLSearchParams(data as unknown as Record<string, string>).toString();
}
</script>

<template>
  <h1>Date form</h1>
  <p data-testid="framework">Vue {{ version }}</p>
  <form data-testid="date-form" lang="en-US" @submit="submit" @reset="reset">
    <UiDatePicker
      v-model="start"
      label="Start date"
      name="start"
      hint="From January 2026"
      min="2026-01-01"
      required
      @input="log('input:start')"
      @change="log('change:start')"
    />
    <div class="actions">
      <ui-button type="submit" variant="primary">Submit</ui-button>
      <ui-button type="reset">Reset</ui-button>
      <ui-button type="button" @click="start = '2026-11-26'">Fill from code</ui-button>
    </div>
  </form>
  <dl>
    <dt>Start date (bound)</dt>
    <dd>
      <output data-testid="start-value">{{ start }}</output>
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
