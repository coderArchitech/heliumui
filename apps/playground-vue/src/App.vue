<script setup lang="ts">
// One page per scenario, picked by path (no router).
import DataGridScenario from './DataGridScenario.vue';
import DateForm from './DateForm.vue';
import OrderForm from './OrderForm.vue';
import Overlays from './Overlays.vue';
import PilotForm from './PilotForm.vue';
import SettingsForm from './SettingsForm.vue';

const path = location.pathname.replace(/\/$/, '');
</script>

<template>
  <PilotForm v-if="path === '/scenarios/pilot-form'" />
  <SettingsForm v-else-if="path === '/scenarios/settings-form'" />
  <Overlays v-else-if="path === '/scenarios/overlays'" />
  <DataGridScenario v-else-if="path === '/scenarios/data-grid'" />
  <DateForm v-else-if="path === '/scenarios/date-form'" />
  <OrderForm v-else-if="path === '/scenarios/order-form'" />
  <template v-else>
    <h1>Vue playground</h1>
    <ul>
      <li><a href="/scenarios/pilot-form">Pilot form</a></li>
      <li><a href="/scenarios/settings-form">Settings form</a></li>
      <li><a href="/scenarios/overlays">Overlays</a></li>
      <li><a href="/scenarios/data-grid">Data grid</a></li>
      <li><a href="/scenarios/date-form">Date form</a></li>
      <li><a href="/scenarios/order-form">Order form</a></li>
    </ul>
  </template>
</template>
