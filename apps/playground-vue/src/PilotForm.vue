<script setup lang="ts">
// Scenario `/scenarios/pilot-form` (e2e/README.md): `v-model` on the UiInput and UiCheckbox
// wrappers, a raw `<ui-button>` with native events, and a native submit whose FormData is shown
// as JSON. Shared by the Vite and Nuxt builds.
import { ref, version } from 'vue';
import { UiCheckbox, UiInput } from '@heliumui/vue';
// Elements without a wrapper are used natively; import them to define them.
import '@heliumui/ui/button';

const email = ref('');
const terms = ref(false);
const clicks = ref(0);
const events = ref<string[]>([]);
const result = ref('');
const log = (event: string) => events.value.push(event);

function fill() {
  email.value = 'ada@example.com';
  terms.value = true;
}

function submit(event: Event) {
  event.preventDefault();
  result.value = JSON.stringify(Object.fromEntries(new FormData(event.target as HTMLFormElement)));
}
</script>

<template>
  <h1>Pilot form</h1>
  <p data-testid="framework">Vue {{ version }}</p>
  <form data-testid="pilot-form" @submit="submit">
    <UiInput
      v-model="email"
      label="Email"
      type="email"
      name="email"
      hint="We never share it."
      required
      clearable
      @input="log('input:email')"
      @change="log('change:email')"
    />
    <UiCheckbox
      v-model="terms"
      label="Accept terms"
      name="terms"
      required
      @change="log('change:terms')"
    />
    <div class="actions">
      <ui-button type="submit" variant="primary" @click="clicks++">Submit</ui-button>
      <ui-button type="button" @click="fill">Fill from code</ui-button>
      <ui-button type="button" :disabled="true">Disabled</ui-button>
    </div>
  </form>
  <dl>
    <dt>Email (bound)</dt>
    <dd>
      <output data-testid="email-value">{{ email }}</output>
    </dd>
    <dt>Terms (bound)</dt>
    <dd>
      <output data-testid="terms-value">{{ terms }}</output>
    </dd>
    <dt>Submit clicks</dt>
    <dd>
      <output data-testid="click-count">{{ clicks }}</output>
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
