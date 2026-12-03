// Nuxt (SSR) build of the Vue playground (.output/): the Nuxt smoke from TDD §15. It renders
// the same PilotForm.vue as the Vite build, from app/pages/scenarios/pilot-form.vue.
import { isCustomElement } from '@heliumui/vue';

export default defineNuxtConfig({
  compatibilityDate: '2026-11-01',
  telemetry: false,
  devtools: { enabled: false },
  css: ['@heliumui/tokens/all.css', '@heliumui/ui/styles/global.css', '~~/src/styles.css'],
  vue: { compilerOptions: { isCustomElement } },
  app: { head: { title: 'heliumui · Nuxt playground', link: [{ rel: 'icon', href: 'data:,' }] } },
});
