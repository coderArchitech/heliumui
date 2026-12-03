<script setup lang="ts">
// One page per scenario, picked by path (no router).
import PilotForm from './PilotForm.vue';

const path = location.pathname.replace(/\/$/, '');
</script>

<template>
  <PilotForm v-if="path === '/scenarios/pilot-form'" />
  <template v-else>
    <h1>Vue playground</h1>
    <ul>
      <li><a href="/scenarios/pilot-form">Pilot form</a></li>
    </ul>
  </template>
</template>
