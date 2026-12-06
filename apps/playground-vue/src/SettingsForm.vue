<script setup lang="ts">
// Scenario `/scenarios/settings-form` (e2e/README.md): `v-model` on the UiTextarea,
// UiCheckboxGroup, UiSwitch and UiRadioGroup wrappers, a native submit whose FormData is shown as a query
// string, and a native reset mirrored into the refs. Shared by the Vite and Nuxt builds.
import { ref, version } from 'vue';
import { UiCheckboxGroup, UiRadioGroup, UiSwitch, UiTextarea } from '@heliumui/vue';
// Elements without a wrapper are used natively; import them to define them.
import '@heliumui/ui/button';
import '@heliumui/ui/checkbox';

/** The state the form starts from, and returns to on reset. */
const initial = { bio: '', topics: [] as string[], alerts: true, plan: '' };

const bio = ref(initial.bio);
const topics = ref(initial.topics);
const alerts = ref(initial.alerts);
const plan = ref(initial.plan);
const events = ref<string[]>([]);
const result = ref('');
const log = (event: string) => events.value.push(event);

function fill() {
  bio.value = 'Hello from code';
  topics.value = ['events', 'offers'];
  alerts.value = false;
  plan.value = 'pro';
}

// The controls reset themselves (formResetCallback) without events; reset the refs too.
function reset() {
  bio.value = initial.bio;
  topics.value = initial.topics;
  alerts.value = initial.alerts;
  plan.value = initial.plan;
  result.value = '';
}

function submit(event: Event) {
  event.preventDefault();
  const data = new FormData(event.target as HTMLFormElement);
  result.value = new URLSearchParams(data as unknown as Record<string, string>).toString();
}
</script>

<template>
  <h1>Settings form</h1>
  <p data-testid="framework">Vue {{ version }}</p>
  <form data-testid="settings-form" @submit="submit" @reset="reset">
    <UiTextarea
      v-model="bio"
      label="Bio"
      name="bio"
      hint="At least 10 characters."
      required
      :minlength="10"
      :maxlength="200"
      @input="log('input:bio')"
      @change="log('change:bio')"
    />
    <UiCheckboxGroup
      v-model="topics"
      label="Topics"
      name="topics"
      required
      @change="log('change:topics')"
    >
      <ui-checkbox label="News" value="news"></ui-checkbox>
      <ui-checkbox label="Events" value="events"></ui-checkbox>
      <ui-checkbox label="Offers" value="offers"></ui-checkbox>
    </UiCheckboxGroup>
    <UiSwitch
      v-model="alerts"
      label="Email alerts"
      name="alerts"
      :default-checked="true"
      @change="log('change:alerts')"
    />
    <UiRadioGroup v-model="plan" label="Plan" name="plan" required @change="log('change:plan')">
      <ui-radio label="Free" value="free"></ui-radio>
      <ui-radio label="Pro" value="pro"></ui-radio>
      <ui-radio label="Team" value="team"></ui-radio>
    </UiRadioGroup>
    <div class="actions">
      <ui-button type="submit" variant="primary">Submit</ui-button>
      <ui-button type="reset">Reset</ui-button>
      <ui-button type="button" @click="fill">Fill from code</ui-button>
    </div>
  </form>
  <dl>
    <dt>Bio (bound)</dt>
    <dd>
      <output data-testid="bio-value">{{ bio }}</output>
    </dd>
    <dt>Topics (bound)</dt>
    <dd>
      <output data-testid="topics-value">{{ topics.join(',') }}</output>
    </dd>
    <dt>Email alerts (bound)</dt>
    <dd>
      <output data-testid="alerts-value">{{ alerts }}</output>
    </dd>
    <dt>Plan (bound)</dt>
    <dd>
      <output data-testid="plan-value">{{ plan }}</output>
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
