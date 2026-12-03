import { provideZoneChangeDetection } from '@angular/core';

/** The `zone` build: Zone.js change detection (zone.js is loaded as a polyfill). */
export const changeDetection = provideZoneChangeDetection({ eventCoalescing: true });
