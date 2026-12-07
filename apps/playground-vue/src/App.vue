<script setup lang="ts">
// One page per scenario, picked by path (no router).
import PilotForm from './PilotForm.vue';
import SettingsForm from './SettingsForm.vue';

const path = location.pathname.replace(/\/$/, '');
</script>

<template>
  <PilotForm v-if="path === '/scenarios/pilot-form'" />
  <SettingsForm v-else-if="path === '/scenarios/settings-form'" />
  <template v-else>
    <h1>Vue playground</h1>
    <ul>
      <li><a href="/scenarios/pilot-form">Pilot form</a></li>
      <li><a href="/scenarios/settings-form">Settings form</a></li>
    </ul>
  </template>
</template>
